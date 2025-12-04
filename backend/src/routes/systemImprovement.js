const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const systemImprovementService = require('../services/systemImprovementService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Get active system improvement triggers
 * GET /api/system-improvement/triggers
 */
router.get('/triggers', async (req, res) => {
  try {
    const userId = req.user.id;

    // Verify user is enterprise admin
    const userResult = await query(
      'SELECT role FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || userResult.rows[0].role !== 'enterprise_admin') {
      return res.status(403).json({ error: 'Enterprise admin access required' });
    }

    const result = await query(
      'SELECT * FROM system_improvement_triggers WHERE active = true ORDER BY triggered_count DESC',
      []
    );

    res.json({ triggers: result.rows });
  } catch (error) {
    console.error('Get triggers error:', error);
    res.status(500).json({ error: 'Failed to get triggers' });
  }
});

/**
 * Trigger auto-intervention
 * POST /api/system-improvement/auto-intervention
 */
router.post('/auto-intervention', async (req, res) => {
  try {
    const { condition, action } = req.body;
    const userId = req.user.id;

    // Verify user is enterprise admin
    const userResult = await query(
      'SELECT role FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || userResult.rows[0].role !== 'enterprise_admin') {
      return res.status(403).json({ error: 'Enterprise admin access required' });
    }

    // Detect failure patterns
    const patterns = await systemImprovementService.detectFailurePatterns();
    const enhancements = systemImprovementService.suggestGymEnhancements(patterns);

    res.json({
      patterns_detected: patterns.length,
      enhancements_suggested: enhancements,
      message: 'System improvement analysis completed'
    });
  } catch (error) {
    console.error('Auto intervention error:', error);
    res.status(500).json({ error: 'Failed to trigger auto-intervention' });
  }
});

module.exports = router;

