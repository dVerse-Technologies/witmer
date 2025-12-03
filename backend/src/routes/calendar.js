const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const schedulerService = require('../services/schedulerService');
const { query } = require('../utils/database');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Schedule an item (assessment, program, masterclass)
 * POST /api/calendar/schedule
 */
router.post('/schedule', async (req, res) => {
  try {
    const { content_type, content_id, scheduled_at, reminder_minutes } = req.body;
    const userId = req.user.id;

    if (!content_type || !content_id || !scheduled_at) {
      return res.status(400).json({ 
        error: 'content_type, content_id, and scheduled_at are required' 
      });
    }

    const result = await schedulerService.scheduleItem(
      userId,
      content_type,
      content_id,
      new Date(scheduled_at),
      reminder_minutes || 15
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Schedule item error:', error);
    res.status(500).json({ error: 'Failed to schedule item' });
  }
});

/**
 * Reschedule an item
 * PUT /api/calendar/reschedule/:scheduled_item_id
 */
router.put('/reschedule/:scheduled_item_id', async (req, res) => {
  try {
    const { scheduled_item_id } = req.params;
    const { new_scheduled_at } = req.body;

    if (!new_scheduled_at) {
      return res.status(400).json({ error: 'new_scheduled_at is required' });
    }

    // Verify ownership
    const checkResult = await query(
      'SELECT user_id FROM scheduled_items WHERE id = $1',
      [scheduled_item_id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scheduled item not found' });
    }

    if (checkResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await schedulerService.rescheduleItem(
      scheduled_item_id,
      new Date(new_scheduled_at)
    );

    res.json(result);
  } catch (error) {
    console.error('Reschedule item error:', error);
    res.status(500).json({ error: 'Failed to reschedule item' });
  }
});

/**
 * Cancel a scheduled item
 * DELETE /api/calendar/cancel/:scheduled_item_id
 */
router.delete('/cancel/:scheduled_item_id', async (req, res) => {
  try {
    const { scheduled_item_id } = req.params;

    // Verify ownership
    const checkResult = await query(
      'SELECT user_id FROM scheduled_items WHERE id = $1',
      [scheduled_item_id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scheduled item not found' });
    }

    if (checkResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await schedulerService.cancelScheduledItem(scheduled_item_id);

    res.json(result);
  } catch (error) {
    console.error('Cancel scheduled item error:', error);
    res.status(500).json({ error: 'Failed to cancel scheduled item' });
  }
});

/**
 * Get user's scheduled items
 * GET /api/calendar/scheduled
 */
router.get('/scheduled', async (req, res) => {
  try {
    const userId = req.user.id;
    const { start_date, end_date } = req.query;

    const items = await schedulerService.getUserScheduledItems(
      userId,
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );

    res.json({ scheduled_items: items });
  } catch (error) {
    console.error('Get scheduled items error:', error);
    res.status(500).json({ error: 'Failed to get scheduled items' });
  }
});

/**
 * Get calendar events
 * GET /api/calendar/events
 */
router.get('/events', async (req, res) => {
  try {
    const userId = req.user.id;
    const { start_date, end_date } = req.query;

    let queryText = `
      SELECT ce.*, si.content_type, si.content_id, c.title, c.description
      FROM calendar_events ce
      LEFT JOIN scheduled_items si ON ce.scheduled_item_id = si.id
      LEFT JOIN content c ON si.content_id = c.id
      WHERE ce.user_id = $1
    `;
    const params = [userId];

    if (start_date) {
      queryText += ` AND ce.start_time >= $${params.length + 1}`;
      params.push(start_date);
    }

    if (end_date) {
      queryText += ` AND ce.start_time <= $${params.length + 1}`;
      params.push(end_date);
    }

    queryText += ` ORDER BY ce.start_time ASC`;

    const result = await query(queryText, params);

    res.json({ events: result.rows });
  } catch (error) {
    console.error('Get calendar events error:', error);
    res.status(500).json({ error: 'Failed to get calendar events' });
  }
});

/**
 * Complete a scheduled item
 * POST /api/calendar/complete/:scheduled_item_id
 */
router.post('/complete/:scheduled_item_id', async (req, res) => {
  try {
    const { scheduled_item_id } = req.params;

    // Verify ownership
    const checkResult = await query(
      'SELECT user_id FROM scheduled_items WHERE id = $1',
      [scheduled_item_id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scheduled item not found' });
    }

    if (checkResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await schedulerService.completeScheduledItem(scheduled_item_id);

    res.json(result);
  } catch (error) {
    console.error('Complete scheduled item error:', error);
    res.status(500).json({ error: 'Failed to complete scheduled item' });
  }
});

module.exports = router;

