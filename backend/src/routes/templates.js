const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const templateService = require('../services/templateService');
const { query } = require('../utils/database');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Save an activity template
 * POST /api/templates
 * Body: { role, problem_type, zone_mapping, tool_sequence, outcome_metrics }
 */
router.post('/', async (req, res) => {
  try {
    const { role, problem_type, zone_mapping, tool_sequence, outcome_metrics } = req.body;
    const userId = req.user.id;

    if (!role || !problem_type || !zone_mapping || !tool_sequence) {
      return res.status(400).json({ 
        error: 'Missing required fields: role, problem_type, zone_mapping, tool_sequence' 
      });
    }

    const template = await templateService.saveActivityTemplate(
      userId,
      role,
      problem_type,
      zone_mapping,
      tool_sequence,
      outcome_metrics || {}
    );

    res.status(201).json({
      message: 'Activity template saved successfully',
      template
    });
  } catch (error) {
    console.error('Save template error:', error);
    res.status(500).json({ error: 'Failed to save activity template' });
  }
});

/**
 * Get matching templates for a problem
 * GET /api/templates/suggestions?role=SALES&problem_type=deadline_stress
 */
router.get('/suggestions', async (req, res) => {
  try {
    const { role, problem_type } = req.query;
    const userId = req.user.id;

    if (!role || !problem_type) {
      return res.status(400).json({ 
        error: 'Missing required query parameters: role, problem_type' 
      });
    }

    // Get user demographics for better matching
    const userResult = await query(
      'SELECT age, location, cultural_background, gender FROM users WHERE id = $1',
      [userId]
    );
    const demographics = userResult.rows[0] || {};

    const templates = await templateService.findMatchingTemplates(
      role,
      problem_type,
      demographics,
      5
    );

    // Rank templates by success
    const rankedTemplates = templateService.rankTemplatesBySuccess(templates);

    res.json({
      templates: rankedTemplates,
      count: rankedTemplates.length
    });
  } catch (error) {
    console.error('Get template suggestions error:', error);
    res.status(500).json({ error: 'Failed to get template suggestions' });
  }
});

/**
 * Update template with outcome
 * PUT /api/templates/:id/outcome
 * Body: { resolved: boolean, outcome_metrics: {} }
 */
router.put('/:id/outcome', async (req, res) => {
  try {
    const { id } = req.params;
    const { resolved, outcome_metrics } = req.body;

    if (typeof resolved !== 'boolean') {
      return res.status(400).json({ error: 'Missing or invalid resolved field' });
    }

    const outcome = {
      resolved,
      ...outcome_metrics
    };

    const updated = await templateService.updateTemplateSuccessRate(
      parseInt(id),
      outcome
    );

    res.json({
      message: 'Template updated with outcome',
      success_rate: updated.success_rate,
      usage_count: updated.usage_count
    });
  } catch (error) {
    console.error('Update template outcome error:', error);
    res.status(500).json({ error: 'Failed to update template outcome' });
  }
});

/**
 * Get template by ID
 * GET /api/templates/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const template = await templateService.getTemplateById(parseInt(id));

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({ template });
  } catch (error) {
    console.error('Get template error:', error);
    res.status(500).json({ error: 'Failed to get template' });
  }
});

module.exports = router;

