const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const memoryService = require('../services/memoryService');

const router = express.Router();

// All memory routes require authentication
router.use(authenticateToken);

// Get all memory layers (Cascaded Memory System)
router.get('/layers', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get context memory
    const contextResult = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    const context = contextResult.rows[0];

    // Get journal entries
    const journalEntries = await memoryService.getJournalEntries(userId, null, 20);

    // Get AI-generated memories
    const aiMemoriesResult = await query(
      `SELECT id, memory_text, importance_score, created_at, last_accessed, access_count
       FROM ai_generated_memories
       WHERE user_id = $1
       ORDER BY importance_score DESC, last_accessed DESC
       LIMIT 50`,
      [userId]
    );

    res.json({
      layers: {
        backstory: context.ai_backstory,
        keyMemories: context.key_memories,
        preferences: context.preferences,
        chatSummary: context.chat_summary,
        journalEntries: journalEntries,
        aiGeneratedMemories: aiMemoriesResult.rows
      }
    });
  } catch (error) {
    console.error('Get memory layers error:', error);
    res.status(500).json({ error: 'Failed to get memory layers' });
  }
});

// Get AI backstory (read-only - users cannot modify mentoring personality)
router.get('/backstory', async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(
      'SELECT ai_backstory FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    res.json({ backstory: result.rows[0].ai_backstory });
  } catch (error) {
    console.error('Get backstory error:', error);
    res.status(500).json({ error: 'Failed to get backstory' });
  }
});

// Note: Backstory update endpoint removed - Mindn 2.0 is a mentoring app
// Users cannot modify the AI's personality/role as it's fixed as a mentor

// Update key memories
router.put('/key-memories', async (req, res) => {
  try {
    const { memories } = req.body;
    const userId = req.user.id;

    if (!memories || memories.length > 1000) {
      return res.status(400).json({ error: 'Key memories required and must be under 1000 characters' });
    }

    await memoryService.updateKeyMemory(userId, memories);

    res.json({ message: 'Key memories updated successfully' });
  } catch (error) {
    console.error('Update key memories error:', error);
    res.status(500).json({ error: 'Failed to update key memories' });
  }
});

// Add journal entry
router.post('/journal', async (req, res) => {
  try {
    const { title, content, keywords, category } = req.body;
    const userId = req.user.id;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const entry = await memoryService.addJournalEntry(
      userId,
      title,
      content,
      keywords || [],
      category || null
    );

    res.status(201).json({ message: 'Journal entry added', entry });
  } catch (error) {
    console.error('Add journal entry error:', error);
    res.status(500).json({ error: 'Failed to add journal entry' });
  }
});

// Get journal entries
router.get('/journal', async (req, res) => {
  try {
    const userId = req.user.id;
    const category = req.query.category || null;
    const limit = parseInt(req.query.limit) || 20;

    const entries = await memoryService.getJournalEntries(userId, category, limit);

    res.json({ entries });
  } catch (error) {
    console.error('Get journal entries error:', error);
    res.status(500).json({ error: 'Failed to get journal entries' });
  }
});

// Delete AI-generated memory
router.delete('/ai-memory/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const memoryId = req.params.id;

    const result = await query(
      'DELETE FROM ai_generated_memories WHERE id = $1 AND user_id = $2 RETURNING id',
      [memoryId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Memory not found' });
    }

    res.json({ message: 'Memory deleted successfully' });
  } catch (error) {
    console.error('Delete AI memory error:', error);
    res.status(500).json({ error: 'Failed to delete memory' });
  }
});

// Toggle proactive mode
router.put('/proactive', async (req, res) => {
  try {
    const { enabled } = req.body;
    const userId = req.user.id;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'enabled must be a boolean' });
    }

    await query(
      'UPDATE user_context_memory SET proactive_enabled = $1 WHERE user_id = $2',
      [enabled, userId]
    );

    res.json({ message: `Proactive mode ${enabled ? 'enabled' : 'disabled'}` });
  } catch (error) {
    console.error('Toggle proactive mode error:', error);
    res.status(500).json({ error: 'Failed to toggle proactive mode' });
  }
});

module.exports = router;

