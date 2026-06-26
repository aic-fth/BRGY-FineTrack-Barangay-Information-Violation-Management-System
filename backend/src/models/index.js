const { sequelize } = require('../db');
const User = require('./User');
const Captain = require('./Captain');
const Tanod = require('./Tanod');
const Resident = require('./Resident');
const ViolationType = require('./ViolationType');
const Violation = require('./Violation');
const Fine = require('./Fine');
const Payment = require('./Payment');
const AuditLog = require('./AuditLog');
const UserPreference = require('./UserPreference');
const Notification = require('./Notification');
const IncidentReport = require('./IncidentReport');

// Violation graph: explicit foreign keys must match schema column names.
Violation.belongsTo(Resident, { foreignKey: 'resident_id' });
Resident.hasMany(Violation, { foreignKey: 'resident_id' });

Violation.belongsTo(Tanod, { foreignKey: 'tanod_id' });
Tanod.hasMany(Violation, { foreignKey: 'tanod_id' });

// Captain relationship for violation approvals
// IMPORTANT: Keep a single association definition to avoid Sequelize generating
// bogus columns like `UserUserId` due to alias/association ambiguity.
Violation.belongsTo(User, { as: 'Captain', foreignKey: 'captain_id' });
User.hasMany(Violation, { as: 'ApprovedViolations', foreignKey: 'captain_id' });



Violation.belongsTo(ViolationType, { foreignKey: 'type_id' });
ViolationType.hasMany(Violation, { foreignKey: 'type_id' });

Fine.belongsTo(Violation, { foreignKey: 'violation_id' });
Violation.hasOne(Fine, { foreignKey: 'violation_id' });

Payment.belongsTo(Fine, { foreignKey: 'fine_id' });
Fine.hasMany(Payment, { foreignKey: 'fine_id' });



AuditLog.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(AuditLog, { foreignKey: 'user_id' });


User.hasOne(UserPreference);
UserPreference.belongsTo(User);

Notification.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Notification, { foreignKey: 'user_id' });

IncidentReport.belongsTo(Resident, { foreignKey: 'resident_id' });
Resident.hasMany(IncidentReport, { foreignKey: 'resident_id' });

// Export sequelize with models attached
sequelize.User = User;
sequelize.Captain = Captain;
sequelize.Tanod = Tanod;
sequelize.Resident = Resident;
sequelize.ViolationType = ViolationType;
sequelize.Violation = Violation;
sequelize.Fine = Fine;
sequelize.Payment = Payment;
sequelize.AuditLog = AuditLog;
sequelize.UserPreference = UserPreference;
sequelize.Notification = Notification;
sequelize.IncidentReport = IncidentReport;

module.exports = {
  sequelize,
  User,
  Captain,
  Tanod,
  Resident,
  ViolationType,
  Violation,
  Fine,
  Payment,
  AuditLog,
  UserPreference,
  Notification,
  IncidentReport
};

