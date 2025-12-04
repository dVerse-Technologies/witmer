const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const problemDecompositionService = require('../services/problemDecompositionService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Start a decomposition session
 * POST /api/problem-decomposition/start
 * Body: { problem: string, framework: 'SCAMPER' | '5_WHYS' }
 */
router.post('/start', async (req, res) => {
  try {
    const { problem, framework } = req.body;
    const userId = req.user.id;

    if (!problem || !framework) {
      return res.status(400).json({ 
        error: 'Missing required fields: problem, framework' 
      });
    }

    if (!['SCAMPER', '5_WHYS'].includes(framework)) {
      return res.status(400).json({ 
        error: 'Invalid framework. Must be SCAMPER or 5_WHYS' 
      });
    }

    const session = await problemDecompositionService.startDecomposition(
      userId,
      problem,
      framework
    );

    // Get first question
    const firstQuestion = await problemDecompositionService.getNextQuestion(session.id);

    res.status(201).json({
      message: 'Decomposition session started',
      session: {
        id: session.id,
        framework: session.framework_type,
        problem: session.original_problem,
        total_steps: session.total_steps
      },
      current_question: firstQuestion
    });
  } catch (error) {
    console.error('Start decomposition error:', error);
    res.status(500).json({ error: 'Failed to start decomposition session' });
  }
});

/**
 * Get next question
 * GET /api/problem-decomposition/:sessionId/next-question
 */
router.get('/:sessionId/next-question', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify session belongs to user
    const { query } = require('../utils/database');
    const sessionCheck = await query(
      'SELECT user_id FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (sessionCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const question = await problemDecompositionService.getNextQuestion(parseInt(sessionId));

    if (!question) {
      return res.json({
        complete: true,
        message: 'All questions answered. Decomposition complete.'
      });
    }

    res.json(question);
  } catch (error) {
    console.error('Get next question error:', error);
    res.status(500).json({ error: 'Failed to get next question' });
  }
});

/**
 * Submit answer
 * POST /api/problem-decomposition/:sessionId/answer
 * Body: { answer: string }
 */
router.post('/:sessionId/answer', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { answer } = req.body;
    const userId = req.user.id;

    if (!answer) {
      return res.status(400).json({ error: 'Missing required field: answer' });
    }

    // Verify session belongs to user
    const { query } = require('../utils/database');
    const sessionCheck = await query(
      'SELECT user_id FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (sessionCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await problemDecompositionService.submitAnswer(
      parseInt(sessionId),
      answer
    );

    res.json({
      message: 'Answer submitted',
      ...result
    });
  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({ error: 'Failed to submit answer' });
  }
});

/**
 * Get session by ID
 * GET /api/problem-decomposition/:sessionId
 */
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify session belongs to user
    const { query } = require('../utils/database');
    const sessionCheck = await query(
      'SELECT * FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (sessionCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const session = sessionCheck.rows[0];
    
    // Get current question if not complete
    let currentQuestion = null;
    if (session.status !== 'completed') {
      currentQuestion = await problemDecompositionService.getNextQuestion(parseInt(sessionId));
    }

    res.json({
      session: {
        id: session.id,
        framework_type: session.framework_type,
        original_problem: session.original_problem,
        current_step: session.current_step,
        total_steps: session.total_steps,
        status: session.status,
        created_at: session.created_at
      },
      current_question: currentQuestion
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Failed to get session' });
  }
});

/**
 * Get decomposition result
 * GET /api/problem-decomposition/:sessionId/result
 */
router.get('/:sessionId/result', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify session belongs to user
    const { query } = require('../utils/database');
    const sessionCheck = await query(
      'SELECT user_id, status FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (sessionCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (sessionCheck.rows[0].status !== 'completed') {
      return res.status(400).json({ 
        error: 'Decomposition not yet complete' 
      });
    }

    const result = await problemDecompositionService.getDecompositionResult(
      parseInt(sessionId)
    );

    res.json({
      result,
      session_id: parseInt(sessionId)
    });
  } catch (error) {
    console.error('Get result error:', error);
    res.status(500).json({ error: 'Failed to get decomposition result' });
  }
});

module.exports = router;

