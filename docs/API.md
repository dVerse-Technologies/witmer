# Mindn 2.0 API Documentation

## Base URL
```
http://localhost:3001/api
```

## Authentication
Most endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Authentication Endpoints

### Register User
```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "email": "user@example.com"
  }
}
```

### Login
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "email": "user@example.com"
  }
}
```

### Get Current User
```http
GET /api/auth/me
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## Chat Endpoints

### Send Chat Message
```http
POST /api/chat/message
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "message": "I'm feeling stressed today"
}
```

**Response:**
```json
{
  "response": "I'm sorry to hear you're feeling stressed...",
  "mood": {
    "sentiment": "negative",
    "mood_score": 4.5,
    "emotions": ["stressed", "anxious"],
    "needs_help": true
  },
  "message": {
    "id": 123,
    "message": "I'm feeling stressed today",
    "response": "...",
    "mood_score": 4.5,
    "sentiment": "negative",
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
}
```

### Get Chat History
```http
GET /api/chat/history?limit=50&offset=0
```
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `limit` (optional): Number of messages to return (default: 50)
- `offset` (optional): Offset for pagination (default: 0)

**Response:**
```json
{
  "messages": [
    {
      "id": 123,
      "message": "Hello",
      "response": "Hi there!",
      "mood_score": 7.0,
      "sentiment": "positive",
      "timestamp": "2024-01-01T12:00:00.000Z"
    }
  ],
  "total": 1
}
```

### Get Chat Summary
```http
GET /api/chat/summary
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "summary": "Recent conversations focused on work stress and anxiety management..."
}
```

---

## Memory Endpoints (Cascaded Memory System)

### Get All Memory Layers
```http
GET /api/memory/layers
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "layers": {
    "backstory": "You are Mindn, a compassionate AI...",
    "keyMemories": "User prefers morning meditation...",
    "preferences": {
      "preferred_activities": ["meditation", "breathing"]
    },
    "chatSummary": "Recent conversations about...",
    "journalEntries": [
      {
        "id": 1,
        "title": "Work Goals",
        "content": "Focus on work-life balance",
        "keywords": ["work", "goals"],
        "category": "work",
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "aiGeneratedMemories": [
      {
        "id": 1,
        "memory_text": "User mentioned they prefer morning routines",
        "importance_score": 0.8,
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Get AI Backstory (Read-Only)
```http
GET /api/memory/backstory
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "backstory": "You are Mindn, a professional AI mental health and productivity mentor..."
}
```

**Note**: Unlike Kindroid, users cannot modify the AI's backstory. Mindn 2.0 maintains a fixed professional mentoring personality that cannot be customized.

### Update Key Memories
```http
PUT /api/memory/key-memories
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "memories": "User prefers morning meditation. Works in tech industry."
}
```

**Response:**
```json
{
  "message": "Key memories updated successfully"
}
```

### Add Journal Entry
```http
POST /api/memory/journal
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "title": "Work Goals",
  "content": "Focus on work-life balance this month",
  "keywords": ["work", "goals", "balance"],
  "category": "work"
}
```

**Response:**
```json
{
  "message": "Journal entry added",
  "entry": {
    "id": 1,
    "title": "Work Goals",
    "content": "...",
    "keywords": ["work", "goals"],
    "category": "work",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### Get Journal Entries
```http
GET /api/memory/journal?category=work&limit=20
```
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `category` (optional): Filter by category
- `limit` (optional): Number of entries (default: 20)

**Response:**
```json
{
  "entries": [
    {
      "id": 1,
      "title": "Work Goals",
      "content": "...",
      "keywords": ["work"],
      "category": "work",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Delete AI Memory
```http
DELETE /api/memory/ai-memory/:id
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "message": "Memory deleted successfully"
}
```

### Toggle Proactive Mode
```http
PUT /api/memory/proactive
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "enabled": true
}
```

**Response:**
```json
{
  "message": "Proactive mode enabled"
}
```

---

## Context Endpoints

### Get User Context
```http
GET /api/context
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "context": {
    "id": 1,
    "user_id": 1,
    "ai_backstory": "...",
    "key_memories": "...",
    "preferences": {},
    "chat_summary": "...",
    "timezone": "UTC",
    "preferred_times": {},
    "proactive_enabled": true
  }
}
```

### Update Preferences
```http
PUT /api/context/preferences
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "preferences": {
    "preferred_activities": ["meditation"],
    "notification_time": "09:00"
  }
}
```

**Response:**
```json
{
  "message": "Preferences updated successfully",
  "preferences": {
    "preferred_activities": ["meditation"],
    "notification_time": "09:00"
  }
}
```

### Update Time Awareness
```http
PUT /api/context/time-awareness
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "timezone": "America/New_York",
  "preferred_times": {
    "9": "morning_meditation",
    "14": "afternoon_break"
  }
}
```

**Response:**
```json
{
  "message": "Time awareness updated successfully"
}
```

---

## Tool Endpoints

### Get Tool Suggestions
```http
GET /api/tools/suggestions
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "suggestions": [
    {
      "id": "tool-123",
      "name": "Deep Breathing Exercise",
      "category": "relaxation",
      "description": "5-minute guided breathing exercise",
      "estimated_time": 5,
      "priority": "high"
    }
  ],
  "mood_context": {
    "avg_mood": 6.5,
    "most_common_sentiment": "neutral"
  }
}
```

### Complete Tool
```http
POST /api/tools/complete
```
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "tool_id": "tool-123",
  "completion_data": {
    "duration": 5,
    "rating": 4
  }
}
```

**Response:**
```json
{
  "message": "Tool marked as completed"
}
```

### Get Tool History
```http
GET /api/tools/history?limit=50
```
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `limit` (optional): Number of records (default: 50)

**Response:**
```json
{
  "history": [
    {
      "tool_id": "tool-123",
      "suggested_at": "2024-01-01T12:00:00.000Z",
      "completed_at": "2024-01-01T12:05:00.000Z",
      "status": "completed",
      "relevance_score": 0.9
    }
  ]
}
```

---

## Progress Endpoints

### Get Dashboard Data
```http
GET /api/progress/dashboard?days=30
```
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `days` (optional): Number of days to include (default: 30)

**Response:**
```json
{
  "progress_data": [
    {
      "date": "2024-01-01",
      "mood_avg": 6.5,
      "tools_completed": 2,
      "chat_messages_count": 5,
      "engagement_score": 0.75
    }
  ],
  "statistics": {
    "average_mood": 6.5,
    "total_tools_completed": 20,
    "total_messages": 100,
    "average_engagement": 0.75
  },
  "mood_trend": [
    {
      "date": "2024-01-01",
      "avg_mood": 6.5
    }
  ],
  "tool_stats": {
    "completed": 15,
    "pending": 5,
    "total": 20
  }
}
```

### Get Progress Trends
```http
GET /api/progress/trends?days=30
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "mood_trend": [
    {
      "date": "2024-01-01",
      "avg_mood": 6.5
    }
  ],
  "tool_completion_trend": [
    {
      "date": "2024-01-01",
      "count": 2
    }
  ],
  "engagement_trend": [
    {
      "date": "2024-01-01",
      "engagement_score": 0.75
    }
  ]
}
```

### Get Insights
```http
GET /api/progress/insights?days=30
```
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "insights": [
    {
      "type": "positive",
      "title": "Mood Improvement",
      "message": "Your mood has improved by 1.5 points over the past 30 days!"
    },
    {
      "type": "positive",
      "title": "High Engagement",
      "message": "You've completed 75% of suggested tools. Great job!"
    }
  ]
}
```

---

## Error Responses

All endpoints may return the following error formats:

### 400 Bad Request
```json
{
  "error": "Invalid request data",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "error": "Access token required"
}
```

### 403 Forbidden
```json
{
  "error": "Invalid token"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

---

## Rate Limiting
(To be implemented in production)

## WebSocket Support
(Optional - for real-time chat)

## Notes
- All timestamps are in ISO 8601 format (UTC)
- Mood scores range from 1-10
- Importance scores range from 0-1
- All text fields have character limits as specified in the schema

