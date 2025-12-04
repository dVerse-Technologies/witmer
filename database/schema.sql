-- Mindn 2.0 Database Schema

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'individual' CHECK (role IN ('individual', 'manager', 'enterprise_admin')),
    onboarding_data JSONB DEFAULT '{}', -- age, gender, education, experience, role, industry
    -- Demographic data fields (explicit columns for better querying and privacy controls)
    age INTEGER,
    location VARCHAR(255),
    cultural_background VARCHAR(255),
    gender VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Context Memory table (Enhanced with Cascaded Memory System inspired by Kindroid)
CREATE TABLE IF NOT EXISTS user_context_memory (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    -- Layer 1: Backstory (AI companion personality/role - up to 2500 chars)
    ai_backstory TEXT DEFAULT 'You are Mindn, a compassionate AI mental health and productivity companion. You help users improve their mental wellness and productivity through supportive conversations.',
    -- Layer 2: Key Memories (Critical user info always remembered - up to 1000 chars)
    key_memories TEXT DEFAULT '',
    -- Layer 3: Preferences (User preferences and settings)
    preferences JSONB DEFAULT '{}',
    -- Layer 4: Chat Summary (Recent conversation summary)
    chat_summary TEXT DEFAULT '',
    -- Time awareness
    timezone VARCHAR(50) DEFAULT 'UTC',
    preferred_times JSONB DEFAULT '{}',
    -- Proactive mode settings
    proactive_enabled BOOLEAN DEFAULT true,
    last_proactive_message TIMESTAMP,
    -- Gamification (Phase 1.4)
    streak_count INTEGER DEFAULT 0,
    last_activity_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Journal Entries table (Keyword-triggered flexible memories)
CREATE TABLE IF NOT EXISTS journal_entries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    keywords TEXT[] DEFAULT '{}', -- Array of keywords for triggering recall
    category VARCHAR(50), -- e.g., 'work', 'personal', 'goals', 'concerns'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI-Generated Memories table (Auto-created from conversations)
CREATE TABLE IF NOT EXISTS ai_generated_memories (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    memory_text TEXT NOT NULL,
    context_summary TEXT, -- What conversation led to this memory
    importance_score DECIMAL(3,2) DEFAULT 0.5 CHECK (importance_score >= 0 AND importance_score <= 1),
    keywords TEXT[] DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_accessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    access_count INTEGER DEFAULT 0
);

-- Chat Messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    response TEXT NOT NULL,
    mood_score DECIMAL(3,1) CHECK (mood_score >= 1 AND mood_score <= 10),
    sentiment VARCHAR(20) CHECK (sentiment IN ('positive', 'neutral', 'negative')),
    interaction_mode VARCHAR(10) DEFAULT 'text' CHECK (interaction_mode IN ('text', 'audio')),
    audio_url VARCHAR(500), -- URL to stored audio file (optional)
    transcript TEXT, -- Transcript for audio messages
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tool Suggestions table
CREATE TABLE IF NOT EXISTS tool_suggestions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tool_id VARCHAR(255) NOT NULL,
    suggested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'dismissed')),
    relevance_score DECIMAL(3,2) DEFAULT 0.5 CHECK (relevance_score >= 0 AND relevance_score <= 1),
    -- Pause detection fields (Phase 4.1)
    started_at TIMESTAMP,
    last_activity TIMESTAMP,
    time_spent_seconds INTEGER DEFAULT 0
);

-- Activity Engagement table (Phase 4.1)
CREATE TABLE IF NOT EXISTS activity_engagement (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tool_id VARCHAR(255) NOT NULL,
    started_at TIMESTAMP NOT NULL,
    paused_at TIMESTAMP,
    resumed_at TIMESTAMP,
    abandoned_at TIMESTAMP,
    completed_at TIMESTAMP,
    total_time_seconds INTEGER DEFAULT 0
);

-- User Progress table
CREATE TABLE IF NOT EXISTS user_progress (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    mood_avg DECIMAL(3,1),
    tools_completed INTEGER DEFAULT 0,
    chat_messages_count INTEGER DEFAULT 0,
    engagement_score DECIMAL(3,2) DEFAULT 0,
    UNIQUE(user_id, date)
);

-- Activity Templates table (Phase 1.2)
-- Stores successful activity combinations for reuse
CREATE TABLE IF NOT EXISTS activity_templates (
    id SERIAL PRIMARY KEY,
    role VARCHAR(50) NOT NULL,
    problem_type VARCHAR(255) NOT NULL,
    zone_mapping JSONB NOT NULL,
    tool_sequence JSONB NOT NULL,
    outcome_metrics JSONB,
    success_rate DECIMAL(5,2) DEFAULT 0 CHECK (success_rate >= 0 AND success_rate <= 100),
    usage_count INTEGER DEFAULT 0,
    created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for activity templates
CREATE INDEX IF NOT EXISTS idx_activity_templates_role_problem ON activity_templates(role, problem_type);
CREATE INDEX IF NOT EXISTS idx_activity_templates_success_rate ON activity_templates(success_rate DESC);

-- Profile Validations table (Phase 1.3)
-- Stores quarterly check-ins and role transition validations
CREATE TABLE IF NOT EXISTS profile_validations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    validation_type VARCHAR(50) NOT NULL CHECK (validation_type IN ('quarterly', 'role_transition', 'manual')),
    questions JSONB NOT NULL,
    responses JSONB,
    validated_at TIMESTAMP,
    next_validation_due TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for profile validations
CREATE INDEX IF NOT EXISTS idx_profile_validations_user_id ON profile_validations(user_id);
CREATE INDEX IF NOT EXISTS idx_profile_validations_next_due ON profile_validations(next_validation_due);
CREATE INDEX IF NOT EXISTS idx_profile_validations_type ON profile_validations(validation_type);

-- User Badges table (Phase 1.4 - Gamification)
CREATE TABLE IF NOT EXISTS user_badges (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_type VARCHAR(50) NOT NULL,
    badge_name VARCHAR(255) NOT NULL,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, badge_type)
);

-- Index for user badges
CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_type ON user_badges(badge_type);

-- Problem Decomposition Sessions table (Phase 2.1)
-- Stores SCAMPER and 5 Whys interactive flows
CREATE TABLE IF NOT EXISTS problem_decomposition_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_problem TEXT NOT NULL,
    framework_type VARCHAR(20) NOT NULL CHECK (framework_type IN ('SCAMPER', '5_WHYS')),
    current_step INTEGER DEFAULT 1,
    total_steps INTEGER NOT NULL,
    questions JSONB NOT NULL,
    answers JSONB DEFAULT '{}',
    decomposition_result JSONB,
    status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for problem decomposition sessions
CREATE INDEX IF NOT EXISTS idx_problem_decomp_user_id ON problem_decomposition_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_problem_decomp_status ON problem_decomposition_sessions(status);
CREATE INDEX IF NOT EXISTS idx_problem_decomp_framework ON problem_decomposition_sessions(framework_type);

-- Team Problem Invitations table (Phase 3.5)
CREATE TABLE IF NOT EXISTS team_problem_invitations (
    id SERIAL PRIMARY KEY,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    problem_id INTEGER REFERENCES problem_decomposition_sessions(id) ON DELETE SET NULL,
    invited_emails JSONB NOT NULL,
    invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Programs table (Phase 3.6)
CREATE TABLE IF NOT EXISTS programs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    duration_weeks INTEGER NOT NULL,
    tools_sequence JSONB NOT NULL,
    schedule JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tool Feedback table (Phase 5.1)
CREATE TABLE IF NOT EXISTS tool_feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tool_id VARCHAR(255) NOT NULL,
    tool_relevance_score INTEGER CHECK (tool_relevance_score >= 1 AND tool_relevance_score <= 10),
    short_term_outcome TEXT,
    outcome_indicators JSONB,
    feedback_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Milestone Check-ins table (Phase 5.2)
CREATE TABLE IF NOT EXISTS milestone_checkins (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_problem_id INTEGER REFERENCES problem_decomposition_sessions(id),
    original_tools JSONB NOT NULL,
    milestone_type VARCHAR(50) CHECK (milestone_type IN ('7_days', '14_days', '30_days', '90_days')),
    stage INTEGER DEFAULT 1 CHECK (stage >= 1 AND stage <= 3),
    questions JSONB NOT NULL,
    responses JSONB,
    improvement_metrics JSONB,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    scheduled_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Learning Weights table (Phase 5.3)
CREATE TABLE IF NOT EXISTS learning_weights (
    id SERIAL PRIMARY KEY,
    tool_id VARCHAR(255) NOT NULL,
    outcome_weight DECIMAL(5,2) DEFAULT 0.5,
    satisfaction_weight DECIMAL(5,2) DEFAULT 0.5,
    total_outcomes INTEGER DEFAULT 0,
    total_satisfaction INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Team Dynamics Analysis table (Phase 6.1)
CREATE TABLE IF NOT EXISTS team_dynamics_analysis (
    id SERIAL PRIMARY KEY,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    analysis_unique_id VARCHAR(255) UNIQUE NOT NULL,
    analysis_data JSONB NOT NULL,
    conflict_styles JSONB,
    communication_patterns JSONB,
    collaboration_gaps JSONB,
    recommended_interventions JSONB,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- System Improvement Triggers table (Phase 6.3)
CREATE TABLE IF NOT EXISTS system_improvement_triggers (
    id SERIAL PRIMARY KEY,
    trigger_type VARCHAR(50) NOT NULL,
    condition JSONB NOT NULL,
    action JSONB NOT NULL,
    active BOOLEAN DEFAULT true,
    triggered_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Unique constraint for learning_weights (using index for safety)
CREATE UNIQUE INDEX IF NOT EXISTS unique_learning_weights_tool_id ON learning_weights(tool_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_programs_user_id ON programs(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_feedback_user_id ON tool_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_milestone_checkins_user_id ON milestone_checkins(user_id);
CREATE INDEX IF NOT EXISTS idx_milestone_checkins_scheduled ON milestone_checkins(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_learning_weights_tool_id ON learning_weights(tool_id);
CREATE INDEX IF NOT EXISTS idx_team_dynamics_unique_id ON team_dynamics_analysis(analysis_unique_id);
CREATE INDEX IF NOT EXISTS idx_team_dynamics_team_id ON team_dynamics_analysis(team_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_timestamp ON chat_messages(timestamp);
CREATE INDEX IF NOT EXISTS idx_tool_suggestions_user_id ON tool_suggestions(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_suggestions_status ON tool_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_date ON user_progress(date);
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_id ON journal_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_keywords ON journal_entries USING GIN(keywords);
CREATE INDEX IF NOT EXISTS idx_ai_memories_user_id ON ai_generated_memories(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_memories_keywords ON ai_generated_memories USING GIN(keywords);
CREATE INDEX IF NOT EXISTS idx_ai_memories_importance ON ai_generated_memories(importance_score DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for users table
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger for user_context_memory table
CREATE TRIGGER update_context_updated_at BEFORE UPDATE ON user_context_memory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Organizations table (for enterprise structure)
CREATE TABLE IF NOT EXISTS organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255), -- Email domain for auto-assignment
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Teams table (for manager-team relationships)
CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    manager_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL,
    team_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Team Members table
CREATE TABLE IF NOT EXISTS team_members (
    id SERIAL PRIMARY KEY,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50), -- e.g., 'member', 'lead'
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(team_id, user_id)
);

-- Consent Tracking table (GDPR compliance)
CREATE TABLE IF NOT EXISTS consent_tracking (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consent_type VARCHAR(50) NOT NULL, -- 'data_collection', 'assessments', 'voice_interactions', etc.
    consent_given BOOLEAN NOT NULL,
    consent_purpose TEXT NOT NULL, -- Purpose of data collection
    ip_address VARCHAR(45), -- For audit trail
    user_agent TEXT, -- Browser/client info
    consented_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP, -- When consent was revoked
    UNIQUE(user_id, consent_type)
);

-- Data Deletion Requests table (GDPR right to erasure)
CREATE TABLE IF NOT EXISTS data_deletion_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    scheduled_deletion_at TIMESTAMP, -- 48 hours from request
    completed_at TIMESTAMP,
    error_message TEXT,
    requested_by_user_id INTEGER REFERENCES users(id) -- In case admin initiates
);

-- Indexes for new tables
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_onboarding_data ON users USING GIN(onboarding_data);
CREATE INDEX IF NOT EXISTS idx_teams_manager_id ON teams(manager_id);
CREATE INDEX IF NOT EXISTS idx_teams_organization_id ON teams(organization_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_consent_tracking_user_id ON consent_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_user_id ON data_deletion_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_data_deletion_requests_status ON data_deletion_requests(status);
CREATE INDEX IF NOT EXISTS idx_chat_messages_interaction_mode ON chat_messages(interaction_mode);

-- Content Management Tables (Phase 2 & 3)

-- Content table (unified for programs, tools, masterclasses)
CREATE TABLE IF NOT EXISTS content (
    id SERIAL PRIMARY KEY,
    content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('program', 'masterclass', 'tool', 'micro_habit')),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content_data JSONB DEFAULT '{}', -- Flexible content structure
    duration_minutes INTEGER, -- Duration in minutes
    difficulty_level VARCHAR(20), -- 'beginner', 'intermediate', 'advanced'
    category VARCHAR(100),
    tags TEXT[] DEFAULT '{}',
    -- Masterclass scheduling fields (Phase 3.3)
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'completed', 'cancelled')),
    scheduled_at TIMESTAMP, -- For masterclasses: when they are scheduled
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content Tags table (for taxonomy and RAG)
CREATE TABLE IF NOT EXISTS content_tags (
    id SERIAL PRIMARY KEY,
    tag_name VARCHAR(100) UNIQUE NOT NULL,
    tag_category VARCHAR(50), -- e.g., 'mood', 'productivity', 'wellness'
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content-Tag relationships (many-to-many)
CREATE TABLE IF NOT EXISTS content_tag_relationships (
    content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES content_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (content_id, tag_id)
);

-- Content Recommendations table
CREATE TABLE IF NOT EXISTS content_recommendations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE,
    recommendation_type VARCHAR(50), -- 'mood_based', 'behavioral', 'contextual', 'ai_suggested'
    relevance_score DECIMAL(3,2) DEFAULT 0.5 CHECK (relevance_score >= 0 AND relevance_score <= 1),
    reason TEXT, -- Why this was recommended
    suggested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    viewed_at TIMESTAMP,
    interacted_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'viewed', 'started', 'completed', 'dismissed'))
);

-- Favorites table
CREATE TABLE IF NOT EXISTS favorites (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_type VARCHAR(50) NOT NULL,
    content_id INTEGER NOT NULL, -- Can reference content.id or tool_id
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, content_type, content_id)
);

-- Scheduled Items table (Calendar integration)
CREATE TABLE IF NOT EXISTS scheduled_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_type VARCHAR(50) NOT NULL, -- 'assessment', 'masterclass', 'program', 'tool'
    content_id INTEGER NOT NULL,
    scheduled_at TIMESTAMP NOT NULL,
    reminder_sent BOOLEAN DEFAULT false,
    reminder_sent_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
    rescheduled_from_id INTEGER REFERENCES scheduled_items(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Calendar Events table
CREATE TABLE IF NOT EXISTS calendar_events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheduled_item_id INTEGER REFERENCES scheduled_items(id) ON DELETE SET NULL,
    event_title VARCHAR(255) NOT NULL,
    event_description TEXT,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    event_type VARCHAR(50), -- 'assessment', 'masterclass', 'program', 'custom'
    external_calendar_id VARCHAR(255), -- For Google Calendar/Outlook sync
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Micro Habits table
CREATE TABLE IF NOT EXISTS micro_habits (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    habit_name VARCHAR(255) NOT NULL,
    habit_description TEXT,
    duration_minutes INTEGER DEFAULT 1, -- Usually 1-5 minutes
    suggested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    frequency VARCHAR(50), -- 'daily', 'weekly', 'custom'
    streak_count INTEGER DEFAULT 0,
    last_completed_date DATE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'archived'))
);

-- Indexes for content tables
CREATE INDEX IF NOT EXISTS idx_content_type ON content(content_type);
CREATE INDEX IF NOT EXISTS idx_content_tags ON content USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_content_category ON content(category);
CREATE INDEX IF NOT EXISTS idx_content_recommendations_user_id ON content_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_content_recommendations_content_id ON content_recommendations(content_id);
CREATE INDEX IF NOT EXISTS idx_content_recommendations_status ON content_recommendations(status);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_items_user_id ON scheduled_items(user_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_items_scheduled_at ON scheduled_items(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_scheduled_items_status ON scheduled_items(status);
CREATE INDEX IF NOT EXISTS idx_calendar_events_user_id ON calendar_events(user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_start_time ON calendar_events(start_time);
CREATE INDEX IF NOT EXISTS idx_micro_habits_user_id ON micro_habits(user_id);
CREATE INDEX IF NOT EXISTS idx_micro_habits_status ON micro_habits(status);

-- Assessment Tables (Phase 5 & 6)

-- Assessments table
CREATE TABLE IF NOT EXISTS assessments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'chat', 'audio', 'survey', 'quiz'
    description TEXT,
    questions JSONB NOT NULL, -- Array of question objects
    audio_enabled BOOLEAN DEFAULT false,
    estimated_duration_minutes INTEGER,
    category VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Assessment Responses table
CREATE TABLE IF NOT EXISTS assessment_responses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    responses JSONB NOT NULL, -- User's answers
    audio_responses JSONB, -- Audio file URLs/transcripts for audio assessments
    score DECIMAL(5,2), -- Calculated score if applicable
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned'))
);

-- Assessment Assignments table (for manager/admin assignments)
CREATE TABLE IF NOT EXISTS assessment_assignments (
    id SERIAL PRIMARY KEY,
    assigner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- Manager or admin
    assignee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- User being assigned
    assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP,
    status VARCHAR(20) DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'overdue')),
    completed_at TIMESTAMP,
    reminder_sent BOOLEAN DEFAULT false
);

-- Indexes for assessment tables
CREATE INDEX IF NOT EXISTS idx_assessments_type ON assessments(type);
CREATE INDEX IF NOT EXISTS idx_assessments_audio_enabled ON assessments(audio_enabled);
CREATE INDEX IF NOT EXISTS idx_assessment_responses_user_id ON assessment_responses(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_responses_assessment_id ON assessment_responses(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_responses_status ON assessment_responses(status);
CREATE INDEX IF NOT EXISTS idx_assessment_assignments_assigner_id ON assessment_assignments(assigner_id);
CREATE INDEX IF NOT EXISTS idx_assessment_assignments_assignee_id ON assessment_assignments(assignee_id);
CREATE INDEX IF NOT EXISTS idx_assessment_assignments_status ON assessment_assignments(status);

-- Manager & Admin Tables (Phase 7, 8, 9)

-- Module Assignments table (for programs, tools, masterclasses)
CREATE TABLE IF NOT EXISTS module_assignments (
    id SERIAL PRIMARY KEY,
    assigner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- Manager or admin
    assignee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- User being assigned
    content_type VARCHAR(50) NOT NULL, -- 'program', 'masterclass', 'tool'
    content_id INTEGER NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP,
    status VARCHAR(20) DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'overdue')),
    completed_at TIMESTAMP,
    reminder_sent BOOLEAN DEFAULT false
);

-- Licenses table (for enterprise license management)
CREATE TABLE IF NOT EXISTS licenses (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    total_licenses INTEGER NOT NULL DEFAULT 0,
    used_licenses INTEGER DEFAULT 0,
    purchased_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expiry_date TIMESTAMP,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'suspended'))
);

-- Organization Users table (links users to organizations)
CREATE TABLE IF NOT EXISTS organization_users (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member', -- 'member', 'manager', 'admin'
    license_status VARCHAR(20) DEFAULT 'active' CHECK (license_status IN ('active', 'inactive', 'suspended')),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id, user_id)
);

-- Audit Logs table (for audit reporting)
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, -- 'create', 'update', 'delete', 'view', 'assign', etc.
    resource_type VARCHAR(50) NOT NULL, -- 'user', 'assessment', 'program', 'team', etc.
    resource_id INTEGER,
    metadata JSONB DEFAULT '{}', -- Additional context
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Safety Events table (for safety trigger monitoring)
CREATE TABLE IF NOT EXISTS safety_events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    message TEXT,
    detected_intent VARCHAR(100),
    safety_triggers JSONB DEFAULT '[]',
    risk_level VARCHAR(20) CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    action_taken TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Intent Detection Logs table (for analytics)
CREATE TABLE IF NOT EXISTS intent_detection_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    message TEXT,
    detected_intents JSONB DEFAULT '[]',
    confidence_scores JSONB DEFAULT '{}',
    user_role VARCHAR(20),
    response_generated BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Intent Feedback table (for user feedback on intent accuracy)
CREATE TABLE IF NOT EXISTS intent_feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    detection_log_id INTEGER REFERENCES intent_detection_logs(id) ON DELETE CASCADE,
    intent_correct BOOLEAN,
    response_helpful BOOLEAN,
    feedback_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for manager/admin tables
CREATE INDEX IF NOT EXISTS idx_module_assignments_assigner_id ON module_assignments(assigner_id);
CREATE INDEX IF NOT EXISTS idx_module_assignments_assignee_id ON module_assignments(assignee_id);
CREATE INDEX IF NOT EXISTS idx_module_assignments_status ON module_assignments(status);
CREATE INDEX IF NOT EXISTS idx_licenses_organization_id ON licenses(organization_id);
CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status);
CREATE INDEX IF NOT EXISTS idx_organization_users_organization_id ON organization_users(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_users_user_id ON organization_users(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- Indexes for intent and safety tables
CREATE INDEX IF NOT EXISTS idx_safety_events_user_id ON safety_events(user_id);
CREATE INDEX IF NOT EXISTS idx_safety_events_risk_level ON safety_events(risk_level);
CREATE INDEX IF NOT EXISTS idx_safety_events_created_at ON safety_events(created_at);
CREATE INDEX IF NOT EXISTS idx_intent_detection_logs_user_id ON intent_detection_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_detection_logs_created_at ON intent_detection_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_intent_feedback_user_id ON intent_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_intent_feedback_detection_log_id ON intent_feedback(detection_log_id);

