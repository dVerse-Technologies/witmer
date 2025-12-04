const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const teamDynamicsService = require('../services/teamDynamicsService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Generate team dynamics analysis
 * POST /api/team-dynamics/analyze
 */
router.post('/analyze', async (req, res) => {
  try {
    const { team_id } = req.body;
    const userId = req.user.id;

    if (!team_id) {
      return res.status(400).json({ error: 'Missing required field: team_id' });
    }

    // Verify user is manager of the team
    const teamCheck = await query(
      'SELECT manager_id FROM teams WHERE id = $1',
      [team_id]
    );

    if (teamCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (teamCheck.rows[0].manager_id !== userId) {
      return res.status(403).json({ error: 'Not authorized to analyze this team' });
    }

    const result = await teamDynamicsService.analyzeTeamDynamics(team_id);

    res.status(201).json({
      message: 'Team dynamics analysis generated',
      unique_id: result.unique_id,
      analysis: result.analysis
    });
  } catch (error) {
    console.error('Analyze team dynamics error:', error);
    res.status(500).json({ error: 'Failed to analyze team dynamics' });
  }
});

/**
 * Get analysis by unique ID
 * GET /api/team-dynamics/:uniqueId
 */
router.get('/:uniqueId', async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const analysis = await teamDynamicsService.getAnalysisByUniqueId(uniqueId);

    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    res.json({ analysis });
  } catch (error) {
    console.error('Get analysis error:', error);
    res.status(500).json({ error: 'Failed to get analysis' });
  }
});

/**
 * Get latest analysis for a team
 * GET /api/team-dynamics/team/:teamId
 */
router.get('/team/:teamId', async (req, res) => {
  try {
    const { teamId } = req.params;
    const userId = req.user.id;

    // Verify authorization
    const teamCheck = await query(
      'SELECT manager_id FROM teams WHERE id = $1',
      [teamId]
    );

    if (teamCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (teamCheck.rows[0].manager_id !== userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await query(
      `SELECT * FROM team_dynamics_analysis 
       WHERE team_id = $1 
       ORDER BY generated_at DESC 
       LIMIT 1`,
      [teamId]
    );

    if (result.rows.length === 0) {
      return res.json({ analysis: null, message: 'No analysis found for this team' });
    }

    const analysis = result.rows[0];
    res.json({
      analysis: {
        ...analysis,
        analysis_data: typeof analysis.analysis_data === 'string'
          ? JSON.parse(analysis.analysis_data)
          : analysis.analysis_data
      }
    });
  } catch (error) {
    console.error('Get team analysis error:', error);
    res.status(500).json({ error: 'Failed to get team analysis' });
  }
});

module.exports = router;

