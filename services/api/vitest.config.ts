import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    env: {
      DATABASE_URL: "postgres://admin:admin@localhost:5432/pranrekha_test",
      PRANREKHA_DISABLE_LLM: "1",
      HOSPITAL_TIMEOUT_S: "2",
      GEO_URL: "http://127.0.0.1:1",
      VOICE_URL: "http://127.0.0.1:1",
      SIM_SPEEDUP: "1000",
      SIM_MIN_LEG_S: "0.5",
      NODE_ENV: "test",
      JWT_SECRET: "test-secret-test-secret-test-secret-0123456789",
      SERVICE_TOKEN: "test-service-token-0123456789abcdef",
      DEMO_PIN: "2468",
      RATE_LIMIT_PUBLIC: "1000",
    },
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});
