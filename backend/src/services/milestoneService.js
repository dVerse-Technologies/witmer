const { query } = require('../utils/database');

/**
 * Milestone Service
 * Multi-stage milestone check-ins with improvement tracking
 */

/**
 * Schedule milestone check-in
 * @param {number} userId - User ID
 * @param {number} problemId - Problem decomposition session ID
 * @param {Array} tools - Suggested tools
 * @param {string} milestoneType - '7_days', '14_days', '30_days', '90_days'
 * @returns {Object} Scheduled check-in
 */
async function scheduleMilestoneCheckin(userId, problemId, tools, milestoneType) {
  try {
    const daysMap = { '7_days': 7, '14_days': 14, '30_days': 30, '90_days': 90 };
    const days = daysMap[milestoneType] || 30;
    
    const scheduledAt = new Date();
    scheduledAt.setDate(scheduledAt.getDate() + days);

    const questions = [
      {
        stage: 1,
        question: 'How are you feeling about the task you had difficulty back then?',
        type: 'scale',
        scale: { min: 1, max: 10 }
      },
      {
        stage: 2,
        question: 'What similar task did you recently do like that?',
        type: 'text'
      },
      {
        stage: 3,
        question: 'How did you feel doing that?',
        type: 'scale',
        scale: { min: 1, max: 10 }
      }
    ];

    const result = await query(
      `INSERT INTO milestone_checkins 
       (user_id, original_problem_id, original_tools, milestone_type, questions, scheduled_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        userId,
        problemId,
        JSON.stringify(tools),
        milestoneType,
        JSON.stringify(questions),
        scheduledAt
      ]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Schedule milestone checkin error:', error);
    throw error;
  }
}

/**
 * Get past problems for a user
 * @param {number} userId - User ID
 * @returns {Array} Past problems
 */
async function getPastProblems(userId) {
  try {
    const result = await query(
      `SELECT id, original_problem, decomposition_result, created_at
       FROM problem_decomposition_sessions
       WHERE user_id = $1 AND status = 'completed'
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    );

    return result.rows.map(row => ({
      ...row,
      decomposition_result: typeof row.decomposition_result === 'string'
        ? JSON.parse(row.decomposition_result)
        : row.decomposition_result
    }));
  } catch (error) {
    console.error('Get past problems error:', error);
    return [];
  }
}

/**
 * Calculate improvement metrics
 * @param {Object} currentState - Current state data
 * @param {Object} pastState - Past state data
 * @returns {Object} Improvement metrics
 */
function calculateImprovement(currentState, pastState) {
  const improvement = {
    mood_improvement: currentState.mood_score - pastState.mood_score,
    confidence_improvement: currentState.confidence - pastState.confidence,
    overall_improvement: ((currentState.mood_score + currentState.confidence) / 2) - 
                         ((pastState.mood_score + pastState.confidence) / 2)
  };

  return improvement;
}

module.exports = {
  scheduleMilestoneCheckin,
  getPastProblems,
  calculateImprovement
};

