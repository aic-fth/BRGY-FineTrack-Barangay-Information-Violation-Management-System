const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Fine = sequelize.define('Fine', {
  fine_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  violation_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'violations', key: 'violation_id' }
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  fine_status: {
    type: DataTypes.ENUM('unpaid', 'paid'),
    defaultValue: 'unpaid'
  },
  issued_date: {
    type: DataTypes.DATEONLY,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'fines',
  timestamps: false
});

module.exports = Fine;

