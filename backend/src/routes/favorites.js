const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Add item to favorites
 * POST /api/favorites
 */
router.post('/', async (req, res) => {
  try {
    const { content_type, content_id } = req.body;
    const userId = req.user.id;

    if (!content_type || !content_id) {
      return res.status(400).json({ error: 'content_type and content_id are required' });
    }

    // Check if already favorited
    const existing = await query(
      'SELECT id FROM favorites WHERE user_id = $1 AND content_type = $2 AND content_id = $3',
      [userId, content_type, content_id]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Item already in favorites' });
    }

    // Add to favorites
    const result = await query(
      `INSERT INTO favorites (user_id, content_type, content_id, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING id, content_type, content_id, created_at`,
      [userId, content_type, content_id]
    );

    res.status(201).json({
      message: 'Added to favorites',
      favorite: result.rows[0]
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({ error: 'Failed to add to favorites' });
  }
});

/**
 * Remove item from favorites
 * DELETE /api/favorites/:content_type/:content_id
 */
router.delete('/:content_type/:content_id', async (req, res) => {
  try {
    const { content_type, content_id } = req.params;
    const userId = req.user.id;

    const result = await query(
      `DELETE FROM favorites 
       WHERE user_id = $1 AND content_type = $2 AND content_id = $3
       RETURNING id`,
      [userId, content_type, content_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Favorite not found' });
    }

    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ error: 'Failed to remove from favorites' });
  }
});

/**
 * Get user's favorites
 * GET /api/favorites
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { content_type } = req.query;

    let queryText = `
      SELECT f.*, c.title, c.description, c.content_type as item_type
      FROM favorites f
      LEFT JOIN content c ON f.content_id = c.id AND f.content_type = c.content_type
      WHERE f.user_id = $1
    `;
    const params = [userId];

    if (content_type) {
      queryText += ` AND f.content_type = $2`;
      params.push(content_type);
    }

    queryText += ` ORDER BY f.created_at DESC`;

    const result = await query(queryText, params);

    res.json({ favorites: result.rows });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: 'Failed to get favorites' });
  }
});

/**
 * Check if item is favorited
 * GET /api/favorites/check/:content_type/:content_id
 */
router.get('/check/:content_type/:content_id', async (req, res) => {
  try {
    const { content_type, content_id } = req.params;
    const userId = req.user.id;

    const result = await query(
      'SELECT id FROM favorites WHERE user_id = $1 AND content_type = $2 AND content_id = $3',
      [userId, content_type, content_id]
    );

    res.json({ is_favorite: result.rows.length > 0 });
  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({ error: 'Failed to check favorite status' });
  }
});

module.exports = router;

