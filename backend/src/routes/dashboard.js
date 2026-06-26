const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { sequelize, Violation, Resident } = require('../models/index');
const router = express.Router();

// Captain KPI dashboard
router.get('/kpi', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const [[uncollectedFines], [monthlyViolations], [totalEarnings], pendingViolations, awaitingPaymentViolations, resolvedViolations, totalResidents] = await Promise.all([
      sequelize.query('SELECT SUM(amount) as total FROM fines WHERE fine_status = "unpaid"'),
      sequelize.query(`SELECT COUNT(*) as count FROM violations WHERE MONTH(violation_date) = MONTH(CURDATE()) AND YEAR(violation_date) = YEAR(CURDATE())`),
      sequelize.query('SELECT SUM(amount_paid) as total FROM payments'),
      Violation.count({ where: { status: 'Pending Approval' } }),
      Violation.count({ where: { status: 'Awaiting Payment' } }),
      Violation.count({ where: { status: 'Closed/Settled' } }),
      Resident.count()
    ]);

    res.json({
      uncollectedFines: uncollectedFines[0].total || 0,
      monthlyViolations: monthlyViolations[0].count || 0,
      totalEarnings: totalEarnings[0].total || 0,
      pendingViolations,
      awaitingPaymentViolations,
      resolvedViolations,
      totalResidents
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/leaderboard', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const [rows] = await sequelize.query(
      `
      SELECT
        r.resident_id,
        r.full_name,
        r.contact_no,
        COUNT(DISTINCT v.violation_id) AS violation_count,
        COALESCE(SUM(f.amount), 0) AS total_fines,
        COALESCE(SUM(COALESCE(pay.totalPaid, 0)), 0) AS total_paid,
        COALESCE(SUM(GREATEST(f.amount - COALESCE(pay.totalPaid, 0), 0)), 0) AS outstanding
      FROM residents r
      LEFT JOIN violations v ON v.resident_id = r.resident_id
      LEFT JOIN fines f ON f.violation_id = v.violation_id
      LEFT JOIN (
        SELECT fine_id, SUM(amount_paid) AS totalPaid
        FROM payments
        GROUP BY fine_id
      ) pay ON pay.fine_id = f.fine_id
      GROUP BY r.resident_id, r.full_name, r.contact_no
      ORDER BY outstanding DESC, violation_count DESC, r.full_name ASC
      LIMIT 8
      `
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

