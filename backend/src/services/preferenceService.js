const { query } = require('../utils/database');

/**
 * Preference Service
 * Handles user preferences for tool format selection
 */

/**
 * Poll user for tool preference
 * @param {number} userId - User ID
 * @param {Array} options - Available tool options
 * @returns {Object} User's preference choice
 */
async function pollToolPreference(userId, options) {
  try {
    // Store preference options for user to choose
    const preferenceKey = `tool_preference_poll_${Date.now()}`;
    
    await query(
      `UPDATE user_context_memory 
       SET preferences = COALESCE(preferences, '{}'::jsonb) || $1::jsonb
       WHERE user_id = $2`,
      [
        JSON.stringify({ [preferenceKey]: { options, timestamp: new Date().toISOString() } }),
        userId
      ]
    );

    return {
      preference_key: preferenceKey,
      options: options
    };
  } catch (error) {
    console.error('Poll tool preference error:', error);
    throw error;
  }
}

/**
 * Store user preference
 * @param {number} userId - User ID
 * @param {string} preferenceType - Type of preference (e.g., 'tool_format')
 * @param {string} value - Preference value
 */
async function storePreference(userId, preferenceType, value) {
  try {
    await query(
      `UPDATE user_context_memory 
       SET preferences = COALESCE(preferences, '{}'::jsonb) || $1::jsonb
       WHERE user_id = $2`,
      [
        JSON.stringify({ [preferenceType]: value }),
        userId
      ]
    );
  } catch (error) {
    console.error('Store preference error:', error);
    throw error;
  }
}

/**
 * Get user preferences
 * @param {number} userId - User ID
 * @returns {Object} User preferences
 */
async function getUserPreferences(userId) {
  try {
    const result = await query(
      'SELECT preferences FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return {};
    }

    return typeof result.rows[0].preferences === 'string'
      ? JSON.parse(result.rows[0].preferences)
      : result.rows[0].preferences;
  } catch (error) {
    console.error('Get user preferences error:', error);
    return {};
  }
}

/**
 * Update user preferences
 * @param {number} userId - User ID
 * @param {Object} preferences - Preferences object to update
 * @returns {Object} Updated preferences
 */
async function updatePreferences(userId, preferences) {
  try {
    // Get current preferences
    const currentPrefs = await getUserPreferences(userId);
    
    // Merge new preferences with existing ones
    const updatedPrefs = {
      ...currentPrefs,
      ...preferences
    };

    // Update preferences in database
    await query(
      `UPDATE user_context_memory 
       SET preferences = $1::jsonb
       WHERE user_id = $2`,
      [JSON.stringify(updatedPrefs), userId]
    );

    return updatedPrefs;
  } catch (error) {
    console.error('Update preferences error:', error);
    throw error;
  }
}

module.exports = {
  pollToolPreference,
  storePreference,
  getUserPreferences,
  updatePreferences
};

