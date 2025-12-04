const { query } = require('../utils/database');
const clientDataService = require('./clientDataService');

/**
 * Profile Validation Service
 * Handles quarterly check-ins, role transitions, and profile accuracy validation
 */

/**
 * Schedule quarterly validation for a user
 * @param {number} userId - User ID
 * @returns {Object} Validation schedule
 */
async function scheduleQuarterlyValidation(userId) {
  try {
    const nextDue = new Date();
    nextDue.setMonth(nextDue.getMonth() + 3); // 3 months from now

    // Generate validation questions
    const questions = [
      {
        id: 'growth_mindset',
        question: 'Does this growth mindset insight still resonate with you?',
        type: 'scale',
        scale: { min: 1, max: 10 }
      },
      {
        id: 'recommendations_fit',
        question: 'Do the recommendations I\'m showing still fit your current role and context?',
        type: 'yes_no'
      },
      {
        id: 'profile_accuracy',
        question: 'How accurate is your profile? (1 = Not accurate, 10 = Very accurate)',
        type: 'scale',
        scale: { min: 1, max: 10 }
      },
      {
        id: 'changes_needed',
        question: 'What has changed in your work or personal life that I should know about?',
        type: 'text'
      }
    ];

    const result = await query(
      `INSERT INTO profile_validations 
       (user_id, validation_type, questions, next_validation_due)
       VALUES ($1, 'quarterly', $2, $3)
       RETURNING *`,
      [userId, JSON.stringify(questions), nextDue]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Schedule quarterly validation error:', error);
    throw error;
  }
}

/**
 * Check if user has a role transition
 * @param {number} userId - User ID
 * @param {string} newRole - New role
 * @returns {boolean} True if role transition detected
 */
async function checkRoleTransition(userId, newRole) {
  try {
    const userResult = await query(
      'SELECT role, onboarding_data FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return false;
    }

    const currentRole = userResult.rows[0].role;
    const onboardingData = typeof userResult.rows[0].onboarding_data === 'string'
      ? JSON.parse(userResult.rows[0].onboarding_data)
      : userResult.rows[0].onboarding_data;

    const previousRole = onboardingData?.role || currentRole;

    // Detect transition if:
    // 1. Previous role (from onboarding_data) differs from new role, OR
    // 2. Current role differs from new role
    // This ensures we catch transitions even when onboarding_data.role exists but differs
    const hasPreviousRoleTransition = previousRole && previousRole !== newRole;
    const hasCurrentRoleTransition = currentRole !== newRole;
    
    return hasPreviousRoleTransition || hasCurrentRoleTransition;
  } catch (error) {
    console.error('Check role transition error:', error);
    return false;
  }
}

/**
 * Handle role transition validation
 * @param {number} userId - User ID
 * @param {string} newRole - New role
 * @returns {Object} Validation object
 */
async function handleRoleTransition(userId, newRole) {
  try {
    const questions = [
      {
        id: 'like_what_showing',
        question: 'Do you like what I am showing you?',
        type: 'yes_no',
        context: 'Especially important during role transitions'
      },
      {
        id: 'recommendations_fit_new_role',
        question: 'Do the current recommendations still fit your new role context?',
        type: 'yes_no'
      },
      {
        id: 'new_challenges',
        question: 'What new challenges are you facing in your new role?',
        type: 'text'
      },
      {
        id: 'needs_different',
        question: 'What do you need differently now compared to your previous role?',
        type: 'text'
      }
    ];

    const result = await query(
      `INSERT INTO profile_validations 
       (user_id, validation_type, questions)
       VALUES ($1, 'role_transition', $2)
       RETURNING *`,
      [userId, JSON.stringify(questions)]
    );

    // Recalibrate weights based on new role
    await recalibrateWeights(userId, newRole);

    return result.rows[0];
  } catch (error) {
    console.error('Handle role transition error:', error);
    throw error;
  }
}

/**
 * Recalibrate profile weights based on new role
 * @param {number} userId - User ID
 * @param {string} newRole - New role
 */
async function recalibrateWeights(userId, newRole) {
  try {
    // Get role weights from client data
    const roleWeight = clientDataService.getRoleWeight(newRole);

    if (!roleWeight) {
      console.warn(`No role weight found for role: ${newRole}`);
      return;
    }

    // Update user preferences with new role weights
    const contextResult = await query(
      'SELECT preferences FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return;
    }

    const preferences = typeof contextResult.rows[0].preferences === 'string'
      ? JSON.parse(contextResult.rows[0].preferences)
      : contextResult.rows[0].preferences;

    preferences.role_weights = roleWeight;
    preferences.current_role = newRole;

    await query(
      'UPDATE user_context_memory SET preferences = $1, updated_at = NOW() WHERE user_id = $2',
      [JSON.stringify(preferences), userId]
    );

    // Normalize role to lowercase to match database constraint
    // Valid roles: 'individual', 'manager', 'enterprise_admin'
    const normalizedRole = newRole.toLowerCase();
    const validRoles = ['individual', 'manager', 'enterprise_admin'];
    
    // Only update if role is valid
    if (!validRoles.includes(normalizedRole)) {
      console.warn(`Invalid role: ${newRole}. Valid roles are: ${validRoles.join(', ')}`);
      return;
    }

    // Update onboarding_data with new role
    await query(
      `UPDATE users 
       SET onboarding_data = jsonb_set(
         COALESCE(onboarding_data, '{}'::jsonb),
         '{role}',
         $1::jsonb
       ),
       role = $2
       WHERE id = $3`,
      [JSON.stringify(normalizedRole), normalizedRole, userId]
    );
  } catch (error) {
    console.error('Recalibrate weights error:', error);
    throw error;
  }
}

/**
 * Validate profile with user responses
 * @param {number} userId - User ID
 * @param {number} validationId - Validation ID
 * @param {Object} responses - User responses
 * @returns {Object} Validation result
 */
async function validateProfile(userId, validationId, responses) {
  try {
    const validationResult = await query(
      'SELECT * FROM profile_validations WHERE id = $1 AND user_id = $2',
      [validationId, userId]
    );

    if (validationResult.rows.length === 0) {
      throw new Error('Validation not found');
    }

    const validation = validationResult.rows[0];

    // Update validation with responses
    await query(
      `UPDATE profile_validations 
       SET responses = $1, validated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(responses), validationId]
    );

    // Process responses and update profile if needed
    if (responses.profile_accuracy && responses.profile_accuracy < 5) {
      // Profile accuracy is low, flag for manual review
      await query(
        `UPDATE user_context_memory 
         SET key_memories = key_memories || ' Profile accuracy flagged for review.'
         WHERE user_id = $1`,
        [userId]
      );
    }

    // If role transition, update activity templates
    if (validation.validation_type === 'role_transition' && responses.recommendations_fit_new_role === false) {
      // User indicates recommendations don't fit, update templates
      // This will be handled by the recommendation service
    }

    return {
      success: true,
      message: 'Profile validation completed',
      next_validation_due: validation.next_validation_due
    };
  } catch (error) {
    console.error('Validate profile error:', error);
    throw error;
  }
}

/**
 * Check if user needs validation
 * @param {number} userId - User ID
 * @returns {Object|null} Pending validation or null
 */
async function checkValidationNeeded(userId) {
  try {
    // Check for pending quarterly validations
    const quarterlyResult = await query(
      `SELECT * FROM profile_validations 
       WHERE user_id = $1 
       AND validation_type = 'quarterly'
       AND validated_at IS NULL
       AND next_validation_due <= NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (quarterlyResult.rows.length > 0) {
      const validation = quarterlyResult.rows[0];
      return {
        ...validation,
        questions: typeof validation.questions === 'string'
          ? JSON.parse(validation.questions)
          : validation.questions
      };
    }

    // Check for pending role transition validations
    const roleTransitionResult = await query(
      `SELECT * FROM profile_validations 
       WHERE user_id = $1 
       AND validation_type = 'role_transition'
       AND validated_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (roleTransitionResult.rows.length > 0) {
      const validation = roleTransitionResult.rows[0];
      return {
        ...validation,
        questions: typeof validation.questions === 'string'
          ? JSON.parse(validation.questions)
          : validation.questions
      };
    }

    return null;
  } catch (error) {
    console.error('Check validation needed error:', error);
    return null;
  }
}

module.exports = {
  scheduleQuarterlyValidation,
  checkRoleTransition,
  handleRoleTransition,
  recalibrateWeights,
  validateProfile,
  checkValidationNeeded
};

