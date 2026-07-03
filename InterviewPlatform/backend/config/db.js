const mysql = require('mysql2/promise');
const initializeDatabase = require('./dbInit');
require('dotenv').config();

const DB_NAME = process.env.DB_NAME || 'interview_ai';

// Create a connection pool to MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Run database schema initialization on startup
(async () => {
  try {
    const success = await initializeDatabase();
    if (success) {
      const connection = await pool.getConnection();
      console.log(`✅ [InterviewAI] Connected to MySQL Database: ${DB_NAME}`);
      connection.release();
    } else {
      console.error('⚠️ [InterviewAI] Database initialization finished with issues.');
    }
  } catch (error) {
    console.error('❌ [InterviewAI] Database connection failed. Please check the following:');
    console.error('   1. Is your local MySQL Server running?');
    console.error(`   2. Is your DB password correct in backend/.env?`);
    console.error('   Error Details:', error.message);
  }
})();

module.exports = pool;
