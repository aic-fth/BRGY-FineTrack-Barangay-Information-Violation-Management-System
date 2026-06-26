const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const ViolationType = sequelize.define('ViolationType', {
  type_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  type_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  default_fine: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  }
}, {
  tableName: 'violation_types',
  timestamps: false
});

module.exports = ViolationType;

