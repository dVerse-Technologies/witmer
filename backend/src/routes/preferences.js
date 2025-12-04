const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const preferenceService = require('../services/preferenceService');

const router = express.Router();

router.use(authenticateToken);

/**
 * Submit preference choice
 * POST /api/preferences/poll
 */
router.post('/poll', async (req, res) => {
  try {
    const { preference_type, value } = req.body;
    const userId = req.user.id;

    if (!preference_type || !value) {
      return res.status(400).json({ 
        error: 'Missing required fields: preference_type, value' 
      });
    }

    await preferenceService.storePreference(userId, preference_type, value);

    res.json({
      message: 'Preference saved successfully',
      preference_type,
      value
    });
  } catch (error) {
    console.error('Submit preference error:', error);
    res.status(500).json({ error: 'Failed to save preference' });
  }
});

/**
 * Get user preferences
 * GET /api/preferences
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const preferences = await preferenceService.getUserPreferences(userId);

    res.json({ preferences });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

/**
 * Update user preferences
 * PUT /api/preferences
 * Body: { tool_format: string, notification_enabled: boolean, ... }
 */
router.put('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const preferences = req.body;

    if (!preferences || Object.keys(preferences).length === 0) {
      return res.status(400).json({ error: 'Missing preferences data' });
    }

    const updated = await preferenceService.updatePreferences(userId, preferences);

    res.json({ preferences: updated });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

module.exports = router;

