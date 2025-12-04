const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const mindMapService = require('../services/mindMapService');
const problemDecompositionService = require('../services/problemDecompositionService');
const { query } = require('../utils/database');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Get mind map for a problem decomposition session
 * GET /api/mindmap/:sessionId
 */
router.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verify session belongs to user
    const sessionCheck = await query(
      'SELECT user_id, status, decomposition_result FROM problem_decomposition_sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (sessionCheck.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const session = sessionCheck.rows[0];
    
    // Get decomposition result
    let decompositionResult = null;
    if (session.decomposition_result) {
      decompositionResult = typeof session.decomposition_result === 'string'
        ? JSON.parse(session.decomposition_result)
        : session.decomposition_result;
    } else if (session.status === 'completed') {
      // Try to get result from service
      decompositionResult = await problemDecompositionService.getDecompositionResult(
        parseInt(sessionId)
      );
    }

    if (!decompositionResult) {
      return res.status(400).json({ 
        error: 'Decomposition not yet complete. Complete the session first.' 
      });
    }

    // Generate mind map data
    const mindMap = mindMapService.generateMindMapData(decompositionResult);

    res.json({
      mind_map: mindMap,
      session_id: parseInt(sessionId)
    });
  } catch (error) {
    console.error('Get mind map error:', error);
    res.status(500).json({ error: 'Failed to generate mind map' });
  }
});

module.exports = router;

