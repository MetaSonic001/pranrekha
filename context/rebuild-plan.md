# PranRekha v2 — full build plan (started 2026-12-21)

## Review of v1 (pulled from Susan's commits, ba831e7)
**Works, with 41 tests passing:** shared domain logic, coordinator API, geo service, a Pipecat voice bot (never live-tested), web pages `/`, `/sos`, `/control`, `/hospital` and `/planning`, an Expo rider app (web-bundled), demo scenarios, a scripted demo video, a README and a deck.

**Gaps found:**
1. **UI/UX:**
   - Primitives are hand-written instead of real shadcn/ui.
   - Text is 9–11 px and dense, with no app shell, no command palette, no keyboard hints, and no empty, loading or error states.
   - No consistent light or dark theme per role, and the mobile layout is weak.
   - The video shows thumbnails that are hard to read.
2. **Missing roles and screens:**
   - The ambulance crew has no app: no status buttons, vitals, pre-arrival notice or navigation.
   - There is no family/bystander tracking link and no analytics or audit view.
   - Planning is not in the video.
3. **Security:**
   - No login and no role checks on any route; anyone can approve a dispatch or accept a patient.
   - CORS is `*` and Socket.IO is open.
   - No rate limiting and no security headers.
   - Public SOS endpoints are unbounded.
   - The public tracking page would leak PII.
4. **Data we collected that v1 does not use:**
   - OSM police and fire stations (in `data/osm_facilities.json`) are never dispatched.
   - The road graph has major roads only (858 nodes).
   - The Gurapalli/NH-16 km-chainage anchors are unused.
   - The Ganjam monthly crash history and the Odisha 108 fleet numbers are not used in planning.
5. **Voice was never tested with a real Groq key.** This machine has one.
6. **No browser end-to-end tests.**

## v2 scope (build order)
1. **API hardening and new domain:**
   - JWT auth via `/auth/login` (demo users with PINs) and role guards: operator, hospital (scoped to its own hospital), crew (scoped to its own unit), planner, admin.
   - `@fastify/helmet`, `@fastify/rate-limit`, a CORS allow-list, Socket.IO auth with per-role rooms.
   - Public SOS endpoints stay open but rate-limited, size-capped and validated.
   - Public `/track/:token` returns confirmed status only, with no PII.
   - **Crew endpoints:** list my jobs, a status ladder (en route → on scene → transporting → at hospital), vitals and pre-arrival notice → hospital, scene notes.
   - **Police and fire agent:** notify the nearest OSM police station (every crash) and fire station (trapped or fire), SIM ack.
   - **Family notification:** when a rider SOS fires, SMS the emergency contact with a tracking link (SIM SMS outbox).
   - **Analytics endpoint:** NAS interval breakdowns, % hospital contacts confirmed, % trauma-capable first destination.
   - Tests for all of the above, including auth denials.
2. **Web v2:**
   - Real shadcn/ui on Tailwind v4: Sidebar, Resizable, Command (⌘K), Sheet, Dialog, Tabs, Sonner, Tooltip, Chart.
   - Role-based app shell; the login page has demo-user cards.
   - Pages:
     - `/control`: three resizable panes, a queue with filters and SLA timers, and a map with layer toggles (units, hospitals, police/fire, coverage, routes). Incident tabs: Overview, Timeline, Call, Hospitals, Dispatch, Packet. A live call dock with Listen, Take over and Say. Shortcuts: A/R/J/K/T, ⌘K.
     - `/hospital`: ED board with countdown rings, an incoming pre-arrival card with vitals, accept or decline with reason codes, a capacity panel and an arrivals ETA list.
     - `/crew`: mobile-first job card, big status buttons, a vitals form (GCS, BP, SpO₂, pulse, RR) and route.
     - `/planning`: coverage map, corridor table, MCLP, what-if, night/rain, charts.
     - `/analytics`: NAS benchmark charts and an audit explorer.
     - `/sos`: redesigned; hold-to-SOS, voice orb, tap intake, offline ladder.
     - `/track/[token]`: family/bystander status.
     - `/`: landing page for judges.
3. **Live voice test** with Groq: real Hindi and English calls through Chrome fake audio; measure latency.
4. **Full OSM road graph** (drive network, trunk to tertiary), or document why not.
5. **Mobile v2:** redesigned Expo rider app (onboarding with emergency contact, ride mode, countdown with slide-to-cancel, status, offline ladder).
6. **Playwright E2E:** multi-role flow, auth denials, SOS → control → crew → hospital → handover → track page; WebRTC call with fake audio.
7. **Docs:** README, HANDOFF and progress tracker updated; video and deck refresh noted.

## Design direction
- Two rules hold throughout:
  - **Operations** (control, planning, analytics) use a dark, dense-but-calm layout, 13 px base type, and tabular numbers.
  - **Field and public** (SOS, crew, hospital, track) use a light, large-target layout, 16 px base, high contrast and touch targets of at least 48 px.
- Colour and shape: severity uses Okabe–Ito colours plus a shape. The brand colour `#FF6B35` is for primary actions only. A SIM badge appears wherever data is simulated.
- References: CAD consoles (EENA CAD UX guidance: comprehensive, flexible, responsive), Pulsara-style one-tap pre-arrival notices, Apple/Google crash-detection countdowns with cancel and emergency-contact sharing, and shadcn ops-shell blocks.
