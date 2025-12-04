const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const teamActivityService = require('../services/teamActivityService');
const { query } = require('../utils/database');

const router = express.Router();

router.use(authenticateToken);

/**
 * Invite team to problem solution
 * POST /api/team-activity/invite
 */
router.post('/invite', async (req, res) => {
  try {
    const { team_id, problem_id, email_list } = req.body;
    const userId = req.user.id;

    if (!team_id || !problem_id || !email_list) {
      return res.status(400).json({ 
        error: 'Missing required fields: team_id, problem_id, email_list' 
      });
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
      return res.status(403).json({ error: 'Not authorized to invite this team' });
    }

    const result = await teamActivityService.inviteTeamToProblem(team_id, problem_id, email_list);

    res.json({
      message: 'Team invitations sent',
      ...result
    });
  } catch (error) {
    console.error('Invite team error:', error);
    res.status(500).json({ error: 'Failed to send team invitations' });
  }
});

/**
 * Get anonymized team insights
 * GET /api/team-activity/:teamId/insights
 */
router.get('/:teamId/insights', async (req, res) => {
  try {
    const { teamId } = req.params;
    const { problem_type } = req.query;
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

    const insights = await teamActivityService.generateAnonymizedTeamInsights(
      parseInt(teamId),
      problem_type || 'general'
    );

    res.json({ insights });
  } catch (error) {
    console.error('Get team insights error:', error);
    res.status(500).json({ error: 'Failed to get team insights' });
  }
});

/**
 * Get team risk flags
 * GET /api/team-activity/:teamId/risks
 */
router.get('/:teamId/risks', async (req, res) => {
  try {
    const { teamId } = req.params;
    const { problem_type } = req.query;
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

    // Get team members
    const membersResult = await query(
      'SELECT user_id FROM team_members WHERE team_id = $1',
      [teamId]
    );

    const risks = await teamActivityService.flagTeamRisks(
      membersResult.rows,
      problem_type || 'general'
    );

    res.json({ risks });
  } catch (error) {
    console.error('Get team risks error:', error);
    res.status(500).json({ error: 'Failed to get team risks' });
  }
});

module.exports = router;

