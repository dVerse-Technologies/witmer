const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const profileValidationService = require('../services/profileValidationService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Check if validation is needed
 * GET /api/profile/validation/check
 */
router.get('/validation/check', async (req, res) => {
  try {
    const userId = req.user.id;
    const validation = await profileValidationService.checkValidationNeeded(userId);

    if (!validation) {
      return res.json({ 
        needs_validation: false,
        message: 'No validation needed at this time'
      });
    }

    res.json({
      needs_validation: true,
      validation: {
        id: validation.id,
        type: validation.validation_type,
        validation_type: validation.validation_type, // Include both for compatibility
        questions: validation.questions,
        created_at: validation.created_at
      }
    });
  } catch (error) {
    console.error('Check validation error:', error);
    res.status(500).json({ error: 'Failed to check validation status' });
  }
});

/**
 * Submit validation responses
 * POST /api/profile/validation
 * Body: { validation_id, responses: {} }
 */
router.post('/validation', async (req, res) => {
  try {
    const { validation_id, responses } = req.body;
    const userId = req.user.id;

    if (!validation_id || !responses) {
      return res.status(400).json({ 
        error: 'Missing required fields: validation_id, responses' 
      });
    }

    const result = await profileValidationService.validateProfile(
      userId,
      validation_id,
      responses
    );

    res.json({
      message: 'Validation submitted successfully',
      ...result
    });
  } catch (error) {
    console.error('Submit validation error:', error);
    res.status(500).json({ error: 'Failed to submit validation' });
  }
});

/**
 * Handle role transition
 * PUT /api/profile/role-transition
 * Body: { new_role: 'SALES' }
 */
router.put('/role-transition', async (req, res) => {
  try {
    const { new_role } = req.body;
    const userId = req.user.id;

    if (!new_role) {
      return res.status(400).json({ error: 'Missing required field: new_role' });
    }

    // Check if role transition is needed
    const isTransition = await profileValidationService.checkRoleTransition(userId, new_role);

    if (!isTransition) {
      return res.json({ 
        message: 'No role transition detected',
        current_role: new_role
      });
    }

    // Handle role transition
    const validation = await profileValidationService.handleRoleTransition(userId, new_role);

    res.json({
      message: 'Role transition detected. Please complete validation.',
      validation: {
        id: validation.id,
        type: validation.validation_type,
        validation_type: validation.validation_type, // Include both for compatibility
        questions: typeof validation.questions === 'string'
          ? JSON.parse(validation.questions)
          : validation.questions
      }
    });
  } catch (error) {
    console.error('Role transition error:', error);
    res.status(500).json({ error: 'Failed to handle role transition' });
  }
});

/**
 * Schedule quarterly validation (admin/internal use)
 * POST /api/profile/validation/schedule
 */
router.post('/validation/schedule', async (req, res) => {
  try {
    const userId = req.user.id;
    const validation = await profileValidationService.scheduleQuarterlyValidation(userId);

    res.json({
      message: 'Quarterly validation scheduled',
      validation: {
        id: validation.id,
        next_validation_due: validation.next_validation_due
      }
    });
  } catch (error) {
    console.error('Schedule validation error:', error);
    res.status(500).json({ error: 'Failed to schedule validation' });
  }
});

module.exports = router;

