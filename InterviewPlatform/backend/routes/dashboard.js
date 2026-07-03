const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

// GET DASHBOARD ANALYTICS SUMMARY
router.get('/stats', authMiddleware, async (req, res) => {
  const userId = req.user.userId;

  try {
    // 1. Total Interviews Taken
    const [totalIntResult] = await db.query(
      "SELECT COUNT(*) AS total FROM interviews WHERE user_id = ? AND status = 'completed'",
      [userId]
    );
    const totalInterviews = totalIntResult[0].total;

    // 2. Average Score Across All Completed Interviews
    const [avgScoreResult] = await db.query(
      `SELECT ROUND(AVG(f.score)) AS avg_score
       FROM interviews i
       JOIN questions q ON q.interview_id = i.id
       JOIN answers a ON a.question_id = q.id
       JOIN feedback f ON f.answer_id = a.id
       WHERE i.user_id = ? AND i.status = 'completed'`,
      [userId]
    );
    const averageScore = avgScoreResult[0].avg_score || 0;

    // 3. Category-wise Performance (Average Score and Count per Category)
    const [catPerformance] = await db.query(
      `SELECT 
         c.category_name AS category,
         ROUND(AVG(f.score)) AS avgScore,
         COUNT(DISTINCT i.id) AS count
       FROM interviews i
       JOIN categories c ON i.category_id = c.id
       JOIN questions q ON q.interview_id = i.id
       JOIN answers a ON a.question_id = q.id
       JOIN feedback f ON f.answer_id = a.id
       WHERE i.user_id = ? AND i.status = 'completed'
       GROUP BY c.id, c.category_name`,
      [userId]
    );

    // 4. Progress Tracking (Interviews over time)
    const [progressTracking] = await db.query(
      `SELECT 
         i.id AS interview_id,
         c.category_name AS category,
         i.difficulty,
         i.interview_date AS date,
         ROUND(AVG(f.score)) AS score
       FROM interviews i
       JOIN categories c ON i.category_id = c.id
       JOIN questions q ON q.interview_id = i.id
       JOIN answers a ON a.question_id = q.id
       JOIN feedback f ON f.answer_id = a.id
       WHERE i.user_id = ? AND i.status = 'completed'
       GROUP BY i.id, c.category_name, i.difficulty, i.interview_date
       ORDER BY i.interview_date ASC`,
      [userId]
    );

    // 5. Active/Ongoing Interview Session if any
    const [activeSessions] = await db.query(
      `SELECT i.id, i.difficulty, c.category_name AS category, i.interview_date
       FROM interviews i
       JOIN categories c ON i.category_id = c.id
       WHERE i.user_id = ? AND i.status = 'ongoing'
       ORDER BY i.interview_date DESC
       LIMIT 1`,
      [userId]
    );
    const activeSession = activeSessions.length > 0 ? activeSessions[0] : null;

    res.status(200).json({
      totalInterviews,
      averageScore,
      categoryPerformance: catPerformance,
      progress: progressTracking,
      activeSession
    });

  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Internal server error while compiling analytics.' });
  }
});

module.exports = router;
