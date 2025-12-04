# Mindn 2.0 - Integration Guide

## Overview
This guide explains how to integrate Mindn 2.0 with your existing systems, particularly the 400+ mental health tools backend.

## Key Integrations Required

### 1. Tool Backend API Integration

#### Endpoint Configuration
Update `backend/.env`:
```env
TOOL_BACKEND_URL=https://api.mindn.ai/tools
TOOL_API_KEY=your-api-key-here  # If authentication required
```

#### Expected API Format

**Tool Suggestion Request:**
```json
POST /tools/suggest
{
  "mood_score": 6.5,
  "sentiment": "neutral",
  "emotions": ["anxious", "stressed"],
  "user_preferences": {
    "preferred_activities": ["meditation", "breathing"],
    "time_preference": "morning"
  },
  "time_of_day": 14,
  "timezone": "UTC"
}
```

**Expected Response:**
```json
{
  "tools": [
    {
      "id": "tool-123",
      "name": "Deep Breathing Exercise",
      "category": "relaxation",
      "description": "5-minute guided breathing exercise",
      "estimated_time": 5,
      "priority": "high",
      "metadata": {
        "difficulty": "beginner",
        "tags": ["anxiety", "stress", "quick"]
      }
    }
  ]
}
```

#### Implementation Location
- Service: `backend/src/services/toolService.js`
- Function: `getToolSuggestions()`
- Current: Falls back to mock suggestions if API unavailable

### 2. Cascaded Memory System Integration

#### How It Works
The memory system uses 6 layers (inspired by Kindroid):
1. **Backstory** - AI personality (always active)
2. **Key Memories** - Critical user info (always remembered)
3. **Preferences** - User settings
4. **Chat Summary** - Recent conversation summary
5. **Journal Entries** - Keyword-triggered memories
6. **AI Memories** - Auto-generated from conversations

#### Memory Retrieval
Memories are selectively retrieved based on:
- Conversation keywords
- Importance scores
- Recent access patterns

This reduces token usage while maintaining context.

### 3. Proactive Mode Integration

#### Setup Scheduled Task
Proactive messages can be sent via scheduled task (cron job):

```javascript
// Example: Run every hour
const proactiveService = require('./src/services/proactiveService');

setInterval(async () => {
  const messages = await proactiveService.getPendingProactiveMessages();
  // Send messages via push notifications, email, or in-app notifications
  for (const msg of messages) {
    // Your notification system here
    console.log(`Proactive message for user ${msg.userId}: ${msg.message}`);
  }
}, 60 * 60 * 1000); // Every hour
```

#### Types of Proactive Messages
- **Welcome** - New user greeting
- **Tool Nudge** - Reminder about incomplete tools
- **Check-in** - Low mood check-in
- **Reconnect** - Reconnect with inactive users
- **Time-Based** - Activity suggestions based on preferred times

### 4. Mood Analysis Integration

#### How It Works
- Every chat message is analyzed for sentiment and mood
- Mood scores (1-10) are stored with each message
- Recent mood trends influence tool suggestions

#### Mood Data Structure
```json
{
  "sentiment": "positive" | "neutral" | "negative",
  "mood_score": 6.5,  // 1-10
  "emotions": ["anxious", "hopeful"],
  "needs_help": false
}
```

### 5. Progress Tracking Integration

#### Data Collected
- Daily mood averages
- Tool completion rates
- Chat message counts
- Engagement scores

#### Dashboard Data
Endpoint: `GET /api/progress/dashboard`

Returns:
- Progress data for last N days
- Overall statistics
- Mood trends
- Tool completion stats

### 6. Frontend Integration Points

#### Required API Calls

**Authentication:**
```javascript
POST /api/auth/register
POST /api/auth/login
GET /api/auth/me
```

**Chat:**
```javascript
POST /api/chat/message
GET /api/chat/history
GET /api/chat/summary
```

**Memory Management:**
```javascript
GET /api/memory/layers
PUT /api/memory/backstory
PUT /api/memory/key-memories
POST /api/memory/journal
```

**Tools:**
```javascript
GET /api/tools/suggestions
POST /api/tools/complete
GET /api/tools/history
```

**Progress:**
```javascript
GET /api/progress/dashboard
GET /api/progress/trends
GET /api/progress/insights
```

## Step-by-Step Integration

### Step 1: Database Setup
1. Create PostgreSQL database: `CREATE DATABASE mindn_db;`
2. Run schema: `psql -d mindn_db -f database/schema.sql`
3. Verify tables created

### Step 2: Backend Configuration
1. Copy `backend/.env.example` to `backend/.env`
2. Fill in:
   - Database connection string
   - JWT secret
   - OpenAI API key
   - Tool backend URL and API key
3. Install dependencies: `cd backend && npm install`
4. Test connection: `npm run dev`

### Step 3: Tool Backend Integration
1. Get API credentials from tool backend
2. Update `TOOL_BACKEND_URL` and `TOOL_API_KEY` in `.env`
3. Test tool suggestions endpoint
4. Verify tool completion tracking

### Step 4: Frontend Setup
1. Copy `frontend/.env.example` to `frontend/.env`
2. Set `REACT_APP_API_URL` to backend URL
3. Install dependencies: `cd frontend && npm install`
4. Start frontend: `npm start`

### Step 5: Testing
1. Register a test user
2. Send chat messages
3. Verify mood analysis
4. Check tool suggestions
5. Test memory system
6. Verify progress tracking

## Customization Points

### 1. AI Personality
Update backstory via API or database:
```sql
UPDATE user_context_memory 
SET ai_backstory = 'Your custom backstory here'
WHERE user_id = 1;
```

### 2. Proactive Message Frequency
Adjust in `proactiveService.js`:
- Minimum hours between messages
- Trigger conditions
- Message types

### 3. Memory Generation Frequency
Currently generates every 10 messages. Change in `chat.js`:
```javascript
if (messageCount % 10 === 0) { // Change 10 to desired frequency
```

### 4. Tool Suggestion Logic
Customize in `toolService.js`:
- Mood thresholds
- Time-based suggestions
- Preference matching

## Troubleshooting

### Tool Backend Not Responding
- Check `TOOL_BACKEND_URL` in `.env`
- Verify API key if required
- System falls back to mock suggestions

### Memory Not Being Retrieved
- Check keywords in journal entries
- Verify importance scores in AI memories
- Review conversation context

### Proactive Messages Not Sending
- Verify `proactive_enabled` is true
- Check last proactive message timestamp
- Ensure scheduled task is running

### Mood Analysis Failing
- Check OpenAI API key
- Verify API quota
- System falls back to neutral mood

## Security Considerations

1. **JWT Tokens**: Use strong secret, rotate regularly
2. **API Keys**: Store in environment variables, never commit
3. **Database**: Use connection pooling, parameterized queries
4. **CORS**: Configure properly for production
5. **Rate Limiting**: Implement for production use

## Performance Optimization

1. **Memory Caching**: Consider Redis for frequently accessed memories
2. **Database Indexes**: Already included in schema
3. **API Rate Limits**: Monitor OpenAI API usage
4. **Selective Recall**: Only retrieves relevant memories

## Next Steps

1. Review API documentation in `docs/API.md`
2. Test all endpoints with Postman/Thunder Client
3. Integrate frontend components
4. Set up production environment
5. Configure monitoring and logging

## Support

For questions or issues:
- Review `docs/setup/SETUP_GUIDE.md` for setup help
- Check `docs/PROJECT_PLAN.md` for architecture overview
- See `docs/KINDROID_INTEGRATIONS.md` for feature details

