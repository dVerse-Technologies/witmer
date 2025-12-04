const { query } = require('../utils/database');

/**
 * Gamification Service
 * Handles badges, streaks, and profile completion tracking
 */

/**
 * Award a badge to a user
 * @param {number} userId - User ID
 * @param {string} badgeType - Badge type (e.g., 'profile_complete', 'streak_7', 'first_tool')
 * @param {string} badgeName - Display name for the badge
 * @returns {Object} Badge object
 */
async function awardBadge(userId, badgeType, badgeName) {
  try {
    // Check if user already has this badge
    const existingResult = await query(
      'SELECT id FROM user_badges WHERE user_id = $1 AND badge_type = $2',
      [userId, badgeType]
    );

    if (existingResult.rows.length > 0) {
      // Badge already exists, return existing
      const badgeResult = await query(
        'SELECT * FROM user_badges WHERE user_id = $1 AND badge_type = $2',
        [userId, badgeType]
      );
      return badgeResult.rows[0];
    }

    // Award new badge
    const result = await query(
      `INSERT INTO user_badges (user_id, badge_type, badge_name)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, badgeType, badgeName]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Award badge error:', error);
    throw error;
  }
}

/**
 * Update user streak
 * @param {number} userId - User ID
 * @returns {Object} Updated streak information
 */
async function updateStreak(userId) {
  try {
    const contextResult = await query(
      'SELECT streak_count, last_activity_date FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return { streak_count: 0, is_new_streak: false };
    }

    const context = contextResult.rows[0];
    const today = new Date().toISOString().split('T')[0];
    const lastActivity = context.last_activity_date 
      ? new Date(context.last_activity_date).toISOString().split('T')[0]
      : null;

    let newStreakCount = context.streak_count || 0;
    let isNewStreak = false;

    if (!lastActivity) {
      // First activity
      newStreakCount = 1;
      isNewStreak = true;
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastActivity === today) {
        // Already logged today, no change
        newStreakCount = context.streak_count;
      } else if (lastActivity === yesterdayStr) {
        // Consecutive day, increment streak
        newStreakCount = (context.streak_count || 0) + 1;
        isNewStreak = true;
      } else {
        // Streak broken, reset to 1
        newStreakCount = 1;
        isNewStreak = true;
      }
    }

    // Update streak in database
    await query(
      `UPDATE user_context_memory 
       SET streak_count = $1, last_activity_date = $2, updated_at = NOW()
       WHERE user_id = $3`,
      [newStreakCount, today, userId]
    );

    // Award streak badges
    if (newStreakCount === 7) {
      await awardBadge(userId, 'streak_7', '7 Day Streak');
    } else if (newStreakCount === 30) {
      await awardBadge(userId, 'streak_30', '30 Day Streak');
    } else if (newStreakCount === 100) {
      await awardBadge(userId, 'streak_100', '100 Day Streak');
    }

    return {
      streak_count: newStreakCount,
      is_new_streak: isNewStreak,
      last_activity_date: today
    };
  } catch (error) {
    console.error('Update streak error:', error);
    throw error;
  }
}

/**
 * Get user badges
 * @param {number} userId - User ID
 * @returns {Array} Array of badge objects
 */
async function getUserBadges(userId) {
  try {
    const result = await query(
      'SELECT * FROM user_badges WHERE user_id = $1 ORDER BY earned_at DESC',
      [userId]
    );

    return result.rows;
  } catch (error) {
    console.error('Get user badges error:', error);
    throw error;
  }
}

/**
 * Check profile completion and award badges
 * @param {number} userId - User ID
 * @returns {Object} Profile completion status and badges awarded
 */
async function checkProfileCompletionBadges(userId) {
  try {
    const userResult = await query(
      'SELECT age, location, cultural_background, gender, onboarding_data FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return { completion_percentage: 0, badges_awarded: [] };
    }

    const user = userResult.rows[0];
    const onboardingData = typeof user.onboarding_data === 'string'
      ? JSON.parse(user.onboarding_data)
      : user.onboarding_data;

    // Calculate completion percentage
    let completedFields = 0;
    const totalFields = 7; // age, location, cultural_background, gender, role, experience, industry

    if (user.age) completedFields++;
    if (user.location) completedFields++;
    if (user.cultural_background) completedFields++;
    if (user.gender) completedFields++;
    if (onboardingData.role) completedFields++;
    if (onboardingData.experience) completedFields++;
    if (onboardingData.industry) completedFields++;

    const completionPercentage = Math.round((completedFields / totalFields) * 100);
    const badgesAwarded = [];

    // Award badges based on completion
    if (completionPercentage >= 50 && completionPercentage < 100) {
      const badge = await awardBadge(userId, 'profile_partial', 'Profile Started');
      if (badge) badgesAwarded.push(badge);
    } else if (completionPercentage === 100) {
      const badge = await awardBadge(userId, 'profile_complete', 'Profile Complete');
      if (badge) badgesAwarded.push(badge);
    }

    return {
      completion_percentage: completionPercentage,
      completed_fields: completedFields,
      total_fields: totalFields,
      badges_awarded: badgesAwarded
    };
  } catch (error) {
    console.error('Check profile completion badges error:', error);
    throw error;
  }
}

/**
 * Get user streak information
 * @param {number} userId - User ID
 * @returns {Object} Streak information
 */
async function getStreakInfo(userId) {
  try {
    const result = await query(
      'SELECT streak_count, last_activity_date FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return { streak_count: 0, last_activity_date: null };
    }

    return {
      streak_count: result.rows[0].streak_count || 0,
      last_activity_date: result.rows[0].last_activity_date
    };
  } catch (error) {
    console.error('Get streak info error:', error);
    throw error;
  }
}

module.exports = {
  awardBadge,
  updateStreak,
  getUserBadges,
  checkProfileCompletionBadges,
  getStreakInfo
};

