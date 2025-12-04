const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const recommendationService = require('../services/recommendationService');
const { query } = require('../utils/database');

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

/**
 * Get content recommendations
 * GET /api/recommendations/content
 */
router.get('/content', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    const recommendations = await recommendationService.getRecommendations(userId, limit);

    // Filter to content-type recommendations
    // Handle both 'type' and 'content_type' fields, and check content_type from database
    const contentRecommendations = recommendations.filter(rec => {
      const contentType = rec.content_type || rec.type || rec.category;
      return contentType === 'content' || contentType === 'program' || contentType === 'masterclass';
    });

    // Always return array, even if empty
    res.json({ recommendations: contentRecommendations || [] });
  } catch (error) {
    console.error('Get content recommendations error:', error);
    res.status(500).json({ error: 'Failed to get content recommendations' });
  }
});

/**
 * Get tool suggestions
 * GET /api/recommendations/tools
 */
router.get('/tools', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;

    const recommendations = await recommendationService.getRecommendations(userId, limit);

    // Filter to tool-type recommendations
    // Handle both 'type' and 'content_type' fields
    const toolRecommendations = recommendations.filter(rec => {
      const contentType = rec.content_type || rec.type || rec.category;
      return contentType === 'tool' || contentType === 'phygital_tool';
    });

    // Always return array, even if empty
    res.json({ tools: toolRecommendations || [] });
  } catch (error) {
    console.error('Get tool recommendations error:', error);
    res.status(500).json({ error: 'Failed to get tool recommendations' });
  }
});

/**
 * Get recommendations in table format
 * POST /api/recommendations/table-format
 * Body: { problem_breakdown: {}, problem_type: string, role: string } (optional)
 */
router.post('/table-format', async (req, res) => {
  try {
    const userId = req.user.id;
    const { problem_breakdown, problem_type, role } = req.body;
    const limit = parseInt(req.query.limit) || 10;

    // Get user role if not provided
    let userRole = role;
    if (!userRole) {
      const userResult = await query(
        'SELECT role, onboarding_data FROM users WHERE id = $1',
        [userId]
      );
      if (userResult.rows.length > 0) {
        const onboardingData = typeof userResult.rows[0].onboarding_data === 'string'
          ? JSON.parse(userResult.rows[0].onboarding_data)
          : userResult.rows[0].onboarding_data;
        userRole = onboardingData.role || userResult.rows[0].role;
      }
    }

    const recommendations = await recommendationService.getRecommendations(userId, limit);
    const tableFormat = recommendationService.formatRecommendationsAsTable(
      recommendations,
      problem_breakdown,
      problem_type,
      userRole
    );

    res.json({
      recommendations_table: tableFormat,
      count: tableFormat.length
    });
  } catch (error) {
    console.error('Get table format recommendations error:', error);
    res.status(500).json({ error: 'Failed to get table format recommendations' });
  }
});

module.exports = router;

