const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const masterclassService = require('../services/masterclassService');

const router = express.Router();

router.use(authenticateToken);

/**
 * Get masterclass suggestions (only scheduled ones)
 * GET /api/masterclasses/suggestions?problem_type=deadline_stress
 * Also supports: GET /api/masterclasses (for backward compatibility)
 */
router.get('/', async (req, res) => {
  try {
    const { problem_type } = req.query;
    const userId = req.user.id;

    if (!problem_type) {
      return res.status(400).json({ error: 'Missing required query parameter: problem_type' });
    }

    const masterclasses = await masterclassService.getScheduledMasterclasses(problem_type, {});

    if (masterclasses.length === 0) {
      // No scheduled masterclasses, ask for notification consent
      return res.json({
        masterclasses: [],
        message: 'No scheduled masterclasses available',
        ask_notification: true
      });
    }

    res.json({
      masterclasses,
      count: masterclasses.length
    });
  } catch (error) {
    console.error('Get masterclass suggestions error:', error);
    res.status(500).json({ error: 'Failed to get masterclass suggestions' });
  }
});

/**
 * Get masterclass suggestions (only scheduled ones)
 * GET /api/masterclasses/suggestions?problem_type=deadline_stress
 */
router.get('/suggestions', async (req, res) => {
  try {
    const { problem_type } = req.query;
    const userId = req.user.id;

    if (!problem_type) {
      return res.status(400).json({ error: 'Missing required query parameter: problem_type' });
    }

    const masterclasses = await masterclassService.getScheduledMasterclasses(problem_type, {});

    if (masterclasses.length === 0) {
      // No scheduled masterclasses, ask for notification consent
      return res.json({
        masterclasses: [],
        message: 'No scheduled masterclasses available',
        ask_notification: true
      });
    }

    res.json({
      masterclasses,
      count: masterclasses.length
    });
  } catch (error) {
    console.error('Get masterclass suggestions error:', error);
    res.status(500).json({ error: 'Failed to get masterclass suggestions' });
  }
});

/**
 * Request notification for future masterclasses
 * POST /api/masterclasses/notify-request
 */
router.post('/notify-request', async (req, res) => {
  try {
    const { masterclass_type } = req.body;
    const userId = req.user.id;

    if (!masterclass_type) {
      return res.status(400).json({ error: 'Missing required field: masterclass_type' });
    }

    const result = await masterclassService.askForNotificationConsent(userId, masterclass_type);

    res.json(result);
  } catch (error) {
    console.error('Request notification error:', error);
    res.status(500).json({ error: 'Failed to request notification' });
  }
});

module.exports = router;

