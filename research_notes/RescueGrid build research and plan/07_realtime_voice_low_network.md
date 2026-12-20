# RescueGrid: real-time Pipecat voice agent with human fallback, and low/no-network operation (research notes, 2026-12-20)

Scope: this file adds to 02_ai_agents_voice.md, which recommended LiveKit Agents. The user has since fixed the voice stack on **Pipecat + Silero VAD + Groq Whisper + Groq gpt-oss + Edge TTS**, so these notes supersede 02's Q4 recommendation. The crash-detection, SMS-composer and `tel:112` points already in 06_mobile_testing_demo_tooling.md are not repeated here.

How the evidence is marked:
- **[verified]**: fetched this session.
- **[not fetched]**: cited from a well-known official URL that I did not open this session.
- **UNVERIFIED**: a claim from memory or inference that should be checked before the code is written.

---

## 1. Pipecat (late 2026): versions, pipeline, VAD/turns, Groq services, tools, Flows, latency

### Takeaway
- **Version:** Pipecat is at **v1.19.0** (released 18 Dec, marked "Latest"). Pin `pipecat-ai[groq,webrtc,silero]~=1.19`.
- **Groq:** the built-in `GroqLLMService` already defaults to `openai/gpt-oss-120b` and supports function calling. `GroqSTTService` defaults to `whisper-large-v3-turbo` and is a VAD-segmented, final-only STT.
- **Flows:** Pipecat Flows now lives inside core (`pipecat.flows`) and is the right tool for the greeting → role → location → injuries → reassurance state machine.
- **Turn-taking:** Silero VAD plus the local Smart Turn v3 analyzer give turn-taking. Barge-in is on by default.

### Cited Findings
- **Releases [verified]:**
  - Latest release is v1.19.0, 18 Dec.
  - v1.17.0 added `SIPTransport`, and v1.18.0 added SRTP for SIP.
  - v1.15.0 added `ClassifierUserTurnStopStrategy` / `ClassifierUserTurnStrategies`, a classifier that judges turn completeness and can be added to the default smart-turn stop strategies.
  - v1.12.0 added `LLMUserAggregatorParams.empty_user_turn` and a per-frame `interruptible` flag.
  - — [pipecat releases](https://github.com/pipecat-ai/pipecat/releases)
- **GroqLLMService [verified]:**
  - Import and install: `from pipecat.services.groq.llm import GroqLLMService`, installed with `uv add "pipecat-ai[groq]"`.
  - Default `base_url` is `https://api.groq.com/openai/v1`. **Default model is `openai/gpt-oss-120b`.**
  - Function calling, streaming and context management are supported. It inherits from `OpenAILLMService`.
  - Set the model through `settings=GroqLLMService.Settings(...)`. The constructor `model=` argument is deprecated and will be removed in 2.0.0.
  - Settings can change mid-call via `LLMUpdateSettingsFrame`. `reasoning_effort` takes "low", "medium" or "high" on gpt-oss.
  - — [Pipecat Groq LLM docs](https://docs.pipecat.ai/server/services/llm/groq)
- **GroqSTTService [verified]:**
  - Import: `from pipecat.services.groq.stt import GroqSTTService`.
  - It inherits `SegmentedSTTService` via `BaseWhisperSTTService`. It buffers audio during VAD-detected speech, sends each complete segment, and emits **final transcripts only, with no interim results**.
  - Default model is `whisper-large-v3-turbo`. Language is set via `settings=GroqSTTService.Settings(language=...)` and defaults to `Language.EN`. `language=None` makes every transcription fail with an `ErrorFrame`.
  - — [Pipecat Groq STT docs](https://docs.pipecat.ai/server/services/stt/groq)
- **Silero VAD and turns [verified]:**
  - Silero runs locally on CPU and handles each 30+ ms chunk in under 1 ms.
  - Defaults are `VADParams(start_secs=0.2, stop_secs=0.2)`. The published STT latency figures assume `stop_secs=0.2`.
  - The default turn end is `TurnAnalyzerUserTurnStopStrategy(LocalSmartTurnAnalyzerV3())`. The alternative is `SpeechTimeoutUserTurnStopStrategy(user_speech_timeout=…)`.
  - All stop strategies must agree, unless `stop_mode=StrategyMode.FIRST`.
  - Interruptions are enabled by default (`enable_interruptions` on start strategies). When the user starts a new turn, the bot stops speaking and in-flight work is cancelled.
  - The VAD analyzer is attached to the **user aggregator** (`LLMUserAggregatorParams(vad_analyzer=...)`), not to the transport.
  - For noisy audio, the docs recommend an upstream noise filter rather than changing the confidence or volume thresholds.
  - — [Pipecat speech-input guide](https://docs.pipecat.ai/guides/learn/speech-input)
- **Smart Turn v3 [from 02, secondary]:** it is the default end-of-turn model, runs locally, has about 8M parameters and covers 23 languages. — [Rework](https://resources.rework.com/tools/ai-data-infra/livekit-vs-pipecat)
- **Pipecat Flows [verified]:**
  - **Since pipecat-ai 1.5.0, Flows ships inside core** as `from pipecat.flows import ContextStrategyConfig, FlowManager, NodeConfig` and `from pipecat.flows.types import ActionConfig, ContextStrategy`. The standalone `pipecat-ai-flows` package is deprecated and frozen. Examples moved to `examples/flows` in the pipecat repo. — [pipecat-flows README (archived)](https://github.com/pipecat-ai/pipecat-flows)
  - Flows structures a conversation as a graph of nodes, each with its own task and only the tools it needs. It requires a cascaded STT → LLM → TTS pipeline with a function-calling text LLM; speech-to-speech is not supported.
  - Flows can be written declaratively (YAML/JSON plus Python handlers) or programmatically (`NodeConfig` objects, where a function returns the next node). Use `FlowsFunctionSchema` when you need strict schemas or nodes built at runtime.
  - A Visual Flow Editor is at flows.pipecat.ai.
  - — [Pipecat Flows guide](https://docs.pipecat.ai/guides/features/pipecat-flows)
  - The API details — `NodeConfig` fields `role_messages`/`task_messages`/`functions`/`pre_actions`/`post_actions`/`context_strategy`, handlers returning `(result, next_node)`, `ContextStrategy.APPEND/RESET/RESET_WITH_SUMMARY`, and built-in actions `tts_say`/`end_conversation` — come from my prior knowledge of the 0.0.x API. **UNVERIFIED** against 1.19; check them in the [Flows API reference](https://docs.pipecat.ai/api-reference/pipecat-flows/overview.md).
- **Base TTS class [verified]:**
  - Custom TTS services subclass `TTSService` and implement `async def run_tts(self, text: str, context_id: str) -> AsyncGenerator[Frame, None]`.
  - The in-tree Piper HTTP service passes `push_start_frame=True, push_stop_frames=True` to the base class. It streams bytes through the helper `self._stream_audio_frames_from_iterator(iterator, strip_wav_header=True, context_id=context_id)`, optionally with `in_sample_rate=`, which the local Piper service uses. It yields `ErrorFrame` and `TTSStoppedFrame` on HTTP errors.
  - — [Piper TTS source](https://reference-server.pipecat.ai/en/latest/_modules/pipecat/services/piper/tts.html), [TTSService source](https://reference-server.pipecat.ai/en/latest/_modules/pipecat/services/tts_service.html)

### Inferences
- **Groq STT behaviour:** because `GroqSTTService` is segmented, there are no interim transcripts. The transcript arrives about one Groq round-trip after VAD stop, and Smart Turn then decides whether the turn is over.
- **Language:** set `language=Language.HI` for Hindi/Hinglish callers. Whisper's own language detection is not exposed when a language is forced. Alternatively, use a "language picker" first node: press 1/2/3, or ask "Hindi ya English?".
- **gpt-oss settings:** use **`openai/gpt-oss-20b` with `reasoning_effort="low"`** for the live conversational turn, to keep first-token latency low. Use 120b for the post-call structured extraction and summary, in LangGraph. **UNVERIFIED:** I measured no latency numbers for either model.
- **Latency budget:** this is an inference. I found no published Pipecat figure for this exact Groq + Edge stack. The estimated mouth-to-ear budget is:
  - VAD stop: 200 ms.
  - Smart Turn: about 10–50 ms.
  - Groq Whisper segment: about 200–500 ms.
  - gpt-oss first sentence: about 200–600 ms.
  - Edge TTS first audio: about 300–800 ms, network to Microsoft.
  - Total: roughly **1.0–2.2 s**, which is acceptable for a PoC "call".
  - Measure it with Pipecat's metrics (`enable_metrics=True`, TTFB per service).
- **Orchestration decision (recommended):**
  - **Pipecat owns the live conversation.** Its turn loop must stay under about 1.5 s and needs barge-in, so it cannot wait on a multi-agent graph.
  - **LangGraph.js owns coordination.** That means incident record, location/triage normalisation, the parallel dispatch and hospital agents, approvals, and the timeline.
  - The bridge is **Pipecat function calls → HTTP to the Next.js API**:
    - `create_incident`, `update_incident(fields)`, `get_incident_status`, `request_human`.
    - Each is idempotent and keyed by `incident_id`.
    - Each is fire-and-forget where possible: return `{"ok":true}` immediately, and LangGraph runs asynchronously.
  - Status flows back into the call by the backend POSTing to a small FastAPI endpoint on the bot. That endpoint queues an `LLMMessagesAppendFrame` or `TTSSpeakFrame`, e.g. "An ambulance has been assigned."
  - Do **not** run LangGraph inside the voice turn. Do **not** make Pipecat the coordinator.

### Gaps
- No official latency benchmark for Pipecat + Groq Whisper + gpt-oss + Edge TTS. arXiv 2611.19118 (cited in 02) compares frameworks, but I did not extract its numbers.
- I did not verify the exact 1.19 Flows API signatures. Pipecat moved summarisation into the context-aggregator/Flows `RESET_WITH_SUMMARY`; whether 1.19 has a general "context summarisation" helper is unverified.

---

## 2. Edge TTS inside Pipecat

### Takeaway
- **No built-in Pipecat service:** I found no built-in Edge TTS service, so write a roughly 60-line `EdgeTTSService(TTSService)`.
- **What it does:** it streams MP3 from `edge_tts.Communicate(...).stream()`, decodes the MP3 to PCM with PyAV/ffmpeg or `pydub`, resamples to the pipeline rate, and yields audio frames.
- **Voices:** en-IN and hi-IN are confirmed. or-IN (Subhasini/Sukant) exists on Azure, but its availability through the free Edge endpoint is **UNVERIFIED**. Run `edge-tts --list-voices | findstr or-IN` on day 1.
- **Reliability:** the service is unofficial. Add a fallback.

### Cited Findings
- **Package [verified]:** `edge-tts` **7.4.2**, released **30 Nov 2026**. License "LGPL-3.0-only AND MIT", Python ≥3.9. Lists voices with `--list-voices`. Examples cover async, streaming, subtitles and voice selection. — [PyPI edge-tts](https://pypi.org/project/edge-tts/)
- **No custom SSML [verified]:** "Custom SSML isn't supported, because the service only accepts the SSML that Microsoft Edge itself generates." Output is MP3. Errors such as `NoAudioReceived` are covered in TROUBLESHOOTING.md. — [rany2/edge-tts](https://github.com/rany2/edge-tts)
- **No Pipecat service found [verified search]:** a search found no Pipecat Edge TTS service. The TTS pattern is to subclass `TTSService`, with `text_filters=[...]` available for preprocessing. — [Pipecat TTS guide](https://docs.pipecat.ai/guides/learn/text-to-speech)
- **Voices [verified, secondary list dated Oct 2023]:**
  - en-IN: NeerjaNeural (F), NeerjaExpressiveNeural (F), PrabhatNeural (M).
  - hi-IN: SwaraNeural (F), MadhurNeural (M).
  - bn-IN, te-IN and ta-IN pairs are also listed.
  - **No or-IN voices appear in that list.** — [FoloToy Edge-TTS voice list](https://github.com/FoloToy/folotoy-server-self-hosting/wiki/Edge%E2%80%90TTS%E2%80%90Voices)
- **Azure voices [verified]:** Microsoft upgraded en-IN-NeerjaNeural and hi-IN-SwaraNeural with styles. — [Microsoft Tech Community](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/announcing-ga-of-new-indian-voices/4247044)
- **Odia on Azure [verified]:** or-IN-SubhasiniNeural is an Azure neural voice. — [json2video Azure voice page](https://json2video.com/ai-voices/azure/voices/or-in-subhasinineural/)
- **Odia in edge-tts [UNVERIFIED]:** I found no source confirming that or-IN appears in the edge-tts voice list. — [search result summary; PyPI](https://pypi.org/project/edge-tts/)

### Inferences
- **Custom service pattern (UNVERIFIED code; check the helper names against 1.19):**
  ```python
  import edge_tts, av, io, numpy as np
  from pipecat.services.tts_service import TTSService
  from pipecat.frames.frames import TTSAudioRawFrame, ErrorFrame, TTSStoppedFrame
  class EdgeTTSService(TTSService):
      def __init__(self, voice="hi-IN-SwaraNeural", rate="+0%", **kw):
          super().__init__(push_start_frame=True, push_stop_frames=True, **kw)
          self._voice, self._rate = voice, rate
      async def run_tts(self, text, context_id):
          try:
              buf = bytearray()
              async for ch in edge_tts.Communicate(text, self._voice, rate=self._rate).stream():
                  if ch["type"] == "audio": buf += ch["data"]
              await self.stop_ttfb_metrics()
              # decode MP3 -> s16 mono at self.sample_rate (PyAV resampler)
              c = av.open(io.BytesIO(bytes(buf)))
              rs = av.AudioResampler(format="s16", layout="mono", rate=self.sample_rate)
              for f in c.decode(audio=0):
                  for r in rs.resample(f):
                      yield TTSAudioRawFrame(r.to_ndarray().tobytes(), self.sample_rate, 1, context_id=context_id)
          except Exception as e:
              yield ErrorFrame(f"edge-tts: {e}"); yield TTSStoppedFrame(context_id=context_id)
  ```
  - Buffering a whole sentence before decoding is simplest, and the base class already aggregates by sentence, so the latency is about one sentence.
  - True progressive MP3 decoding is possible with an incremental decoder but is not needed for a PoC.
  - Edge's default output is MP3 at 24 kHz mono (**UNVERIFIED** from memory). Pipecat resamples to the transport output rate: 24 kHz for WebRTC, 8 kHz for Exotel/Twilio.
- **Language routing:** pick the voice per detected caller language. Use `hi-IN-SwaraNeural` for Hindi/Hinglish and `en-IN-NeerjaNeural` for English. Hinglish in Roman script reads acceptably with en-IN voices, while Devanagari text needs hi-IN. Ask gpt-oss to reply in Devanagari for Hindi.
- **Odia:** if or-IN is missing from Edge, play pre-recorded Odia prompts (greeting plus "help is coming") as static audio, and say so in the README.
- **Reliability and ToS:** edge-tts calls an undocumented Microsoft consumer endpoint with no SLA. It has historically broken whenever Microsoft changed its auth token. For a safety demo:
  - Add a timeout of about 3 s per sentence.
  - Fall back to cached pre-synthesised critical phrases (greeting, "stay on the line", "help is on the way"), generated at build time with edge-tts.
  - Label the README "not for production; use Azure Speech under contract".

### Gaps
- or-IN availability through edge-tts, a measured edge-tts time-to-first-byte from India, and an explicit Microsoft ToS statement about edge-tts (I found none) are all open.

---

## 3. Transports, client SDKs, RTVI, and PSTN

### Takeaway
- **Web SOS page:** use **SmallWebRTCTransport**. It is peer-to-peer, needs no media server, and on a LAN needs no STUN/TURN, so it is the only fully local option.
- **React Native app:** use **`@pipecat-ai/react-native-small-webrtc-transport`** with `@pipecat-ai/client-js` in the Expo dev build.
- **Daily and LiveKit:** these need hosted (Daily) or self-hosted (LiveKit server container) infrastructure. Skip them.
- **PSTN:** document it as an optional path through **Exotel → WebSocket → `ExotelFrameSerializer`** (8 kHz). It needs a public URL (ngrok) and an Exotel account, so it is not "local only".

### Cited Findings
- **SmallWebRTCTransport [verified]:**
  - It provides "serverless" peer-to-peer WebRTC between client and bot, with audio, video and data channels.
  - It needs no STUN/TURN on the same LAN. STUN is needed across networks, and **TURN is recommended for production / strict NATs**.
  - **Docker on macOS without `--network=host` needs both STUN and TURN.**
  - You implement the offer/answer signalling yourself. The dev runner returns ICE info in its `/start` response.
  - Install with `pipecat-ai[webrtc]` (aiortc).
  - The data-channel SCTP chunk size is `PIPECAT_SCTP_MAX_CHUNK_SIZE` (default 1100).
  - — [Pipecat SmallWebRTC docs](https://docs.pipecat.ai/server/services/transport/small-webrtc)
- **React Native client SDK [verified]:**
  - The SDK supports Daily and SmallWebRTC transports. Installing the RN transport pulls in the matching JS SDK, and it speaks the **RTVI standard**.
  - The quick start uses `@pipecat-ai/react-native-daily-transport` plus `@pipecat-ai/client-js`.
  - — [Pipecat RN client docs](https://docs.pipecat.ai/client/react-native/introduction)
- **`@pipecat-ai/react-native-small-webrtc-transport` [verified, secondary]:**
  - Exports `RNSmallWebRTCTransport`. Requires iOS ≥15 and Android minSdk ≥24.
  - Expo setup goes through a config plugin and a dev client, because `react-native-webrtc` won't run in Expo Go.
  - Versions differ by source: jsDelivr shows 1.8.0 and Socket.dev shows 1.4.1.
  - Its docs' setup example uses `DailyMediaManager`, with `@daily-co/react-native-webrtc` peers.
  - — [jsDelivr README](https://cdn.jsdelivr.net/npm/@pipecat-ai/react-native-small-webrtc-transport@1.8.0/README.md), [Pipecat RN SmallWebRTC docs](https://docs.pipecat.ai/client/react-native/transports/small-webrtc), [react-native-webrtc Expo guide](https://react-native-webrtc.github.io/handbook/guides/extra-steps/expo.html)
- **Web transport package [verified]:** the browser transport is `@pipecat-ai/small-webrtc-transport`, at 1.10.4 on jsDelivr. — [jsDelivr README](https://cdn.jsdelivr.net/npm/@pipecat-ai/small-webrtc-transport@1.10.4/README.md)
- **Supply-chain warning [verified]:** Socket.dev's page for the RN package shows a banner about the "Shai-Hulud" npm compromise wave affecting 834 packages. The banner is general, and the page did not say this package was compromised. Pin exact versions and run `npm audit` / Socket. — [socket.dev](https://socket.dev/npm/package/@pipecat-ai/react-native-small-webrtc-transport)
- **ExotelFrameSerializer [verified]:**
  - Takes `stream_sid` (required) and `call_sid` (optional, unused).
  - `InputParams(audio_in_sample_rate=8000, audio_out_sample_rate=8000)`. `exotel_sample_rate` is deprecated since 1.16.0.
  - Handles audio conversion and DTMF events.
  - — [Pipecat Exotel serializer reference](https://reference-server.pipecat.ai/en/latest/api/pipecat.serializers.exotel.html)
- **exotel-chatbot example [verified]:** architecture is Phone ↔ Exotel ↔ WebSocket stream ↔ Pipecat. It has `inbound/` and `outbound/` READMEs and uses Exotel's stream/voicebot applet. — [pipecat-examples/exotel-chatbot](https://github.com/pipecat-ai/pipecat-examples/tree/main/exotel-chatbot)
- **Pipecat-examples folders [verified]:**
  - Phone: `twilio-chatbot`, `plivo-chatbot`, `telnyx-chatbot`, `phone-chatbot` (Daily PSTN/SIP), `sip`.
  - WebRTC and clients: `p2p-webrtc`, `push-to-talk` (Voice UI Kit plus JS/React SDKs), `simple-chatbot` (React, JS, Swift, Kotlin and **React Native** clients).
  - Other: `local-smart-turn`, `open-telemetry`, `websocket`, `whatsapp`, `sms-verification`, `ivr-navigation`.
  - — [pipecat-examples](https://github.com/pipecat-ai/pipecat-examples)

### Inferences
- **Docker on Windows:** Docker Desktop has the same NAT problem as macOS. aiortc picks ICE candidates inside the container, so either run the **Pipecat bot natively on Windows (uv venv)**, or publish a UDP range and use a coturn container for TURN.
  - **Recommendation:** run the bot natively for the demo, and keep Postgres, Next.js and the SMS mock in Docker.
- **Phone on the LAN:** the RN app reaches the bot at `http://<laptop-LAN-IP>:7860/api/offer`. Same Wi-Fi means no STUN is needed.
- **Web UI:** use `@pipecat-ai/client-react` plus Voice UI Kit components, borrowing from the `push-to-talk` example, for the call screen: mic level, a transcript via RTVI `user-transcription`/`bot-transcription` events, and a hang-up button. Note: `@pipecat-ai/client-react` and Voice UI Kit were seen only in the examples README, not on their own docs pages.
- **Which examples to borrow from:**
  - `p2p-webrtc`: SmallWebRTC offer endpoint plus a JS client.
  - `simple-chatbot/client/react-native`: RN client wiring.
  - `push-to-talk`: Voice UI Kit and PTT. Reuse it for the low-bandwidth PTT mode.
  - `local-smart-turn`: turn config.
  - `exotel-chatbot/inbound`: PSTN path.
  - `twilio-chatbot`: well-documented WebSocket telephony pattern with a hang-up REST call.
  - `phone-chatbot`: Daily warm/cold-transfer patterns.
  - `open-telemetry`: latency traces with Langfuse.
  - `examples/flows` in the core repo: Flows patterns.

### Gaps
- I didn't confirm the exact RN SmallWebRTC peer dependencies for Expo SDK 58. The version conflict between 1.8.0 and 1.4.1 is unresolved; check `npm view`.
- Whether the Exotel serializer handles interruption "clear" messages is not stated.

---

## 4. Human fallback and operator takeover

### Takeaway
- **Pipecat has no built-in "operator joins" feature for SmallWebRTC.** Its documented warm transfer relies on Daily PSTN dial-out, with the bot as the bridge.
- **For a local PoC, implement takeover inside the bot process:**
  - The operator's browser connects as a second SmallWebRTC peer to the same bot session.
  - A "takeover" control mutes the TTS/LLM branch with a gate processor.
  - Caller ↔ operator audio is relayed through the bot. STT keeps running so transcription and summarisation continue.

### Cited Findings
- **Daily PSTN transfers [verified]:**
  - **Warm** transfer keeps the bot on the call as the bridge. **Cold** transfer drops the bot via SIP REFER.
  - The warm-transfer example includes a transfer coordinator, hold music, audio gating, an LLM transfer function and dial-out event handling.
  - A cold-transfer example exists at `phone-chatbot/daily-pstn-cold-transfer`.
  - PSTN dial-out needs Daily approval. SIP dial-out does not.
  - — [Pipecat Daily PSTN docs](https://docs.pipecat.ai/guides/telephony/daily-pstn)
- **LiveKit [verified]:** LiveKit has a prebuilt `WarmTransferTask` that dials the human, gives context and merges the calls. — [LiveKit warm transfer](https://docs.livekit.io/agents/prebuilt/tasks/warm-transfer/)
- **Deepgram guidance [verified]:** the agent stays on the bridge until the human confirms they are ready, and offers a callback if nobody answers. — [Deepgram handoff guide](https://deepgram.com/learn/ai-voice-agent-human-handoffs-warm-transfer-calls)

### Inferences
- **Escalation triggers:** these are rules, not LLM judgement. Call `request_human` when any of the following happens:
  - The caller says "insaan/human/operator" or keeps repeating themselves.
  - Two consecutive empty or unintelligible turns. Use `empty_user_turn` from v1.12.
  - A triage red flag: not breathing, fire, trapped, multiple victims.
  - Location confidence stays low after 2 attempts.
  - The LLM, STT or TTS errors more than N times, or the TTS timeout fires.
  - Total call time exceeds 3 min without the core fields.
  - Language not supported, e.g. Odia speech detected.
  - The operator presses "Take over" on the dashboard.
- **Takeover sequence:**
  1. The bot says the cached phrase "Connecting you to an operator, stay on the line".
  2. The dashboard shows the live transcript plus an LLM summary (location, injuries, victims), produced by a one-shot 120b call over the context.
  3. The operator clicks Join, and their browser opens a SmallWebRTC connection to `/api/offer?role=operator&session=<id>`.
  4. The bot sets `ai_muted=True`. Gate the LLM-to-TTS path with a custom `FrameProcessor` that drops `LLMRunFrame`/text while muted, or swap the Flow to a "human" node with no functions.
  5. Mix the operator audio into the caller output and the caller audio to the operator.
  6. STT continues, so the transcript keeps flowing to the incident record.
  7. "Hand back" un-mutes the bot.
  - This is **UNVERIFIED** as a pattern: multi-peer SmallWebRTC in one pipeline needs a custom audio relay. It's estimated as the riskiest piece.
- **Simpler fallback with no audio relay:**
  - The operator "takes over" by text: they type and the bot speaks it via `TTSSpeakFrame`, so the operator speaks through the bot voice.
  - Or the system triggers `tel:` callback / dial-112 instructions.
  - Build this first, then attempt the audio relay.

### Gaps
- I found no open-source Pipecat example of a human joining a SmallWebRTC session. I didn't open the Daily warm-transfer example code.

---

## 5. Low and no network for rural India

### Takeaway
- **Evidence:** Odisha still has about 1,900 villages with no mobile signal and about 2,700 without 4G (Aug 2025). The design therefore needs a ladder of degradation:
  1. Real-time voice over WebRTC/Opus at about 16 kbps.
  2. Push-to-talk clips stored and forwarded.
  3. A structured SOS SMS of 160 characters or fewer, received locally through an Android SMS-gateway phone.
  4. `tel:112`.
- **Rules for every rung:** every message carries a client-generated incident ID (ULID) so the server can de-duplicate. The dashboard shows last-seen and degraded-mode state.

### Cited Findings
- **Odisha coverage [verified]:**
  - 51,176 villages in total, 49,255 with mobile coverage and **48,490 with 4G**. That leaves **1,921 with no mobile coverage** and, by implication, about 2,686 without 4G.
  - Source: a Rajya Sabha written reply by MoS Communications Dr Pemmasani Chandra Sekhar, reported 8 Aug 2025.
  - — [OMMCOM News](https://ommcomnews.com/odisha-news/1921-odisha-villages-still-off-the-mobile-grid-centre/)
  - A different reply gives 49,614 villages covered and 49,025 with 4G, i.e. about 1,562 without mobile, so the figures conflict by date. — [The Statesman](https://www.thestatesman.com/business/1562-villages-in-odisha-have-no-access-to-mobile-internet-connectivity-mos-1503521511.html)
  - 238 villages in Koraput and Rayagada lack connectivity. — [OdishaTV](https://odishatv.in/odisha/238-villages-in-odishas-koraput-rayagada-have-no-mobile-connectivity-centre-11076929)
  - USOF's 4G Saturation scheme targets all uncovered villages. USOF also publishes annexures with village-level lists, e.g. LSPQ 805 (answered 4 Feb 2026). — [USOF annexure](https://usof.gov.in/upload/parliament_questions/LSPQ_No_805/Annexure_for_LSPQ_No_805_Dy_No_2325_for_answer_on_04_02_2026.pdf)
  - Note that "village covered" does not mean the highway stretch has usable data.
- **Opus [verified]:**
  - Recommended speech bitrates are about 6 kb/s for narrowband, 10 kb/s for wideband and 16 kb/s for fullband.
  - The VoIP range is 10–24 kb/s: "10 Kb/s will deliver narrowband most of the time, 24 Kb/s should give fullband".
  - Keep 20 ms frames, because larger frames are more sensitive to loss.
  - — [Xiph Opus Recommended Settings](https://wiki.xiph.org/Opus_Recommended_Settings)
- **Opus FEC/DTX [not fetched]:** in-band FEC (`useinbandfec=1`) and DTX (`usedtx=1`) are SDP fmtp parameters for Opus. — [RFC 7587](https://www.rfc-editor.org/rfc/rfc7587)
- **SMS Gateway for Android [verified]:**
  - capcom6/android-sms-gateway is Apache-2.0 and runs on Android 6.0+.
  - It has Local, Cloud and Private-server modes. The local server runs on port 8080 with basic auth and Swagger at `/docs`.
  - Send with `POST /message`, body `{"textMessage":{"text":…},"phoneNumbers":[…]}`.
  - Register a webhook with `POST /webhooks {"id","url","event":"sms:received"}`. The payload has `{id, webhookId, event, deviceId, payload:{messageId, sender, recipient, simNumber, message, receivedAt}}`.
  - The release build allows only TLS, except to 127.0.0.1. Plain-HTTP LAN webhooks need the "insecure" build or HTTPS.
  - — [capcom6/android-sms-gateway](https://github.com/capcom6/android-sms-gateway)
- **Network simulation tools [not fetched, official URLs]:**
  - Chrome DevTools network throttling and custom profiles. — [Chrome DevTools docs](https://developer.chrome.com/docs/devtools/settings/throttling)
  - Android Emulator `-netspeed gsm|edge|umts…` and `-netdelay` options, also in Extended controls › Cellular. — [Android emulator command line](https://developer.android.com/studio/run/emulator-commandline)
  - Linux `tc qdisc … netem delay/loss/rate`. — [netem man page](https://man7.org/linux/man-pages/man8/tc-netem.8.html)
  - Shopify Toxiproxy, a TCP proxy with latency, bandwidth, timeout and slicer toxics. — [Toxiproxy](https://github.com/Shopify/toxiproxy)
  - Note that Toxiproxy is TCP-only, so it can't degrade WebRTC UDP media. Use netem, or Chrome/emulator throttling, for media.

### Inferences
- **Auto mode-switch:** the client keeps a connectivity score from:
  - `NetInfo` (type, `cellularGeneration`, isInternetReachable).
  - A 2 s HTTP ping RTT to `/api/health`.
  - WebRTC `getStats()` during a call: `packetsLost`, `jitter`, `roundTripTime`, and `availableOutgoingBitrate`.
- **The ladder:**
  - **Realtime:** 4G/3G with RTT under 400 ms and loss under 5%.
    - Cap the sender at about 16 kbps by setting `maxBitrate` via `RTCRtpSender.setParameters`, or munge the SDP with `maxaveragebitrate=16000;useinbandfec=1;usedtx=1`. **UNVERIFIED** whether aiortc honours these on its side.
    - Mono, 20 ms frames.
  - **PTT store-and-forward:** EDGE/2G, or a call that drops twice.
    - Record 5–15 s Opus/AAC clips at 12–16 kbps, about 20–30 KB each.
    - Queue them in expo-sqlite and upload with retry and exponential backoff.
    - The server runs Groq Whisper → gpt-oss and returns text plus a short TTS reply clip.
  - **SMS:** no data. Compose the structured SMS (below) and open the composer. Per 06, `expo-sms` needs a user tap.
  - **Dial 112:** offer `tel:112` at every rung, with a persistent button.
- **SOS SMS format (≤160 chars, GSM-7 only):**
  - Template: `RG1 <ULID-10> <lat5>,<lon5> <sev-hex> <flags> <t-hhmm> <digipin>`.
  - Example: `RG1 01JFZ8K2QX 19.31452,84.79403 S3 B1V2F0T1 1432 4P3-JK8-T5M7`. That's about 70 characters, leaving room for a 40-char free-text landmark.
  - Severity: S0–S4. Flags: B = breathing unknown/no, V = victims count, F = fire, T = trapped.
  - Use 5 decimal places for coordinates, about 1.1 m precision.
  - The server parses it with a regex, de-duplicates on the ULID, and stores `channel='sms'`.
- **Idempotency:** the client generates a ULID when the SOS starts, and every channel (WebRTC session, PTT upload, SMS, later sync) uses it. The server upserts with `ON CONFLICT (incident_id) DO UPDATE` and merges the channels into one timeline.
- **Store-and-forward queue:**
  - An expo-sqlite `outbox(id, incident_id, kind, payload, attempts, next_at)`.
  - Flush it on NetInfo "reachable" and on app foreground.
  - Use MMKV only for small flags, e.g. the last known location.
- **One-machine SMS demo:**
  - **Option (a), real:** an Android phone running SMS Gateway on the same Wi-Fi, with its webhook pointed at the laptop's `/api/sms/inbound`. A second phone sends the SOS SMS.
  - **Option (b), simulated:** a "Mock SMS gateway" Docker service that POSTs the identical `sms:received` JSON. The demo UI shows "Simulated SMS" clearly.
  - Implement (b) first. The payload is the same, so (a) becomes a drop-in.
- **Offline maps:**
  - MapLibre RN offline packs for the Ganjam corridor, plus a bundled PMTiles extract served locally for web.
  - The app also caches the nearest hospitals and the ambulance-base list in SQLite, so the victim screen works offline.
  - **[not fetched]:** [MapLibre RN](https://github.com/maplibre/maplibre-react-native), [PMTiles](https://docs.protomaps.com/pmtiles/).
- **Dashboard states:** each device or incident shows:
  - `last_seen_at`.
  - Location age: green under 60 s, amber under 5 min, red beyond.
  - A channel badge: LIVE VOICE, PTT, SMS, 112-HANDOFF, OFFLINE.
  - The "stale location" badge is computed server-side from `last_seen_at`.
- **USSD/IVR (future, document only):**
  - A missed-call or IVR number through Exotel: call it, DTMF 1 = crash, 2 = injured, then the bot asks for a landmark. The same Pipecat bot behind `ExotelFrameSerializer` handles DTMF.
  - USSD needs a telecom aggregator short code and isn't feasible in a PoC.
- **Test plan:**
  - Chrome "Slow 3G" and a custom 50 kbps / 500 ms / 5% profile on the web SOS.
  - Android emulator `-netspeed edge -netdelay gprs`.
  - `tc netem` in a Linux container in front of the bot, or WSL2, for UDP loss/jitter. **UNVERIFIED** that it is usable on Docker Desktop for Windows without privileged mode (needs `--cap-add NET_ADMIN`).
  - Toxiproxy between the app and the Next.js API, to test the outbox, retries and duplicate suppression.

### Gaps
- I didn't find TRAI-specific highway-corridor data quality numbers (e.g. median rural speeds in Ganjam), or a direct official PDF for the 1,921 figure. The figure comes from a news report of a Rajya Sabha reply.
- I found no measured Opus/WebRTC behaviour on real EDGE in India.
- DIGIPIN encoding library details were not researched here.
