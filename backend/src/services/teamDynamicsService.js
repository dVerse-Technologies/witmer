const { query } = require('../utils/database');
const aiService = require('./aiService');

/**
 * Generate unique ID for team analysis
 */
function generateUniqueId(teamId) {
  return `team_analysis_${teamId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Team Dynamics Service
 * LLM-based team dynamics analysis with unique ID storage
 */

/**
 * Analyze team dynamics using LLM
 * @param {number} teamId - Team ID
 * @returns {Object} Analysis with unique ID
 */
async function analyzeTeamDynamics(teamId) {
  try {
    // Get team members and their assessment data
    const membersResult = await query(
      `SELECT u.id, u.role, ucm.key_memories, ucm.preferences
       FROM team_members tm
       INNER JOIN users u ON tm.user_id = u.id
       LEFT JOIN user_context_memory ucm ON u.id = ucm.user_id
       WHERE tm.team_id = $1`,
      [teamId]
    );

    // Aggregate anonymized data
    const teamData = {
      team_size: membersResult.rows.length,
      roles: membersResult.rows.map(r => r.role).filter(Boolean),
      anonymized_profiles: membersResult.rows.map((r, index) => ({
        profile_id: `profile_${index}`,
        role: r.role
      }))
    };

    // Use LLM to analyze team dynamics
    const analysisPrompt = `Analyze the following team dynamics data and provide insights:

Team Size: ${teamData.team_size}
Roles: ${teamData.roles.join(', ')}

Provide analysis of:
1. Team conflict styles
2. Communication patterns
3. Collaboration gaps
4. Recommended team-level interventions

Format as JSON.`;

    const aiResponse = await aiService.generateChatResponse(analysisPrompt, null, null, []);
    
    // Generate unique ID
    const uniqueId = generateUniqueId(teamId);

    // Parse AI response (simplified - in production, use structured output)
    const analysisData = {
      team_size: teamData.team_size,
      roles: teamData.roles,
      analysis: aiResponse.response
    };

    // Store analysis
    const result = await query(
      `INSERT INTO team_dynamics_analysis 
       (team_id, analysis_unique_id, analysis_data, generated_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING *`,
      [teamId, uniqueId, JSON.stringify(analysisData)]
    );

    return {
      unique_id: uniqueId,
      analysis: result.rows[0]
    };
  } catch (error) {
    console.error('Analyze team dynamics error:', error);
    throw error;
  }
}

/**
 * Get analysis by unique ID
 * @param {string} uniqueId - Unique analysis ID
 * @returns {Object} Analysis data
 */
async function getAnalysisByUniqueId(uniqueId) {
  try {
    const result = await query(
      'SELECT * FROM team_dynamics_analysis WHERE analysis_unique_id = $1',
      [uniqueId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const analysis = result.rows[0];
    return {
      ...analysis,
      analysis_data: typeof analysis.analysis_data === 'string'
        ? JSON.parse(analysis.analysis_data)
        : analysis.analysis_data
    };
  } catch (error) {
    console.error('Get analysis by unique ID error:', error);
    throw error;
  }
}

/**
 * Get all team dynamics analyses
 * @param {number} organizationId - Optional organization ID filter
 * @returns {Array} Array of team dynamics analyses with team/organization context
 */
async function getAllTeamsDynamics(organizationId = null) {
  try {
    let queryText = `
      SELECT 
        tda.id,
        tda.team_id,
        tda.analysis_unique_id,
        tda.analysis_data,
        tda.generated_at,
        t.team_name,
        t.organization_id,
        o.name as organization_name
      FROM team_dynamics_analysis tda
      INNER JOIN teams t ON tda.team_id = t.id
      LEFT JOIN organizations o ON t.organization_id = o.id
      WHERE 1=1
    `;
    const params = [];

    if (organizationId) {
      queryText += ` AND t.organization_id = $1`;
      params.push(organizationId);
    }

    queryText += ` ORDER BY tda.generated_at DESC`;

    const result = await query(queryText, params);

    return result.rows.map(row => ({
      id: row.id,
      team_id: row.team_id,
      team_name: row.team_name,
      organization_id: row.organization_id,
      organization_name: row.organization_name,
      analysis_unique_id: row.analysis_unique_id,
      analysis_data: typeof row.analysis_data === 'string'
        ? JSON.parse(row.analysis_data)
        : row.analysis_data,
      generated_at: row.generated_at
    }));
  } catch (error) {
    console.error('Get all teams dynamics error:', error);
    throw error;
  }
}

/**
 * Get latest team dynamics analysis for a team
 * @param {number} teamId - Team ID
 * @returns {Object} Latest analysis or null
 */
async function getTeamLatestDynamics(teamId) {
  try {
    const result = await query(
      `SELECT tda.*, t.team_name, o.name as organization_name
       FROM team_dynamics_analysis tda
       INNER JOIN teams t ON tda.team_id = t.id
       LEFT JOIN organizations o ON t.organization_id = o.id
       WHERE tda.team_id = $1
       ORDER BY tda.generated_at DESC
       LIMIT 1`,
      [teamId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const analysis = result.rows[0];
    return {
      id: analysis.id,
      team_id: analysis.team_id,
      team_name: analysis.team_name,
      organization_id: analysis.organization_id,
      organization_name: analysis.organization_name,
      analysis_unique_id: analysis.analysis_unique_id,
      analysis_data: typeof analysis.analysis_data === 'string'
        ? JSON.parse(analysis.analysis_data)
        : analysis.analysis_data,
      generated_at: analysis.generated_at
    };
  } catch (error) {
    console.error('Get team latest dynamics error:', error);
    throw error;
  }
}

module.exports = {
  analyzeTeamDynamics,
  getAnalysisByUniqueId,
  getAllTeamsDynamics,
  getTeamLatestDynamics
};

