package alerting

import (
	"context"
	"log"
	"time"
)

type AlertRule struct {
	ID             string    `json:"id"`
	TenantID       string    `json:"tenant_id"`
	Name           string    `json:"name"`
	ServiceName    string    `json:"service_name"`
	MetricType     string    `json:"metric_type"`    // ERROR_5XX_RATE, P95_LATENCY
	ConditionType  string    `json:"condition_type"` // STATIC_THRESHOLD, ANOMALY_EWMA, ANOMALY_ZSCORE
	ThresholdValue float64   `json:"threshold_value"`
	WindowMinutes  int       `json:"window_minutes"`
	Severity       string    `json:"severity"`
	IsEnabled      bool      `json:"is_enabled"`
}

type AlertEvaluator struct {
	notifier Notifier
	interval time.Duration
}

func NewAlertEvaluator(n Notifier, interval time.Duration) *AlertEvaluator {
	return &AlertEvaluator{
		notifier: n,
		interval: interval,
	}
}

// StartEvaluationLoop runs periodic rule checks every interval (e.g. 30s).
func (e *AlertEvaluator) StartEvaluationLoop(ctx context.Context) {
	ticker := time.NewTicker(e.interval)
	defer ticker.Stop()

	log.Printf("Alert Evaluation Loop Started (Interval: %v)", e.interval)

	for {
		select {
		case <-ctx.Done():
			log.Println("Alert Evaluation Loop Stopping...")
			return
		case <-ticker.C:
			e.evaluateAllRules(ctx)
		}
	}
}

func (e *AlertEvaluator) evaluateAllRules(ctx context.Context) {
	// For production, queries active rules from PostgreSQL and aggregated stats from ClickHouse
	mockRules := getMockRules()

	for _, rule := range mockRules {
		if !rule.IsEnabled {
			continue
		}
		e.evaluateSingleRule(ctx, rule)
	}
}

func (e *AlertEvaluator) evaluateSingleRule(ctx context.Context, rule AlertRule) {
	// Simulated current minute metric and 1-hour baseline points
	currentValue := 8.5 // e.g. 8.5% error rate or 850ms latency
	historicalBaseline := []float64{1.2, 1.5, 1.1, 1.3, 1.4, 1.2, 1.6, 1.3, 1.5}

	var result AnomalyResult

	switch rule.ConditionType {
	case "ANOMALY_ZSCORE":
		result = CalculateZScore(currentValue, historicalBaseline, rule.ThresholdValue)
	case "ANOMALY_EWMA":
		result = CalculateEWMA(currentValue, historicalBaseline, 0.2, rule.ThresholdValue)
	default:
		// Static threshold
		isAnomaly := currentValue >= rule.ThresholdValue
		result = AnomalyResult{
			IsAnomaly:    isAnomaly,
			CurrentValue: currentValue,
			Message:      "Static threshold exceeded",
		}
	}

	if result.IsAnomaly {
		payload := AlertPayload{
			RuleID:        rule.ID,
			RuleName:      rule.Name,
			TenantID:      rule.TenantID,
			ServiceName:   rule.ServiceName,
			MetricType:    rule.MetricType,
			Severity:      rule.Severity,
			CurrentValue:  currentValue,
			ThresholdVal:  rule.ThresholdValue,
			Anomaly:       result,
			TriggeredAt:   time.Now().UTC(),
		}

		log.Printf("[ALERT TRIGGERED] Tenant: %s | Rule: %s | Service: %s | Score: %.2f",
			payload.TenantID, payload.RuleName, payload.ServiceName, payload.CurrentValue)

		// Dispatch notifications
		_ = e.notifier.SendTelegram(ctx, "", "", payload)
		_ = e.notifier.SendSlack(ctx, "", payload)
	}
}

func getMockRules() []AlertRule {
	return []AlertRule{
		{
			ID:             "rule-101",
			TenantID:       "tenant-default-uuid",
			Name:           "High 5xx Error Rate Spike",
			ServiceName:    "order-service",
			MetricType:     "ERROR_5XX_RATE",
			ConditionType:  "ANOMALY_ZSCORE",
			ThresholdValue: 3.0, // 3 standard deviations
			WindowMinutes:  5,
			Severity:       "CRITICAL",
			IsEnabled:      true,
		},
		{
			ID:             "rule-102",
			TenantID:       "tenant-default-uuid",
			Name:           "P95 Latency Degradation",
			ServiceName:    "payment-gateway",
			MetricType:     "P95_LATENCY",
			ConditionType:  "ANOMALY_EWMA",
			ThresholdValue: 2.0, // 2x moving average
			WindowMinutes:  5,
			Severity:       "WARNING",
			IsEnabled:      true,
		},
	}
}
