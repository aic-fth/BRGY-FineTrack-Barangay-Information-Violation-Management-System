const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const UserPreference = sequelize.define('UserPreference', {
  user_id: {
    type: DataTypes.INTEGER,
    primaryKey: true
  },
  email_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  sms_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  in_app_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'user_preferences',
  timestamps: false
});

module.exports = UserPreference;

