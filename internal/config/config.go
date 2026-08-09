package config

import (
	"os"
	"strconv"
)

type Config struct {
	Port         string
	KafkaBrokers string
	RedisAddr    string
	RateLimitRPS int
	DryRunKafka  bool
}

func Load() *Config {
	return &Config{
		Port:         getEnv("PORT", "8080"),
		KafkaBrokers: getEnv("KAFKA_BROKERS", "localhost:9092"),
		RedisAddr:    getEnv("REDIS_ADDR", "localhost:6379"),
		RateLimitRPS: getEnvAsInt("RATE_LIMIT_RPS", 1000),
		DryRunKafka:  getEnvAsBool("DRY_RUN_KAFKA", true),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func getEnvAsInt(key string, fallback int) int {
	valStr := os.Getenv(key)
	if valStr == "" {
		return fallback
	}
	val, err := strconv.Atoi(valStr)
	if err != nil {
		return fallback
	}
	return val
}

func getEnvAsBool(key string, fallback bool) bool {
	valStr := os.Getenv(key)
	if valStr == "" {
		return fallback
	}
	val, err := strconv.ParseBool(valStr)
	if err != nil {
		return fallback
	}
	return val
}
