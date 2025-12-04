const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const pauseDetectionService = require('../services/pauseDetectionService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Start activity tracking
 * POST /api/activity/start
 */
router.post('/start', async (req, res) => {
  try {
    const { tool_id } = req.body;
    const userId = req.user.id;

    if (!tool_id) {
      return res.status(400).json({ error: 'Missing required field: tool_id' });
    }

    const activity = await pauseDetectionService.trackActivityStart(userId, tool_id);

    res.json({
      message: 'Activity tracking started',
      activity
    });
  } catch (error) {
    console.error('Start activity tracking error:', error);
    res.status(500).json({ error: 'Failed to start activity tracking' });
  }
});

/**
 * Record activity pause
 * POST /api/activity/pause
 */
router.post('/pause', async (req, res) => {
  try {
    const { tool_id } = req.body;
    const userId = req.user.id;

    if (!tool_id) {
      return res.status(400).json({ error: 'Missing required field: tool_id' });
    }

    const isPaused = await pauseDetectionService.detectPause(userId, tool_id);

    if (isPaused) {
      // Update activity engagement
      await query(
        `UPDATE activity_engagement 
         SET paused_at = NOW()
         WHERE user_id = $1 AND tool_id = $2 AND paused_at IS NULL
         ORDER BY started_at DESC LIMIT 1`,
        [userId, tool_id]
      );
    }

    res.json({
      paused: isPaused,
      message: isPaused ? 'Pause detected' : 'No pause detected'
    });
  } catch (error) {
    console.error('Record pause error:', error);
    res.status(500).json({ error: 'Failed to record pause' });
  }
});

/**
 * Get alternative activity suggestions
 * GET /api/activity/:activityId/alternatives
 */
router.get('/:activityId/alternatives', async (req, res) => {
  try {
    const { activityId } = req.params;
    const userId = req.user.id;

    // Get activity details
    const activityResult = await query(
      `SELECT tool_id, original_problem 
       FROM activity_engagement ae
       LEFT JOIN problem_decomposition_sessions pds ON ae.user_id = pds.user_id
       WHERE ae.id = $1 AND ae.user_id = $2
       ORDER BY pds.created_at DESC LIMIT 1`,
      [activityId, userId]
    );

    if (activityResult.rows.length === 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    const activity = activityResult.rows[0];
    const alternatives = await pauseDetectionService.suggestAlternatives(
      userId,
      activity.tool_id,
      activity.original_problem || 'General problem'
    );

    res.json({
      alternatives,
      original_tool: activity.tool_id
    });
  } catch (error) {
    console.error('Get alternatives error:', error);
    res.status(500).json({ error: 'Failed to get alternatives' });
  }
});

module.exports = router;

