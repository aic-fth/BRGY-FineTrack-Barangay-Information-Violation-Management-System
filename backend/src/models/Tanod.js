const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Tanod = sequelize.define('Tanod', {
  tanod_id: {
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
  tableName: 'tanods',
  timestamps: false
});

module.exports = Tanod;

