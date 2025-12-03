# Comprehensive Intent & Response System Integration Plan

## Overview
Integrate the Excel-based intent and response pack system with all 6 improvements to provide psychologist-guided, structured mental health responses.

## Implementation Plan

### 1. Enhanced Conversion Script - Intent-to-Response Mapping

**File**: `backend/scripts/convertIntentsToScript.js`

**Changes**:
- Parse RESPONSES sheet to identify intent-specific response packs (e.g., "sleep_initiation — Fall asleep support")
- Extract structured response components: empathy, micro-action, tool, format, duration, follow-up, safety
- Create explicit mapping: `intent_name → response_pack` with structured components
- Update output format to include `intentResponseMap` object

**Key Logic**:
- Detect intent names in response component headers (e.g., "sleep_initiation — Fall asleep support")
- Group components by intent (empathy, micro-action, tool, format, duration, follow-up, safety)
- Store as structured objects per intent

### 2. Enhanced Intent Service - Detection & Mapping

**File**: `backend/src/services/intentService.js`

**New Features**:
- **Intent-to-Response Mapping**: `getIntentResponsePack(intentName)` - returns structured response pack
- **Enhanced Detection**: 
  - Context-aware detection using conversation history
  - Confidence scoring for matches
  - Multi-intent detection (return top 3 with scores)
- **Role-Based Filtering**: `findMatchingIntents(userMessage, userRole, limit)` - prioritize role-relevant intents
- **Response Component Retrieval**: `getResponseComponentsForIntent(intentName)` - returns structured components

**New Functions**:
```javascript
function getIntentResponsePack(intentName)
function findMatchingIntentsWithContext(userMessage, userRole, conversationHistory, limit)
function getResponseComponentsForIntent(intentName)
function scoreIntentMatch(userMessage, intent, userRole, conversationHistory)
```

### 3. Response Component Integration

**File**: `backend/src/services/aiService.js`

**Changes**:
- Integrate response components into system prompt systematically
- Use response packs as templates for structured responses
- Include empathy, micro-action, tool, format, duration, follow-up in prompt
- Return structured response metadata alongside text response

**New Response Format**:
```javascript
{
  response: "AI generated text",
  intent: "stress_decompress",
  responsePack: {
    empathy: "...",
    microAction: "...",
    tool: "...",
    format: "audio",
    duration: "2-5 min",
    followUp: "...",
    safety: "..."
  }
}
```

### 4. Role-Based Filtering

**Files**: 
- `backend/src/services/intentService.js`
- `backend/src/routes/chat.js`

**Changes**:
- Extract professional role from `user_context_memory.preferences` or `users.onboarding_data`
- Pass user role to intent detection functions
- Prioritize intents matching user's professional role (SALES, DEV, HC, GZ)
- Add role context to system prompt

**Database**:
- Use existing `onboarding_data` JSONB field to store professional role
- Add helper function to extract role: `getUserProfessionalRole(userId)`

### 5. Safety Trigger Monitoring

**Files**:
- `backend/src/services/intentService.js` (new: `safetyService.js`)
- `backend/src/routes/chat.js`

**New Service**: `backend/src/services/safetyService.js`

**Features**:
- `detectSafetyTriggers(userMessage, detectedIntent)` - scan message and intent safety triggers
- `assessRiskLevel(triggers, context)` - score risk (low/medium/high/critical)
- `getEscalationResources(riskLevel)` - return appropriate resources
- Log safety events to database

**Database Schema Addition**:
```sql
CREATE TABLE IF NOT EXISTS safety_events (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  message TEXT,
  detected_intent VARCHAR(100),
  safety_triggers TEXT[],
  risk_level VARCHAR(20),
  action_taken TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Integration**:
- Check safety triggers after intent detection
- Include safety warnings in response if triggers detected
- Log high-risk events for review

### 6. Analytics & Learning

**Files**:
- `backend/src/services/intentService.js`
- `backend/src/routes/chat.js`

**Database Schema Addition**:
```sql
CREATE TABLE IF NOT EXISTS intent_detection_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  message TEXT,
  detected_intents JSONB,
  confidence_scores JSONB,
  user_role VARCHAR(20),
  response_generated BOOLEAN,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS intent_feedback (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  detection_log_id INTEGER REFERENCES intent_detection_logs(id),
  intent_correct BOOLEAN,
  response_helpful BOOLEAN,
  feedback_text TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Features**:
- Log all intent detections with confidence scores
- Track response generation success
- Store user feedback on intent accuracy
- Analytics endpoints for admin dashboard

**New Endpoints**:
- `POST /api/intents/feedback` - user feedback on detected intent
- `GET /api/admin/intent-analytics` - analytics for admins

### 7. Updated Chat Route Integration

**File**: `backend/src/routes/chat.js`

**Changes**:
- Get user professional role from context/preferences
- Pass role to intent detection
- Check safety triggers after detection
- Log intent detection for analytics
- Return structured response with intent metadata
- Include safety warnings in response if needed

**Response Enhancement**:
```javascript
{
  response: "...",
  intent: {
    name: "stress_decompress",
    confidence: 0.85,
    responsePack: {...}
  },
  safety: {
    triggers: [],
    riskLevel: "low"
  },
  mood: {...}
}
```

### 8. Frontend Integration (Optional)

**Files**: `frontend/src/pages/Chat.js`

**Enhancements**:
- Display detected intent to user (optional)
- Show response component metadata (tool, duration, format)
- Safety warning UI if risk detected
- Feedback button for intent accuracy

## Implementation Order

1. **Phase 1**: Enhanced conversion script + intent-to-response mapping
2. **Phase 2**: Enhanced intent service with role filtering
3. **Phase 3**: Response component integration in AI service
4. **Phase 4**: Safety trigger monitoring
5. **Phase 5**: Analytics & logging
6. **Phase 6**: Frontend enhancements (optional)

## Testing Strategy

- Test conversion script with Excel file
- Test intent detection with various messages and roles
- Test response component integration
- Test safety trigger detection
- Test analytics logging

## Files to Modify

1. `backend/scripts/convertIntentsToScript.js` - Enhanced parsing
2. `backend/src/services/intentService.js` - All improvements
3. `backend/src/services/aiService.js` - Response integration
4. `backend/src/routes/chat.js` - Integration points
5. `backend/src/services/safetyService.js` - New file
6. `database/schema.sql` - New tables
7. `frontend/src/pages/Chat.js` - Optional UI enhancements

## Dependencies

- Existing intent data structure
- OpenAI API for embeddings (optional enhancement)
- Database access for logging
- User context memory system

## Success Criteria

- Intent-to-response mapping works correctly
- Enhanced detection improves accuracy
- Response components are systematically integrated
- Role-based filtering prioritizes relevant intents
- Safety triggers are detected and logged
- Analytics provide actionable insights
- System maintains backward compatibility

## Notes

- All changes should maintain backward compatibility with existing functionality
- Consider performance implications of enhanced detection
- Ensure safety monitoring doesn't create false positives
- Analytics should respect user privacy and data protection requirements

