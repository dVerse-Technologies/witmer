const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const reportingService = require('../services/reportingService');
const auditService = require('../services/auditService');
const clientDataService = require('../services/clientDataService');
const teamDynamicsService = require('../services/teamDynamicsService');

const router = express.Router();

// Middleware to check if user is an enterprise admin
const requireAdmin = async (req, res, next) => {
  if (req.user.role !== 'enterprise_admin') {
    return res.status(403).json({ error: 'Enterprise admin access required' });
  }
  next();
};

router.use(authenticateToken);
router.use(requireAdmin);

/**
 * Get platform metrics
 * GET /api/admin/metrics
 */
router.get('/metrics', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const metrics = await reportingService.getPlatformMetrics(
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ metrics });
  } catch (error) {
    console.error('Get metrics error:', error);
    res.status(500).json({ error: 'Failed to get metrics' });
  }
});

/**
 * Get usage by location
 * GET /api/admin/usage/location
 */
router.get('/usage/location', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const usage = await reportingService.getUsageByLocation(
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ usage_by_location: usage });
  } catch (error) {
    console.error('Get usage by location error:', error);
    res.status(500).json({ error: 'Failed to get usage by location' });
  }
});

/**
 * Get usage by role
 * GET /api/admin/usage/role
 */
router.get('/usage/role', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const usage = await reportingService.getUsageByRole(
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ usage_by_role: usage });
  } catch (error) {
    console.error('Get usage by role error:', error);
    res.status(500).json({ error: 'Failed to get usage by role' });
  }
});

/**
 * Get assessment completion rates
 * GET /api/admin/assessments/completion-rates
 */
router.get('/assessments/completion-rates', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const rates = await reportingService.getAssessmentCompletionRates(
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ completion_rates: rates });
  } catch (error) {
    console.error('Get assessment completion rates error:', error);
    res.status(500).json({ error: 'Failed to get completion rates' });
  }
});

/**
 * Get program/masterclass attendance
 * GET /api/admin/content/attendance
 */
router.get('/content/attendance', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const attendance = await reportingService.getContentAttendance(
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ attendance });
  } catch (error) {
    console.error('Get content attendance error:', error);
    res.status(500).json({ error: 'Failed to get content attendance' });
  }
});

/**
 * Query data by custom parameters
 * GET /api/admin/query
 */
router.get('/query', async (req, res) => {
  try {
    const params = req.query;

    const results = await reportingService.queryDataByParams(params);

    res.json({ results });
  } catch (error) {
    console.error('Query data error:', error);
    res.status(500).json({ error: 'Failed to query data' });
  }
});

/**
 * Get license information
 * GET /api/admin/licenses
 */
router.get('/licenses', async (req, res) => {
  try {
    const result = await query(
      `SELECT l.*, o.name as organization_name
       FROM licenses l
       JOIN organizations o ON l.organization_id = o.id
       ORDER BY l.purchased_date DESC`
    );

    res.json({ licenses: result.rows });
  } catch (error) {
    console.error('Get licenses error:', error);
    res.status(500).json({ error: 'Failed to get licenses' });
  }
});

/**
 * Get user management data
 * GET /api/admin/users
 */
router.get('/users', async (req, res) => {
  try {
    const { role, organization_id, limit = 100, offset = 0 } = req.query;

    let queryText = `
      SELECT u.id, u.email, u.role, u.onboarding_data, u.created_at,
             COUNT(DISTINCT cm.id) as message_count,
             COUNT(DISTINCT ar.id) as assessment_count
      FROM users u
      LEFT JOIN chat_messages cm ON u.id = cm.user_id
      LEFT JOIN assessment_responses ar ON u.id = ar.user_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (role) {
      queryText += ` AND u.role = $${paramIndex++}`;
      params.push(role);
    }

    if (organization_id) {
      queryText += ` AND u.id IN (
        SELECT user_id FROM organization_users WHERE organization_id = $${paramIndex++}
      )`;
      params.push(organization_id);
    }

    queryText += ` GROUP BY u.id ORDER BY u.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await query(queryText, params);

    res.json({ users: result.rows || [] });
  } catch (error) {
    console.error('Get users error:', error);
    // Return empty array instead of error to prevent dashboard failure
    res.json({ users: [] });
  }
});

/**
 * Send user invitation
 * POST /api/admin/users/invite
 */
router.post('/users/invite', async (req, res) => {
  try {
    const { email, role = 'individual', organization_id } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'email is required' });
    }

    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // In production, this would send an invitation email
    // For now, just return success
    res.json({
      message: 'Invitation sent (email service not configured)',
      email,
      role
    });
  } catch (error) {
    console.error('Send invitation error:', error);
    res.status(500).json({ error: 'Failed to send invitation' });
  }
});

/**
 * Get audit logs
 * GET /api/admin/audit-logs
 */
router.get('/audit-logs', async (req, res) => {
  try {
    const filters = {
      user_id: req.query.user_id ? parseInt(req.query.user_id) : null,
      action: req.query.action || null,
      resource_type: req.query.resource_type || null,
      resource_id: req.query.resource_id ? parseInt(req.query.resource_id) : null,
      start_date: req.query.start_date || null,
      end_date: req.query.end_date || null,
      limit: parseInt(req.query.limit) || 100
    };

    const logs = await auditService.getAuditLogs(filters);

    res.json({ audit_logs: logs });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
});

/**
 * Get audit summary
 * GET /api/admin/audit-summary
 */
router.get('/audit-summary', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const summary = await auditService.getAuditSummary(
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ summary });
  } catch (error) {
    console.error('Get audit summary error:', error);
    res.status(500).json({ error: 'Failed to get audit summary' });
  }
});

/**
 * Get intent detection analytics
 * GET /api/admin/intent-analytics
 */
router.get('/intent-analytics', async (req, res) => {
  try {
    const { start_date, end_date, intent_name } = req.query;
    
    let queryText = `
      SELECT 
        idl.id,
        idl.user_id,
        idl.message,
        idl.detected_intents,
        idl.confidence_scores,
        idl.user_role,
        idl.response_generated,
        idl.created_at,
        COUNT(ifb.id) as feedback_count,
        AVG(CASE WHEN ifb.intent_correct THEN 1 ELSE 0 END) as accuracy_rate,
        AVG(CASE WHEN ifb.response_helpful THEN 1 ELSE 0 END) as helpfulness_rate
      FROM intent_detection_logs idl
      LEFT JOIN intent_feedback ifb ON idl.id = ifb.detection_log_id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;
    
    if (start_date) {
      queryText += ` AND idl.created_at >= $${paramCount}`;
      params.push(new Date(start_date));
      paramCount++;
    }
    
    if (end_date) {
      queryText += ` AND idl.created_at <= $${paramCount}`;
      params.push(new Date(end_date));
      paramCount++;
    }
    
    queryText += ` GROUP BY idl.id ORDER BY idl.created_at DESC LIMIT 1000`;
    
    const result = await query(queryText, params);
    
    // Aggregate statistics
    const stats = {
      totalDetections: result.rows.length,
      uniqueIntents: new Set(),
      intentFrequency: {},
      averageConfidence: {},
      roleDistribution: {},
      accuracyRate: 0,
      helpfulnessRate: 0,
      totalFeedback: 0
    };
    
    let totalConfidence = {};
    let confidenceCount = {};
    let totalAccuracy = 0;
    let accuracyCount = 0;
    let totalHelpfulness = 0;
    let helpfulnessCount = 0;
    
    result.rows.forEach(row => {
      // Count intents
      if (row.detected_intents) {
        const intents = typeof row.detected_intents === 'string' 
          ? JSON.parse(row.detected_intents) 
          : row.detected_intents;
        intents.forEach(intent => {
          stats.uniqueIntents.add(intent);
          stats.intentFrequency[intent] = (stats.intentFrequency[intent] || 0) + 1;
        });
      }
      
      // Calculate average confidence
      if (row.confidence_scores) {
        const scores = typeof row.confidence_scores === 'string'
          ? JSON.parse(row.confidence_scores)
          : row.confidence_scores;
        Object.keys(scores).forEach(intent => {
          if (!totalConfidence[intent]) {
            totalConfidence[intent] = 0;
            confidenceCount[intent] = 0;
          }
          totalConfidence[intent] += scores[intent];
          confidenceCount[intent]++;
        });
      }
      
      // Role distribution
      if (row.user_role) {
        stats.roleDistribution[row.user_role] = (stats.roleDistribution[row.user_role] || 0) + 1;
      }
      
      // Accuracy and helpfulness
      if (row.accuracy_rate !== null) {
        totalAccuracy += parseFloat(row.accuracy_rate) || 0;
        accuracyCount++;
      }
      if (row.helpfulness_rate !== null) {
        totalHelpfulness += parseFloat(row.helpfulness_rate) || 0;
        helpfulnessCount++;
      }
      if (row.feedback_count > 0) {
        stats.totalFeedback += parseInt(row.feedback_count);
      }
    });
    
    // Calculate averages
    Object.keys(totalConfidence).forEach(intent => {
      stats.averageConfidence[intent] = totalConfidence[intent] / confidenceCount[intent];
    });
    
    stats.uniqueIntents = Array.from(stats.uniqueIntents);
    stats.accuracyRate = accuracyCount > 0 ? totalAccuracy / accuracyCount : 0;
    stats.helpfulnessRate = helpfulnessCount > 0 ? totalHelpfulness / helpfulnessCount : 0;
    
    // Filter by intent name if specified
    let filteredRows = result.rows;
    if (intent_name) {
      filteredRows = result.rows.filter(row => {
        if (!row.detected_intents) return false;
        const intents = typeof row.detected_intents === 'string'
          ? JSON.parse(row.detected_intents)
          : row.detected_intents;
        return intents.includes(intent_name);
      });
    }
    
    res.json({
      statistics: stats,
      detections: filteredRows.slice(0, 100), // Limit to 100 most recent
      total: filteredRows.length
    });
  } catch (error) {
    console.error('Get intent analytics error:', error);
    res.status(500).json({ error: 'Failed to get intent analytics' });
  }
});

/**
 * Reload client data (admin only)
 * POST /api/admin/reload-client-data
 */
router.post('/reload-client-data', async (req, res) => {
  try {
    const { importClientData } = require('../../scripts/importClientData');
    
    // Run import script
    const results = await importClientData();
    
    if (results.errors && results.errors.length > 0) {
      return res.status(400).json({ 
        error: 'Import failed', 
        errors: results.errors,
        warnings: results.warnings || []
      });
    }
    
    // Force reload in service
    clientDataService.reloadClientData();
    
    res.json({ 
      success: true, 
      message: 'Client data reloaded successfully',
      imported_at: new Date().toISOString(),
      warnings: results.warnings || []
    });
  } catch (error) {
    console.error('Reload client data error:', error);
    res.status(500).json({ error: 'Failed to reload client data', details: error.message });
  }
});

/**
 * Get client data status
 * GET /api/admin/client-data-status
 */
router.get('/client-data-status', async (req, res) => {
  try {
    const metadata = clientDataService.getMetadata();
    const isLoaded = clientDataService.isClientDataLoaded();
    
    res.json({
      loaded: isLoaded,
      last_imported: metadata.imported_at || null,
      version: metadata.version || null,
      role_count: metadata.role_count || 0,
      activity_count: metadata.activity_count || 0,
      response_pack_count: metadata.response_pack_count || 0,
      tool_count: metadata.tool_count || 0
    });
  } catch (error) {
    console.error('Get client data status error:', error);
    res.status(500).json({ error: 'Failed to get client data status' });
  }
});

/**
 * Get all organizations
 * GET /api/admin/organizations
 */
router.get('/organizations', async (req, res) => {
  try {
    const result = await query(
      `SELECT o.id, o.name, o.domain, o.created_at,
              COUNT(DISTINCT t.id) as team_count
       FROM organizations o
       LEFT JOIN teams t ON o.id = t.organization_id
       GROUP BY o.id, o.name, o.domain, o.created_at
       ORDER BY o.name`
    );

    res.json({ organizations: result.rows || [] });
  } catch (error) {
    console.error('Get organizations error:', error);
    // Return empty array instead of error to prevent dashboard failure
    res.json({ organizations: [] });
  }
});

/**
 * Get all teams with aggregated insights
 * GET /api/admin/teams/insights
 */
router.get('/teams/insights', async (req, res) => {
  try {
    const { organization_id, start_date, end_date } = req.query;

    const insights = await reportingService.getAllTeamsInsights(
      organization_id ? parseInt(organization_id) : null,
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ teams: insights });
  } catch (error) {
    console.error('Get teams insights error:', error);
    res.status(500).json({ error: 'Failed to get teams insights' });
  }
});

/**
 * Get teams insights for a specific organization
 * GET /api/admin/organizations/:orgId/teams/insights
 */
router.get('/organizations/:orgId/teams/insights', async (req, res) => {
  try {
    const { orgId } = req.params;
    const { start_date, end_date } = req.query;

    const insights = await reportingService.getOrganizationTeamsInsights(
      parseInt(orgId),
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ teams: insights });
  } catch (error) {
    console.error('Get organization teams insights error:', error);
    res.status(500).json({ error: 'Failed to get organization teams insights' });
  }
});

/**
 * Get detailed team insights (for drill-down)
 * GET /api/admin/teams/:teamId/insights
 */
router.get('/teams/:teamId/insights', async (req, res) => {
  try {
    const { teamId } = req.params;
    const { start_date, end_date } = req.query;

    const insights = await reportingService.getTeamDetailedInsights(
      parseInt(teamId),
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    if (!insights) {
      return res.status(404).json({ error: 'Team not found' });
    }

    res.json({ team: insights });
  } catch (error) {
    console.error('Get team detailed insights error:', error);
    res.status(500).json({ error: 'Failed to get team detailed insights' });
  }
});

/**
 * Get team dynamics analysis
 * GET /api/admin/teams/:teamId/dynamics
 */
router.get('/teams/:teamId/dynamics', async (req, res) => {
  try {
    const { teamId } = req.params;

    const analysis = await teamDynamicsService.getTeamLatestDynamics(parseInt(teamId));

    if (!analysis) {
      return res.json({ analysis: null, message: 'No team dynamics analysis found for this team' });
    }

    res.json({ analysis });
  } catch (error) {
    console.error('Get team dynamics error:', error);
    res.status(500).json({ error: 'Failed to get team dynamics' });
  }
});

module.exports = router;

