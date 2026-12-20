# PranRekha (प्राणरेखा): "From crash to care, one unbroken line"

## Overview

PranRekha is a crash-to-care coordination layer for road-crash victims on rural Indian highways. It is the entry for the PanIIT / IIT Madras CoERS Road Safety Hackathon 2027, Theme 3: Emergency Care.

It works on top of the existing emergency system (112, 108, 1033, hospitals, police, PM-RAHAT), not instead of it. The pilot is in Ganjam district, Odisha.

What it does:
- Detects or receives a crash.
- Puts the victim or bystander into a real-time AI voice call (Hindi, Hinglish, English, Odia where available) with human takeover.
- Runs parallel agents that fix the location, apply rule-based triage, propose the right ambulance, and secure a capable hospital.
- Lets humans approve the dispatch and the hospital confirm acceptance.
- Tracks the incident to handover.
- Has a planning side that shows which highway stretches cannot reach care in time and where ambulances should go.

Full research: `reports/RescueGrid build research and plan.md` (master), `research_notes/`, `deck/PranRekha pitch deck brief.md`.

## Goals

1. A working end-to-end PoC, running locally, of crash → AI call → structured incident → parallel coordination → human approval → hospital acceptance → simulated ambulance movement → handover → timeline.
2. A real-time voice agent: Pipecat + Silero VAD + Groq Whisper + Groq gpt-oss + Edge TTS. It must be transport-agnostic, so the same agent can later run on telephony (Exotel/Twilio serializer).
3. Rural-first resilience: a fallback ladder of live voice → voice note → SMS (RG1 format) → tel:112, with one incident ID (ULID) across all channels.
4. Readiness planning on the real Ganjam road network: coverage by segment, ambulance placement optimiser, and what-if analysis.
5. Honest testing: unit, integration and E2E (including a real WebRTC voice call with fake audio), with measured results and documented failure modes.

## Core User Flow (demo scenario)

1. Rider "Ravi" (seeded) crashes on NH-59 near Bhanjanagar. The rider app detects it (or a replayed sensor log is used), runs a 15-second cancel countdown, then sends SOS. Alternatively, a bystander opens `/sos`.
2. The caller is connected to the PranRekha AI voice agent. It asks role, location, number of victims, conscious, breathing, bleeding, trapped, and hazards. Fields fill live in the control room.
3. The coordinator runs Location, Triage (rules), Dispatch (ranking), Hospital (contacts the top 2 in parallel), Safety/Escalation and Documentation agents.
4. The control room operator sees a dispatch proposal and presses Approve (A). The ambulance starts moving on the map.
5. Hospital portal: MKCG accepts and the second hospital declines or times out. The acceptance is recorded with the person and time.
6. The voice agent tells the caller only what has been confirmed ("ambulance assigned", "hospital ready").
7. The ambulance arrives at the scene and then at the hospital. The hospital confirms handover, and a PM-RAHAT/eDAR handover packet (simulated) is generated.
8. The incident timeline and audit trail can be inspected. The planning dashboard shows corridor coverage and optimised placement.

## Features

### Public / victim
- Rider mobile app (Expo):
  - Ride mode with crash detection, using a speed-armed ≥4g impact, speed drop and stillness.
  - Countdown cancel, hold-to-SOS, and a voice call.
  - Offline fallback ladder: SMS composer and tel:112.
  - Language choice and sensor-replay demo mode.
- Public web `/sos`: no login, big SOS, bystander questionnaire, real-time voice call, location share, and an offline fallback (SMS text and 112).

### Operations
- Control room `/control`:
  - Incident queue sorted by severity, map, and incident detail (summary, triage, dispatch, hospital, timeline).
  - Live transcript, agent trace, and approve/edit/reject cards (keyboard A/E/R).
  - Human takeover (operator text → bot speaks), closed-loop status chips, KPI strip, and channel / last-seen badges.
- Hospital portal `/hospital`: incoming requests with a pre-arrival summary, accept/decline/clarify, ETA, handover confirmation, and a capability profile.
- Ambulance simulation: approved dispatch → movement along the real road route → on-scene → to-hospital → handover.

### Planning
- Planning `/planning`:
  - Coverage of corridor segments, using network travel time to the nearest suitable hospital and nearest ambulance.
  - MCLP ambulance placement optimiser with a fleet slider.
  - What-if analysis (add or remove an ambulance, upgrade a hospital, road closure).
  - An NL planning assistant that queries computed results only.

### Integrations (simulated adapters, labelled)
- ERSS-112 push adapter, 108 dispatch adapter, hospital adapter, eDAR/PM-RAHAT packet, and an SMS gateway webhook (android-sms-gateway-compatible JSON).

## Scope

### In Scope
- Everything above, running locally on Windows: Postgres 17 (local service), Node, Python via uv, and Groq + Edge TTS over the internet.
- Seeded demo users and roles, real Ganjam OSM hospitals and roads, and simulated fleet, capabilities and acceptance (labelled SIM).

### Out of Scope
- Real 112/108/hospital APIs, real PSTN numbers (the telephony path is documented and code-ready only), production auth/hosting, a real medical protocol sign-off, and app-store builds.
