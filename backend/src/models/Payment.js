const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Payment = sequelize.define('Payment', {
  payment_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fine_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'fines', key: 'fine_id' }
  },
  received_by: {
    type: DataTypes.INTEGER,
    references: { model: 'users', key: 'user_id' }
  },
  amount_paid: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  payment_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  payment_method: {
    type: DataTypes.ENUM('gcash', 'bdo', 'maya', 'cash'),
    allowNull: false
  }
}, {
  tableName: 'payments',
  timestamps: false
});

module.exports = Payment;

