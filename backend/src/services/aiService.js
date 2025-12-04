const OpenAI = require('openai');
require('dotenv').config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Export openai instance for use in other services
module.exports.openai = openai;

// Optionally load intent service (if intents are available)
let intentService = null;
try {
  intentService = require('./intentService');
  console.log('✅ Intent service loaded successfully');
} catch (error) {
  console.warn('⚠️  Intent service not available. Intent-based responses will be disabled.');
  console.warn('   To enable: Run "node scripts/convertIntentsToScript.js" to generate intent data.');
}

// Load client data service for response packs
let clientDataService = null;
try {
  clientDataService = require('./clientDataService');
  console.log('✅ Client data service loaded successfully');
} catch (error) {
  console.warn('⚠️  Client data service not available. Response packs will be disabled.');
}

/**
 * Generate AI chat response with Cascaded Memory System (inspired by Kindroid)
 */
async function generateChatResponse(userMessage, contextMemory, relevantMemories = null, recentHistory = [], decompositionQuestionContext = null) {
  try {
    // Build system prompt using cascaded memory layers
    // Note: AI backstory is fixed - users cannot modify the mentoring personality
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

    // Enhance with intent detection if available
    if (intentService && process.env.USE_INTENTS !== 'false') {
      // Extract user role from preferences if available
      let userRole = null;
      if (contextMemory.preferences) {
        try {
          const preferences = typeof contextMemory.preferences === 'string'
            ? JSON.parse(contextMemory.preferences)
            : contextMemory.preferences;
          userRole = preferences.professional_role || preferences.role || null;
        } catch (e) {
          // Ignore parsing errors
        }
      }
      // Enhance prompt with intents, role, and conversation history
      systemPrompt = intentService.enhanceSystemPromptWithIntents(systemPrompt, userMessage, userRole, recentHistory);
    }

    // Add response packs from client data if available
    if (clientDataService) {
      // Try to match user message to business insights
      const allResponsePacks = clientDataService.getAllResponsePacks();
      const matchedPacks = [];
      
      // Simple keyword matching (can be enhanced with AI)
      const messageLower = userMessage.toLowerCase();
      Object.entries(allResponsePacks).forEach(([insight, pack]) => {
        const insightWords = insight.toLowerCase().split(' ');
        // Check if any key words from insight appear in user message
        const hasMatch = insightWords.some(word => 
          word.length > 3 && messageLower.includes(word)
        );
        if (hasMatch) {
          matchedPacks.push({ insight, pack });
        }
      });
      
      if (matchedPacks.length > 0) {
        systemPrompt += `\n\n=== CLIENT RESPONSE PACKS ===`;
        matchedPacks.forEach(({ insight, pack }) => {
          systemPrompt += `\n\nBusiness Insight: ${insight}`;
          if (pack.empathy) systemPrompt += `\nEmpathy: ${pack.empathy}`;
          if (pack.micro_action) systemPrompt += `\nMicro-action: ${pack.micro_action}`;
          if (pack.tool) systemPrompt += `\nTool: ${pack.tool}`;
          if (pack.follow_up) systemPrompt += `\nFollow-up: ${pack.follow_up}`;
        });
        systemPrompt += `\n\nUse these response packs when they match the user's business context.`;
      }
    }

    // Add decomposition question context if available
    if (decompositionQuestionContext) {
      if (decompositionQuestionContext.isAnswering) {
        systemPrompt += `\n\n=== DECOMPOSITION CONTEXT ===
The user just answered a decomposition question. Acknowledge their answer naturally and ask the next question: "${decompositionQuestionContext.question}"

CRITICAL: Ask the question naturally in your own words. DO NOT:
- Quote the question exactly as provided
- Add technical labels like "[5 Whys - Question X of Y]"
- Add emoji indicators (💡)
- Use bold formatting (**) around the question
- Mention framework names (5 Whys, SCAMPER)
- Add phrases like "Let's delve deeper" or "Let's continue exploring"

Just ask it naturally as part of the conversation flow.`;
      } else if (decompositionQuestionContext.isFirstQuestion) {
        systemPrompt += `\n\n=== DECOMPOSITION CONTEXT ===
To better understand the user's problem, naturally incorporate this question into your response: "${decompositionQuestionContext.question}"

CRITICAL: Ask the question naturally in your own words. DO NOT:
- Quote the question exactly as provided
- Add technical labels like "[5 Whys - Question X of Y]"
- Add emoji indicators (💡)
- Use bold formatting (**) around the question
- Mention framework names (5 Whys, SCAMPER)
- Add phrases like "Let's delve deeper" or "Let's continue exploring"

Just ask it conversationally as part of your empathetic response.`;
      } else {
        systemPrompt += `\n\n=== DECOMPOSITION CONTEXT ===
Continue exploring the problem by naturally asking: "${decompositionQuestionContext.question}"

CRITICAL: Ask the question naturally in your own words. DO NOT:
- Quote the question exactly as provided
- Add technical labels like "[5 Whys - Question X of Y]"
- Add emoji indicators (💡)
- Use bold formatting (**) around the question
- Mention framework names (5 Whys, SCAMPER)
- Add phrases like "Let's delve deeper" or "Let's continue exploring"

Just ask it naturally as a continuation of the conversation.`;
      }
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
- Use client response packs when they match the user's business context

=== RESPONSE FORMATTING ===
- Format responses with clear paragraph breaks (use \\n\\n between paragraphs)
- Use proper spacing and indentation for readability
- Break long responses into digestible chunks
- Use natural transitions between ideas
- Structure responses with clear sections when discussing multiple points
- Each paragraph should focus on one main idea

=== DECOMPOSITION QUESTIONS ===
- When asking decomposition questions (5 Whys or SCAMPER), ask them naturally in conversation
- NEVER mention framework names (like "5 Whys" or "SCAMPER") to the user
- NEVER show technical progress indicators like "[5 Whys - Question 1 of 5]" or "[Question X of Y]"
- NEVER quote the user's original problem back to them in the question (e.g., don't say "Why is 'I can't fall asleep' happening?" - instead say "Why do you think this is happening?" or "What do you think might be causing this?")
- NEVER use bold formatting (**) around questions
- NEVER add emoji indicators (💡) or guidance hints
- NEVER add phrases like "Let's delve deeper into this together:" or "Let's continue exploring:"
- Ask questions naturally as part of the conversation flow - rephrase them in your own words
- Acknowledge their previous answer naturally before asking the next question
- Make each question feel like a natural continuation of the conversation, not a structured interview
- If you're given a question to ask, rephrase it naturally in your own words rather than quoting it exactly`;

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
      model: 'gpt-3.5-turbo', // Changed to gpt-3.5-turbo for cost savings and better availability
      messages: messages,
      temperature: 0.7,
      max_tokens: 500
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI API error:', error);
    // Return a helpful fallback message instead of throwing
    if (error.message?.includes('API key')) {
      return `I understand you said: "${userMessage}". I'm here to help, but my AI features require an OpenAI API key. Please configure it in the backend .env file.`;
    }
    throw new Error(`Failed to generate AI response: ${error.message}`);
  }
}

/**
 * Analyze sentiment and mood from message
 */
async function analyzeMood(message) {
  try {
    // Check if API key is set
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your-openai-api-key-here') {
      console.warn('OpenAI API key not configured. Using fallback mood analysis.');
      // Return default mood analysis based on keywords
      const lowerMessage = message.toLowerCase();
      const isNegative = /(anxious|stressed|sad|worried|depressed|down|bad|terrible|awful|scared|fear|panic)/i.test(lowerMessage);
      const isPositive = /(happy|good|great|excellent|wonderful|amazing|fantastic|joy|excited)/i.test(lowerMessage);
      const isAnxious = /(anxious|anxiety|worried|nervous|panic|fear)/i.test(lowerMessage);
      const isStressed = /(stressed|stress|overwhelmed|pressure|tension)/i.test(lowerMessage);
      
      const emotions = [];
      if (isAnxious) emotions.push('anxious');
      if (isStressed) emotions.push('stressed');
      if (isNegative && !isAnxious && !isStressed) emotions.push('sad');
      
      return {
        sentiment: isNegative ? 'negative' : isPositive ? 'positive' : 'neutral',
        mood_score: isNegative ? 3 : isPositive ? 8 : 5,
        emotions: emotions,
        needs_help: isNegative && (isAnxious || isStressed)
      };
    }

    const prompt = `Analyze the following message and return a JSON object with:
- sentiment: "positive", "neutral", or "negative"
- mood_score: number between 1-10 (1=very negative, 10=very positive)
- emotions: array of detected emotions (e.g., ["anxious", "stressed", "hopeful"])
- needs_help: boolean indicating if user seems to need immediate support

Message: "${message}"

Return only valid JSON, no additional text.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      response_format: { type: 'json_object' }
    });

    return JSON.parse(completion.choices[0].message.content);
  } catch (error) {
    console.error('Mood analysis error:', error);
    // Fallback to neutral with keyword-based analysis
    const lowerMessage = message.toLowerCase();
    const isNegative = /(anxious|stressed|sad|worried|depressed|down|bad|terrible|awful)/i.test(lowerMessage);
    const isAnxious = /(anxious|anxiety|worried|nervous)/i.test(lowerMessage);
    const isStressed = /(stressed|stress|overwhelmed)/i.test(lowerMessage);
    
    const emotions = [];
    if (isAnxious) emotions.push('anxious');
    if (isStressed) emotions.push('stressed');
    
    return {
      sentiment: isNegative ? 'negative' : 'neutral',
      mood_score: isNegative ? 3 : 5,
      emotions: emotions,
      needs_help: false
    };
  }
}

/**
 * Generate chat summary from recent messages
 */
async function generateChatSummary(recentMessages) {
  try {
    const messagesText = recentMessages
      .map(m => `User: ${m.message}\nMindn: ${m.response}`)
      .join('\n\n');

    const prompt = `Summarize the following conversation in 2-3 sentences, focusing on:
- Key topics discussed
- User's emotional state
- Any concerns or goals mentioned
- Tools or activities suggested

Conversation:
${messagesText}

Summary:`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      max_tokens: 200
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('Summary generation error:', error);
    return 'Recent conversation summary unavailable';
  }
}

module.exports = {
  generateChatResponse,
  analyzeMood,
  generateChatSummary
};

