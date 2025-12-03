const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const assessmentService = require('../services/assessmentService');
const multer = require('multer');
const fs = require('fs');

const router = express.Router();

// Configure multer for audio uploads
const upload = multer({
  dest: 'uploads/assessments/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

// All routes require authentication
router.use(authenticateToken);

/**
 * Get available assessments
 * GET /api/assessments
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const includeAssigned = req.query.include_assigned !== 'false';

    const assessments = await assessmentService.getAvailableAssessments(userId, includeAssigned);

    res.json({ assessments });
  } catch (error) {
    console.error('Get assessments error:', error);
    res.status(500).json({ error: 'Failed to get assessments' });
  }
});

/**
 * Start an assessment
 * POST /api/assessments/:assessment_id/start
 */
router.post('/:assessment_id/start', async (req, res) => {
  try {
    const { assessment_id } = req.params;
    const userId = req.user.id;

    const result = await assessmentService.startAssessment(userId, assessment_id);

    res.json(result);
  } catch (error) {
    console.error('Start assessment error:', error);
    res.status(500).json({ error: error.message || 'Failed to start assessment' });
  }
});

/**
 * Submit answer to assessment question
 * POST /api/assessments/answer
 */
router.post('/answer', upload.single('audio'), async (req, res) => {
  try {
    const { response_id, question_index, answer } = req.body;
    const userId = req.user.id;

    if (!response_id || question_index === undefined) {
      return res.status(400).json({ error: 'response_id and question_index are required' });
    }

    let audioData = null;
    if (req.file) {
      // Read audio file
      const audioBuffer = fs.readFileSync(req.file.path);
      audioData = {
        buffer: audioBuffer,
        url: `/api/assessments/audio/${req.file.filename}` // Store reference
      };
      // Note: In production, upload to cloud storage
    }

    const result = await assessmentService.submitAnswer(
      userId,
      response_id,
      parseInt(question_index),
      answer || '',
      audioData
    );

    res.json(result);
  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({ error: error.message || 'Failed to submit answer' });
  }
});

/**
 * Get assessment results
 * GET /api/assessments/results/:response_id
 */
router.get('/results/:response_id', async (req, res) => {
  try {
    const { response_id } = req.params;
    const userId = req.user.id;

    const results = await assessmentService.getAssessmentResults(userId, response_id);

    res.json({ results });
  } catch (error) {
    console.error('Get assessment results error:', error);
    res.status(500).json({ error: error.message || 'Failed to get assessment results' });
  }
});

/**
 * Get user's assessment history
 * GET /api/assessments/history
 */
router.get('/history', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;

    const history = await assessmentService.getUserAssessmentHistory(userId, limit);

    res.json({ history });
  } catch (error) {
    console.error('Get assessment history error:', error);
    res.status(500).json({ error: 'Failed to get assessment history' });
  }
});

module.exports = router;

