-- Initial PostgreSQL schema for Multi-Agent Orchestrator Platform

-- Agents table
CREATE TABLE agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'idle' CHECK (status IN ('idle', 'busy', 'error', 'offline', 'restarting')),
    skills TEXT[] DEFAULT '{}',
    cost_tier VARCHAR(50) DEFAULT 'auto' CHECK (cost_tier IN ('cheap', 'premium', 'auto')),
    max_concurrent_tasks INTEGER DEFAULT 5,
    current_tasks INTEGER DEFAULT 0,
    total_tasks INTEGER DEFAULT 0,
    failed_tasks INTEGER DEFAULT 0,
    last_heartbeat TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tasks table
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'running', 'completed', 'failed', 'cancelled', 'dlq')),
    priority INTEGER DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),
    skill_tags TEXT[] DEFAULT '{}',
    cost_preference VARCHAR(50) DEFAULT 'auto',
    payload JSONB NOT NULL DEFAULT '{}',
    result JSONB,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 6,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Messages table (for inter-agent messaging)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES agents(id) ON DELETE SET NULL,
    recipient_id UUID REFERENCES agents(id) ON DELETE SET NULL,
    stream_name VARCHAR(255) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}',
    acked BOOLEAN DEFAULT FALSE,
    ack_deadline TIMESTAMP WITH TIME ZONE,
    delivery_attempts INTEGER DEFAULT 0,
    max_delivery_attempts INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    delivered_at TIMESTAMP WITH TIME ZONE
);

-- Retry tracking
CREATE TABLE retry_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    attempt_number INTEGER NOT NULL,
    error_message TEXT,
    retry_after TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Failure patterns
CREATE TABLE failure_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pattern_type VARCHAR(50) NOT NULL CHECK (pattern_type IN ('infinite_loop', 'cascade_failure')),
    agent_id UUID REFERENCES agents(id) ON DELETE CASCADE,
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    auto_corrected BOOLEAN DEFAULT FALSE,
    correction_action VARCHAR(255),
    escalated BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}'
);

-- Indexes
CREATE INDEX idx_agents_status ON agents(status);
CREATE INDEX idx_agents_skills ON agents USING GIN(skills);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_agent_id ON tasks(agent_id);
CREATE INDEX idx_tasks_priority ON tasks(priority DESC, created_at);
CREATE INDEX idx_messages_recipient ON messages(recipient_id, acked);
CREATE INDEX idx_messages_stream ON messages(stream_name, created_at);
CREATE INDEX idx_messages_ack_deadline ON messages(ack_deadline) WHERE NOT acked;
CREATE INDEX idx_retry_log_task ON retry_log(task_id);
CREATE INDEX idx_failure_patterns_agent ON failure_patterns(agent_id);

-- Update timestamps trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_agents_updated_at BEFORE UPDATE ON agents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Initial seed data
INSERT INTO agents (name, skills, cost_tier) VALUES
    ('default-worker-1', ARRAY['code', 'general'], 'cheap'),
    ('default-worker-2', ARRAY['research', 'general'], 'auto'),
    ('default-worker-3', ARRAY['creative', 'general'], 'premium');