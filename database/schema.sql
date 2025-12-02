-- Mindn 2.0 Database Schema

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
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
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tool Suggestions table
CREATE TABLE IF NOT EXISTS tool_suggestions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tool_id VARCHAR(255) NOT NULL,
    suggested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'dismissed')),
    relevance_score DECIMAL(3,2) DEFAULT 0.5 CHECK (relevance_score >= 0 AND relevance_score <= 1)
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

