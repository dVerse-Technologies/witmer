const intentsData = require('../data/intentsAndResponses');
const { openai } = require('./aiService');

/**
 * Intent Service
 * Handles intent recognition and response generation based on psychologist-defined intents
 */

/**
 * Score intent match based on message, intent, role, and conversation history
 */
function scoreIntentMatch(userMessage, intent, userRole = null, conversationHistory = []) {
  const messageLower = userMessage.toLowerCase();
  let score = 0;
  
  // Check if any example queries match
  if (intent.examples && intent.examples.length > 0) {
    intent.examples.forEach(example => {
      const exampleLower = example.toLowerCase();
      // Exact phrase match
      if (messageLower.includes(exampleLower) || exampleLower.includes(messageLower)) {
        score += 10;
      }
      // Word overlap
      const messageWords = messageLower.split(/\s+/);
      const exampleWords = exampleLower.split(/\s+/);
      const commonWords = messageWords.filter(word => 
        exampleWords.includes(word) && word.length > 3
      );
      score += commonWords.length * 2;
    });
  }

  // Role-based matching - boost score if user role matches intent roles
  if (userRole && intent.roles && intent.roles.length > 0) {
    const roleUpper = userRole.toUpperCase();
    if (intent.roles.includes(roleUpper)) {
      score += 5; // Boost for role match
    }
    // Also check if role is mentioned in message
    if (messageLower.includes(userRole.toLowerCase())) {
      score += 3;
    }
  }

  // Context-aware: check conversation history for related topics
  if (conversationHistory && conversationHistory.length > 0) {
    const historyText = conversationHistory
      .map(msg => (msg.message || '') + ' ' + (msg.response || ''))
      .join(' ')
      .toLowerCase();
    
    // If intent keywords appear in history, boost score
    if (intent.examples && intent.examples.length > 0) {
      intent.examples.forEach(example => {
        const exampleWords = example.toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const foundInHistory = exampleWords.some(word => historyText.includes(word));
        if (foundInHistory) {
          score += 2;
        }
      });
    }
  }

  return score;
}

/**
 * Find matching intents for a user message
 * Uses keyword matching and semantic similarity
 */
function findMatchingIntents(userMessage, limit = 3) {
  const messageLower = userMessage.toLowerCase();
  const matches = [];

  intentsData.intents.forEach(intent => {
    const score = scoreIntentMatch(userMessage, intent);
    
    if (score > 0) {
      matches.push({
        intent: intent,
        score: score,
        name: intent.name
      });
    }
  });

  // Sort by score and return top matches
  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(m => m.intent);
}

/**
 * Find matching intents with context (role and conversation history)
 * Returns intents with confidence scores
 */
function findMatchingIntentsWithContext(userMessage, userRole = null, conversationHistory = [], limit = 3) {
  const matches = [];

  intentsData.intents.forEach(intent => {
    const score = scoreIntentMatch(userMessage, intent, userRole, conversationHistory);
    
    if (score > 0) {
      // Normalize score to 0-1 range (rough estimate)
      const maxPossibleScore = 50; // Approximate max score
      const confidence = Math.min(score / maxPossibleScore, 1);
      
      matches.push({
        intent: intent,
        score: score,
        confidence: confidence,
        name: intent.name
      });
    }
  });

  // Sort by score and return top matches with scores
  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Get response pack for a specific intent
 * Returns structured response pack with all components
 */
function getIntentResponsePack(intentName) {
  if (!intentName) return null;
  
  const intentLower = intentName.toLowerCase();
  
  // Check intentResponseMap first (new structured format)
  if (intentsData.intentResponseMap && intentsData.intentResponseMap[intentLower]) {
    return intentsData.intentResponseMap[intentLower];
  }
  
  // Fallback: try to find by matching intent name patterns
  if (intentsData.intentResponseMap) {
    const matchingKey = Object.keys(intentsData.intentResponseMap).find(key => 
      key.includes(intentLower) || intentLower.includes(key)
    );
    if (matchingKey) {
      return intentsData.intentResponseMap[matchingKey];
    }
  }
  
  return null;
}

/**
 * Get response components for a given intent
 * Returns relevant response building blocks
 */
function getResponseComponents(intentName, limit = 5) {
  const components = [];
  
  // Try to get structured response pack first
  const responsePack = getIntentResponsePack(intentName);
  if (responsePack) {
    const structuredComponents = [];
    if (responsePack.empathy) structuredComponents.push(`Empathy: ${responsePack.empathy}`);
    if (responsePack.microAction) structuredComponents.push(`Micro-action: ${responsePack.microAction}`);
    if (responsePack.tool) structuredComponents.push(`Tool: ${responsePack.tool}`);
    if (responsePack.format) structuredComponents.push(`Format: ${responsePack.format}`);
    if (responsePack.duration) structuredComponents.push(`Duration: ${responsePack.duration}`);
    if (responsePack.followUp) structuredComponents.push(`Follow-up: ${responsePack.followUp}`);
    if (responsePack.safety) structuredComponents.push(`Safety: ${responsePack.safety}`);
    return structuredComponents.slice(0, limit);
  }
  
  // Fallback to legacy format
  if (intentsData.responsePacks && intentsData.responsePacks.RESPONSES) {
    const allComponents = intentsData.responsePacks.RESPONSES;
    return allComponents.slice(0, limit).map(c => c.component);
  }

  return components;
}

/**
 * Get response components for a specific intent (structured format)
 * Returns structured components object
 */
function getResponseComponentsForIntent(intentName) {
  const responsePack = getIntentResponsePack(intentName);
  if (responsePack) {
    return {
      empathy: responsePack.empathy || '',
      microAction: responsePack.microAction || '',
      tool: responsePack.tool || '',
      format: responsePack.format || '',
      duration: responsePack.duration || '',
      followUp: responsePack.followUp || '',
      safety: responsePack.safety || '',
      link: responsePack.link || ''
    };
  }
  return null;
}

/**
 * Enhance system prompt with intent context
 * Adds intent-based guidelines to the AI system prompt
 */
function enhanceSystemPromptWithIntents(basePrompt, userMessage, userRole = null, conversationHistory = []) {
  const matchingIntentsWithScores = findMatchingIntentsWithContext(userMessage, userRole, conversationHistory, 3);
  
  if (matchingIntentsWithScores.length === 0) {
    return basePrompt;
  }

  let intentGuidance = '\n\n=== DETECTED USER INTENT ===\n';
  intentGuidance += 'Based on the user\'s message, they may be expressing one of these intents:\n\n';

  matchingIntentsWithScores.forEach((match, idx) => {
    const intent = match.intent;
    intentGuidance += `${idx + 1}. Intent: ${intent.name} (Confidence: ${(match.confidence * 100).toFixed(0)}%)\n`;
    
    if (intent.examples && intent.examples.length > 0) {
      intentGuidance += `   Similar user queries: "${intent.examples[0]}"\n`;
    }
    if (intent.roles && intent.roles.length > 0) {
      intentGuidance += `   Relevant roles: ${intent.roles.join(', ')}\n`;
    }
    
    // Add response pack components for the top intent
    if (idx === 0) {
      const responsePack = getIntentResponsePack(intent.name);
      if (responsePack) {
        intentGuidance += `\n   Response Components:\n`;
        if (responsePack.empathy) intentGuidance += `   - Empathy: ${responsePack.empathy}\n`;
        if (responsePack.microAction) intentGuidance += `   - Micro-action: ${responsePack.microAction}\n`;
        if (responsePack.tool) intentGuidance += `   - Tool: ${responsePack.tool}\n`;
        if (responsePack.format) intentGuidance += `   - Format: ${responsePack.format}\n`;
        if (responsePack.duration) intentGuidance += `   - Duration: ${responsePack.duration}\n`;
        if (responsePack.followUp) intentGuidance += `   - Follow-up: ${responsePack.followUp}\n`;
        if (responsePack.safety) intentGuidance += `   - Safety: ${responsePack.safety}\n`;
      }
    }
  });

  intentGuidance += '\nUse these intents to better understand the user\'s needs and respond appropriately.\n';
  intentGuidance += 'Adapt your response based on the detected intent while maintaining empathy and personalization.\n';
  intentGuidance += 'Use the response components as building blocks, but adapt them naturally to the user\'s specific situation.\n';

  return basePrompt + intentGuidance;
}

/**
 * Generate intent-aware response using OpenAI
 * This can be used as an alternative to the standard generateChatResponse
 * when you want to leverage the intent system more directly
 */
async function generateIntentAwareResponse(userMessage, contextMemory, relevantMemories = null, recentHistory = []) {
  try {
    // Find matching intents
    const matchingIntents = findMatchingIntents(userMessage, 3);
    
    // Build enhanced system prompt
    let systemPrompt = `=== CASCADED MEMORY SYSTEM ===

Layer 1 - Your Fixed Mentor Role (Core Identity - Cannot be changed by users):
${contextMemory.ai_backstory || 'You are Mindn, a professional AI mental health and productivity mentor.'}

Layer 2 - Key Memories (Always Remember):
${contextMemory.key_memories || 'No key memories stored yet.'}

Layer 3 - User Preferences:
${JSON.stringify(contextMemory.preferences || {})}

Layer 4 - Recent Conversation Summary:
${contextMemory.chat_summary || 'No previous conversations'}`;

    // Add relevant memories if provided
    if (relevantMemories) {
      if (relevantMemories.journalEntries && relevantMemories.journalEntries.length > 0) {
        systemPrompt += `\n\nLayer 5 - Relevant Journal Entries:\n`;
        relevantMemories.journalEntries.forEach(entry => {
          systemPrompt += `- ${entry.title}: ${entry.content}\n`;
        });
      }

      if (relevantMemories.aiMemories && relevantMemories.aiMemories.length > 0) {
        systemPrompt += `\n\nLayer 6 - Relevant AI-Generated Memories:\n`;
        relevantMemories.aiMemories.forEach(memory => {
          systemPrompt += `- ${memory}\n`;
        });
      }
    }

    // Add intent guidance
    if (matchingIntents.length > 0) {
      systemPrompt += `\n\n=== DETECTED USER INTENT ===\n`;
      systemPrompt += `The user's message matches these intents:\n`;
      matchingIntents.forEach((intent, idx) => {
        systemPrompt += `\n${idx + 1}. Intent: ${intent.name}\n`;
        if (intent.examples && intent.examples.length > 0) {
          systemPrompt += `   Example user queries: ${intent.examples.slice(0, 3).map(e => `"${e}"`).join(', ')}\n`;
        }
        if (intent.roles && intent.roles.length > 0) {
          systemPrompt += `   Relevant roles: ${intent.roles.join(', ')}\n`;
        }
      });
      systemPrompt += `\nUse these intents to understand the user's needs and craft an appropriate response.\n`;
    }

    // Add response components if available
    const responseComponents = getResponseComponents(matchingIntents[0]?.name || '', 5);
    if (responseComponents.length > 0) {
      systemPrompt += `\n\n=== AVAILABLE RESPONSE COMPONENTS ===\n`;
      systemPrompt += `You can use these response components as building blocks:\n`;
      responseComponents.forEach((comp, idx) => {
        systemPrompt += `${idx + 1}. ${comp}\n`;
      });
      systemPrompt += `\nUse these components naturally in your response, adapting them to the user's specific situation.\n`;
    }

    systemPrompt += `\n\n=== GUIDELINES ===
- Be empathetic, supportive, and non-judgmental
- Reference relevant memories naturally in conversation
- Use the user's context to personalize responses
- Suggest mental health tools when appropriate
- Maintain a warm, professional tone
- Focus on actionable advice
- Remember important details from key memories and journal entries
- Continue the conversation naturally - remember what was discussed previously
- Use the detected intents to better understand and address the user's needs`;

    // Build messages array with conversation history
    const messages = [
      { role: 'system', content: systemPrompt }
    ];

    // Add recent conversation history for context
    if (recentHistory && recentHistory.length > 0) {
      recentHistory.forEach(msg => {
        if (msg.message && msg.message !== '[PROACTIVE]') {
          messages.push({ role: 'user', content: msg.message });
        }
        if (msg.response) {
          messages.push({ role: 'assistant', content: msg.response });
        }
      });
    }

    // Add current user message
    messages.push({ role: 'user', content: userMessage });

    // Check if API key is set
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your-openai-api-key-here') {
      console.warn('OpenAI API key not configured. Using fallback response.');
      return `I understand you said: "${userMessage}". I'm here to help you with your mental health and productivity goals. However, my AI features are currently unavailable. Please configure your OpenAI API key in the backend .env file to enable full functionality.`;
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: messages,
      temperature: 0.7,
      max_tokens: 500
    });

    return {
      response: completion.choices[0].message.content,
      detectedIntents: matchingIntents.map(i => i.name)
    };
  } catch (error) {
    console.error('Intent-aware response generation error:', error);
    throw new Error(`Failed to generate intent-aware response: ${error.message}`);
  }
}

/**
 * Get all available intents (for admin/debugging purposes)
 */
function getAllIntents() {
  return intentsData.intents;
}

/**
 * Get all response components (for admin/debugging purposes)
 */
function getAllResponseComponents() {
  return intentsData.responsePacks || {};
}

module.exports = {
  findMatchingIntents,
  findMatchingIntentsWithContext,
  getResponseComponents,
  getIntentResponsePack,
  getResponseComponentsForIntent,
  scoreIntentMatch,
  enhanceSystemPromptWithIntents,
  generateIntentAwareResponse,
  getAllIntents,
  getAllResponseComponents
};

