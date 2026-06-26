const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { sequelize, User } = require('../models/index');
const { logAction } = require('../utils/logger');
const { createNotification, notifyRole } = require('../utils/notifier');

const router = express.Router();

router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const residentFilter = req.user.role === 'resident' ? 'AND v.resident_id = :residentId' : '';
    const replacements = req.user.role === 'resident' ? { residentId: req.user.entity_id } : {};

    const [totals] = await sequelize.query(
      `
      SELECT
        COALESCE(SUM(f.amount), 0) AS totalFines,
        COALESCE(SUM(COALESCE(pay.totalPaid, 0)), 0) AS totalPaid,
        COALESCE(SUM(GREATEST(f.amount - COALESCE(pay.totalPaid, 0), 0)), 0) AS totalOutstanding
      FROM fines f
      INNER JOIN violations v ON v.violation_id = f.violation_id
      LEFT JOIN (
        SELECT fine_id, SUM(amount_paid) AS totalPaid
        FROM payments
        GROUP BY fine_id
      ) pay ON pay.fine_id = f.fine_id
      WHERE v.status IN ('Awaiting Payment', 'Closed/Settled')
      ${residentFilter}
      `,
      { replacements }
    );

    const [items] = await sequelize.query(
      `
      SELECT
        f.fine_id,
        f.amount,
        f.fine_status,
        f.issued_date,
        v.violation_id,
        v.violation_date,
        v.resident_id,
        vt.type_name,
        COALESCE(pay.totalPaid, 0) AS paid_amount,
        GREATEST(f.amount - COALESCE(pay.totalPaid, 0), 0) AS balance
      FROM fines f
      INNER JOIN violations v ON v.violation_id = f.violation_id
      INNER JOIN violation_types vt ON vt.type_id = v.type_id
      LEFT JOIN (
        SELECT fine_id, SUM(amount_paid) AS totalPaid
        FROM payments
        GROUP BY fine_id
      ) pay ON pay.fine_id = f.fine_id
      WHERE v.status IN ('Awaiting Payment', 'Closed/Settled')
      ${residentFilter}
      ORDER BY v.violation_date DESC
      `,
      { replacements }
    );

    res.json({
      totalFines: Number(totals.totalFines || 0),
      totalPaid: Number(totals.totalPaid || 0),
      totalOutstanding: Number(totals.totalOutstanding || 0),
      items
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/history', authenticateToken, requireRole(['resident']), async (req, res) => {
  try {
    const [history] = await sequelize.query(
      `
      SELECT
        p.payment_id,
        p.fine_id,
        p.amount_paid,
        p.payment_method,
        p.payment_date,
        vt.type_name,
        v.violation_date
      FROM payments p
      INNER JOIN fines f ON f.fine_id = p.fine_id
      INNER JOIN violations v ON v.violation_id = f.violation_id
      INNER JOIN violation_types vt ON vt.type_id = v.type_id
      WHERE v.resident_id = :residentId
      ORDER BY p.payment_date DESC
      `,
      { replacements: { residentId: req.user.entity_id } }
    );

    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/live', authenticateToken, requireRole(['captain', 'tanod']), async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 12, 50);
    const [rows] = await sequelize.query(
      `
      SELECT
        p.payment_id,
        p.fine_id,
        p.amount_paid AS amount,
        p.payment_method,
        p.payment_date AS created_at,
        r.full_name AS name,
        vt.type_name AS type,
        v.violation_id
      FROM payments p
      INNER JOIN fines f ON f.fine_id = p.fine_id
      INNER JOIN violations v ON v.violation_id = f.violation_id
      LEFT JOIN residents r ON r.resident_id = v.resident_id
      LEFT JOIN violation_types vt ON vt.type_id = v.type_id
      ORDER BY p.payment_date DESC
      LIMIT :limit
      `,
      { replacements: { limit } }
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a payment (mark fine as paid)
router.post('/', authenticateToken, async (req, res) => {
  const { fine_id, amount_paid, payment_method } = req.body;

  if (!fine_id || !amount_paid || !payment_method) {
    return res.status(400).json({ error: 'fine_id, amount_paid and payment_method are required' });
  }

  const t = await sequelize.transaction();
  try {
    // Check if fine exists; if not, create it based on violation
    let fineRecord = await sequelize.query(
      `SELECT * FROM fines WHERE fine_id = :fineId`,
      { replacements: { fineId: fine_id }, transaction: t, type: sequelize.QueryTypes.SELECT }
    );

    if (!fineRecord || fineRecord.length === 0) {
      // Fine doesn't exist; try to find violation with this ID and create fine
      const [violation] = await sequelize.query(
        `SELECT v.violation_id, vt.default_fine FROM violations v 
         INNER JOIN violation_types vt ON vt.type_id = v.type_id
         WHERE v.violation_id = :violationId`,
        { replacements: { violationId: fine_id }, transaction: t, type: sequelize.QueryTypes.SELECT }
      );

      if (!violation) {
        await t.rollback();
        return res.status(404).json({ error: 'Violation or Fine not found' });
      }

      // Create the missing fine
      await sequelize.query(
        `INSERT INTO fines (violation_id, amount, fine_status, issued_date)
         VALUES (:violationId, :amount, 'unpaid', CURDATE())`,
        { replacements: { violationId: violation.violation_id, amount: violation.default_fine || 500 }, transaction: t }
      );
    }

    // Insert payment
    await sequelize.query(
      `INSERT INTO payments (fine_id, received_by, amount_paid, payment_method, payment_date)
       VALUES (:fineId, :receivedBy, :amountPaid, :method, NOW())`,
      {
        replacements: {
          fineId: fine_id,
          receivedBy: req.user.user_id,
          amountPaid: amount_paid,
          method: payment_method
        },
        transaction: t
      }
    );

    // Fetch created payment
    const [payments] = await sequelize.query(
      `SELECT p.payment_id, p.fine_id, p.amount_paid, p.payment_method, p.payment_date
       FROM payments p WHERE p.fine_id = :fineId ORDER BY p.payment_date DESC LIMIT 1`,
      { replacements: { fineId: fine_id }, transaction: t }
    );

    const payment = payments[0];

    // Mark fine as paid
    await sequelize.query(
      `UPDATE fines SET fine_status = 'paid' WHERE fine_id = :fineId`,
      { replacements: { fineId: fine_id }, transaction: t }
    );

    // Determine resident id for the fine to include in event
        // Also update violation status to Closed/Settled
        await sequelize.query(
          `UPDATE violations SET status = 'Closed/Settled' 
           WHERE violation_id IN (SELECT violation_id FROM fines WHERE fine_id = :fineId)`,
          { replacements: { fineId: fine_id }, transaction: t }
        );

        // Determine resident id for the fine to include in event
    const [rows] = await sequelize.query(
      `SELECT v.resident_id
       FROM fines f
       INNER JOIN violations v ON v.violation_id = f.violation_id
       WHERE f.fine_id = :fineId`,
      { replacements: { fineId: fine_id }, transaction: t }
    );

    const residentId = rows[0]?.resident_id || null;

    await t.commit();

    // Log payment action for accountability
    try {
      await logAction(
        req.user.user_id,
        'RECORD_PAYMENT',
        'payment',
        payment.payment_id,
        `Payment PHP ${payment.amount_paid} recorded for resident ${residentId} (Fine #${payment.fine_id}) via ${payment.payment_method}`
      );
    } catch (logErr) {
      console.warn('Audit log failed (non-fatal):', logErr.message);
    }

    // Emit socket event for live updates
    try {
      // Emit to captain/tanod roles for collection tracking
      req.io.to('role:captain').emit('payment_completed', {
        payment_id: payment.payment_id,
        fine_id: payment.fine_id,
        resident_id: residentId,
        amount_paid: payment.amount_paid,
        payment_method: payment.payment_method,
        payment_date: payment.payment_date,
        recorded_by: req.user.user_id
      });
      req.io.to('role:tanod').emit('payment_completed', {
        payment_id: payment.payment_id,
        fine_id: payment.fine_id,
        resident_id: residentId,
        amount_paid: payment.amount_paid,
        payment_method: payment.payment_method,
        payment_date: payment.payment_date
      });
      // Emit private confirmation to the resident user room
      if (residentId) {
        const residentUser = await User.findOne({ where: { role: 'resident', entity_id: residentId } });
        if (residentUser) {
          req.io.to(`user:${residentUser.user_id}`).emit('system_alert', {
            title: 'Payment Confirmed',
            message: `Payment of ₱${payment.amount_paid} has been recorded`,
            type: 'green',
            payment: {
              payment_id: payment.payment_id,
              amount_paid: payment.amount_paid,
              payment_method: payment.payment_method
            }
          });
        }
      }
    } catch (e) {
      // non-fatal
      console.warn('Socket emit failed', e.message || e);
    }

    // Persist notifications for affected parties
    try {
      if (residentId) {
        const residentUser = await User.findOne({ where: { role: 'resident', entity_id: residentId } });
        if (residentUser) {
          createNotification(req.io, residentUser.user_id, 'Payment Confirmed',
            `Payment of ₱${payment.amount_paid} has been recorded via ${payment.payment_method}`,
            'success', 'payment', payment.payment_id);
        }
      }
      notifyRole(req.io, 'captain', 'Payment Received',
        `₱${payment.amount_paid} received for Fine #${payment.fine_id}`,
        'success', 'payment', payment.payment_id);
    } catch (e) {
      console.warn('Notification persist failed (non-fatal)', e.message);
    }

    res.status(201).json(payment);
  } catch (error) {
    await t.rollback();
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
