# Mindn 2.0 - Implementation Plan

## Overview
Mindn 2.0 is an AI companion chat web app for mental health and productivity, featuring persistent context memory, mood-based tool suggestions, and progress tracking.

## Architecture Overview

```
┌─────────────────┐
│   React Frontend │  (User Interface)
└────────┬────────┘
         │
         │ HTTP/WebSocket
         │
┌────────▼────────┐
│  Node.js/Express│  (Backend API)
│     Backend     │
└────────┬────────┘
         │
    ┌────┴────┬──────────┬────────────┐
    │         │          │            │
┌───▼───┐ ┌──▼───┐ ┌───▼───┐ ┌──────▼──────┐
│PostgreSQL│ │ Redis │ │OpenAI API│ │Tool Backend│
│(Database) │ │(Cache)│ │  (AI)   │ │  (400 tools)│
└──────────┘ └───────┘ └─────────┘ └────────────┘
```

## Core Features

### 1. User Context Memory System
- **User Preferences**: Stored in database, updated based on interactions
- **Chat History Summary**: AI-generated summaries stored per user
- **Time Awareness**: Tracks user activity patterns, timezone, preferred activity times

### 2. AI Companion Chat
- Persistent conversation context
- Mood detection from chat messages
- Personalized responses based on user context

### 3. Tool Suggestion System
- Analyzes mood/behavior from chat
- Matches to 400 mental health tools
- Suggests relevant tools at appropriate times
- Sends nudges to complete activities

### 4. Progress Tracking
- Tracks tool usage
- Monitors mood trends over time
- Records activity completion
- Generates insights for dashboard

### 5. Dashboard
- Visual progress charts
- Mood trends
- Tool usage statistics
- Achievement milestones

## Technology Stack

### Frontend
- **React** - UI framework
- **React Router** - Navigation
- **Axios** - API calls
- **Chart.js/Recharts** - Dashboard charts
- **Tailwind CSS** - Styling

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **PostgreSQL** - Main database
- **Redis** - Caching and session storage
- **JWT** - Authentication
- **OpenAI API** - AI chat (or Anthropic Claude)

### Additional Services
- **Backend API** - For accessing 400 mental health tools
- **WebSocket** - Real-time chat (optional)

## Database Schema

### Users Table
- id, email, password_hash, created_at, updated_at

### User Context Memory Table
- id, user_id, preferences (JSON), chat_summary (TEXT), timezone, preferred_times (JSON), updated_at

### Chat Messages Table
- id, user_id, message, response, mood_score, sentiment, timestamp

### Tool Suggestions Table
- id, user_id, tool_id, suggested_at, completed_at, status, relevance_score

### User Progress Table
- id, user_id, date, mood_avg, tools_completed, chat_messages_count, engagement_score

## Implementation Steps

### Phase 1: Project Setup
1. Initialize project structure
2. Set up backend (Node.js/Express)
3. Set up frontend (React)
4. Configure database (PostgreSQL)
5. Set up environment variables

### Phase 2: Authentication & User Management
1. User registration/login
2. JWT token authentication
3. User profile management
4. Context memory initialization

### Phase 3: AI Chat Integration
1. Integrate OpenAI/Claude API
2. Implement chat endpoint
3. Store chat messages
4. Generate chat summaries

### Phase 4: Context Memory System
1. Store/update user preferences
2. Generate and store chat summaries
3. Implement time awareness
4. Context retrieval for AI

### Phase 5: Mood & Behavior Analysis
1. Sentiment analysis from messages
2. Mood scoring system
3. Behavior pattern detection
4. Store mood data

### Phase 6: Tool Suggestion Engine
1. Connect to tool backend API
2. Implement matching algorithm
3. Create suggestion endpoint
4. Nudge system for incomplete activities

### Phase 7: Progress Tracking
1. Track tool completions
2. Calculate engagement metrics
3. Store daily progress
4. Generate insights

### Phase 8: Dashboard
1. Create dashboard page
2. Implement charts and visualizations
3. Display progress metrics
4. Show achievements

### Phase 9: Testing & Deployment
1. Test all features
2. Set up production environment
3. Deploy backend
4. Deploy frontend

## API Endpoints

### Authentication
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

### Chat
- POST /api/chat/message
- GET /api/chat/history
- GET /api/chat/summary

### Context Memory
- GET /api/context
- PUT /api/context/preferences
- GET /api/context/time-awareness

### Tools
- GET /api/tools/suggestions
- POST /api/tools/complete
- GET /api/tools/history

### Progress
- GET /api/progress/dashboard
- GET /api/progress/trends
- GET /api/progress/insights

## Environment Variables

### Backend (.env)
```
PORT=3001
DATABASE_URL=postgresql://user:password@localhost:5432/mindn_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
OPENAI_API_KEY=your-openai-key
TOOL_BACKEND_URL=https://api.mindn.ai/tools
NODE_ENV=development
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:3001/api
```

## Next Steps
1. Review this plan
2. Set up development environment
3. Install dependencies
4. Start with Phase 1 implementation

