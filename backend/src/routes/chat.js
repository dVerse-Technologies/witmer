const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const aiService = require('../services/aiService');
const memoryService = require('../services/memoryService');
const intentService = require('../services/intentService');
const safetyService = require('../services/safetyService');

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

    // Get user professional role from onboarding_data or preferences
    let userProfessionalRole = null;
    try {
      const userResult = await query('SELECT onboarding_data FROM users WHERE id = $1', [userId]);
      if (userResult.rows.length > 0 && userResult.rows[0].onboarding_data) {
        const onboardingData = typeof userResult.rows[0].onboarding_data === 'string' 
          ? JSON.parse(userResult.rows[0].onboarding_data) 
          : userResult.rows[0].onboarding_data;
        userProfessionalRole = onboardingData.role || onboardingData.professional_role || null;
      }
      
      // Also check preferences
      if (!userProfessionalRole && contextMemory.preferences) {
        const preferences = typeof contextMemory.preferences === 'string'
          ? JSON.parse(contextMemory.preferences)
          : contextMemory.preferences;
        userProfessionalRole = preferences.professional_role || preferences.role || null;
      }
    } catch (error) {
      console.error('Error getting user professional role:', error);
    }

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

    // Detect intents with context and role
    let detectedIntents = [];
    let topIntent = null;
    let intentResponsePack = null;
    
    if (intentService && process.env.USE_INTENTS !== 'false') {
      try {
        const intentMatches = intentService.findMatchingIntentsWithContext(
          message,
          userProfessionalRole,
          recentHistory,
          3
        );
        
        detectedIntents = intentMatches.map(match => ({
          name: match.intent.name,
          confidence: match.confidence,
          score: match.score
        }));
        
        if (intentMatches.length > 0) {
          topIntent = intentMatches[0].intent.name;
          intentResponsePack = intentService.getIntentResponsePack(topIntent);
        }
        
        // Log intent detection for analytics
        try {
          await query(
            `INSERT INTO intent_detection_logs (user_id, message, detected_intents, confidence_scores, user_role, response_generated)
             VALUES ($1, $2, $3, $4, $5, true)`,
            [
              userId,
              message,
              JSON.stringify(detectedIntents.map(i => i.name)),
              JSON.stringify(detectedIntents.reduce((acc, i) => {
                acc[i.name] = i.confidence;
                return acc;
              }, {})),
              userProfessionalRole
            ]
          );
        } catch (error) {
          console.error('Error logging intent detection:', error);
        }
      } catch (error) {
        console.error('Error detecting intents:', error);
      }
    }

    // Check safety triggers
    let safetyInfo = {
      triggers: [],
      riskLevel: 'low',
      resources: null
    };
    
    try {
      const triggers = safetyService.detectSafetyTriggers(message, topIntent);
      const riskLevel = safetyService.assessRiskLevel(triggers);
      const resources = safetyService.getEscalationResources(riskLevel);
      
      safetyInfo = {
        triggers: triggers,
        riskLevel: riskLevel,
        resources: resources
      };
      
      // Log safety event if triggers found
      if (triggers.length > 0) {
        await safetyService.logSafetyEvent(
          userId,
          message,
          topIntent,
          triggers,
          riskLevel,
          resources.action
        );
      }
    } catch (error) {
      console.error('Error checking safety triggers:', error);
    }

    // Get relevant memories using cascaded memory system (Kindroid-inspired)
    const relevantMemories = await memoryService.getRelevantMemories(userId, message);

    // Generate AI response with cascaded memory context, conversation history, and intent context
    // The aiService will automatically enhance the prompt with intents if available
    const aiResponse = await aiService.generateChatResponse(message, contextMemory, relevantMemories, recentHistory);
    
    // Add safety warning to response if high risk
    if (safetyInfo.riskLevel === 'critical' || safetyInfo.riskLevel === 'high') {
      aiResponse = `${safetyInfo.resources.message}\n\n${aiResponse}`;
    }

    // Store chat message
    const messageResult = await query(
      `INSERT INTO chat_messages (user_id, message, response, mood_score, sentiment, interaction_mode, timestamp)
       VALUES ($1, $2, $3, $4, $5, 'text', NOW())
       RETURNING id, message, response, mood_score, sentiment, interaction_mode, timestamp`,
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

    // Build response with intent and safety info
    const responseData = {
      response: aiResponse,
      mood: moodAnalysis,
      message: messageResult.rows[0],
      toolSuggestions: toolSuggestions.length > 0 ? toolSuggestions : undefined
    };
    
    // Add intent information if detected
    if (detectedIntents.length > 0) {
      responseData.intent = {
        name: topIntent,
        confidence: detectedIntents[0].confidence,
        allMatches: detectedIntents,
        responsePack: intentResponsePack ? {
          empathy: intentResponsePack.empathy,
          microAction: intentResponsePack.microAction,
          tool: intentResponsePack.tool,
          format: intentResponsePack.format,
          duration: intentResponsePack.duration,
          followUp: intentResponsePack.followUp,
          safety: intentResponsePack.safety
        } : null
      };
    }
    
    // Add safety information
    if (safetyInfo.triggers.length > 0 || safetyInfo.riskLevel !== 'low') {
      responseData.safety = {
        triggers: safetyInfo.triggers.map(t => ({ category: t.category, severity: t.severity })),
        riskLevel: safetyInfo.riskLevel,
        resources: safetyInfo.resources ? {
          message: safetyInfo.resources.message,
          resources: safetyInfo.resources.resources
        } : null
      };
    }

    res.json(responseData);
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
    const { q, start_date, end_date, sentiment, intent } = req.query;

    let queryText = `
      SELECT id, message, response, mood_score, sentiment, timestamp, interaction_mode
      FROM chat_messages
      WHERE user_id = $1
    `;
    const params = [userId];
    let paramCount = 2;

    // Search query
    if (q) {
      queryText += ` AND (message ILIKE $${paramCount} OR response ILIKE $${paramCount})`;
      params.push(`%${q}%`);
      paramCount++;
    }

    // Date range filter
    if (start_date) {
      queryText += ` AND timestamp >= $${paramCount}`;
      params.push(start_date);
      paramCount++;
    }

    if (end_date) {
      queryText += ` AND timestamp <= $${paramCount}`;
      params.push(end_date);
      paramCount++;
    }

    // Sentiment filter
    if (sentiment) {
      queryText += ` AND sentiment = $${paramCount}`;
      params.push(sentiment);
      paramCount++;
    }

    // Get total count for pagination
    const countQuery = queryText.replace(
      /SELECT[\s\S]*?FROM chat_messages/,
      'SELECT COUNT(*) as total FROM chat_messages'
    ).replace(/ORDER BY[\s\S]*$/, '');

    const countResult = await query(countQuery, params.slice(0, -2)); // Remove limit/offset
    const total = parseInt(countResult.rows[0]?.total || 0);

    // Intent filter (requires join with intent_detection_logs)
    if (intent) {
      queryText = `
        SELECT DISTINCT cm.id, cm.message, cm.response, cm.mood_score, cm.sentiment, cm.timestamp, cm.interaction_mode
        FROM chat_messages cm
        JOIN intent_detection_logs idl ON idl.user_id = cm.user_id 
          AND idl.message = cm.message
        WHERE cm.user_id = $1
          AND idl.detected_intents::text ILIKE $${paramCount}
      `;
      params.push(`%${intent}%`);
      paramCount++;
      
      // Re-apply other filters
      if (q) {
        queryText += ` AND (cm.message ILIKE $${paramCount} OR cm.response ILIKE $${paramCount})`;
        params.push(`%${q}%`);
        paramCount++;
      }
      if (start_date) {
        queryText += ` AND cm.timestamp >= $${paramCount}`;
        params.push(start_date);
        paramCount++;
      }
      if (end_date) {
        queryText += ` AND cm.timestamp <= $${paramCount}`;
        params.push(end_date);
        paramCount++;
      }
      if (sentiment) {
        queryText += ` AND cm.sentiment = $${paramCount}`;
        params.push(sentiment);
        paramCount++;
      }
    }

    queryText += ` ORDER BY timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await query(queryText, params);

    res.json({
      messages: result.rows.reverse(), // Reverse to show oldest first
      total,
      pagination: {
        limit,
        offset,
        has_more: offset + result.rows.length < total
      }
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

// Submit feedback on intent detection
router.post('/intents/feedback', async (req, res) => {
  try {
    const userId = req.user.id;
    const { detection_log_id, intent_correct, response_helpful, feedback_text } = req.body;

    if (!detection_log_id || typeof intent_correct !== 'boolean') {
      return res.status(400).json({ error: 'detection_log_id and intent_correct are required' });
    }

    const result = await query(
      `INSERT INTO intent_feedback (user_id, detection_log_id, intent_correct, response_helpful, feedback_text, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, intent_correct, response_helpful, feedback_text, created_at`,
      [userId, detection_log_id, intent_correct, response_helpful || null, feedback_text || null]
    );

    res.json({
      success: true,
      feedback: result.rows[0]
    });
  } catch (error) {
    console.error('Intent feedback error:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

module.exports = router;

