const { query } = require('../utils/database');

/**
 * Masterclass Service
 * Handles masterclass display rules (only show if scheduled)
 */

/**
 * Get scheduled masterclasses for a problem type
 * @param {string} problemType - Problem type
 * @param {Object} userSchedule - User's schedule/availability
 * @returns {Array} Scheduled masterclasses
 */
async function getScheduledMasterclasses(problemType, userSchedule = {}) {
  try {
    // Query content table for scheduled masterclasses
    const result = await query(
      `SELECT * FROM content 
       WHERE content_type = 'masterclass'
         AND status = 'scheduled'
         AND scheduled_at >= NOW()
         AND (tags && $1::text[] OR category = $2)
       ORDER BY scheduled_at ASC
       LIMIT 5`,
      [[problemType], problemType]
    );

    return result.rows;
  } catch (error) {
    console.error('Get scheduled masterclasses error:', error);
    return [];
  }
}

/**
 * Check if masterclass is scheduled in admin system
 * @param {number} masterclassId - Masterclass ID
 * @returns {boolean} True if scheduled
 */
async function checkIfScheduled(masterclassId) {
  try {
    const result = await query(
      'SELECT status, scheduled_at FROM content WHERE id = $1 AND content_type = $2',
      [masterclassId, 'masterclass']
    );

    if (result.rows.length === 0) {
      return false;
    }

    const masterclass = result.rows[0];
    return masterclass.status === 'scheduled' && masterclass.scheduled_at >= new Date();
  } catch (error) {
    console.error('Check if scheduled error:', error);
    return false;
  }
}

/**
 * Request notification for future masterclasses
 * @param {number} userId - User ID
 * @param {string} masterclassType - Type of masterclass
 * @returns {Object} Notification request confirmation
 */
async function askForNotificationConsent(userId, masterclassType) {
  try {
    // Store notification preference
    await query(
      `INSERT INTO user_context_memory (user_id, preferences)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (user_id) 
       DO UPDATE SET preferences = user_context_memory.preferences || $2::jsonb`,
      [
        userId,
        JSON.stringify({
          masterclass_notifications: {
            [masterclassType]: true,
            requested_at: new Date().toISOString()
          }
        })
      ]
    );

    return {
      success: true,
      message: 'You will be notified when masterclasses become available'
    };
  } catch (error) {
    console.error('Request notification consent error:', error);
    throw error;
  }
}

module.exports = {
  getScheduledMasterclasses,
  checkIfScheduled,
  askForNotificationConsent
};

