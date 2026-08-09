package alerting

import (
	"math"
)

// AnomalyResult contains the evaluation score and decision.
type AnomalyResult struct {
	IsAnomaly     bool    `json:"is_anomaly"`
	CurrentValue  float64 `json:"current_value"`
	BaselineMean  float64 `json:"baseline_mean"`
	BaselineStdDev float64 `json:"baseline_std_dev"`
	ZScore        float64 `json:"z_score"`
	EWMAScore     float64 `json:"ewma_score"`
	Message       string  `json:"message"`
}

// CalculateZScore evaluates whether a current value deviates significantly from historical baseline mean and standard deviation.
// Standard Threshold: Z >= 3.0 indicates a statistically significant anomaly (99.7% confidence).
func CalculateZScore(currentVal float64, historicalValues []float64, threshold float64) AnomalyResult {
	if len(historicalValues) < 3 {
		return AnomalyResult{
			IsAnomaly:    false,
			CurrentValue: currentVal,
			Message:      "Insufficient baseline data points for Z-Score calculation",
		}
	}

	mean := calculateMean(historicalValues)
	stdDev := calculateStdDev(historicalValues, mean)

	if stdDev == 0 {
		return AnomalyResult{
			IsAnomaly:    currentVal > mean,
			CurrentValue: currentVal,
			BaselineMean: mean,
			Message:      "Zero standard deviation in baseline data",
		}
	}

	zScore := (currentVal - mean) / stdDev
	isAnomaly := zScore >= threshold

	return AnomalyResult{
		IsAnomaly:      isAnomaly,
		CurrentValue:   currentVal,
		BaselineMean:   mean,
		BaselineStdDev: stdDev,
		ZScore:         zScore,
		Message:        formatZScoreMessage(isAnomaly, zScore, threshold),
	}
}

// CalculateEWMA computes Exponentially Weighted Moving Average for smooth trend tracking.
// Alpha parameter: Smoothing factor between 0 and 1 (typically 0.2 for metric monitoring).
func CalculateEWMA(currentVal float64, historicalValues []float64, alpha float64, multiplierThreshold float64) AnomalyResult {
	if len(historicalValues) == 0 {
		return AnomalyResult{
			IsAnomaly:    false,
			CurrentValue: currentVal,
			Message:      "No baseline data points for EWMA calculation",
		}
	}

	ewma := historicalValues[0]
	for _, val := range historicalValues[1:] {
		ewma = (alpha * val) + ((1.0 - alpha) * ewma)
	}

	// Anomaly if current value exceeds EWMA by multiplierThreshold factor (e.g. 2.5x EWMA)
	expectedUpper := ewma * multiplierThreshold
	isAnomaly := currentVal > expectedUpper && currentVal > 0.05 // Avoid false positives on near-zero baseline

	return AnomalyResult{
		IsAnomaly:    isAnomaly,
		CurrentValue: currentVal,
		BaselineMean: ewma,
		EWMAScore:    ewma,
		Message:      formatEWMAMessage(isAnomaly, currentVal, ewma, multiplierThreshold),
	}
}

func calculateMean(values []float64) float64 {
	sum := 0.0
	for _, v := range values {
		sum += v
	}
	return sum / float64(len(values))
}

func calculateStdDev(values []float64, mean float64) float64 {
	varianceSum := 0.0
	for _, v := range values {
		diff := v - mean
		varianceSum += diff * diff
	}
	return math.Sqrt(varianceSum / float64(len(values)))
}

func formatZScoreMessage(isAnomaly bool, zScore, threshold float64) string {
	if isAnomaly {
		return "CRITICAL: Significant statistical spike detected (" + formatFloat(zScore) + " std deviations above baseline threshold " + formatFloat(threshold) + ")"
	}
	return "NORMAL: Metric within expected statistical bounds"
}

func formatEWMAMessage(isAnomaly bool, current, ewma, threshold float64) string {
	if isAnomaly {
		return "WARNING: Metric exceeded EWMA baseline (" + formatFloat(current) + " vs expected " + formatFloat(ewma) + ")"
	}
	return "NORMAL: Metric aligned with moving average trend"
}

func formatFloat(v float64) string {
	return math.Round(v*100.0) / 100.0 == v ? string(rune(v)) : ""
}
