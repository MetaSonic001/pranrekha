# PranRekha · प्राणरेखा — *From crash to care, one unbroken line*

**CoERS Road Safety Hackathon 2027 (IIT Madras) · Theme 3: Emergency care that saves crash victims · Pilot: Ganjam district, Odisha**

PranRekha is a crash-to-care **coordination layer** on top of 112, 108, NHAI 1033, hospitals and PM-RAHAT:
- A rider's phone detects the crash. Alternatively, a rider or bystander presses SOS, talks to a real-time voice agent, or sends one SMS.
- Every channel lands on **one incident record**.
- Parallel AI agents *propose* dispatch and hospital choices. A human operator *approves* them, and a named clinician *accepts* the patient.
- Every hand-off is **closed-loop**: sent → acknowledged → accepted / declined / timed-out, with automatic escalation.
- Destinations are chosen **for definitive care, not proximity**. This matters because in Odisha a 108 ambulance cannot move a patient after stabilisation: *the first hospital is the last hospital*.

| Deliverable | Where |
|---|---|
| Idea submission (8 points, PDF) | [`submission/PranRekha_Idea_Submission.pdf`](submission/PranRekha_Idea_Submission.pdf) |
| Demo scenarios (reproducible) | `npm run demo -- --scenario all --auto` · the **Demo scenarios** panel in `/control` |
| Master research and plan | [`reports/RescueGrid build research and plan.md`](reports/) (working name RescueGrid) |
| Pitch deck brief | [`deck/PranRekha pitch deck brief.md`](deck/) |

> **What we do NOT claim:**
> - We do not claim to be the first to connect 112, ambulances and hospitals. What is new is **confirmation, not notification**, plus the right first destination under a no-transfer rule.
> - We make no lives-saved claim.
> - The AI never sets priority, never picks the ambulance or hospital on its own, and never promises help that is not confirmed.

---

## 1. Overview and novelty

| # | Novelty | Where it is in the code |
|---|---|---|
| A | **Closed-loop, parallel hospital confirmation.** Two suitable hospitals are asked at once. A silent hospital times out and the request escalates. Only a named human "Accept" counts. Hospital contact never delays dispatch. | `services/api/src/coordinator.ts` (`hospitalAgent`, `hospitalRespond`, `sweepTimeouts`) |
| B | **Appropriate, not nearest.** Hospitals are ranked by capability, then empanelment, then road ETA. If the patient escalates (e.g. P2 → P1), requests to hospitals that can no longer give definitive care are **withdrawn**. | `packages/shared/src/ranking.ts`, `retarget()` |
| C | **Claim guard on the voice agent.** The bot may say "the ambulance is coming" only after a `dispatch.acknowledged` event. Unconfirmed sentences are replaced before TTS and logged to the timeline. | `services/voice/bot.py` (`ClaimGuard`), `packages/shared/src/claims.ts` |
| D | **Works with little or no network.** The channel ladder is voice → tap answers → **RG1 SMS** (GPS + flags in one 160-character GSM-7 SMS) → `tel:112`. A client-generated **ULID** merges every channel into the same incident. | `packages/shared/src/sms.ts`, `PUT /incidents/:id` |
| E | **Real-time voice intake with human takeover.** Hindi, Hinglish or English, asking one question at a time with first-aid guidance. The operator can listen, take over, or type a line that the bot speaks. | `services/voice/bot.py`, `/control` |
| F | **Planning linked to operations.** Road-network coverage in minutes (normal, night, rain), an MCLP ambulance-base optimiser and what-ifs, all using the same ETA logic as live dispatch. | `services/geo/app.py`, `/planning` |

## 2. Problem, users and place

- **1,84,769 road deaths in India in 2025** (≈506 a day; 71.5% rural). NH + SH are ≈5% of the network but carry 58.4% of deaths. *MoRTH, Road Accidents in India 2025.*
- **Only ~3 in 4 highway ambulance calls reached the scene** (~72% on core highways), arriving in 25–35 min. Victims went to the nearest hospital "irrespective of having a trauma facility". *Giribabu et al., J Family Med Prim Care 2024 (ISRO NRSC + AIIMS Jodhpur), PMID 38605810.*
- **Trauma-centre care reduced the risk of death by ~25%** (7.6% vs 9.5%). *MacKenzie et al., NEJM 2006 (US data).*
- MoRTH's own Table 10.2 lists "No automatic linkage with trauma care and hospitals" among its data-system gaps.
- National Ambulance Services guidelines 2026 require dispatch in under 3 min, reaching the patient within 20 min, and "coordinate with facilities to ensure readiness".
- **Odisha:** 6,483 deaths in 2025; 108 may use empanelled private hospitals but **cannot transfer a patient after stabilisation**. 1,921 villages have no mobile coverage.
- **Ganjam:** 391 deaths in 2024, ~46% on national highways. The pilot corridors are **NH-59** (Berhampur–Aska–Bhanjanagar), **SH-17 / NH-326** and **NH-16**.

**Users:** two-wheeler riders (47.7% of deaths) and pillions, car occupants, pedestrians, bystanders, 112/108 call-takers, ambulance crews, hospital emergency departments and district planners.

**Real vs simulated.**
- REAL: facility names and coordinates (OpenStreetMap) and the road network (OSM, where downloaded).
- SIMULATED and labelled **SIM** in the UI: hospital capabilities and bed status, the ambulance fleet and its movement, first responders, the 108, ERSS, eDAR and PM-RAHAT adapters, and the demo people.

## 3. Architecture

```mermaid
flowchart LR
  subgraph Callers
    APP[Rider app · Expo<br/>crash detector, SOS, SMS]
    SOS[Web /sos<br/>hold-to-SOS, tap intake]
    VOICE[Voice agent · Pipecat<br/>Silero VAD → Groq Whisper → gpt-oss-20b<br/>→ ClaimGuard → Edge TTS]
    SMS[SMS gateway<br/>RG1 codec]
  end
  APP -- PUT /incidents/:ulid --> API
  SOS -- PUT /incidents/:ulid --> API
  SOS <-- WebRTC --> VOICE
  VOICE -- tools: update_incident / request_human / get_status --> API
  SMS -- POST /sms/inbound --> API
  subgraph API[Coordination API · Fastify + Socket.IO]
    TRI[Triage rules P1–P4<br/>deterministic]
    AG[Parallel agents: location · safety ·<br/>dispatch · hospital · documentation]
    LOOP[Closed loop: sent → ack →<br/>accepted/declined/timed-out]
  end
  API --- DB[(PostgreSQL 17<br/>append-only incident_events)]
  API -- route / matrix / snap --> GEO[Geo · FastAPI + OSMnx<br/>coverage · MCLP · what-if]
  API -- push --> CTRL[/control · operator/]
  API -- push --> HOSP[/hospital · clinician/]
  API -- notify confirmed only --> VOICE
  GEO --> PLAN[/planning · NHAI/district/]
  API -. SIM adapters .-> EXT[108 CAD · 112 ERSS push · eDAR · PM-RAHAT]
```

**Who may decide what**

| Actor | May do | May not do |
|---|---|---|
| Voice LLM (gpt-oss-20b) | Converse, extract fields, give first-aid lines, request a human | Set priority, choose resources, claim unconfirmed help (blocked by ClaimGuard) |
| Rules (`packages/shared`) | Triage P1–P4, rank ambulances and hospitals, decide escalation | — |
| Dispatch / hospital agents | *Propose* a unit; *ask* hospitals in parallel; withdraw on re-triage | Dispatch without operator approval |
| Operator (human) | Approve / reject (A / R), edit fields, take over the call, speak via the bot | — |
| Clinician (human) | Accept / decline / reviewing; confirm handover | — |
| Documentation LLM (gpt-oss-120b) | Write a 2-sentence handover summary from the stored facts (template fallback) | Invent facts |

**Incident lifecycle:** `reported → triaged → dispatch_proposed → dispatched → on_scene → transporting → at_hospital → handed_over`. Every change appends a row to `incident_events`, which a trigger keeps append-only. The KPIs are computed from those timestamps.

## 4. Setup (Windows, no Docker, no admin)

Prerequisites: Node 22+, Python 3.12 with [uv](https://docs.astral.sh/uv/), and Chrome. A Groq API key enables the live voice agent and the LLM summaries; everything else works without one.

```powershell
copy .env.example .env            # then put your GROQ_API_KEY in .env
npm install
npm run db:start                  # terminal 1: embedded PostgreSQL 17 on :5432 (data in data/pg)
npm run db:seed                   # migrate + seed Ganjam hospitals, fleet, users, places
npm run dev:api                   # terminal 2: API + Socket.IO on :4000
npm run dev:web                   # terminal 3: web on http://localhost:3000
npm run dev:voice                 # terminal 4: voice agent on :7860 (needs GROQ_API_KEY)
npm run dev:geo                   # terminal 5: geo/planning on :8001 (needs the OSM graph, see below)
npm run dev:mobile                # optional: rider app in the browser on :8081 (Expo web)
```

- **Python services:** run `cd services/geo; uv sync` and `cd services/voice; uv sync` once.
- **Road graph:** run `cd services/geo; uv run python fetch_osm.py` to fetch the full graph and facilities. Overpass can be slow. `uv run python fetch_graph_fast.py` fetches major roads only, from a mirror.
- **Rider app on a phone:** run `cd apps/mobile; npx expo start` and scan the code with Expo Go. Set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL` to your laptop's LAN IP.
- **Voice from a phone:** the voice call needs HTTPS (a browser rule for microphones). It works on `localhost` on the laptop.
- **Demo pacing:** `.env` `SIM_SPEEDUP=20` and `SIM_MAX_LEG_S=40` keep each simulated ambulance drive under 40 s.

### Demo scenarios (for judges and the video)

Open `/control` (operator Priya), `/hospital?h=mkcg` (Dr. Anil, MKCG) and `/sos` in three windows, then pick one of these:

```powershell
npm run demo -- --scenario ravi           # creates the incident; YOU press A in /control and Accept in /hospital
npm run demo -- --scenario ravi --auto    # fully hands-free run, ~90 s from crash to handover
npm run demo -- --scenario all --auto     # five staggered incidents: busy control room
```

| Scenario | What it shows |
|---|---|
| `ravi` | NH-59 near Gangapur. The phone detects the crash and creates a P2 incident. A Hindi voice call reveals an unconscious rider with a head injury, so the incident becomes **P1**. Requests to Bhanjanagar SDH and Aska are **withdrawn** (they cannot give definitive care), MKCG and BCMS are asked, the operator approves, MKCG accepts, then transport, handover and the PM-RAHAT packet (SIM). |
| `sms` | No data at Aska: **one RG1 SMS** creates a full incident and an auto-reply. |
| `timeout` | NH-16: hospitals stay silent, so a **closed-loop timeout** escalates to the next hospital. |
| `decline` | Berhampur: BCMS declines ("no ICU bed") and MKCG accepts. |
| `text` | Free-text SMS: the location is approximated from the gazetteer and flagged for the operator to confirm. |

The live voice path works like this: open `/sos`, hold SOS, then **Talk**. Speak Hindi or English; the agent fills in the incident fields live in `/control`. Press **Take over** in `/control` to speak through the bot.

### Demo video (reproducible)

`submission/PranRekha_demo.mp4` (118.7 s, 1080p) is recorded from the **running apps**, not mock-ups. To rebuild it:

```powershell
npm run video:build -- audio     # Edge TTS voiceover + Hindi call lines
npm run video:record             # Playwright records /control, /hospital?h=mkcg and the rider app; writes marks.json
npm run video:build -- cards     # title and stat cards (video/cards.html)
npm run video:build -- assemble  # ffmpeg cut → video/out/PranRekha_demo.mp4
```

`video/storyboard.json` drives all four steps (narration, call lines, captions, which marks to cut). The voice call in the video is scripted: the Hindi lines are posted to the real API and voiced with Edge TTS. The live agent still needs `GROQ_API_KEY`. The crash point resolves to **SH-30** on real OSM roads.

## 5. Datasets and components

| Data | Source | Licence | Status |
|---|---|---|---|
| Road network, Ganjam bbox | OpenStreetMap via OSMnx / Overpass (fetched 20 Dec 2026) | ODbL | REAL |
| 81 health facilities (names, coordinates) | OpenStreetMap (`data/osm_facilities.json`) | ODbL | REAL |
| Hospital capability, ICU beds, empanelment, accepting status | Seeded for the demo | — | **SIM** |
| Ambulances (ALS/BLS/1033) and Rakshak first responders | Seeded at real town centres | — | **SIM** |
| Place gazetteer (20 towns and villages) | OSM / manual | ODbL | REAL (approximate) |
| Crash demand points for planning | Generated along the corridors | — | **SYNTHETIC** |
| Statistics in the README and PDF | MoRTH RAI 2025; NHM NAS 2026; MHA ERSS 2.0; SC 2026 INSC 567; JFMPC 2024; JETS 2024; NEJM 2006 | cited | See `reports/` §3 |

| Component | Used for | Licence |
|---|---|---|
| Groq `openai/gpt-oss-20b` / `gpt-oss-120b`, `whisper-large-v3-turbo` | Voice LLM / summaries / STT | API |
| Pipecat 1.19 (SmallWebRTC, Silero VAD, Smart Turn v3) | Real-time voice pipeline | BSD-2 |
| edge-tts (`hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`) | TTS | LGPL-3 (unofficial service) |
| Fastify, Socket.IO, postgres.js, zod, ulid | API | MIT |
| embedded-postgres (PostgreSQL 17 binaries) | Local DB with no install | MIT / PostgreSQL |
| Next.js 16, Tailwind 4, MapLibre GL, react-map-gl, lucide, sonner | Web | MIT / BSD-3 |
| CARTO basemaps | Map tiles | CC BY 3.0, © OSM contributors |
| Expo 58, expo-sensors, expo-location, expo-sms | Rider app | MIT |
| FastAPI, OSMnx, NetworkX, PuLP + HiGHS | Geo, MCLP optimiser | MIT / BSD / MIT |

## 6. Test results (measured on this laptop)

| Check | Result |
|---|---|
| Domain unit tests (`npm -w packages/shared run test`): triage, ranking, RG1 codec, crash detector, claim checker | **16 / 16 pass** |
| API integration (`npm -w services/api run test`): idempotent ULID upsert, P2→P1 re-targeting, approval → 108 ack → movement, decline → accept, timeout escalation, SMS merge, handover packet | **11 / 11 pass** |
| Geo (`cd services/geo; uv run pytest`): routing, matrix, coverage, MCLP, what-if (synthetic grid) | **9 / 9 pass** |
| Voice (`cd services/voice; uv run pytest`): ClaimGuard, tool-argument mapping, WebRTC offer parsing, Edge TTS streaming | **5 / 5 pass** |
| Voice TTS time-to-first-audio (Edge, streaming decode) | **≈0.73 s** (hi-IN and en-IN) |
| Crash detector on **synthetic** logs, 300 per class at 25/50/100 Hz (`npm run eval:detector`): realistic sensor noise | **recall 0.90, precision 1.00, 0 false alerts in 900 non-crash logs** (phone drop while walking, pothole, hard brake); alert ≈2.9 s after impact |
| Same, stress profile (phone handled after the crash) | **recall 0.43**: the stillness check fails, so manual SOS / SMS / 112 must stay available |
| End-to-end scripted scenario (`npm run demo -- --scenario ravi --auto`) | Crash → P1 → approved → MKCG accepted → transported → handover in ~95 s of demo time |

These numbers come from synthetic logs and a scripted demo, **not field data**. Real ride logs, voice word-error rate under noise, and latency at load are pilot work.

## 7. Failure conditions and limitations

- **Simulated adapters:** there are no public APIs for 108 CAD, 112 ERSS, eDAR or PM-RAHAT, so they are simulated and labelled SIM. Hospital capability and bed status are seeded, not verified.
- **Crash detection:**
  - It misses crashes when the phone is picked up or keeps moving after the impact (stress recall 0.43).
  - It is evaluated on synthetic logs only, so it never stands alone: hold-to-SOS, tap ×3, SMS and 112 are always offered.
  - Android OEM background limits can stop ride mode.
- **Night and rain:** ETAs use multipliers (assumptions, editable in planning). Darkness and rain also raise caller confusion, so the voice agent escalates to a human after repeated unclear turns.
- **Rural / no network:**
  - Voice needs data. SMS needs the user to tap Send, which is an OS rule.
  - Areas with no coverage at all still depend on someone reaching 112.
  - Location from description uses a small gazetteer and is marked "approximate" for the operator to confirm.
- **Language:** voice supports Hindi, Hinglish and English. Odia ASR is not reliable yet, so Odia callers rely on operator takeover (the TTS voice `or-IN-SubhasiniNeural` exists).
- **Without a Groq key** the voice agent cannot converse. `/sos` falls back to tap-mode intake, and summaries use a template.
- **Voice on a phone needs HTTPS** (browser microphone rule). The PoC demo uses `localhost`.
- **Road graph:** if the OSM download has not finished, ETAs fall back to straight-line distance ×1.4 (shown as the `eta_source`), and `/planning` shows "geo offline".
- **edge-tts is an unofficial service.** A pilot would use contracted TTS and ASR.
- **The triage rules need clinical review** before any real use.

## 8. Team, roadmap and licence

- **Roadmap:**
  - Month 0–1: onboard corridor hospitals with verified capability profiles; set up a 108 bridge desk; get ERSS push credentials.
  - Month 1–3: pilot with ~1,000 riders on NH-59 and SH-17, in shadow mode first.
  - Month 3: report the KPIs against NAS and NHAI benchmarks, with CoERS validation.
  - After the pilot: Exotel/SIP telephony (Pipecat serializer), Odia ASR, real eDAR/TMS IDs.
- **Pilot hosts:** Ganjam District Road Safety Committee, NHM Odisha / the 108 operator, Odisha 112 ERSS, NHAI Bhubaneswar RO / 1033, MKCG and empanelled hospitals, IIT Madras CoERS.
- **Rough cost (estimates):** ₹0 rider hardware; ~₹4–9k a month hosting per district; Whisper ≈ $0.11 per audio-hour; under ₹1 lakh a year software running cost per district.
- **Team Enigma Trio:** Susan Fernandes, Shaun Mendes, Sharian Dabre.
- **Licence:** MIT for this repository's code. Third-party licences apply (edge-tts LGPL-3; OSM data ODbL: © OpenStreetMap contributors).

### Repository layout

```
apps/web          Next.js: /, /sos, /control, /hospital, /planning
apps/mobile       Expo rider app (ride mode, crash replay, countdown, SOS, SMS/112, voice via WebView)
services/api      Fastify + Socket.IO coordinator, simulator, SMS webhook, voice bridge, embedded Postgres runner
services/voice    Pipecat voice agent (bot.py, edge_tts_service.py)
services/geo      FastAPI geo/planning (routing, coverage, MCLP, what-if); fetch_osm.py
packages/shared   Pure, tested domain logic: triage, ranking, RG1 SMS, crash detector, claim checker
db/migrations     SQL schema (append-only incident_events)
scripts           demo.ts (scenarios), eval-detector.ts
submission        Idea submission PDF
```
