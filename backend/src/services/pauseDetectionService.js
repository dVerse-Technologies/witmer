const { query } = require('../utils/database');

/**
 * Pause Detection Service
 * Detects activity pauses and suggests alternatives
 */

/**
 * Track activity start
 * @param {number} userId - User ID
 * @param {string} toolId - Tool ID
 * @returns {Object} Activity tracking record
 */
async function trackActivityStart(userId, toolId) {
  try {
    const result = await query(
      `INSERT INTO activity_engagement (user_id, tool_id, started_at)
       VALUES ($1, $2, NOW())
       RETURNING *`,
      [userId, toolId]
    );

    // Update tool_suggestions
    await query(
      `UPDATE tool_suggestions 
       SET started_at = NOW(), status = 'in_progress'
       WHERE user_id = $1 AND tool_id = $2 AND status = 'pending'`,
      [userId, toolId]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Track activity start error:', error);
    throw error;
  }
}

/**
 * Detect pause in activity
 * @param {number} userId - User ID
 * @param {string} toolId - Tool ID
 * @returns {boolean} True if pause detected
 */
async function detectPause(userId, toolId) {
  try {
    const result = await query(
      `SELECT started_at, last_activity, time_spent_seconds
       FROM tool_suggestions
       WHERE user_id = $1 AND tool_id = $2 AND status = 'in_progress'`,
      [userId, toolId]
    );

    if (result.rows.length === 0) {
      return false;
    }

    const activity = result.rows[0];
    const now = new Date();
    const startedAt = new Date(activity.started_at);
    const timeSinceStart = (now - startedAt) / 1000; // seconds

    // Consider paused if no activity for 5 minutes and started more than 2 minutes ago
    const lastActivity = activity.last_activity ? new Date(activity.last_activity) : startedAt;
    const timeSinceLastActivity = (now - lastActivity) / 1000;

    return timeSinceLastActivity > 300 && timeSinceStart > 120; // 5 min pause, 2 min minimum
  } catch (error) {
    console.error('Detect pause error:', error);
    return false;
  }
}

/**
 * Suggest alternative activities
 * @param {number} userId - User ID
 * @param {string} pausedToolId - Paused tool ID
 * @param {string} originalProblem - Original problem
 * @returns {Array} Alternative activity suggestions
 */
async function suggestAlternatives(userId, pausedToolId, originalProblem) {
  try {
    // Get user's original problem context
    const problemResult = await query(
      `SELECT original_problem, decomposition_result
       FROM problem_decomposition_sessions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    // Get alternative tools from different zones
    const alternativesResult = await query(
      `SELECT DISTINCT tool_id 
       FROM tool_suggestions
       WHERE user_id = $1 
         AND tool_id != $2
         AND status IN ('pending', 'completed')
       LIMIT 5`,
      [userId, pausedToolId]
    );

    return alternativesResult.rows.map(r => ({
      tool_id: r.tool_id,
      reason: 'Alternative activity based on your original problem',
      original_problem: originalProblem
    }));
  } catch (error) {
    console.error('Suggest alternatives error:', error);
    return [];
  }
}

module.exports = {
  trackActivityStart,
  detectPause,
  suggestAlternatives
};

