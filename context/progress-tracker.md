# Progress Tracker

## Current phase
Building the end-to-end PoC. Units 1–4 are done and tested. Unit 5 (voice) is next. See `HANDOFF.md` at the repo root for the full continuation brief.

## Build order (one build, ordered units)
1. [x] Monorepo scaffold, DB migrations, Ganjam seed (OSM hospital coordinates, SIM fleet, demo users, gazetteer)
2. [x] packages/shared: types, triage rules, ranking, RG1 SMS codec, crash detector, claim checker, escalation rules, ULID. **16 Vitest tests pass; typecheck is clean.**
3. [x] services/geo (FastAPI): route, matrix, snap, coverage, demand (synthetic crashes), MCLP optimiser (PuLP 4 + HiGHS), what-if. **9 pytest tests pass** on a synthetic grid graph.
   - [ ] The real Ganjam road graph is not downloaded yet. See HANDOFF §5.
4. [x] services/api (Fastify + Socket.IO): incidents (idempotent ULID upsert), append-only events, coordinator, approvals, hospital flow with timeout and escalation, retargeting on priority change, ambulance simulator, SMS webhook, voice bridge, KPIs, planning proxy, demo reset. **11 Vitest integration tests pass** against the `pranrekha_test` database.
5. [ ] services/voice: Pipecat 1.19 bot (Silero, Groq STT/LLM, custom EdgeTTSService), tools → API, `/notify`, `/takeover`. The project is created and its packages are installed, but `bot.py` is not written yet.
6. [ ] apps/web: Next.js + shadcn. Pages: `/`, `/sos` (call UI), `/control`, `/hospital`, `/planning`.
7. [ ] apps/mobile: Expo rider app.
8. [ ] E2E: Playwright full scenario including a WebRTC call with fake audio; demo seed script; README; video; deck.

## Completed
- Research, master report (`reports/RescueGrid build research and plan.md`), deck brief (`deck/`), context files
- Units 1–4 above

## Decisions made during the build
- **Postgres:** role `admin`, password `admin` (superuser). Databases `pranrekha` (dev) and `pranrekha_test` (tests). There is no PostGIS, so lat/lng are stored in columns.
- **Solver:** PuLP 4.x no longer bundles CBC, so the optimiser uses `pulp.HiGHS` via `highspy`. The variable API is `prob.add_variable(name, cat="Binary")`; `prob.solve()` returns stats with `.status.name`.
- **Priority changes:** when priority rises, the coordinator withdraws hospital requests that are no longer eligible. It withdraws the open dispatch proposal only if a better unit now ranks first.
- **Location agent:** it never overwrites an `approximate` gazetteer location unless the caller later gives GPS.
- **Simulator:** `SIM_SPEEDUP` and `SIM_MIN_LEG_S` env vars compress the demo.

## Open questions
- Is the Odia voice available in edge-tts? Run `uv run edge-tts --list-voices | grep or-IN` in `services/voice`.
- The user should regenerate the Groq key after the hackathon, because it was pasted into chat.
