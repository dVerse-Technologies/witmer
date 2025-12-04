const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const organizationalRecommendationService = require('../services/organizationalRecommendationService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Get prescriptive organizational recommendations
 * GET /api/organizational/recommendations
 */
router.get('/recommendations', async (req, res) => {
  try {
    const userId = req.user.id;

    // Verify user is enterprise admin
    const userResult = await query(
      'SELECT role FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || userResult.rows[0].role !== 'enterprise_admin') {
      return res.status(403).json({ error: 'Enterprise admin access required' });
    }

    // Get user's organization
    const orgResult = await query(
      `SELECT organization_id FROM organization_users WHERE user_id = $1`,
      [userId]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    const organizationId = orgResult.rows[0].organization_id;

    // Get departments
    const deptResult = await query(
      `SELECT DISTINCT onboarding_data->>'department' as department
       FROM users u
       INNER JOIN organization_users ou ON u.id = ou.user_id
       WHERE ou.organization_id = $1
         AND u.onboarding_data->>'department' IS NOT NULL`,
      [organizationId]
    );

    const recommendations = [];

    for (const row of deptResult.rows) {
      if (row.department) {
        const patterns = await organizationalRecommendationService.analyzeDepartmentPatterns(
          organizationId,
          row.department
        );
        const deptRecommendations = organizationalRecommendationService.generatePrescriptiveRecommendations(patterns);
        recommendations.push(...deptRecommendations);
      }
    }

    res.json({
      recommendations,
      count: recommendations.length
    });
  } catch (error) {
    console.error('Get organizational recommendations error:', error);
    res.status(500).json({ error: 'Failed to get organizational recommendations' });
  }
});

/**
 * Get department patterns
 * GET /api/organizational/department/:deptId/patterns
 */
router.get('/department/:deptName/patterns', async (req, res) => {
  try {
    const { deptName } = req.params;
    const userId = req.user.id;

    // Verify user is enterprise admin
    const userResult = await query(
      'SELECT role FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0 || userResult.rows[0].role !== 'enterprise_admin') {
      return res.status(403).json({ error: 'Enterprise admin access required' });
    }

    // Get organization
    const orgResult = await query(
      `SELECT organization_id FROM organization_users WHERE user_id = $1`,
      [userId]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    const patterns = await organizationalRecommendationService.analyzeDepartmentPatterns(
      orgResult.rows[0].organization_id,
      deptName
    );

    res.json({ patterns });
  } catch (error) {
    console.error('Get department patterns error:', error);
    res.status(500).json({ error: 'Failed to get department patterns' });
  }
});

module.exports = router;

