#!/usr/bin/env bash
# ============================================================================
# Kafka Topics Initialization Script
# Creates topics for telemetry logs, traces, and metrics with optimal partitions
# ============================================================================

KAFKA_BOOTSTRAP_SERVER=${KAFKA_BOOTSTRAP_SERVER:-"localhost:9092"}

echo "Initializing Kafka Telemetry Topics on ${KAFKA_BOOTSTRAP_SERVER}..."

# 1. Telemetry Logs Topic (12 Partitions, 24 Hours Retention)
kafka-topics.sh --bootstrap-server "${KAFKA_BOOTSTRAP_SERVER}" --create --if-not-exists \
    --topic telemetry.logs \
    --partitions 12 \
    --replication-factor 1 \
    --config retention.ms=86400000 \
    --config compression.type=zstd

# 2. Telemetry Traces Topic (12 Partitions, 24 Hours Retention)
kafka-topics.sh --bootstrap-server "${KAFKA_BOOTSTRAP_SERVER}" --create --if-not-exists \
    --topic telemetry.traces \
    --partitions 12 \
    --replication-factor 1 \
    --config retention.ms=86400000 \
    --config compression.type=zstd

# 3. Telemetry Metrics Topic (6 Partitions, 24 Hours Retention)
kafka-topics.sh --bootstrap-server "${KAFKA_BOOTSTRAP_SERVER}" --create --if-not-exists \
    --topic telemetry.metrics \
    --partitions 6 \
    --replication-factor 1 \
    --config retention.ms=86400000 \
    --config compression.type=zstd

echo "Kafka Telemetry Topics Initialized Successfully!"
