const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Captain = sequelize.define('Captain', {
  captain_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  full_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  contact_no: {
    type: DataTypes.STRING(20)
  }
}, {
  tableName: 'captains',
  timestamps: false
});

module.exports = Captain;

