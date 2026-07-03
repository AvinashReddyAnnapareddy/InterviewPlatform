const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');
const { generateQuestions, evaluateAnswers } = require('../utils/aiMockInterview');

// 1. GET ALL CATEGORIES
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM categories ORDER BY id ASC');
    res.status(200).json({ categories: rows });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Internal server error while fetching categories.' });
  }
});

// 2. START INTERVIEW SESSION (Select Category + Difficulty -> Generate AI Questions)
router.post('/start', authMiddleware, async (req, res) => {
  const { categoryId, difficulty } = req.body;
  const userId = req.user.userId;

  if (!categoryId || !difficulty) {
    return res.status(400).json({ error: 'Please provide categoryId and difficulty (Easy, Medium, Hard).' });
  }

  // Validate difficulty enum
  if (!['Easy', 'Medium', 'Hard'].includes(difficulty)) {
    return res.status(400).json({ error: 'Difficulty must be Easy, Medium, or Hard.' });
  }

  try {
    // 1. Fetch category name
    const [cats] = await db.query('SELECT * FROM categories WHERE id = ?', [categoryId]);
    if (cats.length === 0) {
      return res.status(404).json({ error: 'Category not found.' });
    }
    const categoryName = cats[0].category_name;

    // 2. Insert interview record (ongoing status)
    const [interviewResult] = await db.query(
      'INSERT INTO interviews (user_id, category_id, difficulty, status) VALUES (?, ?, ?, "ongoing")',
      [userId, categoryId, difficulty]
    );
    const interviewId = interviewResult.insertId;

    console.log(`🤖 [InterviewAI] Requesting questions for: ${categoryName} (${difficulty})`);

    // 3. Generate 5 questions via Gemini AI (or mock engine if API key is not set)
    const questions = await generateQuestions(categoryName, difficulty);

    // 4. Save questions to the database
    const insertQueries = questions.map(q => 
      db.query('INSERT INTO questions (interview_id, question_text) VALUES (?, ?)', [interviewId, q])
    );
    await Promise.all(insertQueries);

    // 5. Fetch and return the questions from DB to ensure IDs are synced
    const [savedQuestions] = await db.query(
      'SELECT id, question_text FROM questions WHERE interview_id = ?',
      [interviewId]
    );

    res.status(201).json({
      message: 'Interview session started successfully.',
      interviewId,
      category: categoryName,
      difficulty,
      questions: savedQuestions
    });

  } catch (error) {
    console.error('Error starting interview:', error);
    res.status(500).json({ error: 'An error occurred while starting your interview session.' });
  }
});

// 3. SUBMIT ANSWERS (Submit answers -> AI Evaluation -> Save to feedback)
router.post('/submit', authMiddleware, async (req, res) => {
  const { interviewId, answers } = req.body; // answers: [ { questionId: 10, answerText: "..." }, ... ]
  const userId = req.user.userId;

  if (!interviewId || !answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: 'Please provide interviewId and answers list.' });
  }

  try {
    // 1. Verify that this interview belongs to the user and is ongoing
    const [interviewCheck] = await db.query(
      `SELECT i.*, c.category_name 
       FROM interviews i 
       JOIN categories c ON i.category_id = c.id
       WHERE i.id = ? AND i.user_id = ?`,
      [interviewId, userId]
    );

    if (interviewCheck.length === 0) {
      return res.status(404).json({ error: 'Interview record not found or access denied.' });
    }

    const interview = interviewCheck[0];
    if (interview.status === 'completed') {
      return res.status(400).json({ error: 'This interview has already been submitted and completed.' });
    }

    // 2. Fetch the questions to verify and align text for AI
    const [dbQuestions] = await db.query(
      'SELECT id, question_text FROM questions WHERE interview_id = ?',
      [interviewId]
    );

    // Create a map of question text for AI prompt
    const questionMap = {};
    dbQuestions.forEach(q => {
      questionMap[q.id] = q.question_text;
    });

    // 3. Save the answers in the DB and map for AI evaluation
    const evaluationInputs = [];
    
    for (const ans of answers) {
      const qText = questionMap[ans.questionId];
      if (!qText) continue; // Skip if questionId is invalid for this interview

      // Save answer
      const [ansInsert] = await db.query(
        'INSERT INTO answers (question_id, answer_text) VALUES (?, ?)',
        [ans.questionId, ans.answerText || '']
      );
      
      evaluationInputs.push({
        id: ans.questionId,
        questionText: qText,
        answerText: ans.answerText || '',
        answerId: ansInsert.insertId
      });
    }

    // Handle any questions that were skipped (unsaved answers)
    const submittedQIds = new Set(answers.map(a => Number(a.questionId)));
    for (const dbQ of dbQuestions) {
      if (!submittedQIds.has(dbQ.id)) {
        // Insert a blank answer
        const [ansInsert] = await db.query(
          'INSERT INTO answers (question_id, answer_text) VALUES (?, "")',
          [dbQ.id]
        );
        evaluationInputs.push({
          id: dbQ.id,
          questionText: dbQ.question_text,
          answerText: '',
          answerId: ansInsert.insertId
        });
      }
    }

    console.log(`🤖 [InterviewAI] Evaluating answers for interview: ${interviewId}`);

    // 4. Request AI Evaluation
    const evaluationResult = await evaluateAnswers(interview.category_name, interview.difficulty, evaluationInputs);

    // 5. Insert evaluations into the feedback table
    const feedbackInserts = evaluationResult.evaluations.map(ev => 
      db.query(
        `INSERT INTO feedback (answer_id, score, strengths, weaknesses, suggested_answer) 
         VALUES (?, ?, ?, ?, ?)`,
        [ev.answerId, ev.score, ev.strengths, ev.weaknesses, ev.suggestedAnswer]
      )
    );
    await Promise.all(feedbackInserts);

    // 6. Update the interview status to 'completed'
    await db.query(
      'UPDATE interviews SET status = "completed" WHERE id = ?',
      [interviewId]
    );

    res.status(200).json({
      message: 'Interview evaluated successfully.',
      interviewId,
      evaluations: evaluationResult.evaluations
    });

  } catch (error) {
    console.error('Error submitting answers:', error);
    res.status(500).json({ error: 'An error occurred while evaluating your interview.' });
  }
});

// 4. GET INTERVIEW HISTORY FOR LOGGED-IN USER
router.get('/history', authMiddleware, async (req, res) => {
  const userId = req.user.userId;
  try {
    // Select all completed interviews with their scores
    const query = `
      SELECT 
        i.id AS interview_id,
        i.difficulty,
        i.status,
        i.interview_date,
        c.category_name,
        ROUND(AVG(f.score)) AS overall_score
      FROM interviews i
      JOIN categories c ON i.category_id = c.id
      LEFT JOIN questions q ON q.interview_id = i.id
      LEFT JOIN answers a ON a.question_id = q.id
      LEFT JOIN feedback f ON f.answer_id = a.id
      WHERE i.user_id = ? AND i.status = 'completed'
      GROUP BY i.id
      ORDER BY i.interview_date DESC
    `;
    const [rows] = await db.query(query, [userId]);
    res.status(200).json({ history: rows });
  } catch (error) {
    console.error('Error fetching interview history:', error);
    res.status(500).json({ error: 'Internal server error while fetching history.' });
  }
});

// 5. GET DETAILED REPORT FOR A SPECIFIC INTERVIEW
router.get('/details/:id', authMiddleware, async (req, res) => {
  const interviewId = req.params.id;
  const userId = req.user.userId;

  try {
    // 1. Fetch overall interview details
    const [interviewRows] = await db.query(
      `SELECT i.*, c.category_name
       FROM interviews i
       JOIN categories c ON i.category_id = c.id
       WHERE i.id = ? AND i.user_id = ?`,
      [interviewId, userId]
    );

    if (interviewRows.length === 0) {
      return res.status(404).json({ error: 'Interview report not found or access denied.' });
    }

    const interview = interviewRows[0];

    // 2. Fetch questions, answers, and feedback
    const query = `
      SELECT 
        q.id AS question_id,
        q.question_text,
        a.id AS answer_id,
        a.answer_text,
        a.submitted_at,
        f.id AS feedback_id,
        f.score,
        f.strengths,
        f.weaknesses,
        f.suggested_answer
      FROM questions q
      LEFT JOIN answers a ON a.question_id = q.id
      LEFT JOIN feedback f ON f.answer_id = a.id
      WHERE q.interview_id = ?
      ORDER BY q.id ASC
    `;
    const [qaDetails] = await db.query(query, [interviewId]);

    // Calculate dynamic average score
    const scores = qaDetails.map(qa => qa.score).filter(s => s !== null);
    const overallScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

    res.status(200).json({
      interview: {
        id: interview.id,
        category: interview.category_name,
        difficulty: interview.difficulty,
        status: interview.status,
        date: interview.interview_date,
        overallScore
      },
      qaDetails
    });

  } catch (error) {
    console.error('Error fetching interview report details:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// 6. DELETE AN INTERVIEW SESSION
router.delete('/:id', authMiddleware, async (req, res) => {
  const interviewId = req.params.id;
  const userId = req.user.userId;

  try {
    const [check] = await db.query(
      'SELECT id FROM interviews WHERE id = ? AND user_id = ?',
      [interviewId, userId]
    );

    if (check.length === 0) {
      return res.status(404).json({ error: 'Interview record not found or access denied.' });
    }

    await db.query('DELETE FROM interviews WHERE id = ?', [interviewId]);
    res.status(200).json({ message: 'Interview session deleted successfully.' });
  } catch (error) {
    console.error('Error deleting interview:', error);
    res.status(500).json({ error: 'Internal server error while deleting record.' });
  }
});

module.exports = router;
