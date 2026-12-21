# Progress Tracker

## Current phase
v2 (21 Dec): every role works end to end in the browser on the full Ganjam OSM road graph:
SOS → operator approval → hospital accept → crew vitals → arrival → handover → family track page.
Remaining:
- live voice test with Groq;
- mobile v2 (onboarding, emergency contact);
- Playwright E2E;
- a refreshed demo video and deck.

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

## Update 2026-12-21: v2 (security, roles, full data, new UI)
- **API security:**
  - Staff sign in with user id + PIN (scrypt) and get a JWT.
  - Roles: operator, hospital (scoped to its hospital), ambulance_crew (scoped to its unit), planner, admin, plus a service token for the voice bot and scripts.
  - helmet, a CORS allowlist, rate limits (login 10/min/IP), a 64 KB body limit and an auth audit log.
  - Sockets join rooms the server decides (`ops`, `hosp:<id>`, `crew:<amb>`, `track:<token>`).
  - The public may only create or answer its own SOS (the ULID acts as a capability), read a redacted `/sos/:id`, and read `/track/:token`.
- **New workflows:**
  - The crew status ladder, and vitals with red flags (GCS ≤13, SBP <90, RR <10/>29, SpO₂ <90, HR >130/<50).
  - Police and fire picked from real OSM stations, plus NHAI 1033 on NH; a family SMS with the track link and no medical data.
  - Public cancel only before an ambulance is confirmed.
  - The operator can **ask timed-out hospitals again** (`POST /incidents/:id/hospitals/retry`).
  - Analytics from the event log against NAS benchmarks.
- **Data:**
  - Full Ganjam drive graph: **6,380 nodes / 15,373 edges** (tiled Overpass with mirror fallback, `services/geo/fetch_data.py`).
  - 293 OSM facilities, of which 13 police and 4 fire are seeded as stations; 782 places; 265 landmarks; 804 corridor features.
  - `data/ganjam_reference.json` holds cited crash, EMS and language figures, each labelled real, derived or assumption.
  - Geo `/blackspots` clusters the synthetic crash points.
- **Web v2:**
  - Real shadcn/ui (radix-nova) and an AppShell with a role-filtered sidebar and a ⌘K palette.
  - Pages:
    - login with PIN;
    - a three-pane control room;
    - a hospital ED with capacity and decline reasons;
    - a mobile-first crew screen;
    - planning (coverage, MCLP, black spots, Ganjam data);
    - analytics (recharts, plus a table view);
    - public SOS in Odia, Hindi and English, with a share-track card;
    - `/track/[token]`;
    - a new landing page.
  - Legacy components were removed.
- **Session:** stored per tab (`sessionStorage`), so one machine can run several roles side by side and a shared PC signs out when the tab closes.
- **Tests:**
  - API 33/33 (`test/flow.test.ts` + `test/v2.test.ts`);
  - geo 9/9 (full graph);
  - voice 5/5.
  - The web typecheck and `next build` pass.
  - A manual browser run of every role passed.
- **Measured on the full graph:**
  - Gangapur → MKCG: 62.7 km / 60 min by road.
  - 20-min coverage (day): 60.3% of NH/SH km and 42.7% of synthetic crash points.
  - MCLP with 3 new bases: 45.5% → 61.4%, solved in 0.05 s.

## Open questions
- Add a Groq key to `.env` (`GROQ_API_KEY`) to test the live voice agent and LLM summaries.
- Is an Odia voice available in edge-tts? `or-IN-SubhasiniNeural` is listed in the bot config; not tested.
- Confirm the submission deadline on the portal.
