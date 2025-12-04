const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');

const router = express.Router();
router.use(authenticateToken);

// Get unread proactive notifications
router.get('/unread', async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get proactive messages from last 24 hours
    const result = await query(
      `SELECT id, response as message, timestamp, 'proactive' as type
       FROM chat_messages
       WHERE user_id = $1 
       AND message = '[PROACTIVE]'
       AND timestamp > NOW() - INTERVAL '24 hours'
       ORDER BY timestamp DESC`,
      [userId]
    );

    res.json({
      unreadCount: result.rows.length,
      notifications: result.rows
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Failed to get notifications' });
  }
});

// Mark notification as read (optional - for future enhancement)
router.post('/read/:messageId', async (req, res) => {
  try {
    const userId = req.user.id;
    const messageId = req.params.messageId;
    
    // Verify message belongs to user
    const checkResult = await query(
      'SELECT id FROM chat_messages WHERE id = $1 AND user_id = $2',
      [messageId, userId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // For now, we'll just acknowledge it
    // In future, you could add a 'read' field to chat_messages table
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

// Get notification preferences
router.get('/preferences', async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await query(
      `SELECT preferences FROM user_context_memory WHERE user_id = $1`,
      [userId]
    );

    const preferences = result.rows[0]?.preferences || {};
    const notificationPrefs = preferences.notifications || {
      soundEnabled: true,
      proactiveEnabled: true,
      emailEnabled: false,
      pushEnabled: false
    };

    res.json({ preferences: notificationPrefs });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

// Update notification preferences
router.put('/preferences', async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      soundEnabled, 
      proactiveEnabled, 
      emailEnabled, 
      pushEnabled,
      contentNotifications 
    } = req.body;

    // Get current preferences
    const result = await query(
      'SELECT preferences FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    const currentPrefs = result.rows[0]?.preferences || {};
    const currentNotifications = currentPrefs.notifications || {
      soundEnabled: true,
      proactiveEnabled: true,
      emailEnabled: false,
      pushEnabled: false,
      contentNotifications: {
        scheduled: true,
        reminders: true,
        recommendations: true,
        assignments: true
      }
    };

    const updatedPrefs = {
      ...currentPrefs,
      notifications: {
        soundEnabled: soundEnabled !== undefined ? soundEnabled : currentNotifications.soundEnabled,
        proactiveEnabled: proactiveEnabled !== undefined ? proactiveEnabled : currentNotifications.proactiveEnabled,
        emailEnabled: emailEnabled !== undefined ? emailEnabled : currentNotifications.emailEnabled,
        pushEnabled: pushEnabled !== undefined ? pushEnabled : currentNotifications.pushEnabled,
        contentNotifications: contentNotifications !== undefined 
          ? { ...currentNotifications.contentNotifications, ...contentNotifications }
          : currentNotifications.contentNotifications
      }
    };

    await query(
      'UPDATE user_context_memory SET preferences = $1 WHERE user_id = $2',
      [JSON.stringify(updatedPrefs), userId]
    );

    res.json({ 
      message: 'Preferences updated',
      preferences: updatedPrefs.notifications
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// Get content notifications (scheduled items, recommendations, assignments)
router.get('/content', async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, limit = 20 } = req.query;

    let notifications = [];

    // Get scheduled items notifications
    if (!type || type === 'scheduled') {
      const scheduledResult = await query(
        `SELECT si.*, c.title, c.content_type
         FROM scheduled_items si
         LEFT JOIN content c ON si.content_id = c.id
         WHERE si.user_id = $1 
         AND si.status = 'scheduled'
         AND si.scheduled_at > NOW()
         ORDER BY si.scheduled_at ASC
         LIMIT $2`,
        [userId, parseInt(limit)]
      );

      scheduledResult.rows.forEach(item => {
        notifications.push({
          id: `scheduled_${item.id}`,
          type: 'content_scheduled',
          message: `Your ${item.content_type} "${item.title}" is scheduled for ${new Date(item.scheduled_at).toLocaleString()}`,
          data: {
            scheduled_item_id: item.id,
            content_id: item.content_id,
            content_type: item.content_type,
            scheduled_at: item.scheduled_at
          },
          timestamp: item.scheduled_at
        });
      });
    }

    // Get recommendation notifications
    if (!type || type === 'recommendations') {
      const recResult = await query(
        `SELECT cr.*, c.title, c.content_type, c.description
         FROM content_recommendations cr
         JOIN content c ON cr.content_id = c.id
         WHERE cr.user_id = $1
         AND cr.status = 'pending'
         ORDER BY cr.suggested_at DESC
         LIMIT $2`,
        [userId, parseInt(limit)]
      );

      recResult.rows.forEach(rec => {
        notifications.push({
          id: `recommendation_${rec.id}`,
          type: 'content_recommended',
          message: `New ${rec.content_type} recommended: "${rec.title}"`,
          data: {
            recommendation_id: rec.id,
            content_id: rec.content_id,
            content_type: rec.content_type,
            relevance_score: rec.relevance_score
          },
          timestamp: rec.suggested_at
        });
      });
    }

    // Sort by timestamp
    notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      notifications: notifications.slice(0, parseInt(limit)),
      count: notifications.length
    });
  } catch (error) {
    console.error('Get content notifications error:', error);
    res.status(500).json({ error: 'Failed to get content notifications' });
  }
});

module.exports = router;

