# RescueGrid: AI agent and voice stack (Groq-centred, local-first). Research notes, 2026-12-20

Scope: LLM, STT and TTS model choice on Groq; Indian-language add-ons; agent orchestration; the realtime voice pipeline; simulated hospital and dispatch calls; guardrails; evaluation; reference repos. Every claim has a URL. Unverified items are flagged and collected in the Gaps sections.

---

## Q1. Groq: current models, STT, TTS, structured outputs, tool calling, rate limits, SDKs

### Takeaway
The Groq catalogue in December 2026 is much smaller than in 2025:
- **Production LLMs:** `llama-3.1-8b-instant`, `llama-3.3-70b-versatile`, `openai/gpt-oss-120b` and `openai/gpt-oss-20b`.
- **Preview LLMs:** `qwen/qwen3.8-27b`, `meta-models/muse-spark-open` and `minimaxai/minimax-m2.7`.
- **STT:** `whisper-large-v3` and `whisper-large-v3-turbo`.
- **TTS:** English and Saudi-Arabic Orpheus only. There is **no Hindi or Odia TTS on Groq**.
- **No longer listed:** Kimi K2, Llama 4 and PlayAI TTS do not appear on the models page.

Strict JSON-schema decoding works only on gpt-oss, Qwen 3.8 and Muse Spark, and it cannot be combined with streaming or tools. The published base limits are tiny (about 10 RPM and 100 RPD per model). The architecture must therefore spend LLM calls sparingly, and the team should get a paid Developer key before the demo.

### Cited Findings

**Production models**

| Model | Speed | Context / max completion |
|---|---|---|
| `llama-3.1-8b-instant` | 560 tok/s | 131k context |
| `llama-3.3-70b-versatile` | 280 tok/s | 131k / 32,768 completion |
| `openai/gpt-oss-120b` | 500 tok/s | 131k / 65,536 |
| `openai/gpt-oss-20b` | 1000 tok/s | 131k / 65,536 |
| `whisper-large-v3` | – | 100 MB max file |
| `whisper-large-v3-turbo` | – | 100 MB max file |

Llama 3.1 8B and 3.3 70B are shown with "Contact Sales"/Enterprise pricing. — [Groq Models](https://console.groq.com/docs/models)

**Preview models** (preview means "evaluation purposes only… may be discontinued at short notice"):
- `canopylabs/orpheus-v1-english` (TTS, $22 per 1M chars)
- `canopylabs/orpheus-arabic-saudi` (TTS, $40 per 1M chars)
- `meta-llama/llama-prompt-guard-2-22m` and `-86m` (safety classifiers, 512-token context)
- `meta-models/muse-spark-open` (350 tok/s, 131k)
- `minimaxai/minimax-m2.7` (260 tok/s, 196k)
- `openai/gpt-oss-safeguard-20b`
- `qwen/qwen3.8-27b` (450 tok/s, 131k; accepts files up to 20 MB, so it is possibly multimodal)

— [Groq Models](https://console.groq.com/docs/models)

**Kimi K2 / Llama 4 / PlayAI TTS** are not on the current models page, and the page's "Deprecated Models" section is empty, with a pointer to the deprecations page. — [Groq Models](https://console.groq.com/docs/models)

**Speech-to-text**
- `whisper-large-v3`: $0.111/hr, 10.3% WER, supports transcription and translation-to-English.
- `whisper-large-v3-turbo`: $0.04/hr, 12% WER, transcription only.
- Groq recommends v3 for error-sensitive use. — [Groq STT](https://console.groq.com/docs/speech-to-text)
- Both are labelled only "Multilingual". The page does not mention Hindi or Odia specifically.
- The `language` parameter takes an ISO-639-1 code (e.g. `hi`, `or`), which "improves accuracy and latency".
- The `prompt` parameter (up to 224 tokens) guides spelling and style. Use it to seed place names: "NH-59, Berhampur, Bhanjanagar, Taptapani, Asika, km stone". — [Groq STT](https://console.groq.com/docs/speech-to-text)
- STT limits: max 25 MB on the free tier and 100 MB on dev; **minimum billed length 10 s** per request.
- Formats: flac/mp3/mp4/m4a/ogg/wav/webm.
- `verbose_json` returns segment- and word-level timestamps. — [Groq STT](https://console.groq.com/docs/speech-to-text)

**Text-to-speech**
- Endpoint: `POST https://api.groq.com/openai/v1/audio/speech`. It is OpenAI-compatible and defaults to `wav`.
- Example voices: `troy`, `hannah`, `austin`.
- Languages: English and Arabic (Saudi) only. — [Groq TTS](https://console.groq.com/docs/text-to-speech)

**Structured outputs**
- **Strict mode** (`strict: true`, constrained decoding, "100% schema adherence"):
  - Models: `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b` and `meta-models/muse-spark-open`.
  - Every property must be listed in `required`, with `additionalProperties: false`. Optional fields are written as `["string","null"]`.
- **Best-effort `json_schema`** can return HTTP 400 "Generated JSON does not match the expected schema".
- **All other models** get only `json_object` mode, which guarantees valid JSON syntax but not the schema.
- **Streaming and tool use are not supported together with Structured Outputs.** — [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)

**Tool calling**
- "All models hosted on Groq support tool use."
- **Parallel tool calls** are supported on qwen3.8-27b, minimax-m2.7, muse-spark-open, llama-3.3-70b and llama-3.1-8b. They are **not** supported on gpt-oss-20b/120b/safeguard.
- Built-in server-side tools (browser search, code execution) are available only on gpt-oss-20b/120b. Remote MCP tools are supported.
- No strict tool-schema mode is documented. Arguments arrive as a JSON string. — [Groq Tool Use](https://console.groq.com/docs/tool-use)

**Rate limits**

The table is labelled "base limits for the Developer plan", although the page also has a "Free Plan" tab. The organisation's actual limits are at `/settings/limits`. Limits apply per organisation, and cached tokens do not count. — [Groq Rate Limits](https://console.groq.com/docs/rate-limits)

| Model | RPM | RPD | TPM | TPD | Other |
|---|---|---|---|---|---|
| gpt-oss-120b / gpt-oss-20b / qwen3.8-27b | 10 | 100 | 8K | 200K | – |
| gpt-oss-safeguard-20b | 3 | 100 | 2K | – | – |
| whisper-large-v3 / turbo | 10 | 100 | – | – | 1,800 audio-seconds/hour, 7,200 audio-seconds/day |
| Orpheus TTS | 10 | 100 | 1.2K | 3.6K | – |
| prompt-guard | 10 | 100 | 15K | 500K | – |

- Llama 3.x limits were not on that page.

**SDKs and compatibility**
- The official Python SDK is `groq` (`from groq import Groq; client.chat.completions.create(...)`). — [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)
- The endpoint is OpenAI-compatible under `https://api.groq.com/openai/v1/...`. — [Groq TTS](https://console.groq.com/docs/text-to-speech)
- So `openai` SDKs, `@ai-sdk/groq`/`@ai-sdk/openai-compatible`, LangChain and similar tools can point to Groq with a base URL. (The base-URL pattern is inferred from the endpoint path.)

### Inferences
- **Model routing recommendation:**
  - **Extraction and agent decisions:** `openai/gpt-oss-120b` with strict JSON schema. This yields the incident-record patch and the hospital and dispatch proposal JSON.
  - **Conversational voice turns:** `openai/gpt-oss-20b` (1000 tok/s), or `llama-3.1-8b-instant` with streaming text and no schema. This keeps latency low.
  - **Tool loops that need parallel tool calls:** `llama-3.3-70b-versatile`. Avoid this path for safety-critical work; prefer deterministic code.
  - **Preview models:** keep `qwen/qwen3.8-27b` only as a fallback, because preview models can disappear before judging.
- **Budget risk:** with ~10 RPM and 100 RPD per model, one 3-minute voice call can use 15–30 LLM calls plus 15–30 Whisper calls. A Whisper call is made per utterance, and each is billed at a 10 s minimum, so 30 calls use 300 of the 1,800 audio-seconds/hour.
  - **Design rule:** the LLM is used only for (a) conversational reply, (b) one strict-JSON extraction per caller turn and (c) the hospital pre-arrival summary and the documentation summary.
  - **Everything else is deterministic TypeScript:** triage flags, dispatch ranking, hospital ranking, escalation timers and location parsing of km-stones.
  - **Fallback:** spread load across models (20b/120b/qwen each have separate buckets), and cache demo prompts.
- **No Hindi or Odia TTS on Groq.** A non-Groq TTS is mandatory for the multilingual claim (see Q2).

### Gaps
- **Kimi K2 and Llama 4:** I could not confirm whether these were formally deprecated (the deprecations page was not fetched), and they are simply absent.
- **Hindi and Odia accuracy:** there are no Groq-published per-language WER figures for Whisper on Hindi or Odia. Odia is a low-resource language for Whisper, so expect poor accuracy. This is inference; no benchmark was found.
- **Free-tier figures:** the exact free-tier numbers versus the Developer-tier numbers are ambiguous on the page.
- **Llama 3.x rate limits** are not shown.
- **Latency figures:** no TTFT or latency numbers were found beyond throughput tok/s.
- **TypeScript SDK:** the package name `groq-sdk` was not verified in this session.

---

## Q2. Indian-language add-ons: Sarvam, AI4Bharat, Piper and Kokoro

### Takeaway
For Odia and Hindi, **Sarvam is the only API that covers both STT and TTS in Odia**:
- **STT:** Saaras v4, 23 languages including `od-IN`, about ₹30/hour.
- **TTS:** Bulbul v3 or v4-flash, 11 languages including `od-IN`.

The best demo combination:
- **STT:** Groq Whisper for English and Hindi; Sarvam Saaras for Odia, or for all Indic speech.
- **TTS:** Sarvam Bulbul for Hindi and Odia; Groq Orpheus for English.
- **Offline fallback:** fully local Piper (Hindi `hi_IN-rohan`/`pratham`) or Kokoro (Hindi) TTS.
- **Odia STT offline:** AI4Bharat IndicConformer, MIT-licensed.

### Cited Findings

**Sarvam models**
- **Saaras v4** is Sarvam's latest and default ASR model. It covers 22 Indian languages plus English, with transcribe, translate, verbatim, translit and **codemix** modes. — [Sarvam models](https://docs.sarvam.ai/api-reference-docs/getting-started/models)
- **Bulbul TTS:**
  - `bulbul:v3` is the default, with 37 speakers; the default speaker is `shubh`.
  - `bulbul:v4-flash` has 200+ personas such as `shubh_enhi_ads`, and Sarvam recommends it for new integrations.
  - Both accept `language_code` values `bn-IN, en-IN, gu-IN, hi-IN, kn-IN, ml-IN, mr-IN, od-IN, pa-IN, ta-IN, te-IN`.
  - Max 2,500 chars per request. Sample rates run from 8–48 kHz (default 22,050). Opus needs 8/16/24/48 kHz.
  - Speakers are model-specific; a mismatch returns HTTP 400. — [Sarvam TTS convert](https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert)
- **Docs conflict:** the models overview page lists v4-flash's own languages without Odia, while the convert API page lists `od-IN` for both models. — [Sarvam models](https://docs.sarvam.ai/api-reference-docs/getting-started/models) vs [Sarvam TTS convert](https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert). Test `od-IN` on v4-flash, and fall back to v3.
- **Sarvam LLMs:** Sarvam 105B (11 languages including Odia, 128K context) and "105B Conversations"; Sarvam-M and 30B are deprecated. — [Sarvam models](https://docs.sarvam.ai/api-reference-docs/getting-started/models)

**Sarvam pricing**
- STT is ₹30/hour, billed per second; with diarization it is ₹45/hour.
- Bulbul v3 TTS is ₹30 per 10K chars. A pricing page shows v4 Flash at ₹2 per 1K chars.
- Credits never expire.
- Free credits conflict: different pages say ₹1,000 or ₹100.
- Plans run from ₹0 pay-as-you-go to Pro at ₹9,999/month.
- Sources: [Sarvam pricing docs](https://docs.sarvam.ai/api/getting-started/pricing), [sarvam.ai/api-pricing](https://sarvam.ai/api-pricing), and a third party, [smallest.ai](https://smallest.ai/blog/sarvam-ai-speech-to-text-pricing).

**AI4Bharat (offline ASR)**
- **IndicConformer** covers all 22 official Indian languages, including Odia (`or`), and is MIT-licensed.
- The multilingual checkpoint is `ai4bharat/indic-conformer-600m-multilingual`. — [GitHub AI4Bharat/IndicConformerASR](https://github.com/AI4Bharat/IndicConformerASR), [HF model](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual)
- An Odia-specific hybrid CTC-RNNT model is listed on IndiaAI AIKosh as `ai4bharat/indicconformer_stt_or_hybrid_ctc_rnnt_large`. — [AIKosh](https://aikosh.indiaai.gov.in/home/models/details/ai4bharat_indicconformer_stt_or_hybrid_ctc_rnnt_large_oriya_automatic_speech_recognition_model.html)
- There is an older `ai4bharat/indicwav2vec-odia`. — [HF](https://huggingface.co/ai4bharat/indicwav2vec-odia)
- **Odia ASR is hard:** one 2026 benchmark reports Google STT at 70.7% WER on Odia agricultural speech. — [arXiv 2602.03868](https://arxiv.org/pdf/2602.03868)

**Local TTS**
- **Kokoro-82M:**
  - Lists Hindi among its supported languages.
  - ONNX build: `onnx-community/Kokoro-82M-v1.0-ONNX`; it needs espeak-ng for some languages. — [hexgrad/kokoro](https://github.com/hexgrad/kokoro), [DeepWiki languages](https://deepwiki.com/hexgrad/kokoro/4-languages-and-voices)
  - Community Hindi/Hinglish fine-tune: `BH-Builds/goonj-1-82M` (unofficial). — [HF](https://huggingface.co/BH-Builds/goonj-1-82M)
- **Piper:**
  - The official Hindi voice is `hi/hi_IN/rohan/medium` in rhasspy/piper-voices. A community repo also references `hi_IN-pratham-medium`. — [pronoobie/piper-voices-hindi](https://huggingface.co/pronoobie/piper-voices-hindi)
  - No Odia Piper or Kokoro voice was found.

### Inferences
- **Demo plan:**
  - **Rider/bystander speaks Odia →** Sarvam Saaras v4 (`od-IN`, codemix) → transcript (+ translate-to-English mode for the agent) → LLM reasons in English → reply text is translated by the LLM, or by Sarvam Mayura translate, which Sarvam's models page lists for Odia → Bulbul TTS `od-IN`.
  - **Hindi/English callers →** Groq Whisper v3 with `language` hint → Groq LLM → Bulbul `hi-IN`/`en-IN`, or Orpheus English.
  - **Offline mode (no internet) →** Piper Hindi/English TTS plus scripted Odia prompts pre-rendered with Bulbul and cached as WAV files. Honest framing: "the cloud STT path; the offline path uses cached prompts and button/yes-no input".
- **Licensing and sizing:** IndicConformer (MIT) is viable as an "on-prem/air-gapped" story for the pitch. It is a 600M-parameter NeMo model, so running it locally needs Python and a GPU or a patient CPU. Treat it as optional and benchmark it, rather than putting it on the critical path.
- **Language detection:** language is detected from the first utterance with Saaras's auto-detect, or chosen by the user via a language chip in the UI (more reliable for the demo).

### Gaps
- **Sarvam streaming:** STT and TTS streaming/WebSocket endpoints were not verified this session; the convert page only mentions "streaming APIs".
- **Sarvam rate limits:** free-tier limits not fetched (see [ratelimits](https://docs.sarvam.ai/api-reference-docs/ratelimits.md)).
- **Saaras v4 Odia WER** is not published in what I read.
- **IndicTrans2 and IndicWhisper** current checkpoints were not verified.

---

## Q3. Orchestration framework: recommendation and graph design

### Takeaway
**Recommend LangGraph.js (TypeScript)**, running in a Node worker next to the Next.js app, with a Postgres checkpointer. It is the only TS option verified here that provides all of the following in one model:
- `interrupt()`/`Command({resume})` human-in-the-loop that survives restarts via a durable checkpointer;
- parallel branches that can each interrupt and be resumed together;
- multi-mode streaming (`updates`, `messages`) for the dashboard.

Use the **Vercel AI SDK** (v7 is now `latest`; v6 introduced `ToolLoopAgent` plus `needsApproval`) only for chat-UI streaming hooks and simple tool loops, not as the incident orchestrator.

### Cited Findings

**LangGraph.js human-in-the-loop**
- `interrupt(payload)` inside a node pauses the graph. The caller sees `__interrupt__`.
- To resume, call `graph.invoke(new Command({ resume: value }), { configurable: { thread_id } })`. — [LangGraph.js interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
- Interrupts require a checkpointer, and a durable, database-backed one is recommended for production. — [LangGraph.js interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
- **Parallel branches** that each call `interrupt()` can be resumed in one call by passing a map from interrupt ID to value. — [LangGraph.js interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
- **Streaming:** `graph.stream(input, { streamMode: ["messages","updates"], subgraphs: true })`. — [LangGraph.js interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
- **Gotchas:**
  - On resume, the node restarts from the top, so side effects must be idempotent or placed after `interrupt()`.
  - Don't wrap `interrupt()` in a try/catch.
  - Keep the order of interrupts stable. — [LangGraph.js interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)

**Vercel AI SDK**
- v6 made `Agent` an interface, with `ToolLoopAgent` as the default implementation. — [AI SDK 6 beta](https://ai-sdk.dev/docs/announcing-ai-sdk-6-beta), [Vercel blog](https://vercel.com/blog/ai-sdk-6)
- Tool approvals use `needsApproval` (a boolean or a function) per tool. — [AI SDK tool approvals](https://ai-sdk.dev/docs/agents/tool-approvals.md), [ToolLoopAgent ref](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent.md)
- A secondary source says AI SDK 6 was stable on 2025-12-22 and AI SDK 7 shipped 2026-06-25, so `npm i ai` now gives v7. Don't mix `ai@6` with an untagged `@ai-sdk/react`. — [issoh.co.jp](https://www.issoh.co.jp/md/tech/10402) (secondary); v7 docs exist on [unpkg ai@7.0.173](https://app.unpkg.com/ai@7.0.173/files/docs/03-agents/06-tool-approvals.mdx)
- Vercel also documents a durable "WorkflowAgent". — [Vercel KB](https://vercel.com/kb/guide/what-is-workflowagent)
- **Groq constraint:** strict structured outputs cannot be combined with tools or streaming. — [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)

### Inferences

**Why LangGraph.js over the alternatives**
- **Mastra / Agents SDK / Inngest:** these were not verified this session. LangGraph's interrupt-plus-checkpointer model maps exactly onto "AI proposes → control room approves", which is the core of the user's "AI never holds authority" rule.
- **Python stacks:** Python LangGraph, Pydantic AI, CrewAI and Agno would add a second language runtime. The Python planning/ML service (OR-Tools, XGBoost) can remain a separate FastAPI service, called as a tool.

**Graph design: `incidentGraph`, one `thread_id` per incident ID**

State is a single `IncidentState` with Zod-validated reducers, mirrored into the `incidents` and `incident_events` Postgres tables.

```
START
 └─► intake (Emergency Coordination voice agent feeds transcripts in via an event; LLM strict-JSON extraction → IncidentPatch)
      └─► normalize (deterministic: Location parser, km-stone/landmark gazetteer → location + confidence; triage rules → flags)
           ├─(fan-out, parallel)─► dispatchPlanner  (deterministic ranking: ETA via OSRM, ALS/BLS, availability) ──► interrupt("approve_dispatch") ──► dispatchExecute (simulated 108 adapter, wait for ack)
           ├──────────────────────► hospitalCoordinator (deterministic capability ranking → contact top-2 in parallel via the simulated hospital portal; a timer node escalates after N s; records accept/decline; NEVER waits on dispatch)
           ├──────────────────────► safetyEscalation (watchdog: missing fields, conflicting info, failed contacts, timeouts → raise an operator alert / human takeover)
           └──────────────────────► documentation (append-only timeline; LLM summary only at milestones)
      join ─► handover (interrupt("confirm_handover") from the hospital portal) ─► close (interrupt("operator_close")) ─► END
```

**Implementation rules**
- **Agents are not free-roaming LLM loops.** Each node is code. The LLM is called only inside `intake` (extraction and reply), in `hospitalCoordinator` (the pre-arrival summary text) and in `documentation` (summaries).
- **Long waits (hospital response, ambulance ack) are not held inside the graph.** They are modelled as `interrupt()` and resumed by webhooks from the hospital and dispatch UIs. An escalation timer (pg-boss or a `setTimeout` worker that resumes with `{timeout:true}`) handles timeouts.
- **Streaming to the dashboard:**
  - Every node writes an `incident_events` row.
  - Postgres `LISTEN/NOTIFY` feeds a WebSocket/SSE fan-out to the dashboard, hospital and public views.
  - This matches ERSS 2.0's push-not-poll guidance (see the user notes).
- **Planning Assistant:** a separate small agent (AI SDK `ToolLoopAgent` or a LangGraph ReAct agent) whose tools are SQL/HTTP calls into the computed coverage and optimisation results. It must cite the tool outputs in its answer.

### Gaps
- **Package versions** were not verified this session: `@langchain/langgraph`, the Postgres checkpointer package (commonly `@langchain/langgraph-checkpoint-postgres` with `PostgresSaver`), `ai@7.x` and `@ai-sdk/groq`. Pin them at build time.
- **Other frameworks not checked:** Mastra, OpenAI Agents SDK JS, Inngest AgentKit, Trigger.dev, Pydantic AI, CrewAI and Agno. I made no comparative claims about them.

---

## Q4. Realtime voice pipeline (browser and mobile)

### Takeaway
There are two viable paths.
- **(A) LiveKit Agents (Node or Python), self-hosted LiveKit server:**
  - Gives WebRTC transport, Silero VAD, a turn-detector model, barge-in and a Groq plugin (Whisper STT; TTS currently defaults to Orpheus) out of the box.
- **(B) A custom pipeline:**
  - Browser VAD → segment upload → Groq Whisper/Sarvam → LLM → TTS (Sarvam/Orpheus), streamed back over WebSocket.

**Recommend (A) for the hero demo:** LiveKit Agents for Node, keeping everything in TypeScript, with custom Sarvam STT/TTS nodes for Odia. Build (B)'s push-to-talk mode as a fallback for low-bandwidth/SMS-like conditions and for React Native.

### Cited Findings

**LiveKit with Groq**
- **Plugin:** `livekit-plugins-groq` (Python) provides Groq STT and TTS. Recent releases are in the 1.5.x line (1.5.16, 1.5.18, 1.5.19rc1). — [PyPI livekit-plugins-groq](https://pypi.org/project/livekit-plugins-groq/)
- **Docs conflict on TTS:** LiveKit's integration page still lists Groq TTS as `playai-tts`, but the Python reference shows the default `canopylabs/orpheus-v1-english`. — [LiveKit Groq page](https://docs.livekit.io/agents/integrations/groq.md), [Python reference](https://docs.livekit.io/reference/python/livekit/plugins/groq/index.html)
  - Groq itself no longer lists PlayAI. — [Groq Models](https://console.groq.com/docs/models)
- **LLM via AgentSession** (Python or Node): `new AgentSession({ llm: "groq/gpt-oss-120b", /* stt, tts, vad, turn_detection */ })`. Model strings in this form route via LiveKit Inference, which is LiveKit Cloud billing. — [LiveKit Groq page](https://docs.livekit.io/agents/integrations/groq.md)
  - **Inference:** for local-only use, instantiate the plugin classes directly with your own `GROQ_API_KEY` instead of the `"groq/..."` inference string.

**Licensing and turn detection**
- LiveKit Agents is Apache-2.0, and Pipecat is BSD-2.
- LiveKit's turn-detector **models** are under the "LiveKit Model License", which allows their use only with LiveKit Agents. — [Rework comparison](https://resources.rework.com/tools/ai-data-infra/livekit-vs-pipecat)
- **Turn-detection options in LiveKit:** turn-detector model (the default), realtime-model built-in detection, VAD only, STT endpointing, or manual push-to-talk. — [Rework comparison](https://resources.rework.com/tools/ai-data-infra/livekit-vs-pipecat)
- **Pipecat:**
  - Default end-of-turn model is Smart Turn v3, local, about 8M parameters, 23 languages, layered on Silero VAD. Its server is Python only and it is transport-agnostic (Daily, LiveKit, WebSocket, Twilio). — [Rework](https://resources.rework.com/tools/ai-data-infra/livekit-vs-pipecat), [forasoft](https://www.forasoft.com/blog/article/pipecat-vs-livekit-agents)
  - LiveKit is the better fit for TS teams and has native SIP; Pipecat uses a Daily bridge for telephony. — [Rework](https://resources.rework.com/tools/ai-data-infra/livekit-vs-pipecat), [LiveKit's own guide (vendor)](https://livekit.io/field-guides/guide/livekit-vs-pipecat)
- **Benchmarks:** an external academic comparison of Pipecat, LiveKit and GPT-Live latency and turn-taking exists, but I did not extract its numbers. — [arXiv 2611.19118](https://arxiv.org/pdf/2611.19118)
  - EVA-Bench notes that framework defaults make results configuration-dependent. — [arXiv 2605.13841](https://arxiv.org/pdf/2605.13841)

### Inferences

**Latency budget (target under about 1.5 s from end of speech to the first audio)**

| Stage | Budget |
|---|---|
| VAD/turn end | 200–500 ms |
| Groq Whisper on a 3–6 s clip | ~150–300 ms network plus inference |
| LLM first tokens on gpt-oss-20b (≈1000 tok/s) | ~200–400 ms |
| TTS first chunk (Sarvam/Orpheus REST) | ~300–600 ms |

These are inferred estimates, not measured; measure them in the eval harness.

**Design choices**
- **Barge-in:** on VAD speech-start while the agent is speaking, stop TTS playback and cancel the in-flight LLM and TTS requests (AbortController). LiveKit does this natively.
- **Run locally:**
  - **LiveKit server:** `livekit/livekit-server` Docker image in `--dev` mode (dev keys `devkey`/`secret`). The agent worker connects via `LIVEKIT_URL=ws://localhost:7880`.
  - **Frontend UI:** LiveKit's React components / Agents starter.
  - **Verification status:** the exact flags and starter repo name were not verified this session.
- **Voice UI components:** the "ElevenLabs UI" and LiveKit "Agents UI" component kits were not verified this session. Fallback: build an orb/waveform from Web Audio `AnalyserNode` plus shadcn.
- **Mobile (React Native):**
  - Default to push-to-talk with recorded clips POSTed to the same STT endpoint. This is simpler and robust on budget Android.
  - LiveKit has RN SDKs (not verified here).
- **Groq Whisper is batch, not streaming.** Use VAD-segmented utterances. Show "listening…/transcribing…" states, with an optimistic partial UI.

### Gaps
- No verified current versions for `@livekit/agents` (Node) or the livekit-server Docker image tag.
- No verified details on the LiveKit Node Groq plugin parity versus Python.
- No measured latency numbers.
- No verification of the ElevenLabs/LiveKit UI kits, or of `@ricky0123/vad-web` (Silero in the browser).

---

## Q5. Simulated outbound "hospital call" and "dispatch call", and Indian telephony

### Takeaway
Demo locally with **separate role UIs as the "other party"**:
- a Hospital Desk tab (portal plus an optional voice leg);
- a 108 Dispatch tab;
- a scripted "AI hospital receptionist" bot for unattended runs.

Each leg is its own LiveKit room or WebSocket session; there is no uncontrolled three-way call. Skip real outbound PSTN calls for the hackathon. TRAI's 2026 amendment brings automated/AI voice calls under the A2P anti-spam framework.

### Cited Findings
- **TRAI's TCCCPR (Third Amendment) Regulations, 2026** define A2P calls to include those from "automated platforms without direct human dialling… robocalls and pre-recorded or artificial voice calls".
  - Undeclared automated calls can be treated as spam, with up to 5 paise/min levied on the originating network.
  - The 140/1600/1601 series are designated.
  - Sources: [TRAI PR 119/2026](https://www.trai.gov.in/sites/default/files/2026-09/PR_No119of2026.pdf), [Bar & Bench](https://www.barandbench.com/law-firms/view-point/trais-crackdown-on-spam-calls-and-ai-driven-telemarketing), [Deccan Chronicle](https://www.deccanchronicle.com/amp/business/trai-tightens-anti-spam-rules-brings-ai-based-detection-automated-calls-under-framework-1988473)
- **Date discrepancy:** sources give the notification date as 18 vs 29 Sept 2026.
- **A2P ban claim:** "AI-flagged callers face a 15-day outgoing ban" appears in a headline only. — [Moneylife](https://www.moneylife.in/article/trai-tightens-spam-rules-aiflagged-callers-face-15day-outgoing-ban-without-consumer-complaint/81794.html)
- **AI disclosure:** further amendments on AI-voice disclosure/consent are reportedly under consideration, but unconfirmed. — [Bar & Bench](https://www.barandbench.com/law-firms/view-point/trais-crackdown-on-spam-calls-and-ai-driven-telemarketing)

### Inferences

**Local demo pattern**
- **Hospital leg:** the Hospital Coordination node contacts the top two hospitals:
  1. It pushes a pre-arrival card to each Hospital Portal tab (accept / decline / clarify).
  2. Optionally, it also opens a voice leg where the agent TTS-speaks the scripted request (the user's example script) and the hospital human answers by voice. STT then maps "yes, we can receive" to an `accept` intent, which is **only recorded after an explicit button press or a verbatim confirmation** with a named responder.
  3. A timer escalates to the third hospital if there is no response in N seconds.
- **Unattended "auto" mode** for video recording: a simulated hospital bot with seeded behaviour (Hospital A accepts after 8 s; Hospital B declines "no orthopaedic surgeon"; Hospital C times out). Label it "SIMULATED" in the UI.
- **Telephony as "future integration":** Exotel/Plivo/Twilio India via SIP into LiveKit. Note:
  - TRAI A2P rules;
  - that emergency-service-to-hospital calls are not promotional, but still automated;
  - that Exotel/Plivo/Twilio India SIP capabilities were not verified here.

### Gaps
- Exotel, Plivo and Twilio India pricing, SIP and KYC requirements were not researched in this session.
- I did not verify whether non-commercial emergency coordination calls are exempt under TCCCPR.

---

## Q6. Guardrails and safety

### Takeaway
Safety-critical logic is deterministic code with Zod-validated state:
- triage flags from structured yes/no answers;
- approved instruction text from a fixed library;
- dispatch and hospital ranking.

The LLM only fills schema fields and phrases replies. The system never claims an action until a recorded ack exists. Groq's strict JSON schema (gpt-oss) plus Zod re-validation enforce structure, and Prompt Guard 2 can screen bystander free text.

### Cited Findings
- **Strict schema enforcement:** strict constrained decoding guarantees schema adherence on gpt-oss-20b/120b, qwen3.8-27b and muse-spark-open. — [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)
- **Safety models on Groq:**
  - `meta-llama/llama-prompt-guard-2-22m`/`86m` (prompt-injection classifiers).
  - `openai/gpt-oss-safeguard-20b` (a policy-following safety model) is also available, in preview.
  - Source: [Groq Models](https://console.groq.com/docs/models)
- **Human approval primitives:** LangGraph `interrupt()` pauses until a human resumes, which is a natural approval gate. — [LangGraph.js interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
- **Real-world precedent:** a hackathon AI dispatcher explicitly keeps "a human dispatcher [as] final authority". — [DispatcherAI GitHub org](https://github.com/DispatcherAI)

### Inferences

**Patterns to implement**
1. **`TriageRules.ts`:** a pure function over structured answers `{conscious, breathing, severeBleeding, trapped, victimsCount, fire, trafficHazard}`.
   - Outputs are red/yellow/green flags with rule IDs (START-style: not breathing → critical; unable to walk → at least yellow), shown in the UI as "Rule T3 fired".
   - Base the rules on the published START/SALT protocols and the WHO Basic Emergency Care ABCDE approach (see Gaps on sourcing).
2. **`ApprovedInstructions` table:**
   - Each entry has an id, language, text, and source/version.
   - The LLM can only select IDs; free-text medical advice is blocked.
   - It includes "do not move the injured person unless there is fire or traffic danger".
3. **`ClaimGuard`:**
   - Before TTS, regex and LLM-free checks block phrases like "ambulance is on the way" or "hospital accepted" unless `incident.dispatch.status==='acknowledged'` or `hospital.status==='accepted'`, with `confirmedBy` set.
   - Approved status phrases are templated from state, not generated.
4. **Zod schemas:** `IncidentPatch`, `DispatchProposal` and `HospitalContact`, with `zod-to-json-schema` feeding the Groq `strict` schema (all fields required, nullable unions). Re-parse every LLM output with Zod and reject or retry on failure.
5. **Audit log:** an append-only `audit_events` table (actor: ai|human|system, agent name, model, prompt hash, input/output JSON, latency, approval ID). Never update; only insert.
6. **Fallbacks:** LLM or STT failure leads to a scripted yes/no button flow plus a prominent "Call 112" button. A hospital that does not respond never blocks dispatch.

### Gaps
- I did not fetch primary sources for the START/SALT algorithm or WHO Basic Emergency Care ABCDE in this session. The rule set must be checked against the primary documents (WHO BEC course materials; the SALT mass-casualty triage guideline) before being claimed in the pitch.
- No verified npm versions for `zod`/`zod-to-json-schema`.

---

## Q7. Evaluation and observability

### Takeaway
- **Self-hosted Langfuse** for traces is heavy: ClickHouse at least 2 CPU/8 GiB plus Redis plus Postgres, and Compose is "for local use". Use it only if the laptop has more than 16 GB RAM. Otherwise log traces to the app's own `audit_events` table.
- **promptfoo-style test suites** (YAML plus CI) cover extraction accuracy.
- **A labelled synthetic call corpus** with road-noise mixing gives noise-robustness numbers for the README's "test results and failure conditions" section.

### Cited Findings
- **Langfuse self-host minimums:** web and worker 2 CPU/4 GiB each; Postgres 2 CPU/4 GiB; Redis 1 CPU/1.5 GiB; ClickHouse 2 CPU/8 GiB. — [Langfuse production checklist](https://langfuse.com/resources/engineering/self-hosted-langfuse-production-checklist)
- **Langfuse Compose scope:** Compose is for local or single-VM testing. Single-container ClickHouse is "development only". — [Langfuse Docker Compose](https://langfuse.com/self-hosting/deployment/docker-compose.md), [ClickHouse page](https://langfuse.com/self-hosting/deployment/infrastructure/clickhouse)
- **Langfuse version:** the current docs are labelled Langfuse v4. — [Langfuse ClickHouse](https://langfuse.com/self-hosting/deployment/infrastructure/clickhouse)
- **Voice-agent evaluation frameworks** (EVA-Bench) highlight end-to-end voice-agent evaluation, and caution that results depend on configuration. — [arXiv 2605.13841](https://arxiv.org/pdf/2605.13841)

### Inferences

**Evaluation plan**
- **Corpus:** 60–100 synthetic calls covering scenario × language (en-IN, hi, od, Hinglish) × caller type (victim, bystander, yes/no-only) × location style (GPS, km-stone, landmark, ambiguous carriageway).
  - Ground-truth JSON is written first. Transcripts are generated by an LLM, then turned into audio with Bulbul/Orpheus/Piper TTS.
- **Noise:** mix with road, traffic and wind noise at SNR 20/10/5 dB (ffmpeg `amix`), using open noise clips (e.g. the MUSAN corpus; not verified here).
- **Metrics:**
  - field-level precision/recall/F1 for extraction;
  - location-confidence calibration;
  - % correct escalation;
  - **unsupported-claim rate**, which must be 0, enforced by ClaimGuard tests;
  - per-turn latency p50/p95;
  - WER per language and SNR.
- **Tooling:** run with Vitest (deterministic rules, ClaimGuard, ranking) plus promptfoo, or a custom Node runner, for LLM extraction. Put the results table straight into the README.
- **Rate limits:** batch evals will hit the Groq rate limits, so run them overnight or on a Developer key, and cache responses.

### Gaps
- promptfoo's current version and Groq provider config were not verified this session.
- LangSmith (hosted) was not considered because the project is local-only.
- No specific open road-noise dataset was verified.

---

## Q8. GitHub reference implementations

### Takeaway
There are only hackathon-grade open-source "AI 911" projects. They are useful for UI and flow ideas (a ranked triage queue, a live transcript cockpit, human final authority), not for code reuse. Star counts were not retrieved.

### Cited Findings
- **oseni99/dispatchai:** real-time emergency call triage, a call-intake webhook, a ranked triage queue, and Telnyx audio streamed over WebSocket. — [GitHub](https://github.com/oseni99/dispatchai)
- **wei/OperatorAI:** a 911 call triage assistant; 3rd place in the AssemblyAI hackathon. — [GitHub](https://github.com/wei/OperatorAI)
- **DispatcherAI:** live transcripts, emotion-aware triage and an operator cockpit, with the human as final authority. It uses Twilio plus Retell, and its team open-sourced a Mistral-7B LoRA and a dataset on Hugging Face. — [GitHub org](https://github.com/DispatcherAI)
- **TriageAI:** an open-source multimodal 911 call-severity pipeline. — [Project page](https://benrobbins1999.github.io/TriageAI/)
- **Devpost projects** for UX ideas:
  - 9-1-Wonder (AI handles non-emergencies; emergencies go to humans) — [Devpost](https://devpost.com/software/9-1-wonder)
  - OpenSOS — [Devpost](https://devpost.com/software/opensos-emergency-response-ai-agent)
  - Dispatch AI — [Devpost](https://devpost.com/software/dispatch-ai)
- **Industry context:** US 911 centres are adopting AI call-takers for non-emergency lines. — [TechCrunch, Aug 2025](https://techcrunch.com/2025/08/27/911-centers-are-so-understaffed-theyre-turning-to-ai-to-answer-calls)
- **Google ADK pattern:** a public-safety realtime-AI writeup exists. — [Google dev forum](https://discuss.google.dev/t/serving-real-time-public-safety-ai-with-gemini-live-api-and-adk/369066)
- **Open speech models (borrow directly):** AI4Bharat IndicConformer (MIT). — [GitHub](https://github.com/AI4Bharat/IndicConformerASR)

### Inferences
- **What to borrow:**
  - the ranked queue plus live-transcript cockpit (DispatchAI/DispatcherAI);
  - "human final authority" framing (DispatcherAI);
  - the emergency vs non-emergency split (9-1-Wonder).
- **Differentiation:** none of these covers parallel hospital and dispatch coordination with closed-loop acks, or links to planning and coverage. That gap is RescueGrid's novelty claim.
- **LiveKit starters:** the official LiveKit agent starter repos (agent-starter-react / agents-js examples) are the best code base for the voice UI. Their names and stars were not verified here.

### Gaps
- No star counts were retrieved for any repo.
- No open-source CAD system (e.g. Tryton-based or "OpenCAD") was verified.
- No open multi-agent incident-coordination demo was found in this session's searches.
- The licences of the hackathon repos were not checked.
