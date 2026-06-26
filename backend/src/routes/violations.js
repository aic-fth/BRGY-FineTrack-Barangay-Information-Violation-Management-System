const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { Violation, ViolationType, Resident, Tanod, Fine, Payment, User } = require('../models/index');
const { logAction } = require('../utils/logger');
const { createNotification, notifyRole } = require('../utils/notifier');
const router = express.Router();

// Smart Logic: Minor violations that are auto-approved
const MINOR_VIOLATIONS = [
  'Smoking/Vaping in Prohibited Areas',
  'Littering',
  'Curfew Violation',
  'Noise Complaint',
  'Noise Violation'
];

// ============================================
// SMART LOGIC: Auto-Approval for Minor Violations
// ============================================
const MINOR_CATEGORIES = [
  'Smoking/Vaping in Prohibited Areas',
  'Littering',
  'Jaywalking',
  'Illegal Parking',
  'Stray Animals (No Leash)',
  'Public Indecency (Shirtless in Public)',
  'Drinking in Public'
];

// Helper: Determine severity and status automatically
function autoDetermineSeverity(typeName) {
  const isMinor = MINOR_CATEGORIES.some(cat => typeName && typeName.toLowerCase().includes(cat.toLowerCase()));
  return {
    severity: isMinor ? 'Minor' : 'Major',
    status: isMinor ? 'Awaiting Payment' : 'Pending Approval'
  };
}

async function getFinePaymentState(violationId) {
  const fine = await Fine.findOne({ where: { violation_id: violationId } });
  if (!fine) {
    return { fine: null, hasPayment: false };
  }

  const paymentCount = await Payment.count({ where: { fine_id: fine.fine_id } });
  return { fine, hasPayment: paymentCount > 0 };
}

function canTransition({ role, fromStatus, toStatus, hasPayment }) {
  // Closed/Settled should only be set by payment endpoint, not manual status controls.
  if (toStatus === 'Closed/Settled') return false;

  // Never allow status changes if the fine already has recorded payment.
  // (Ensures Tanod/Captain cannot reopen/skip stages after settlement.)
  if (hasPayment && (toStatus === 'Pending Approval' || toStatus === 'Awaiting Payment')) {
    // Captain can only go back to Pending Approval when NO payment exists.
    // Tanod never reopens when payment exists.
    // So here we simply block when payment exists.
    return false;
  }

  if (role === 'captain') {
    if (fromStatus === 'Pending Approval' && toStatus === 'Awaiting Payment') return true;
    if (fromStatus === 'Awaiting Payment' && toStatus === 'Pending Approval' && !hasPayment) return true;
    return false;
  }

  if (role === 'tanod') {
    // Tanod may only return an unpaid case to review when input needs correction.
    if (fromStatus === 'Awaiting Payment' && toStatus === 'Pending Approval' && !hasPayment) return true;
    return false;
  }

  return false;
}


// Helper: Generate contact-based login identifier for resident
function generateLoginIdentifier(resident) {
  if (resident.contact_no) {
    return resident.contact_no;
  }
  return `res_${resident.resident_id}`;
}

// Helper: Generate temporary password
function generateTempPassword(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

// Tanod creates violation with SMART auto-approval logic
router.post('/', authenticateToken, requireRole(['tanod']), async (req, res) => {
  try {
    const { resident_id, type_id, violation_date } = req.body;
    const tanod = await Tanod.findByPk(req.user.entity_id);
    const resident = await Resident.findByPk(resident_id);

    if (!resident) {
      return res.status(404).json({ error: 'Resident not found' });
    }
    
    // Get violation type to determine if Minor or Major
    const violationType = await ViolationType.findByPk(type_id);
    if (!violationType) {
      return res.status(404).json({ error: 'Violation type not found' });
    }

    const { severity, status } = autoDetermineSeverity(violationType?.type_name);

    const violation = await Violation.create({
      resident_id,
      tanod_id: tanod.tanod_id,
      type_id,
      violation_date,
      severity,
      status,
      captain_id: null
    });

    // Create a corresponding fine for this violation
    const fine = await Fine.create({
      violation_id: violation.violation_id,
      amount: violationType?.default_fine || 500,
      fine_status: 'unpaid',
      issued_date: new Date()
    });

    await logAction(req.user.user_id, 'CREATE_VIOLATION', 'violation', violation.violation_id, `Created ${severity} violation for resident ${resident_id}`);

    // REAL-TIME ALERT: Notify captain and tanods
    if (req.io) {
      const alertType = severity === 'Minor' ? 'cyan' : 'orange';
      const residentUser = await User.findOne({
        where: {
          role: 'resident',
          entity_id: resident.resident_id
        }
      });

      // Emit to captain and tanod roles
      req.io.to('role:captain').emit('violation_created', {
        violation_id: violation.violation_id,
        resident_id,
        resident_name: resident.full_name,
        violation_type: violationType?.type_name,
        status,
        severity
      });
      req.io.to('role:tanod').emit('violation_created', {
        violation_id: violation.violation_id,
        resident_id,
        resident_name: resident.full_name,
        violation_type: violationType?.type_name,
        status,
        severity
      });

      // Emit private alert to the resident about their violation
      if (residentUser) {
        req.io.to(`user:${residentUser.user_id}`).emit('system_alert', {
          title: 'Violation Recorded',
          message: `${violationType?.type_name || 'Violation'} recorded on ${new Date(violation_date).toLocaleDateString()}`,
          type: alertType,
          incident: {
            id: violation.violation_id,
            status,
            severity
          }
        });
      }

      // Persist notifications for all affected parties
      notifyRole(req.io, 'captain', 'New Violation Filed',
        `${resident.full_name} — ${violationType?.type_name || 'Violation'} (${severity})`,
        severity === 'Minor' ? 'info' : 'warning', 'violation', violation.violation_id);
      if (residentUser) {
        createNotification(req.io, residentUser.user_id, 'Violation Recorded',
          `${violationType?.type_name || 'Violation'} recorded on ${new Date(violation_date).toLocaleDateString()}`,
          'warning', 'violation', violation.violation_id);
      }
    }

    res.status(201).json({
      message: status === 'Awaiting Payment' ? 'Incident auto-approved (Minor)' : 'Incident recorded (Pending Approval)',
      violation,
      severity,
      status
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all violations (captain/tanod sees all, resident sees own only)
// FIX: include Fine so kanban cards can display fine amount and payment status
router.get('/', authenticateToken, async (req, res) => {
  try {
    const where = req.user.role === 'resident' ? { resident_id: req.user.entity_id } : {};
    const violations = await Violation.findAll({
      where,
      include: [
        { model: Resident, attributes: ['resident_id', 'full_name', 'contact_no', 'address'] },
        { model: Tanod,    attributes: ['tanod_id',   'full_name'] },
        { model: ViolationType, attributes: ['type_id', 'type_name', 'default_fine'] },
        { model: Fine, required: false, attributes: ['fine_id', 'amount', 'fine_status', 'issued_date'] }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json(violations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Captain approve/reject (PATCH) - DISABLED
// This endpoint is intentionally disabled to prevent bypassing role-based stage locks.
// Use PUT /:id/status only.
router.patch('/:id/status', authenticateToken, requireRole(['captain']), async (req, res) => {
  return res.status(409).json({ error: 'PATCH status transition endpoint is disabled. Use PUT /:id/status.' });
});


// PUT: Strict transition controls for review actions.
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status, payment_method, updated_by_role } = req.body;
    const validStatuses = ['Pending Approval', 'Awaiting Payment'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const violation = await Violation.findByPk(req.params.id, {
      include: [ViolationType, Resident]
    });

    if (!violation) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    const oldStatus = violation.status;
    const { hasPayment } = await getFinePaymentState(violation.violation_id);

    if (!canTransition({ role: req.user.role, fromStatus: oldStatus, toStatus: status, hasPayment })) {
      return res.status(400).json({ error: 'Transition not allowed for your role or current case state' });
    }

    violation.status = status;
    violation.payment_method = status === 'Pending Approval' ? 'None' : (payment_method || 'None');
    
    // If Captain is approving
    if (req.user.role === 'captain' && status === 'Awaiting Payment') {
      violation.captain_id = req.user.user_id;
    }
    
    await violation.save();

    await logAction(req.user.user_id, 'UPDATE_VIOLATION_STATUS', 'violation', violation.violation_id, `Status changed from ${oldStatus} to ${status} by ${updated_by_role || req.user.role}`);

    // FIX: use violation_updated (not violation_created) so frontend knows
    // it's a state change on an existing record, not a new filing
    if (req.io) {
      const alertType = status === 'Awaiting Payment' ? 'cyan' : 'orange';
      const updatePayload = {
        violation_id: violation.violation_id,
        resident_id:  violation.resident_id,
        status,
        severity:       violation.severity,
        payment_method: violation.payment_method
      };
      req.io.to('role:captain').emit('violation_updated', updatePayload);
      req.io.to('role:tanod').emit('violation_updated', updatePayload);

      const residentUser = await User.findOne({ where: { role: 'resident', entity_id: violation.resident_id } });
      if (residentUser) {
        req.io.to(`user:${residentUser.user_id}`).emit('system_alert', {
          title:   status === 'Awaiting Payment' ? 'Violation Approved' : 'Case Returned For Review',
          message: `Incident #${violation.violation_id} is now ${status}`,
          type:    alertType,
          incident: { id: violation.violation_id, status }
        });

        // Persist notification for the resident
        createNotification(req.io, residentUser.user_id,
          status === 'Awaiting Payment' ? 'Violation Approved' : 'Case Returned For Review',
          `Incident #${violation.violation_id} is now ${status}`,
          status === 'Awaiting Payment' ? 'warning' : 'info', 'violation', violation.violation_id);
      }
    }

    // Create fine if moving to 'Awaiting Payment'
    if (status === 'Awaiting Payment' && oldStatus === 'Pending Approval') {
      const existingFine = await Fine.findOne({ where: { violation_id: violation.violation_id } });
      if (!existingFine) {
        await Fine.create({
          violation_id: violation.violation_id,
          amount: violation.ViolationType?.default_fine || 0,
          fine_status: 'unpaid'
        });
      }
    }

    res.json({
      message: `Status updated to ${status}`, 
      violation 
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /:id/close — Captain explicitly closes a case (Closed/Settled).
// FIX: canTransition() intentionally blocks 'Closed/Settled' from the general
// status route to prevent accidental settlement. This dedicated endpoint gives
// captains a deliberate, audited path to close any approved (Awaiting Payment) case.
router.put('/:id/close', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const violation = await Violation.findByPk(req.params.id, {
      include: [ViolationType, Resident, Fine]
    });
    if (!violation) return res.status(404).json({ error: 'Violation not found' });

    if (violation.status === 'Closed/Settled') {
      return res.status(400).json({ error: 'Case is already closed' });
    }
    if (violation.status === 'Pending Approval') {
      return res.status(400).json({
        error: 'Case must be approved (Awaiting Payment) before it can be closed'
      });
    }

    const oldStatus = violation.status;
    violation.status     = 'Closed/Settled';
    violation.captain_id = req.user.user_id;
    await violation.save();

    // Mark the linked fine as paid
    const fine = await Fine.findOne({ where: { violation_id: violation.violation_id } });
    if (fine && fine.fine_status !== 'paid') {
      fine.fine_status = 'paid';
      await fine.save();
    }

    await logAction(
      req.user.user_id, 'CLOSE_VIOLATION', 'violation', violation.violation_id,
      `Case manually closed by captain (was: ${oldStatus})`
    );

    if (req.io) {
      const updatePayload = {
        violation_id: violation.violation_id,
        resident_id:  violation.resident_id,
        status:       'Closed/Settled',
        severity:     violation.severity
      };
      req.io.to('role:captain').emit('violation_updated', updatePayload);
      req.io.to('role:tanod').emit('violation_updated', updatePayload);

      const residentUser = await User.findOne({
        where: { role: 'resident', entity_id: violation.resident_id }
      });
      if (residentUser) {
        req.io.to(`user:${residentUser.user_id}`).emit('system_alert', {
          title:   'Case Closed',
          message: `Incident #${violation.violation_id} has been settled`,
          type:    'green',
          incident: { id: violation.violation_id, status: 'Closed/Settled' }
        });

        // Persist notification for the resident
        createNotification(req.io, residentUser.user_id, 'Case Closed',
          `Incident #${violation.violation_id} has been settled`,
          'success', 'violation', violation.violation_id);
      }
    }

    res.json({ message: 'Case closed successfully', violation });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Tanod correction endpoint for wrong input/case details.
router.patch('/:id/correct', authenticateToken, requireRole(['tanod']), async (req, res) => {
  try {
    const { resident_id, type_id, violation_date, reason } = req.body;

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ error: 'Correction reason is required' });
    }

    const violation = await Violation.findByPk(req.params.id, {
      include: [ViolationType, Resident]
    });

    if (!violation) {
      return res.status(404).json({ error: 'Violation not found' });
    }

    if (violation.status === 'Closed/Settled') {
      return res.status(400).json({ error: 'Settled cases cannot be corrected manually' });
    }

    const { fine, hasPayment } = await getFinePaymentState(violation.violation_id);
    if (hasPayment) {
      return res.status(400).json({ error: 'Cases with recorded payment can no longer be corrected' });
    }

    if (resident_id) {
      const resident = await Resident.findByPk(resident_id);
      if (!resident) {
        return res.status(404).json({ error: 'Resident not found' });
      }
      violation.resident_id = resident_id;
    }

    let selectedType = null;
    if (type_id) {
      selectedType = await ViolationType.findByPk(type_id);
      if (!selectedType) {
        return res.status(404).json({ error: 'Violation type not found' });
      }
      const { severity } = autoDetermineSeverity(selectedType.type_name);
      violation.type_id = type_id;
      violation.severity = severity;
    }

    if (violation_date) {
      violation.violation_date = violation_date;
    }

    // Any correction sends case back for captain review.
    violation.status = 'Pending Approval';
    violation.payment_method = 'None';
    violation.captain_id = null;

    await violation.save();

    if (fine && fine.fine_status !== 'paid') {
      if (selectedType) {
        fine.amount = selectedType.default_fine || fine.amount;
      }
      fine.fine_status = 'unpaid';
      await fine.save();
    }

    await logAction(
      req.user.user_id,
      'CORRECT_VIOLATION',
      'violation',
      violation.violation_id,
      `Correction requested: ${String(reason).trim()}`
    );

    if (req.io) {
      req.io.to('role:captain').emit('violation_created', {
        violation_id: violation.violation_id,
        resident_id: violation.resident_id,
        status: violation.status,
        severity: violation.severity
      });
      req.io.to('role:tanod').emit('violation_created', {
        violation_id: violation.violation_id,
        resident_id: violation.resident_id,
        status: violation.status,
        severity: violation.severity
      });
    }

    res.json({ message: 'Case corrected and returned for captain review', violation });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all violation types (for dropdown in forms)
router.get('/types/all', authenticateToken, requireRole(['tanod', 'captain']), async (req, res) => {
  try {
    const types = await ViolationType.findAll({
      order: [['type_name', 'ASC']]
    });
    res.json(types);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /:id/reject — Captain dismisses a pending violation (removes it entirely)
router.delete('/:id/reject', authenticateToken, requireRole(['captain']), async (req, res) => {
  try {
    const violation = await Violation.findByPk(req.params.id, {
      include: [ViolationType, Resident]
    });
    if (!violation) return res.status(404).json({ error: 'Violation not found' });

    if (violation.status !== 'Pending Approval') {
      return res.status(400).json({
        error: 'Only violations with Pending Approval status can be rejected'
      });
    }

    const violationId = violation.violation_id;
    const residentId = violation.resident_id;
    const typeName = violation.ViolationType?.type_name || 'Violation';
    const residentName = violation.Resident?.full_name || 'Resident';

    // Delete linked fine first
    await Fine.destroy({ where: { violation_id: violationId } });

    // Delete the violation
    await violation.destroy();

    await logAction(
      req.user.user_id, 'REJECT_VIOLATION', 'violation', violationId,
      `Captain rejected and dismissed ${typeName} for ${residentName}`
    );

    if (req.io) {
      const updatePayload = { violation_id: violationId, status: 'Rejected' };
      req.io.to('role:captain').emit('violation_updated', updatePayload);
      req.io.to('role:tanod').emit('violation_updated', updatePayload);

      const residentUser = await User.findOne({ where: { role: 'resident', entity_id: residentId } });
      if (residentUser) {
        req.io.to(`user:${residentUser.user_id}`).emit('system_alert', {
          title: 'Violation Dismissed',
          message: `${typeName} incident has been dismissed by the Captain`,
          type: 'info',
          incident: { id: violationId, status: 'Rejected' }
        });
        createNotification(req.io, residentUser.user_id, 'Violation Dismissed',
          `${typeName} incident has been dismissed by the Captain`,
          'info', 'violation', violationId);
      }
    }

    res.json({ message: `Violation #${violationId} rejected and removed` });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;