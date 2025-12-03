const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');

const router = express.Router();

// Middleware to check if user is a manager or admin
const requireManager = async (req, res, next) => {
  if (req.user.role !== 'manager' && req.user.role !== 'enterprise_admin') {
    return res.status(403).json({ error: 'Manager or admin access required' });
  }
  next();
};

router.use(authenticateToken);
router.use(requireManager);

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/teams/',
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

/**
 * Get manager's teams
 * GET /api/manager/teams
 */
router.get('/teams', async (req, res) => {
  try {
    const managerId = req.user.id;

    const result = await query(
      `SELECT t.*, COUNT(tm.user_id) as member_count
       FROM teams t
       LEFT JOIN team_members tm ON t.id = tm.team_id
       WHERE t.manager_id = $1
       GROUP BY t.id
       ORDER BY t.created_at DESC`,
      [managerId]
    );

    res.json({ teams: result.rows });
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Failed to get teams' });
  }
});

/**
 * Create a new team
 * POST /api/manager/teams
 */
router.post('/teams', async (req, res) => {
  try {
    const { team_name, organization_id } = req.body;
    const managerId = req.user.id;

    if (!team_name) {
      return res.status(400).json({ error: 'team_name is required' });
    }

    const result = await query(
      `INSERT INTO teams (manager_id, organization_id, team_name)
       VALUES ($1, $2, $3)
       RETURNING id, team_name, created_at`,
      [managerId, organization_id || null, team_name]
    );

    res.status(201).json({ team: result.rows[0] });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

/**
 * Upload team members (Excel/CSV)
 * POST /api/manager/teams/:team_id/members/upload
 */
router.post('/teams/:team_id/members/upload', upload.single('file'), async (req, res) => {
  try {
    const { team_id } = req.params;
    const managerId = req.user.id;

    // Verify team ownership
    const teamCheck = await query(
      'SELECT id FROM teams WHERE id = $1 AND manager_id = $2',
      [team_id, managerId]
    );

    if (teamCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Team not found or access denied' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'File is required' });
    }

    const members = [];
    const errors = [];

    // Parse CSV file
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (row) => {
        // Expected columns: email, name (optional)
        if (row.email) {
          members.push({
            email: row.email,
            name: row.name || null
          });
        }
      })
      .on('end', async () => {
        // Process members
        const addedMembers = [];
        for (const member of members) {
          try {
            // Find or create user by email
            let userResult = await query(
              'SELECT id FROM users WHERE email = $1',
              [member.email]
            );

            let userId;
            if (userResult.rows.length === 0) {
              // Create user (would need password generation/email invitation in production)
              errors.push({ email: member.email, error: 'User not found - invitation required' });
              continue;
            } else {
              userId = userResult.rows[0].id;
            }

            // Add to team
            await query(
              `INSERT INTO team_members (team_id, user_id, role)
               VALUES ($1, $2, 'member')
               ON CONFLICT (team_id, user_id) DO NOTHING`,
              [team_id, userId]
            );

            addedMembers.push({ email: member.email, user_id: userId });
          } catch (error) {
            errors.push({ email: member.email, error: error.message });
          }
        }

        // Clean up file
        fs.unlinkSync(req.file.path);

        res.json({
          message: `Processed ${members.length} members`,
          added: addedMembers.length,
          errors: errors.length,
          details: {
            added_members: addedMembers,
            errors: errors
          }
        });
      });
  } catch (error) {
    console.error('Upload team members error:', error);
    res.status(500).json({ error: 'Failed to upload team members' });
  }
});

/**
 * Get team members
 * GET /api/manager/teams/:team_id/members
 */
router.get('/teams/:team_id/members', async (req, res) => {
  try {
    const { team_id } = req.params;
    const managerId = req.user.id;

    // Verify team ownership
    const teamCheck = await query(
      'SELECT id FROM teams WHERE id = $1 AND manager_id = $2',
      [team_id, managerId]
    );

    if (teamCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Team not found or access denied' });
    }

    const result = await query(
      `SELECT tm.*, u.email, u.onboarding_data
       FROM team_members tm
       JOIN users u ON tm.user_id = u.id
       WHERE tm.team_id = $1
       ORDER BY tm.joined_at DESC`,
      [team_id]
    );

    res.json({ members: result.rows });
  } catch (error) {
    console.error('Get team members error:', error);
    res.status(500).json({ error: 'Failed to get team members' });
  }
});

/**
 * Assign module to team members
 * POST /api/manager/assign-module
 */
router.post('/assign-module', async (req, res) => {
  try {
    const { assignee_ids, content_type, content_id, due_date } = req.body;
    const assignerId = req.user.id;

    if (!assignee_ids || !Array.isArray(assignee_ids) || assignee_ids.length === 0) {
      return res.status(400).json({ error: 'assignee_ids array is required' });
    }

    if (!content_type || !content_id) {
      return res.status(400).json({ error: 'content_type and content_id are required' });
    }

    const assignments = [];
    for (const assigneeId of assignee_ids) {
      const result = await query(
        `INSERT INTO module_assignments 
         (assigner_id, assignee_id, content_type, content_id, assigned_at, due_date, status)
         VALUES ($1, $2, $3, $4, NOW(), $5, 'assigned')
         RETURNING id`,
        [assignerId, assigneeId, content_type, content_id, due_date || null]
      );

      assignments.push(result.rows[0].id);
    }

    res.status(201).json({
      message: `Assigned ${assignments.length} module(s)`,
      assignment_ids: assignments
    });
  } catch (error) {
    console.error('Assign module error:', error);
    res.status(500).json({ error: 'Failed to assign module' });
  }
});

/**
 * Get team insights (aggregated, anonymized data)
 * GET /api/manager/teams/:team_id/insights
 */
router.get('/teams/:team_id/insights', async (req, res) => {
  try {
    const { team_id } = req.params;
    const managerId = req.user.id;

    // Verify team ownership
    const teamCheck = await query(
      'SELECT id FROM teams WHERE id = $1 AND manager_id = $2',
      [team_id, managerId]
    );

    if (teamCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Team not found or access denied' });
    }

    // Get team member IDs
    const membersResult = await query(
      'SELECT user_id FROM team_members WHERE team_id = $1',
      [team_id]
    );

    const memberIds = membersResult.rows.map(r => r.user_id);

    if (memberIds.length === 0) {
      return res.json({
        team_id,
        member_count: 0,
        insights: {}
      });
    }

    // Aggregate team data (anonymized)
    const engagementResult = await query(
      `SELECT 
        COUNT(DISTINCT user_id) as active_members,
        COUNT(*) as total_messages,
        AVG(mood_score) as avg_mood_score
       FROM chat_messages
       WHERE user_id = ANY($1::int[])
       AND timestamp >= NOW() - INTERVAL '30 days'`,
      [memberIds]
    );

    const assessmentResult = await query(
      `SELECT 
        COUNT(*) as total_assessments,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_assessments
       FROM assessment_responses
       WHERE user_id = ANY($1::int[])
       AND started_at >= NOW() - INTERVAL '30 days'`,
      [memberIds]
    );

    const assignmentResult = await query(
      `SELECT 
        COUNT(*) as total_assignments,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_assignments
       FROM module_assignments
       WHERE assignee_id = ANY($1::int[])`,
      [memberIds]
    );

    res.json({
      team_id,
      member_count: memberIds.length,
      insights: {
        engagement: {
          active_members: parseInt(engagementResult.rows[0].active_members),
          total_messages: parseInt(engagementResult.rows[0].total_messages),
          avg_mood_score: parseFloat(engagementResult.rows[0].avg_mood_score) || 0
        },
        assessments: {
          total: parseInt(assessmentResult.rows[0].total_assessments),
          completed: parseInt(assessmentResult.rows[0].completed_assessments),
          completion_rate: assessmentResult.rows[0].total_assessments > 0
            ? (assessmentResult.rows[0].completed_assessments / assessmentResult.rows[0].total_assessments) * 100
            : 0
        },
        assignments: {
          total: parseInt(assignmentResult.rows[0].total_assignments),
          completed: parseInt(assignmentResult.rows[0].completed_assignments),
          completion_rate: assignmentResult.rows[0].total_assignments > 0
            ? (assignmentResult.rows[0].completed_assignments / assignmentResult.rows[0].total_assignments) * 100
            : 0
        }
      }
    });
  } catch (error) {
    console.error('Get team insights error:', error);
    res.status(500).json({ error: 'Failed to get team insights' });
  }
});

module.exports = router;

