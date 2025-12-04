-- Mindn 2.0 Database Schema (Test Database)

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'individual' CHECK (role IN ('individual', 'manager', 'enterprise_admin')),
    onboarding_data JSONB DEFAULT '{}',
    age INTEGER,
    location VARCHAR(255),
    cultural_background VARCHAR(255),
    gender VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Context Memory table
CREATE TABLE IF NOT EXISTS user_context_memory (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ai_backstory TEXT DEFAULT 'You are Mindn, a compassionate AI mental health and productivity companion.',
    key_memories TEXT DEFAULT '',
    preferences JSONB DEFAULT '{}',
    chat_summary TEXT DEFAULT '',
    timezone VARCHAR(50) DEFAULT 'UTC',
    preferred_times JSONB DEFAULT '{}',
    proactive_enabled BOOLEAN DEFAULT true,
    last_proactive_message TIMESTAMP,
    streak_count INTEGER DEFAULT 0,
    last_activity_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Journal Entries table
CREATE TABLE IF NOT EXISTS journal_entries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    keywords TEXT[] DEFAULT '{}',
    category VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI-Generated Memories table
CREATE TABLE IF NOT EXISTS ai_generated_memories (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    memory_text TEXT NOT NULL,
    context_summary TEXT,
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
    audio_url VARCHAR(500),
    transcript TEXT,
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
    started_at TIMESTAMP,
    last_activity TIMESTAMP,
    time_spent_seconds INTEGER DEFAULT 0
);

-- Activity Engagement table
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

-- Activity Templates table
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

CREATE INDEX IF NOT EXISTS idx_activity_templates_role_problem ON activity_templates(role, problem_type);
CREATE INDEX IF NOT EXISTS idx_activity_templates_success_rate ON activity_templates(success_rate DESC);

-- Profile Validations table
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

CREATE INDEX IF NOT EXISTS idx_profile_validations_user_id ON profile_validations(user_id);
CREATE INDEX IF NOT EXISTS idx_profile_validations_next_due ON profile_validations(next_validation_due);
CREATE INDEX IF NOT EXISTS idx_profile_validations_type ON profile_validations(validation_type);

-- User Badges table
CREATE TABLE IF NOT EXISTS user_badges (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_type VARCHAR(50) NOT NULL,
    badge_name VARCHAR(255) NOT NULL,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, badge_type)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_type ON user_badges(badge_type);

-- Problem Decomposition Sessions table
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

CREATE INDEX IF NOT EXISTS idx_problem_decomp_user_id ON problem_decomposition_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_problem_decomp_status ON problem_decomposition_sessions(status);
CREATE INDEX IF NOT EXISTS idx_problem_decomp_framework ON problem_decomposition_sessions(framework_type);

-- Organizations table
CREATE TABLE IF NOT EXISTS organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Teams table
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
    role VARCHAR(50),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(team_id, user_id)
);

-- Team Problem Invitations table
CREATE TABLE IF NOT EXISTS team_problem_invitations (
    id SERIAL PRIMARY KEY,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    problem_id INTEGER REFERENCES problem_decomposition_sessions(id) ON DELETE SET NULL,
    invited_emails JSONB NOT NULL,
    invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Programs table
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

-- Tool Feedback table
CREATE TABLE IF NOT EXISTS tool_feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tool_id VARCHAR(255) NOT NULL,
    tool_relevance_score INTEGER CHECK (tool_relevance_score >= 1 AND tool_relevance_score <= 10),
    short_term_outcome TEXT,
    outcome_indicators JSONB,
    feedback_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Milestone Check-ins table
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

-- Learning Weights table
CREATE TABLE IF NOT EXISTS learning_weights (
    id SERIAL PRIMARY KEY,
    tool_id VARCHAR(255) NOT NULL,
    outcome_weight DECIMAL(5,2) DEFAULT 0.5,
    satisfaction_weight DECIMAL(5,2) DEFAULT 0.5,
    total_outcomes INTEGER DEFAULT 0,
    total_satisfaction INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_learning_weights_tool_id ON learning_weights(tool_id);

-- Team Dynamics Analysis table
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

-- System Improvement Triggers table
CREATE TABLE IF NOT EXISTS system_improvement_triggers (
    id SERIAL PRIMARY KEY,
    trigger_type VARCHAR(50) NOT NULL,
    condition JSONB NOT NULL,
    action JSONB NOT NULL,
    active BOOLEAN DEFAULT true,
    triggered_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content table
CREATE TABLE IF NOT EXISTS content (
    id SERIAL PRIMARY KEY,
    content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('program', 'masterclass', 'tool', 'micro_habit')),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content_data JSONB DEFAULT '{}',
    duration_minutes INTEGER,
    difficulty_level VARCHAR(20),
    category VARCHAR(100),
    tags TEXT[] DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'completed', 'cancelled')),
    scheduled_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content Recommendations table
CREATE TABLE IF NOT EXISTS content_recommendations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id INTEGER NOT NULL REFERENCES content(id) ON DELETE CASCADE,
    recommendation_type VARCHAR(50),
    relevance_score DECIMAL(3,2) DEFAULT 0.5 CHECK (relevance_score >= 0 AND relevance_score <= 1),
    reason TEXT,
    suggested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    viewed_at TIMESTAMP,
    interacted_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'viewed', 'started', 'completed', 'dismissed'))
);

-- Scheduled Items table
CREATE TABLE IF NOT EXISTS scheduled_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_type VARCHAR(50) NOT NULL,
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
    event_type VARCHAR(50),
    external_calendar_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_programs_user_id ON programs(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_feedback_user_id ON tool_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_milestone_checkins_user_id ON milestone_checkins(user_id);
CREATE INDEX IF NOT EXISTS idx_milestone_checkins_scheduled ON milestone_checkins(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_learning_weights_tool_id ON learning_weights(tool_id);
CREATE INDEX IF NOT EXISTS idx_team_dynamics_unique_id ON team_dynamics_analysis(analysis_unique_id);
CREATE INDEX IF NOT EXISTS idx_team_dynamics_team_id ON team_dynamics_analysis(team_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_timestamp ON chat_messages(timestamp);
CREATE INDEX IF NOT EXISTS idx_tool_suggestions_user_id ON tool_suggestions(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_suggestions_status ON tool_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_date ON user_progress(date);
CREATE INDEX IF NOT EXISTS idx_content_type ON content(content_type);
CREATE INDEX IF NOT EXISTS idx_content_recommendations_user_id ON content_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_items_user_id ON scheduled_items(user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_user_id ON calendar_events(user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers (drop if exists first)
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_context_updated_at ON user_context_memory;
CREATE TRIGGER update_context_updated_at BEFORE UPDATE ON user_context_memory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

