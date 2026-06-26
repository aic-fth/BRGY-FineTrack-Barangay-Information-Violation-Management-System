const express = require('express');
const router = express.Router();
const { UserPreference } = require('../models/index');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, async (req, res) => {
  try {
    const prefs = await UserPreference.findByPk(req.user.user_id);
    res.json(prefs || { email_enabled: true, sms_enabled: false, in_app_enabled: true });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post('/toggle', authenticateToken, async (req, res) => {
  const { type, value } = req.body;
  const allowed = ['email_enabled', 'sms_enabled', 'in_app_enabled'];
  if (!allowed.includes(type)) {
    return res.status(400).json({ error: "Invalid preference type" });
  }
  try {
    await UserPreference.upsert({
      user_id: req.user.user_id,
      [type]: value
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to update preference" });
  }
});

module.exports = router;

