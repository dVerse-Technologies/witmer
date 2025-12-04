const { query } = require('../utils/database');
const profileValidationService = require('./profileValidationService');

/**
 * Create a content notification
 */
async function createContentNotification(userId, type, data) {
  try {
    // Get content title if content_id provided
    let title = data.title || `${data.content_type} notification`;
    if (data.content_id && !data.title) {
      const contentResult = await query(
        'SELECT title FROM content WHERE id = $1',
        [data.content_id]
      );
      if (contentResult.rows.length > 0) {
        title = contentResult.rows[0].title;
      }
    }

    // Create notification message
    let message = '';
    switch (type) {
      case 'content_scheduled':
        message = `Your ${data.content_type} "${title}" has been scheduled for ${new Date(data.scheduled_at).toLocaleString()}`;
        break;
      case 'content_reminder':
        message = `Reminder: Your ${data.content_type} "${title}" starts in ${data.reminder_minutes || 15} minutes`;
        break;
      case 'content_recommended':
        message = `New ${data.content_type} recommended for you: "${title}"`;
        break;
      case 'content_assigned':
        message = `A ${data.content_type} "${title}" has been assigned to you`;
        break;
      case 'assessment_due':
        message = `Your assessment "${title}" is due soon`;
        break;
      default:
        message = `Notification: ${title}`;
    }

    // Store notification in chat_messages as proactive message
    await query(
      `INSERT INTO chat_messages (user_id, message, response, timestamp)
       VALUES ($1, '[PROACTIVE]', $2, NOW())`,
      [userId, message]
    );

    // Send WebSocket notification if available
    try {
      const wsService = require('./websocketService');
      if (wsService && wsService.sendToUser) {
        wsService.sendToUser(userId, {
          type: 'notification',
          notification_type: type,
          message: message,
          data: data
        });
      }
    } catch (wsError) {
      // WebSocket not available, continue without it
      console.log('WebSocket notification skipped:', wsError.message);
    }

    return { success: true, message };
  } catch (error) {
    console.error('Error creating content notification:', error);
    throw error;
  }
}

/**
 * Scheduler Service
 * Handles scheduling, reminders, and rescheduling of assessments, programs, and masterclasses
 */

/**
 * Schedule an item (assessment, program, masterclass)
 * @param {number} userId - User ID
 * @param {string} contentType - Content type
 * @param {number} contentId - Content ID
 * @param {Date} scheduledAt - Scheduled time
 * @param {number} reminderMinutes - Reminder minutes before
 * @param {boolean} sendCalendarInvite - Whether to send calendar invite (default: false, requires confirmation)
 * @returns {Object} Scheduled item
 */
async function scheduleItem(userId, contentType, contentId, scheduledAt, reminderMinutes = 15, sendCalendarInvite = false) {
  try {
    // Create scheduled item
    const result = await query(
      `INSERT INTO scheduled_items 
       (user_id, content_type, content_id, scheduled_at, status)
       VALUES ($1, $2, $3, $4, 'scheduled')
       RETURNING id, scheduled_at`,
      [userId, contentType, contentId, scheduledAt]
    );

    const scheduledItem = result.rows[0];

    // Only create calendar event if user confirmed
    if (sendCalendarInvite) {
      await query(
        `INSERT INTO calendar_events 
         (user_id, scheduled_item_id, event_title, event_description, start_time, event_type)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          userId,
          scheduledItem.id,
          `${contentType} scheduled`,
          `Scheduled ${contentType} at ${scheduledAt}`,
          scheduledAt,
          contentType
        ]
      );
    }

    // Schedule reminder
    if (reminderMinutes > 0) {
      const reminderTime = new Date(scheduledAt);
      reminderTime.setMinutes(reminderTime.getMinutes() - reminderMinutes);
      
      // Store reminder time in scheduled_items (can be enhanced with a reminders table)
      // For now, we'll check reminderMinutes before the scheduled time
    }

    // Send notification
    try {
      const contentResult = await query(
        'SELECT title FROM content WHERE id = $1',
        [contentId]
      );
      await createContentNotification(userId, 'content_scheduled', {
        content_type: contentType,
        content_id: contentId,
        scheduled_at: scheduledAt,
        scheduled_item_id: scheduledItem.id,
        title: contentResult.rows[0]?.title
      });
    } catch (notifError) {
      console.error('Error sending schedule notification:', notifError);
      // Don't fail the schedule operation if notification fails
    }

    return {
      success: true,
      scheduledItem: scheduledItem
    };
  } catch (error) {
    console.error('Error scheduling item:', error);
    throw error;
  }
}

/**
 * Reschedule an item
 */
async function rescheduleItem(scheduledItemId, newScheduledAt) {
  try {
    // Get original scheduled item
    const originalResult = await query(
      'SELECT * FROM scheduled_items WHERE id = $1',
      [scheduledItemId]
    );

    if (originalResult.rows.length === 0) {
      throw new Error('Scheduled item not found');
    }

    const original = originalResult.rows[0];

    // Create new scheduled item (marking original as rescheduled)
    const newResult = await query(
      `INSERT INTO scheduled_items 
       (user_id, content_type, content_id, scheduled_at, status, rescheduled_from_id)
       VALUES ($1, $2, $3, $4, 'scheduled', $5)
       RETURNING id`,
      [
        original.user_id,
        original.content_type,
        original.content_id,
        newScheduledAt,
        scheduledItemId
      ]
    );

    // Update original status
    await query(
      'UPDATE scheduled_items SET status = $1 WHERE id = $2',
      ['rescheduled', scheduledItemId]
    );

    // Update calendar event
    await query(
      `UPDATE calendar_events 
       SET start_time = $1, updated_at = NOW()
       WHERE scheduled_item_id = $2`,
      [newScheduledAt, scheduledItemId]
    );

    return {
      success: true,
      newScheduledItemId: newResult.rows[0].id
    };
  } catch (error) {
    console.error('Error rescheduling item:', error);
    throw error;
  }
}

/**
 * Cancel a scheduled item
 */
async function cancelScheduledItem(scheduledItemId) {
  try {
    await query(
      'UPDATE scheduled_items SET status = $1 WHERE id = $2',
      ['cancelled', scheduledItemId]
    );

    // Also update calendar event
    await query(
      `UPDATE calendar_events 
       SET updated_at = NOW()
       WHERE scheduled_item_id = $1`,
      [scheduledItemId]
    );

    return { success: true };
  } catch (error) {
    console.error('Error cancelling scheduled item:', error);
    throw error;
  }
}

/**
 * Get user's scheduled items
 */
async function getUserScheduledItems(userId, startDate = null, endDate = null) {
  try {
    let queryText = `
      SELECT si.*, c.title, c.description, c.content_type
      FROM scheduled_items si
      LEFT JOIN content c ON si.content_id = c.id
      WHERE si.user_id = $1
    `;
    const params = [userId];

    if (startDate) {
      queryText += ` AND si.scheduled_at >= $${params.length + 1}`;
      params.push(startDate);
    }

    if (endDate) {
      queryText += ` AND si.scheduled_at <= $${params.length + 1}`;
      params.push(endDate);
    }

    queryText += ` ORDER BY si.scheduled_at ASC`;

    const result = await query(queryText, params);

    return result.rows;
  } catch (error) {
    console.error('Error getting scheduled items:', error);
    throw error;
  }
}

/**
 * Send reminders for upcoming scheduled items
 * Should be called by a scheduled job (cron)
 */
async function sendReminders(reminderMinutes = 15) {
  try {
    const reminderTime = new Date();
    reminderTime.setMinutes(reminderTime.getMinutes() + reminderMinutes);

    // Get items scheduled for reminderTime (within a 5-minute window)
    const reminderWindowStart = new Date(reminderTime);
    reminderWindowStart.setMinutes(reminderWindowStart.getMinutes() - 2);
    
    const reminderWindowEnd = new Date(reminderTime);
    reminderWindowEnd.setMinutes(reminderWindowEnd.getMinutes() + 2);

    const result = await query(
      `SELECT si.*, u.email, c.title
       FROM scheduled_items si
       JOIN users u ON si.user_id = u.id
       LEFT JOIN content c ON si.content_id = c.id
       WHERE si.scheduled_at BETWEEN $1 AND $2
       AND si.status = 'scheduled'
       AND si.reminder_sent = false`,
      [reminderWindowStart, reminderWindowEnd]
    );

    // Send reminders
    for (const item of result.rows) {
      // Mark reminder as sent
      await query(
        `UPDATE scheduled_items 
         SET reminder_sent = true, reminder_sent_at = NOW()
         WHERE id = $1`,
        [item.id]
      );

      // Send notification
      try {
        await createContentNotification(item.user_id, 'content_reminder', {
          content_type: item.content_type,
          content_id: item.content_id,
          scheduled_at: item.scheduled_at,
          scheduled_item_id: item.id,
          reminder_minutes: reminderMinutes,
          title: item.title
        });
      } catch (notifError) {
        console.error(`Error sending reminder for item ${item.id}:`, notifError);
      }
    }

    return { remindersSent: result.rows.length };
  } catch (error) {
    console.error('Error sending reminders:', error);
    throw error;
  }
}

/**
 * Complete a scheduled item
 */
async function completeScheduledItem(scheduledItemId) {
  try {
    await query(
      'UPDATE scheduled_items SET status = $1 WHERE id = $2',
      ['completed', scheduledItemId]
    );

    return { success: true };
  } catch (error) {
    console.error('Error completing scheduled item:', error);
    throw error;
  }
}

/**
 * Check and schedule quarterly validations for all users
 * This should be called by a cron job (e.g., daily)
 */
async function checkQuarterlyValidations() {
  try {
    // Get all users who need quarterly validation
    const usersResult = await query(
      `SELECT DISTINCT u.id 
       FROM users u
       LEFT JOIN profile_validations pv ON u.id = pv.user_id 
         AND pv.validation_type = 'quarterly'
         AND pv.validated_at IS NULL
       WHERE pv.id IS NULL 
          OR pv.next_validation_due <= NOW()
       LIMIT 100`
    );

    const scheduled = [];
    for (const row of usersResult.rows) {
      try {
        const validation = await profileValidationService.scheduleQuarterlyValidation(row.id);
        scheduled.push({ userId: row.id, validationId: validation.id });
      } catch (error) {
        console.error(`Failed to schedule validation for user ${row.id}:`, error);
      }
    }

    return { scheduled: scheduled.length, users: scheduled };
  } catch (error) {
    console.error('Check quarterly validations error:', error);
    throw error;
  }
}

module.exports = {
  scheduleItem,
  rescheduleItem,
  cancelScheduledItem,
  getUserScheduledItems,
  sendReminders,
  completeScheduledItem,
  createContentNotification,
  checkQuarterlyValidations
};

