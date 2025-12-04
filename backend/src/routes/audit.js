const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const auditService = require('../services/auditService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Get user's own audit logs
 * GET /api/audit/my-logs
 */
router.get('/my-logs', async (req, res) => {
  try {
    const userId = req.user.id;
    const filters = {
      user_id: userId,
      limit: parseInt(req.query.limit) || 50
    };

    const logs = await auditService.getAuditLogs(filters);

    res.json({ audit_logs: logs });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
});

module.exports = router;

