const { query } = require('../utils/database');
const similarityService = require('./similarityService');
const templateService = require('./templateService');

/**
 * Pattern Matching Service
 * Finds similar problems and success patterns for problem-solving insights
 */

/**
 * Find similar problems in the database
 * @param {string} problemDescription - Problem description
 * @param {Object} userProfile - User profile data
 * @returns {Array} Similar problems with success patterns
 */
async function findSimilarProblems(problemDescription, userProfile) {
  try {
    // Search problem decomposition sessions for similar problems
    const problemKeywords = problemDescription.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    
    const similarProblemsResult = await query(
      `SELECT DISTINCT 
         pds.original_problem,
         pds.framework_type,
         pds.decomposition_result,
         COUNT(*) as occurrence_count
       FROM problem_decomposition_sessions pds
       INNER JOIN users u ON pds.user_id = u.id
       WHERE pds.status = 'completed'
         AND (
           ${problemKeywords.map((_, i) => `pds.original_problem ILIKE $${i + 1}`).join(' OR ')}
         )
         ${userProfile.role ? `AND u.role = $${problemKeywords.length + 1}` : ''}
       GROUP BY pds.original_problem, pds.framework_type, pds.decomposition_result
       ORDER BY occurrence_count DESC
       LIMIT 10`,
      userProfile.role 
        ? [...problemKeywords.map(k => `%${k}%`), userProfile.role]
        : problemKeywords.map(k => `%${k}%`)
    );

    return similarProblemsResult.rows.map(row => ({
      problem: row.original_problem,
      framework: row.framework_type,
      occurrence_count: parseInt(row.occurrence_count),
      decomposition_result: typeof row.decomposition_result === 'string'
        ? JSON.parse(row.decomposition_result)
        : row.decomposition_result
    }));
  } catch (error) {
    console.error('Find similar problems error:', error);
    return [];
  }
}

/**
 * Get success patterns for a problem type
 * @param {string} problemType - Type of problem
 * @param {string} role - User role
 * @returns {Object} Success patterns and statistics
 */
async function getSuccessPatterns(problemType, role) {
  try {
    // Get activity templates for this problem type and role
    const templates = await templateService.findMatchingTemplates(role, problemType, {}, 10);

    if (templates.length === 0) {
      return {
        problem_type: problemType,
        role: role,
        success_rate: 0,
        patterns: []
      };
    }

    // Calculate aggregate success rate
    const totalSuccessRate = templates.reduce((sum, t) => sum + (t.success_rate || 0), 0);
    const avgSuccessRate = totalSuccessRate / templates.length;

    // Get common tool sequences
    const toolSequences = templates.map(t => t.tool_sequence).filter(Boolean);

    return {
      problem_type: problemType,
      role: role,
      success_rate: Math.round(avgSuccessRate),
      template_count: templates.length,
      patterns: templates.slice(0, 5).map(t => ({
        zone_mapping: t.zone_mapping,
        tool_sequence: t.tool_sequence,
        success_rate: t.success_rate,
        usage_count: t.usage_count
      }))
    };
  } catch (error) {
    console.error('Get success patterns error:', error);
    throw error;
  }
}

/**
 * Generate reassuring insights for a user's problem
 * @param {number} userId - User ID
 * @param {string} problem - Problem description
 * @returns {Object} Reassuring insights with success statistics
 */
async function generateReassuringInsights(userId, problem) {
  try {
    // Get user profile
    const userResult = await query(
      'SELECT role, age, location FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return { insights: [] };
    }

    const userProfile = userResult.rows[0];

    // Find similar problems
    const similarProblems = await findSimilarProblems(problem, userProfile);

    // Get success patterns
    const successPatterns = await getSuccessPatterns(problem, userProfile.role);

    // Generate similarity insights
    const similarityInsights = await similarityService.generateSimilarityInsights(userId);

    const insights = [];

    // Add similar problem insights
    if (similarProblems.length > 0) {
      const topSimilar = similarProblems[0];
      insights.push({
        type: 'similar_problem',
        message: `Similar profiles have resolved this type of problem. ${topSimilar.occurrence_count} users have worked through similar challenges.`,
        data: {
          occurrence_count: topSimilar.occurrence_count
        }
      });
    }

    // Add success pattern insights
    if (successPatterns.success_rate > 0) {
      insights.push({
        type: 'success_pattern',
        message: `${successPatterns.success_rate}% of ${userProfile.role} users with similar problems saw success using recommended tools.`,
        data: {
          success_rate: successPatterns.success_rate,
          template_count: successPatterns.template_count
        }
      });
    }

    // Add similarity insights
    if (similarityInsights.insights && similarityInsights.insights.length > 0) {
      similarityInsights.insights.forEach(insight => {
        insights.push({
          type: 'similarity',
          message: insight.insight_message,
          data: insight.success_stats
        });
      });
    }

    return {
      insights,
      anonymized: true
    };
  } catch (error) {
    console.error('Generate reassuring insights error:', error);
    return { insights: [] };
  }
}

module.exports = {
  findSimilarProblems,
  getSuccessPatterns,
  generateReassuringInsights
};

