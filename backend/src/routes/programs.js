const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const programService = require('../services/programService');
const programRefinementService = require('../services/programRefinementService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Create follow-along plan
 * POST /api/programs/create-plan
 */
router.post('/create-plan', async (req, res) => {
  try {
    const { name, tools, duration_weeks } = req.body;
    const userId = req.user.id;

    if (!name || !tools || !duration_weeks) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, tools, duration_weeks' 
      });
    }

    const program = await programService.createProgram(
      userId,
      name,
      tools,
      duration_weeks
    );

    res.status(201).json({
      message: 'Program created successfully',
      program
    });
  } catch (error) {
    console.error('Create program error:', error);
    res.status(500).json({ error: 'Failed to create program' });
  }
});

/**
 * Get program schedule
 * GET /api/programs/:programId/schedule
 */
router.get('/:programId/schedule', async (req, res) => {
  try {
    const { programId } = req.params;
    const userId = req.user.id;

    const schedule = await programService.getProgramSchedule(userId, parseInt(programId));

    if (!schedule) {
      return res.status(404).json({ error: 'Program not found' });
    }

    res.json({ schedule });
  } catch (error) {
    console.error('Get program schedule error:', error);
    res.status(500).json({ error: 'Failed to get program schedule' });
  }
});

/**
 * Refine program based on outcomes
 * PUT /api/programs/:programId/refine
 */
router.put('/:programId/refine', async (req, res) => {
  try {
    const { programId } = req.params;
    const userId = req.user.id;
    const { action, data } = req.body; // action: 'add_boosters' | 'replace_tools'

    // Verify ownership
    const programCheck = await query(
      'SELECT user_id FROM programs WHERE id = $1',
      [programId]
    );

    if (programCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Program not found' });
    }

    if (programCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    let result;
    if (action === 'add_boosters') {
      result = await programRefinementService.addBoosterSessions(
        parseInt(programId),
        data.weak_areas || []
      );
    } else if (action === 'replace_tools') {
      result = await programRefinementService.replaceTools(
        parseInt(programId),
        data.underperforming_tools || [],
        data.replacement_tools || []
      );
    } else {
      return res.status(400).json({ error: 'Invalid action' });
    }

    res.json({
      message: 'Program refined successfully',
      ...result
    });
  } catch (error) {
    console.error('Refine program error:', error);
    res.status(500).json({ error: 'Failed to refine program' });
  }
});

/**
 * Get program refinement suggestions
 * GET /api/programs/:programId/refinement-suggestions
 */
router.get('/:programId/refinement-suggestions', async (req, res) => {
  try {
    const { programId } = req.params;
    const userId = req.user.id;

    // Verify ownership
    const programCheck = await query(
      'SELECT user_id FROM programs WHERE id = $1',
      [programId]
    );

    if (programCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Program not found' });
    }

    if (programCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const analysis = await programRefinementService.analyzeProgramOutcomes(parseInt(programId));
    const suggestions = await programRefinementService.suggestRefinements(parseInt(programId), {});

    res.json({
      analysis,
      suggestions
    });
  } catch (error) {
    console.error('Get refinement suggestions error:', error);
    res.status(500).json({ error: 'Failed to get refinement suggestions' });
  }
});

module.exports = router;

