const { query } = require('../utils/database');

/**
 * Feedback Service
 * Two-tiered feedback collection (tool relevance + outcome)
 */

/**
 * Collect tool feedback
 * @param {number} userId - User ID
 * @param {string} toolId - Tool ID
 * @param {number} relevanceScore - Relevance score (1-10)
 * @param {string} outcome - Short-term outcome
 * @param {Object} outcomeIndicators - Outcome indicators
 * @returns {Object} Feedback record
 */
async function collectToolFeedback(userId, toolId, relevanceScore, outcome, outcomeIndicators = {}) {
  try {
    const result = await query(
      `INSERT INTO tool_feedback 
       (user_id, tool_id, tool_relevance_score, short_term_outcome, outcome_indicators)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, toolId, relevanceScore, outcome, JSON.stringify(outcomeIndicators)]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Collect tool feedback error:', error);
    throw error;
  }
}

/**
 * Get aggregated feedback for a tool
 * @param {string} toolId - Tool ID
 * @returns {Object} Aggregated feedback statistics
 */
async function getFeedbackForTool(toolId) {
  try {
    const result = await query(
      `SELECT 
         AVG(tool_relevance_score) as avg_relevance,
         COUNT(*) as total_feedback,
         COUNT(CASE WHEN short_term_outcome IS NOT NULL THEN 1 END) as outcomes_reported
       FROM tool_feedback
       WHERE tool_id = $1`,
      [toolId]
    );

    return {
      tool_id: toolId,
      avg_relevance: parseFloat(result.rows[0].avg_relevance) || 0,
      total_feedback: parseInt(result.rows[0].total_feedback) || 0,
      outcomes_reported: parseInt(result.rows[0].outcomes_reported) || 0
    };
  } catch (error) {
    console.error('Get feedback for tool error:', error);
    throw error;
  }
}

/**
 * Calculate outcome-weighted score
 * @param {Object} feedback - Feedback object
 * @returns {number} Weighted score
 */
function calculateOutcomeWeight(feedback) {
  // Outcome data gets 70% weight, satisfaction gets 30%
  const outcomeWeight = feedback.outcome_achieved ? 0.7 : 0;
  const satisfactionWeight = (feedback.tool_relevance_score / 10) * 0.3;
  return outcomeWeight + satisfactionWeight;
}

module.exports = {
  collectToolFeedback,
  getFeedbackForTool,
  calculateOutcomeWeight
};

