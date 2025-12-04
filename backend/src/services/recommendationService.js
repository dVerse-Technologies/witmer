const { query } = require('../utils/database');
const aiService = require('./aiService');
const memoryService = require('./memoryService');
const clientDataService = require('./clientDataService');

/**
 * Recommendation Service
 * Provides dynamic AI-powered recommendations for programs, tools, and masterclasses
 */

/**
 * Get personalized content recommendations for a user
 */
async function getRecommendations(userId, limit = 10) {
  try {
    // Get user context
    const contextResult = await query(
      'SELECT * FROM user_context_memory WHERE user_id = $1',
      [userId]
    );

    if (contextResult.rows.length === 0) {
      return [];
    }

    const userContext = contextResult.rows[0];

    // Get recent mood data
    const moodResult = await query(
      `SELECT AVG(mood_score) as avg_mood, 
              MODE() WITHIN GROUP (ORDER BY sentiment) as most_common_sentiment
       FROM chat_messages 
       WHERE user_id = $1 
       AND timestamp > NOW() - INTERVAL '7 days'
       LIMIT 20`,
      [userId]
    );

    const recentMood = {
      mood_score: parseFloat(moodResult.rows[0]?.avg_mood) || 5,
      sentiment: moodResult.rows[0]?.most_common_sentiment || 'neutral'
    };

    // Get user preferences
    const preferences = userContext.preferences || {};
    const onboardingData = await query(
      'SELECT onboarding_data FROM users WHERE id = $1',
      [userId]
    );
    const onboarding = onboardingData.rows[0]?.onboarding_data || {};

    // Get user's recent interactions
    const recentInteractions = await query(
      `SELECT content_type, content_id, status 
       FROM content_recommendations 
       WHERE user_id = $1 
       ORDER BY suggested_at DESC 
       LIMIT 20`,
      [userId]
    );

    // Get all available content
    const contentResult = await query(
      `SELECT c.*, 
              COALESCE(
                (SELECT AVG(relevance_score) 
                 FROM content_recommendations cr 
                 WHERE cr.content_id = c.id AND cr.user_id = $1),
                0.5
              ) as user_relevance_score
       FROM content c
       WHERE c.content_type IN ('program', 'masterclass', 'tool')
       ORDER BY user_relevance_score DESC, c.created_at DESC
       LIMIT $2`,
      [userId, limit * 3] // Get more to filter
    );

    const allContent = contentResult.rows;

    // Score and rank content using AI
    const scoredContent = await scoreContent(userId, allContent, {
      mood: recentMood,
      preferences,
      onboarding,
      recentInteractions: recentInteractions.rows,
      roleWeight: roleWeight
    });

    // Return top recommendations
    return scoredContent.slice(0, limit);
  } catch (error) {
    console.error('Error getting recommendations:', error);
    return [];
  }
}

/**
 * Score content based on user context using AI
 */
async function scoreContent(userId, contentItems, context) {
  try {
    // For each content item, calculate relevance score
    const scoredItems = await Promise.all(
      contentItems.map(async (item) => {
        // Simple scoring algorithm (can be enhanced with AI)
        let score = 0.5; // Base score

        // Mood-based scoring
        if (context.mood.mood_score < 4) {
          // Low mood - prioritize mood-boosting content
          if (item.tags && item.tags.includes('mood-boost')) {
            score += 0.3;
          }
          if (item.category === 'mood' || item.category === 'wellness') {
            score += 0.2;
          }
        }

        // Preference-based scoring
        if (context.preferences.preferred_categories) {
          const preferredCategories = Array.isArray(context.preferences.preferred_categories)
            ? context.preferences.preferred_categories
            : [context.preferences.preferred_categories];
          
          if (preferredCategories.includes(item.category)) {
            score += 0.2;
          }
        }

        // Tag matching
        if (item.tags && Array.isArray(item.tags)) {
          const moodTags = ['anxiety', 'stress', 'depression', 'mood'];
          const hasMoodTag = item.tags.some(tag => moodTags.includes(tag.toLowerCase()));
          if (hasMoodTag && context.mood.mood_score < 6) {
            score += 0.15;
          }
        }

        // Avoid recently dismissed items
        const recentDismissed = context.recentInteractions.find(
          i => i.content_id === item.id && i.status === 'dismissed'
        );
        if (recentDismissed) {
          score -= 0.3;
        }

        // Apply role-based weighting if available
        if (context.roleWeight) {
          // Multiply score by activity frequency multiplier for high-stress roles
          score *= context.roleWeight.activity_frequency_multiplier || 1.0;
          
          // Boost score for high-priority roles
          if (context.roleWeight.priority_weight >= 8) {
            score += 0.1;
          }
        }

        // Normalize score to 0-1 range
        score = Math.max(0, Math.min(1, score));

        return {
          ...item,
          relevance_score: score
        };
      })
    );

    // Sort by relevance score
    return scoredItems.sort((a, b) => b.relevance_score - a.relevance_score);
  } catch (error) {
    console.error('Error scoring content:', error);
    return contentItems.map(item => ({ ...item, relevance_score: 0.5 }));
  }
}

/**
 * Store a recommendation for a user
 */
async function storeRecommendation(userId, contentId, recommendationType, reason, relevanceScore) {
  try {
    const result = await query(
      `INSERT INTO content_recommendations 
       (user_id, content_id, recommendation_type, reason, relevance_score, suggested_at, status)
       VALUES ($1, $2, $3, $4, $5, NOW(), 'pending')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [userId, contentId, recommendationType, reason, relevanceScore]
    );

    // Send notification if recommendation was created (not a duplicate)
    if (result.rows.length > 0) {
      try {
        const contentResult = await query(
          'SELECT title, content_type FROM content WHERE id = $1',
          [contentId]
        );
        
        if (contentResult.rows.length > 0) {
          const schedulerService = require('./schedulerService');
          await schedulerService.createContentNotification(userId, 'content_recommended', {
            content_type: contentResult.rows[0].content_type,
            content_id: contentId,
            recommendation_id: result.rows[0].id,
            title: contentResult.rows[0].title,
            relevance_score: relevanceScore
          });
        }
      } catch (notifError) {
        console.error('Error sending recommendation notification:', notifError);
        // Don't fail if notification fails
      }
    }
  } catch (error) {
    console.error('Error storing recommendation:', error);
  }
}

/**
 * Mark recommendation as viewed/interacted
 */
async function markRecommendationInteraction(userId, contentId, status) {
  try {
    const updateField = status === 'viewed' ? 'viewed_at' : 'interacted_at';
    
    await query(
      `UPDATE content_recommendations 
       SET status = $1, ${updateField} = NOW()
       WHERE user_id = $2 AND content_id = $3`,
      [status, userId, contentId]
    );
  } catch (error) {
    console.error('Error marking recommendation interaction:', error);
  }
}

/**
 * Get micro-habit suggestions
 */
async function getMicroHabitSuggestions(userId, count = 3) {
  try {
    // Get user's current active micro-habits
    const activeHabits = await query(
      `SELECT * FROM micro_habits 
       WHERE user_id = $1 AND status = 'active'
       ORDER BY suggested_at DESC`,
      [userId]
    );

    // If user has less than count active habits, suggest new ones
    if (activeHabits.rows.length < count) {
      // Get time of day
      const currentHour = new Date().getHours();
      
      // Suggest appropriate micro-habits based on time
      const suggestions = [];
      
      if (currentHour >= 6 && currentHour < 10) {
        // Morning habits
        suggestions.push({
          habit_name: 'Morning Gratitude',
          habit_description: 'Take 1 minute to write down 3 things you\'re grateful for',
          duration_minutes: 1,
          frequency: 'daily'
        });
        suggestions.push({
          habit_name: 'Deep Breathing',
          habit_description: '4-7-8 breathing exercise for 2 minutes',
          duration_minutes: 2,
          frequency: 'daily'
        });
      } else if (currentHour >= 12 && currentHour < 14) {
        // Afternoon habits
        suggestions.push({
          habit_name: 'Quick Stretch',
          habit_description: '2-minute stretching break',
          duration_minutes: 2,
          frequency: 'daily'
        });
      } else if (currentHour >= 18) {
        // Evening habits
        suggestions.push({
          habit_name: 'Evening Reflection',
          habit_description: '1-minute reflection on your day',
          duration_minutes: 1,
          frequency: 'daily'
        });
      }

      return suggestions.slice(0, count - activeHabits.rows.length);
    }

    return [];
  } catch (error) {
    console.error('Error getting micro-habit suggestions:', error);
    return [];
  }
}

/**
 * Get zone-activity mapping for a problem type
 * @param {string} problemType - Problem type
 * @param {string} role - User role
 * @returns {Object} Zone-activity mapping
 */
function getZoneActivityMapping(problemType, role) {
  try {
    // Use client data service to get activity mapping
    const activities = clientDataService.getActivitiesForProblem(problemType);
    
    if (activities && activities.length > 0) {
      // Group by zone
      const zoneMapping = {};
      activities.forEach(activity => {
        const zone = activity.zone || 'General';
        if (!zoneMapping[zone]) {
          zoneMapping[zone] = [];
        }
        zoneMapping[zone].push(activity);
      });
      
      return zoneMapping;
    }
    
    return {};
  } catch (error) {
    console.error('Get zone activity mapping error:', error);
    return {};
  }
}

/**
 * Format recommendations as table structure
 * @param {Array} recommendations - Array of recommendations
 * @param {Object} problemBreakdown - Problem breakdown from decomposition
 * @param {string} problemType - Problem type (for activity mapping)
 * @param {string} role - User role (for activity mapping)
 * @returns {Array} Table-formatted recommendations
 */
function formatRecommendationsAsTable(recommendations, problemBreakdown = null, problemType = null, role = null) {
  const subParts = problemBreakdown?.sub_parts || [];
  
  // Get zone-activity mapping if problem type and role provided
  const zoneMapping = (problemType && role) 
    ? getZoneActivityMapping(problemType, role)
    : {};
  
  return recommendations.map((rec, index) => {
    const subPart = subParts[index] || subParts[0] || { name: 'Problem', objective: 'Resolve issue' };
    
    // Determine zone from activity mapping or fallback
    let zone = rec.category || rec.tags?.[0] || 'General';
    if (zoneMapping && Object.keys(zoneMapping).length > 0) {
      // Find zone that matches this tool
      for (const [zoneName, activities] of Object.entries(zoneMapping)) {
        if (activities.some(a => a.tool_id === rec.id || a.name === rec.title)) {
          zone = zoneName;
          break;
        }
      }
    }
    
    return {
      problem_subpart: subPart.name,
      user_objective: subPart.objective,
      zone: zone,
      tool: rec.title || rec.name,
      how_it_helps: rec.description || '',
      similar_user_stats: rec.user_relevance_score 
        ? `${Math.round(rec.user_relevance_score * 100)}% of similar users found this helpful`
        : 'New recommendation',
      link_access: `/tools/${rec.id}`,
      relevance_score: rec.relevance_score || 0.5
    };
  });
}

module.exports = {
  getRecommendations,
  storeRecommendation,
  markRecommendationInteraction,
  getMicroHabitSuggestions,
  formatRecommendationsAsTable,
  getZoneActivityMapping
};

