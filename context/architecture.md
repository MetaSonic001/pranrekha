# Architecture

## Repo layout (npm workspaces)

- `apps/web`: Next.js (App Router, TS, Tailwind v4, shadcn/ui). Pages: `/` (story/landing), `/sos`, `/control`, `/hospital`, `/planning`. Talks to `services/api` over REST + Socket.IO, and to `services/voice` for the WebRTC offer.
- `apps/mobile`: Expo rider app (crash detection, SOS, fallback ladder, voice call).
- `services/api`: Node + Fastify + Socket.IO, port 4000. This is the coordination brain: the incident store, the coordinator and agents, adapters, the ambulance simulator and the SMS webhook.
- `services/geo`: Python FastAPI, port 8001. It holds the Ganjam OSM road graph (osmnx/networkx) and serves routes, travel-time matrices, corridor coverage, the MCLP optimiser (PuLP/CBC) and what-if.
- `services/voice`: Python Pipecat bot, port 7860. It runs SmallWebRTC, Silero VAD, Groq Whisper STT, Groq gpt-oss LLM and a custom EdgeTTSService. Its tools call `services/api` over HTTP.
- `packages/shared`: TS domain types (zod), triage rules, hospital/ambulance ranking, the RG1 SMS codec, the crash detector, and ULID. Shared by api, web and mobile.
- `db/`: SQL migrations and seed. `data/`: cached OSM extracts and seed JSON (real data plus a SIM flag).

## Storage

PostgreSQL 17 runs as a local Windows service, in database `pranrekha`. There is no PostGIS: coordinates are stored as `lat`/`lng` double precision, and all geometry work happens in `services/geo`.

Tables:
- Reference data: `users`, `hospitals`, `ambulances`, `responders`.
- Incident data: `incidents`, `incident_events` (append-only timeline/audit), `transcripts`, `dispatch_proposals`, `hospital_requests`, `sms_messages`.
- Simulation: `ambulance_tracks`.

## Event flow

1. The client (app, `/sos`, voice tools or SMS) upserts an incident by its client-generated ULID. The call is idempotent, so duplicates merge.
2. Every change appends an `incident_events` row (actor: ai / human / system / adapter). The API then emits a Socket.IO event (`incident:update`, `incident:event`), so consumers get pushes rather than polling.
3. The coordinator is triggered by field changes. It runs the agents in parallel as async tasks with their state in Postgres:
   - the location agent normalises the location;
   - the triage agent applies deterministic rules and sets the priority;
   - the dispatch agent ranks ambulances using geo ETA and creates a `dispatch_proposal` that waits for human approval;
   - the hospital agent ranks by capability → empanelment → ETA and sends `hospital_requests` to the top 2 in parallel. It times out after 90 s by default, then escalates to the next hospital;
   - the safety agent applies the escalation rules;
   - the documentation agent writes the LLM summary.
4. Voice status-back: the API POSTs confirmed updates to the voice bot (`/notify/{incident_id}`), and the bot speaks them.

## Invariants

- The AI never dispatches, accepts or closes. A human or adapter acknowledgement must be recorded first.
- Victim-facing claims ("ambulance assigned", "hospital accepted") may only be made when a confirming event exists (claim checker).
- Triage priority comes from rules, never from the LLM. The LLM only extracts fields (strict JSON) and converses.
- One incident ULID across all channels, and all writes are idempotent.
- Every simulated datum carries `is_simulated=true` and is badged SIM in the UI.
- `incident_events` is insert-only.
