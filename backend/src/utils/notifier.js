const { Notification } = require('../models/index');

/**
 * Create a persistent notification and emit it via socket to the target user.
 *
 * @param {object} io        - Socket.IO server instance
 * @param {number} userId    - Target user's user_id
 * @param {string} title     - Short notification title
 * @param {string} message   - Notification body
 * @param {string} type      - 'info' | 'success' | 'warning' | 'error'
 * @param {string} [refType] - Reference entity type (e.g. 'violation', 'payment')
 * @param {number} [refId]   - Reference entity ID
 */
async function createNotification(io, userId, title, message, type = 'info', refType = null, refId = null) {
  try {
    const notification = await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      ref_type: refType,
      ref_id: refId
    });

    // Emit to the specific user's room for instant UI update
    if (io) {
      io.to(`user:${userId}`).emit('notification_received', {
        notification_id: notification.notification_id,
        title,
        message,
        type,
        ref_type: refType,
        ref_id: refId,
        is_read: false,
        created_at: notification.created_at
      });
    }

    return notification;
  } catch (err) {
    console.warn('[Notification] Failed to persist notification:', err.message);
    return null;
  }
}

/**
 * Create notifications for all users with a given role.
 */
async function notifyRole(io, role, title, message, type = 'info', refType = null, refId = null) {
  const { User } = require('../models/index');
  try {
    const users = await User.findAll({ where: { role }, attributes: ['user_id'] });
    const promises = users.map((u) =>
      createNotification(io, u.user_id, title, message, type, refType, refId)
    );
    await Promise.allSettled(promises);
  } catch (err) {
    console.warn('[Notification] Failed to notify role:', err.message);
  }
}

module.exports = { createNotification, notifyRole };
