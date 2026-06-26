const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Resident, Tanod, Captain } = require('../models/index');
const { authenticateToken } = require('../middleware/auth');
const { logAction } = require('../utils/logger');
const router = express.Router();

async function resolveFullName(user) {
  if (!user?.entity_id) return null;

  if (user.role === 'resident') {
    const resident = await Resident.findByPk(user.entity_id);
    return resident?.full_name || null;
  }

  if (user.role === 'tanod') {
    const tanod = await Tanod.findByPk(user.entity_id);
    return tanod?.full_name || null;
  }

  if (user.role === 'captain') {
    const captain = await Captain.findByPk(user.entity_id);
    return captain?.full_name || null;
  }

  return null;
}

// Login (mobile number as identifier)
router.post('/login', async (req, res) => {
  try {
    const { contact_no, username, password } = req.body;
    const loginId = (contact_no || username || '').trim();

    if (!loginId || !password) {
      return res.status(400).json({ error: 'Contact number and password are required' });
    }

    let user = await User.findOne({ where: { username: loginId } });

    // Residents may log in using the email address they registered with.
    if (!user && loginId.includes('@')) {
      const resident = await Resident.findOne({ where: { email: loginId } });
      if (resident) {
        user = await User.findOne({ where: { role: 'resident', entity_id: resident.resident_id } });
      }
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await user.validatePassword(password);
    if (!validPassword) {
      await logAction(user.user_id, 'LOGIN_FAILED', 'user', user.user_id, `Failed login attempt for ${loginId}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    void logAction(user.user_id, 'LOGIN_SUCCESS', 'user', user.user_id, `Successful login for ${loginId}`);

    const full_name = await resolveFullName(user);

    res.json({
      token,
      user: {
        id: user.user_id,
        username: user.username,
        full_name,
        role: user.role,
        entity_id: user.entity_id
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Register (residents only)
router.post('/register', async (req, res) => {
  try {
    const { password, full_name, address, contact_no, email } = req.body;

    if (!full_name || !address || !contact_no || !password) {
      return res.status(400).json({ error: 'Missing required registration fields' });
    }

    // Create resident
    const resident = await Resident.create({
      full_name,
      address,
      contact_no,
      email
    });

    // Create user
    const user = await User.create({
      username: contact_no,
      role: 'resident',
      password_hash: password, // Hook hashes
      entity_id: resident.resident_id
    });

    if (req.io) {
      req.io.to('role:captain').emit('resident_registered', resident);
      req.io.to('role:tanod').emit('resident_registered', resident);
    }

    res.status(201).json({ message: 'Resident registered', user_id: user.user_id });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get authenticated profile (role-aware)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let profile = null;
    if (user.role === 'resident') {
      const resident = await Resident.findByPk(user.entity_id);
      profile = resident
        ? {
            full_name: resident.full_name,
            contact_no: resident.contact_no,
            address: resident.address
          }
        : null;
    } else if (user.role === 'tanod') {
      const tanod = await Tanod.findByPk(user.entity_id);
      profile = tanod
        ? {
            full_name: tanod.full_name,
            contact_no: tanod.contact_no
          }
        : null;
    } else if (user.role === 'captain') {
      const captain = await Captain.findByPk(user.entity_id);
      profile = captain
        ? {
            full_name: captain.full_name,
            contact_no: captain.contact_no
          }
        : null;
    }

    res.json({
      id: user.user_id,
      username: user.username,
      role: user.role,
      entity_id: user.entity_id,
      ...(profile || {})
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update authenticated profile (role-aware) with validation
router.patch('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { full_name, contact_no, address } = req.body;

    // ── Field-level validation ──────────────────────────────
    const errors = [];

    if (full_name !== undefined) {
      const trimmed = String(full_name).trim();
      if (trimmed.length < 2 || trimmed.length > 100) {
        errors.push('Full name must be between 2 and 100 characters');
      }
    }

    if (contact_no !== undefined) {
      const trimmedPhone = String(contact_no).trim();
      // Accept PH phone: 09XXXXXXXXX (11 digits) or +639XXXXXXXXX
      const phPhoneRegex = /^(09\d{9}|\+639\d{9})$/;
      if (trimmedPhone && !phPhoneRegex.test(trimmedPhone)) {
        errors.push('Contact number must be a valid PH mobile number (e.g. 09171234567)');
      }
    }

    if (address !== undefined && user.role === 'resident') {
      const trimmedAddr = String(address).trim();
      if (trimmedAddr.length < 2) {
        errors.push('Address must be at least 2 characters');
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('. '), validationErrors: errors });
    }

    if (user.role === 'resident') {
      const resident = await Resident.findByPk(user.entity_id);
      if (!resident) return res.status(404).json({ error: 'Resident profile not found' });

      await resident.update({
        full_name: full_name ?? resident.full_name,
        contact_no: contact_no ?? resident.contact_no,
        address: address ?? resident.address
      });

      if (contact_no && contact_no !== user.username) {
        user.username = contact_no;
        await user.save();
      }

      await logAction(req.user.user_id, 'UPDATE_PROFILE', 'resident', resident.resident_id, 'Updated resident profile details');

      return res.json({
        message: 'Profile updated',
        user: {
          id: user.user_id,
          username: user.username,
          role: user.role,
          entity_id: user.entity_id,
          full_name: resident.full_name,
          contact_no: resident.contact_no,
          address: resident.address
        }
      });
    }

    if (user.role === 'tanod') {
      const tanod = await Tanod.findByPk(user.entity_id);
      if (!tanod) return res.status(404).json({ error: 'Tanod profile not found' });

      await tanod.update({
        full_name: full_name ?? tanod.full_name,
        contact_no: contact_no ?? tanod.contact_no
      });

      if (contact_no && contact_no !== user.username) {
        user.username = contact_no;
        await user.save();
      }

      await logAction(req.user.user_id, 'UPDATE_PROFILE', 'tanod', tanod.tanod_id, 'Updated tanod profile details');

      return res.json({
        message: 'Profile updated',
        user: {
          id: user.user_id,
          username: user.username,
          role: user.role,
          entity_id: user.entity_id,
          full_name: tanod.full_name,
          contact_no: tanod.contact_no
        }
      });
    }

    if (user.role === 'captain') {
      const captain = await Captain.findByPk(user.entity_id);
      if (!captain) return res.status(404).json({ error: 'Captain profile not found' });

      await captain.update({
        full_name: full_name ?? captain.full_name,
        contact_no: contact_no ?? captain.contact_no
      });

      if (contact_no && contact_no !== user.username) {
        user.username = contact_no;
        await user.save();
      }

      await logAction(req.user.user_id, 'UPDATE_PROFILE', 'captain', captain.captain_id, 'Updated captain profile details');

      return res.json({
        message: 'Profile updated',
        user: {
          id: user.user_id,
          username: user.username,
          role: user.role,
          entity_id: user.entity_id,
          full_name: captain.full_name,
          contact_no: captain.contact_no
        }
      });
    }

    res.status(400).json({ error: 'Unsupported role for profile update' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Change password
router.patch('/change-password', authenticateToken, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current and new password are required' });
    }

    if (String(new_password).length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }

    const user = await User.findByPk(req.user.user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const validCurrent = await user.validatePassword(current_password);
    if (!validCurrent) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    if (current_password === new_password) {
      return res.status(400).json({ error: 'New password must be different from current password' });
    }

    user.password_hash = await bcrypt.hash(new_password, 10);
    await user.save();

    await logAction(req.user.user_id, 'CHANGE_PASSWORD', 'user', req.user.user_id, 'Password changed via settings');

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


// Logout (token invalidation is client-managed in current JWT strategy)
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    await logAction(req.user.user_id, 'LOGOUT', 'user', req.user.user_id, 'User logged out');
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;

