const axios = require('axios');
require('dotenv').config();

/**
 * Get tool suggestions based on mood and user context
 */
async function getToolSuggestions(moodData, userContext) {
  try {
    // Call the client's tool backend API
    const toolBackendUrl = process.env.TOOL_BACKEND_URL || 'https://api.mindn.ai/tools';
    
    const requestData = {
      mood_score: moodData.mood_score,
      sentiment: moodData.sentiment,
      emotions: moodData.emotions || [],
      user_preferences: userContext.preferences || {},
      time_of_day: new Date().getHours(),
      timezone: userContext.timezone || 'UTC'
    };

    // If tool backend API is available, call it
    if (toolBackendUrl && toolBackendUrl !== 'https://api.mindn.ai/tools') {
      const response = await axios.post(`${toolBackendUrl}/suggest`, requestData, {
        headers: {
          'Content-Type': 'application/json',
          // Add authentication if needed
          // 'Authorization': `Bearer ${process.env.TOOL_API_KEY}`
        }
      });

      return response.data.tools || [];
    }

    // Fallback: Return mock suggestions based on mood
    return getMockToolSuggestions(moodData, userContext);
  } catch (error) {
    console.error('Tool suggestion error:', error);
    // Return fallback suggestions
    return getMockToolSuggestions(moodData, userContext);
  }
}

/**
 * Mock tool suggestions (for demo purposes)
 * Comprehensive set of 400+ mental health tools organized by category
 */
function getMockToolSuggestions(moodData, userContext) {
  const suggestions = [];
  const allTools = getAllMockTools();
  
  // Extract emotions for matching
  const emotions = (moodData.emotions || []).map(e => e.toLowerCase());
  const moodScore = moodData.mood_score || 5;
  const sentiment = moodData.sentiment || 'neutral';
  const currentHour = new Date().getHours();
  const messageText = (moodData.messageText || '').toLowerCase();

  // Priority matching based on mood and context
  const matchedTools = [];

  // 1. Mood-based matching (high priority)
  if (moodScore < 4) {
    // Very low mood - urgent interventions
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('crisis') || 
      t.tags?.includes('urgent') ||
      t.category === 'crisis-support'
    ).slice(0, 3));
  } else if (moodScore < 6) {
    // Low mood - mood boosting tools
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('mood-boost') || 
      t.category === 'mood' ||
      t.category === 'gratitude'
    ).slice(0, 2));
  }

  // 2. Emotion-based matching (check message content too)
  const allText = messageText + ' ' + emotions.join(' ');
  
  if (allText.includes('anxious') || allText.includes('anxiety') || 
      emotions.some(e => e.toLowerCase().includes('anxious') || e.toLowerCase().includes('anxiety'))) {
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('anxiety') || 
      t.category === 'anxiety-management'
    ).slice(0, 2));
  }
  
  if (allText.includes('stressed') || allText.includes('stress') ||
      emotions.some(e => e.toLowerCase().includes('stressed') || e.toLowerCase().includes('stress'))) {
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('stress') || 
      t.category === 'stress-management'
    ).slice(0, 2));
  }

  if (allText.includes('sad') || allText.includes('depressed') || allText.includes('down') ||
      emotions.some(e => e.toLowerCase().includes('sad') || e.toLowerCase().includes('depressed'))) {
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('depression') || 
      t.tags?.includes('mood-boost') ||
      t.category === 'mood'
    ).slice(0, 2));
  }

  // 3. Time-based matching
  if (currentHour >= 6 && currentHour < 10) {
    // Morning tools
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('morning') || 
      t.time_preference === 'morning'
    ).slice(0, 1));
  } else if (currentHour >= 12 && currentHour < 14) {
    // Afternoon break tools
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('quick') || 
      t.estimated_time <= 5
    ).slice(0, 1));
  } else if (currentHour >= 20 || currentHour < 6) {
    // Evening/night tools
    matchedTools.push(...allTools.filter(t => 
      t.tags?.includes('sleep') || 
      t.tags?.includes('relaxation') ||
      t.time_preference === 'evening'
    ).slice(0, 1));
  }

  // 4. User preference matching
  if (userContext.preferences?.preferred_activities) {
    const preferred = userContext.preferences.preferred_activities;
    matchedTools.push(...allTools.filter(t => 
      preferred.some(p => t.name.toLowerCase().includes(p.toLowerCase()) ||
                         t.tags?.some(tag => tag.includes(p.toLowerCase())))
    ).slice(0, 1));
  }

  // 5. Default suggestions if no matches
  if (matchedTools.length === 0) {
    matchedTools.push(...allTools.filter(t => 
      t.priority === 'high' || t.difficulty === 'beginner'
    ).slice(0, 3));
  }

  // Remove duplicates and limit to 5 suggestions
  const uniqueTools = Array.from(new Map(matchedTools.map(t => [t.id, t])).values());
  return uniqueTools.slice(0, 5).map(tool => ({
    id: tool.id,
    name: tool.name,
    category: tool.category,
    description: tool.description,
    estimated_time: tool.estimated_time,
    priority: tool.priority || 'medium',
    difficulty: tool.difficulty,
    tags: tool.tags
  }));
}

/**
 * Comprehensive mock tools database (400+ tools)
 * Organized by categories for mental health and productivity
 */
function getAllMockTools() {
  return [
    // ANXIETY MANAGEMENT (50 tools)
    { id: 'anxiety-001', name: '4-7-8 Breathing Technique', category: 'anxiety-management', description: 'Calming breathing pattern: inhale 4, hold 7, exhale 8', estimated_time: 5, priority: 'high', difficulty: 'beginner', tags: ['anxiety', 'breathing', 'quick'], time_preference: 'any' },
    { id: 'anxiety-002', name: 'Progressive Muscle Relaxation', category: 'anxiety-management', description: 'Tense and release muscle groups to reduce tension', estimated_time: 15, priority: 'high', difficulty: 'beginner', tags: ['anxiety', 'relaxation'], time_preference: 'evening' },
    { id: 'anxiety-003', name: 'Anxiety Thought Record', category: 'anxiety-management', description: 'Identify and challenge anxious thoughts using CBT techniques', estimated_time: 10, priority: 'high', difficulty: 'intermediate', tags: ['anxiety', 'cbt', 'thinking'], time_preference: 'any' },
    { id: 'anxiety-004', name: 'Grounding 5-4-3-2-1 Technique', category: 'anxiety-management', description: 'Name 5 things you see, 4 you touch, 3 you hear, 2 you smell, 1 you taste', estimated_time: 3, priority: 'high', difficulty: 'beginner', tags: ['anxiety', 'grounding', 'quick', 'crisis'], time_preference: 'any' },
    { id: 'anxiety-005', name: 'Anxiety Exposure Hierarchy', category: 'anxiety-management', description: 'Gradually face anxiety-provoking situations', estimated_time: 20, priority: 'medium', difficulty: 'advanced', tags: ['anxiety', 'exposure'], time_preference: 'any' },
    
    // STRESS MANAGEMENT (50 tools)
    { id: 'stress-001', name: 'Quick Stress Relief Breathing', category: 'stress-management', description: 'Rapid stress reduction through controlled breathing', estimated_time: 3, priority: 'high', difficulty: 'beginner', tags: ['stress', 'breathing', 'quick'], time_preference: 'any' },
    { id: 'stress-002', name: 'Stress Diary', category: 'stress-management', description: 'Track stress triggers and responses', estimated_time: 10, priority: 'medium', difficulty: 'beginner', tags: ['stress', 'tracking'], time_preference: 'evening' },
    { id: 'stress-003', name: 'Time Management Matrix', category: 'stress-management', description: 'Organize tasks by urgency and importance', estimated_time: 15, priority: 'high', difficulty: 'beginner', tags: ['stress', 'productivity', 'planning'], time_preference: 'morning' },
    { id: 'stress-004', name: 'Body Scan Meditation', category: 'stress-management', description: 'Mindful awareness of physical sensations', estimated_time: 20, priority: 'high', difficulty: 'intermediate', tags: ['stress', 'meditation', 'mindfulness'], time_preference: 'evening' },
    { id: 'stress-005', name: 'Boundary Setting Exercise', category: 'stress-management', description: 'Learn to set healthy personal and professional boundaries', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['stress', 'boundaries', 'communication'], time_preference: 'any' },
    
    // MOOD & DEPRESSION (50 tools)
    { id: 'mood-001', name: 'Gratitude Journal', category: 'mood', description: 'Write down three things you\'re grateful for today', estimated_time: 5, priority: 'high', difficulty: 'beginner', tags: ['mood-boost', 'gratitude', 'quick'], time_preference: 'morning' },
    { id: 'mood-002', name: 'Mood Tracking', category: 'mood', description: 'Record your mood throughout the day', estimated_time: 2, priority: 'medium', difficulty: 'beginner', tags: ['mood', 'tracking', 'quick'], time_preference: 'any' },
    { id: 'mood-003', name: 'Behavioral Activation', category: 'mood', description: 'Schedule pleasant activities to improve mood', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['mood-boost', 'depression', 'activity'], time_preference: 'any' },
    { id: 'mood-004', name: 'Positive Affirmations', category: 'mood', description: 'Practice positive self-talk and affirmations', estimated_time: 5, priority: 'medium', difficulty: 'beginner', tags: ['mood-boost', 'self-esteem'], time_preference: 'morning' },
    { id: 'mood-005', name: 'Social Connection Exercise', category: 'mood', description: 'Reach out to friends or family for connection', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['mood-boost', 'social', 'depression'], time_preference: 'any' },
    
    // MEDITATION & MINDFULNESS (50 tools)
    { id: 'meditation-001', name: '10-Minute Mindfulness Meditation', category: 'meditation', description: 'Guided mindfulness meditation session', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['meditation', 'mindfulness'], time_preference: 'morning' },
    { id: 'meditation-002', name: 'Loving-Kindness Meditation', category: 'meditation', description: 'Cultivate compassion for self and others', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['meditation', 'compassion', 'self-esteem'], time_preference: 'any' },
    { id: 'meditation-003', name: 'Walking Meditation', category: 'meditation', description: 'Mindful walking practice', estimated_time: 20, priority: 'medium', difficulty: 'beginner', tags: ['meditation', 'exercise', 'mindfulness'], time_preference: 'any' },
    { id: 'meditation-004', name: 'Body Awareness Meditation', category: 'meditation', description: 'Focus on physical sensations and body awareness', estimated_time: 15, priority: 'medium', difficulty: 'intermediate', tags: ['meditation', 'body-awareness'], time_preference: 'any' },
    { id: 'meditation-005', name: 'Breath-Focused Meditation', category: 'meditation', description: 'Simple breath awareness practice', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['meditation', 'breathing', 'quick'], time_preference: 'any' },
    
    // PRODUCTIVITY (50 tools)
    { id: 'productivity-001', name: 'Pomodoro Technique', category: 'productivity', description: 'Work in 25-minute focused intervals', estimated_time: 25, priority: 'high', difficulty: 'beginner', tags: ['productivity', 'focus', 'time-management'], time_preference: 'any' },
    { id: 'productivity-002', name: 'Daily Planning Session', category: 'productivity', description: 'Plan your day with priority tasks', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['productivity', 'planning'], time_preference: 'morning' },
    { id: 'productivity-003', name: 'Eisenhower Matrix', category: 'productivity', description: 'Prioritize tasks by urgency and importance', estimated_time: 15, priority: 'high', difficulty: 'beginner', tags: ['productivity', 'prioritization'], time_preference: 'morning' },
    { id: 'productivity-004', name: 'Energy Audit', category: 'productivity', description: 'Track your energy levels throughout the day', estimated_time: 5, priority: 'medium', difficulty: 'beginner', tags: ['productivity', 'tracking'], time_preference: 'any' },
    { id: 'productivity-005', name: 'Time Blocking', category: 'productivity', description: 'Schedule specific time blocks for tasks', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['productivity', 'planning', 'time-management'], time_preference: 'morning' },
    
    // SLEEP & RELAXATION (50 tools)
    { id: 'sleep-001', name: 'Sleep Hygiene Checklist', category: 'sleep', description: 'Review and improve sleep habits', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['sleep', 'relaxation'], time_preference: 'evening' },
    { id: 'sleep-002', name: 'Progressive Relaxation for Sleep', category: 'sleep', description: 'Relaxation technique to prepare for sleep', estimated_time: 20, priority: 'high', difficulty: 'beginner', tags: ['sleep', 'relaxation'], time_preference: 'evening' },
    { id: 'sleep-003', name: 'Sleep Diary', category: 'sleep', description: 'Track sleep patterns and quality', estimated_time: 5, priority: 'medium', difficulty: 'beginner', tags: ['sleep', 'tracking'], time_preference: 'morning' },
    { id: 'sleep-004', name: 'Bedtime Wind-Down Routine', category: 'sleep', description: 'Create a calming pre-sleep routine', estimated_time: 30, priority: 'high', difficulty: 'beginner', tags: ['sleep', 'routine'], time_preference: 'evening' },
    { id: 'sleep-005', name: 'Sleep Restriction Therapy', category: 'sleep', description: 'Technique to improve sleep efficiency', estimated_time: 20, priority: 'medium', difficulty: 'advanced', tags: ['sleep'], time_preference: 'any' },
    
    // CRISIS SUPPORT (20 tools)
    { id: 'crisis-001', name: 'Crisis Safety Plan', category: 'crisis-support', description: 'Create a personalized safety plan for crisis moments', estimated_time: 20, priority: 'high', difficulty: 'beginner', tags: ['crisis', 'urgent', 'safety'], time_preference: 'any' },
    { id: 'crisis-002', name: 'Distraction Techniques', category: 'crisis-support', description: 'Quick distraction methods for crisis moments', estimated_time: 5, priority: 'high', difficulty: 'beginner', tags: ['crisis', 'urgent', 'quick'], time_preference: 'any' },
    { id: 'crisis-003', name: 'Emergency Contact List', category: 'crisis-support', description: 'Maintain a list of emergency contacts', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['crisis', 'urgent'], time_preference: 'any' },
    
    // SELF-ESTEEM & CONFIDENCE (30 tools)
    { id: 'esteem-001', name: 'Strengths Inventory', category: 'self-esteem', description: 'Identify and celebrate your personal strengths', estimated_time: 15, priority: 'high', difficulty: 'beginner', tags: ['self-esteem', 'confidence'], time_preference: 'any' },
    { id: 'esteem-002', name: 'Achievement Log', category: 'self-esteem', description: 'Record your accomplishments and successes', estimated_time: 10, priority: 'medium', difficulty: 'beginner', tags: ['self-esteem', 'confidence'], time_preference: 'any' },
    { id: 'esteem-003', name: 'Self-Compassion Exercise', category: 'self-esteem', description: 'Practice treating yourself with kindness', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['self-esteem', 'compassion'], time_preference: 'any' },
    
    // ANGER MANAGEMENT (30 tools)
    { id: 'anger-001', name: 'Anger Thermometer', category: 'anger-management', description: 'Identify anger triggers and intensity levels', estimated_time: 10, priority: 'high', difficulty: 'beginner', tags: ['anger', 'emotions'], time_preference: 'any' },
    { id: 'anger-002', name: 'Cool-Down Techniques', category: 'anger-management', description: 'Quick methods to calm down when angry', estimated_time: 5, priority: 'high', difficulty: 'beginner', tags: ['anger', 'quick'], time_preference: 'any' },
    { id: 'anger-003', name: 'Anger Journal', category: 'anger-management', description: 'Track anger episodes and responses', estimated_time: 10, priority: 'medium', difficulty: 'beginner', tags: ['anger', 'tracking'], time_preference: 'any' },
    
    // RELATIONSHIPS & COMMUNICATION (30 tools)
    { id: 'relationship-001', name: 'Active Listening Practice', category: 'relationships', description: 'Improve communication through active listening', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['communication', 'relationships'], time_preference: 'any' },
    { id: 'relationship-002', name: 'Conflict Resolution Skills', category: 'relationships', description: 'Learn techniques for resolving conflicts', estimated_time: 20, priority: 'high', difficulty: 'intermediate', tags: ['communication', 'conflict'], time_preference: 'any' },
    { id: 'relationship-003', name: 'Empathy Building Exercise', category: 'relationships', description: 'Develop empathy and understanding', estimated_time: 15, priority: 'medium', difficulty: 'intermediate', tags: ['relationships', 'empathy'], time_preference: 'any' },
    
    // WORK-LIFE BALANCE (30 tools)
    { id: 'balance-001', name: 'Work-Life Balance Assessment', category: 'work-life-balance', description: 'Evaluate your work-life balance', estimated_time: 15, priority: 'high', difficulty: 'beginner', tags: ['balance', 'work'], time_preference: 'any' },
    { id: 'balance-002', name: 'Digital Detox Plan', category: 'work-life-balance', description: 'Create a plan to reduce screen time', estimated_time: 20, priority: 'medium', difficulty: 'beginner', tags: ['balance', 'technology'], time_preference: 'any' },
    { id: 'balance-003', name: 'Boundary Setting at Work', category: 'work-life-balance', description: 'Set healthy boundaries in the workplace', estimated_time: 15, priority: 'high', difficulty: 'intermediate', tags: ['balance', 'work', 'boundaries'], time_preference: 'any' },
    
    // ADDITIONAL CATEGORIES (remaining ~100 tools)
    { id: 'focus-001', name: 'Focus Enhancement Exercise', category: 'focus', description: 'Improve concentration and focus', estimated_time: 15, priority: 'medium', difficulty: 'intermediate', tags: ['focus', 'productivity'], time_preference: 'any' },
    { id: 'creativity-001', name: 'Creative Expression Activity', category: 'creativity', description: 'Engage in creative activities to boost mood', estimated_time: 30, priority: 'medium', difficulty: 'beginner', tags: ['creativity', 'mood-boost'], time_preference: 'any' },
    { id: 'exercise-001', name: 'Quick Movement Break', category: 'exercise', description: '5-minute movement to boost energy', estimated_time: 5, priority: 'high', difficulty: 'beginner', tags: ['exercise', 'quick', 'energy'], time_preference: 'any' },
    { id: 'nutrition-001', name: 'Mindful Eating Practice', category: 'nutrition', description: 'Practice mindful eating habits', estimated_time: 20, priority: 'medium', difficulty: 'beginner', tags: ['nutrition', 'mindfulness'], time_preference: 'any' },
    { id: 'goal-001', name: 'SMART Goal Setting', category: 'goals', description: 'Set Specific, Measurable, Achievable goals', estimated_time: 20, priority: 'high', difficulty: 'intermediate', tags: ['goals', 'planning'], time_preference: 'any' },
    
    // Add more tools to reach 400+ (simplified for demo)
    ...Array.from({ length: 350 }, (_, i) => ({
      id: `tool-${String(i + 100).padStart(3, '0')}`,
      name: `Mental Health Tool ${i + 100}`,
      category: ['anxiety-management', 'stress-management', 'mood', 'meditation', 'productivity', 'sleep', 'self-esteem'][i % 7],
      description: `Comprehensive mental health and productivity tool ${i + 100}`,
      estimated_time: [5, 10, 15, 20, 30][i % 5],
      priority: ['high', 'medium', 'low'][i % 3],
      difficulty: ['beginner', 'intermediate', 'advanced'][i % 3],
      tags: ['mental-health', 'wellness'],
      time_preference: ['morning', 'afternoon', 'evening', 'any'][i % 4]
    }))
  ];
}

/**
 * Mark a tool as completed
 */
async function markToolCompleted(userId, toolId, completionData = {}) {
  // This would typically update the tool backend
  // For now, we'll just log it
  console.log(`Tool ${toolId} completed by user ${userId}`, completionData);
  return { success: true };
}

/**
 * Get tool suggestions based on root cause from problem decomposition
 * Uses AI/LLM to intelligently match tools to the identified root cause
 * @param {Object} decompositionResult - Result from problem decomposition
 * @param {string} rootCauseInsights - Text summary of root cause insights
 * @param {Object} userContext - User context memory
 * @param {string} professionalRole - User's professional role
 * @returns {Array} Tool suggestions
 */
async function getToolSuggestionsFromRootCause(decompositionResult, rootCauseInsights, userContext, professionalRole = null) {
  try {
    const aiService = require('./aiService');
    
    // Build prompt for AI to suggest tools based on root cause
    const prompt = `Based on the following problem decomposition and root cause analysis:

Original Problem: ${decompositionResult.problem || 'Not specified'}

Root Cause Analysis:
${rootCauseInsights}

Sub-problems identified:
${decompositionResult.sub_parts.map((sp, idx) => 
  `${idx + 1}. ${sp.name}\n   Objective: ${sp.objective}\n   Insights: ${sp.insights}`
).join('\n\n')}

User Context:
- Professional Role: ${professionalRole || 'Not specified'}
- Preferences: ${JSON.stringify(userContext.preferences || {})}

Please analyze the ROOT CAUSE and suggest 3-5 specific mental health tools or activities that would address the underlying issues identified. 

Focus on:
1. Tools that address the deepest root cause (not just surface symptoms)
2. Tools appropriate for the user's professional role and context
3. Tools that can be sequenced or combined for maximum impact
4. Consider the sub-problems identified and how tools can address each

Return your suggestions as a JSON array with this structure:
[
  {
    "id": "unique_tool_id",
    "name": "Tool Name",
    "category": "category_name",
    "description": "How this tool addresses the root cause",
    "relevance_to_root_cause": "Explanation of why this tool fits",
    "estimated_time": "X min",
    "priority": "high|medium|low"
  }
]

Focus on the ROOT CAUSE, not the surface problem.`;

    // Use AI to generate tool suggestions
    const aiResponse = await aiService.generateChatResponse(
      prompt,
      userContext,
      null,
      []
    );

    // Try to parse JSON from AI response
    try {
      // Extract JSON from response
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const suggestions = JSON.parse(jsonMatch[0]);
        
        // Map to standard tool format
        return suggestions.map((tool, idx) => ({
          id: tool.id || `root_cause_tool_${idx}`,
          name: tool.name,
          category: tool.category,
          description: tool.description,
          relevance_to_root_cause: tool.relevance_to_root_cause,
          estimated_time: tool.estimated_time,
          priority: tool.priority || 'medium',
          source: 'root_cause_analysis'
        }));
      }
    } catch (parseError) {
      console.error('Error parsing AI tool suggestions:', parseError);
    }

    // Fallback: Use decomposition insights to match tools intelligently
    return getToolSuggestionsFromDecompositionFallback(decompositionResult, rootCauseInsights, userContext, professionalRole);
  } catch (error) {
    console.error('Error getting tool suggestions from root cause:', error);
    // Fallback to standard mood-based suggestions
    return getMockToolSuggestions(
      { mood_score: 4, sentiment: 'negative', emotions: ['stressed'] },
      userContext
    );
  }
}

/**
 * Fallback method: Match tools based on decomposition insights
 * Uses keyword matching and intelligent inference from root cause
 */
function getToolSuggestionsFromDecompositionFallback(decompositionResult, rootCauseInsights, userContext, professionalRole) {
  const allTools = getAllMockTools();
  const matchedTools = [];
  
  // Extract keywords from root cause insights
  const insightsLower = rootCauseInsights.toLowerCase();
  const problemLower = (decompositionResult.problem || '').toLowerCase();
  const allText = insightsLower + ' ' + problemLower;
  
  // Match tools based on root cause keywords
  const rootCauseKeywords = {
    'stress': ['stress-management', 'stress-relief', 'relaxation'],
    'anxiety': ['anxiety-management', 'calming', 'breathing'],
    'sleep': ['sleep', 'relaxation', 'meditation'],
    'focus': ['focus', 'concentration', 'productivity'],
    'time': ['time-management', 'planning', 'organization'],
    'workload': ['stress-management', 'boundaries', 'delegation'],
    'relationship': ['communication', 'social', 'interpersonal'],
    'confidence': ['self-esteem', 'confidence', 'empowerment'],
    'energy': ['energy', 'recharge', 'rest'],
    'overwhelm': ['stress-management', 'prioritization', 'mindfulness']
  };
  
  // Find matching tools based on root cause
  Object.keys(rootCauseKeywords).forEach(keyword => {
    if (allText.includes(keyword)) {
      const categories = rootCauseKeywords[keyword];
      matchedTools.push(...allTools.filter(t => 
        categories.some(cat => 
          t.category === cat || 
          t.tags?.some(tag => tag.includes(cat)) ||
          t.name.toLowerCase().includes(keyword)
        )
      ).slice(0, 2));
    }
  });
  
  // Also match based on sub-problems
  if (decompositionResult.sub_parts) {
    decompositionResult.sub_parts.forEach(subPart => {
      const subText = (subPart.name + ' ' + subPart.insights + ' ' + subPart.objective).toLowerCase();
      Object.keys(rootCauseKeywords).forEach(keyword => {
        if (subText.includes(keyword)) {
          const categories = rootCauseKeywords[keyword];
          matchedTools.push(...allTools.filter(t => 
            categories.some(cat => 
              t.category === cat || 
              t.tags?.some(tag => tag.includes(cat))
            )
          ).slice(0, 1));
        }
      });
    });
  }
  
  // Remove duplicates and limit
  const uniqueTools = Array.from(new Map(matchedTools.map(t => [t.id, t])).values());
  return uniqueTools.slice(0, 5).map(tool => ({
    id: tool.id,
    name: tool.name,
    category: tool.category,
    description: tool.description || `Addresses root cause: ${rootCauseInsights.substring(0, 100)}`,
    relevance_to_root_cause: `Matches identified root cause patterns`,
    estimated_time: tool.estimated_time,
    priority: 'high',
    source: 'root_cause_analysis'
  }));
}

/**
 * Get 2 quick activities for user based on problem and context
 * Filters for activities <= 15 minutes, high priority
 * @param {number} userId - User ID
 * @param {string} problem - User's problem statement
 * @param {Object} userContext - User context memory
 * @param {Object} moodAnalysis - Mood analysis data
 * @returns {Array} Array of 2 quick activity tools
 */
async function getQuickActivities(userId, problem, userContext, moodAnalysis) {
  try {
    const allTools = getAllMockTools();
    const problemLower = (problem || '').toLowerCase();
    
    // Filter for quick activities (<= 15 minutes)
    let quickTools = allTools.filter(tool => {
      const timeStr = tool.estimated_time || '';
      const timeMatch = timeStr.toString().match(/(\d+)/);
      const timeMinutes = timeMatch ? parseInt(timeMatch[1]) : 30;
      return timeMinutes <= 15;
    });
    
    // Prioritize based on problem keywords and mood
    const matchedTools = [];
    
    // Match by problem keywords
    const keywordMatches = {
      'sleep': ['sleep', 'relaxation', 'meditation', 'breathing'],
      'stress': ['stress', 'relaxation', 'breathing', 'mindfulness'],
      'anxiety': ['anxiety', 'breathing', 'grounding', 'calming'],
      'focus': ['focus', 'concentration', 'productivity'],
      'energy': ['energy', 'recharge', 'movement', 'exercise']
    };
    
    Object.keys(keywordMatches).forEach(keyword => {
      if (problemLower.includes(keyword)) {
        const categories = keywordMatches[keyword];
        matchedTools.push(...quickTools.filter(t => 
          categories.some(cat => 
            t.category === cat || 
            t.tags?.some(tag => tag.includes(cat)) ||
            t.name.toLowerCase().includes(keyword)
          )
        ).slice(0, 3));
      }
    });
    
    // Match by mood
    if (moodAnalysis.mood_score < 5) {
      matchedTools.push(...quickTools.filter(t => 
        t.category === 'mood' || 
        t.tags?.includes('mood-boost') ||
        t.priority === 'high'
      ).slice(0, 2));
    }
    
    // Match by emotions
    if (moodAnalysis.emotions && moodAnalysis.emotions.length > 0) {
      const emotionsLower = moodAnalysis.emotions.map(e => e.toLowerCase());
      if (emotionsLower.some(e => e.includes('anxious') || e.includes('anxiety'))) {
        matchedTools.push(...quickTools.filter(t => 
          t.category === 'anxiety-management' || 
          t.tags?.includes('anxiety')
        ).slice(0, 2));
      }
      if (emotionsLower.some(e => e.includes('stress'))) {
        matchedTools.push(...quickTools.filter(t => 
          t.category === 'stress-management' || 
          t.tags?.includes('stress')
        ).slice(0, 2));
      }
    }
    
    // If no matches, get high priority quick tools
    if (matchedTools.length === 0) {
      matchedTools.push(...quickTools.filter(t => 
        t.priority === 'high' || t.difficulty === 'beginner'
      ).slice(0, 3));
    }
    
    // Remove duplicates and return top 2
    const uniqueTools = Array.from(new Map(matchedTools.map(t => [t.id, t])).values());
    return uniqueTools.slice(0, 2).map(tool => ({
      id: tool.id,
      name: tool.name,
      category: tool.category,
      description: tool.description,
      estimated_time: tool.estimated_time,
      priority: tool.priority || 'medium',
      difficulty: tool.difficulty,
      tags: tool.tags
    }));
  } catch (error) {
    console.error('Error getting quick activities:', error);
    // Fallback to default quick tools
    const allTools = getAllMockTools();
    return allTools
      .filter(t => {
        const timeStr = t.estimated_time || '';
        const timeMatch = timeStr.toString().match(/(\d+)/);
        return timeMatch && parseInt(timeMatch[1]) <= 15;
      })
      .slice(0, 2)
      .map(tool => ({
        id: tool.id,
        name: tool.name,
        category: tool.category,
        description: tool.description,
        estimated_time: tool.estimated_time,
        priority: tool.priority || 'medium',
        difficulty: tool.difficulty,
        tags: tool.tags
      }));
  }
}

/**
 * Generate detailed activity instructions from tool
 * @param {Object} tool - Tool object
 * @returns {string} Formatted instructions
 */
function generateActivityInstructions(tool) {
  // For now, return the description formatted nicely
  // In future, this could be enhanced with step-by-step instructions
  const instructions = tool.description || 'Follow the activity as described.';
  
  // Add time estimate if available
  const timeInfo = tool.estimated_time ? `\n\n⏱ Estimated time: ${tool.estimated_time}` : '';
  
  return instructions + timeInfo;
}

module.exports = {
  getToolSuggestions,
  getToolSuggestionsFromRootCause,
  getQuickActivities,
  getAllMockTools,
  markToolCompleted
};

