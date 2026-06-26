const express = require('express');
const { Op } = require('sequelize');
const { authenticateToken, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { Resident, Violation, ViolationType, Fine, Payment, User, sequelize } = require('../models/index');
const { logAction } = require('../utils/logger');
const { createNotification } = require('../utils/notifier');

const router = express.Router();

// Get own profile (for residents)
router.get('/me/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'resident') {
      return res.status(403).json({ error: 'Residents only' });
    }

    const resident = await Resident.findByPk(req.user.entity_id, {
      attributes: ['resident_id', 'full_name', 'contact_no', 'email', 'address', 'verified', 'verified_at']
    });

    if (!resident) {
      return res.status(404).json({ error: 'Resident not found' });
    }

    res.json(resident);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Registry stats (captain only)
router.get('/stats', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const [total, verified, withOutstandingFines] = await Promise.all([
      Resident.count(),
      Resident.count({ where: { verified: true } }),
      sequelize.query(
        `SELECT COUNT(DISTINCT r.resident_id) AS count
         FROM residents r
         INNER JOIN violations v ON v.resident_id = r.resident_id
         INNER JOIN fines f ON f.violation_id = v.violation_id
         WHERE f.fine_status = 'unpaid'`,
        { type: sequelize.QueryTypes.SELECT }
      )
    ]);

    res.json({
      total,
      verified,
      unverified: total - verified,
      withOutstandingFines: Number(withOutstandingFines?.[0]?.count || 0)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List all residents (searchable, with violation/fine summary)
router.get('/', authenticateToken, requireRole(['captain', 'tanod']), async (req, res) => {
  try {
    const { search = '', limit } = req.query;
    const parsedLimit = Number(limit);
    const term = search.trim();

    const where = term
      ? {
          [Op.or]: [
            { full_name:  { [Op.like]: `%${term}%` } },
            { contact_no: { [Op.like]: `%${term}%` } },
            { email:      { [Op.like]: `%${term}%` } },
            { address:    { [Op.like]: `%${term}%` } },
            ...(Number.isInteger(Number(term)) && Number(term) > 0
              ? [{ resident_id: { [Op.eq]: Number(term) } }]
              : [])
          ]
        }
      : {};

    const residents = await Resident.findAll({
      where,
      attributes: ['resident_id', 'full_name', 'contact_no', 'email', 'address', 'verified', 'verified_by', 'verified_at'],
      ...(parsedLimit > 0 ? { limit: parsedLimit } : {}),
      order: [['full_name', 'ASC']]
    });

    // Enrich with violation + outstanding balance info for the registry view
    const residentIds = residents.map((r) => r.resident_id);
    let enrichmentMap = {};

    if (residentIds.length > 0) {
      const [enrichRows] = await sequelize.query(
        `SELECT
           r.resident_id,
           COUNT(DISTINCT v.violation_id) AS violation_count,
           COALESCE(SUM(GREATEST(f.amount - COALESCE(pay.totalPaid, 0), 0)), 0) AS outstanding
         FROM residents r
         LEFT JOIN violations v ON v.resident_id = r.resident_id
         LEFT JOIN fines f ON f.violation_id = v.violation_id
         LEFT JOIN (
           SELECT fine_id, SUM(amount_paid) AS totalPaid
           FROM payments
           GROUP BY fine_id
         ) pay ON pay.fine_id = f.fine_id
         WHERE r.resident_id IN (:ids)
         GROUP BY r.resident_id`,
        { replacements: { ids: residentIds } }
      );
      enrichRows.forEach((row) => {
        enrichmentMap[row.resident_id] = {
          violation_count: Number(row.violation_count || 0),
          outstanding: Number(row.outstanding || 0)
        };
      });
    }

    const enriched = residents.map((r) => ({
      ...r.toJSON(),
      violation_count: enrichmentMap[r.resident_id]?.violation_count || 0,
      outstanding: enrichmentMap[r.resident_id]?.outstanding || 0
    }));

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get detailed resident profile with violation/fine/payment history
router.get('/:id/detail', authenticateToken, requireRole(['captain', 'tanod']), async (req, res) => {
  try {
    const resident = await Resident.findByPk(req.params.id, {
      attributes: ['resident_id', 'full_name', 'contact_no', 'email', 'address', 'verified', 'verified_by', 'verified_at']
    });

    if (!resident) {
      return res.status(404).json({ error: 'Resident not found' });
    }

    // Fetch violations with fines
    const violations = await Violation.findAll({
      where: { resident_id: resident.resident_id },
      include: [
        { model: ViolationType, attributes: ['type_id', 'type_name', 'default_fine'] },
        { model: Fine, required: false, attributes: ['fine_id', 'amount', 'fine_status', 'issued_date'],
          include: [{ model: Payment, required: false, attributes: ['payment_id', 'amount_paid', 'payment_method', 'payment_date'] }]
        }
      ],
      order: [['created_at', 'DESC']]
    });

    // Compute summary stats
    let totalFines = 0;
    let totalPaid = 0;
    violations.forEach((v) => {
      if (v.Fine) {
        totalFines += Number(v.Fine.amount || 0);
        const payments = v.Fine.Payments || [];
        payments.forEach((p) => { totalPaid += Number(p.amount_paid || 0); });
      }
    });

    res.json({
      ...resident.toJSON(),
      violations,
      summary: {
        violation_count: violations.length,
        total_fines: totalFines,
        total_paid: totalPaid,
        outstanding: Math.max(totalFines - totalPaid, 0)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify / unverify a resident (captain only)
router.patch('/:id/verify', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const resident = await Resident.findByPk(req.params.id);
    if (!resident) {
      return res.status(404).json({ error: 'Resident not found' });
    }

    const newStatus = !resident.verified;
    resident.verified = newStatus;
    resident.verified_by = newStatus ? req.user.user_id : null;
    resident.verified_at = newStatus ? new Date() : null;
    await resident.save();

    await logAction(
      req.user.user_id,
      newStatus ? 'VERIFY_RESIDENT' : 'UNVERIFY_RESIDENT',
      'resident',
      resident.resident_id,
      `Resident ${resident.full_name} ${newStatus ? 'verified' : 'unverified'} by captain`
    );

    // Notify the resident
    const residentUser = await User.findOne({ where: { role: 'resident', entity_id: resident.resident_id } });
    if (residentUser) {
      createNotification(
        req.io, residentUser.user_id,
        newStatus ? 'Account Verified' : 'Verification Removed',
        newStatus
          ? 'Your resident account has been verified by the Barangay Captain.'
          : 'Your resident verification has been removed. Please contact the Barangay hall.',
        newStatus ? 'success' : 'warning',
        'resident', resident.resident_id
      );
    }

    res.json({
      message: `Resident ${newStatus ? 'verified' : 'unverified'}`,
      resident: {
        resident_id: resident.resident_id,
        full_name: resident.full_name,
        verified: resident.verified,
        verified_by: resident.verified_by,
        verified_at: resident.verified_at
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/residents/:id - Permanently remove a resident and their user account
router.delete('/:id', authenticateToken, requireRole(['captain']), async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const residentId = req.params.id;
    const resident = await Resident.findByPk(residentId, { transaction });
    
    if (!resident) {
      await transaction.rollback();
      return res.status(404).json({ error: 'Resident not found' });
    }

    const fullName = resident.full_name;

    // First delete the User account associated with this resident
    await User.destroy({
      where: { role: 'resident', entity_id: residentId },
      transaction
    });

    // Delete the resident record
    await resident.destroy({ transaction });

    await logAction(
      req.user.user_id,
      'DELETE_RESIDENT',
      'resident',
      residentId,
      `Resident ${fullName} permanently removed from system by captain`
    );

    await transaction.commit();
    res.json({ message: `Resident ${fullName} removed entirely` });
  } catch (error) {
    await transaction.rollback();
    
    // Check if it's a foreign key constraint error (e.g. resident has violations)
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        error: 'Cannot remove resident. They have active records (e.g. violations or reports) tied to their account. Please resolve or remove those first.' 
      });
    }
    
    res.status(500).json({ error: error.message });
  }
});

// POST /api/residents/photo - Upload resident profile photo
router.post('/photo', authenticateToken, requireRole(['resident']), upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No photo provided' });
    }

    const resident = await Resident.findByPk(req.user.entity_id);
    if (!resident) {
      return res.status(404).json({ error: 'Resident not found' });
    }

    const photoUrl = `/uploads/${req.file.filename}`;
    resident.photo_url = photoUrl;
    await resident.save();

    await logAction(
      req.user.user_id,
      'UPLOAD_PHOTO',
      'resident',
      resident.resident_id,
      `Updated profile photo for resident ${resident.full_name}`
    );

    res.json({
      message: 'Photo uploaded successfully',
      photo_url: photoUrl
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;