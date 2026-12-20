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
});

export const env = Env.parse(process.env);
