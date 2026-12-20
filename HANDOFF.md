# HANDOFF — continue building PranRekha

> **New Claude session:** read this file first, then `CLAUDE.md` and the `context/` files it lists, then continue from §6.
> Keep updating `context/progress-tracker.md` after each unit.

## 1. What this is
**PranRekha** (प्राणरेखा, "lifeline", tagline "From crash to care, one unbroken line") is an entry for the PanIIT/IIT Madras CoERS Road Safety Hackathon 2027, **Theme 3 (emergency care)**.
- It is a crash-to-care coordination layer that sits on top of 112, 108, 1033, hospitals and PM-RAHAT.
- Pilot area: Ganjam, Odisha (NH-59, NH-326/SH-17, NH-16).
- Key local rule: Odisha 108 ambulances **cannot transfer a patient after stabilisation**, so the first hospital must be able to give definitive care.

The user's goal is a fully working local PoC: everything runs on this Windows laptop with **no Docker**.
- Database: local Postgres 17.
- LLM: Groq (`gpt-oss-20b` for fast live turns, `gpt-oss-120b` for summaries).
- STT: Groq Whisper.
- TTS: Edge TTS.
- Voice: a **real-time Pipecat voice agent** that the caller "calls" from the app or web. It must be fast, have a human fallback and be telephony-ready later (Exotel/Twilio serializer).
- Low or no network must work: a voice → push-to-talk → RG1 SMS → `tel:112` ladder, with one ULID per incident across all channels.

The rest of this section lists the hackathon deliverables.
- Submission inputs: the idea PPT (8 points), PoC ZIP + README (8 sections), a ≤2-minute video (20 s problem / 70 s solution / 30 s impact) and a ≤10-slide deck (novelty first).
- Weights: impact 25, PoC 20, novelty 10, soundness 10, evidence 10, feasibility 10, video 10, scale/cost 5.
- Rules: honest failure modes (night, rain, rural), credit all data sources, and everything shown in the video must run from the repo.
- **The submission deadline may be 20 Dec 2026.** The user should confirm it on the portal.

Key documents:
- `reports/RescueGrid build research and plan.md`: the master research and plan (about 25k words; "RescueGrid" was the working name, now PranRekha). It contains verified evidence with sources, the architecture, voice and low-network design, and the README/video/deck plans.
- `deck/PranRekha pitch deck brief.md`: the master image prompt plus the content for all 10 slides.
- `research_notes/RescueGrid build research and plan/00–07*.md`: detailed notes. 04 has Ganjam OSM coordinates, 05 the UI/UX spec, 07 the Pipecat and low-network design.
- `context/*.md`: overview, architecture, UI tokens, code standards, workflow and progress.

## 2. Environment (already set up)
- Tools: Node 24, npm workspaces (no pnpm), Python 3.12 + `uv`, Postgres 17 service `postgresql-x64-17`.
- Postgres: user `admin`, password `admin`, superuser. Databases `pranrekha` (dev) and `pranrekha_test` (tests). The original `postgres` superuser password is unknown and is not needed.
- `.env` at the repo root holds `GROQ_API_KEY` (already filled; **never print or copy it**) and `DATABASE_URL=postgres://admin:admin@localhost:5432/pranrekha`, plus the ports and models from `.env.example`.
- Ports: API **4000**, geo **8001**, voice **7860**, web **3000**.
- The Groq key was tested live: 20b answered in Hindi in about 0.8 s, 120b in about 0.4 s.

## 3. Repo layout and status
```
packages/shared   DONE  zod types, triage.ts (rules→P1–P4; LLM never sets priority), ranking.ts (hospitals: capability→empanelment→ETA;
                        ambulances: availability→ALS match→ETA), sms.ts (RG1 codec), crash.ts (speed-armed ≥4g, speed drop, stillness;
                        syntheticLog for replay), claims.ts (claim checker), index.ts (escalationReasons, ulid)
db/migrations     DONE  001_init.sql (users, hospitals, ambulances, incidents, append-only incident_events w/ trigger, transcripts,
                        dispatch_proposals, hospital_requests, sms_messages, ambulance_tracks), 002_places.sql (gazetteer)
services/api      DONE  Fastify+Socket.IO :4000. src/server.ts (routes), coordinator.ts (triage, then location/safety/dispatch/hospital/
                        documentation agents in parallel; approve/reject; hospitalRespond; sweepTimeouts; confirmHandover → SIM PM-RAHAT packet;
                        retarget on priority change), incidents.ts, simulator.ts (moves SIM ambulances along geo routes), voiceBridge.ts
                        (POST VOICE_URL/notify/{id} with confirmed-only messages), geo.ts (calls geo; straight-line×1.4 fallback),
                        llm.ts (Groq), db/seed.ts (15 hospitals w/ real OSM coords + SIM capability, 15 SIM ambulances/responders,
                        7 demo users, 20 places; resetDemo()), test/flow.test.ts
services/geo      DONE  FastAPI app.py: /health /route /matrix /snap /coverage /demand /optimize (MCLP) /whatif /corridors.
                        fetch_osm.py downloads the Ganjam graph. tests/test_geo.py uses a synthetic grid graph.
services/voice    STARTED  uv project; deps installed: pipecat-ai[groq,webrtc,silero,local-smart-turn-v3]==1.19.0, edge-tts 7.4.2, av,
                        fastapi, uvicorn, httpx, python-dotenv. bot.py NOT written.
apps/web          TODO   apps/mobile TODO   tests/e2e TODO
```

### Important API routes (services/api)
- `PUT /incidents/:id` `{channel, fields, rider_id?, is_demo?}`: idempotent upsert keyed by the client ULID; triggers the coordinator.
- `GET /incidents?active=1`, `GET /incidents/:id` (incident, events, transcripts, proposals, hospital_requests, tracks, allowed_claims).
- `POST /incidents/:id/transcript {speaker, text}`, `/escalate {reason}`, `/takeover {operator, active}`, `/say {operator, text}` (the operator's text is spoken by the bot), `/fields`, `/cancel`, `/handover {by}`.
- `POST /dispatch/:pid/approve|reject`; `GET /hospitals`, `GET /hospitals/:hid/requests`, `POST /hospital-requests/:rid/respond {decision: accepted|declined|acknowledged, responder, note}`, `PATCH /hospitals/:hid`.
- `GET /ambulances /users /places /kpis /sms`; `POST /sms/inbound` (android-sms-gateway shape `{payload:{message,phoneNumber}}` or `{message, from}`).
- `POST /planning/{coverage,optimize,whatif,corridors,segments}` proxies to geo. `POST /demo/reset`.
- Socket.IO events: `incident:update`, `incident:event`, `incident:transcript`, `ambulance:position`, `ambulance:track`.

## 4. Commands
```powershell
# from repo root
npm run db:seed                       # migrate + seed + reset demo (dev DB)
npm run dev:api                       # API on :4000
npm run dev:geo                       # geo on :8001 (needs data/cache/ganjam_drive.graphml for real roads)
npm -w packages/shared run test       # 16 tests
npm -w services/api run test          # 11 integration tests (uses pranrekha_test, LLM disabled, geo/voice unreachable → fallbacks)
cd services/geo; uv run pytest -q     # 9 tests
cd services/geo; uv run python fetch_osm.py   # downloads OSM facilities + road graph (slow; Overpass)
```

## 5. Known issues and quirks
- **OSM download is unfinished.** `fetch_osm.py` was running in the old session (Overpass is slow; there are about 8 cached responses in `data/cache/osmnx/`). The cache persists, so **re-run `uv run python fetch_osm.py`** in `services/geo`; it resumes from the cache. It writes `data/osm_facilities.json`, `data/cache/ganjam_drive.graphml` and `data/corridors.geojson`. After it finishes, re-run `npm run db:seed` (it adds the OSM-only facilities) and check `GET :8001/health` for node and edge counts. If Overpass keeps timing out, shrink `BBOX` or set `ox.settings.overpass_url` to `https://overpass.kumi.systems/api`.
- **PuLP 4.x:** use `pulp.HiGHS`, `prob.add_variable(...)` and `res = prob.solve(...)`, then read `res.status.name`. CBC and `LpStatus` are gone.
- **Pipecat 1.19 API, checked in the installed source:**
  - `PipelineTask`/`PipelineRunner` are deprecated aliases. Use `pipecat.pipeline.worker.PipelineWorker`, `PipelineParams` and `pipecat.workers.runner.WorkerRunner`. Verify the imports exist before relying on them.
  - `GroqLLMService(api_key=..., settings=GroqLLMService.Settings(model="openai/gpt-oss-20b", reasoning_effort="low", temperature=...))`.
  - `GroqSTTService(api_key=..., settings=GroqSTTService.Settings(language=Language.HI))`. Language must not be None. The service is segmented and returns final transcripts only.
  - `LLMContext` + `LLMContextAggregatorPair(context, user_params=LLMUserAggregatorParams(vad_analyzer=SileroVADAnalyzer()))`. The VAD goes on the user aggregator. Smart Turn v3 is the default stop strategy.
  - Tools: `FunctionSchema(name, description, properties, required)`, `ToolsSchema(standard_tools=[...])`, `llm.register_function(name, handler)`. The handler receives `FunctionCallParams` (`.arguments`, `.result_callback`).
  - Frames: `TTSSpeakFrame(text)`, `LLMMessagesAppendFrame(messages, run_llm=True)`, `LLMRunFrame()`, `EndFrame()`.
  - Custom TTS: subclass `TTSService`, call `super().__init__(push_start_frame=True, push_stop_frames=True, ...)`, and implement `async def run_tts(self, text, context_id)` yielding frames. `self._stream_audio_frames_from_iterator(async_iter_of_pcm_bytes, in_sample_rate=24000, context_id=context_id)` streams the audio (the base class resamples). Settings class: `TTSSettings(voice=...)`; follow the Piper TTS source at `.venv/Lib/site-packages/pipecat/services/piper/tts.py`.
  - WebRTC: `SmallWebRTCRequestHandler().handle_web_request(SmallWebRTCRequest(sdp, type, pc_id, restart_pc, request_data), callback)` and `handle_patch_request(SmallWebRTCPatchRequest)`. Then `SmallWebRTCTransport(webrtc_connection=conn, params=TransportParams(audio_in_enabled=True, audio_out_enabled=True))`, with events `on_client_connected` and `on_client_disconnected`.
- The `incident_events` table is append-only by trigger. Demo reset uses TRUNCATE.

## 6. Next steps (in order)
1. **services/voice/bot.py.** Build a FastAPI app on :7860:
   - Endpoints: `POST /api/offer` and `PATCH /api/offer` (SmallWebRTC signalling; `request_data` carries `incident_id`, language and role), `POST /notify/{id}` (queue `TTSSpeakFrame` of `say_hi`/`say_en`, or the operator's `say`; return `{delivered}`), `POST /takeover/{id}` (mute the AI path and pass operator text through), `GET /health`.
   - Pipeline: transport.input → GroqSTT → user aggregator (Silero) → GroqLLM (20b, low reasoning) → EdgeTTSService (hi-IN-SwaraNeural / en-IN-NeerjaNeural; decode MP3 with PyAV to 24 kHz s16 mono) → transport.output → assistant aggregator.
   - Tools that call the API: `update_incident(fields)` → PUT `/incidents/:id` with channel `voice`; `request_human(reason)` → `/escalate`; `get_status()` → GET allowed_claims.
   - Post every caller and agent turn to `/transcript`.
   - System prompt rules: a calm Hindi/Hinglish/English 112-style intake (location → victims → conscious → breathing → bleeding → trapped → hazards), one question at a time, short sentences, first-aid guidance (do not move the neck, press on bleeding), and **never** claim an ambulance or hospital unless `get_status` shows it.
   - Test with a pytest unit test for EdgeTTS plus a scripted Groq tool-call test. Also check Odia voices.
2. **apps/web.** Next.js (App Router) + Tailwind v4 + shadcn/ui, with MapLibre (react-map-gl), socket.io-client and `@pipecat-ai/client-js` + `@pipecat-ai/small-webrtc-transport`. Follow the design tokens in `context/ui-context.md` and the spec in note 05.
   - `/sos`: no login, hold-to-SOS, geolocation, voice call with an orb and a live transcript, offline fallback (RG1 SMS text and `tel:112`).
   - `/control`: dark 3-panel layout (incident queue | map with ambulances, routes and incidents | detail: timeline, transcript, fields, Approve/Reject (A/R), takeover + say box, hospital request states), a KPI strip, and a SIM badge.
   - `/hospital`: light theme, pick the hospital user, incoming request cards with a countdown, Accept/Decline, handover.
   - `/planning`: coverage map coloured by minutes, corridor stats, MCLP optimise, what-if, condition toggle (normal/night/rain).
   - `/`: a landing/story page for judges.
   - The demo user switcher uses the seeded users (Ravi rider, Sunita bystander, Priya operator, Dr. Anil MKCG, Dr. Swati BCMS, Rakesh NHAI planner).
3. **apps/mobile.** Expo rider app: ride mode with crash detection (shared `CrashDetector`; replay `syntheticLog("crash")`), 15 s countdown, hold-to-SOS, call screen (WebView of `/sos?call=1` is acceptable for the PoC), SMS composer with RG1 and `tel:112`, language choice.
4. **E2E.**
   - Playwright with multiple tabs: SOS → control approve → hospital accept → handover. Also a WebRTC call using Chrome `--use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<hindi.wav>`; generate the WAV with edge-tts.
   - `scripts/demo.ts`: reset plus a scripted Ravi scenario. The demo crash point is NH-59 near Gangapur (19.865, 84.612); snap it to the road once the graph exists.
   - Measure crash-detector precision/recall on synthetic logs, voice latency and time-to-acceptance. Put the real numbers in the README and deck slide 9.
5. **Deliverables.**
   - Root README with the 8 required sections, data credits (OSM ODbL, MoRTH 2025, NAS 2026, etc.) and failure modes.
   - The idea-submission text (drafted in the master report §18.1).
   - The deck via PptxGenJS from the deck brief.
   - The demo video via Playwright recording + Remotion (≤2 min).

## 7. Rules to keep
- The LLM converses, extracts and summarises. Priority, ranking and escalation stay deterministic.
- The agent may tell the caller only what a confirming event proves (`allowed_claims`).
- Label every simulated item SIM. Hospital capabilities, fleet, responders, crash points and adapters (108/112/eDAR/PM-RAHAT) are simulated. Facility coordinates are real OSM data.
- The UI uses shadcn only; do not mix in HeroUI on web. Severity colours are Okabe–Ito (P1 `#D55E00`◆, P2 `#E69F00`▲, P3 `#F0E442`●, P4 `#56B4E9`○). Brand colour is `#FF6B35`.
- Test every unit and update `context/progress-tracker.md`.
