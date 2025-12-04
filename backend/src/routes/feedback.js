const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const feedbackService = require('../services/feedbackService');

const router = express.Router();

router.use(authenticateToken);

/**
 * Submit tool feedback
 * POST /api/feedback/tool
 */
router.post('/tool', async (req, res) => {
  try {
    const { tool_id, tool_relevance_score, short_term_outcome, outcome_indicators } = req.body;
    const userId = req.user.id;

    if (!tool_id || !tool_relevance_score) {
      return res.status(400).json({ 
        error: 'Missing required fields: tool_id, tool_relevance_score' 
      });
    }

    const feedback = await feedbackService.collectToolFeedback(
      userId,
      tool_id,
      tool_relevance_score,
      short_term_outcome,
      outcome_indicators
    );

    res.json({
      message: 'Feedback submitted successfully',
      feedback
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

/**
 * Get aggregated feedback for a tool
 * GET /api/feedback/tool/:toolId
 */
router.get('/tool/:toolId', async (req, res) => {
  try {
    const { toolId } = req.params;
    const feedback = await feedbackService.getFeedbackForTool(toolId);

    res.json(feedback);
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ error: 'Failed to get feedback' });
  }
});

module.exports = router;

