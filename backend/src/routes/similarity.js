const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const similarityService = require('../services/similarityService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Find similar users without exposing individual data
 * GET /api/similarity/match
 */
router.get('/match', async (req, res) => {
  try {
    const userId = req.user.id;
    const anonymize = req.query.anonymize !== 'false'; // Default to true

    const similarProfiles = await similarityService.findSimilarProfiles(userId, anonymize);

    res.json({
      similar_users: similarProfiles,
      count: similarProfiles.length,
      anonymized: anonymize
    });
  } catch (error) {
    console.error('Find similar profiles error:', error);
    res.status(500).json({ error: 'Failed to find similar profiles' });
  }
});

/**
 * Get similarity insights for recommendations
 * GET /api/similarity/insights
 */
router.get('/insights', async (req, res) => {
  try {
    const userId = req.user.id;

    const insights = await similarityService.generateSimilarityInsights(userId);

    res.json(insights);
  } catch (error) {
    console.error('Get similarity insights error:', error);
    res.status(500).json({ error: 'Failed to get similarity insights' });
  }
});

module.exports = router;

