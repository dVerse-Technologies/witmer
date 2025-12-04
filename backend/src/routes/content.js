const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Get all content with filtering and pagination
 * GET /api/content
 * Query params: content_type, category, tags, difficulty_level, limit, offset, search
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      content_type,
      category,
      tags,
      difficulty_level,
      limit = 20,
      offset = 0,
      search
    } = req.query;

    let queryText = `
      SELECT 
        c.*,
        CASE 
          WHEN f.id IS NOT NULL THEN true 
          ELSE false 
        END as is_favorite,
        CASE 
          WHEN si.id IS NOT NULL THEN true 
          ELSE false 
        END as is_scheduled,
        COALESCE(
          (SELECT status FROM content_recommendations 
           WHERE user_id = $1 AND content_id = c.id 
           ORDER BY suggested_at DESC LIMIT 1),
          'not_recommended'
        ) as recommendation_status,
        COALESCE(
          (SELECT relevance_score FROM content_recommendations 
           WHERE user_id = $1 AND content_id = c.id 
           ORDER BY suggested_at DESC LIMIT 1),
          0.5
        ) as relevance_score
      FROM content c
      LEFT JOIN favorites f ON f.user_id = $1 AND f.content_type = c.content_type AND f.content_id = c.id
      LEFT JOIN scheduled_items si ON si.user_id = $1 AND si.content_id = c.id AND si.status = 'scheduled'
      WHERE 1=1
    `;
    
    const params = [userId];
    let paramCount = 2;

    // Filter by content type
    if (content_type) {
      queryText += ` AND c.content_type = $${paramCount}`;
      params.push(content_type);
      paramCount++;
    }

    // Filter by category
    if (category) {
      queryText += ` AND c.category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    // Filter by difficulty level
    if (difficulty_level) {
      queryText += ` AND c.difficulty_level = $${paramCount}`;
      params.push(difficulty_level);
      paramCount++;
    }

    // Filter by tags (array overlap)
    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : [tags];
      queryText += ` AND c.tags && $${paramCount}::text[]`;
      params.push(tagArray);
      paramCount++;
    }

    // Search functionality
    if (search) {
      queryText += ` AND (
        c.title ILIKE $${paramCount} OR 
        c.description ILIKE $${paramCount} OR
        EXISTS (
          SELECT 1 FROM unnest(c.tags) AS tag 
          WHERE tag ILIKE $${paramCount}
        )
      )`;
      params.push(`%${search}%`);
      paramCount++;
    }

    // Get total count for pagination
    // Build count query separately to avoid issues with complex SELECT
    let countQuery = `
      SELECT COUNT(*) as total
      FROM content c
      WHERE 1=1
    `;
    const countParams = [];

    if (content_type) {
      countQuery += ` AND c.content_type = $${countParams.length + 1}`;
      countParams.push(content_type);
    }
    if (category) {
      countQuery += ` AND c.category = $${countParams.length + 1}`;
      countParams.push(category);
    }
    if (difficulty_level) {
      countQuery += ` AND c.difficulty_level = $${countParams.length + 1}`;
      countParams.push(difficulty_level);
    }
    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : [tags];
      countQuery += ` AND c.tags && $${countParams.length + 1}::text[]`;
      countParams.push(tagArray);
    }
    if (search) {
      countQuery += ` AND (
        c.title ILIKE $${countParams.length + 1} OR 
        c.description ILIKE $${countParams.length + 1} OR
        EXISTS (
          SELECT 1 FROM unnest(c.tags) AS tag 
          WHERE tag ILIKE $${countParams.length + 1}
        )
      )`;
      countParams.push(`%${search}%`);
    }

    const countResult = await query(countQuery, countParams);
    const total = parseInt(countResult.rows[0]?.total || 0);

    // Order by relevance score (if user has recommendations) or by created_at
    queryText += ` ORDER BY relevance_score DESC, c.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await query(queryText, params);

    res.json({
      content: result.rows,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        has_more: parseInt(offset) + result.rows.length < total
      }
    });
  } catch (error) {
    console.error('Get content error:', error);
    res.status(500).json({ error: 'Failed to get content' });
  }
});

/**
 * Search content
 * GET /api/content/search
 * Query params: q (search query), content_type, category
 */
router.get('/search', async (req, res) => {
  try {
    const userId = req.user.id;
    const { q, content_type, category, limit = 20 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    let queryText = `
      SELECT 
        c.*,
        CASE 
          WHEN f.id IS NOT NULL THEN true 
          ELSE false 
        END as is_favorite,
        -- Calculate relevance score based on search match
        CASE
          WHEN c.title ILIKE $2 THEN 3
          WHEN c.description ILIKE $2 THEN 2
          WHEN EXISTS (
            SELECT 1 FROM unnest(c.tags) AS tag WHERE tag ILIKE $2
          ) THEN 1
          ELSE 0
        END as match_score
      FROM content c
      LEFT JOIN favorites f ON f.user_id = $1 AND f.content_type = c.content_type AND f.content_id = c.id
      WHERE (
        c.title ILIKE $2 OR 
        c.description ILIKE $2 OR
        EXISTS (
          SELECT 1 FROM unnest(c.tags) AS tag WHERE tag ILIKE $2
        )
      )
    `;

    const params = [userId, `%${q}%`];
    let paramCount = 3;

    if (content_type) {
      queryText += ` AND c.content_type = $${paramCount}`;
      params.push(content_type);
      paramCount++;
    }

    if (category) {
      queryText += ` AND c.category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    queryText += ` ORDER BY match_score DESC, c.created_at DESC LIMIT $${paramCount}`;
    params.push(parseInt(limit));

    const result = await query(queryText, params);

    res.json({
      results: result.rows,
      query: q,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Search content error:', error);
    res.status(500).json({ error: 'Failed to search content' });
  }
});

/**
 * Get available categories
 * GET /api/content/categories
 */
router.get('/categories', async (req, res) => {
  try {
    const { content_type } = req.query;

    let queryText = `
      SELECT 
        category,
        COUNT(*) as count
      FROM content
      WHERE category IS NOT NULL
    `;
    const params = [];

    if (content_type) {
      queryText += ` AND content_type = $1`;
      params.push(content_type);
    }

    queryText += ` GROUP BY category ORDER BY count DESC`;

    const result = await query(queryText, params);

    res.json({
      categories: result.rows.map(row => ({
        name: row.category,
        count: parseInt(row.count)
      }))
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to get categories' });
  }
});

/**
 * Get available tags
 * GET /api/content/tags
 */
router.get('/tags', async (req, res) => {
  try {
    const { content_type, category } = req.query;

    let queryText = `
      SELECT 
        unnest(tags) as tag,
        COUNT(*) as count
      FROM content
      WHERE tags IS NOT NULL AND array_length(tags, 1) > 0
    `;
    const params = [];
    let paramCount = 1;

    if (content_type) {
      queryText += ` AND content_type = $${paramCount}`;
      params.push(content_type);
      paramCount++;
    }

    if (category) {
      queryText += ` AND category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    queryText += ` GROUP BY tag ORDER BY count DESC`;

    const result = await query(queryText, params);

    // Aggregate tags and counts
    const tagMap = {};
    result.rows.forEach(row => {
      if (tagMap[row.tag]) {
        tagMap[row.tag] += parseInt(row.count);
      } else {
        tagMap[row.tag] = parseInt(row.count);
      }
    });

    res.json({
      tags: Object.entries(tagMap).map(([tag, count]) => ({
        name: tag,
        count
      }))
    });
  } catch (error) {
    console.error('Get tags error:', error);
    res.status(500).json({ error: 'Failed to get tags' });
  }
});

/**
 * Get content by ID with full details
 * GET /api/content/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await query(
      `SELECT 
        c.*,
        CASE 
          WHEN f.id IS NOT NULL THEN true 
          ELSE false 
        END as is_favorite,
        CASE 
          WHEN si.id IS NOT NULL THEN si.id 
          ELSE null 
        END as scheduled_item_id,
        CASE 
          WHEN si.id IS NOT NULL THEN si.scheduled_at 
          ELSE null 
        END as scheduled_at,
        COALESCE(
          (SELECT status FROM content_recommendations 
           WHERE user_id = $1 AND content_id = c.id 
           ORDER BY suggested_at DESC LIMIT 1),
          'not_recommended'
        ) as recommendation_status
      FROM content c
      LEFT JOIN favorites f ON f.user_id = $1 AND f.content_type = c.content_type AND f.content_id = c.id
      LEFT JOIN scheduled_items si ON si.user_id = $1 AND si.content_id = c.id AND si.status = 'scheduled'
      WHERE c.id = $2`,
      [userId, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Content not found' });
    }

    // Get related content (same category or tags)
    const content = result.rows[0];
    const relatedResult = await query(
      `SELECT c.id, c.title, c.content_type, c.category, c.duration_minutes
       FROM content c
       WHERE c.id != $1 
       AND (
         c.category = $2 OR 
         c.tags && $3::text[]
       )
       ORDER BY c.created_at DESC
       LIMIT 5`,
      [id, content.category, content.tags || []]
    );

    res.json({
      ...content,
      related_content: relatedResult.rows
    });
  } catch (error) {
    console.error('Get content by ID error:', error);
    res.status(500).json({ error: 'Failed to get content' });
  }
});

/**
 * Get content preview (lightweight version)
 * GET /api/content/:id/preview
 */
router.get('/:id/preview', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT 
        id,
        content_type,
        title,
        description,
        category,
        tags,
        duration_minutes,
        difficulty_level,
        created_at,
        -- Extract first section from content_data if available
        CASE 
          WHEN content_data->'sections' IS NOT NULL 
          THEN jsonb_array_length(content_data->'sections')
          ELSE 0
        END as section_count
      FROM content
      WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Content not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get content preview error:', error);
    res.status(500).json({ error: 'Failed to get content preview' });
  }
});

module.exports = router;

