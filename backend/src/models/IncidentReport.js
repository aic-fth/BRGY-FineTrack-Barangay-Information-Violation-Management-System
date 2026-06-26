const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const IncidentReport = sequelize.define('IncidentReport', {
  report_id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  resident_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  type: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  attachment_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  is_blotter: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  status: {
    type: DataTypes.ENUM('Pending', 'Under Review', 'Resolved', 'Dismissed'),
    defaultValue: 'Pending'
  },
  anonymous: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'incident_reports',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = IncidentReport;
