package middleware

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"
)

type TenantLimiter struct {
	mu           sync.Mutex
	lastCheck    time.Time
	tokens       float64
	maxTokens    float64
	refillRate   float64 // tokens per second
}

type RateLimiter struct {
	mu       sync.RWMutex
	limiters map[string]*TenantLimiter
	maxRPS   int
}

func NewRateLimiter(maxRPS int) *RateLimiter {
	return &RateLimiter{
		limiters: make(map[string]*TenantLimiter),
		maxRPS:   maxRPS,
	}
}

func (rl *RateLimiter) Middleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tenantID, ok := GetTenantIDFromContext(r.Context())
		if !ok {
			tenantID = "anonymous"
		}

		if !rl.allow(tenantID) {
			w.Header().Set("Content-Type", "application/json")
			w.Header().Set("Retry-After", "1")
			w.WriteHeader(http.StatusTooManyRequests)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"error":   "Too Many Requests",
				"message": "Rate limit exceeded for tenant ingest quota",
			})
			return
		}

		next.ServeHTTP(w, r)
	}
}

func (rl *RateLimiter) allow(tenantID string) bool {
	rl.mu.Lock()
	limiter, exists := rl.limiters[tenantID]
	if !exists {
		limiter = &TenantLimiter{
			lastCheck:  time.Now(),
			tokens:     float64(rl.maxRPS),
			maxTokens:  float64(rl.maxRPS),
			refillRate: float64(rl.maxRPS),
		}
		rl.limiters[tenantID] = limiter
	}
	rl.mu.Unlock()

	limiter.mu.Lock()
	defer limiter.mu.Unlock()

	now := time.Now()
	elapsed := now.Sub(limiter.lastCheck).Seconds()
	limiter.lastCheck = now

	// Refill tokens based on elapsed time
	limiter.tokens += elapsed * limiter.refillRate
	if limiter.tokens > limiter.maxTokens {
		limiter.tokens = limiter.maxTokens
	}

	if limiter.tokens >= 1.0 {
		limiter.tokens -= 1.0
		return true
	}

	return false
}
