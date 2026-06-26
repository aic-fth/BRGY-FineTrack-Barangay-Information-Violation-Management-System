const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Violation = sequelize.define('Violation', {
  violation_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  resident_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'residents', key: 'resident_id' }
  },
  tanod_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'tanods', key: 'tanod_id' }
  },
  captain_id: {
    type: DataTypes.INTEGER,
    references: { model: 'users', key: 'user_id' }
  },
  type_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'violation_types', key: 'type_id' }
  },
  violation_date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  severity: {
    type: DataTypes.ENUM('Minor', 'Major'),
    defaultValue: 'Major'
  },
  // Status: Pending Approval (needs captain), Awaiting Payment (ready to pay), Closed/Settled (paid)
  status: {
    type: DataTypes.ENUM('Pending Approval', 'Awaiting Payment', 'Closed/Settled'),
    defaultValue: 'Pending Approval'
  },
  payment_method: {
    type: DataTypes.ENUM('None', 'Cash', 'Online'),
    defaultValue: 'None'
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'violations',
  timestamps: false
});

module.exports = Violation;

