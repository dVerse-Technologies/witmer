const { query } = require('../utils/database');

/**
 * Reporting Service
 * Provides aggregated analytics and reporting for admin dashboard
 */

/**
 * Get platform-wide metrics
 */
async function getPlatformMetrics(startDate = null, endDate = null) {
  try {
    // Total users
    const totalUsersResult = await query('SELECT COUNT(*) as count FROM users');
    const totalUsers = parseInt(totalUsersResult.rows[0].count) || 0;

    // Active users (users who logged in or used the platform in date range)
    let activeUsers = 0;
    try {
      const dateFilter = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      let activeUsersQuery = `
        SELECT COUNT(DISTINCT user_id) as count
        FROM (
          SELECT user_id FROM chat_messages WHERE timestamp >= $1
          UNION
          SELECT user_id FROM assessment_responses WHERE started_at >= $1
        ) active_users
      `;
      const activeUsersResult = await query(activeUsersQuery, [dateFilter]);
      activeUsers = parseInt(activeUsersResult.rows[0].count) || 0;
    } catch (error) {
      console.error('Error calculating active users:', error);
      activeUsers = 0;
    }

    // Average session duration (simplified - would need session tracking)
    let avgSessionDuration = 0;
    try {
      const sessionDurationResult = await query(
        `SELECT AVG(session_duration) as avg_duration
         FROM (
           SELECT 
             user_id,
             DATE(timestamp) as session_date,
             EXTRACT(EPOCH FROM (MAX(timestamp) - MIN(timestamp))) as session_duration
           FROM chat_messages
           WHERE timestamp >= $1
           GROUP BY user_id, DATE(timestamp)
         ) sessions`,
        [startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)]
      );
      avgSessionDuration = sessionDurationResult.rows.length > 0 && sessionDurationResult.rows[0].avg_duration
        ? parseFloat(sessionDurationResult.rows[0].avg_duration) / 60 // Convert to minutes
        : 0;
    } catch (error) {
      console.error('Error calculating session duration:', error);
      avgSessionDuration = 0;
    }

    // Total sessions (simplified)
    let totalSessions = 0;
    try {
      const totalSessionsResult = await query(
        `SELECT COUNT(DISTINCT user_id || '|' || DATE(timestamp)) as count
         FROM chat_messages
         WHERE timestamp >= $1`,
        [startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)]
      );
      totalSessions = parseInt(totalSessionsResult.rows[0].count) || 0;
    } catch (error) {
      console.error('Error calculating total sessions:', error);
      totalSessions = 0;
    }

    return {
      total_users: totalUsers,
      active_users: activeUsers,
      avg_session_duration_minutes: Math.round(avgSessionDuration),
      total_sessions: totalSessions
    };
  } catch (error) {
    console.error('Error getting platform metrics:', error);
    throw error;
  }
}

/**
 * Get usage by location (if location data is available)
 */
async function getUsageByLocation(startDate = null, endDate = null) {
  try {
    // This would require location data in users table or onboarding_data
    const result = await query(
      `SELECT 
        u.onboarding_data->>'location' as location,
        COUNT(DISTINCT u.id) as user_count,
        COUNT(cm.id) as message_count
       FROM users u
       LEFT JOIN chat_messages cm ON u.id = cm.user_id
       WHERE u.onboarding_data->>'location' IS NOT NULL
       GROUP BY u.onboarding_data->>'location'
       ORDER BY user_count DESC`
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting usage by location:', error);
    return [];
  }
}

/**
 * Get usage by role
 */
async function getUsageByRole(startDate = null, endDate = null) {
  try {
    const dateFilter = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    // Get user counts by role
    const roleCountsResult = await query(
      `SELECT 
        role,
        COUNT(*) as user_count
       FROM users
       GROUP BY role`,
      []
    );

    // Get active users by role
    const activeUsersResult = await query(
      `SELECT 
        u.role,
        COUNT(DISTINCT u.id) as active_users
       FROM users u
       INNER JOIN chat_messages cm ON u.id = cm.user_id
       WHERE cm.timestamp >= $1
       GROUP BY u.role`,
      [dateFilter]
    );

    // Get average session duration by role
    const sessionDurationResult = await query(
      `SELECT 
        u.role,
        AVG(session_duration) as avg_session_duration
       FROM (
         SELECT 
           cm.user_id,
           DATE(cm.timestamp) as session_date,
           EXTRACT(EPOCH FROM (MAX(cm.timestamp) - MIN(cm.timestamp))) as session_duration
         FROM chat_messages cm
         WHERE cm.timestamp >= $1
         GROUP BY cm.user_id, DATE(cm.timestamp)
       ) sessions
       INNER JOIN users u ON sessions.user_id = u.id
       GROUP BY u.role`,
      [dateFilter]
    );

    // Combine results
    const roleMap = {};
    
    // Initialize with user counts
    roleCountsResult.rows.forEach(row => {
      roleMap[row.role] = {
        role: row.role,
        user_count: parseInt(row.user_count) || 0,
        active_users: 0,
        avg_session_duration: 0
      };
    });

    // Add active users
    activeUsersResult.rows.forEach(row => {
      if (roleMap[row.role]) {
        roleMap[row.role].active_users = parseInt(row.active_users) || 0;
      }
    });

    // Add session durations
    sessionDurationResult.rows.forEach(row => {
      if (roleMap[row.role]) {
        roleMap[row.role].avg_session_duration = parseFloat(row.avg_session_duration) || 0;
      }
    });

    return Object.values(roleMap);
  } catch (error) {
    console.error('Error getting usage by role:', error);
    // Return empty array instead of throwing to prevent dashboard failure
    return [];
  }
}

/**
 * Get assessment completion rates
 */
async function getAssessmentCompletionRates(startDate = null, endDate = null) {
  try {
    const dateFilter = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    // First check if assessments table exists and has data
    const assessmentsCheck = await query('SELECT COUNT(*) as count FROM assessments');
    
    if (parseInt(assessmentsCheck.rows[0].count) === 0) {
      return [];
    }

    const result = await query(
      `SELECT 
        a.id,
        a.name,
        a.type,
        COUNT(ar.id) as total_attempts,
        COUNT(CASE WHEN ar.status = 'completed' THEN 1 END) as completed,
        COALESCE(AVG(ar.score), 0) as avg_score
       FROM assessments a
       LEFT JOIN assessment_responses ar ON a.id = ar.assessment_id 
         AND (ar.started_at >= $1 OR ar.started_at IS NULL)
       GROUP BY a.id, a.name, a.type
       ORDER BY total_attempts DESC`,
      [dateFilter]
    );

    return result.rows.map(row => ({
      ...row,
      total_attempts: parseInt(row.total_attempts) || 0,
      completed: parseInt(row.completed) || 0,
      avg_score: parseFloat(row.avg_score) || 0,
      completion_rate: row.total_attempts > 0 
        ? (row.completed / row.total_attempts) * 100 
        : 0
    }));
  } catch (error) {
    console.error('Error getting assessment completion rates:', error);
    // Return empty array instead of throwing to prevent dashboard failure
    return [];
  }
}

/**
 * Get program/masterclass attendance
 */
async function getContentAttendance(startDate = null, endDate = null) {
  try {
    const result = await query(
      `SELECT 
        c.content_type,
        c.title,
        COUNT(DISTINCT si.user_id) as enrolled_users,
        COUNT(CASE WHEN si.status = 'completed' THEN 1 END) as completed_users,
        COUNT(CASE WHEN si.status = 'scheduled' THEN 1 END) as scheduled_users
       FROM content c
       LEFT JOIN scheduled_items si ON c.id = si.content_id
       WHERE si.scheduled_at >= $1 OR si.scheduled_at IS NULL
       GROUP BY c.id, c.content_type, c.title
       ORDER BY enrolled_users DESC`,
      [startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)]
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting content attendance:', error);
    throw error;
  }
}

/**
 * Query data by custom parameters
 */
async function queryDataByParams(params) {
  try {
    // This is a flexible query builder for custom reports
    // Example: { role: 'sales', start_date: '2024-01-01', metric: 'usage' }
    
    let queryText = '';
    const queryParams = [];

    if (params.role) {
      queryText = `
        SELECT u.*, COUNT(cm.id) as message_count
        FROM users u
        LEFT JOIN chat_messages cm ON u.id = cm.user_id
        WHERE u.role = $1
      `;
      queryParams.push(params.role);

      if (params.start_date) {
        queryText += ` AND cm.timestamp >= $${queryParams.length + 1}`;
        queryParams.push(params.start_date);
      }

      queryText += ` GROUP BY u.id`;
    }

    const result = await query(queryText, queryParams);
    return result.rows;
  } catch (error) {
    console.error('Error querying data by params:', error);
    throw error;
  }
}

/**
 * Helper function to get team member IDs
 */
async function getTeamMemberIds(teamId) {
  const membersResult = await query(
    'SELECT user_id FROM team_members WHERE team_id = $1',
    [teamId]
  );
  return membersResult.rows.map(r => r.user_id);
}

/**
 * Get aggregated insights for all teams
 */
async function getAllTeamsInsights(organizationId = null, startDate = null, endDate = null) {
  try {
    const dateFilter = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    let teamsQuery = `
      SELECT t.id, t.team_name, t.organization_id, o.name as organization_name,
             COUNT(DISTINCT tm.user_id) as member_count
      FROM teams t
      LEFT JOIN organizations o ON t.organization_id = o.id
      LEFT JOIN team_members tm ON t.id = tm.team_id
      WHERE 1=1
    `;
    const teamsParams = [];
    let paramIndex = 1;

    if (organizationId) {
      teamsQuery += ` AND t.organization_id = $${paramIndex++}`;
      teamsParams.push(organizationId);
    }

    teamsQuery += ` GROUP BY t.id, o.name ORDER BY t.team_name`;

    const teamsResult = await query(teamsQuery, teamsParams);
    const teams = teamsResult.rows;

    const insights = [];

    for (const team of teams) {
      const memberIds = await getTeamMemberIds(team.id);

      if (memberIds.length === 0) {
        insights.push({
          team_id: team.id,
          team_name: team.team_name,
          organization_id: team.organization_id,
          organization_name: team.organization_name,
          member_count: 0,
          insights: {}
        });
        continue;
      }

      // Aggregate engagement data
      const engagementResult = await query(
        `SELECT 
          COUNT(DISTINCT user_id) as active_members,
          COUNT(*) as total_messages,
          AVG(mood_score) as avg_mood_score
         FROM chat_messages
         WHERE user_id = ANY($1::int[])
         AND timestamp >= $2`,
        [memberIds, dateFilter]
      );

      // Aggregate assessment data
      const assessmentResult = await query(
        `SELECT 
          COUNT(*) as total_assessments,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_assessments
         FROM assessment_responses
         WHERE user_id = ANY($1::int[])
         AND started_at >= $2`,
        [memberIds, dateFilter]
      );

      // Aggregate assignment data
      const assignmentResult = await query(
        `SELECT 
          COUNT(*) as total_assignments,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_assignments
         FROM module_assignments
         WHERE assignee_id = ANY($1::int[])`,
        [memberIds]
      );

      insights.push({
        team_id: team.id,
        team_name: team.team_name,
        organization_id: team.organization_id,
        organization_name: team.organization_name,
        member_count: memberIds.length,
        insights: {
          engagement: {
            active_members: parseInt(engagementResult.rows[0].active_members) || 0,
            total_messages: parseInt(engagementResult.rows[0].total_messages) || 0,
            avg_mood_score: parseFloat(engagementResult.rows[0].avg_mood_score) || 0
          },
          assessments: {
            total: parseInt(assessmentResult.rows[0].total_assessments) || 0,
            completed: parseInt(assessmentResult.rows[0].completed_assessments) || 0,
            completion_rate: assessmentResult.rows[0].total_assessments > 0
              ? (assessmentResult.rows[0].completed_assessments / assessmentResult.rows[0].total_assessments) * 100
              : 0
          },
          assignments: {
            total: parseInt(assignmentResult.rows[0].total_assignments) || 0,
            completed: parseInt(assignmentResult.rows[0].completed_assignments) || 0,
            completion_rate: assignmentResult.rows[0].total_assignments > 0
              ? (assignmentResult.rows[0].completed_assignments / assignmentResult.rows[0].total_assignments) * 100
              : 0
          }
        }
      });
    }

    return insights;
  } catch (error) {
    console.error('Error getting all teams insights:', error);
    throw error;
  }
}

/**
 * Get teams insights for a specific organization
 */
async function getOrganizationTeamsInsights(orgId, startDate = null, endDate = null) {
  try {
    return await getAllTeamsInsights(orgId, startDate, endDate);
  } catch (error) {
    console.error('Error getting organization teams insights:', error);
    throw error;
  }
}

/**
 * Get detailed insights for a single team
 */
async function getTeamDetailedInsights(teamId, startDate = null, endDate = null) {
  try {
    const dateFilter = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Get team info
    const teamResult = await query(
      `SELECT t.id, t.team_name, t.organization_id, o.name as organization_name
       FROM teams t
       LEFT JOIN organizations o ON t.organization_id = o.id
       WHERE t.id = $1`,
      [teamId]
    );

    if (teamResult.rows.length === 0) {
      return null;
    }

    const team = teamResult.rows[0];
    const memberIds = await getTeamMemberIds(teamId);

    if (memberIds.length === 0) {
      return {
        team_id: team.id,
        team_name: team.team_name,
        organization_id: team.organization_id,
        organization_name: team.organization_name,
        member_count: 0,
        insights: {}
      };
    }

    // Aggregate engagement data
    const engagementResult = await query(
      `SELECT 
        COUNT(DISTINCT user_id) as active_members,
        COUNT(*) as total_messages,
        AVG(mood_score) as avg_mood_score
       FROM chat_messages
       WHERE user_id = ANY($1::int[])
       AND timestamp >= $2`,
      [memberIds, dateFilter]
    );

    // Aggregate assessment data
    const assessmentResult = await query(
      `SELECT 
        COUNT(*) as total_assessments,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_assessments
       FROM assessment_responses
       WHERE user_id = ANY($1::int[])
       AND started_at >= $2`,
      [memberIds, dateFilter]
    );

    // Aggregate assignment data
    const assignmentResult = await query(
      `SELECT 
        COUNT(*) as total_assignments,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_assignments
       FROM module_assignments
       WHERE assignee_id = ANY($1::int[])`,
      [memberIds]
    );

    // Get mood trend (last 30 days)
    const moodTrendResult = await query(
      `SELECT DATE(timestamp) as date, AVG(mood_score) as avg_mood
       FROM chat_messages
       WHERE user_id = ANY($1::int[])
       AND timestamp >= $2
       GROUP BY DATE(timestamp)
       ORDER BY date ASC`,
      [memberIds, dateFilter]
    );

    return {
      team_id: team.id,
      team_name: team.team_name,
      organization_id: team.organization_id,
      organization_name: team.organization_name,
      member_count: memberIds.length,
      insights: {
        engagement: {
          active_members: parseInt(engagementResult.rows[0].active_members) || 0,
          total_messages: parseInt(engagementResult.rows[0].total_messages) || 0,
          avg_mood_score: parseFloat(engagementResult.rows[0].avg_mood_score) || 0
        },
        assessments: {
          total: parseInt(assessmentResult.rows[0].total_assessments) || 0,
          completed: parseInt(assessmentResult.rows[0].completed_assessments) || 0,
          completion_rate: assessmentResult.rows[0].total_assessments > 0
            ? (assessmentResult.rows[0].completed_assessments / assessmentResult.rows[0].total_assessments) * 100
            : 0
        },
        assignments: {
          total: parseInt(assignmentResult.rows[0].total_assignments) || 0,
          completed: parseInt(assignmentResult.rows[0].completed_assignments) || 0,
          completion_rate: assignmentResult.rows[0].total_assignments > 0
            ? (assignmentResult.rows[0].completed_assignments / assignmentResult.rows[0].total_assignments) * 100
            : 0
        },
        mood_trend: moodTrendResult.rows.map(row => ({
          date: row.date,
          avg_mood: parseFloat(row.avg_mood) || 0
        }))
      }
    };
  } catch (error) {
    console.error('Error getting team detailed insights:', error);
    throw error;
  }
}

module.exports = {
  getPlatformMetrics,
  getUsageByLocation,
  getUsageByRole,
  getAssessmentCompletionRates,
  getContentAttendance,
  queryDataByParams,
  getAllTeamsInsights,
  getOrganizationTeamsInsights,
  getTeamDetailedInsights
};

