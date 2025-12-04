# EA Features - Comprehensive Testing Guide

## Prerequisites

1. **Database Setup**
   ```bash
   # Run the updated schema
   psql -U your_user -d your_database -f database/schema.sql
   ```

2. **Backend Server**
   ```bash
   cd backend
   npm install
   npm start
   # Server should run on http://localhost:3001
   ```

3. **Test Tools**
   - Postman or curl
   - Browser for frontend testing
   - Database client (pgAdmin, DBeaver, or psql)

4. **Test User Accounts**
   - Create at least 2 test users (one individual, one manager)
   - Note their user IDs and tokens

---

## Phase 1: Dynamic Profile Engine

### Test 1.1: Demographic Data Capture

**Step 1: Register User with Demographic Data**
```bash
POST http://localhost:3001/api/auth/register
Content-Type: application/json

{
  "email": "testuser1@example.com",
  "password": "password123",
  "role": "individual",
  "onboarding_data": {
    "role": "SALES",
    "experience": "5 years",
    "industry": "Technology"
  },
  "age": 30,
  "location": "San Francisco, USA",
  "cultural_background": "Asian",
  "gender": "male",
  "consent_given": true
}
```

**Expected Result:**
- Status: 201 Created
- Response includes token and user object
- Check database: `users` table should have demographic fields populated

**Step 2: Verify Demographic Data**
```bash
GET http://localhost:3001/api/auth/me
Authorization: Bearer <token_from_step1>
```

**Expected Result:**
- Response includes `demographics` object with age, location, cultural_background, gender

**Step 3: Database Verification**
```sql
SELECT id, email, age, location, cultural_background, gender 
FROM users 
WHERE email = 'testuser1@example.com';
```

**Expected Result:**
- All demographic fields should be populated

---

### Test 1.2: Activity Templates System

**Step 1: Save Activity Template**
```bash
POST http://localhost:3001/api/templates
Authorization: Bearer <token>
Content-Type: application/json

{
  "role": "SALES",
  "problem_type": "deadline_stress",
  "zone_mapping": {
    "Focus Zone": ["time_management_tool"],
    "Resilience Zone": ["stress_relief_activity"]
  },
  "tool_sequence": [
    {"tool_id": "tool_123", "order": 1},
    {"tool_id": "tool_456", "order": 2}
  ],
  "outcome_metrics": {
    "resolved": true,
    "time_to_resolve": 14,
    "satisfaction": 8
  }
}
```

**Expected Result:**
- Status: 201 Created
- Response includes template with success_rate calculated (should be 100% for resolved=true)
- Template ID returned

**Step 2: Get Template Suggestions**
```bash
GET http://localhost:3001/api/templates/suggestions?role=SALES&problem_type=deadline_stress
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns matching templates sorted by success_rate (descending)
- Templates include zone_mapping, tool_sequence, outcome_metrics
- If no exact match, returns role-only matches

**Step 3: Update Template with Outcome**
```bash
PUT http://localhost:3001/api/templates/<template_id>/outcome
Authorization: Bearer <token>
Content-Type: application/json

{
  "resolved": true,
  "outcome_metrics": {
    "time_to_resolve": 10,
    "satisfaction": 9
  }
}
```

**Expected Result:**
- Status: 200 OK
- success_rate recalculated
- usage_count incremented
- Returns updated success_rate and usage_count

**Step 4: Get Template by ID**
```bash
GET http://localhost:3001/api/templates/<template_id>
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns complete template with all fields
- JSONB fields properly parsed

---

### Test 1.3: Profile Validation & Quarterly Check-ins

**Step 1: Schedule Quarterly Validation**
```bash
POST http://localhost:3001/api/profile/validation/schedule
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Creates validation record with questions array
- next_validation_due set to 3 months from now
- validation_type = 'quarterly'

**Step 2: Check if Validation Needed**
```bash
GET http://localhost:3001/api/profile/validation/check
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns validation object if due (validated_at IS NULL and next_validation_due <= NOW())
- Or returns `needs_validation: false` if none due
- Includes questions array

**Step 3: Submit Validation Responses**
```bash
POST http://localhost:3001/api/profile/validation
Authorization: Bearer <token>
Content-Type: application/json

{
  "validation_id": <validation_id>,
  "responses": {
    "growth_mindset": 8,
    "recommendations_fit": true,
    "profile_accuracy": 9,
    "changes_needed": "Switched to new role"
  }
}
```

**Expected Result:**
- Status: 200 OK
- Validation marked as completed (validated_at set)
- If profile_accuracy < 5, key_memories updated with review flag
- Returns next_validation_due date

**Step 4: Test Role Transition**
```bash
PUT http://localhost:3001/api/profile/role-transition
Authorization: Bearer <token>
Content-Type: application/json

{
  "new_role": "MANAGER"
}
```

**Expected Result:**
- Status: 200 OK
- Creates role_transition validation with specific questions
- Recalibrates role weights in user preferences
- Updates onboarding_data with new role
- Returns validation object with questions

**Step 5: Database Verification**
```sql
SELECT * FROM profile_validations 
WHERE user_id = <user_id> 
ORDER BY created_at DESC;
```

**Expected Result:**
- Should see quarterly and role_transition validations
- Questions and responses stored as JSONB

---

### Test 1.4: Gamification Engine

**Step 1: Update Streak**
```bash
POST http://localhost:3001/api/gamification/streaks/update
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns updated streak_count
- last_activity_date set to today
- Awards badge automatically if streak reaches 7, 30, or 100 days
- Returns is_new_streak boolean

**Step 2: Get User Badges**
```bash
GET http://localhost:3001/api/gamification/badges
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns array of badges earned
- Includes badge_type, badge_name, earned_at
- Ordered by earned_at DESC

**Step 3: Get Streak Info**
```bash
GET http://localhost:3001/api/gamification/streaks
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns streak_count and last_activity_date
- If no streak, returns streak_count: 0

**Step 4: Check Profile Completion**
```bash
GET http://localhost:3001/api/gamification/profile-completion
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns completion_percentage (0-100)
- Returns completed_fields and total_fields
- Awards badges if completion >= 50% (profile_partial) or 100% (profile_complete)
- Returns badges_awarded array

**Step 5: Test Streak Continuity**
- Update streak on Day 1
- Update streak on Day 2 (should increment)
- Skip Day 3
- Update streak on Day 4 (should reset to 1)

**Step 6: Database Verification**
```sql
SELECT * FROM user_badges WHERE user_id = <user_id>;
SELECT streak_count, last_activity_date FROM user_context_memory WHERE user_id = <user_id>;
```

---

### Test 1.5: Privacy-Preserving Similarity Matching

**Step 1: Get Similarity Insights via Recommendations**
```bash
GET http://localhost:3001/api/recommendations
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Recommendations include similarity insights
- Data is anonymized (no user IDs exposed)
- Shows aggregated statistics

**Step 2: Verify Anonymization**
- Check response structure
- Ensure no direct user IDs are returned
- Only aggregated statistics shown
- anonymized: true flag present

**Step 3: Database Verification**
```sql
-- Verify queries don't expose individual user data
-- Check similarityService.js queries use aggregation
```

---

## Phase 2: Problem Understanding

### Test 2.1: SCAMPER Interactive Flow

**Step 1: Start SCAMPER Session**
```bash
POST http://localhost:3001/api/problem-decomposition/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "problem": "I'm struggling to meet sales deadlines",
  "framework": "SCAMPER"
}
```

**Expected Result:**
- Status: 201 Created
- Returns session_id and first question
- Progress shows "SCAMPER - Question 1 of 7"
- Questions array includes 7 SCAMPER questions (S, C, A, M, P, E, R)
- status = 'in_progress'

**Step 2: Get Next Question**
```bash
GET http://localhost:3001/api/problem-decomposition/<session_id>/next-question
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns current question with guidance
- Shows progress (e.g., "Question 2 of 7")
- Includes question object with step, letter, category, question, guidance

**Step 3: Submit Answer**
```bash
POST http://localhost:3001/api/problem-decomposition/<session_id>/answer
Authorization: Bearer <token>
Content-Type: application/json

{
  "answer": "I could substitute my current time management approach with a more structured system"
}
```

**Expected Result:**
- Status: 200 OK
- Moves to next step (current_step incremented)
- Stores answer in answers JSONB
- Returns is_complete: false (unless last question)
- Returns next_question object

**Step 4: Complete All Questions**
- Repeat Step 3 for all 7 SCAMPER questions:
  - Question 1 (S - Substitute)
  - Question 2 (C - Combine)
  - Question 3 (A - Adapt)
  - Question 4 (M - Modify)
  - Question 5 (P - Put to another use)
  - Question 6 (E - Eliminate)
  - Question 7 (R - Reverse)
- After 7th answer, should return `is_complete: true`
- Returns decomposition_result with sub-parts

**Step 5: Get Decomposition Result**
```bash
GET http://localhost:3001/api/problem-decomposition/<session_id>/result
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns structured breakdown with 3-5 sub-parts
- Each sub-part has name, objective, insights
- Generated using AI from all answers

**Step 6: Database Verification**
```sql
SELECT * FROM problem_decomposition_sessions 
WHERE id = <session_id>;
```

**Expected Result:**
- status = 'completed'
- answers JSONB contains all 7 answers
- decomposition_result contains structured breakdown

---

### Test 2.2: 5 Whys Interactive Flow

**Step 1: Start 5 Whys Session**
```bash
POST http://localhost:3001/api/problem-decomposition/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "problem": "My team is not meeting project deadlines",
  "framework": "5_WHYS"
}
```

**Expected Result:**
- Status: 201 Created
- Returns session with 5 questions
- total_steps = 5

**Step 2-6: Answer Each Why**
- Submit 5 answers sequentially
- Each answer should probe deeper into root cause
- After 5th answer, decomposition completes automatically

**Expected Result:**
- Same flow as SCAMPER but with 5 questions
- Final result shows root cause analysis
- decomposition_result identifies root cause

---

### Test 2.3: Mind-Map Visualization

**Step 1: Get Decomposition Result**
```bash
GET http://localhost:3001/api/problem-decomposition/<completed_session_id>/result
Authorization: Bearer <token>
```

**Step 2: Format for Visualization**
- Use `mindMapService.formatForVisualization()` in frontend
- Or call recommendation service with problem_breakdown

**Expected Result:**
- Returns nodes and edges structure
- Root node (problem) + sub-part nodes
- Edges connect root to each sub-part
- Ready for React Flow or D3.js rendering

**Step 3: Test Visualization Data Structure**
```javascript
// Expected structure:
{
  nodes: [
    { id: 'root', label: 'Problem', type: 'root', level: 0 },
    { id: 'subpart-1', label: 'Sub-part 1', type: 'subpart', level: 1, data: {...} },
    ...
  ],
  edges: [
    { id: 'edge-root-subpart-1', source: 'root', target: 'subpart-1' },
    ...
  ],
  root: { id: 'root', ... }
}
```

---

### Test 2.4: Pattern Matching & Similarity Search

**Step 1: Generate Reassuring Insights**
```bash
# This is typically called internally during problem decomposition
# Test via chat endpoint with problem description
POST http://localhost:3001/api/chat
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "I'm struggling with deadline stress"
}
```

**Expected Result:**
- Response includes reassuring insights
- Shows similar problems and success rates
- Anonymized statistics displayed
- Includes insights array with:
  - similar_problem insights
  - success_pattern insights
  - similarity insights

**Step 2: Database Verification**
```sql
-- Check that similar problems are found
SELECT COUNT(*) FROM problem_decomposition_sessions 
WHERE original_problem ILIKE '%deadline%';
```

---

## Phase 3: Tool Stack Architect

### Test 3.1: Recommendation Table Format

**Step 1: Get Recommendations in Table Format**
```bash
POST http://localhost:3001/api/recommendations/table-format
Authorization: Bearer <token>
Content-Type: application/json

{
  "problem_breakdown": {
    "sub_parts": [
      {"name": "Time Management", "objective": "Improve scheduling"},
      {"name": "Stress Relief", "objective": "Reduce anxiety"}
    ]
  },
  "problem_type": "deadline_stress",
  "role": "SALES"
}
```

**Expected Result:**
- Status: 200 OK
- Returns recommendations_table array
- Each item has columns:
  - problem_subpart
  - user_objective
  - zone (from activity mapping)
  - tool
  - how_it_helps
  - similar_user_stats
  - link_access
  - relevance_score

**Step 2: Test Copy/Share/Download (Frontend)**
- Copy: Copy table data to clipboard
- Share: Generate shareable link with encoded data
- Download: Export as CSV/PDF

**Step 3: Verify Activity Mapping Integration**
- Zone column should be populated from activity mapping
- Tools matched to zones based on problem_type

---

### Test 3.2: Activity Mapping Integration

**Step 1: Verify Activity Mapping Used**
```bash
POST http://localhost:3001/api/recommendations/table-format
Authorization: Bearer <token>
Content-Type: application/json

{
  "problem_type": "deadline_stress",
  "role": "SALES"
}
```

**Expected Result:**
- Zone column populated from activity mapping
- Tools matched to zones based on problem type
- Uses `clientDataService.getActivitiesForProblem()`
- Falls back to default if no mapping found

**Step 2: Database Verification**
```sql
-- Check activity mapping data exists
SELECT * FROM ... -- Check client data files
```

---

### Test 3.3: Masterclass Display Rules

**Step 1: Create Scheduled Masterclass**
```sql
INSERT INTO content (content_type, title, description, status, scheduled_at)
VALUES ('masterclass', 'Time Management Masterclass', 'Learn time management', 'scheduled', '2025-02-15 10:00:00');
```

**Step 2: Create Unscheduled Masterclass**
```sql
INSERT INTO content (content_type, title, description, status)
VALUES ('masterclass', 'Future Masterclass', 'Not scheduled yet', 'draft');
```

**Step 3: Get Masterclass Suggestions**
```bash
GET http://localhost:3001/api/masterclasses/suggestions?problem_type=deadline_stress
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Only returns masterclasses with `status='scheduled'` and `scheduled_at >= NOW()`
- Unscheduled masterclass should NOT appear
- If none scheduled, returns `ask_notification: true`

**Step 4: Request Notification**
```bash
POST http://localhost:3001/api/masterclasses/notify-request
Authorization: Bearer <token>
Content-Type: application/json

{
  "masterclass_type": "time_management"
}
```

**Expected Result:**
- Status: 200 OK
- Stores notification preference in user_context_memory.preferences
- Returns success message

**Step 5: Verify Notification Preference Stored**
```sql
SELECT preferences FROM user_context_memory WHERE user_id = <user_id>;
```

**Expected Result:**
- preferences JSONB contains masterclass_notifications object

---

### Test 3.4: Preference Polling System

**Step 1: Poll Tool Preference**
```bash
POST http://localhost:3001/api/preferences/poll
Authorization: Bearer <token>
Content-Type: application/json

{
  "preference_type": "tool_format",
  "value": "quick_digital"
}
```

**Expected Result:**
- Status: 200 OK
- Preference stored in user_context_memory.preferences
- Returns confirmation

**Step 2: Get User Preferences**
```bash
GET http://localhost:3001/api/preferences
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns all user preferences object
- Includes tool_format preference

**Step 3: Test Multiple Preferences**
- Store different preference types
- Verify all are stored and retrieved

---

### Test 3.5: Team Activity Handling

**Step 1: Create Team (if not exists)**
```sql
-- Create team
INSERT INTO teams (name, manager_id) 
VALUES ('Sales Team', <manager_user_id>) 
RETURNING id;

-- Add team members
INSERT INTO team_members (team_id, user_id) 
VALUES (<team_id>, <member1_user_id>),
       (<team_id>, <member2_user_id>);
```

**Step 2: Invite Team to Problem**
```bash
POST http://localhost:3001/api/team-activity/invite
Authorization: Bearer <manager_token>
Content-Type: application/json

{
  "team_id": <team_id>,
  "problem_id": <problem_decomposition_session_id>,
  "email_list": ["member1@example.com", "member2@example.com"]
}
```

**Expected Result:**
- Status: 200 OK
- Creates invitation record in team_problem_invitations
- Returns team_members_count and emails_sent
- Only manager can invite (403 if not manager)

**Step 3: Get Anonymized Team Insights**
```bash
GET http://localhost:3001/api/team-activity/<team_id>/insights?problem_type=deadline_stress
Authorization: Bearer <manager_token>
```

**Expected Result:**
- Status: 200 OK
- Returns anonymized statistics:
  - team_size
  - members_with_similar_problems
  - average_mood
  - total_problem_sessions
  - anonymized: true
- No individual user IDs exposed

**Step 4: Get Team Risk Flags**
```bash
GET http://localhost:3001/api/team-activity/<team_id>/risks?problem_type=deadline_stress
Authorization: Bearer <manager_token>
```

**Expected Result:**
- Status: 200 OK
- Returns risk flags array
- Example: diverse_traits warning for large teams

**Step 5: Test Authorization**
- Try accessing team insights as non-manager
- Should return 403 Forbidden

---

### Test 3.6: Follow-Along Plans

**Step 1: Create Follow-Along Plan**
```bash
POST http://localhost:3001/api/programs/create-plan
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "First-Time Leader Foundation",
  "tools": [
    {"id": "tool_1", "name": "Leadership Assessment"},
    {"id": "tool_2", "name": "Communication Workshop"},
    {"id": "tool_3", "name": "Feedback Practice"},
    {"id": "tool_4", "name": "Delegation Exercise"},
    {"id": "tool_5", "name": "Conflict Resolution"}
  ],
  "duration_weeks": 4
}
```

**Expected Result:**
- Status: 201 Created
- Creates program with 4-week schedule
- Each week has theme:
  - Week 1: Foundation & Clarity
  - Week 2: Deep Dive & Ideation
  - Week 3: Team Alignment
  - Week 4: Consolidation & Resilience
- Tools distributed across weeks
- Each day has assigned tool

**Step 2: Get Program Schedule**
```bash
GET http://localhost:3001/api/programs/<program_id>/schedule
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns complete program structure
- schedule array with weeks
- Each week has days array
- Each day has day number, tool, activity

**Step 3: Test Different Durations**
- Create 1-week program
- Create 2-week program
- Create 3-week program
- Verify tools distributed correctly

---

## Phase 4: Execution Concierge

### Test 4.1: Pause Detection System

**Step 1: Start Activity Tracking**
```bash
POST http://localhost:3001/api/activity/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123"
}
```

**Expected Result:**
- Status: 200 OK
- Creates activity_engagement record
- Updates tool_suggestions status to 'in_progress'
- Sets started_at timestamp
- Returns activity object

**Step 2: Simulate Pause Detection**
```sql
-- Manually update to simulate pause (or wait 5+ minutes)
UPDATE activity_engagement 
SET paused_at = NOW() 
WHERE user_id = <user_id> AND tool_id = 'tool_123';
```

**Step 3: Check Pause Detection**
```bash
POST http://localhost:3001/api/activity/pause
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123"
}
```

**Expected Result:**
- Status: 200 OK
- Returns `paused: true` if pause detected (5+ min inactivity)
- Updates activity_engagement.paused_at
- Returns `paused: false` if no pause

**Step 4: Get Alternative Suggestions**
```bash
GET http://localhost:3001/api/activity/<activity_id>/alternatives
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns alternative activities array
- Based on original problem context
- Suggests different tools from same problem

**Step 5: Database Verification**
```sql
SELECT * FROM activity_engagement WHERE user_id = <user_id>;
SELECT * FROM tool_suggestions WHERE user_id = <user_id> AND tool_id = 'tool_123';
```

---

### Test 4.2: Calendar Invite Confirmation

**Step 1: Schedule Without Calendar Invite**
```bash
POST http://localhost:3001/api/calendar/schedule
Authorization: Bearer <token>
Content-Type: application/json

{
  "content_type": "masterclass",
  "content_id": 1,
  "scheduled_at": "2025-01-15T10:00:00Z",
  "reminder_minutes": 15,
  "send_calendar_invite": false
}
```

**Expected Result:**
- Status: 201 Created
- Creates scheduled_item
- Does NOT create calendar_event
- Response shows `calendar_invite_sent: false`

**Step 2: Verify No Calendar Event Created**
```sql
SELECT * FROM calendar_events WHERE scheduled_item_id = <scheduled_item_id>;
```

**Expected Result:**
- Should return no rows

**Step 3: Send Calendar Invite Separately**
```bash
POST http://localhost:3001/api/calendar/<scheduled_item_id>/send-invite
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Creates calendar_event
- User confirmed before sending
- Returns success message

**Step 4: Verify Calendar Event Created**
```sql
SELECT * FROM calendar_events WHERE scheduled_item_id = <scheduled_item_id>;
```

**Expected Result:**
- Should return calendar event row

**Step 5: Schedule With Calendar Invite**
```bash
POST http://localhost:3001/api/calendar/schedule
Authorization: Bearer <token>
Content-Type: application/json

{
  "content_type": "masterclass",
  "content_id": 1,
  "scheduled_at": "2025-01-15T10:00:00Z",
  "send_calendar_invite": true
}
```

**Expected Result:**
- Status: 201 Created
- Creates both scheduled_item AND calendar_event
- Response shows `calendar_invite_sent: true`

---

### Test 4.3: AR Integration

**Step 1: Generate QR Code**
```bash
GET http://localhost:3001/api/ar/qr-code/tool_123?location=main_gym
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns QR code data structure
- Includes qr_data object with tool_id, gym_location, timestamp
- Includes qr_url for frontend
- Note: Full QR code image requires qrcode npm package

**Step 2: Get AR Preview Data**
```bash
GET http://localhost:3001/api/ar/preview/tool_123
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns AR setup instructions array
- Includes step-by-step guidance
- Includes qr_code_location

**Step 3: Scan QR Code**
```bash
POST http://localhost:3001/api/ar/scan
Authorization: Bearer <token>
Content-Type: application/json

{
  "qr_data": "{\"tool_id\":\"tool_123\",\"gym_location\":\"main_gym\",\"timestamp\":1234567890}"
}
```

**Expected Result:**
- Status: 200 OK
- Returns parsed QR data
- Validates and extracts tool_id
- Returns valid: true if valid JSON

**Step 4: Test Invalid QR Code**
```bash
POST http://localhost:3001/api/ar/scan
Authorization: Bearer <token>
Content-Type: application/json

{
  "qr_data": "invalid_json"
}
```

**Expected Result:**
- Status: 200 OK
- Returns valid: false

---

### Test 4.4: Virtual Trainer Guidance

**Step 1: Start Live Guidance**
```bash
POST http://localhost:3001/api/virtual-trainer/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123"
}
```

**Expected Result:**
- Status: 200 OK
- Creates guidance session
- Returns session_id, tool_id, user_id, started_at
- current_step = 1

**Step 2: Get Next Instruction**
```bash
POST http://localhost:3001/api/virtual-trainer/instruction
Authorization: Bearer <token>
Content-Type: application/json

{
  "step": 1,
  "tool_id": "tool_123"
}
```

**Expected Result:**
- Status: 200 OK
- Returns instruction text
- Includes audio_url (TTS) if OpenAI API key configured
- Shows next_step
- Returns step number

**Step 3: Submit User Response (Text)**
```bash
POST http://localhost:3001/api/virtual-trainer/response
Authorization: Bearer <token>
Content-Type: application/json

{
  "response": "I've picked a card",
  "session_id": "<session_id>"
}
```

**Expected Result:**
- Status: 200 OK
- Processes text response
- Returns processed response with session_id
- Returns processed_at timestamp

**Step 4: Submit User Response (Audio)**
```bash
POST http://localhost:3001/api/virtual-trainer/response
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "response": <audio_file_buffer>,
  "session_id": "<session_id>"
}
```

**Expected Result:**
- Status: 200 OK
- Converts audio to text using STT (if OpenAI API key configured)
- Processes response
- Returns transcribed text

**Step 5: Test Instruction Sequence**
- Get instruction for step 1
- Submit response
- Get instruction for step 2
- Continue through all steps

---

## Phase 5: Outcome-Weighted Feedback & Learning

### Test 5.1: Two-Tiered Feedback System

**Step 1: Submit Tool Feedback**
```bash
POST http://localhost:3001/api/feedback/tool
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123",
  "tool_relevance_score": 8,
  "short_term_outcome": "I completed the task on time and felt less stressed",
  "outcome_indicators": {
    "task_completed": true,
    "stress_reduced": true,
    "time_saved_hours": 2
  }
}
```

**Expected Result:**
- Status: 201 Created
- Creates feedback record in tool_feedback table
- Stores both relevance score (1-10) AND outcome text
- Stores outcome_indicators as JSONB

**Step 2: Get Aggregated Feedback**
```bash
GET http://localhost:3001/api/feedback/tool/tool_123
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns aggregated statistics:
  - avg_relevance (average of all relevance scores)
  - total_feedback (count of feedback records)
  - outcomes_reported (count with outcome text)

**Step 3: Submit Multiple Feedback Records**
- Submit feedback from multiple users
- Verify aggregation calculates correctly

**Step 4: Database Verification**
```sql
SELECT * FROM tool_feedback WHERE tool_id = 'tool_123';
```

---

### Test 5.2: Multi-Stage Milestone Check-ins

**Step 1: Create Problem Decomposition Session**
```bash
# First complete a problem decomposition (see Test 2.1)
# Note the session_id
```

**Step 2: Schedule Milestone Check-in**
```sql
-- Manually create milestone check-in for testing
INSERT INTO milestone_checkins (
  user_id, 
  original_problem_id, 
  original_tools, 
  milestone_type, 
  questions, 
  scheduled_at
) VALUES (
  <user_id>,
  <problem_session_id>,
  '[]'::jsonb,
  '7_days',
  '[{"stage": 1, "question": "How are you feeling?", "type": "scale"}]'::jsonb,
  NOW() - INTERVAL '1 day'  -- Already due
);
```

**Step 3: Get Pending Check-ins**
```bash
GET http://localhost:3001/api/milestones/pending
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns check-ins where scheduled_at <= NOW() and status = 'pending'
- Includes questions array for each stage
- Includes original_tools

**Step 4: Submit Stage 1 (Remember Past Problems)**
```bash
POST http://localhost:3001/api/milestones/<checkin_id>/stage1
Authorization: Bearer <token>
Content-Type: application/json

{
  "responses": {
    "mood_score": 7,
    "confidence": 6,
    "remembered_problem": "Yes, I remember struggling with deadlines"
  }
}
```

**Expected Result:**
- Status: 200 OK
- Moves to stage 2 (stage = 2)
- Stores stage1 responses in responses JSONB
- status = 'in_progress'

**Step 5: Submit Stage 2 (Check-in Questions)**
```bash
POST http://localhost:3001/api/milestones/<checkin_id>/stage2
Authorization: Bearer <token>
Content-Type: application/json

{
  "responses": {
    "similar_task": "I recently completed a project report",
    "feeling": 8
  }
}
```

**Expected Result:**
- Status: 200 OK
- Moves to stage 3 (stage = 3)
- Stores stage2 responses
- Merges with existing responses

**Step 6: Submit Stage 3 (Calculate Improvement)**
```bash
POST http://localhost:3001/api/milestones/<checkin_id>/stage3
Authorization: Bearer <token>
Content-Type: application/json

{
  "responses": {
    "current_state": "Much better"
  },
  "current_state": {
    "mood_score": 8,
    "confidence": 8
  }
}
```

**Expected Result:**
- Status: 200 OK
- Calculates improvement metrics:
  - mood_improvement
  - confidence_improvement
  - overall_improvement
- Marks check-in as completed (status = 'completed')
- Sets completed_at timestamp
- Returns improvement_metrics

**Step 7: Database Verification**
```sql
SELECT * FROM milestone_checkins WHERE id = <checkin_id>;
```

**Expected Result:**
- status = 'completed'
- stage = 3
- responses contains all 3 stages
- improvement_metrics calculated

---

### Test 5.3: Outcome-Weighted Learning Algorithm

**Step 1: Submit Feedback with Outcome**
```bash
POST http://localhost:3001/api/feedback/tool
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123",
  "tool_relevance_score": 6,
  "short_term_outcome": "Problem resolved successfully",
  "outcome_indicators": {
    "outcome_achieved": true,
    "satisfaction_score": 6
  }
}
```

**Step 2: Verify Learning Weights Updated**
```sql
SELECT * FROM learning_weights WHERE tool_id = 'tool_123';
```

**Expected Result:**
- outcome_weight should be ~0.7 (70% weight for outcome)
- satisfaction_weight should be ~0.18 (30% of 6/10 = 0.6, then 0.3 * 0.6 = 0.18)
- total_outcomes incremented
- Combined weight = 0.7 + 0.18 = 0.88

**Step 3: Submit Feedback with Low Satisfaction but Outcome**
```bash
POST http://localhost:3001/api/feedback/tool
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_456",
  "tool_relevance_score": 3,
  "short_term_outcome": "Problem solved but didn't enjoy it",
  "outcome_indicators": {
    "outcome_achieved": true,
    "satisfaction_score": 3
  }
}
```

**Step 4: Verify Outcome Dominates**
```sql
SELECT * FROM learning_weights WHERE tool_id = 'tool_456';
```

**Expected Result:**
- outcome_weight = 0.7 (outcome achieved)
- satisfaction_weight = 0.09 (30% of 3/10 = 0.3, then 0.3 * 0.3 = 0.09)
- Total = 0.79 (outcome still dominates despite low satisfaction)

**Step 5: Test Learning Service Directly**
```javascript
// Test calculateOutcomeWeight function
const learningService = require('./services/learningService');
const weight = learningService.calculateOutcomeWeight({
  outcome_achieved: true,
  satisfaction_score: 5
});
// Should return ~0.65 (0.7 * 1.0 + 0.3 * 0.5)
```

---

### Test 5.4: Adaptive Program Refinement

**Step 1: Create Program with Tools**
```bash
POST http://localhost:3001/api/programs/create-plan
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Test Program",
  "tools": [
    {"id": "tool_123", "name": "Tool 1"},
    {"id": "tool_456", "name": "Tool 2"},
    {"id": "tool_789", "name": "Tool 3"}
  ],
  "duration_weeks": 2
}
```

**Step 2: Submit Feedback for Tools**
```bash
# Submit low relevance feedback for tool_123
POST http://localhost:3001/api/feedback/tool
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123",
  "tool_relevance_score": 4,
  "short_term_outcome": "Didn't help much"
}
```

**Step 3: Get Refinement Suggestions**
```bash
GET http://localhost:3001/api/programs/<program_id>/refinement-suggestions
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns analysis with:
  - overall_performance (performance_score calculated)
  - weak_areas (tools with low completion/relevance)
- Returns suggestions array:
  - add_booster_sessions (for weak areas)
  - replace_tools (for underperforming tools)

**Step 4: Add Booster Sessions**
```bash
PUT http://localhost:3001/api/programs/<program_id>/refine
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "add_boosters",
  "data": {
    "weak_areas": [
      {"id": "tool_123", "name": "Underperforming Tool"}
    ]
  }
}
```

**Expected Result:**
- Status: 200 OK
- Adds booster week to program schedule
- Schedule array length increases by 1
- Booster week has theme "Booster Sessions"
- Returns booster_sessions_added count

**Step 5: Verify Schedule Updated**
```bash
GET http://localhost:3001/api/programs/<program_id>/schedule
Authorization: Bearer <token>
```

**Expected Result:**
- Should show additional week
- Booster week contains weak area tools

**Step 6: Replace Tools**
```bash
PUT http://localhost:3001/api/programs/<program_id>/refine
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "replace_tools",
  "data": {
    "underperforming_tools": [
      {"id": "tool_123", "name": "Old Tool"}
    ],
    "replacement_tools": [
      {"id": "tool_999", "name": "Better Tool"}
    ]
  }
}
```

**Expected Result:**
- Status: 200 OK
- Replaces tools in tools_sequence
- Updates program
- Returns tools_replaced count

**Step 7: Verify Tools Replaced**
```bash
GET http://localhost:3001/api/programs/<program_id>/schedule
Authorization: Bearer <token>
```

**Expected Result:**
- tools_sequence should contain new tool
- Old tool removed from sequence

---

## Phase 6: Enterprise Intelligence

### Test 6.1: LLM-Based Team Dynamics Analysis

**Step 1: Create Team with Members**
```sql
-- Create team
INSERT INTO teams (name, manager_id) 
VALUES ('Test Team', <manager_user_id>) 
RETURNING id;

-- Add members
INSERT INTO team_members (team_id, user_id) 
VALUES (<team_id>, <member1_id>),
       (<team_id>, <member2_id>),
       (<team_id>, <member3_id>);
```

**Step 2: Generate Team Dynamics Analysis**
```bash
POST http://localhost:3001/api/team-dynamics/analyze
Authorization: Bearer <manager_token>
Content-Type: application/json

{
  "team_id": <team_id>
}
```

**Expected Result:**
- Status: 201 Created
- Returns unique_id (UUID format)
- Analysis includes:
  - team_size
  - roles array
  - analysis_data (LLM-generated insights)
- Creates record in team_dynamics_analysis table
- Only manager can generate (403 if not manager)

**Step 3: Get Analysis by Unique ID**
```bash
GET http://localhost:3001/api/team-dynamics/<unique_id>
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 200 OK
- Returns full analysis data
- Can be retrieved anonymously using unique_id
- No need to know team_id

**Step 4: Get Latest Analysis for Team**
```bash
GET http://localhost:3001/api/team-dynamics/team/<team_id>
Authorization: Bearer <manager_token>
```

**Expected Result:**
- Status: 200 OK
- Returns most recent analysis
- Includes all analysis fields
- Ordered by generated_at DESC

**Step 5: Database Verification**
```sql
SELECT * FROM team_dynamics_analysis WHERE team_id = <team_id>;
```

**Expected Result:**
- analysis_unique_id is unique
- analysis_data contains LLM insights
- Can track changes over time

---

### Test 6.2: Prescriptive Organizational Recommendations

**Step 1: Create Organization and Users**
```sql
-- Create organization
INSERT INTO organizations (name) VALUES ('Test Corp') RETURNING id;

-- Add users to organization
INSERT INTO organization_users (organization_id, user_id)
VALUES (<org_id>, <user1_id>),
       (<org_id>, <user2_id>);

-- Set user roles and departments
UPDATE users 
SET onboarding_data = jsonb_set(
  onboarding_data, 
  '{department}', 
  '"Sales"'::jsonb
)
WHERE id IN (<user1_id>, <user2_id>);
```

**Step 2: Create Problem Data**
```sql
-- Create problem decomposition sessions for users
INSERT INTO problem_decomposition_sessions (user_id, original_problem, framework_type, total_steps, questions, status)
VALUES 
  (<user1_id>, 'Deadline stress', 'SCAMPER', 7, '[]'::jsonb, 'completed'),
  (<user2_id>, 'Deadline stress', 'SCAMPER', 7, '[]'::jsonb, 'completed');
```

**Step 3: Get Organizational Recommendations**
```bash
GET http://localhost:3001/api/organizational/recommendations
Authorization: Bearer <enterprise_admin_token>
```

**Expected Result:**
- Status: 200 OK
- Returns recommendations array
- Each recommendation has:
  - type (e.g., 'mandatory_module')
  - message (prescriptive advice)
  - priority ('high', 'medium', 'low')
- Only enterprise_admin can access (403 if not admin)

**Step 4: Get Department Patterns**
```bash
GET http://localhost:3001/api/organizational/department/Sales/patterns
Authorization: Bearer <enterprise_admin_token>
```

**Expected Result:**
- Status: 200 OK
- Returns department analysis:
  - department name
  - user_count
  - common_problems array with frequency

**Step 5: Verify Prescriptive Nature**
- Recommendations should be actionable
- Should suggest specific interventions
- Should reference data patterns

---

### Test 6.3: Systemic Improvement Triggers

**Step 1: Create Low Completion Rate Data**
```sql
-- Create tool suggestions with low completion
INSERT INTO tool_suggestions (user_id, tool_id, status, relevance_score)
VALUES 
  (<user1_id>, 'tool_123', 'pending', 0.5),
  (<user2_id>, 'tool_123', 'pending', 0.5),
  (<user3_id>, 'tool_123', 'completed', 0.5);
-- Only 1 out of 3 completed = 33% completion rate
```

**Step 2: Get Active Triggers**
```bash
GET http://localhost:3001/api/system-improvement/triggers
Authorization: Bearer <enterprise_admin_token>
```

**Expected Result:**
- Status: 200 OK
- Returns active triggers array
- Shows triggered_count
- Only active triggers (active = true)

**Step 3: Trigger Auto-Intervention**
```bash
POST http://localhost:3001/api/system-improvement/auto-intervention
Authorization: Bearer <enterprise_admin_token>
Content-Type: application/json

{
  "condition": {
    "type": "low_completion_rate",
    "threshold": 0.3
  },
  "action": {
    "type": "suggest_enhancement"
  }
}
```

**Expected Result:**
- Status: 200 OK
- Detects failure patterns:
  - Finds tools with completion rate < threshold
  - Returns patterns_detected count
- Suggests Gym enhancements:
  - tool_enhancement suggestions
  - Specific recommendations for each tool
- Returns enhancements_suggested array

**Step 4: Verify Pattern Detection**
- Check that low completion tools are identified
- Verify suggestions are generated
- Ensure actionable recommendations

**Step 5: Database Verification**
```sql
SELECT * FROM system_improvement_triggers WHERE active = true;
```

---

## Integration Testing

### Test Complete User Journey: Deadline Stress Resolution

**Journey Steps:**

1. **Register User** → Test 1.1
   - User registers with demographic data
   - Gets token

2. **Start Problem Decomposition** → Test 2.1
   - User starts SCAMPER session
   - Problem: "I'm struggling with deadline stress"

3. **Complete Decomposition** → Test 2.1 Steps 3-5
   - Answers all 7 SCAMPER questions
   - Gets problem breakdown with sub-parts

4. **Get Recommendations** → Test 3.1
   - Gets recommendations in table format
   - Recommendations mapped to problem sub-parts

5. **Select Tool** → Test 4.1
   - Starts activity tracking
   - Begins using recommended tool

6. **Complete Tool** → Test 5.1
   - Submits feedback with relevance and outcome
   - Learning weights updated

7. **Schedule Milestone** → Test 5.2
   - 7-day milestone check-in scheduled
   - Later completes 3-stage check-in

8. **Check Gamification** → Test 1.4
   - Updates streak
   - Earns badges
   - Checks profile completion

9. **Save Template** → Test 1.2
   - Successful resolution saved as template
   - Template available for similar users

**Expected Flow:**
- All steps complete successfully
- Data flows between phases
- User sees progress and improvements

---

### Test Manager Journey: Team Problem Resolution

**Journey Steps:**

1. **Create Team** → Test 3.5 Step 1
   - Manager creates team
   - Adds team members

2. **Invite Team to Problem** → Test 3.5 Step 2
   - Manager invites team to problem solution
   - Sends email invitations

3. **Get Team Insights** → Test 3.5 Step 3
   - Views anonymized team insights
   - Sees team patterns

4. **Generate Team Analysis** → Test 6.1
   - Generates LLM-based team dynamics analysis
   - Gets unique ID for tracking

5. **Get Organizational Recommendations** → Test 6.2
   - Views prescriptive recommendations
   - Sees department patterns

**Expected Flow:**
- Manager can coordinate team activities
- Anonymized data protects privacy
- Insights help make decisions

---

### Test Enterprise Admin Journey: System Optimization

**Journey Steps:**

1. **View Department Patterns** → Test 6.2 Step 4
   - Analyzes department data
   - Identifies common problems

2. **Get System Triggers** → Test 6.3 Step 2
   - Views active improvement triggers
   - Sees triggered counts

3. **Trigger Auto-Intervention** → Test 6.3 Step 3
   - Detects failure patterns
   - Gets enhancement suggestions

4. **Review Recommendations** → Test 6.2 Step 3
   - Views organizational recommendations
   - Implements prescriptive advice

**Expected Flow:**
- Admin can optimize system-wide
- Data-driven recommendations
- Systemic improvements identified

---

## Edge Cases & Error Handling

### Test Invalid Inputs

**Test 1: Missing Required Fields**
```bash
POST http://localhost:3001/api/templates
Authorization: Bearer <token>
Content-Type: application/json

{
  "role": "SALES"
  # Missing problem_type, zone_mapping, tool_sequence
}
```

**Expected Result:**
- Status: 400 Bad Request
- Error message: "Missing required fields: problem_type, zone_mapping, tool_sequence"

**Test 2: Invalid User IDs**
```bash
GET http://localhost:3001/api/templates/99999
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 404 Not Found
- Error message: "Template not found"

**Test 3: Unauthorized Access**
```bash
GET http://localhost:3001/api/organizational/recommendations
Authorization: Bearer <regular_user_token>
```

**Expected Result:**
- Status: 403 Forbidden
- Error message: "Enterprise admin access required"

**Test 4: Invalid Framework**
```bash
POST http://localhost:3001/api/problem-decomposition/start
Authorization: Bearer <token>
Content-Type: application/json

{
  "problem": "Test",
  "framework": "INVALID"
}
```

**Expected Result:**
- Status: 400 Bad Request
- Error message: "Invalid framework. Must be SCAMPER or 5_WHYS"

---

### Test Data Validation

**Test 1: Invalid Email Format**
```bash
POST http://localhost:3001/api/auth/register
Content-Type: application/json

{
  "email": "invalid-email",
  "password": "password123"
}
```

**Expected Result:**
- Status: 400 Bad Request
- Validation error for email format

**Test 2: Invalid Date Format**
```bash
POST http://localhost:3001/api/calendar/schedule
Authorization: Bearer <token>
Content-Type: application/json

{
  "content_type": "masterclass",
  "content_id": 1,
  "scheduled_at": "invalid-date"
}
```

**Expected Result:**
- Status: 400 Bad Request or 500 Internal Server Error
- Date parsing error

**Test 3: Out of Range Values**
```bash
POST http://localhost:3001/api/feedback/tool
Authorization: Bearer <token>
Content-Type: application/json

{
  "tool_id": "tool_123",
  "tool_relevance_score": 15  # > 10
}
```

**Expected Result:**
- Status: 400 Bad Request
- Validation error for score range

**Test 4: Invalid JSON**
```bash
POST http://localhost:3001/api/templates
Authorization: Bearer <token>
Content-Type: application/json

{
  "role": "SALES",
  "zone_mapping": "invalid json"
}
```

**Expected Result:**
- Status: 400 Bad Request or 500 Internal Server Error
- JSON parsing error

---

### Test Foreign Key Constraints

**Test 1: Non-existent User**
```bash
POST http://localhost:3001/api/templates
Authorization: Bearer <invalid_token>
```

**Expected Result:**
- Status: 401 Unauthorized
- Token validation fails

**Test 2: Non-existent Team**
```bash
GET http://localhost:3001/api/team-dynamics/team/99999
Authorization: Bearer <token>
```

**Expected Result:**
- Status: 404 Not Found
- Error message: "Team not found"

**Test 3: Non-existent Problem Session**
```bash
POST http://localhost:3001/api/team-activity/invite
Authorization: Bearer <token>
Content-Type: application/json

{
  "team_id": <valid_team_id>,
  "problem_id": 99999,
  "email_list": []
}
```

**Expected Result:**
- May succeed (problem_id is nullable)
- Or 404 if foreign key constraint enforced

---

## Performance Testing

### Test Large Datasets

**Test 1: Many Templates**
```sql
-- Create 100+ templates
DO $$
DECLARE
  i INTEGER;
BEGIN
  FOR i IN 1..100 LOOP
    INSERT INTO activity_templates (role, problem_type, zone_mapping, tool_sequence)
    VALUES ('SALES', 'problem_' || i, '{}'::jsonb, '[]'::jsonb);
  END LOOP;
END $$;
```

**Test Template Matching Performance:**
```bash
GET http://localhost:3001/api/templates/suggestions?role=SALES&problem_type=problem_50
Authorization: Bearer <token>
```

**Expected Result:**
- Response time < 500ms
- Returns top 5 matches
- Indexes used for fast lookup

**Test 2: Many Users**
```sql
-- Create 1000+ users
-- Test similarity matching
```

**Test Similarity Matching Performance:**
```bash
GET http://localhost:3001/api/recommendations
Authorization: Bearer <token>
```

**Expected Result:**
- Anonymization still works
- Aggregation queries efficient
- Response time acceptable

**Test 3: Many Check-ins**
```sql
-- Create many milestone check-ins
-- Test query performance
```

**Test Milestone Query Performance:**
```bash
GET http://localhost:3001/api/milestones/pending
Authorization: Bearer <token>
```

**Expected Result:**
- Indexes used (scheduled_at index)
- Query time < 200ms
- Only pending check-ins returned

---

## Database Verification

### Verify All Tables Created

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'activity_templates',
  'profile_validations',
  'user_badges',
  'problem_decomposition_sessions',
  'team_problem_invitations',
  'programs',
  'tool_feedback',
  'milestone_checkins',
  'learning_weights',
  'team_dynamics_analysis',
  'system_improvement_triggers',
  'activity_engagement'
)
ORDER BY table_name;
```

**Expected Result:**
- All 12 tables should exist

---

### Verify Indexes Created

```sql
SELECT indexname, tablename
FROM pg_indexes 
WHERE schemaname = 'public' 
AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;
```

**Expected Result:**
- Indexes on:
  - activity_templates (role, problem_type, success_rate)
  - profile_validations (user_id, next_validation_due, type)
  - user_badges (user_id, type)
  - problem_decomposition_sessions (user_id, status, framework)
  - programs (user_id)
  - tool_feedback (user_id)
  - milestone_checkins (user_id, scheduled_at)
  - learning_weights (tool_id - unique)
  - team_dynamics_analysis (unique_id, team_id)
  - And more...

---

### Verify Constraints

```sql
-- Check unique constraints
SELECT conname, conrelid::regclass, contype
FROM pg_constraint
WHERE contype = 'u'
AND conrelid::regclass::text IN (
  'activity_templates',
  'user_badges',
  'learning_weights',
  'team_dynamics_analysis'
);
```

**Expected Result:**
- Unique constraints on:
  - user_badges (user_id, badge_type)
  - learning_weights (tool_id)
  - team_dynamics_analysis (analysis_unique_id)

---

### Verify Foreign Keys

```sql
-- Check foreign key constraints
SELECT
  tc.table_name, 
  kcu.column_name, 
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN (
  'activity_templates',
  'profile_validations',
  'user_badges',
  'problem_decomposition_sessions',
  'team_problem_invitations',
  'programs',
  'tool_feedback',
  'milestone_checkins',
  'team_dynamics_analysis',
  'activity_engagement'
);
```

**Expected Result:**
- All foreign keys properly set up
- References to users, teams, etc.

---

## Checklist Summary

### Phase 1: Dynamic Profile Engine
- [ ] Test 1.1: Demographic Data Capture
- [ ] Test 1.2: Activity Templates System
- [ ] Test 1.3: Profile Validation & Quarterly Check-ins
- [ ] Test 1.4: Gamification Engine
- [ ] Test 1.5: Privacy-Preserving Similarity Matching

### Phase 2: Problem Understanding
- [ ] Test 2.1: SCAMPER Interactive Flow
- [ ] Test 2.2: 5 Whys Interactive Flow
- [ ] Test 2.3: Mind-Map Visualization
- [ ] Test 2.4: Pattern Matching & Similarity Search

### Phase 3: Tool Stack Architect
- [ ] Test 3.1: Recommendation Table Format
- [ ] Test 3.2: Activity Mapping Integration
- [ ] Test 3.3: Masterclass Display Rules
- [ ] Test 3.4: Preference Polling System
- [ ] Test 3.5: Team Activity Handling
- [ ] Test 3.6: Follow-Along Plans

### Phase 4: Execution Concierge
- [ ] Test 4.1: Pause Detection System
- [ ] Test 4.2: Calendar Invite Confirmation
- [ ] Test 4.3: AR Integration
- [ ] Test 4.4: Virtual Trainer Guidance

### Phase 5: Outcome-Weighted Feedback & Learning
- [ ] Test 5.1: Two-Tiered Feedback System
- [ ] Test 5.2: Multi-Stage Milestone Check-ins
- [ ] Test 5.3: Outcome-Weighted Learning Algorithm
- [ ] Test 5.4: Adaptive Program Refinement

### Phase 6: Enterprise Intelligence
- [ ] Test 6.1: LLM-Based Team Dynamics Analysis
- [ ] Test 6.2: Prescriptive Organizational Recommendations
- [ ] Test 6.3: Systemic Improvement Triggers

### Integration & Edge Cases
- [ ] Complete User Journey Test
- [ ] Manager Journey Test
- [ ] Enterprise Admin Journey Test
- [ ] Invalid Input Tests
- [ ] Data Validation Tests
- [ ] Foreign Key Constraint Tests
- [ ] Performance Tests

### Database Verification
- [ ] All tables created
- [ ] All indexes created
- [ ] All constraints verified
- [ ] Foreign keys verified

---

## Notes

1. **Authentication**: All endpoints require Bearer token except `/api/auth/register` and `/api/auth/login`

2. **Test Data Setup**: Before testing, create:
   - Test users (individual, manager, enterprise_admin)
   - Teams with members
   - Content items (masterclasses with scheduled_at, tools)
   - Problem decomposition sessions

3. **Environment Variables**: Ensure these are set:
   - `JWT_SECRET` - For token generation
   - `DATABASE_URL` or database connection details
   - `OPENAI_API_KEY` - For AI features (TTS, STT, LLM analysis)

4. **Frontend Integration**: Some features require frontend components:
   - Mind-map visualization (React Flow or D3.js)
   - Recommendation table with Copy/Share/Download buttons
   - SCAMPER/5 Whys chatbot UI with progress indicator
   - Gamification badges and streaks display
   - AR QR code scanner
   - Virtual trainer audio playback

5. **Optional Dependencies**: 
   - `qrcode` npm package for full QR code image generation
   - Currently returns QR data structure (can be enhanced)

6. **Testing Order**: 
   - Start with Phase 1 (foundation)
   - Then Phase 2 (problem understanding)
   - Then Phases 3-6 (build on previous phases)
   - Test integration journeys last

7. **Data Cleanup**: 
   - Consider creating test data cleanup scripts
   - Or use test database separate from production

---

## Troubleshooting

### Issue: 500 Internal Server Error

**Check:**
1. Database connection
2. All tables exist (run schema.sql)
3. Server logs for specific error
4. Environment variables set correctly

**Common Causes:**
- Missing database tables
- Invalid JSON in request body
- Missing required environment variables
- Database connection timeout

---

### Issue: 401 Unauthorized

**Check:**
1. Token is valid and not expired
2. Authorization header format: `Bearer <token>`
3. Token was generated for correct user
4. Token secret matches server configuration

**Common Causes:**
- Expired token (default 7 days)
- Missing Authorization header
- Invalid token format
- Wrong JWT_SECRET

---

### Issue: 404 Not Found

**Check:**
1. Route is registered in `server.js`
2. Endpoint URL spelling correct
3. Resource exists in database
4. HTTP method correct (GET vs POST)

**Common Causes:**
- Typo in endpoint URL
- Route not registered
- Resource ID doesn't exist
- Wrong HTTP method

---

### Issue: Foreign Key Violations

**Check:**
1. Referenced records exist (user_id, team_id, etc.)
2. IDs are correct type (integer vs string)
3. Records not deleted (CASCADE vs RESTRICT)

**Common Causes:**
- User doesn't exist
- Team doesn't exist
- Trying to reference deleted record

---

### Issue: JSON Parsing Errors

**Check:**
1. Request Content-Type is `application/json`
2. JSON syntax is valid
3. JSONB fields contain valid JSON
4. No trailing commas

**Common Causes:**
- Invalid JSON syntax
- Missing Content-Type header
- Malformed JSONB in database

---

### Issue: Slow Performance

**Check:**
1. Database indexes created
2. Query uses indexes (EXPLAIN ANALYZE)
3. No N+1 query problems
4. Database connection pool configured

**Common Causes:**
- Missing indexes
- Large datasets without pagination
- Inefficient queries
- Database connection issues

---

## Quick Reference: All Endpoints

### Phase 1: Dynamic Profile Engine
- `POST /api/auth/register` - Register with demographics
- `GET /api/auth/me` - Get user with demographics
- `POST /api/templates` - Save activity template
- `GET /api/templates/suggestions` - Get template suggestions
- `PUT /api/templates/:id/outcome` - Update template outcome
- `POST /api/profile/validation/schedule` - Schedule validation
- `GET /api/profile/validation/check` - Check if validation needed
- `POST /api/profile/validation` - Submit validation
- `PUT /api/profile/role-transition` - Handle role transition
- `POST /api/gamification/streaks/update` - Update streak
- `GET /api/gamification/badges` - Get badges
- `GET /api/gamification/streaks` - Get streak info
- `GET /api/gamification/profile-completion` - Check completion

### Phase 2: Problem Understanding
- `POST /api/problem-decomposition/start` - Start SCAMPER/5 Whys
- `GET /api/problem-decomposition/:id/next-question` - Get next question
- `POST /api/problem-decomposition/:id/answer` - Submit answer
- `GET /api/problem-decomposition/:id/result` - Get decomposition result

### Phase 3: Tool Stack Architect
- `POST /api/recommendations/table-format` - Get table format recommendations
- `GET /api/masterclasses/suggestions` - Get scheduled masterclasses
- `POST /api/masterclasses/notify-request` - Request notifications
- `POST /api/preferences/poll` - Store preference
- `GET /api/preferences` - Get preferences
- `POST /api/team-activity/invite` - Invite team
- `GET /api/team-activity/:id/insights` - Get team insights
- `GET /api/team-activity/:id/risks` - Get team risks
- `POST /api/programs/create-plan` - Create follow-along plan
- `GET /api/programs/:id/schedule` - Get program schedule

### Phase 4: Execution Concierge
- `POST /api/activity/start` - Start activity tracking
- `POST /api/activity/pause` - Check pause
- `GET /api/activity/:id/alternatives` - Get alternatives
- `POST /api/calendar/schedule` - Schedule (with confirmation)
- `POST /api/calendar/:id/send-invite` - Send calendar invite
- `GET /api/ar/qr-code/:toolId` - Generate QR code
- `GET /api/ar/preview/:toolId` - Get AR preview
- `POST /api/ar/scan` - Scan QR code
- `POST /api/virtual-trainer/start` - Start guidance
- `POST /api/virtual-trainer/instruction` - Get instruction
- `POST /api/virtual-trainer/response` - Submit response

### Phase 5: Outcome-Weighted Feedback & Learning
- `POST /api/feedback/tool` - Submit feedback
- `GET /api/feedback/tool/:toolId` - Get aggregated feedback
- `GET /api/milestones/pending` - Get pending check-ins
- `POST /api/milestones/:id/stage1` - Submit stage 1
- `POST /api/milestones/:id/stage2` - Submit stage 2
- `POST /api/milestones/:id/stage3` - Submit stage 3
- `GET /api/programs/:id/refinement-suggestions` - Get suggestions
- `PUT /api/programs/:id/refine` - Refine program

### Phase 6: Enterprise Intelligence
- `POST /api/team-dynamics/analyze` - Generate analysis
- `GET /api/team-dynamics/:uniqueId` - Get by unique ID
- `GET /api/team-dynamics/team/:teamId` - Get latest for team
- `GET /api/organizational/recommendations` - Get recommendations
- `GET /api/organizational/department/:dept/patterns` - Get patterns
- `GET /api/system-improvement/triggers` - Get triggers
- `POST /api/system-improvement/auto-intervention` - Trigger intervention

---

This comprehensive testing guide covers all 24 features across 6 phases. Test systematically and document any issues found. Good luck with your testing!

