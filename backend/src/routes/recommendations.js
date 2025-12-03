const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const recommendationService = require('../services/recommendationService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Get personalized recommendations
 * GET /api/recommendations
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    const recommendations = await recommendationService.getRecommendations(userId, limit);

    // Store recommendations in database
    for (const rec of recommendations) {
      await recommendationService.storeRecommendation(
        userId,
        rec.id,
        'ai_suggested',
        `Recommended based on your mood, preferences, and activity`,
        rec.relevance_score || 0.5
      );
    }

    res.json({ recommendations });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

/**
 * Mark recommendation as viewed/interacted
 * POST /api/recommendations/:content_id/interact
 */
router.post('/:content_id/interact', async (req, res) => {
  try {
    const { content_id } = req.params;
    const { status } = req.body; // 'viewed', 'started', 'completed', 'dismissed'
    const userId = req.user.id;

    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }

    await recommendationService.markRecommendationInteraction(userId, content_id, status);

    res.json({ message: 'Recommendation interaction recorded' });
  } catch (error) {
    console.error('Mark recommendation interaction error:', error);
    res.status(500).json({ error: 'Failed to record interaction' });
  }
});

/**
 * Get micro-habit suggestions
 * GET /api/recommendations/micro-habits
 */
router.get('/micro-habits', async (req, res) => {
  try {
    const userId = req.user.id;
    const count = parseInt(req.query.count) || 3;

    const suggestions = await recommendationService.getMicroHabitSuggestions(userId, count);

    res.json({ micro_habits: suggestions });
  } catch (error) {
    console.error('Get micro-habit suggestions error:', error);
    res.status(500).json({ error: 'Failed to get micro-habit suggestions' });
  }
});

module.exports = router;

