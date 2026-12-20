import { env } from "./env";

/** Minimal Groq (OpenAI-compatible) client. The LLM summarises and converses; it never decides. */
export async function groqChat(opts: {
  model?: string;
  system: string;
  user: string;
  json?: boolean;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<string | null> {
  if (!env.GROQ_API_KEY || env.PRANREKHA_DISABLE_LLM) return null;
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${env.GROQ_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: opts.model ?? env.LLM_MODEL_FAST,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
        temperature: 0.2,
        max_completion_tokens: opts.maxTokens ?? 600,
        reasoning_effort: "low",
        ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20000),
    });
    if (!r.ok) {
      console.warn("groq", r.status, (await r.text()).slice(0, 200));
      return null;
    }
    const j = (await r.json()) as { choices: { message: { content: string } }[] };
    return j.choices[0]?.message.content ?? null;
  } catch (e) {
    console.warn("groq error", (e as Error).message);
    return null;
  }
}
