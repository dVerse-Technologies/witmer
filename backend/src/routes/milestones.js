const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const milestoneService = require('../services/milestoneService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Submit milestone check-in
 * POST /api/milestones/checkin
 * Body: { milestone_id, responses: {} }
 */
router.post('/checkin', async (req, res) => {
  try {
    const { milestone_id, responses } = req.body;
    const userId = req.user.id;

    if (!milestone_id || !responses) {
      return res.status(400).json({ 
        error: 'Missing required fields: milestone_id, responses' 
      });
    }

    // Check if milestone check-in exists
    const checkinResult = await query(
      'SELECT * FROM milestone_checkins WHERE id = $1 AND user_id = $2',
      [milestone_id, userId]
    );

    if (checkinResult.rows.length === 0) {
      // Create new milestone check-in if it doesn't exist
      // Required fields: original_tools (JSONB NOT NULL), questions (JSONB NOT NULL)
      const defaultQuestions = [
        {
          stage: 1,
          question: 'How are you feeling about the task you had difficulty back then?',
          type: 'scale',
          scale: { min: 1, max: 10 }
        },
        {
          stage: 2,
          question: 'What similar task did you recently do like that?',
          type: 'text'
        },
        {
          stage: 3,
          question: 'How did you feel doing that?',
          type: 'scale',
          scale: { min: 1, max: 10 }
        }
      ];
      
      const newCheckin = await query(
        `INSERT INTO milestone_checkins 
         (user_id, milestone_type, original_tools, questions, responses, status, scheduled_at)
         VALUES ($1, '7_days', $2, $3, $4, 'completed', NOW())
         RETURNING *`,
        [userId, JSON.stringify([]), JSON.stringify(defaultQuestions), JSON.stringify(responses)]
      );

      return res.json({
        message: 'Milestone check-in submitted',
        checkin: {
          ...newCheckin.rows[0],
          responses: typeof newCheckin.rows[0].responses === 'string' 
            ? JSON.parse(newCheckin.rows[0].responses) 
            : newCheckin.rows[0].responses
        }
      });
    }

    // Update existing check-in
    const checkin = checkinResult.rows[0];
    const existingResponses = typeof checkin.responses === 'string' 
      ? JSON.parse(checkin.responses) 
      : checkin.responses;

    const updatedResponses = {
      ...existingResponses,
      ...responses
    };

    await query(
      `UPDATE milestone_checkins 
       SET responses = $1, status = 'completed', completed_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(updatedResponses), milestone_id]
    );

    res.json({
      message: 'Milestone check-in updated',
      checkin_id: milestone_id
    });
  } catch (error) {
    console.error('Submit milestone check-in error:', error);
    res.status(500).json({ error: 'Failed to submit milestone check-in' });
  }
});

/**
 * Get pending milestone check-ins
 * GET /api/milestones/pending
 */
router.get('/pending', async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await query(
      `SELECT * FROM milestone_checkins 
       WHERE user_id = $1 AND status = 'pending' AND scheduled_at <= NOW()
       ORDER BY scheduled_at ASC`,
      [userId]
    );

    const checkins = result.rows.map(row => ({
      ...row,
      questions: typeof row.questions === 'string' ? JSON.parse(row.questions) : row.questions,
      original_tools: typeof row.original_tools === 'string' ? JSON.parse(row.original_tools) : row.original_tools
    }));

    res.json({ checkins });
  } catch (error) {
    console.error('Get pending milestones error:', error);
    res.status(500).json({ error: 'Failed to get pending milestones' });
  }
});

/**
 * Submit stage 1 responses (Remember past problems)
 * POST /api/milestones/:checkinId/stage1
 */
router.post('/:checkinId/stage1', async (req, res) => {
  try {
    const { checkinId } = req.params;
    const userId = req.user.id;
    const { responses } = req.body;

    const checkinResult = await query(
      'SELECT * FROM milestone_checkins WHERE id = $1 AND user_id = $2',
      [checkinId, userId]
    );

    if (checkinResult.rows.length === 0) {
      return res.status(404).json({ error: 'Check-in not found' });
    }

    await query(
      `UPDATE milestone_checkins 
       SET responses = COALESCE(responses, '{}'::jsonb) || $1::jsonb,
           stage = 2,
           status = 'in_progress'
       WHERE id = $2`,
      [JSON.stringify({ stage1: responses }), checkinId]
    );

    res.json({ message: 'Stage 1 completed', stage: 2 });
  } catch (error) {
    console.error('Submit stage 1 error:', error);
    res.status(500).json({ error: 'Failed to submit stage 1' });
  }
});

/**
 * Submit stage 2 responses (Check-in questions)
 * POST /api/milestones/:checkinId/stage2
 */
router.post('/:checkinId/stage2', async (req, res) => {
  try {
    const { checkinId } = req.params;
    const userId = req.user.id;
    const { responses } = req.body;

    const checkinResult = await query(
      'SELECT * FROM milestone_checkins WHERE id = $1 AND user_id = $2',
      [checkinId, userId]
    );

    if (checkinResult.rows.length === 0) {
      return res.status(404).json({ error: 'Check-in not found' });
    }

    await query(
      `UPDATE milestone_checkins 
       SET responses = responses || $1::jsonb,
           stage = 3
       WHERE id = $2`,
      [JSON.stringify({ stage2: responses }), checkinId]
    );

    res.json({ message: 'Stage 2 completed', stage: 3 });
  } catch (error) {
    console.error('Submit stage 2 error:', error);
    res.status(500).json({ error: 'Failed to submit stage 2' });
  }
});

/**
 * Submit stage 3 and calculate improvement
 * POST /api/milestones/:checkinId/stage3
 */
router.post('/:checkinId/stage3', async (req, res) => {
  try {
    const { checkinId } = req.params;
    const userId = req.user.id;
    const { responses, current_state } = req.body;

    const checkinResult = await query(
      'SELECT * FROM milestone_checkins WHERE id = $1 AND user_id = $2',
      [checkinId, userId]
    );

    if (checkinResult.rows.length === 0) {
      return res.status(404).json({ error: 'Check-in not found' });
    }

    const checkin = checkinResult.rows[0];
    const pastResponses = typeof checkin.responses === 'string' 
      ? JSON.parse(checkin.responses) 
      : checkin.responses;

    // Calculate improvement
    const pastState = {
      mood_score: pastResponses.stage1?.mood_score || 5,
      confidence: pastResponses.stage1?.confidence || 5
    };

    const improvement = milestoneService.calculateImprovement(current_state, pastState);

    await query(
      `UPDATE milestone_checkins 
       SET responses = responses || $1::jsonb,
           improvement_metrics = $2,
           stage = 3,
           status = 'completed',
           completed_at = NOW()
       WHERE id = $3`,
      [
        JSON.stringify({ stage3: responses }),
        JSON.stringify(improvement),
        checkinId
      ]
    );

    res.json({
      message: 'Check-in completed',
      improvement_metrics: improvement
    });
  } catch (error) {
    console.error('Submit stage 3 error:', error);
    res.status(500).json({ error: 'Failed to submit stage 3' });
  }
});

module.exports = router;

