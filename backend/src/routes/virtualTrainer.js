const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const virtualTrainerService = require('../services/virtualTrainerService');

const router = express.Router();

router.use(authenticateToken);

/**
 * Start live guidance session
 * POST /api/virtual-trainer/start
 */
router.post('/start', async (req, res) => {
  try {
    const { tool_id } = req.body;
    const userId = req.user.id;

    if (!tool_id) {
      return res.status(400).json({ error: 'Missing required field: tool_id' });
    }

    const session = await virtualTrainerService.startLiveGuidance(userId, tool_id);

    res.json({
      message: 'Live guidance session started',
      session
    });
  } catch (error) {
    console.error('Start guidance error:', error);
    res.status(500).json({ error: 'Failed to start guidance session' });
  }
});

/**
 * Get next instruction
 * POST /api/virtual-trainer/instruction
 */
router.post('/instruction', async (req, res) => {
  try {
    const { step, tool_id } = req.body;

    if (!step || !tool_id) {
      return res.status(400).json({ error: 'Missing required fields: step, tool_id' });
    }

    const instruction = await virtualTrainerService.getNextInstruction(step, tool_id);

    res.json(instruction);
  } catch (error) {
    console.error('Get instruction error:', error);
    res.status(500).json({ error: 'Failed to get instruction' });
  }
});

/**
 * Submit user response during guidance
 * POST /api/virtual-trainer/response
 */
router.post('/response', async (req, res) => {
  try {
    const { response, session_id } = req.body;

    if (!response || !session_id) {
      return res.status(400).json({ error: 'Missing required fields: response, session_id' });
    }

    const processed = await virtualTrainerService.processUserResponse(response, session_id);

    res.json({
      message: 'Response processed',
      ...processed
    });
  } catch (error) {
    console.error('Process response error:', error);
    res.status(500).json({ error: 'Failed to process response' });
  }
});

module.exports = router;

