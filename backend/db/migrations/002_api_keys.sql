-- ============================================================================
-- API Key Management for TenantPeak SaaS Platform
-- Allows customers to integrate TenantPeak with their own websites
-- ============================================================================

CREATE TABLE api_keys (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id),
    name            VARCHAR(100) NOT NULL,           -- e.g., "My Website", "Mobile App"
    key_prefix      VARCHAR(8) NOT NULL,             -- First 8 chars shown in UI (tp_live_xxxx)
    key_hash        VARCHAR(64) NOT NULL UNIQUE,     -- SHA-256 hash of the full key
    scopes          JSONB NOT NULL DEFAULT '["read"]', -- ["read", "write", "accounting", "maintenance"]
    is_active       BOOLEAN NOT NULL DEFAULT true,
    last_used_at    TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ,
    rate_limit      INT NOT NULL DEFAULT 1000,       -- requests per hour
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);
CREATE INDEX idx_api_keys_active ON api_keys(is_active) WHERE is_active = true;

-- API request log for rate limiting and analytics
CREATE TABLE api_request_log (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    api_key_id      UUID NOT NULL REFERENCES api_keys(id),
    method          VARCHAR(10) NOT NULL,
    path            VARCHAR(500) NOT NULL,
    status_code     INT NOT NULL,
    response_time_ms INT,
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_api_log_key ON api_request_log(api_key_id);
CREATE INDEX idx_api_log_created ON api_request_log(created_at);

-- Webhook subscriptions
CREATE TABLE webhooks (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id),
    url             TEXT NOT NULL,
    events          JSONB NOT NULL DEFAULT '[]',  -- ["payment.received", "lease.created", "work_order.updated"]
    secret          VARCHAR(64) NOT NULL,         -- HMAC signing secret
    is_active       BOOLEAN NOT NULL DEFAULT true,
    last_triggered_at TIMESTAMPTZ,
    failure_count   INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webhooks_user ON webhooks(user_id);
