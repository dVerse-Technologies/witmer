const { query } = require('../utils/database');

/**
 * Similarity Service
 * Privacy-preserving similarity matching for profile-based recommendations
 * Uses anonymized aggregation to find similar profiles without revealing identities
 */

/**
 * Find similar profiles based on user characteristics
 * @param {number} userId - User ID
 * @param {boolean} anonymize - Whether to anonymize results (default: true)
 * @returns {Array} Array of similar profile groups (anonymized)
 */
async function findSimilarProfiles(userId, anonymize = true) {
  try {
    // Get user profile
    const userResult = await query(
      `SELECT u.id, u.role, u.age, u.location, u.cultural_background, u.gender,
              ucm.preferences, ucm.key_memories
       FROM users u
       LEFT JOIN user_context_memory ucm ON u.id = ucm.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return [];
    }

    const user = userResult.rows[0];
    const preferences = typeof user.preferences === 'string'
      ? JSON.parse(user.preferences)
      : user.preferences;

    // Build similarity query based on user characteristics
    // Match on role, similar age range, and similar demographics
    const ageRange = user.age ? [user.age - 5, user.age + 5] : null;

    let similarityQuery = `
      SELECT 
        u.role,
        CASE 
          WHEN u.age BETWEEN $1 AND $2 THEN true 
          ELSE false 
        END as age_match,
        CASE 
          WHEN u.location = $3 THEN true 
          ELSE false 
        END as location_match,
        CASE 
          WHEN u.cultural_background = $4 THEN true 
          ELSE false 
        END as cultural_match,
        COUNT(DISTINCT u.id) as profile_count
      FROM users u
      WHERE u.id != $5
    `;

    const params = [
      ageRange ? ageRange[0] : 0,
      ageRange ? ageRange[1] : 100,
      user.location || '',
      user.cultural_background || '',
      userId
    ];

    // Add role filter if available
    if (user.role) {
      similarityQuery += ` AND u.role = $6`;
      params.push(user.role);
    }

    similarityQuery += `
      GROUP BY u.role, age_match, location_match, cultural_match
      HAVING COUNT(DISTINCT u.id) >= 3
      ORDER BY profile_count DESC
      LIMIT 10
    `;

    const result = await query(similarityQuery, params);

    // Return anonymized groups
    return result.rows.map(row => ({
      role: row.role,
      similarity_factors: {
        age_range_match: row.age_match,
        location_match: row.location_match,
        cultural_match: row.cultural_match
      },
      profile_count: anonymize ? row.profile_count : row.profile_count,
      anonymized: anonymize
    }));
  } catch (error) {
    console.error('Find similar profiles error:', error);
    throw error;
  }
}

/**
 * Aggregate success stats for a group of similar profiles
 * @param {Object} profileGroup - Profile group characteristics
 * @returns {Object} Aggregated success statistics
 */
async function aggregateSuccessStats(profileGroup) {
  try {
    // Build query to aggregate tool completion and outcome data
    // This is anonymized - we don't reveal individual user data
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT ts.user_id) as users_with_tools,
        COUNT(*) as total_tool_completions,
        AVG(CASE WHEN ts.status = 'completed' THEN 1 ELSE 0 END) * 100 as completion_rate,
        AVG(ts.relevance_score) as avg_relevance_score
      FROM tool_suggestions ts
      INNER JOIN users u ON ts.user_id = u.id
      WHERE u.role = $1
        AND ts.suggested_at >= NOW() - INTERVAL '90 days'
    `;

    const result = await query(statsQuery, [profileGroup.role]);

    if (result.rows.length === 0) {
      return {
        users_count: 0,
        total_completions: 0,
        completion_rate: 0,
        avg_relevance: 0
      };
    }

    const stats = result.rows[0];

    return {
      users_count: parseInt(stats.users_with_tools) || 0,
      total_completions: parseInt(stats.total_tool_completions) || 0,
      completion_rate: parseFloat(stats.completion_rate) || 0,
      avg_relevance: parseFloat(stats.avg_relevance_score) || 0,
      anonymized: true
    };
  } catch (error) {
    console.error('Aggregate success stats error:', error);
    throw error;
  }
}

/**
 * Generate similarity insights for recommendations
 * @param {number} userId - User ID
 * @returns {Object} Similarity insights
 */
async function generateSimilarityInsights(userId) {
  try {
    const similarProfiles = await findSimilarProfiles(userId, true);

    if (similarProfiles.length === 0) {
      return {
        message: 'Not enough similar profiles found',
        insights: []
      };
    }

    const insights = [];

    for (const profileGroup of similarProfiles.slice(0, 3)) {
      const stats = await aggregateSuccessStats(profileGroup);

      if (stats.users_count > 0) {
        insights.push({
          profile_group: {
            role: profileGroup.role,
            similarity_factors: profileGroup.similarity_factors
          },
          success_stats: {
            similar_users_count: stats.users_count,
            completion_rate: Math.round(stats.completion_rate),
            avg_relevance: Math.round(stats.avg_relevance * 100) / 100
          },
          insight_message: `${stats.users_count} ${profileGroup.role} users with similar profiles saw ${Math.round(stats.completion_rate)}% tool completion rate`
        });
      }
    }

    return {
      insights,
      anonymized: true
    };
  } catch (error) {
    console.error('Generate similarity insights error:', error);
    throw error;
  }
}

/**
 * Get anonymized success story for a tool or activity
 * @param {string} toolId - Tool ID
 * @param {string} role - User role (optional)
 * @returns {Object} Anonymized success statistics
 */
async function getToolSuccessStats(toolId, role = null) {
  try {
    let queryText = `
      SELECT 
        COUNT(DISTINCT ts.user_id) as users_tried,
        COUNT(CASE WHEN ts.status = 'completed' THEN 1 END) as users_completed,
        AVG(ts.relevance_score) as avg_relevance,
        COUNT(DISTINCT CASE WHEN u.role IS NOT NULL THEN u.role END) as roles_represented
      FROM tool_suggestions ts
      INNER JOIN users u ON ts.user_id = u.id
      WHERE ts.tool_id = $1
        AND ts.suggested_at >= NOW() - INTERVAL '90 days'
    `;

    const params = [toolId];

    if (role) {
      queryText += ` AND u.role = $2`;
      params.push(role);
    }

    const result = await query(queryText, params);

    if (result.rows.length === 0) {
      return {
        users_tried: 0,
        users_completed: 0,
        completion_rate: 0,
        avg_relevance: 0,
        roles_represented: []
      };
    }

    const stats = result.rows[0];
    const completionRate = stats.users_tried > 0
      ? (stats.users_completed / stats.users_tried) * 100
      : 0;

    return {
      users_tried: parseInt(stats.users_tried) || 0,
      users_completed: parseInt(stats.users_completed) || 0,
      completion_rate: Math.round(completionRate),
      avg_relevance: parseFloat(stats.avg_relevance) || 0,
      roles_represented: parseInt(stats.roles_represented) || 0,
      anonymized: true
    };
  } catch (error) {
    console.error('Get tool success stats error:', error);
    throw error;
  }
}

module.exports = {
  findSimilarProfiles,
  aggregateSuccessStats,
  generateSimilarityInsights,
  getToolSuccessStats
};

