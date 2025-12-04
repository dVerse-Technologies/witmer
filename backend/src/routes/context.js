const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');

const router = express.Router();

// All context routes require authentication
router.use(authenticateToken);

// Get user context memory
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    res.json({ context: result.rows[0] });
  } catch (error) {
    console.error('Get context error:', error);
    res.status(500).json({ error: 'Failed to get user context' });
  }
});

// Update user preferences
router.put('/preferences', async (req, res) => {
  try {
    const userId = req.user.id;
    const { preferences } = req.body;

    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({ error: 'Invalid preferences format' });
    }

    // Get current preferences
    const currentResult = await query(
      'SELECT preferences FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    // Merge with existing preferences
    const currentPreferences = currentResult.rows[0].preferences || {};
    const updatedPreferences = { ...currentPreferences, ...preferences };

    await query(
      'UPDATE user_context_memory SET preferences = $1, updated_at = NOW() WHERE user_id = $2',
      [JSON.stringify(updatedPreferences), userId]
    );

    res.json({
      message: 'Preferences updated successfully',
      preferences: updatedPreferences
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// Update time awareness
router.put('/time-awareness', async (req, res) => {
  try {
    const userId = req.user.id;
    const { timezone, preferred_times } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (timezone) {
      updates.push(`timezone = $${paramCount++}`);
      values.push(timezone);
    }

    if (preferred_times) {
      updates.push(`preferred_times = $${paramCount++}`);
      values.push(JSON.stringify(preferred_times));
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No time awareness data provided' });
    }

    updates.push(`updated_at = NOW()`);
    values.push(userId);

    await query(
      `UPDATE user_context_memory 
       SET ${updates.join(', ')} 
       WHERE user_id = $${paramCount}`,
      values
    );

    res.json({ message: 'Time awareness updated successfully' });
  } catch (error) {
    console.error('Update time awareness error:', error);
    res.status(500).json({ error: 'Failed to update time awareness' });
  }
});

module.exports = router;

