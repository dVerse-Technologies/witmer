const { query } = require('../utils/database');
const similarityService = require('./similarityService');

/**
 * Team Activity Service
 * Handles team problem solutions and anonymized insights
 */

/**
 * Invite team to problem solution
 * @param {number} teamId - Team ID
 * @param {number} problemId - Problem decomposition session ID
 * @param {Array} emailList - List of email addresses
 * @returns {Object} Invitation result
 */
async function inviteTeamToProblem(teamId, problemId, emailList) {
  try {
    // Get team members
    const membersResult = await query(
      'SELECT user_id FROM team_members WHERE team_id = $1',
      [teamId]
    );

    const memberIds = membersResult.rows.map(r => r.user_id);

    // Store team problem invitation
    await query(
      `INSERT INTO team_problem_invitations (team_id, problem_id, invited_emails, invited_at)
       VALUES ($1, $2, $3, NOW())`,
      [teamId, problemId, JSON.stringify(emailList)]
    );

    return {
      success: true,
      team_members_count: memberIds.length,
      emails_sent: emailList.length
    };
  } catch (error) {
    console.error('Invite team to problem error:', error);
    throw error;
  }
}

/**
 * Generate anonymized team insights
 * @param {number} teamId - Team ID
 * @param {string} problemType - Type of problem
 * @returns {Object} Anonymized insights
 */
async function generateAnonymizedTeamInsights(teamId, problemType) {
  try {
    const membersResult = await query(
      'SELECT user_id FROM team_members WHERE team_id = $1',
      [teamId]
    );

    const memberIds = membersResult.rows.map(r => r.user_id);

    if (memberIds.length === 0) {
      return { insights: [] };
    }

    // Aggregate anonymized data
    const insightsResult = await query(
      `SELECT 
         COUNT(DISTINCT user_id) as members_with_problem,
         AVG(mood_score) as avg_mood,
         COUNT(*) as total_sessions
       FROM problem_decomposition_sessions
       WHERE user_id = ANY($1::int[])
         AND original_problem ILIKE $2`,
      [memberIds, `%${problemType}%`]
    );

    const insights = insightsResult.rows[0];

    return {
      team_size: memberIds.length,
      members_with_similar_problems: parseInt(insights.members_with_problem) || 0,
      average_mood: parseFloat(insights.avg_mood) || 0,
      total_problem_sessions: parseInt(insights.total_sessions) || 0,
      anonymized: true
    };
  } catch (error) {
    console.error('Generate team insights error:', error);
    throw error;
  }
}

/**
 * Flag risks for team activities
 * @param {Array} teamMembers - Team member data
 * @param {string} problemType - Problem type
 * @returns {Array} Risk flags
 */
async function flagTeamRisks(teamMembers, problemType) {
  const risks = [];

  // Check for diverse traits (may need hybrid tools)
  if (teamMembers.length > 5) {
    risks.push({
      type: 'diverse_traits',
      message: 'Large team with diverse traits may need hybrid tools',
      severity: 'medium'
    });
  }

  return risks;
}

module.exports = {
  inviteTeamToProblem,
  generateAnonymizedTeamInsights,
  flagTeamRisks
};

