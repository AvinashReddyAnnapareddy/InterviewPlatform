const mysql = require('mysql2/promise');
require('dotenv').config();

async function initializeDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const port = process.env.DB_PORT || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME || 'interview_ai';

  console.log(`🔄 [InterviewAI] Initializing database connection to ${database}...`);
  
  // 1. Connect without database name first to ensure database exists
  let connection;
  try {
    connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
    });
    
    console.log(`✅ Connected to MySQL server at ${host}:${port}`);
    
    // Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
    console.log(`✅ Database \`${database}\` verified/created.`);
    
    await connection.end();
  } catch (error) {
    console.error('❌ Failed to connect or create database. Please check your MySQL server and credentials.');
    console.error('Error details:', error.message);
    return false;
  }

  // 2. Connect to the database and create tables
  try {
    const dbPool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    console.log('🔄 [InterviewAI] Verifying database tables...');

    // Create Users Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Create Categories Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_name VARCHAR(100) NOT NULL
      ) ENGINE=InnoDB;
    `);

    // Seed Categories
    const [cats] = await dbPool.query('SELECT COUNT(*) as count FROM categories');
    if (cats[0].count === 0) {
      await dbPool.query(`
        INSERT INTO categories (category_name)
        VALUES ('Frontend'), ('Backend'), ('Full Stack'), ('DSA'), ('HR');
      `);
      console.log('🌱 Seeded interview categories into the database.');
    }

    // Create Interviews Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS interviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        category_id INT NOT NULL,
        difficulty ENUM('Easy', 'Medium', 'Hard') NOT NULL,
        status ENUM('ongoing', 'completed') NOT NULL DEFAULT 'ongoing',
        interview_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Create Questions Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        interview_id INT NOT NULL,
        question_text TEXT NOT NULL,
        FOREIGN KEY (interview_id) REFERENCES interviews(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Create Answers Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS answers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        question_id INT NOT NULL,
        answer_text LONGTEXT NOT NULL,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Create Feedback Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        answer_id INT NOT NULL,
        score INT CHECK (score BETWEEN 0 AND 100),
        strengths TEXT,
        weaknesses TEXT,
        suggested_answer LONGTEXT,
        feedback_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (answer_id) REFERENCES answers(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Create User Profile Table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE,
        college_name VARCHAR(200),
        branch VARCHAR(100),
        graduation_year INT,
        skills TEXT,
        resume_url VARCHAR(500),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    await dbPool.end();
    console.log('🎉 [InterviewAI] Database schema verification complete!');
    return true;
  } catch (error) {
    console.error('❌ Failed to verify database tables.');
    console.error('Error details:', error.message);
    return false;
  }
}

module.exports = initializeDatabase;
