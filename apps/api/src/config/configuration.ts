export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  database: {
    url: process.env.DATABASE_URL || 'postgresql://flashreserve:flashreserve_secret@localhost:5432/flashreserve_db?schema=public',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'flashreserve-secret-jwt-key-2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  reservation: {
    holdDurationSeconds: parseInt(process.env.HOLD_DURATION_SECONDS || '600', 10),
    maxHoldDurationSeconds: parseInt(process.env.MAX_HOLD_DURATION_SECONDS || '600', 10),
  },
  rateLimit: {
    windowSeconds: parseInt(process.env.RATE_LIMIT_WINDOW_SECONDS || '60', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    holdMax: parseInt(process.env.HOLD_RATE_LIMIT_MAX || '10', 10),
    confirmMax: parseInt(process.env.CONFIRM_RATE_LIMIT_MAX || '5', 10),
  },
});
