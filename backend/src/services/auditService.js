const { query } = require('../utils/database');

/**
 * Audit Service
 * Handles audit logging for compliance and reporting
 */

/**
 * Log an audit event
 */
async function logEvent(userId, action, resourceType, resourceId = null, metadata = {}, ipAddress = null, userAgent = null) {
  try {
    await query(
      `INSERT INTO audit_logs 
       (user_id, action, resource_type, resource_id, metadata, ip_address, user_agent, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [
        userId,
        action,
        resourceType,
        resourceId,
        JSON.stringify(metadata),
        ipAddress,
        userAgent
      ]
    );
  } catch (error) {
    console.error('Error logging audit event:', error);
    // Don't throw - audit logging should not break the main flow
  }
}

/**
 * Get audit logs with filters
 */
async function getAuditLogs(filters = {}) {
  try {
    let queryText = `
      SELECT al.*, u.email as user_email
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (filters.user_id) {
      queryText += ` AND al.user_id = $${paramIndex++}`;
      params.push(filters.user_id);
    }

    if (filters.action) {
      queryText += ` AND al.action = $${paramIndex++}`;
      params.push(filters.action);
    }

    if (filters.resource_type) {
      queryText += ` AND al.resource_type = $${paramIndex++}`;
      params.push(filters.resource_type);
    }

    if (filters.resource_id) {
      queryText += ` AND al.resource_id = $${paramIndex++}`;
      params.push(filters.resource_id);
    }

    if (filters.start_date) {
      queryText += ` AND al.timestamp >= $${paramIndex++}`;
      params.push(filters.start_date);
    }

    if (filters.end_date) {
      queryText += ` AND al.timestamp <= $${paramIndex++}`;
      params.push(filters.end_date);
    }

    queryText += ` ORDER BY al.timestamp DESC LIMIT $${paramIndex++}`;
    params.push(filters.limit || 100);

    const result = await query(queryText, params);

    return result.rows;
  } catch (error) {
    console.error('Error getting audit logs:', error);
    throw error;
  }
}

/**
 * Get audit summary statistics
 */
async function getAuditSummary(startDate = null, endDate = null) {
  try {
    let queryText = `
      SELECT 
        COUNT(*) as total_events,
        COUNT(DISTINCT user_id) as unique_users,
        resource_type,
        action,
        COUNT(*) as action_count
      FROM audit_logs
      WHERE 1=1
    `;
    const params = [];

    if (startDate) {
      queryText += ` AND timestamp >= $1`;
      params.push(startDate);
    }

    if (endDate) {
      queryText += ` AND timestamp <= $${params.length + 1}`;
      params.push(endDate);
    }

    queryText += ` GROUP BY resource_type, action ORDER BY action_count DESC`;

    const result = await query(queryText, params);

    return result.rows;
  } catch (error) {
    console.error('Error getting audit summary:', error);
    throw error;
  }
}

module.exports = {
  logEvent,
  getAuditLogs,
  getAuditSummary
};

