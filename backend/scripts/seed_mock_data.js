const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function run() {
  const captainPasswordHash = await bcrypt.hash('Captain@2026', 10);
  const tanodPasswordHash = await bcrypt.hash('Tanod@2026', 10);
  const residentPasswordHash = await bcrypt.hash('Resident@2026', 10);

  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'brgy_finetrack'
  });

  try {
    await db.beginTransaction();

    // 1) Core people/entities
    await db.execute(
      `INSERT INTO captains (captain_id, full_name, contact_no)
       VALUES
       (1, 'Maria Santos', '09171234567'),
       (2, 'Josefa Cruz', '09170000002')
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), contact_no = VALUES(contact_no)`
    );

    await db.execute(
      `INSERT INTO tanods (tanod_id, full_name, contact_no)
       VALUES
       (1, 'Pedro Reyes', '09182345678'),
       (2, 'Lito Garcia', '09180000002')
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), contact_no = VALUES(contact_no)`
    );

    await db.execute(
      `INSERT INTO residents (resident_id, full_name, address, contact_no, email)
       VALUES
       (1, 'Maria Reyes', 'Blk 4 Lot 7 Purok 2 Brgy FineTrack', '09193456789', 'maria.reyes@example.com'),
       (2, 'Juan Dela Cruz', 'Blk 2 Lot 3 Purok 1 Brgy FineTrack', '09194567890', 'juan.delacruz@example.com'),
       (3, 'Ana Villanueva', 'Blk 8 Lot 1 Purok 3 Brgy FineTrack', '09195678901', 'ana.villanueva@example.com'),
       (4, 'Leo Manaloto', 'Blk 6 Lot 4 Purok 4 Brgy FineTrack', '09196789012', 'leo.manaloto@example.com'),
       (5, 'Grace Bautista', 'Blk 1 Lot 9 Purok 5 Brgy FineTrack', '09197890123', 'grace.bautista@example.com')
       ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       address = VALUES(address),
       contact_no = VALUES(contact_no),
       email = VALUES(email)`
    );

    // 2) Users used by FK references (violations.captain_id, payments.received_by, audit_logs.user_id)
    await db.execute(
      `INSERT INTO users (user_id, username, role, password_hash, entity_id)
       VALUES
       (1, '09171234567', 'captain', ?, 1),
       (2, '09182345678', 'tanod', ?, 1),
       (3, '09193456789', 'resident', ?, 1),
       (4, '09194567890', 'resident', ?, 2),
       (5, '09195678901', 'resident', ?, 3),
       (6, '09196789012', 'resident', ?, 4),
       (7, '09197890123', 'resident', ?, 5)
       ON DUPLICATE KEY UPDATE
       username = VALUES(username),
       role = VALUES(role),
       password_hash = VALUES(password_hash),
       entity_id = VALUES(entity_id)`,
      [
        captainPasswordHash,
        tanodPasswordHash,
        residentPasswordHash,
        residentPasswordHash,
        residentPasswordHash,
        residentPasswordHash,
        residentPasswordHash
      ]
    );

     await db.execute(
      `INSERT INTO user_preferences (user_id, email_enabled, sms_enabled, in_app_enabled)
       VALUES
       (1, 1, 1, 1),
       (2, 1, 0, 1),
       (3, 1, 1, 1),
       (4, 0, 1, 1),
       (5, 1, 0, 0),
       (6, 1, 1, 1),
       (7, 1, 0, 1)
       ON DUPLICATE KEY UPDATE
       email_enabled = VALUES(email_enabled),
       sms_enabled = VALUES(sms_enabled),
       in_app_enabled = VALUES(in_app_enabled)`
     );

    // 3) Violation type
    await db.execute(
      `INSERT INTO violation_types (type_id, type_name, default_fine)
       VALUES
       (1, 'Jaywalking', 100.00),
       (2, 'Littering', 200.00),
       (3, 'Noise Violation', 500.00),
       (4, 'Illegal Parking', 300.00),
       (5, 'Public Indecency (Shirtless in Public)', 500.00),
       (6, 'Drinking in Public', 500.00),
       (7, 'Stray Animals (No Leash)', 500.00),
       (8, 'Loud Karaoke/Videoke After 10PM', 1000.00),
       (9, 'Illegal Dumping / Open Burning', 500.00),
       (10, 'Obstruction of Sidewalk/Public Way', 500.00),
       (11, 'Smoking/Vaping in Prohibited Areas', 500.00)
       ON DUPLICATE KEY UPDATE type_name = VALUES(type_name), default_fine = VALUES(default_fine)`
    );

    // 4) Violations + fines + payment data to populate figures
    await db.execute(
      `INSERT INTO violations
       (violation_id, resident_id, tanod_id, captain_id, type_id, violation_date, severity, status, payment_method)
       VALUES
       (1001, 1, 1, 1, 3, CURDATE(), 'Major', 'Awaiting Payment', 'None'),
       (1002, 2, 1, 1, 2, CURDATE(), 'Minor', 'Awaiting Payment', 'None'),
       (1003, 3, 1, 1, 3, CURDATE(), 'Major', 'Closed/Settled', 'Cash'),
       (1004, 4, 2, 1, 4, CURDATE(), 'Major', 'Awaiting Payment', 'None'),
       (1005, 5, 2, 1, 2, CURDATE(), 'Minor', 'Closed/Settled', 'Cash')
       ON DUPLICATE KEY UPDATE
       resident_id = VALUES(resident_id),
       tanod_id = VALUES(tanod_id),
       captain_id = VALUES(captain_id),
       type_id = VALUES(type_id),
       violation_date = VALUES(violation_date),
       severity = VALUES(severity),
       status = VALUES(status),
       payment_method = VALUES(payment_method)`
    );

    await db.execute(
      `INSERT INTO fines (fine_id, violation_id, amount, fine_status, issued_date)
       VALUES
       (2001, 1001, 500.00, 'unpaid', CURDATE()),
       (2002, 1002, 200.00, 'unpaid', CURDATE()),
       (2003, 1003, 500.00, 'paid', CURDATE()),
       (2004, 1004, 300.00, 'unpaid', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
       (2005, 1005, 200.00, 'paid', DATE_SUB(CURDATE(), INTERVAL 2 DAY))
       ON DUPLICATE KEY UPDATE
       violation_id = VALUES(violation_id),
       amount = VALUES(amount),
       fine_status = VALUES(fine_status),
       issued_date = VALUES(issued_date)`
    );

    await db.execute(
      `INSERT INTO payments (payment_id, fine_id, received_by, amount_paid, payment_method)
       VALUES
       (3001, 2003, 2, 500.00, 'cash'),
       (3002, 2005, 2, 200.00, 'cash')
       ON DUPLICATE KEY UPDATE
       fine_id = VALUES(fine_id),
       received_by = VALUES(received_by),
       amount_paid = VALUES(amount_paid),
       payment_method = VALUES(payment_method)`
    );

    await db.execute(
      `INSERT INTO audit_logs (log_id, user_id, action, target_entity, target_id, details)
       VALUES
       (4001, 2, 'Created violation', 'violations', 1001, 'Mock data seed'),
       (4002, 2, 'Recorded payment', 'payments', 3001, 'Mock data seed'),
       (4003, 1, 'Reviewed fine', 'fines', 2001, 'Mock data seed'),
       (4004, 1, 'Updated resident record', 'residents', 4, 'Mock data seed')
       ON DUPLICATE KEY UPDATE
       user_id = VALUES(user_id),
       action = VALUES(action),
       target_entity = VALUES(target_entity),
       target_id = VALUES(target_id),
       details = VALUES(details)`
    );

    await db.commit();
    console.log('Mock data seeded successfully.');
    console.log('Resident #3 now has a paid fine and payment record for Figure 2.');
    console.log('Residents #1 and #2 have unpaid fines for Figures 1, 3, and 4.');
  } catch (err) {
    await db.rollback();
    throw err;
  } finally {
    await db.end();
  }
}

run().catch((err) => {
  console.error('Mock data seeding failed:', err.message);
  process.exit(1);
});
