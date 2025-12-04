const { query } = require('../utils/database');
const aiService = require('./aiService');
const memoryService = require('./memoryService');
const toolService = require('./toolService');

// WebSocket service will be accessed via app.locals in server.js
let wsService = null;

// Function to set wsService (called from server.js)
function setWebSocketService(service) {
  wsService = service;
}

/**
 * Proactive Mode - AI initiates conversations/nudges (inspired by Kindroid)
 * Checks if user needs a nudge based on:
 * - Time since last message
 * - Incomplete tool suggestions
 * - Low engagement patterns
 * - Time-based activity suggestions
 */

/**
 * Check if proactive message should be sent
 */
async function shouldSendProactiveMessage(userId) {
  try {
    // Get user context
    const contextResult = await query(
      'SELECT proactive_enabled, last_proactive_message, timezone, preferred_times FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0 || !contextResult.rows[0].proactive_enabled) {
      return { shouldSend: false, reason: 'Proactive mode disabled' };
    }

    const context = contextResult.rows[0];
    const lastProactive = context.last_proactive_message;
    const now = new Date();

    // Don't send if sent within last 6 hours
    if (lastProactive) {
      const hoursSinceLastProactive = (now - new Date(lastProactive)) / (1000 * 60 * 60);
      if (hoursSinceLastProactive < 6) {
        return { shouldSend: false, reason: 'Too soon since last proactive message' };
      }
    }

    // Check last user message
    const lastMessageResult = await query(
      `SELECT timestamp FROM chat_messages 
       WHERE user_id = $1 
       ORDER BY timestamp DESC 
       LIMIT 1`,
      [userId]
    );

    if (lastMessageResult.rows.length === 0) {
      // New user - send welcome message
      return { shouldSend: true, type: 'welcome' };
    }

    const lastMessageTime = new Date(lastMessageResult.rows[0].timestamp);
    const hoursSinceLastMessage = (now - lastMessageTime) / (1000 * 60 * 60);

    // Check for incomplete tools
    const incompleteToolsResult = await query(
      `SELECT COUNT(*) as count FROM tool_suggestions 
       WHERE user_id = $1 AND status = 'pending' 
       AND suggested_at > NOW() - INTERVAL '48 hours'`,
      [userId]
    );
    const incompleteToolsCount = parseInt(incompleteToolsResult.rows[0].count);

    // Check recent mood
    const recentMoodResult = await query(
      `SELECT AVG(mood_score) as avg_mood FROM chat_messages 
       WHERE user_id = $1 AND timestamp > NOW() - INTERVAL '24 hours'`,
      [userId]
    );
    const recentMood = parseFloat(recentMoodResult.rows[0]?.avg_mood) || 5;

    // Decision logic
    if (incompleteToolsCount > 0 && hoursSinceLastMessage > 12) {
      return { shouldSend: true, type: 'tool_nudge', incompleteToolsCount };
    }

    if (recentMood < 5 && hoursSinceLastMessage > 8) {
      return { shouldSend: true, type: 'check_in', mood: recentMood };
    }

    if (hoursSinceLastMessage > 24) {
      return { shouldSend: true, type: 'reconnect' };
    }

    // Time-based activity suggestion
    const currentHour = now.getHours();
    const preferredTimes = context.preferred_times || {};
    
    // Check if current time matches preferred activity times
    if (preferredTimes[currentHour] && hoursSinceLastMessage > 4) {
      return { shouldSend: true, type: 'time_based_activity', activity: preferredTimes[currentHour] };
    }

    return { shouldSend: false, reason: 'No proactive trigger conditions met' };
  } catch (error) {
    console.error('Proactive check error:', error);
    return { shouldSend: false, reason: 'Error checking proactive conditions' };
  }
}

/**
 * Generate proactive message
 */
async function generateProactiveMessage(userId, type, context = {}) {
  try {
    // Get user context memory
    const contextResult = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return null;
    }

    const userContext = contextResult.rows[0];
    const relevantMemories = await memoryService.getRelevantMemories(userId);

    let prompt = '';

    switch (type) {
      case 'welcome':
        prompt = `Generate a warm, welcoming message for a new user starting their mental health journey with Mindn. 
Keep it brief (2-3 sentences), friendly, and encouraging.`;
        break;

      case 'tool_nudge':
        prompt = `The user has ${context.incompleteToolsCount} incomplete tool suggestions. 
Generate a gentle, supportive nudge to encourage them to try one of the suggested activities. 
Reference their recent conversations if relevant. Keep it brief and non-pushy.`;
        break;

      case 'check_in':
        prompt = `The user's recent mood has been lower than usual (average: ${context.mood}). 
Generate a caring check-in message asking how they're doing and offering support. 
Be empathetic and offer to help.`;
        break;

      case 'reconnect':
        prompt = `The user hasn't been active for a while. Generate a friendly message to reconnect, 
reminding them you're here to help with their mental wellness and productivity. 
Keep it warm and inviting, not guilt-tripping.`;
        break;

      case 'time_based_activity':
        prompt = `Based on the user's preferred activity times, suggest they try: ${context.activity}. 
Generate a brief, encouraging message about this activity.`;
        break;

      default:
        prompt = `Generate a brief, friendly check-in message to engage with the user.`;
    }

    // Add memory context
    if (relevantMemories.keyMemories) {
      prompt += `\n\nKey things to remember about this user: ${relevantMemories.keyMemories}`;
    }

    const completion = await aiService.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are Mindn, a compassionate AI mental health companion. ${userContext.ai_backstory || ''}`
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 200
    });

    const message = completion.choices[0].message.content;

    // Update last proactive message timestamp
    await query(
      'UPDATE user_context_memory SET last_proactive_message = NOW() WHERE user_id = $1',
      [userId]
    );

    // Store proactive message as a chat message (from AI)
    const messageResult = await query(
      `INSERT INTO chat_messages (user_id, message, response, mood_score, sentiment, timestamp)
       VALUES ($1, '[PROACTIVE]', $2, 5, 'neutral', NOW())
       RETURNING id, timestamp`,
      [userId, message]
    );

    const storedMessage = messageResult.rows[0];

    // Send WebSocket notification if available
    try {
      if (wsService) {
        wsService.sendNotification(userId, {
          type: 'new_proactive_message',
          message: message,
          messageId: storedMessage.id,
          timestamp: storedMessage.timestamp
        });
        // Update unread count
        wsService.sendUnreadCount(userId);
      }
    } catch (error) {
      console.error('Error sending WebSocket notification:', error);
      // Don't fail if WebSocket is unavailable
    }

    return message;
  } catch (error) {
    console.error('Generate proactive message error:', error);
    return null;
  }
}

/**
 * Get pending proactive messages for a user
 * This can be called periodically (e.g., via cron job or scheduled task)
 */
async function getPendingProactiveMessages(userIds = null) {
  try {
    let queryText = `
      SELECT DISTINCT u.id as user_id, u.email
      FROM users u
      INNER JOIN user_context_memory ucm ON u.id = ucm.user_id
      WHERE ucm.proactive_enabled = true
    `;

    const params = [];
    if (userIds && userIds.length > 0) {
      queryText += ` AND u.id = ANY($1::int[])`;
      params.push(userIds);
    }

    const result = await query(queryText, params);
    const pendingMessages = [];

    for (const user of result.rows) {
      const checkResult = await shouldSendProactiveMessage(user.user_id);
      if (checkResult.shouldSend) {
        const message = await generateProactiveMessage(
          user.user_id,
          checkResult.type,
          checkResult
        );
        if (message) {
          pendingMessages.push({
            userId: user.user_id,
            email: user.email,
            message,
            type: checkResult.type
          });
        }
      }
    }

    return pendingMessages;
  } catch (error) {
    console.error('Get pending proactive messages error:', error);
    return [];
  }
}

module.exports = {
  shouldSendProactiveMessage,
  generateProactiveMessage,
  getPendingProactiveMessages,
  setWebSocketService
};

