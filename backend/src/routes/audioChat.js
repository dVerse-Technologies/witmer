const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');
const audioService = require('../services/audioService');
const aiService = require('../services/aiService');
const memoryService = require('../services/memoryService');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Configure multer for audio file uploads
const upload = multer({
  dest: 'uploads/audio/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept audio files
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  }
});

// All routes require authentication
router.use(authenticateToken);

/**
 * Process audio message
 * POST /api/audio-chat/message
 */
router.post('/message', upload.single('audio'), async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }

    // Read audio file
    const audioBuffer = fs.readFileSync(req.file.path);

    // Transcribe audio to text
    const transcription = await audioService.transcribeAudio(audioBuffer);
    const userMessage = transcription.text;

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    // Get user context memory
    const contextResult = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    const contextMemory = contextResult.rows[0];

    // Analyze mood from transcribed text
    const moodAnalysis = await aiService.analyzeMood(userMessage);
    moodAnalysis.messageText = userMessage;

    // Get recent conversation history
    const recentHistoryResult = await query(
      `SELECT message, response FROM chat_messages 
       WHERE user_id = $1 
       ORDER BY timestamp DESC 
       LIMIT 5`,
      [userId]
    );
    const recentHistory = recentHistoryResult.rows.reverse();

    // Get relevant memories
    const relevantMemories = await memoryService.getRelevantMemories(userId, userMessage);

    // Generate AI response
    const aiResponse = await aiService.generateChatResponse(
      userMessage,
      contextMemory,
      relevantMemories,
      recentHistory
    );

    // Convert response to speech
    const audioResponse = await audioService.textToSpeech(aiResponse, {
      voice: 'alloy', // Can be customized based on user preferences
      speed: 1.0
    });

    // Store chat message with audio metadata
    const messageResult = await query(
      `INSERT INTO chat_messages 
       (user_id, message, response, mood_score, sentiment, interaction_mode, transcript, timestamp)
       VALUES ($1, $2, $3, $4, $5, 'audio', $6, NOW())
       RETURNING id, message, response, mood_score, sentiment, interaction_mode, transcript, timestamp`,
      [userId, userMessage, aiResponse, moodAnalysis.mood_score, moodAnalysis.sentiment, userMessage]
    );

    // Save audio response to file (in production, use cloud storage)
    const audioFileName = `response_${messageResult.rows[0].id}_${Date.now()}.mp3`;
    const audioFilePath = path.join('uploads/audio/responses', audioFileName);
    
    // Ensure directory exists
    const audioDir = path.dirname(audioFilePath);
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true });
    }
    
    fs.writeFileSync(audioFilePath, audioResponse.audio);

    // Return response with audio URL
    res.json({
      response: aiResponse,
      response_audio_url: `/api/audio-chat/audio/${audioFileName}`,
      mood: moodAnalysis,
      message: messageResult.rows[0],
      transcript: userMessage
    });
  } catch (error) {
    console.error('Audio chat error:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to process audio message',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * Get audio response file
 * GET /api/audio-chat/audio/:filename
 */
router.get('/audio/:filename', authenticateToken, (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join('uploads/audio/responses', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Audio file not found' });
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    res.sendFile(path.resolve(filePath));
  } catch (error) {
    console.error('Error serving audio file:', error);
    res.status(500).json({ error: 'Failed to serve audio file' });
  }
});

/**
 * Switch between text and audio mode
 * POST /api/audio-chat/switch-mode
 */
router.post('/switch-mode', async (req, res) => {
  try {
    const { mode } = req.body; // 'text' or 'audio'
    const userId = req.user.id;

    if (!['text', 'audio'].includes(mode)) {
      return res.status(400).json({ error: 'Invalid mode. Must be "text" or "audio"' });
    }

    // Update user preferences
    const result = await query(
      'SELECT preferences FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User context not found' });
    }

    const preferences = result.rows[0].preferences || {};
    preferences.preferred_interaction_mode = mode;

    await query(
      'UPDATE user_context_memory SET preferences = $1 WHERE user_id = $2',
      [JSON.stringify(preferences), userId]
    );

    res.json({ 
      message: `Switched to ${mode} mode`,
      mode: mode
    });
  } catch (error) {
    console.error('Switch mode error:', error);
    res.status(500).json({ error: 'Failed to switch mode' });
  }
});

module.exports = router;

