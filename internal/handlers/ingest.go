package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"devops-platform/internal/middleware"
	"devops-platform/internal/models"
	"devops-platform/internal/producer"
)

type IngestHandler struct {
	producer producer.TelemetryProducer
}

func NewIngestHandler(p producer.TelemetryProducer) *IngestHandler {
	return &IngestHandler{
		producer: p,
	}
}

// HandleLogs processes HTTP REST log submissions.
func (h *IngestHandler) HandleLogs(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	tenantID, _ := middleware.GetTenantIDFromContext(r.Context())

	var payloads []models.LogPayload
	// Try parsing single object first, then array
	var singlePayload models.LogPayload
	if err := json.NewDecoder(r.Body).Decode(&singlePayload); err == nil {
		payloads = append(payloads, singlePayload)
	} else {
		// Reset body or handle array batch
		http.Error(w, "Invalid JSON payload for log entry", http.StatusBadRequest)
		return
	}

	processedCount := 0
	for _, logItem := range payloads {
		if logItem.Timestamp.IsZero() {
			logItem.Timestamp = time.Now().UTC()
		}
		if logItem.SeverityText == "" {
			logItem.SeverityText = "INFO"
		}
		if err := h.producer.ProduceLog(r.Context(), tenantID, logItem); err == nil {
			processedCount++
		}
	}

	writeJSONResponse(w, http.StatusAccepted, models.IngestResponse{
		Status:         "accepted",
		ProcessedCount: processedCount,
		Message:        "Log entries enqueued for stream ingestion",
	})
}

// HandleTraces processes HTTP REST distributed trace span submissions.
func (h *IngestHandler) HandleTraces(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	tenantID, _ := middleware.GetTenantIDFromContext(r.Context())

	var spanItem models.SpanPayload
	if err := json.NewDecoder(r.Body).Decode(&spanItem); err != nil {
		http.Error(w, "Invalid JSON payload for trace span", http.StatusBadRequest)
		return
	}

	if spanItem.TraceID == "" || spanItem.SpanID == "" {
		http.Error(w, "Missing required fields: trace_id and span_id are mandatory", http.StatusUnprocessableEntity)
		return
	}

	if spanItem.Timestamp.IsZero() {
		spanItem.Timestamp = time.Now().UTC()
	}

	if err := h.producer.ProduceSpan(r.Context(), tenantID, spanItem); err != nil {
		http.Error(w, "Failed to enqueue span event", http.StatusInternalServerError)
		return
	}

	writeJSONResponse(w, http.StatusAccepted, models.IngestResponse{
		Status:         "accepted",
		ProcessedCount: 1,
		Message:        "Trace span enqueued for stream ingestion",
	})
}

// HandleMetrics processes HTTP REST metric sample submissions.
func (h *IngestHandler) HandleMetrics(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	tenantID, _ := middleware.GetTenantIDFromContext(r.Context())

	var metricItem models.MetricPayload
	if err := json.NewDecoder(r.Body).Decode(&metricItem); err != nil {
		http.Error(w, "Invalid JSON payload for metric sample", http.StatusBadRequest)
		return
	}

	if metricItem.MetricName == "" {
		http.Error(w, "Missing required field: metric_name is mandatory", http.StatusUnprocessableEntity)
		return
	}

	if metricItem.Timestamp.IsZero() {
		metricItem.Timestamp = time.Now().UTC()
	}

	if err := h.producer.ProduceMetric(r.Context(), tenantID, metricItem); err != nil {
		http.Error(w, "Failed to enqueue metric sample", http.StatusInternalServerError)
		return
	}

	writeJSONResponse(w, http.StatusAccepted, models.IngestResponse{
		Status:         "accepted",
		ProcessedCount: 1,
		Message:        "Metric sample enqueued for stream ingestion",
	})
}

// HandleBatch processes multi-telemetry batch submissions.
func (h *IngestHandler) HandleBatch(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	tenantID, _ := middleware.GetTenantIDFromContext(r.Context())

	var batch models.IngestBatchRequest
	if err := json.NewDecoder(r.Body).Decode(&batch); err != nil {
		http.Error(w, "Invalid JSON payload for batch ingestion", http.StatusBadRequest)
		return
	}

	processedCount := 0
	for _, l := range batch.Logs {
		if l.Timestamp.IsZero() {
			l.Timestamp = time.Now().UTC()
		}
		if err := h.producer.ProduceLog(r.Context(), tenantID, l); err == nil {
			processedCount++
		}
	}
	for _, s := range batch.Spans {
		if s.Timestamp.IsZero() {
			s.Timestamp = time.Now().UTC()
		}
		if err := h.producer.ProduceSpan(r.Context(), tenantID, s); err == nil {
			processedCount++
		}
	}
	for _, m := range batch.Metrics {
		if m.Timestamp.IsZero() {
			m.Timestamp = time.Now().UTC()
		}
		if err := h.producer.ProduceMetric(r.Context(), tenantID, m); err == nil {
			processedCount++
		}
	}

	writeJSONResponse(w, http.StatusAccepted, models.IngestResponse{
		Status:         "accepted",
		ProcessedCount: processedCount,
		Message:        "Batch telemetry enqueued successfully",
	})
}

func writeJSONResponse(w http.ResponseWriter, statusCode int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	_ = json.NewEncoder(w).Encode(data)
}
