-- ============================================================================
-- PostgreSQL Metadata Schema: DevOps Monitoring & Distributed Tracing Platform
-- Manages Multi-Tenant Metadata, API Keys, Users, Alert Rules & Dashboards
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. TENANTS TABLE
-- Represents customer organizations in the Micro-SaaS platform
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    plan VARCHAR(50) NOT NULL DEFAULT 'FREE', -- FREE, PRO, ENTERPRISE
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. API KEYS TABLE
-- Authentication keys assigned to client applications for telemetry ingestion
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    key_prefix VARCHAR(16) NOT NULL, -- e.g. "op_live_..."
    key_hash VARCHAR(255) NOT NULL UNIQUE, -- SHA-256 hash of API key
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_api_keys_hash ON api_keys(key_hash) WHERE is_active = TRUE;
CREATE INDEX idx_api_keys_tenant ON api_keys(tenant_id);

-- ----------------------------------------------------------------------------
-- 3. USERS TABLE
-- Organization members accessing the dashboard
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'MEMBER', -- OWNER, ADMIN, MEMBER, VIEWER
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_tenant ON users(tenant_id);

-- ----------------------------------------------------------------------------
-- 4. ALERT RULES TABLE
-- Configurations for static threshold and anomaly detection rules
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alert_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    service_name VARCHAR(100) NOT NULL DEFAULT '*', -- Specific service or '*' for all
    metric_type VARCHAR(50) NOT NULL, -- ERROR_5XX_RATE, P95_LATENCY, CPU_USAGE, MEMORY_USAGE
    condition_type VARCHAR(50) NOT NULL, -- STATIC_THRESHOLD, ANOMALY_EWMA, ANOMALY_ZSCORE
    threshold_value DOUBLE PRECISION NOT NULL, -- e.g. 5.0 for 5% error rate or 3.0 for 3 std deviations
    window_minutes INT NOT NULL DEFAULT 5, -- Time evaluation window in minutes
    severity VARCHAR(20) NOT NULL DEFAULT 'WARNING', -- CRITICAL, WARNING, INFO
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alert_rules_tenant_enabled ON alert_rules(tenant_id) WHERE is_enabled = TRUE;

-- ----------------------------------------------------------------------------
-- 5. NOTIFICATION CHANNELS TABLE
-- Integration configurations for Telegram, Slack, Email, and Webhooks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notification_channels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    channel_type VARCHAR(50) NOT NULL, -- TELEGRAM, SLACK, EMAIL, WEBHOOK
    config JSONB NOT NULL, -- e.g. {"chat_id": "123456", "bot_token": "..."} or {"webhook_url": "..."}
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_channels_tenant ON notification_channels(tenant_id);

-- ----------------------------------------------------------------------------
-- 6. ALERT RULE CHANNELS JUNCTION TABLE
-- Maps alert rules to target notification channels
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alert_rule_channels (
    alert_rule_id UUID NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
    channel_id UUID NOT NULL REFERENCES notification_channels(id) ON DELETE CASCADE,
    PRIMARY KEY (alert_rule_id, channel_id)
);

-- ----------------------------------------------------------------------------
-- 7. DASHBOARDS TABLE
-- User-customized chart layouts and panel widgets
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dashboards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    layout_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dashboards_tenant ON dashboards(tenant_id);
