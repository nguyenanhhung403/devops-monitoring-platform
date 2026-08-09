package query

import (
	"fmt"
	"strings"
)

// TranspileLuceneToClickHouse converts a Lucene-style search query string into a ClickHouse SQL WHERE clause.
// Examples:
// - "service:payment-gateway AND status:500" -> "service_name = 'payment-gateway' AND attributes['http.status_code'] = '500'"
// - "duration:>500ms" -> "duration_ms > 500"
// - "severity:ERROR connection timeout" -> "severity_text = 'ERROR' AND body LIKE '%connection timeout%'"
func TranspileLuceneToClickHouse(tenantID string, rawQuery string) string {
	baseClause := fmt.Sprintf("tenant_id = '%s'", tenantID)

	trimmed := strings.TrimSpace(rawQuery)
	if trimmed == "" {
		return baseClause
	}

	tokens := strings.Fields(trimmed)
	var conditions []string

	for _, token := range tokens {
		if token == "AND" || token == "OR" {
			continue
		}

		if strings.Contains(token, ":") {
			parts := strings.SplitN(token, ":", 2)
			key, val := parts[0], parts[1]

			switch key {
			case "service":
				conditions = append(conditions, fmt.Sprintf("service_name = '%s'", sanitize(val)))
			case "severity", "level":
				conditions = append(conditions, fmt.Sprintf("severity_text = '%s'", strings.ToUpper(sanitize(val))))
			case "status":
				conditions = append(conditions, fmt.Sprintf("attributes['http.status_code'] = '%s'", sanitize(val)))
			case "trace_id", "trace":
				conditions = append(conditions, fmt.Sprintf("trace_id = '%s'", sanitize(val)))
			case "duration":
				op, num := parseComparisonOperator(val)
				conditions = append(conditions, fmt.Sprintf("duration_ms %s %s", op, num))
			default:
				conditions = append(conditions, fmt.Sprintf("attributes['%s'] = '%s'", sanitize(key), sanitize(val)))
			}
		} else {
			// Free text search on log body
			conditions = append(conditions, fmt.Sprintf("body LIKE '%%%s%%'", sanitize(token)))
		}
	}

	if len(conditions) == 0 {
		return baseClause
	}

	return fmt.Sprintf("%s AND (%s)", baseClause, strings.Join(conditions, " AND "))
}

func parseComparisonOperator(val string) (string, string) {
	val = strings.TrimSuffix(val, "ms")

	if strings.HasPrefix(val, ">=") {
		return ">=", strings.TrimPrefix(val, ">=")
	}
	if strings.HasPrefix(val, ">") {
		return ">", strings.TrimPrefix(val, ">")
	}
	if strings.HasPrefix(val, "<=") {
		return "<=", strings.TrimPrefix(val, "<=")
	}
	if strings.HasPrefix(val, "<") {
		return "<", strings.TrimPrefix(val, "<")
	}

	return "=", val
}

func sanitize(input string) string {
	return strings.ReplaceAll(input, "'", "''")
}
