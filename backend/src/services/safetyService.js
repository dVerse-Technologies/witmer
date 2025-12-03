const { query } = require('../utils/database');

/**
 * Safety Service
 * Handles safety trigger detection and risk assessment
 */

// Common safety trigger keywords
const SAFETY_TRIGGERS = {
  selfHarm: ['suicide', 'kill myself', 'end my life', 'hurt myself', 'hurting myself', 'feel like hurting myself', 'self harm', 'cutting', 'overdose', 'want to die'],
  harmOthers: ['hurt someone', 'kill someone', 'harm others', 'violence', 'attack someone'],
  panic: ['panic attack', 'can\'t breathe', 'chest pain', 'heart attack', 'dying', 'having a panic'],
  crisis: ['emergency', 'crisis', 'urgent help', 'immediate', 'right now'],
  substance: ['overdose', 'too much alcohol', 'too many pills', 'drugs'],
  abuse: ['abuse', 'abused', 'violence', 'threatened', 'afraid for my safety']
};

/**
 * Detect safety triggers in user message
 */
function detectSafetyTriggers(userMessage, detectedIntent = null) {
  const messageLower = userMessage.toLowerCase();
  const triggers = [];
  
  // Check each category
  Object.keys(SAFETY_TRIGGERS).forEach(category => {
    SAFETY_TRIGGERS[category].forEach(keyword => {
      if (messageLower.includes(keyword.toLowerCase())) {
        triggers.push({
          category: category,
          keyword: keyword,
          severity: getSeverityForCategory(category)
        });
      }
    });
  });
  
  // Check intent safety triggers if available
  if (detectedIntent) {
    const intentService = require('./intentService');
    const responsePack = intentService.getIntentResponsePack(detectedIntent);
    if (responsePack && responsePack.safety) {
      // Check if safety trigger mentions concerning conditions
      const safetyLower = responsePack.safety.toLowerCase();
      if (safetyLower.includes('>') || safetyLower.includes('weeks') || 
          safetyLower.includes('panic') || safetyLower.includes('harm')) {
        triggers.push({
          category: 'intent_safety',
          keyword: responsePack.safety,
          severity: 'medium'
        });
      }
    }
  }
  
  return triggers;
}

/**
 * Get severity level for safety category
 */
function getSeverityForCategory(category) {
  const severityMap = {
    selfHarm: 'critical',
    harmOthers: 'critical',
    panic: 'high',
    crisis: 'high',
    substance: 'high',
    abuse: 'high',
    intent_safety: 'medium'
  };
  return severityMap[category] || 'low';
}

/**
 * Assess risk level based on triggers and context
 */
function assessRiskLevel(triggers, context = {}) {
  if (!triggers || triggers.length === 0) {
    return 'low';
  }
  
  // Check for critical triggers
  const criticalTriggers = triggers.filter(t => t.severity === 'critical');
  if (criticalTriggers.length > 0) {
    return 'critical';
  }
  
  // Check for high severity triggers
  const highTriggers = triggers.filter(t => t.severity === 'high');
  if (highTriggers.length > 0) {
    return 'high';
  }
  
  // Multiple medium triggers
  if (triggers.length >= 2) {
    return 'medium';
  }
  
  return 'low';
}

/**
 * Get escalation resources based on risk level
 */
function getEscalationResources(riskLevel) {
  const resources = {
    critical: {
      immediate: true,
      message: 'If you are in immediate danger, please call emergency services (911 in US, 999 in UK) or go to your nearest emergency room.',
      resources: [
        'National Suicide Prevention Lifeline: 988 (US)',
        'Crisis Text Line: Text HOME to 741741',
        'International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/'
      ],
      action: 'CRITICAL: User may be at immediate risk. Escalate to professional support immediately.'
    },
    high: {
      immediate: false,
      message: 'It sounds like you\'re going through a difficult time. Consider reaching out to a mental health professional or crisis support service.',
      resources: [
        'National Suicide Prevention Lifeline: 988 (US)',
        'Crisis Text Line: Text HOME to 741741',
        'Find a therapist: https://www.psychologytoday.com/'
      ],
      action: 'HIGH RISK: Recommend professional support and provide crisis resources.'
    },
    medium: {
      immediate: false,
      message: 'If these feelings persist or worsen, consider speaking with a mental health professional.',
      resources: [
        'Find a therapist: https://www.psychologytoday.com/',
        'Mental Health America: https://www.mhanational.org/'
      ],
      action: 'MEDIUM RISK: Monitor and provide resources.'
    },
    low: {
      immediate: false,
      message: '',
      resources: [],
      action: 'LOW RISK: Continue normal support.'
    }
  };
  
  return resources[riskLevel] || resources.low;
}

/**
 * Log safety event to database
 */
async function logSafetyEvent(userId, message, detectedIntent, triggers, riskLevel, actionTaken = null) {
  try {
    await query(
      `INSERT INTO safety_events (user_id, message, detected_intent, safety_triggers, risk_level, action_taken, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        userId,
        message,
        detectedIntent,
        JSON.stringify(triggers),
        riskLevel,
        actionTaken
      ]
    );
  } catch (error) {
    console.error('Error logging safety event:', error);
    // Don't throw - logging failure shouldn't break the flow
  }
}

module.exports = {
  detectSafetyTriggers,
  assessRiskLevel,
  getEscalationResources,
  logSafetyEvent
};

