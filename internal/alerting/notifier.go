package alerting

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"
)

type AlertPayload struct {
	RuleID        string        `json:"rule_id"`
	RuleName      string        `json:"rule_name"`
	TenantID      string        `json:"tenant_id"`
	ServiceName   string        `json:"service_name"`
	MetricType    string        `json:"metric_type"`
	Severity      string        `json:"severity"` // CRITICAL, WARNING, INFO
	CurrentValue  float64       `json:"current_value"`
	ThresholdVal  float64       `json:"threshold_value"`
	Anomaly       AnomalyResult `json:"anomaly_details"`
	TriggeredAt   time.Time     `json:"triggered_at"`
}

type Notifier interface {
	SendTelegram(ctx context.Context, botToken, chatID string, alert AlertPayload) error
	SendSlack(ctx context.Context, webhookURL string, alert AlertPayload) error
	SendEmail(ctx context.Context, recipientEmail string, alert AlertPayload) error
}

type DefaultNotifier struct {
	client *http.Client
}

func NewNotifier() *DefaultNotifier {
	return &DefaultNotifier{
		client: &http.Client{Timeout: 10 * time.Second},
	}
}

// SendTelegram dispatches a MarkdownV2 alert card to Telegram Bot API.
func (n *DefaultNotifier) SendTelegram(ctx context.Context, botToken, chatID string, alert AlertPayload) error {
	if botToken == "" || chatID == "" {
		log.Printf("[MOCK TELEGRAM] Tenant: %s | Rule: %s | Severity: %s | Value: %.2f",
			alert.TenantID, alert.RuleName, alert.Severity, alert.CurrentValue)
		return nil
	}

	msgText := fmt.Sprintf(
		"🚨 *ALERT TRIGGERED: %s*\n\n"+
			"*Tenant:* `%s`\n"+
			"*Service:* `%s`\n"+
			"*Severity:* %s\n"+
			"*Metric:* `%s`\n"+
			"*Current Value:* `%.2f` (Threshold: `%.2f`)\n"+
			"*Details:* %s\n"+
			"*Time:* %s",
		alert.RuleName,
		alert.TenantID,
		alert.ServiceName,
		alert.Severity,
		alert.MetricType,
		alert.CurrentValue,
		alert.ThresholdVal,
		alert.Anomaly.Message,
		alert.TriggeredAt.Format(time.RFC3339),
	)

	url := fmt.Sprintf("https://api.telegram.org/bot%s/sendMessage", botToken)
	bodyMap := map[string]string{
		"chat_id":    chatID,
		"text":       msgText,
		"parse_mode": "Markdown",
	}

	jsonBytes, err := json.Marshal(bodyMap)
	if err != nil {
		return err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewBuffer(jsonBytes))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := n.client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to dispatch telegram alert: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("telegram API returned HTTP status %d", resp.StatusCode)
	}

	return nil
}

// SendSlack dispatches a Slack Block Kit formatted message payload.
func (n *DefaultNotifier) SendSlack(ctx context.Context, webhookURL string, alert AlertPayload) error {
	if webhookURL == "" {
		log.Printf("[MOCK SLACK] Tenant: %s | Rule: %s | Severity: %s | Value: %.2f",
			alert.TenantID, alert.RuleName, alert.Severity, alert.CurrentValue)
		return nil
	}

	slackBody := map[string]interface{}{
		"text": fmt.Sprintf("🚨 Alert: %s (%s)", alert.RuleName, alert.Severity),
		"blocks": []map[string]interface{}{
			{
				"type": "header",
				"text": map[string]string{
					"type":  "plain_text",
					"text":  fmt.Sprintf("🚨 Alert: %s", alert.RuleName),
					"emoji": "true",
				},
			},
			{
				"type": "section",
				"fields": []map[string]string{
					{"type": "mrkdwn", "text": fmt.Sprintf("*Service:*\n%s", alert.ServiceName)},
					{"type": "mrkdwn", "text": fmt.Sprintf("*Severity:*\n%s", alert.Severity)},
					{"type": "mrkdwn", "text": fmt.Sprintf("*Current Value:*\n%.2f", alert.CurrentValue)},
					{"type": "mrkdwn", "text": fmt.Sprintf("*Threshold:*\n%.2f", alert.ThresholdVal)},
				},
			},
		},
	}

	jsonBytes, err := json.Marshal(slackBody)
	if err != nil {
		return err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, webhookURL, bytes.NewBuffer(jsonBytes))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := n.client.Do(req)
	if err != nil {
		return fmt.Errorf("failed to dispatch slack alert: %w", err)
	}
	defer resp.Body.Close()

	return nil
}

// SendEmail handles email notification dispatching.
func (n *DefaultNotifier) SendEmail(ctx context.Context, recipientEmail string, alert AlertPayload) error {
	log.Printf("[MOCK EMAIL] Sent to: %s | Alert: %s | Tenant: %s | Value: %.2f",
		recipientEmail, alert.RuleName, alert.TenantID, alert.CurrentValue)
	return nil
}
