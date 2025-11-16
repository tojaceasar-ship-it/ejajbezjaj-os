export const env = {
  port: process.env.PORT || 8080,
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "*",
  backendUrl: process.env.BACKEND_URL || "http://localhost:8080",
  allowedOrigins: process.env.ALLOWED_ORIGINS?.split(",") || ["*"],
  ssePing: Number(process.env.SSE_PING_INTERVAL || 15000),
  openai: process.env.OPENAI_API_KEY,
  anthropic: process.env.ANTHROPIC_API_KEY,
  gemini: process.env.GEMINI_API_KEY
};
