const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const aiService = require('../services/aiService');
const memoryService = require('../services/memoryService');

const router = express.Router();

// All chat routes require authentication
router.use(authenticateToken);

// Send a chat message
router.post('/message', async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user.id;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Get user context memory
    const contextResult = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    const contextMemory = contextResult.rows[0];

    // Analyze mood from message
    const moodAnalysis = await aiService.analyzeMood(message);
    // Add message text to moodAnalysis for better tool matching
    moodAnalysis.messageText = message;

    // Get recent conversation history for context (last 5 messages)
    const recentHistoryResult = await query(
      `SELECT message, response FROM chat_messages 
       WHERE user_id = $1 
       ORDER BY timestamp DESC 
       LIMIT 5`,
      [userId]
    );
    const recentHistory = recentHistoryResult.rows.reverse();

    // Get relevant memories using cascaded memory system (Kindroid-inspired)
    const relevantMemories = await memoryService.getRelevantMemories(userId, message);

    // Generate AI response with cascaded memory context and conversation history
    const aiResponse = await aiService.generateChatResponse(message, contextMemory, relevantMemories, recentHistory);

    // Store chat message
    const messageResult = await query(
      `INSERT INTO chat_messages (user_id, message, response, mood_score, sentiment, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, message, response, mood_score, sentiment, timestamp`,
      [userId, message, aiResponse, moodAnalysis.mood_score, moodAnalysis.sentiment]
    );

    // Automatically get tool suggestions if mood is low or emotions detected
    let toolSuggestions = [];
    if (moodAnalysis.mood_score < 6 || (moodAnalysis.emotions && moodAnalysis.emotions.length > 0)) {
      try {
        const toolService = require('../services/toolService');
        toolSuggestions = await toolService.getToolSuggestions(moodAnalysis, contextMemory);
        
        // Store suggestions in database
        for (const tool of toolSuggestions) {
          await query(
            `INSERT INTO tool_suggestions (user_id, tool_id, suggested_at, status, relevance_score)
             VALUES ($1, $2, NOW(), 'pending', $3)
             ON CONFLICT DO NOTHING`,
            [userId, tool.id, tool.priority === 'high' ? 0.9 : 0.7]
          );
        }
      } catch (error) {
        console.error('Error getting tool suggestions:', error);
        // Don't fail the request if tool suggestions fail
      }
    }

    // Update chat summary every 10 messages
    const messageCountResult = await query(
      'SELECT COUNT(*) as count FROM chat_messages WHERE user_id = $1',
      [userId]
    );
    const messageCount = parseInt(messageCountResult.rows[0].count);

    if (messageCount % 10 === 0) {
      // Get last 20 messages for summary
      const recentMessagesResult = await query(
        `SELECT message, response FROM chat_messages 
         WHERE user_id = $1 
         ORDER BY timestamp DESC 
         LIMIT 20`,
        [userId]
      );

      const recentMessages = recentMessagesResult.rows.reverse();
      const newSummary = await aiService.generateChatSummary(recentMessages);

      await query(
        'UPDATE user_context_memory SET chat_summary = $1 WHERE user_id = $2',
        [newSummary, userId]
      );

      // Generate AI memory from conversation (Kindroid-inspired feature)
      try {
        await memoryService.generateAIMemory(userId, recentMessages);
      } catch (error) {
        console.error('Failed to generate AI memory:', error);
        // Don't fail the request if memory generation fails
      }
    }

    res.json({
      response: aiResponse,
      mood: moodAnalysis,
      message: messageResult.rows[0],
      toolSuggestions: toolSuggestions.length > 0 ? toolSuggestions : undefined
    });
  } catch (error) {
    console.error('Chat error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: error.message || 'Failed to process chat message',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get chat history
router.get('/history', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const result = await query(
      `SELECT id, message, response, mood_score, sentiment, timestamp
       FROM chat_messages
       WHERE user_id = $1
       ORDER BY timestamp DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({
      messages: result.rows.reverse(), // Reverse to show oldest first
      total: result.rows.length
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to get chat history' });
  }
});

// Get chat summary
router.get('/summary', async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(
      'SELECT chat_summary FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    res.json({
      summary: result.rows[0].chat_summary
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get chat summary' });
  }
});

module.exports = router;

