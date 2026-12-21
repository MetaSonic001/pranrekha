import { z } from "zod";

const Env = z.object({
  DATABASE_URL: z.string().default("postgres://admin:admin@localhost:5432/pranrekha"),
  GROQ_API_KEY: z.string().default(""),
  API_PORT: z.coerce.number().default(4000),
  GEO_URL: z.string().default("http://localhost:8001"),
  VOICE_URL: z.string().default("http://localhost:7860"),
  LLM_MODEL_FAST: z.string().default("openai/gpt-oss-20b"),
  LLM_MODEL_SMART: z.string().default("openai/gpt-oss-120b"),
  HOSPITAL_TIMEOUT_S: z.coerce.number().default(90),
  SIM_SPEEDUP: z.coerce.number().default(8), // ambulance animation time compression for demos
  SIM_MIN_LEG_S: z.coerce.number().default(20),
  SIM_MAX_LEG_S: z.coerce.number().default(3600), // cap a simulated leg (demo videos use ~40 s)
  PRANREKHA_DISABLE_LLM: z.string().optional(),
  // --- security
  JWT_SECRET: z.string().min(32).optional(),
  JWT_TTL: z.string().default("12h"),
  SERVICE_TOKEN: z.string().min(24).optional(), // voice bot + scripts
  SMS_WEBHOOK_SECRET: z.string().min(16).optional(),
  WEB_ORIGINS: z.string().default("http://localhost:3000,http://127.0.0.1:3000,http://localhost:8081"),
  PUBLIC_WEB_URL: z.string().default("http://localhost:3000"),
  DEMO_PIN: z.string().default("2468"), // demo staff PIN, shown on the login page (PoC only)
  RATE_LIMIT_PUBLIC: z.coerce.number().default(60), // public requests / minute / IP
});

const parsed = Env.parse(process.env);
if (!parsed.JWT_SECRET) {
  // Dev fallback: random per process (tokens die on restart). Set JWT_SECRET in .env to persist sessions.
  parsed.JWT_SECRET = (await import("node:crypto")).randomBytes(48).toString("base64url");
  if (process.env.NODE_ENV !== "test") console.warn("JWT_SECRET not set — using an ephemeral secret");
}
export const env = parsed as typeof parsed & { JWT_SECRET: string };
