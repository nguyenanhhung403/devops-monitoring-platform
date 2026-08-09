package producer

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"devops-platform/internal/models"
)

type TelemetryProducer interface {
	ProduceLog(ctx context.Context, tenantID string, payload models.LogPayload) error
	ProduceSpan(ctx context.Context, tenantID string, payload models.SpanPayload) error
	ProduceMetric(ctx context.Context, tenantID string, payload models.MetricPayload) error
}

type KafkaProducer struct {
	brokers []string
	dryRun  bool
}

func NewKafkaProducer(brokers string, dryRun bool) *KafkaProducer {
	return &KafkaProducer{
		brokers: []string{brokers},
		dryRun:  dryRun,
	}
}

func (p *KafkaProducer) ProduceLog(ctx context.Context, tenantID string, payload models.LogPayload) error {
	payload.TenantID = tenantID
	data, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal log payload: %w", err)
	}

	if p.dryRun {
		log.Printf("[DRY-RUN KAFKA] [Topic: telemetry.logs] Tenant: %s | Severity: %s | Service: %s | Body: %s",
			tenantID, payload.SeverityText, payload.ServiceName, payload.Body)
		return nil
	}

	// Kafka Producer Produce call (using confluent-kafka-go or segmentio/kafka-go)
	_ = data
	return nil
}

func (p *KafkaProducer) ProduceSpan(ctx context.Context, tenantID string, payload models.SpanPayload) error {
	payload.TenantID = tenantID
	data, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal span payload: %w", err)
	}

	if p.dryRun {
		log.Printf("[DRY-RUN KAFKA] [Topic: telemetry.traces] Tenant: %s | TraceID: %s | Span: %s | Latency: %.2fms",
			tenantID, payload.TraceID, payload.SpanName, payload.DurationMS)
		return nil
	}

	_ = data
	return nil
}

func (p *KafkaProducer) ProduceMetric(ctx context.Context, tenantID string, payload models.MetricPayload) error {
	payload.TenantID = tenantID
	data, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("failed to marshal metric payload: %w", err)
	}

	if p.dryRun {
		log.Printf("[DRY-RUN KAFKA] [Topic: telemetry.metrics] Tenant: %s | Metric: %s | Type: %s | Value: %.2f",
			tenantID, payload.MetricName, payload.MetricType, payload.Value)
		return nil
	}

	_ = data
	return nil
}
