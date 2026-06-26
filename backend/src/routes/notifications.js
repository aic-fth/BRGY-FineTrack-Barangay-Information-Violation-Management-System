const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { Notification } = require('../models/index');

const router = express.Router();

// Get notifications for the authenticated user (paginated, newest first)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    const { count, rows } = await Notification.findAndCountAll({
      where: { user_id: req.user.user_id },
      order: [['created_at', 'DESC']],
      limit,
      offset
    });

    res.json({ total: count, items: rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get unread count
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const count = await Notification.count({
      where: { user_id: req.user.user_id, is_read: false }
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark a single notification as read
router.patch('/:id/read', authenticateToken, async (req, res) => {
  try {
    const notification = await Notification.findOne({
      where: { notification_id: req.params.id, user_id: req.user.user_id }
    });

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    notification.is_read = true;
    await notification.save();

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark all notifications as read for the authenticated user
router.patch('/read-all', authenticateToken, async (req, res) => {
  try {
    await Notification.update(
      { is_read: true },
      { where: { user_id: req.user.user_id, is_read: false } }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
