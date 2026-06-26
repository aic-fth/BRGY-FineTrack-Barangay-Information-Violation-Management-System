const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { IncidentReport, Resident, User } = require('../models/index');
const { logAction } = require('../utils/logger');
const { createNotification } = require('../utils/notifier');

const router = express.Router();

// GET /api/reports - Role-based retrieval
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { role, entity_id } = req.user;
    let whereClause = {};

    if (role === 'resident') {
      whereClause.resident_id = entity_id;
    } else if (role === 'tanod') {
      whereClause.is_blotter = false;
    } else if (role === 'captain') {
      whereClause.is_blotter = true;
    }

    const reports = await IncidentReport.findAll({
      where: whereClause,
      include: [
        { model: Resident, attributes: ['resident_id', 'full_name', 'contact_no', 'address'] }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/reports - Submit new report (Residents only)
router.post('/', authenticateToken, requireRole(['resident']), async (req, res) => {
  try {
    const { type, description, is_blotter, anonymous, attachment_url } = req.body;
    
    if (!type || !description) {
      return res.status(400).json({ error: 'Type and description are required.' });
    }

    const resident = await Resident.findByPk(req.user.entity_id);
    if (!resident) {
      return res.status(404).json({ error: 'Resident not found.' });
    }

    const report = await IncidentReport.create({
      resident_id: resident.resident_id,
      type,
      description,
      attachment_url: attachment_url || null,
      is_blotter: !!is_blotter,
      anonymous: !!anonymous,
      status: 'Pending'
    });

    // Notify appropriate role via Socket.IO directly or DB Notification
    const targetRole = is_blotter ? 'captain' : 'tanod';
    const reportTypeStr = is_blotter ? 'Blotter Report' : 'Incident Report';
    
    req.io.to(`role:${targetRole}`).emit('system_alert', {
      title: `New ${reportTypeStr}`,
      message: `A new ${reportTypeStr.toLowerCase()} was just submitted.`,
      type: 'warning'
    });

    res.status(201).json({ message: 'Report submitted successfully', report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/reports/:id/status - Update report status (Staff/Captain)
router.patch('/:id/status', authenticateToken, requireRole(['tanod', 'captain']), async (req, res) => {
  try {
    const { status } = req.body;
    const report = await IncidentReport.findByPk(req.params.id);

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Role verification
    if (req.user.role === 'tanod' && report.is_blotter) {
      return res.status(403).json({ error: 'Tanods cannot manage blotter reports.' });
    }

    const oldStatus = report.status;
    report.status = status;
    await report.save();

    await logAction(req.user.user_id, 'UPDATE_REPORT', 'incident_reports', report.report_id, `Updated report status from ${oldStatus} to ${status}`);

    // Notify the resident
    const residentUser = await User.findOne({ where: { role: 'resident', entity_id: report.resident_id } });
    if (residentUser) {
      createNotification(
        req.io, residentUser.user_id,
        'Report Update',
        `Your ${report.is_blotter ? 'Blotter' : 'Incident'} Report regarding "${report.type}" is now: ${status}`,
        'info',
        'report', report.report_id
      );

      // Also emit system_alert so the resident dashboard refreshes in real time
      req.io.to(`user:${residentUser.user_id}`).emit('system_alert', {
        title: 'Report Update',
        message: `Your ${report.is_blotter ? 'Blotter' : 'Incident'} Report is now: ${status}`,
        type: status === 'Resolved' ? 'green' : 'info'
      });
    }

    res.json({ message: 'Report status updated', report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/reports/photo - Upload report attachment photo
router.post('/photo', authenticateToken, requireRole(['resident']), upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No photo provided' });
    }

    const photoUrl = `/uploads/${req.file.filename}`;

    res.json({
      message: 'Photo uploaded successfully',
      photo_url: photoUrl
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
