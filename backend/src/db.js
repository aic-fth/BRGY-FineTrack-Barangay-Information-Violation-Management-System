const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    port: 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Test connection
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('MySQL connection successful');
  } catch (error) {
    console.error('MySQL connection failed:', error);
  }
}

testConnection();

// Export
module.exports = { sequelize };

// Run migration/sync
if (require.main === module) {
  sequelize.sync({ 
    force: false,
    alter: process.env.NODE_ENV !== 'production'
  }).then(() => {
    console.log('DB synced');
    process.exit(0);
  }).catch(err => {
    console.error('Sync failed:', err);
    process.exit(1);
  });
}

