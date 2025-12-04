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

    // Check if this is a button action message (format: [ACTION:action_type:optional_data])
    const actionMatch = message.match(/^\[ACTION:(.+?)(?::(.+))?\]$/);
    let actionType = null;
    let actionData = null;
    
    if (actionMatch) {
      actionType = actionMatch[1];
      actionData = actionMatch[2] || null;
      // For action messages, we'll handle them specially below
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

    // Check if user has an active decomposition session first
    // If so, treat this message as an answer to the current question
    let decompositionSession = null;
    let decompositionQuestion = null;
    let isAnsweringDecomposition = false;
    
    try {
      const problemDecompositionService = require('../services/problemDecompositionService');
      
      // Check if user has an active decomposition session
      const activeSessionResult = await query(
        `SELECT * FROM problem_decomposition_sessions 
         WHERE user_id = $1 AND status = 'in_progress'
         ORDER BY created_at DESC LIMIT 1`,
        [userId]
      );

      if (activeSessionResult.rows.length > 0) {
        // User has an active session - check if this message is answering the current question
        decompositionSession = activeSessionResult.rows[0];
        const currentQuestionResult = await problemDecompositionService.getNextQuestion(decompositionSession.id);
        
        if (currentQuestionResult) {
          // There's a pending question - treat this message as an answer
          isAnsweringDecomposition = true;
          
          // Submit the answer
          const answerResult = await problemDecompositionService.submitAnswer(
            decompositionSession.id,
            message
          );
          
          // Get the next question (or null if complete)
          decompositionQuestion = await problemDecompositionService.getNextQuestion(decompositionSession.id);
          
          // Refresh session data
          const sessionResult = await query(
            'SELECT * FROM problem_decomposition_sessions WHERE id = $1',
            [decompositionSession.id]
          );
          if (sessionResult.rows.length > 0) {
            decompositionSession = sessionResult.rows[0];
          }
        }
      } else {
        // No active session - DO NOT automatically start decomposition
        // Instead, we'll show buttons first and let the user choose
        // Decomposition will only start when user clicks "start_probing" button
      }
    } catch (error) {
      console.error('Error handling decomposition:', error);
      // Don't fail the chat if decomposition fails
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

    // Handle button actions FIRST, before generating normal AI response
    // This ensures button actions get clean, focused responses without tool suggestions
    let aiResponse = '';
    let toolSuggestions = [];
    let buttons = [];
    let skipNormalAIResponse = false;
    
    if (actionType === 'start_probing') {
      // User chose to start probing - start decomposition session
      try {
        const problemDecompositionService = require('../services/problemDecompositionService');
        // Get the original problem from recent messages or use current message
        const originalProblem = recentHistory.length > 0 ? recentHistory[0].message : message;
        decompositionSession = await problemDecompositionService.startDecomposition(
          userId,
          originalProblem,
          '5_WHYS'
        );
        decompositionQuestion = await problemDecompositionService.getNextQuestion(decompositionSession.id);
        
        // Get the first question text
        const questionObj = decompositionQuestion.question;
        const questionText = questionObj.question || questionObj;
        
        // Clean up question text - remove quoted problems
        const cleanQuestion = questionText.replace(/"[^"]*"/g, 'this').trim();
        
        // Generate a simple, natural response that ONLY asks the first question
        aiResponse = `I'd like to understand this better. ${cleanQuestion}`;
        
        // Mark that we're in decomposition mode - don't suggest tools
        toolSuggestions = []; // Clear tool suggestions
        buttons = []; // Clear buttons since we're now in probing mode
        skipNormalAIResponse = true; // Skip normal AI generation
      } catch (error) {
        console.error('Error starting decomposition:', error);
        aiResponse = "I'd like to understand this better. Can you tell me more about what's happening?";
        skipNormalAIResponse = true;
      }
    } else if (actionType === 'show_activities') {
      // User chose to see quick activities - generate 2 activity buttons
      try {
        const toolService = require('../services/toolService');
        const quickActivities = await toolService.getQuickActivities(userId, message, contextMemory, moodAnalysis);
        
        buttons = quickActivities.slice(0, 2).map(tool => ({
          label: tool.name,
          action: `start_activity:${tool.id}`,
          type: 'activity',
          tool: tool
        }));
        
        // Update AI response to mention activities
        aiResponse = `Here are some quick activities that might help:\n\n${quickActivities.slice(0, 2).map(t => `• ${t.name} (${t.estimated_time} min)`).join('\n')}\n\nClick on one to get started!`;
        skipNormalAIResponse = true;
      } catch (error) {
        console.error('Error getting quick activities:', error);
      }
    } else if (actionType === 'start_activity' && actionData) {
      // User selected an activity - return full instructions
      try {
        const toolService = require('../services/toolService');
        const allTools = toolService.getAllMockTools();
        const selectedTool = allTools.find(t => t.id === actionData);
        
        if (selectedTool) {
          // Generate detailed activity instructions
          const instructions = selectedTool.description || 'Follow the activity as described.';
          const timeInfo = selectedTool.estimated_time ? `\n\n⏱ Estimated time: ${selectedTool.estimated_time}` : '';
          aiResponse = `Let's do the **${selectedTool.name}** activity:\n\n${instructions}${timeInfo}\n\nTake your time with this. I'll check in with you in a moment to see how you're feeling.`;
          skipNormalAIResponse = true;
        }
      } catch (error) {
        console.error('Error getting activity:', error);
      }
    }

    // Determine if we should show initial choice buttons BEFORE generating AI response
    // Show buttons when: problem detected, no active decomposition, and not an action message
    const shouldShowInitialButtons = !actionType && 
                                    !decompositionSession && 
                                    !skipNormalAIResponse &&
                                    ((topIntent && [
                                      'sleep_initiation', 'sleep_maintenance', 'sleep_quality_reboot',
                                      'stress_decompress', 'stress_anticipatory',
                                      'anxiety_intense_emotion', 'anxiety_situational',
                                      'energy_midday_crash', 'energy_start_day',
                                      'attention_boost_now', 'attention_sustained_focus',
                                      'deadline_stress', 'overwhelm_multitasking'
                                    ].includes(topIntent)) ||
                                    (message.toLowerCase().match(/(can't|cannot|unable|struggling|difficulty|problem|issue|challenge|trouble)/i) && message.length > 10));

    if (shouldShowInitialButtons) {
      // Show initial choice buttons - override AI response to be empathetic without decomposition questions
      aiResponse = `I understand how ${message.toLowerCase().includes('can\'t') || message.toLowerCase().includes('cannot') ? 'frustrating' : 'challenging'} this can be. Let's work together to address this.`;
      
      buttons = [
        {
          label: "Why do you think this is happening?",
          action: 'start_probing',
          type: 'probing'
        },
        {
          label: "Let's try a quick activity",
          action: 'show_activities',
          type: 'activity_choice'
        }
      ];
      
      // Clear tool suggestions when showing buttons - don't show both
      toolSuggestions = [];
      skipNormalAIResponse = true; // Skip normal AI generation since we've set the response
    }

    // Prepare decomposition question context for AI if available (only if not handling button action)
    let decompositionQuestionContext = null;
    if (!skipNormalAIResponse && decompositionSession && decompositionQuestion) {
      const questionObj = decompositionQuestion.question;
      let questionText = questionObj.question || questionObj;
      
      // Clean up question text - remove quoted problems and technical labels
      if (questionText.includes('"')) {
        questionText = questionText.replace(/"[^"]*"/g, 'this');
      }
      questionText = questionText
        .replace(/\[.*?\]/g, '')
        .replace(/5 Whys|SCAMPER|Question \d+ of \d+/gi, '')
        .trim();
      
      decompositionQuestionContext = {
        question: questionText,
        isFirstQuestion: decompositionSession.current_step === 1 && !isAnsweringDecomposition,
        isAnswering: isAnsweringDecomposition
      };
    }

    // Generate AI response ONLY if we haven't already generated one from button actions
    if (!skipNormalAIResponse) {
      aiResponse = await aiService.generateChatResponse(
        message, 
        contextMemory, 
        relevantMemories, 
        recentHistory,
        decompositionQuestionContext
      );
    }
    
    // Clean up response: Remove ALL technical labels and framework references
    // Strip out any decomposition-related technical artifacts
    aiResponse = aiResponse
      // Remove technical progress indicators in brackets
      .replace(/\[.*?5 Whys.*?\]/gi, '')
      .replace(/\[.*?SCAMPER.*?\]/gi, '')
      .replace(/\[.*?Question \d+ of \d+.*?\]/gi, '')
      .replace(/\[.*?Question.*?\]/gi, '')
      // Remove emoji indicators with guidance text
      .replace(/💡\s*[^\n]*/g, '')
      // Remove framework names
      .replace(/5 Whys|SCAMPER/gi, '')
      // Remove "Let's delve deeper" type phrases that introduce technical questions
      .replace(/Let's delve deeper into this together:\s*/gi, '')
      .replace(/Let's keep exploring:\s*/gi, '')
      .replace(/Let's continue exploring:\s*/gi, '')
      .replace(/Thank you for sharing your thoughts\.\s*/gi, '')
      .replace(/Thank you for sharing that\.\s*/gi, '')
      // Remove bold formatting from questions
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      // Clean up multiple spaces and newlines
      .replace(/\s{3,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    // Format response with proper paragraph breaks and readability
    // Ensure double line breaks between paragraphs for better readability
    aiResponse = aiResponse
      .replace(/\n{3,}/g, '\n\n') // Replace 3+ newlines with 2
      .trim();
    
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

    // Tool suggestions logic (only if not already set by button actions):
    // 1. If decomposition is active (in progress), DO NOT suggest tools yet - wait for root cause
    // 2. If decomposition just completed, generate tools based on ROOT CAUSE from decomposition
    // 3. If no decomposition session, use mood-based suggestions (fallback)
    // Note: toolSuggestions may already be set to [] by button action handlers above
    if (toolSuggestions.length === 0 && !skipNormalAIResponse) {
      // Check if decomposition just completed
    const decompositionJustCompleted = decompositionSession && 
                                       decompositionSession.status === 'completed' &&
                                       isAnsweringDecomposition;
    
    // Check if decomposition is in progress (don't suggest tools yet)
    const decompositionInProgress = decompositionSession && 
                                    decompositionSession.status === 'in_progress';
    
    if (decompositionJustCompleted) {
      // Decomposition just completed - generate tools based on ROOT CAUSE
      try {
        const problemDecompositionService = require('../services/problemDecompositionService');
        const decompositionResult = await problemDecompositionService.getDecompositionResult(decompositionSession.id);
        
        if (decompositionResult && decompositionResult.sub_parts) {
          // Use AI/LLM to generate tool suggestions based on root cause
          const toolService = require('../services/toolService');
          
          // Extract root cause insights from decomposition
          const rootCauseInsights = decompositionResult.sub_parts
            .map(sp => `${sp.name}: ${sp.insights || sp.objective}`)
            .join('\n');
          
          // Generate tool suggestions based on root cause, not just mood
          toolSuggestions = await toolService.getToolSuggestionsFromRootCause(
            decompositionResult,
            rootCauseInsights,
            contextMemory,
            userProfessionalRole
          );
          
          // Store suggestions in database
          for (const tool of toolSuggestions) {
            await query(
              `INSERT INTO tool_suggestions (user_id, tool_id, suggested_at, status, relevance_score)
               VALUES ($1, $2, NOW(), 'pending', $3)
               ON CONFLICT DO NOTHING`,
              [userId, tool.id, tool.priority === 'high' ? 0.9 : 0.7]
            );
          }
        }
      } catch (error) {
        console.error('Error getting tool suggestions from root cause:', error);
        // Fallback to mood-based if root cause analysis fails
        if (moodAnalysis.mood_score < 6 || (moodAnalysis.emotions && moodAnalysis.emotions.length > 0)) {
          const toolService = require('../services/toolService');
          toolSuggestions = await toolService.getToolSuggestions(moodAnalysis, contextMemory);
        }
      }
    } else if (!decompositionInProgress) {
      // No active decomposition - use mood-based suggestions (only if mood is low)
      // This is a fallback for cases where decomposition wasn't triggered
      if (moodAnalysis.mood_score < 4 || (moodAnalysis.emotions && moodAnalysis.emotions.length > 0 && moodAnalysis.mood_score < 5)) {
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
    }
    } // End of toolSuggestions.length === 0 check
    // If decomposition is in progress, do NOT suggest tools yet - wait for completion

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
      toolSuggestions: toolSuggestions.length > 0 ? toolSuggestions : undefined,
      buttons: buttons.length > 0 ? buttons : undefined
    };
    
    // Add follow-up flag if activity was started
    if (actionType === 'start_activity' && actionData) {
      responseData.isFollowUp = true;
      responseData.followupDelay = 20000; // 20 seconds
      responseData.activity_tool_id = actionData;
    }
    
    // Add buttonsDisabled flag
    responseData.buttonsDisabled = false;
    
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

    // Add decomposition session information if active
    if (decompositionSession && decompositionQuestion) {
      const questionObj = decompositionQuestion.question;
      const questionText = questionObj.question || questionObj;
      const currentStep = decompositionSession.current_step || decompositionQuestion.step || 1;
      
      responseData.decomposition = {
        session_id: decompositionSession.id,
        framework: decompositionSession.framework_type,
        current_question: {
          step: currentStep,
          question: questionText,
          guidance: questionObj.guidance || null,
          category: questionObj.category || null,
          letter: questionObj.letter || null
        },
        progress: {
          current: currentStep,
          total: decompositionSession.total_steps,
          percentage: Math.round((currentStep / decompositionSession.total_steps) * 100)
        },
        is_complete: decompositionSession.status === 'completed'
      };
      
      // After 3-4 probing questions, offer calming music or fun activity buttons
      // Show buttons at step 3 or 4 (after 2-3 questions answered)
      if (currentStep >= 3 && currentStep <= 4 && !skipNormalAIResponse) {
        try {
          const toolService = require('../services/toolService');
          const allTools = toolService.getAllMockTools();
          
          // Find calming music and a fun activity
          const calmingMusic = allTools.find(t => 
            (t.name && (t.name.toLowerCase().includes('music') || t.name.toLowerCase().includes('calming'))) ||
            t.category === 'relaxation' ||
            t.category === 'sleep'
          );
          
          const funActivity = allTools.find(t => 
            (t.name && t.name.toLowerCase().includes('fun')) ||
            (t.difficulty === 'beginner' && t.category === 'mood') ||
            (t.category === 'mood' && t.priority === 'high')
          ) || allTools.find(t => t.difficulty === 'beginner' && t.estimated_time && parseInt(t.estimated_time.toString().match(/\d+/)?.[0] || '30') <= 15);
          
          if (calmingMusic || funActivity) {
            const activityButtons = [];
            if (calmingMusic) {
              activityButtons.push({
                label: calmingMusic.name || "Calming Music",
                action: `start_activity:${calmingMusic.id}`,
                type: 'activity'
              });
            }
            if (funActivity) {
              activityButtons.push({
                label: funActivity.name || "Fun Activity",
                action: `start_activity:${funActivity.id}`,
                type: 'activity'
              });
            }
            
            // Update response to mention the options naturally
            if (aiResponse && !aiResponse.includes('Would you like to try')) {
              aiResponse += '\n\nWould you like to try a calming activity or continue exploring?';
            }
            
            // Update responseData with buttons and response
            responseData.buttons = activityButtons;
            responseData.response = aiResponse;
          }
        } catch (error) {
          console.error('Error getting activity buttons during decomposition:', error);
        }
      }
    } else if (decompositionSession && decompositionSession.status === 'completed') {
      // Include completion info even if no next question
      responseData.decomposition = {
        session_id: decompositionSession.id,
        framework: decompositionSession.framework_type,
        progress: {
          current: decompositionSession.total_steps,
          total: decompositionSession.total_steps,
          percentage: 100
        },
        is_complete: true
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

