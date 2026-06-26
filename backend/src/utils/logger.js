const { AuditLog } = require('../models/index');

const logAction = async (userId, action, targetEntity, targetId, details) => {
  try {
    await AuditLog.create({
      user_id: userId,
      action,
      target_entity: targetEntity,
      target_id: targetId,
      details
    });
  } catch (err) {
    console.error("Audit logging failed:", err);
  }
};

module.exports = { logAction };

