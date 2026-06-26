const express = require('express');
const router = express.Router();
const { sequelize } = require('../models/index');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.get('/logs', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const {
      action = '',
      username = '',
      from = '',
      to = '',
      page = 1,
      pageSize = 10
    } = req.query;

    const numericPage = Math.max(Number(page) || 1, 1);
    const numericPageSize = Math.min(Math.max(Number(pageSize) || 10, 1), 100);
    const offset = (numericPage - 1) * numericPageSize;

    const conditions = [];
    const replacements = { limit: numericPageSize, offset };

    if (action) {
      conditions.push('a.action LIKE :action');
      replacements.action = `%${action}%`;
    }

    if (username) {
      conditions.push('u.username LIKE :username');
      replacements.username = `%${username}%`;
    }

    if (from) {
      conditions.push('a.created_at >= :from');
      replacements.from = from;
    }

    if (to) {
      conditions.push('a.created_at <= :to');
      replacements.to = to;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [logs] = await sequelize.query(
      `SELECT a.*, u.username
       FROM audit_logs a
       JOIN users u ON a.user_id = u.user_id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT :limit OFFSET :offset`,
      { replacements }
    );

    const [countResult] = await sequelize.query(
      `SELECT COUNT(*) AS total
       FROM audit_logs a
       JOIN users u ON a.user_id = u.user_id
       ${whereClause}`,
      { replacements }
    );

    const total = Number(countResult?.[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / numericPageSize));

    res.json({
      items: logs,
      pagination: {
        page: numericPage,
        pageSize: numericPageSize,
        total,
        totalPages
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

module.exports = router;

