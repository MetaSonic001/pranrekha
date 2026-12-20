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
    },
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});
