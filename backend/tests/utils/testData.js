/**
 * Test data fixtures for use in tests
 */

module.exports = {
  // User test data
  users: {
    individual: {
      email: 'testuser@example.com',
      password: 'password123',
      role: 'individual',
      onboarding_data: {
        role: 'SALES',
        experience: '5 years',
        industry: 'Technology'
      },
      age: 30,
      location: 'San Francisco, USA',
      cultural_background: 'Asian',
      gender: 'male'
    },
    manager: {
      email: 'manager@example.com',
      password: 'password123',
      role: 'manager',
      onboarding_data: {
        role: 'MANAGER',
        experience: '10 years',
        industry: 'Technology'
      },
      age: 35,
      location: 'New York, USA',
      cultural_background: 'Caucasian',
      gender: 'female'
    }
  },

  // Activity template test data
  activityTemplate: {
    role: 'SALES',
    problem_type: 'deadline_stress',
    zone_mapping: {
      'Focus Zone': ['time_management_tool'],
      'Resilience Zone': ['stress_relief_activity']
    },
    tool_sequence: [
      { tool_id: 'tool_123', order: 1 },
      { tool_id: 'tool_456', order: 2 }
    ],
    outcome_metrics: {
      resolved: true,
      time_to_resolve: 14,
      satisfaction: 8
    }
  },

  // Profile validation test data
  profileValidation: {
    responses: {
      growth_mindset: 8,
      recommendations_fit: true,
      profile_accuracy: 9,
      changes_needed: 'Switched to new role'
    }
  },

  // Problem decomposition test data
  problemDecomposition: {
    problem: 'I feel overwhelmed with deadlines',
    framework: 'SCAMPER'
  },

  // Content recommendation test data
  contentRecommendation: {
    content_type: 'tool',
    title: 'Time Management Tool',
    description: 'A tool to help manage time better',
    category: 'productivity'
  },

  // Calendar event test data
  calendarEvent: {
    content_type: 'masterclass',
    content_id: 1,
    scheduled_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Tomorrow
  },

  // Tool feedback test data
  toolFeedback: {
    tool_id: 'tool_123',
    tool_relevance_score: 8,
    short_term_outcome: 'Felt more organized',
    outcome_indicators: {
      productivity_increase: true,
      stress_reduction: true
    }
  },

  // Milestone check-in test data
  milestoneCheckin: {
    milestone_type: '7_days',
    responses: {
      improvement_level: 7,
      tools_helpful: true,
      continued_use: true
    }
  },

  // Team dynamics test data
  teamDynamics: {
    team_id: 1,
    analysis_data: {
      team_size: 5,
      average_mood: 7.5,
      collaboration_score: 8.0
    }
  }
};

