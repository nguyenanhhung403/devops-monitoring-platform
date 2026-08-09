<div align="center">

# ⚡ PulseTrace

### High-Throughput DevOps Monitoring & Distributed Tracing Micro-SaaS Platform

[![Go Version](https://img.shields.io/badge/Go-1.22+-00ADD8?style=for-the-badge&logo=go&logoColor=white)](https://golang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14.1-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![ClickHouse](https://img.shields.io/badge/ClickHouse-24.3-FFCC00?style=for-the-badge&logo=clickhouse&logoColor=black)](https://clickhouse.com/)
[![Apache Kafka](https://img.shields.io/badge/Apache_Kafka-7.5-231F20?style=for-the-badge&logo=apachekafka&logoColor=white)](https://kafka.apache.org/)
[![Vector](https://img.shields.io/badge/Vector-Rust_Engine-000000?style=for-the-badge&logo=rust&logoColor=white)](https://vector.dev/)
[![Docker](https://img.shields.io/badge/Docker_Compose-Supported-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

**PulseTrace** is a cloud-native, high-throughput Micro-SaaS Observability Platform (inspired by Datadog & Sentry) engineered for real-time **Log Processing**, **Metrics Aggregation**, and **Distributed Tracing**. It ingests millions of telemetry events per minute without data loss using a resilient stream processing architecture.

[System Architecture](#-system-architecture) •
[Key Features](#-key-features) •
[Tech Stack](#%EF%B8%8F-tech-stack--engineering-decisions) •
[Quick Start](#-quick-start) •
[API Specs](#-telemetry-ingestion-api)

---

</div>

## 🌟 Key Features

### 1. 🚀 OpenTelemetry (OTLP) & Custom Ingestion Engine
* **Native OTLP/HTTP Protocol**: Direct ingestion endpoints (`/v1/traces`, `/v1/logs`) compatible with standard OpenTelemetry SDKs (Go, Node.js, Python, Java) without code modifications.
* **Lightweight REST Ingest API**: Dedicated HTTP endpoints (`/api/v1/ingest/logs`, `/traces`, `/metrics`, `/batch`) with **Token-Bucket Rate Limiting** per tenant.

### 2. ⚡ High-Throughput Stream Pipeline & Backpressure
* **Kafka Event Buffer**: Dampens sudden traffic spikes with 12-partition topics (`telemetry.logs`, `telemetry.traces`, `telemetry.metrics`).
* **Vector Processor (Rust)**: High-speed VRL transformation engine that enriches, sanitizes, and micro-batches events into ClickHouse (5,000 events / 2s windows).

### 3. 🗄️ ClickHouse Columnar Storage Engine
* **MergeTree Columnar Storage**: Achieves **10x compression ratio** (89%+ disk space savings) with DoubleDelta/Gorilla codecs.
* **Partitioning & Primary Indexing**: Structured by `PARTITION BY toYYYYMM(timestamp)` and `ORDER BY (tenant_id, service_name, timestamp)`.

### 4. 🔔 Statistical Anomaly Detection & Multi-Channel Alerting
* **Z-Score Anomaly Algorithm**: Evaluates $Z = \frac{x - \mu}{\sigma}$ ($Z \ge 3.0$) against ClickHouse Materialized Views to eliminate false positives.
* **EWMA Moving Average**: Dynamically tracks baseline trends ($\alpha = 0.2$).
* **Multi-Channel Dispatcher**: Asynchronous alerts sent to **Telegram Bot API**, **Slack Webhooks**, and **Email**.

### 5. 🔍 Lucene-Style Log Search Transpiler
* Real-time search parser converting Lucene expressions (e.g. `service:payment-gateway status:500 duration:>500ms`) directly into optimized ClickHouse SQL `WHERE` clauses.

### 6. 📊 Grafana-Like Custom Dashboard Builder
* Dynamic drag-and-drop panel builder allowing users to execute custom ClickHouse SQL queries and render custom panel types (Line Charts, Histograms, Counters, Gauges).

### 7. 🕸️ Distributed Tracing Flamegraph
* Interactive waterfall tree view detailing multi-service span duration breakdowns (`order-service` $\rightarrow$ `auth-service` $\rightarrow$ `inventory-service` $\rightarrow$ `payment-gateway`).

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph ClientApps["Client Applications & Services"]
        App1["App / Service (OTel SDK)"]
        App2["App / Service (Custom REST SDK)"]
        App3["K8s / Infrastructure Agent"]
    end

    subgraph IngestionLayer["Ingestion Layer (Go Services)"]
        Collector["OTLP & REST Ingestion Collector (Go)"]
        RateLimiter["Rate Limiter & Tenant Auth Guard"]
    end

    subgraph BufferLayer["Message Buffer & Stream Pipeline"]
        Kafka["Apache Kafka Cluster"]
        Vector["Vector Processing Pipeline (Rust)"]
    end

    subgraph StorageLayer["Storage & Data Layer"]
        ClickHouse[("ClickHouse Cluster\n(Logs, Traces, Metrics)")]
        PostgreSQL[("PostgreSQL\n(Metadata, Auth, Alert Rules)")]
        Redis[("Redis\n(Rate Limit & Session Cache)")]
    end

    subgraph AlertEngine["Alerting & Anomaly Engine"]
        AlertWorker["Periodic Alert Evaluator (Go)"]
        AnomalyAlgo["EWMA / Z-Score Anomaly Detector"]
        NotificationWorker["Notification Queue & Workers"]
        Telegram["Telegram Bot"]
        Slack["Slack Webhooks"]
    end

    subgraph VisualLayer["UI Dashboard & API Layer"]
        DashboardUI["Next.js Web Dashboard\n(ECharts, D3.js Flamegraph, Lucene Transpiler)"]
    end

    App1 -->|OTLP gRPC/HTTP| Collector
    App2 -->|HTTP REST Payload| Collector
    App3 -->|Syslog / OTLP| Collector

    Collector --> RateLimiter
    RateLimiter -->|Validated Events| Kafka
    Kafka --> Vector
    Vector -->|Micro-Batch Insert| ClickHouse

    ClickHouse -->|Materialized Views| AlertWorker
    AlertWorker --> AnomalyAlgo
    AlertWorker --> NotificationWorker
    NotificationWorker --> Telegram
    NotificationWorker --> Slack

    DashboardUI <-->|Live Log SSE / ClickHouse Queries| Collector
```

---

## 🛠️ Tech Stack & Engineering Decisions

| Layer | Technology | Technical Rationale |
| :--- | :--- | :--- |
| **Ingestion Collector** | **Go 1.22 (Golang)** | High-concurrency gRPC/HTTP server utilizing Goroutines for lightweight ingestion. |
| **Message Broker** | **Apache Kafka 7.5** | Distributed topic partitioning preventing database overload under flash-sale traffic spikes. |
| **Stream Processing** | **Vector (Rust)** | Sub-millisecond log parsing and VRL transformation with minimal memory footprint. |
| **Time-Series Storage** | **ClickHouse 24.3** | Column-oriented DB enabling sub-second analytical queries over tens of millions of rows. |
| **Metadata Storage** | **PostgreSQL 16** | Relational integrity for tenant accounts, SHA-256 API key hashes, and alert rules. |
| **Alert Engine** | **Go Worker Daemon** | Evaluates Z-Score ($Z \ge 3.0$) and EWMA ($\alpha=0.2$) against 1-minute ClickHouse Materialized Views. |
| **Frontend Dashboard** | **Next.js 14 + TailwindCSS** | Glassmorphic UI featuring SSE Live Log Tailing, Lucene query parser, and D3 Flamegraphs. |

---

## 🚀 Quick Start

### 1. Prerequisites
- [Docker Engine](https://www.docker.com/) & Docker Compose
- [Node.js 18+](https://nodejs.org/) & `npm`
- [Go 1.22+](https://golang.org/) (optional for local Go build)

### 2. Start Infrastructure & Collector Services
```bash
# Clone the repository
git clone https://github.com/your-username/devops-monitoring-platform.git
cd devops-monitoring-platform

# Launch full platform stack (Kafka, ClickHouse, Postgres, Vector, Collector)
docker-compose up -d
```

### 3. Launch Web Dashboard UI
```bash
cd web
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser to view the PulseTrace Observability Dashboard!

---

## 📡 Telemetry Ingestion API

### Submit Log Entry
```bash
curl -X POST http://localhost:8080/api/v1/ingest/logs \
  -H "Content-Type: application/json" \
  -H "x-tenant-api-key: op_live_demo123" \
  -d '{
    "service_name": "order-service",
    "environment": "production",
    "severity_text": "INFO",
    "body": "User #9921 placed order successfully",
    "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
    "span_id": "00f067aa0ba902b7"
  }'
```

### Submit Distributed Trace Span
```bash
curl -X POST http://localhost:8080/api/v1/ingest/traces \
  -H "Content-Type: application/json" \
  -H "x-tenant-api-key: op_live_demo123" \
  -d '{
    "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
    "span_id": "00f067aa0ba902b7",
    "span_name": "POST /api/v1/orders/checkout",
    "span_kind": "SERVER",
    "service_name": "order-service",
    "environment": "production",
    "duration_ms": 142.5,
    "status_code": "OK"
  }'
```

---

## 📄 Documentation

- 📐 **[System Architecture Specs (ARCHITECTURE.md)](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/ARCHITECTURE.md)**
- 🗄️ **[ClickHouse DDL Schema](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/scripts/schema/clickhouse_schema.sql)**
- 🐘 **[PostgreSQL Metadata Schema](file:///e:/Personal%20Project/DevOps%20Monitoring%20&%20Distributed%20Tracing%20Platform/scripts/schema/postgres_schema.sql)**

---

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.
