const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const gamificationService = require('../services/gamificationService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Get user badges
 * GET /api/gamification/badges
 */
router.get('/badges', async (req, res) => {
  try {
    const userId = req.user.id;
    const badges = await gamificationService.getUserBadges(userId);

    res.json({
      badges,
      count: badges.length
    });
  } catch (error) {
    console.error('Get badges error:', error);
    res.status(500).json({ error: 'Failed to get badges' });
  }
});

/**
 * Get streak information
 * GET /api/gamification/streaks
 */
router.get('/streaks', async (req, res) => {
  try {
    const userId = req.user.id;
    const streakInfo = await gamificationService.getStreakInfo(userId);

    res.json(streakInfo);
  } catch (error) {
    console.error('Get streaks error:', error);
    res.status(500).json({ error: 'Failed to get streak information' });
  }
});

/**
 * Update streak (called when user performs an activity)
 * POST /api/gamification/streaks/update
 */
router.post('/streaks/update', async (req, res) => {
  try {
    const userId = req.user.id;
    const streakInfo = await gamificationService.updateStreak(userId);

    res.json({
      message: 'Streak updated',
      ...streakInfo
    });
  } catch (error) {
    console.error('Update streak error:', error);
    res.status(500).json({ error: 'Failed to update streak' });
  }
});

/**
 * Check profile completion and award badges
 * GET /api/gamification/profile-completion
 */
router.get('/profile-completion', async (req, res) => {
  try {
    const userId = req.user.id;
    const completion = await gamificationService.checkProfileCompletionBadges(userId);

    res.json(completion);
  } catch (error) {
    console.error('Check profile completion error:', error);
    res.status(500).json({ error: 'Failed to check profile completion' });
  }
});

module.exports = router;

