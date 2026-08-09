# Architecture Documentation: DevOps Monitoring & Distributed Tracing Platform

## 1. System Overview & Design Principles

The **DevOps Monitoring & Distributed Tracing Platform** is a high-throughput, multi-tenant Micro-SaaS platform designed for real-time observability across Cloud Infrastructure, Microservices, and Applications. It processes **Logs**, **Metrics**, and **Distributed Traces** using a modern stream processing pipeline built on **Go**, **Apache Kafka**, **Vector**, **ClickHouse**, and **Next.js**.

### Core Architecture Principles:
- **Zero Impact on Monitored Apps**: Non-blocking asynchronous batch ingestion with circuit breakers.
- **High Throughput & Backpressure**: Kafka buffers sudden traffic spikes (e.g., flash sales, system outages).
- **Columnar Storage Efficiency**: ClickHouse MergeTree engine achieves 10x compression and sub-second analytical queries.
- **Multi-Tenancy Isolation**: Logical separation via Tenant Indexing `(tenant_id, service_name, timestamp)` with strict security checks.
- **Open Standard Compatibility**: Native support for OpenTelemetry (OTLP gRPC/HTTP) and lightweight REST APIs.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientApps["Client Applications & Services"]
        App1["App / Service A (OTel SDK)"]
        App2["App / Service B (Custom SDK / REST)"]
        App3["K8s / Infrastructure Agent"]
    end

    subgraph IngestionLayer["Ingestion Layer (Go Services)"]
        Collector["OTLP & REST Ingestion Collector (Go)"]
        RateLimiter["Rate Limiter & Tenant Auth Guard"]
    end

    subgraph BufferLayer["Message Buffer & Stream Pipeline"]
        Kafka["Apache Kafka Cluster"]
        TopicLogs["Topic: telemetry.logs"]
        TopicTraces["Topic: telemetry.traces"]
        TopicMetrics["Topic: telemetry.metrics"]
        Vector["Vector Processing Pipeline (Rust)"]
    end

    subgraph StorageLayer["Storage & Data Layer"]
        ClickHouse[("ClickHouse Cluster\n(Logs, Traces, Metrics)")]
        PostgreSQL[("PostgreSQL\n(Tenant Metadata, Auth, Alert Rules)")]
        Redis[("Redis\n(Caching, Realtime Session, Rate Limit Keys)")]
    end

    subgraph AlertEngine["Alerting & Anomaly Engine"]
        AlertWorker["Periodic Alert Evaluator (Go)"]
        AnomalyAlgo["EWMA / Z-Score Anomaly Detector"]
        NotificationWorker["Notification Queue & Workers"]
        Telegram["Telegram Bot"]
        Slack["Slack Webhooks"]
        Email["Email Service (SMTP/Resend)"]
    end

    subgraph VisualLayer["UI Dashboard & API Layer"]
        APIService["Query API Service (Go / Next.js Route Handlers)"]
        SSEHub["SSE / WebSocket Streaming Hub"]
        DashboardUI["Next.js Web Dashboard\n(ECharts, D3.js Flamegraph)"]
    end

    %% Flow Connections
    App1 -->|OTLP gRPC/HTTP| Collector
    App2 -->|HTTP REST Payload| Collector
    App3 -->|Syslog / OTLP| Collector

    Collector --> RateLimiter
    RateLimiter -->|Validated Events| Kafka

    Kafka --> TopicLogs
    Kafka --> TopicTraces
    Kafka --> TopicMetrics

    TopicLogs --> Vector
    TopicTraces --> Vector
    TopicMetrics --> Vector

    Vector -->|Batch Insert (N-sec / M-rows)| ClickHouse

    ClickHouse -->|Materialized Views (Aggregated Metrics)| AlertWorker
    AlertWorker --> AnomalyAlgo
    PostgreSQL -->|Fetch Rules & Tenant Settings| AlertWorker
    AlertWorker -->|Trigger Alert Event| NotificationWorker
    NotificationWorker --> Telegram
    NotificationWorker --> Slack
    NotificationWorker --> Email

    DashboardUI -->|HTTPS Query API| APIService
    APIService -->|Read Metadata & Auth| PostgreSQL
    APIService -->|Fast Analytical Queries| ClickHouse
    DashboardUI <-->|Live Log Tailing / SSE Streams| SSEHub
    TopicLogs -.->|Realtime Log Tail| SSEHub
```

---

## 3. Detailed Dataflow Sequence

### A. Ingestion to Storage Sequence

```mermaid
sequenceDiagram
    autonumber
    participant App as Client Application SDK
    participant Collector as Go Collector Service
    participant Redis as Redis (Auth & Rate Limit)
    participant Kafka as Kafka Buffer Topic
    participant Vector as Vector Processing Pipeline
    participant CH as ClickHouse Columnar Store

    App->>Collector: Send Telemetry Payload (OTLP / JSON REST)
    Collector->>Redis: Validate x-tenant-api-key & Check Rate Limit
    alt API Key Invalid or Rate Limit Exceeded
        Redis-->>Collector: Deny Access
        Collector-->>App: 401 Unauthorized / 429 Too Many Requests
    else Valid & Under Rate Limit
        Redis-->>Collector: Allow Access
        Collector->>Kafka: Produce Event to Topic (telemetry.logs / traces / metrics)
        Collector-->>App: 202 Accepted (Async Processing)
    end

    loop Asynchronous Consumer Batching
        Vector->>Kafka: Consume Telemetry Batches
        Vector->>Vector: Parse JSON, Enrich GeoIP/UserAgent, Format Timestamp
        Vector->>CH: Multi-row Batch Insert into MergeTree Tables
    end
```

### B. Real-Time Alerting & Anomaly Detection Sequence

```mermaid
sequenceDiagram
    autonumber
    participant CH as ClickHouse Materialized Views
    participant PG as PostgreSQL (Rules)
    participant Alert as Go Alert Evaluator Engine
    participant Queue as Redis Notification Queue
    participant Notify as Notification Worker
    participant User as Telegram / Slack / Email

    loop Every 30 Seconds
        Alert->>PG: Fetch Active Alert Rules per Tenant
        Alert->>CH: Query Aggregated Metrics & 5xx Error Rates (Last 5m vs 1h Baseline)
        Alert->>Alert: Compute EWMA & Z-Score Anomaly Thresholds
        alt Anomaly Detected (e.g. Error Rate > Baseline + 3*StdDev)
            Alert->>Queue: Push Alert Event Payload
        end
    end

    Queue->>Notify: Consume Alert Task
    Notify->>User: Format & Send Alert Card to Telegram / Slack / Email
```

---

## 4. Component Technical Specifications

| Layer / Component | Technology | Primary Role & Responsibilities |
| :--- | :--- | :--- |
| **Ingestion Engine** | **Go (Golang)** | High-concurrency gRPC/HTTP server receiving OTLP & custom REST payloads; authenticates tenant API keys via Redis; pushes raw events to Kafka. Entrypoint: [main.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/cmd/collector/main.go), OTLP Protocol Handler: [otlp.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/handlers/otlp.go), Handlers: [ingest.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/handlers/ingest.go), Middlewares: [auth.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/middleware/auth.go), [ratelimit.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/middleware/ratelimit.go) |
| **Message Broker** | **Apache Kafka** (or Redpanda) | High-throughput, distributed event buffer preventing database overload during traffic spikes. Init script: [init-topics.sh](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/scripts/kafka/init-topics.sh) |
| **Stream Processing** | **Vector** (Rust) | Light-footprint collector & transformer that parses, enriches, and batches raw events into ClickHouse. Config: [vector.yaml](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/configs/vector/vector.yaml), Orchestration: [docker-compose.yml](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/docker-compose.yml) |
| **Primary Storage & Query** | **ClickHouse & Lucene Transpiler** | Columnar time-series database storing `logs`, `spans`, and `metrics` with `(tenant_id, service_name, timestamp)` indexing. Schema: [clickhouse_schema.sql](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/scripts/schema/clickhouse_schema.sql), Lucene Search Transpiler: [parser.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/query/parser.go) |
| **Metadata Storage** | **PostgreSQL** | Relational DB storing users, tenants, API keys, dashboard configurations, and alert rules. Schema: [postgres_schema.sql](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/scripts/schema/postgres_schema.sql) |
| **Cache & State** | **Redis** | In-memory cache for API key validation, rate-limiting tokens, and real-time SSE session management. |
| **Alert Evaluator** | **Go Worker** | Background daemon executing anomaly detection queries (EWMA / Z-Score) against ClickHouse Materialized Views every 30s. Entrypoint: [main.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/cmd/alerter/main.go), Algorithms: [anomaly.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/alerting/anomaly.go), Evaluator: [evaluator.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/alerting/evaluator.go), Notifications: [notifier.go](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/internal/alerting/notifier.go) |
| **Frontend UI** | **Next.js (React)** | SSR & CSR Web Dashboard featuring interactive ECharts, SSE Live Log Tailing, D3.js Flamegraphs, and Custom Dashboard Builder. Main Dashboard: [page.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/app/page.tsx), Dashboard Builder: [DashboardBuilder.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/DashboardBuilder.tsx), Components: [Navbar.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/Navbar.tsx), [MetricsOverview.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/MetricsOverview.tsx), [TimeSeriesChart.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/TimeSeriesChart.tsx), [LogExplorer.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/LogExplorer.tsx), [TraceFlamegraph.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/TraceFlamegraph.tsx), [AlertCenter.tsx](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/web/src/components/AlertCenter.tsx) |

---

## 5. Security, Multi-Tenancy & Reliability

1. **Tenant Isolation**:
   - Every telemetry record carries a `tenant_id` field.
   - ClickHouse queries enforced via row-level filtering (`WHERE tenant_id = ?`).
2. **Circuit Breaking & Resilience**:
   - Client SDKs drop telemetry locally if the collector is unreachable or returns 429 errors to avoid crashing client applications.
3. **Data Retention Policy**:
   - Automatic TTL on ClickHouse tables (e.g., `TTL timestamp + INTERVAL 30 DAY` for raw logs, `90 DAY` for aggregated metrics).
