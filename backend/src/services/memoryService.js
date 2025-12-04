const { query } = require('../utils/database');
const aiService = require('./aiService');

/**
 * Cascaded Memory System inspired by Kindroid
 * Layers: Backstory -> Key Memories -> Journal Entries -> AI-Generated Memories -> Chat Summary
 */

/**
 * Get all relevant memories for a conversation context
 * Implements selective recall based on conversation keywords
 */
async function getRelevantMemories(userId, conversationContext = '') {
  try {
    // Extract keywords from conversation context
    const keywords = extractKeywords(conversationContext);

    // Layer 1: Get backstory (always included)
    const contextResult = await query(
      'SELECT ai_backstory, key_memories FROM user_context_memory WHERE user_id = $1',
      [userId]
    );
    const backstory = contextResult.rows[0]?.ai_backstory || '';
    const keyMemories = contextResult.rows[0]?.key_memories || '';

    // Layer 2: Get relevant journal entries (keyword-triggered)
    let journalMemories = [];
    if (keywords.length > 0) {
      const journalResult = await query(
        `SELECT title, content, category 
         FROM journal_entries 
         WHERE user_id = $1 
         AND keywords && $2::text[]
         ORDER BY updated_at DESC
         LIMIT 5`,
        [userId, keywords]
      );
      journalMemories = journalResult.rows;
    }

    // Layer 3: Get relevant AI-generated memories (selective recall)
    let aiMemories = [];
    if (keywords.length > 0) {
      const aiMemoriesResult = await query(
        `SELECT id, memory_text, importance_score 
         FROM ai_generated_memories 
         WHERE user_id = $1 
         AND (keywords && $2::text[] OR importance_score > 0.7)
         ORDER BY importance_score DESC, last_accessed DESC
         LIMIT 10`,
        [userId, keywords]
      );
      aiMemories = aiMemoriesResult.rows;

      // Update access count
      if (aiMemories.length > 0) {
        for (const memory of aiMemories) {
          if (memory.id) {
            await query(
              `UPDATE ai_generated_memories 
               SET last_accessed = NOW(), access_count = access_count + 1
               WHERE user_id = $1 AND id = $2`,
              [userId, memory.id]
            );
          }
        }
      }
    } else {
      // If no keywords, get most important memories
      const aiMemoriesResult = await query(
        `SELECT id, memory_text, importance_score 
         FROM ai_generated_memories 
         WHERE user_id = $1 
         ORDER BY importance_score DESC, last_accessed DESC
         LIMIT 5`,
        [userId]
      );
      aiMemories = aiMemoriesResult.rows;
    }

    // Layer 4: Get recent chat summary
    const summaryResult = await query(
      'SELECT chat_summary FROM user_context_memory WHERE user_id = $1',
      [userId]
    );
    const chatSummary = summaryResult.rows[0]?.chat_summary || '';

    return {
      backstory,
      keyMemories,
      journalEntries: journalMemories,
      aiMemories: aiMemories.map(m => m.memory_text),
      chatSummary
    };
  } catch (error) {
    console.error('Get relevant memories error:', error);
    return {
      backstory: '',
      keyMemories: '',
      journalEntries: [],
      aiMemories: [],
      chatSummary: ''
    };
  }
}

/**
 * Extract keywords from conversation context
 */
function extractKeywords(text) {
  if (!text) return [];
  
  // Simple keyword extraction (can be enhanced with NLP)
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3); // Filter short words
  
  // Common stop words to exclude
  const stopWords = ['that', 'this', 'with', 'from', 'have', 'been', 'were', 'what', 'when', 'where', 'which', 'would', 'could', 'should'];
  return [...new Set(words.filter(word => !stopWords.includes(word)))].slice(0, 10);
}

/**
 * Generate AI memory from conversation
 * Automatically creates memories from important conversation points
 */
async function generateAIMemory(userId, conversationMessages) {
  try {
    // Use AI to identify if this conversation contains memorable information
    const conversationText = conversationMessages
      .map(m => `User: ${m.message}\nMindn: ${m.response}`)
      .join('\n\n');

    const prompt = `Analyze this conversation and determine if it contains important information worth remembering about the user. 
If yes, extract 1-2 key facts in 1-2 sentences. If not, return "NO_MEMORY".

Conversation:
${conversationText}

Memory (or "NO_MEMORY"):`;

    const completion = await aiService.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 150
    });

    const memoryText = completion.choices[0].message.content.trim();

    if (memoryText === 'NO_MEMORY' || memoryText.toLowerCase().includes('no memory')) {
      return null;
    }

    // Extract keywords from memory
    const keywords = extractKeywords(memoryText);

    // Calculate importance score (can be enhanced with more sophisticated logic)
    const importanceScore = calculateImportanceScore(memoryText, conversationMessages);

    // Store AI-generated memory
    const result = await query(
      `INSERT INTO ai_generated_memories (user_id, memory_text, context_summary, importance_score, keywords)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, memoryText, conversationText.substring(0, 500), importanceScore, keywords]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Generate AI memory error:', error);
    return null;
  }
}

/**
 * Calculate importance score for a memory
 */
function calculateImportanceScore(memoryText, conversationMessages) {
  let score = 0.5; // Base score

  // Increase score if conversation contains emotional content
  const emotionalKeywords = ['feel', 'emotion', 'anxious', 'stressed', 'happy', 'sad', 'worried', 'excited'];
  const hasEmotionalContent = conversationMessages.some(m => 
    emotionalKeywords.some(keyword => m.message.toLowerCase().includes(keyword))
  );
  if (hasEmotionalContent) score += 0.2;

  // Increase score if user mentions goals or preferences
  const goalKeywords = ['want', 'goal', 'prefer', 'like', 'dislike', 'need', 'important'];
  const hasGoalContent = conversationMessages.some(m =>
    goalKeywords.some(keyword => m.message.toLowerCase().includes(keyword))
  );
  if (hasGoalContent) score += 0.2;

  // Increase score if memory mentions personal information
  const personalKeywords = ['name', 'work', 'family', 'friend', 'home', 'hobby'];
  const hasPersonalContent = personalKeywords.some(keyword => 
    memoryText.toLowerCase().includes(keyword)
  );
  if (hasPersonalContent) score += 0.1;

  return Math.min(score, 1.0);
}

/**
 * Add or update key memory
 */
async function updateKeyMemory(userId, memoryText) {
  try {
    // Key memories have 1000 character limit (like Kindroid)
    const truncatedMemory = memoryText.substring(0, 1000);

    await query(
      'UPDATE user_context_memory SET key_memories = $1, updated_at = NOW() WHERE user_id = $2',
      [truncatedMemory, userId]
    );

    return { success: true };
  } catch (error) {
    console.error('Update key memory error:', error);
    throw error;
  }
}

/**
 * Add journal entry
 */
async function addJournalEntry(userId, title, content, keywords = [], category = null) {
  try {
    const result = await query(
      `INSERT INTO journal_entries (user_id, title, content, keywords, category)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, content, keywords, category, created_at`,
      [userId, title, content, keywords, category]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Add journal entry error:', error);
    throw error;
  }
}

/**
 * Get journal entries
 */
async function getJournalEntries(userId, category = null, limit = 20) {
  try {
    let queryText = `SELECT id, title, content, keywords, category, created_at, updated_at
                     FROM journal_entries
                     WHERE user_id = $1`;
    const params = [userId];
    let paramCount = 1;

    if (category) {
      paramCount++;
      queryText += ` AND category = $${paramCount}`;
      params.push(category);
    }

    queryText += ` ORDER BY updated_at DESC LIMIT $${paramCount + 1}`;
    params.push(limit);

    const result = await query(queryText, params);
    return result.rows;
  } catch (error) {
    console.error('Get journal entries error:', error);
    throw error;
  }
}

/**
 * Get user demographics
 * Returns demographic data for personalization and assessment calibration
 */
async function getUserDemographics(userId) {
  try {
    const result = await query(
      'SELECT age, location, cultural_background, gender FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return {
      age: result.rows[0].age,
      location: result.rows[0].location,
      cultural_background: result.rows[0].cultural_background,
      gender: result.rows[0].gender
    };
  } catch (error) {
    console.error('Get user demographics error:', error);
    throw error;
  }
}

/**
 * Note: Backstory update removed - Mindn 2.0 is a mentoring app
 * Users cannot modify the AI's personality/role as it's fixed as a professional mentor
 * This differs from Kindroid where users can customize character personalities
 * 
 * The backstory is set during user registration and remains fixed throughout.
 */

module.exports = {
  getRelevantMemories,
  generateAIMemory,
  updateKeyMemory,
  addJournalEntry,
  getJournalEntries,
  getUserDemographics
  // updateBackstory removed - backstory is fixed for mentoring role
};

