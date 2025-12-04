const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../utils/database');

const router = express.Router();

// All progress routes require authentication
router.use(authenticateToken);

// Get dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const userId = req.user.id;
    const days = parseInt(req.query.days) || 30;

    // Get progress data for last N days
    const progressResult = await query(
      `SELECT date, mood_avg, tools_completed, chat_messages_count, engagement_score
       FROM user_progress
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '${days} days'
       ORDER BY date ASC`,
      [userId]
    );

    // Get overall statistics
    const statsResult = await query(
      `SELECT 
         AVG(mood_avg) as avg_mood,
         SUM(tools_completed) as total_tools_completed,
         SUM(chat_messages_count) as total_messages,
         AVG(engagement_score) as avg_engagement
       FROM user_progress
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '${days} days'`,
      [userId]
    );

    // Get recent mood trend
    const moodTrendResult = await query(
      `SELECT DATE(timestamp) as date, AVG(mood_score) as avg_mood
       FROM chat_messages
       WHERE user_id = $1 AND timestamp >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(timestamp)
       ORDER BY date ASC`,
      [userId]
    );

    // Get tool completion rate
    const toolStatsResult = await query(
      `SELECT 
         COUNT(*) FILTER (WHERE status = 'completed') as completed,
         COUNT(*) FILTER (WHERE status = 'pending') as pending,
         COUNT(*) as total
       FROM tool_suggestions
       WHERE user_id = $1`,
      [userId]
    );

    res.json({
      progress_data: progressResult.rows,
      statistics: {
        average_mood: parseFloat(statsResult.rows[0]?.avg_mood) || 0,
        total_tools_completed: parseInt(statsResult.rows[0]?.total_tools_completed) || 0,
        total_messages: parseInt(statsResult.rows[0]?.total_messages) || 0,
        average_engagement: parseFloat(statsResult.rows[0]?.avg_engagement) || 0
      },
      mood_trend: moodTrendResult.rows.map(day => ({
        ...day,
        avg_mood: parseFloat(day.avg_mood) || 0
      })),
      tool_stats: toolStatsResult.rows[0] || {}
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to get dashboard data' });
  }
});

// Get progress trends
router.get('/trends', async (req, res) => {
  try {
    const userId = req.user.id;
    const days = parseInt(req.query.days) || 30;

    // Mood trend
    const moodTrend = await query(
      `SELECT DATE(timestamp) as date, AVG(mood_score) as avg_mood
       FROM chat_messages
       WHERE user_id = $1 AND timestamp >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(timestamp)
       ORDER BY date ASC`,
      [userId]
    );

    // Tool completion trend
    const toolTrend = await query(
      `SELECT DATE(completed_at) as date, COUNT(*) as count
       FROM tool_suggestions
       WHERE user_id = $1 AND status = 'completed' 
       AND completed_at >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(completed_at)
       ORDER BY date ASC`,
      [userId]
    );

    // Engagement trend
    const engagementTrend = await query(
      `SELECT date, engagement_score
       FROM user_progress
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '${days} days'
       ORDER BY date ASC`,
      [userId]
    );

    res.json({
      mood_trend: moodTrend.rows,
      tool_completion_trend: toolTrend.rows,
      engagement_trend: engagementTrend.rows
    });
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: 'Failed to get progress trends' });
  }
});

// Get insights
router.get('/insights', async (req, res) => {
  try {
    const userId = req.user.id;
    const days = parseInt(req.query.days) || 30;

    // Calculate insights
    const insights = [];

    // Mood improvement
    const moodComparison = await query(
      `SELECT 
         AVG(mood_score) FILTER (WHERE timestamp >= CURRENT_DATE - INTERVAL '${Math.floor(days/2)} days') as recent_avg,
         AVG(mood_score) FILTER (WHERE timestamp < CURRENT_DATE - INTERVAL '${Math.floor(days/2)} days' 
           AND timestamp >= CURRENT_DATE - INTERVAL '${days} days') as earlier_avg
       FROM chat_messages
       WHERE user_id = $1 AND timestamp >= CURRENT_DATE - INTERVAL '${days} days'`,
      [userId]
    );

    const recentMood = parseFloat(moodComparison.rows[0]?.recent_avg) || 0;
    const earlierMood = parseFloat(moodComparison.rows[0]?.earlier_avg) || 0;

    if (recentMood > earlierMood + 0.5) {
      insights.push({
        type: 'positive',
        title: 'Mood Improvement',
        message: `Your mood has improved by ${(recentMood - earlierMood).toFixed(1)} points over the past ${days} days!`
      });
    }

    // Tool completion rate
    const toolRate = await query(
      `SELECT 
         COUNT(*) FILTER (WHERE status = 'completed')::float / NULLIF(COUNT(*), 0) * 100 as completion_rate
       FROM tool_suggestions
       WHERE user_id = $1 AND suggested_at >= CURRENT_DATE - INTERVAL '${days} days'`,
      [userId]
    );

    const completionRate = parseFloat(toolRate.rows[0]?.completion_rate) || 0;
    if (completionRate > 70) {
      insights.push({
        type: 'positive',
        title: 'High Engagement',
        message: `You've completed ${completionRate.toFixed(0)}% of suggested tools. Great job!`
      });
    }

    res.json({ insights });
  } catch (error) {
    console.error('Get insights error:', error);
    res.status(500).json({ error: 'Failed to get insights' });
  }
});

module.exports = router;

