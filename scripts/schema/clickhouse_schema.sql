-- ============================================================================
-- ClickHouse Schema: DevOps Monitoring & Distributed Tracing Platform
-- Multi-Tenant Time-Series Storage Engine for Logs, Traces (Spans) & Metrics
-- ============================================================================

CREATE DATABASE IF NOT EXISTS telemetry;
USE telemetry;

-- ----------------------------------------------------------------------------
-- 1. TELEMETRY LOGS TABLE
-- Stores application & system logs with structured attributes & full text
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS telemetry.telemetry_logs
(
    tenant_id          String                   CODEC(ZSTD(1)),
    service_name       LowCardinality(String),
    environment        LowCardinality(String),
    timestamp          DateTime64(6, 'UTC')     CODEC(DoubleDelta, ZSTD(1)),
    trace_id           String                   CODEC(ZSTD(1)),
    span_id            String                   CODEC(ZSTD(1)),
    severity_text      LowCardinality(String),
    severity_number    UInt8                    CODEC(ZSTD(1)),
    body               String                   CODEC(ZSTD(3)),
    attributes         Map(String, String)      CODEC(ZSTD(1)),
    resource_attributes Map(String, String)     CODEC(ZSTD(1)),
    created_at         DateTime DEFAULT now()   CODEC(DoubleDelta, ZSTD(1)),

    -- Bloom filter indexes for fast searching
    INDEX idx_trace_id trace_id TYPE bloom_filter(0.01) GRANULARITY 1,
    INDEX idx_body body TYPE tokenbf(30720, 2, 0) GRANULARITY 1,
    INDEX idx_severity severity_text TYPE set(10) GRANULARITY 1
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(timestamp)
PRIMARY KEY (tenant_id, service_name)
ORDER BY (tenant_id, service_name, timestamp, severity_text)
TTL timestamp + INTERVAL 30 DAY
SETTINGS index_granularity = 8192;


-- ----------------------------------------------------------------------------
-- 2. TELEMETRY SPANS TABLE (DISTRIBUTED TRACING)
-- Stores individual span execution details & latency lifecycles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS telemetry.telemetry_spans
(
    tenant_id          String                   CODEC(ZSTD(1)),
    service_name       LowCardinality(String),
    environment        LowCardinality(String),
    timestamp          DateTime64(6, 'UTC')     CODEC(DoubleDelta, ZSTD(1)),
    trace_id           String                   CODEC(ZSTD(1)),
    span_id            String                   CODEC(ZSTD(1)),
    parent_span_id     String                   CODEC(ZSTD(1)),
    span_name          LowCardinality(String),
    span_kind          LowCardinality(String),  -- SERVER, CLIENT, PRODUCER, CONSUMER, INTERNAL
    duration_ms        Float64                  CODEC(Gorilla, ZSTD(1)),
    status_code        LowCardinality(String),  -- UNSET, OK, ERROR
    status_message     String                   CODEC(ZSTD(1)),
    attributes         Map(String, String)      CODEC(ZSTD(1)),
    events             Array(Tuple(
                           timestamp DateTime64(6, 'UTC'),
                           name String,
                           attributes Map(String, String)
                       )),
    created_at         DateTime DEFAULT now()   CODEC(DoubleDelta, ZSTD(1)),

    -- Indexes for trace graph construction & filtering
    INDEX idx_trace_id trace_id TYPE bloom_filter(0.01) GRANULARITY 1,
    INDEX idx_span_name span_name TYPE set(100) GRANULARITY 1,
    INDEX idx_status status_code TYPE set(5) GRANULARITY 1
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(timestamp)
PRIMARY KEY (tenant_id, service_name)
ORDER BY (tenant_id, service_name, timestamp, trace_id, span_id)
TTL timestamp + INTERVAL 30 DAY
SETTINGS index_granularity = 8192;


-- ----------------------------------------------------------------------------
-- 3. TELEMETRY METRICS TABLE
-- Stores system counters, gauges, and latency histograms
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS telemetry.telemetry_metrics
(
    tenant_id          String                   CODEC(ZSTD(1)),
    service_name       LowCardinality(String),
    environment        LowCardinality(String),
    timestamp          DateTime64(3, 'UTC')     CODEC(DoubleDelta, ZSTD(1)),
    metric_name        LowCardinality(String),
    metric_type        LowCardinality(String),  -- GAUGE, COUNTER, HISTOGRAM
    value              Float64                  CODEC(Gorilla, ZSTD(1)),
    labels             Map(String, String)      CODEC(ZSTD(1)),
    created_at         DateTime DEFAULT now()   CODEC(DoubleDelta, ZSTD(1)),

    INDEX idx_metric_name metric_name TYPE set(200) GRANULARITY 1
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(timestamp)
PRIMARY KEY (tenant_id, service_name)
ORDER BY (tenant_id, service_name, metric_name, timestamp)
TTL timestamp + INTERVAL 90 DAY
SETTINGS index_granularity = 8192;


-- ----------------------------------------------------------------------------
-- 4. MATERIALIZED VIEWS FOR REAL-TIME ALERTING & ANOMALY DETECTION
-- Pre-aggregates 1-minute HTTP request stats (RPS, 5xx Count, Latency P50/P95/P99)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS telemetry.service_metrics_1m_aggregates
(
    tenant_id          String,
    service_name       LowCardinality(String),
    minute             DateTime,
    total_requests     AggregateFunction(count, UInt8),
    error_5xx_count    AggregateFunction(countIf, UInt8, UInt8),
    duration_quantiles AggregateFunction(quantiles(0.50, 0.95, 0.99), Float64)
)
ENGINE = AggregatingMergeTree()
PARTITION BY toYYYYMM(minute)
PRIMARY KEY (tenant_id, service_name)
ORDER BY (tenant_id, service_name, minute)
TTL minute + INTERVAL 180 DAY;

CREATE MATERIALIZED VIEW IF NOT EXISTS telemetry.service_metrics_1m_mv
TO telemetry.service_metrics_1m_aggregates
AS SELECT
    tenant_id,
    service_name,
    toStartOfMinute(timestamp) AS minute,
    countState(1) AS total_requests,
    countIfState(1, status_code = 'ERROR' OR startsWith(attributes['http.status_code'], '5')) AS error_5xx_count,
    quantilesState(0.50, 0.95, 0.99)(duration_ms) AS duration_quantiles
FROM telemetry.telemetry_spans
GROUP BY tenant_id, service_name, minute;
