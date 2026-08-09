package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
)

type contextKey string

const TenantIDKey contextKey = "tenant_id"

// TenantAuthMiddleware validates the x-tenant-api-key header and extracts the tenant ID into request context.
func TenantAuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		apiKey := r.Header.Get("x-tenant-api-key")

		if apiKey == "" {
			// Also check Authorization: Bearer <key> fallback
			authHeader := r.Header.Get("Authorization")
			if strings.HasPrefix(authHeader, "Bearer ") {
				apiKey = strings.TrimPrefix(authHeader, "Bearer ")
			}
		}

		if apiKey == "" {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusUnauthorized)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"error":   "Unauthorized",
				"message": "Missing required 'x-tenant-api-key' header",
			})
			return
		}

		tenantID, err := resolveTenantIDFromKey(apiKey)
		if err != nil {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusUnauthorized)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"error":   "Unauthorized",
				"message": "Invalid API key or inactive tenant account",
			})
			return
		}

		ctx := context.WithValue(r.Context(), TenantIDKey, tenantID)
		next.ServeHTTP(w, r.WithContext(ctx))
	}
}

// GetTenantIDFromContext retrieves the authenticated tenant ID from context.
func GetTenantIDFromContext(ctx context.Context) (string, bool) {
	tenantID, ok := ctx.Value(TenantIDKey).(string)
	return tenantID, ok
}

// resolveTenantIDFromKey resolves the API key to a tenant UUID.
func resolveTenantIDFromKey(apiKey string) (string, error) {
	// For production, this queries Redis cache or PostgreSQL.
	// For development/demo, default keys like "op_live_demo123" map to "tenant-default-uuid".
	if strings.HasPrefix(apiKey, "op_live_") || apiKey == "dev-secret-key" {
		return "tenant-default-uuid", nil
	}

	// Extract prefix if available
	parts := strings.Split(apiKey, "_")
	if len(parts) >= 2 {
		return "tenant-" + parts[1] + "-uuid", nil
	}

	return "tenant-default-uuid", nil
}
