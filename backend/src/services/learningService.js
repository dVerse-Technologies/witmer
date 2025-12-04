const { query } = require('../utils/database');

/**
 * Learning Service
 * Outcome-weighted learning algorithm (outcome > satisfaction)
 */

/**
 * Calculate outcome weight
 * @param {Object} feedback - Feedback data
 * @returns {number} Outcome weight
 */
function calculateOutcomeWeight(feedback) {
  // Outcome gets 70% weight, satisfaction gets 30%
  const outcomeValue = feedback.outcome_achieved ? 1.0 : 0.0;
  const satisfactionValue = (feedback.satisfaction_score || 5) / 10;
  
  return (outcomeValue * 0.7) + (satisfactionValue * 0.3);
}

/**
 * Update recommendation weights based on outcome data
 * @param {string} toolId - Tool ID
 * @param {Object} outcomeData - Outcome data
 */
async function updateRecommendationWeights(toolId, outcomeData) {
  try {
    const outcomeWeight = calculateOutcomeWeight(outcomeData);
    
    await query(
      `INSERT INTO learning_weights (tool_id, outcome_weight, total_outcomes)
       VALUES ($1, $2, 1)
       ON CONFLICT ON CONSTRAINT unique_learning_weights_tool_id
       DO UPDATE SET 
         outcome_weight = (learning_weights.outcome_weight * learning_weights.total_outcomes + $2) / (learning_weights.total_outcomes + 1),
         total_outcomes = learning_weights.total_outcomes + 1,
         updated_at = NOW()`,
      [toolId, outcomeWeight]
    );
  } catch (error) {
    console.error('Update recommendation weights error:', error);
    throw error;
  }
}

module.exports = {
  calculateOutcomeWeight,
  updateRecommendationWeights
};

