# Progress Tracker

## Current phase
End-to-end PoC is working: web, mobile, voice, API, DB, idea submission. Remaining: real OSM road graph for geo/planning, live voice test with a Groq key, the video and the ≤10-slide deck.

## Build order (one build, ordered units)
1. [x] Monorepo scaffold, DB migrations, Ganjam seed (OSM hospital coordinates, SIM fleet, demo users, gazetteer)
2. [x] packages/shared: types, triage rules, ranking, RG1 SMS codec, crash detector, claim checker, escalation rules, ULID. **16 Vitest tests pass.**
3. [x] services/geo (FastAPI): route, matrix, snap, coverage, demand, MCLP optimiser, what-if. **9 pytest tests pass** on a synthetic grid.
   - [ ] The real Ganjam road graph is still downloading (`fetch_osm.py`; Overpass is slow). `fetch_graph_fast.py` is a major-roads backstop; the kumi mirror returned HTML errors on 20 Dec.
4. [x] services/api: **11 integration tests pass**. Added on 20 Dec: `/incidents/:id/voice-event`, CORS for PUT/PATCH, `SIM_MAX_LEG_S`, live pre-arrival summaries, and a fix for "towards towards" in location labels.
5. [x] services/voice: Pipecat 1.19 bot with SmallWebRTC, Groq STT/LLM, streaming Edge TTS (≈0.73 s to first audio), ClaimGuard, TakeoverGate, `/notify`, `/takeover`, `/hangup`. **5 pytest tests pass.** Not yet tested on a live call, because there is no Groq key on this machine.
6. [x] apps/web: `/`, `/sos`, `/control`, `/hospital`, `/planning`; demo scenarios panel. The typecheck and `next build` pass.
7. [x] apps/mobile: Expo 58 rider app (ride mode with the shared CrashDetector, replay, countdown, hold-to-SOS, status, SMS/112, WebView call). It typechecks and bundles for web.
8. [~] E2E and deliverables:
   - Done: `scripts/demo.ts` scenarios, `scripts/eval-detector.ts`, README (8 sections), idea submission PDF.
   - TODO: Playwright multi-tab test, deck, video.

## Decisions made during the build
- **Postgres:** embedded-postgres (npm) instead of a system install. `npm run db:start` runs PostgreSQL 17 from `data/pg`, initialised with **UTF-8 / locale C**, because the Windows default of WIN1252 broke Hindi and "→". Role `admin`/`admin`; databases `pranrekha` and `pranrekha_test`.
- **Solver:** PuLP 4 + HiGHS.
- **Priority changes:** withdraw ineligible hospital requests; re-propose a unit only if a better one ranks first.
- **Location agent:** never overwrites an approximate gazetteer location unless the caller gives GPS.
- **Voice offer:** the JS client sends `requestData`. The bot accepts `requestData`, `request_data` or query parameters.
- **Mobile:** a standalone npm project, outside the workspaces so its React version can't clash with Next. Metro `watchFolders` include `packages/shared`.
- **Detector evaluation:** realistic noise gives recall 0.90 / precision 1.0; the stress profile (phone handled after the crash) gives recall 0.43. Both are reported honestly in the README.

## Update 2026-12-20 23:15: demo video + real roads
- Demo video done: `submission/PranRekha_demo.mp4` (118.7 s). Pipeline in `video/` (storyboard.json, cards.html, record.ts via Playwright + system Chrome, build.py via Edge TTS + ffmpeg).
- OSM drive graph downloaded (858 nodes; 296 corridor features). Geo service fix: snap only to the largest strongly connected component (the crash point was snapping to a dangling 2-node one-way fragment, so every route failed). Gangapur → MKCG is now 78.7 km by real road.
- The Next.js dev indicator is hidden (`devIndicators: false`) for clean recordings.
- Still open: live voice test (needs GROQ_API_KEY), pitch deck, Playwright E2E, /planning check on real graph, team names.

## Open questions
- Add a Groq key to `.env` (`GROQ_API_KEY`) to test the live voice agent and LLM summaries.
- Is an Odia voice available in edge-tts? `or-IN-SubhasiniNeural` is listed in the bot config; not tested.
- Confirm the submission deadline on the portal.
