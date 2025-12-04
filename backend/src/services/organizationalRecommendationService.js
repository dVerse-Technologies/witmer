const { query } = require('../utils/database');

/**
 * Organizational Recommendation Service
 * Prescriptive organizational recommendations based on data patterns
 */

/**
 * Analyze department patterns
 * @param {number} organizationId - Organization ID
 * @param {string} department - Department name
 * @returns {Object} Department patterns
 */
async function analyzeDepartmentPatterns(organizationId, department) {
  try {
    // Get users in department
    const usersResult = await query(
      `SELECT u.id 
       FROM users u
       INNER JOIN organization_users ou ON u.id = ou.user_id
       WHERE ou.organization_id = $1
         AND u.onboarding_data->>'department' = $2`,
      [organizationId, department]
    );

    const userIds = usersResult.rows.map(r => r.id);

    if (userIds.length === 0) {
      return { patterns: [] };
    }

    // Analyze problem patterns
    const problemsResult = await query(
      `SELECT original_problem, COUNT(*) as frequency
       FROM problem_decomposition_sessions
       WHERE user_id = ANY($1::int[])
       GROUP BY original_problem
       ORDER BY frequency DESC
       LIMIT 5`,
      [userIds]
    );

    return {
      department: department,
      user_count: userIds.length,
      common_problems: problemsResult.rows
    };
  } catch (error) {
    console.error('Analyze department patterns error:', error);
    throw error;
  }
}

/**
 * Generate prescriptive recommendations
 * @param {Object} patterns - Data patterns
 * @returns {Array} Prescriptive recommendations
 */
function generatePrescriptiveRecommendations(patterns) {
  const recommendations = [];

  if (patterns.common_problems && patterns.common_problems.length > 0) {
    const topProblem = patterns.common_problems[0];
    recommendations.push({
      type: 'mandatory_module',
      message: `Teams in ${patterns.department} struggle with ${topProblem.original_problem}. Mandate the 'Focus Zone' onboarding module.`,
      priority: 'high'
    });
  }

  return recommendations;
}

module.exports = {
  analyzeDepartmentPatterns,
  generatePrescriptiveRecommendations
};

