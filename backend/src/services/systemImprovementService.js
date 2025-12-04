const { query } = require('../utils/database');

/**
 * System Improvement Service
 * Systemic improvement triggers and automated interventions
 */

/**
 * Detect failure patterns
 * @returns {Array} Failure patterns
 */
async function detectFailurePatterns() {
  try {
    // Find tools with low completion rates
    const lowCompletionResult = await query(
      `SELECT tool_id, 
         COUNT(*) as total_suggestions,
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as completions
       FROM tool_suggestions
       GROUP BY tool_id
       HAVING COUNT(*) > 10 
         AND COUNT(CASE WHEN status = 'completed' THEN 1 END)::float / COUNT(*) < 0.3
       LIMIT 10`
    );

    return lowCompletionResult.rows.map(row => ({
      tool_id: row.tool_id,
      completion_rate: (row.completions / row.total_suggestions) * 100,
      type: 'low_completion'
    }));
  } catch (error) {
    console.error('Detect failure patterns error:', error);
    return [];
  }
}

/**
 * Suggest Gym enhancements
 * @param {Array} patterns - Failure patterns
 * @returns {Array} Enhancement suggestions
 */
function suggestGymEnhancements(patterns) {
  return patterns.map(pattern => ({
    type: 'tool_enhancement',
    tool_id: pattern.tool_id,
    suggestion: `Tool ${pattern.tool_id} has low completion rate. Consider enhancing instructions or breaking into smaller steps.`
  }));
}

module.exports = {
  detectFailurePatterns,
  suggestGymEnhancements
};

