const crypto = require('crypto');
const {
  sequelize,
  User,
  Captain,
  Tanod,
  Resident,
  ViolationType,
  Violation,
  Fine,
  Payment
} = require('./models/index');

function generateDocReferenceId({ prefix = 'DOC', sizeBytes = 2 } = {}) {
  const hex = crypto.randomBytes(sizeBytes).toString('hex').toUpperCase(); // 4 hex chars
  return `${prefix}-${hex}`;
}

async function seed() {
  // Disable foreign key checks to allow dropping tables
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  await sequelize.sync({ force: true }); // Reset for seeding (use with caution)
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');

  // Violation Types
  await ViolationType.bulkCreate([
    { type_name: 'Jaywalking', default_fine: 100.0 },
    { type_name: 'Littering', default_fine: 200.0 },
    { type_name: 'Noise Violation', default_fine: 500.0 },
    { type_name: 'Illegal Parking', default_fine: 300.0 },
    { type_name: 'Public Indecency (Shirtless in Public)', default_fine: 500.0 },
    { type_name: 'Drinking in Public', default_fine: 500.0 },
    { type_name: 'Stray Animals (No Leash)', default_fine: 500.0 },
    { type_name: 'Loud Karaoke/Videoke After 10PM', default_fine: 1000.0 },
    { type_name: 'Illegal Dumping / Open Burning', default_fine: 500.0 },
    { type_name: 'Obstruction of Sidewalk/Public Way', default_fine: 500.0 },
    { type_name: 'Smoking/Vaping in Prohibited Areas', default_fine: 500.0 }
  ]);

  // Sample Captain entity first, then user
  const captainContact = '09171234567';
  await Captain.create({ captain_id: 1, full_name: 'Maria Santos', contact_no: captainContact });
  const captainUser = await User.create({
    username: captainContact,
    role: 'captain',
    password_hash: 'Captain@2026',
    entity_id: 1
  });

  // Sample Tanod entity first, then user
  const tanodContact = '09182345678';
  await Tanod.create({ tanod_id: 1, full_name: 'Pedro Reyes', contact_no: tanodContact });
  const tanodUser = await User.create({
    username: tanodContact,
    role: 'tanod',
    password_hash: 'Tanod@2026',
    entity_id: 1
  });

  // Sample Residents and users
  const residentSeeds = [
    {
      full_name: 'Maria Reyes',
      address: 'Blk 4 Lot 7 Purok 2 Brgy FineTrack',
      contact_no: '09193456789',
      email: 'maria.reyes@example.com',
      password: 'Resident@2026'
    },
    {
      full_name: 'Juan Dela Cruz',
      address: 'Blk 2 Lot 3 Purok 1 Brgy FineTrack',
      contact_no: '09194567890',
      email: 'juan.delacruz@example.com',
      password: 'Resident@2026'
    },
    {
      full_name: 'Ana Villanueva',
      address: 'Blk 8 Lot 1 Purok 3 Brgy FineTrack',
      contact_no: '09195678901',
      email: 'ana.villanueva@example.com',
      password: 'Resident@2026'
    },
    {
      full_name: 'Leo Manaloto',
      address: 'Blk 6 Lot 4 Purok 4 Brgy FineTrack',
      contact_no: '09196789012',
      email: 'leo.manaloto@example.com',
      password: 'Resident@2026'
    },
    {
      full_name: 'Grace Bautista',
      address: 'Blk 1 Lot 9 Purok 5 Brgy FineTrack',
      contact_no: '09197890123',
      email: 'grace.bautista@example.com',
      password: 'Resident@2026'
    }
  ];

  const residents = [];
  for (const entry of residentSeeds) {
    const resident = await Resident.create({
      full_name: entry.full_name,
      address: entry.address,
      contact_no: entry.contact_no,
      email: entry.email
    });
    residents.push(resident);

    await User.create({
      username: entry.contact_no,
      role: 'resident',
      password_hash: entry.password,
      entity_id: resident.resident_id
    });
  }

  // Sample Violations/Fines/Payments linked to residents and tanod/captain
  const noiseViolation = await ViolationType.findOne({ where: { type_name: 'Noise Violation' } });
  const litteringViolation = await ViolationType.findOne({ where: { type_name: 'Littering' } });
  const illegalParkingViolation = await ViolationType.findOne({ where: { type_name: 'Illegal Parking' } });
  const smokingViolation = await ViolationType.findOne({ where: { type_name: 'Smoking/Vaping in Prohibited Areas' } });

  // Resident 1: Awaiting Payment
  const violationAwaiting = await Violation.create({
    resident_id: residents[0].resident_id,
    tanod_id: 1,
    captain_id: captainUser.user_id,
    type_id: noiseViolation.type_id,
    violation_date: new Date('2026-05-07'),
    severity: 'Major',
    status: 'Awaiting Payment',
    payment_method: 'None'
  });

  await Fine.create({
    violation_id: violationAwaiting.violation_id,
    amount: Number(noiseViolation.default_fine || 500),
    fine_status: 'unpaid',
    issued_date: new Date('2026-05-07')
  });

  // Resident 2: Pending Approval
  const violationPending = await Violation.create({
    resident_id: residents[1].resident_id,
    tanod_id: 1,
    captain_id: null,
    type_id: illegalParkingViolation.type_id,
    violation_date: new Date('2026-05-09'),
    severity: 'Major',
    status: 'Pending Approval',
    payment_method: 'None'
  });

  await Fine.create({
    violation_id: violationPending.violation_id,
    amount: Number(illegalParkingViolation.default_fine || 300),
    fine_status: 'unpaid',
    issued_date: new Date('2026-05-09')
  });

  // Resident 3: Closed/Settled
  const violationSettled = await Violation.create({
    resident_id: residents[2].resident_id,
    tanod_id: 1,
    captain_id: captainUser.user_id,
    type_id: litteringViolation.type_id,
    violation_date: new Date('2026-05-02'),
    severity: 'Minor',
    status: 'Closed/Settled',
    payment_method: 'Cash'
  });

  const settledFine = await Fine.create({
    violation_id: violationSettled.violation_id,
    amount: Number(litteringViolation.default_fine || 200),
    fine_status: 'paid',
    issued_date: new Date('2026-05-02')
  });

  await Payment.create({
    fine_id: settledFine.fine_id,
    received_by: tanodUser.user_id,
    amount_paid: Number(litteringViolation.default_fine || 200),
    payment_date: new Date('2026-05-03T10:00:00'),
    payment_method: 'cash'
  });

  // Resident 4: Another Awaiting Payment
  const violationAwaitingSecond = await Violation.create({
    resident_id: residents[3].resident_id,
    tanod_id: 1,
    captain_id: captainUser.user_id,
    type_id: smokingViolation.type_id,
    violation_date: new Date('2026-05-10'),
    severity: 'Minor',
    status: 'Awaiting Payment',
    payment_method: 'None'
  });

  await Fine.create({
    violation_id: violationAwaitingSecond.violation_id,
    amount: Number(smokingViolation.default_fine || 500),
    fine_status: 'unpaid',
    issued_date: new Date('2026-05-10')
  });

  // Resident 5 intentionally has no violations for empty-state validation

  console.log('Seeding completed!');
  console.log('Test accounts:');
  console.log(`- Captain: ${captainContact} / Captain@2026`);
  console.log(`- Tanod: ${tanodContact} / Tanod@2026`);
  residentSeeds.forEach((entry, index) => {
    console.log(`- Resident ${index + 1}: ${entry.contact_no} / ${entry.password} (${entry.full_name})`);
  });
  console.log('Sample violations/fines/payments seeded across statuses and linked to tanod/captain.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
