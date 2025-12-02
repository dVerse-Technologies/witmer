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
    const { soundEnabled, proactiveEnabled, emailEnabled, pushEnabled } = req.body;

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
      pushEnabled: false
    };

    const updatedPrefs = {
      ...currentPrefs,
      notifications: {
        soundEnabled: soundEnabled !== undefined ? soundEnabled : currentNotifications.soundEnabled,
        proactiveEnabled: proactiveEnabled !== undefined ? proactiveEnabled : currentNotifications.proactiveEnabled,
        emailEnabled: emailEnabled !== undefined ? emailEnabled : currentNotifications.emailEnabled,
        pushEnabled: pushEnabled !== undefined ? pushEnabled : currentNotifications.pushEnabled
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

module.exports = router;

