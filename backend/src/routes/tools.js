const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const toolService = require('../services/toolService');

const router = express.Router();

// All tool routes require authentication
router.use(authenticateToken);

// Get tool suggestions based on recent mood
router.get('/suggestions', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user context
    const contextResult = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    const userContext = contextResult.rows[0];

    // Get recent mood data (last 5 messages average)
    const moodResult = await query(
      `SELECT AVG(mood_score) as avg_mood, 
              MODE() WITHIN GROUP (ORDER BY sentiment) as most_common_sentiment,
              array_agg(DISTINCT sentiment) as sentiments
       FROM chat_messages 
       WHERE user_id = $1 
       AND timestamp > NOW() - INTERVAL '24 hours'
       LIMIT 5`,
      [userId]
    );

    const recentMood = {
      mood_score: parseFloat(moodResult.rows[0]?.avg_mood) || 5,
      sentiment: moodResult.rows[0]?.most_common_sentiment || 'neutral',
      emotions: []
    };

    // Get tool suggestions
    const suggestions = await toolService.getToolSuggestions(recentMood, userContext);

    // Store suggestions in database
    for (const tool of suggestions) {
      await query(
        `INSERT INTO tool_suggestions (user_id, tool_id, suggested_at, status, relevance_score)
         VALUES ($1, $2, NOW(), 'pending', $3)
         ON CONFLICT DO NOTHING`,
        [userId, tool.id, tool.priority === 'high' ? 0.9 : 0.7]
      );
    }

    res.json({
      suggestions,
      mood_context: recentMood
    });
  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({ error: 'Failed to get tool suggestions' });
  }
});

// Mark tool as completed
router.post('/complete', async (req, res) => {
  try {
    const { tool_id, completion_data } = req.body;
    const userId = req.user.id;

    if (!tool_id) {
      return res.status(400).json({ error: 'Tool ID is required' });
    }

    // Update suggestion status
    await query(
      `UPDATE tool_suggestions 
       SET status = 'completed', completed_at = NOW() 
       WHERE user_id = $1 AND tool_id = $2`,
      [userId, tool_id]
    );

    // Mark in tool service
    await toolService.markToolCompleted(userId, tool_id, completion_data);

    // Update progress
    await query(
      `INSERT INTO user_progress (user_id, date, tools_completed)
       VALUES ($1, CURRENT_DATE, 1)
       ON CONFLICT (user_id, date) 
       DO UPDATE SET tools_completed = user_progress.tools_completed + 1`,
      [userId]
    );

    res.json({ message: 'Tool marked as completed' });
  } catch (error) {
    console.error('Complete tool error:', error);
    res.status(500).json({ error: 'Failed to mark tool as completed' });
  }
});

// Get tool history
router.get('/history', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;

    const result = await query(
      `SELECT tool_id, suggested_at, completed_at, status, relevance_score
       FROM tool_suggestions
       WHERE user_id = $1
       ORDER BY suggested_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    res.json({ history: result.rows });
  } catch (error) {
    console.error('Get tool history error:', error);
    res.status(500).json({ error: 'Failed to get tool history' });
  }
});

module.exports = router;

