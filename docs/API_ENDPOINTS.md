# API Endpoints Documentation

## Authentication Endpoints

### POST /api/auth/register
Register a new user with role and onboarding data.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "individual", // "individual", "manager", "enterprise_admin"
  "onboarding_data": {
    "age": 30,
    "gender": "male",
    "education": "bachelor",
    "experience": "5-10 years",
    "role": "engineer",
    "industry": "technology"
  },
  "consent_given": true // Required for GDPR
}
```

### POST /api/auth/login
Login user and get JWT token.

### GET /api/auth/me
Get current user information including role.

## Compliance Endpoints (GDPR)

### POST /api/compliance/delete-request
Request data deletion (48-hour deletion workflow).

### GET /api/compliance/consent-history
Get user's consent history.

### POST /api/compliance/revoke-consent
Revoke a specific consent.

### GET /api/compliance/consent/:consent_type
Check consent status for a specific type.

## Chat Endpoints

### POST /api/chat/message
Send a text chat message.

**Request Body:**
```json
{
  "message": "Hello, I'm feeling stressed"
}
```

### GET /api/chat/history
Get chat history with pagination.

### GET /api/chat/summary
Get chat summary.

## Audio Chat Endpoints

### POST /api/audio-chat/message
Send an audio message (multipart/form-data with audio file).

**Request:** multipart/form-data
- `audio`: Audio file (webm, mp3, etc.)

**Response:**
```json
{
  "response": "AI text response",
  "response_audio_url": "/api/audio-chat/audio/filename.mp3",
  "mood": {...},
  "transcript": "transcribed text"
}
```

### GET /api/audio-chat/audio/:filename
Get audio response file.

### POST /api/audio-chat/switch-mode
Switch between text and audio mode.

## Recommendations Endpoints

### GET /api/recommendations
Get personalized content recommendations.

**Query Parameters:**
- `limit`: Number of recommendations (default: 10)

### POST /api/recommendations/:content_id/interact
Mark recommendation as viewed/interacted.

**Request Body:**
```json
{
  "status": "viewed" // "viewed", "started", "completed", "dismissed"
}
```

### GET /api/recommendations/micro-habits
Get micro-habit suggestions.

## Favorites Endpoints

### POST /api/favorites
Add item to favorites.

**Request Body:**
```json
{
  "content_type": "program",
  "content_id": 123
}
```

### DELETE /api/favorites/:content_type/:content_id
Remove item from favorites.

### GET /api/favorites
Get user's favorites.

**Query Parameters:**
- `content_type`: Filter by content type (optional)

### GET /api/favorites/check/:content_type/:content_id
Check if item is favorited.

## Calendar/Scheduling Endpoints

### POST /api/calendar/schedule
Schedule an item (assessment, program, masterclass).

**Request Body:**
```json
{
  "content_type": "assessment",
  "content_id": 123,
  "scheduled_at": "2024-12-15T10:00:00Z",
  "reminder_minutes": 15
}
```

### PUT /api/calendar/reschedule/:scheduled_item_id
Reschedule an item.

### DELETE /api/calendar/cancel/:scheduled_item_id
Cancel a scheduled item.

### GET /api/calendar/scheduled
Get user's scheduled items.

**Query Parameters:**
- `start_date`: Filter start date
- `end_date`: Filter end date

### GET /api/calendar/events
Get calendar events.

### POST /api/calendar/complete/:scheduled_item_id
Mark scheduled item as completed.

## Assessment Endpoints

### GET /api/assessments
Get available assessments.

### POST /api/assessments/:assessment_id/start
Start an assessment.

**Response:**
```json
{
  "assessment_id": 1,
  "response_id": 123,
  "current_question": {...},
  "question_index": 0,
  "total_questions": 10
}
```

### POST /api/assessments/answer
Submit answer to assessment question.

**Request Body:**
```json
{
  "response_id": 123,
  "question_index": 0,
  "answer": "My answer"
}
```

**For audio assessments:** Include `audio` file in multipart/form-data.

### GET /api/assessments/results/:response_id
Get assessment results.

### GET /api/assessments/history
Get user's assessment history.

## Manager Endpoints

### GET /api/manager/teams
Get manager's teams.

### POST /api/manager/teams
Create a new team.

**Request Body:**
```json
{
  "team_name": "Engineering Team",
  "organization_id": 1 // Optional
}
```

### POST /api/manager/teams/:team_id/members/upload
Upload team members via CSV/Excel file.

**Request:** multipart/form-data
- `file`: CSV/Excel file with email and name columns

### GET /api/manager/teams/:team_id/members
Get team members.

### POST /api/manager/assign-module
Assign module to team members.

**Request Body:**
```json
{
  "assignee_ids": [1, 2, 3],
  "content_type": "program",
  "content_id": 123,
  "due_date": "2024-12-31T23:59:59Z" // Optional
}
```

### GET /api/manager/teams/:team_id/insights
Get aggregated team insights (anonymized).

## Admin Endpoints

### GET /api/admin/metrics
Get platform-wide metrics.

**Query Parameters:**
- `start_date`: Filter start date
- `end_date`: Filter end date

### GET /api/admin/usage/location
Get usage by location.

### GET /api/admin/usage/role
Get usage by role.

### GET /api/admin/assessments/completion-rates
Get assessment completion rates.

### GET /api/admin/content/attendance
Get program/masterclass attendance.

### GET /api/admin/query
Query data by custom parameters.

**Query Parameters:**
- `role`: Filter by user role
- `start_date`: Filter start date
- `metric`: Metric to query

### GET /api/admin/licenses
Get license information.

### GET /api/admin/users
Get user management data.

**Query Parameters:**
- `role`: Filter by role
- `organization_id`: Filter by organization
- `limit`: Results limit
- `offset`: Results offset

### POST /api/admin/users/invite
Send user invitation.

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "role": "individual",
  "organization_id": 1 // Optional
}
```

### GET /api/admin/audit-logs
Get audit logs.

**Query Parameters:**
- `user_id`: Filter by user
- `action`: Filter by action
- `resource_type`: Filter by resource type
- `start_date`: Filter start date
- `end_date`: Filter end date
- `limit`: Results limit

### GET /api/admin/audit-summary
Get audit summary statistics.

## Audit Endpoints

### GET /api/audit/my-logs
Get user's own audit logs.

## Tools Endpoints (Existing)

### GET /api/tools/suggestions
Get tool suggestions based on mood.

### POST /api/tools/complete
Mark tool as completed.

### GET /api/tools/history
Get tool usage history.

## Progress Endpoints (Existing)

### GET /api/progress/dashboard
Get progress dashboard data.

### GET /api/progress/trends
Get progress trends.

## Notifications Endpoints (Existing)

### GET /api/notifications/unread
Get unread notifications.

### GET /api/notifications/preferences
Get notification preferences.

### PUT /api/notifications/preferences
Update notification preferences.

