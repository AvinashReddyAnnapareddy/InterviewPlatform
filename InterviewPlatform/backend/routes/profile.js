const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

// 1. GET CURRENT USER PROFILE DATA
router.get('/', authMiddleware, async (req, res) => {
  const userId = req.user.userId;

  try {
    const query = `
      SELECT 
        u.id AS user_id,
        u.name,
        u.email,
        p.college_name,
        p.branch,
        p.graduation_year,
        p.skills,
        p.resume_url
      FROM users u
      LEFT JOIN user_profiles p ON u.id = p.user_id
      WHERE u.id = ?
    `;
    const [rows] = await db.query(query, [userId]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    res.status(200).json({ profile: rows[0] });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Internal server error while fetching profile.' });
  }
});

// 2. UPDATE PROFILE DATA
router.put('/', authMiddleware, async (req, res) => {
  const userId = req.user.userId;
  const { name, collegeName, branch, graduationYear, skills, resumeUrl } = req.body;

  try {
    // Start transaction to keep both users and user_profiles tables in sync
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // 1. Update user's name in users table if provided
      if (name) {
        await connection.query('UPDATE users SET name = ? WHERE id = ?', [name, userId]);
      }

      // 2. Check if user_profile entry exists
      const [check] = await connection.query('SELECT user_id FROM user_profiles WHERE user_id = ?', [userId]);

      if (check.length === 0) {
        // Insert new profile
        await connection.query(
          `INSERT INTO user_profiles (user_id, college_name, branch, graduation_year, skills, resume_url) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [userId, collegeName || null, branch || null, graduationYear || null, skills || null, resumeUrl || null]
        );
      } else {
        // Update existing profile
        await connection.query(
          `UPDATE user_profiles 
           SET college_name = ?, branch = ?, graduation_year = ?, skills = ?, resume_url = ?
           WHERE user_id = ?`,
          [collegeName || null, branch || null, graduationYear || null, skills || null, resumeUrl || null, userId]
        );
      }

      await connection.commit();
      connection.release();

      res.status(200).json({
        message: 'Profile updated successfully!',
        profile: {
          userId,
          name,
          collegeName,
          branch,
          graduationYear,
          skills,
          resumeUrl
        }
      });
    } catch (txError) {
      await connection.rollback();
      connection.release();
      throw txError;
    }

  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Internal server error while updating profile.' });
  }
});

module.exports = router;
