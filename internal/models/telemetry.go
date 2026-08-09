package models

import "time"

// LogPayload represents a single log entry submitted to the ingestion pipeline.
type LogPayload struct {
	Timestamp          time.Time         `json:"timestamp"`
	ServiceName        string            `json:"service_name"`
	Environment        string            `json:"environment"`
	SeverityText       string            `json:"severity_text"`
	SeverityNumber     uint8             `json:"severity_number"`
	Body               string            `json:"body"`
	TraceID            string            `json:"trace_id,omitempty"`
	SpanID             string            `json:"span_id,omitempty"`
	Attributes         map[string]string `json:"attributes,omitempty"`
	ResourceAttributes map[string]string `json:"resource_attributes,omitempty"`
	TenantID           string            `json:"tenant_id,omitempty"`
}

// SpanEvent represents an inline event attached to a trace span.
type SpanEvent struct {
	Timestamp  time.Time         `json:"timestamp"`
	Name       string            `json:"name"`
	Attributes map[string]string `json:"attributes,omitempty"`
}

// SpanPayload represents a single distributed tracing span.
type SpanPayload struct {
	TraceID       string            `json:"trace_id"`
	SpanID        string            `json:"span_id"`
	ParentSpanID  string            `json:"parent_span_id,omitempty"`
	SpanName      string            `json:"span_name"`
	SpanKind      string            `json:"span_kind"` // SERVER, CLIENT, PRODUCER, CONSUMER, INTERNAL
	ServiceName   string            `json:"service_name"`
	Environment   string            `json:"environment"`
	Timestamp     time.Time         `json:"timestamp"`
	DurationMS    float64           `json:"duration_ms"`
	StatusCode    string            `json:"status_code"` // UNSET, OK, ERROR
	StatusMessage string            `json:"status_message,omitempty"`
	Attributes    map[string]string `json:"attributes,omitempty"`
	Events        []SpanEvent       `json:"events,omitempty"`
	TenantID      string            `json:"tenant_id,omitempty"`
}

// MetricPayload represents a single metric sample point.
type MetricPayload struct {
	MetricName  string            `json:"metric_name"`
	MetricType  string            `json:"metric_type"` // GAUGE, COUNTER, HISTOGRAM
	Value       float64           `json:"value"`
	ServiceName string            `json:"service_name"`
	Environment string            `json:"environment"`
	Timestamp   time.Time         `json:"timestamp"`
	Labels      map[string]string `json:"labels,omitempty"`
	TenantID    string            `json:"tenant_id,omitempty"`
}

// IngestBatchRequest allows clients to submit multiple telemetry items in a single HTTP call.
type IngestBatchRequest struct {
	Logs    []LogPayload    `json:"logs,omitempty"`
	Spans   []SpanPayload   `json:"spans,omitempty"`
	Metrics []MetricPayload `json:"metrics,omitempty"`
}

// IngestResponse represents the standard API response for ingestion endpoints.
type IngestResponse struct {
	Status         string `json:"status"`
	ProcessedCount int    `json:"processed_count"`
	Message        string `json:"message,omitempty"`
}
