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
    const totalUsers = parseInt(totalUsersResult.rows[0].count);

    // Active users (users who logged in or used the platform in date range)
    let activeUsersQuery = `
      SELECT COUNT(DISTINCT user_id) as count
      FROM (
        SELECT user_id FROM chat_messages WHERE timestamp >= $1
        UNION
        SELECT user_id FROM assessment_responses WHERE started_at >= $1
      ) active_users
    `;
    const activeUsersParams = [startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)];
    const activeUsersResult = await query(activeUsersQuery, activeUsersParams);
    const activeUsers = parseInt(activeUsersResult.rows[0].count);

    // Average session duration (simplified - would need session tracking)
    const sessionDurationResult = await query(
      `SELECT AVG(EXTRACT(EPOCH FROM (MAX(timestamp) - MIN(timestamp)))) as avg_duration
       FROM chat_messages
       WHERE timestamp >= $1
       GROUP BY user_id, DATE(timestamp)`,
      [startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)]
    );
    const avgSessionDuration = sessionDurationResult.rows.length > 0
      ? parseFloat(sessionDurationResult.rows[0].avg_duration) / 60 // Convert to minutes
      : 0;

    // Total sessions (simplified)
    const totalSessionsResult = await query(
      `SELECT COUNT(DISTINCT user_id || DATE(timestamp)) as count
       FROM chat_messages
       WHERE timestamp >= $1`,
      [startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)]
    );
    const totalSessions = parseInt(totalSessionsResult.rows[0].count);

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
    const result = await query(
      `SELECT 
        u.role,
        COUNT(DISTINCT u.id) as user_count,
        COUNT(DISTINCT cm.user_id) as active_users,
        AVG(EXTRACT(EPOCH FROM (MAX(cm.timestamp) - MIN(cm.timestamp)))) as avg_session_duration
       FROM users u
       LEFT JOIN chat_messages cm ON u.id = cm.user_id
       WHERE cm.timestamp >= $1 OR cm.timestamp IS NULL
       GROUP BY u.role`,
      [startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)]
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting usage by role:', error);
    throw error;
  }
}

/**
 * Get assessment completion rates
 */
async function getAssessmentCompletionRates(startDate = null, endDate = null) {
  try {
    const result = await query(
      `SELECT 
        a.name,
        a.type,
        COUNT(ar.id) as total_attempts,
        COUNT(CASE WHEN ar.status = 'completed' THEN 1 END) as completed,
        AVG(ar.score) as avg_score
       FROM assessments a
       LEFT JOIN assessment_responses ar ON a.id = ar.assessment_id
       WHERE ar.started_at >= $1 OR ar.started_at IS NULL
       GROUP BY a.id, a.name, a.type
       ORDER BY total_attempts DESC`,
      [startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)]
    );

    return result.rows.map(row => ({
      ...row,
      completion_rate: row.total_attempts > 0 
        ? (row.completed / row.total_attempts) * 100 
        : 0
    }));
  } catch (error) {
    console.error('Error getting assessment completion rates:', error);
    throw error;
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

module.exports = {
  getPlatformMetrics,
  getUsageByLocation,
  getUsageByRole,
  getAssessmentCompletionRates,
  getContentAttendance,
  queryDataByParams
};

