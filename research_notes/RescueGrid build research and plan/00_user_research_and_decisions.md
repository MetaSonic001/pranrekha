# User's own research and decisions (supplied in chat, 2026-12-20)

This file records the user's own research, pasted in chat, and their build decisions. Source names are as the user gave them; URLs were not included in the paste, so researchers must re-locate and verify them. Treat claims as "user-reported, to verify".

## User decisions (authoritative)
- The user loves the earlier "Raksha Setu" recommendation (Theme 3, rider app on budget Android with crash detection, offline SMS/112 fallback, severity triage packet, capability-aware hospital routing under Odisha's no-transfer rule, NHAI 10-minute SLA tracking, mocked PM RAHAT/eDAR claim packet, bystander mode, Ganjam Berhampur–Bhanjanagar–Taptapani pilot corridor). They want to keep every aspect of it, including the rider app.
- They also want their own "RescueGrid" research merged in: the best parts combined into ONE final product and plan.
- They will build the COMPLETE product end to end, not in phases. Nothing optional: they will submit idea submission (as PPT), the full PoC repo plus README, a demo video of 2 minutes or less (to be made later using Claude), and the pitch deck.
- Everything runs locally; no cloud deployment. The database is a local PostgreSQL server (plus PostGIS where needed). The LLM provider is Groq (the user will supply API keys).
- Stack preferences: Next.js + TypeScript (web), React Native (mobile); UI from shadcn/ui, HeroUI, 21st.dev, Aceternity-style ("Certainty UI" was probably Aceternity UI); inspiration from Dribbble/Behance. They want "the best possible UI/UX that can exist".
- Use public datasets where available; mock where necessary, but label simulated data clearly in the product.
- They want testing done thoroughly, so that everything works.
- They want ONE master MD file containing all the research (usable in the pitch and video), the merged idea, the full product spec, libraries and GitHub references, UI/UX direction, data, testing and deliverables.

## Hackathon deliverables, as the user restated them
The four cards are: idea submission (8 points); PoC ZIP plus README (architecture, setup, datasets/components, results and failure conditions, demo/pitch links, team); video of 2 minutes or less (20s problem, 70s solution working, 30s impact/next); and a deck that starts with novelty.

## User's research on past hackathons
- **IIT Madras CoERS National Road Safety Hackathon 2025:**
  - Over 3,700 registrations, 10 finalists and 3 winners; the finale was 15 Dec 2025.
  - The focus was AI for road safety, supporting enforcement agencies, infrastructure planners and policymakers.
  - The problem statements were: an estimator tool for interventions; comparative analysis of road infrastructure elements; and a Road Safety Intervention GPT.
  - One publicly documented finalist was "RoadEye": infrastructure defect detection without expensive LiDAR (source: RBG Labs).
- **BIMSTEC AI Road Safety Hackathon 2026:**
  - 21 teams entered. The winners were Cipher, CivicsForge and Tejas.
  - Solution directions included "Road Legal", an AI road-law chatbot with a quiz, and "Road SOS", which used smartphone motion sensors to detect accidents even without network connectivity.
- **IIT Madras Road Safety Hackathon 2023:**
  - The winner was a 3-member bike safety system: rash-driving detection, crash detection on a fall, and a phone alert. It reportedly received ₹7.5 lakh plus incubation (Times of India, PIB).
  - The 1st runner-up was IIT Roorkee's LiDAR lane-departure warning.
- **NHAI–Highway Operators Association pedestrian safety hackathon (Unstop):**
  - The theme was pedestrian crossing facilities on National Highways.
  - The winners came from IIM Shillong, IIT Madras and KIIT University.
  - The 3rd place was "Smart FOB 2.0": a modular, tech-integrated, community-focused foot-overbridge concept, backed by field surveys and a prototype (source: the winner's LinkedIn).
- **UYIR Road Safety Hackathon 2025 (Coimbatore):**
  - The 1st prize went to "NammaPadhai" by Team NexTurn, an AI-based web road-safety solution.
  - 145 teams from 12 states took part. It was recognised for practicality, feasibility and real-world impact.
- **Other projects:**
  - Smart Vehicle Connect AI: ESP32 accident detection, GPS, drowsiness, potholes, dangerous overtaking, emergency alerts.
  - DRISHTI: smartphone collision warning using GPS+IMU fusion, NavIC, motion filtering and proximity warnings.
  - Accident Hotspot Prediction and Prevention.
- **Recurring approaches:** driver monitoring; smartphone collision detection; infrastructure/pedestrian protection; hotspot analysis; emergency alerts.
- **The user's framing:** "What happens between detecting a safety problem and actually preventing a death?"
- **Bengaluru "Pothole Reporter" by Gaurav Sen:**
  - Pipeline: dashcam+GPS+accelerometer → AI pothole detection → geolocation matched to about 2,900 government tenders/contracts → structured complaint naming the responsible contractor/officer.
  - One drive produced 12 potholes and 12 complaints. The creator noted that complaints were being marked resolved without repair.
  - The lesson: the project connects detection to an accountable authority.
  - The space is crowded: NHAI Network Survey Vehicles cover 20,933 km in 23 states, feeding an AI data lake; RoadMetrics (Chennai) and Nayan Tech (NITI Frontier Tech Hub) also work here.
  - The user would NOT build a pothole tool. The accountability-loop pattern is still useful.
- **User's own prior win, ResQ AI:**
  - 1st place at the Neural Nexus AI/ML Hackathon, VijayBhoomi University (Devpost and LinkedIn).
  - Features: a voice AI that listens to distress calls and extracts emergency info; an urgency assessment; a real-time dashboard that suggests resources (ambulance/fire), with a human operator kept in control.
  - Demo: a fire emergency at Fr. Agnel's College, Bandra.
  - The new project must be materially different, not a reskin; ResQ's voice intake can be one component.

## User's research on the existing government ecosystem
- **NHAI ATMS:** includes VIDES (AI video incident detection and enforcement: wrong-way driving, triple riding, helmet/seatbelt, animals, pedestrians), ANPR, PTZ cameras, incident alerts, e-challan, VMS, and Rajmargyatra integration (NHAI ATMS policy; PIB).
  - Implication: don't build another YOLO helmet detector or a CCTV dashboard.
- **NHAI AI dashcam monitoring:** being deployed across about 40,000 km of NH (PIB).
- **e-DAR/iRAD:** all 36 States/UTs had joined by Nov 2022 (IIT Madras CoERS).
  - The MoRTH 2025 report documents e-DAR data issues: completeness, geo-tagging, evidence capture, workflow closure, hospital linkage, validation, and reconciliation with the official statistics.
- **Black spots:** a March 2025 government reply gave 13,795 NH black spots and 5,036 long-term rectifications (PIB).
- **PM-RAHAT:** the scheme was renamed in Feb 2026. It gives ₹1.5 lakh for 7 days and integrates with 112 for hospital/ambulance coordination.
  - The 2025 scheme describes a 112 road-accident workflow: the operator collects accident and injury details, identifies a designated hospital, forwards ambulance information to 108, and informs the police station.
  - It links eDAR with the NHA Transaction Management System via APIs and defines victim identifiers.
- **MoHFW Operational Guidelines for National Ambulance Service (NAS) 2026 (NHSRC):**
  - 28,472 NHM-supported ambulances as of Dec 2025.
  - 34 States/UTs have 108/102/112 access.
  - Response-time benchmark of 20 minutes, aspiring to 10 minutes (pp. 30 and 45).
  - Notes variation in call handling, triage, response-time monitoring and 112 integration.
  - Mandated workflow: receive call plus location → triage → nearest appropriate ambulance by GPS → inform crew → identify destination facility → coordinate with the facility pre-arrival → record dispatch, scene, transport and hospital times.
  - Recommends GIS mapping of hospitals, ambulance stations, live ambulances, accident-prone areas, beds, blood, ICU/ED/OT readiness; integrated command and dispatch centres; scientific deployment; and ambulance–police–fire coordination.
- **MHA ERSS 2.0 Guidelines (Jan 2026):**
  - Channels: voice, SMS, SOS, WhatsApp, web, chat, social/media crawling, IoT signals and external helplines.
  - Structure: state emergency response centre, district coordination centres, dispatch, and mobile data terminals in vehicles.
  - Calls for advanced analytics, predictive decision support, real-time monitoring, secure-API external integration with PUSH-based updates (not polling), better vehicle management, and situational awareness.
  - Implication: a standalone AI 112 voice operator is NOT differentiated. Position the product as an interoperability/coordination layer, never as a replacement for 112.
- **Supreme Court order, May 2026 (interim):** States/UTs must integrate 100, 101, 108, 102 and 1033 into 112; set up Good Samaritan grievance redressal; and address a comprehensive medical rescue protocol for road-crash victims (SCI API).
- **Maharashtra MEMS 108:** BLS and ALS ambulances, with GIS/GPS/AVLS.
- **Apple iPhone crash detection:** detects severe car crashes, alerts, and auto-calls emergency services with coordinates and a search radius (Apple Support IN). Third-party apps cannot access built-in OS crash detection.

## User's evidence on emergency-care gaps
- **Indian National Highways survey (225 people, PubMed, 2024):**
  - About 90% successfully contacted the ambulance call centre; only about 75% reported an ambulance reaching the scene.
  - Core-highway arrival often took 25–35 minutes, and about 72% of incidents had an ambulance reach the scene.
  - Victims were taken to nearby hospitals without trauma facilities, and some needed referral.
- **Assessment of high-fatality highway stretches:** 54% of audited ambulances exceeded the 20-minute benchmark, and only 1.9% of assessed facilities met all parameters (PMC).
- **Maharashtra 108 study (Taylor & Francis):** in most districts the total time to definitive care exceeded the golden hour. Causes cited were infrastructure, ambulance availability, road connectivity and facility limits.
- **Kerala, 920 road-traffic-injury victims (PMC):** only 2% of first responders had any trauma-care training, and only 3% of victims received any prehospital care.
- **ISRO NRSC + AIIMS Jodhpur GIS study, Jaipur–Jodhpur highway network (805 km, PubMed):** 89.5% of the network (718.5 km) had a healthcare unit within 30 minutes; 84.5 km was uncovered.
- **Three gaps the user identified:**
  - A. Rescue readiness before a crash: which stretches can't get care fast enough.
  - B. First response at the scene, from trained responders or patrol.
  - C. Appropriate definitive care without unnecessary transfers.

## MoRTH Road Accidents in India 2025 (user says it is dated November 2026)
- 1,84,769 killed; 5,03,945 accidents.
- 71.5% of deaths in rural areas; 70.4% of deaths linked to over-speeding.
- On NH, over-speeding accounts for 76.5% of deaths.
- Two-wheelers: 88,070 deaths (47.7%). Pedestrians: 37,681 (20.4%). Combined: 68.1%.
- The themes intersect on rural highways: high speed, exposed vulnerable road users, and delayed emergency response.

## Theme 2 ecosystem
- The AIC IIT Delhi–Honda "Bharat Safety" programme has the following startups:
  - OKDRIVER: dashcam/rider monitoring.
  - Civilytix: road intelligence/black spots.
  - VoWHELM: crash-sensing helmet.
  - Anviva: collision prediction/blind-spot.
  - Nexvern: sensor-fusion collision prevention.
- A generic smart helmet with SOS is a weak idea.
- The GUARDIA fatigue/speed guard won ThinkSafe 2026.

## User's candidate comparison (their judgement scores)
- **First pass, out of 10** (impact, govt relevance, feasibility, demo, differentiation, deployment, fit):
  - CrashCare: 9, 10, 9, 10, 8, 8, 10
  - Highway Risk Intelligence: 10, 10, 8, 9, 7, 7, 8
  - VRU Risk Intelligence: 9, 9, 7, 9, 7, 6, 7
- **Weighted against the official rubric:** RescueGrid 92.5; speed-risk system 85.5; VRU conflict system 80.0.

## User's final product concept: RescueGrid
"An AI-powered, connected road-crash emergency response and care coordination platform." It connects victims, bystanders, control rooms, ambulances, highway responders and hospitals through a shared incident workflow. It complements 112/108 and does not replace them.

### The emergency chain
Crash → help requested → assessed → dispatched → suitable hospital selected → hospital prepares → handover/treatment.

The problem statement: "How might we reduce avoidable delays and coordination failures between crash detection, emergency reporting, dispatch, pre-hospital care, hospital readiness and definitive treatment—especially on highways and in underserved areas?"

### Users
Crash victim; bystander/Good Samaritan; call-taker; ambulance dispatcher; ambulance crew; hospital ED; police/highway patrol/fire; district/state health authorities; highway authorities.

The public side needs NO account or sign-up. The government side needs authentication, RBAC and audit logs.

### Pre-, during- and post-crash coverage
- **Pre-crash:** risk and coverage gaps, hospital capabilities, ambulance/first-responder planning, and demand forecasting. This does NOT require continuous background tracking of riders.
- **During:** activation by auto alert, manual SOS, call, or bystander report; confirm; locate; incident record; alert the control room; coordinate dispatch and hospital.
- **After:** handover tracking, delays and referrals recorded, learning loop.

### Activation channels
- A. OS crash detection, only where official integrations exist.
- B. The app's own phone-sensor crash detection: sudden deceleration, impact, orientation change, post-impact stillness, GPS speed patterns. An ML classifier (normal riding, harsh braking, possible fall, possible collision, uncertain) leads to a "We may have detected a crash" prompt, then cancel/confirm, then an escalation policy if the rider is unresponsive. The demo uses recorded or simulated sensor data; no production-grade claims.
- C. Manual SOS.
- D. Bystander report with no account.
- E. An existing 112/108 call.

Principle: automatic detection must never be the only way to get help.

### Multi-agent design (parallel, one shared incident record)
- **Emergency Coordination Agent:**
  - The primary voice agent.
  - Calm, multilingual (Indian English plus regional languages).
  - Establishes victim vs bystander, location, number of victims and observable conditions; gives status updates; hands off to a human.
  - Handles noise, interrupted speech, language switching and yes/no-only callers.
- **Location Agent:**
  - Inputs: GPS, a bystander's location, a map pin, highway number, km stone, toll plaza, direction of travel and landmarks.
  - Outputs a location confidence and asks about carriageway ambiguity.
  - Example: "NH-48 → Mumbai–Pune direction → near km marker 42 → 1.2 km before toll plaza".
- **Triage Support Agent:**
  - Not a doctor.
  - Asks structured questions on consciousness, breathing, severe bleeding, multiple victims, trapped/unable to move, and hazards (fire, traffic).
  - Uses protocol-based flags, not free-form LLM judgement.
  - Gives only approved safety instructions; never tells anyone to move a seriously injured victim.
- **Dispatch Coordination Agent:**
  - Covers government/private ambulances, patrol, first responders, police and fire.
  - Weighs availability, location, access, capability (ALS/BLS) and ETA.
  - Prepares a dispatch PROPOSAL. The control room authorises it.
- **Hospital Coordination Agent:**
  - Identifies suitable facilities and checks capability and status.
  - Contacts the best candidates through approved channels (API, hospital dashboard, phone line, or an outbound voice agent) with a minimum-necessary pre-arrival summary.
  - Records accept/decline, the time and who confirmed.
  - Escalates to the next facility.
  - Exactly one controlled contact workflow, with no duplicate calls.
  - Never claims acceptance unless the hospital has confirmed it.
  - Runs in parallel with dispatch and never delays dispatch.
- **Safety & Escalation Agent:** handles missing info, conflicts, failed contacts and escalation.
- **Incident Documentation Agent:** keeps the timeline, summary, handover and audit trail.
- **Authorised control room:** approves operational actions.
- **Call merging:** no uncontrolled three-way call. Separate agent legs, with a controlled human conference when needed and an AI summary.
  - Example hospital script: "We have an incoming road-crash patient from the highway near location X. The caller reports one injured person, conscious, with a leg injury and inability to stand. Can your emergency department receive the patient?"

### Integration model
- Integrations: ERSS 112 (structured crash info in, authorised updates out); 108/NAS (coordinate, not compete); highway patrol/NHAI; hospitals (verified profiles plus acceptance); eDAR/NHA (preserve identifiers; never determine eligibility).
- The integration flow:
  1. Incident arrives from an approved source.
  2. Incident is structured with a unique ID, source, location, time and confidence.
  3. 112 is notified via an authorised API, or the caller is connected or handed off.
  4. The 108 request is sent and acknowledged with vehicle and status.
  5. Hospital readiness is checked.
  6. Police and highway services are notified.
  7. Status updates are exchanged by push.
  8. Handover is timestamped.

### Differentiation vs existing systems
1. One shared incident context.
2. Parallel agentic coordination.
3. Closed-loop confirmation: every action is acknowledged, accepted, rejected or timed out.
4. The appropriate destination, not the nearest one.
5. Pre-crash resource intelligence linked to live operations.
6. Victim-centred communication by voice, text, SOS or bystander.

It does NOT claim to be the first to connect 112, ambulances and hospitals.

### Planning side (also "RescueGrid" readiness modules)
- **Module 1: Highway Emergency Coverage Intelligence.**
  - Corridor segments. For each: time to nearest ambulance base, nearest suitable facility, and verified trauma facility; resources within threshold; coverage adequacy; access problems.
  - Shown green/yellow/red.
  - Uses network travel times, not circles. Dispatch, scene time and transport are counted separately.
- **Module 2: Ambulance Deployment Optimiser.**
  - Methods: MCLP (maximal covering), p-median, p-centre, MIP with OR-Tools.
  - Inputs: crash frequency/severity, population exposure, access, existing bases, hospitals, budget/fleet.
  - A fleet-size slider. Compare existing vs optimised A/B; the example "62% → 76% → 84%" is illustrative only.
- **Module 3: First Responder Intelligence.** Maps patrol stations, trained first responders, crash rescue vehicles and emergency points; shows high-risk segments with no first responder nearby. Follows the Kerala 2%-trained finding. Approved protocols only.
- **Module 4: Hospital Suitability Intelligence.** Distinguishes nearest hospital / nearest emergency-capable / nearest appropriately equipped trauma facility, using capability profiles (emergency, ICU, trauma level). Simulated availability is clearly labelled.
- **Module 5: Incident Simulation and Emergency Routing.** Click anywhere to simulate a crash; see resources, ambulance ETA, suitable facility, route, time to hospital, and delays.
- **Module 6: What-if Planning.** Add ambulances, a first-responder station or a trauma facility; simulate a road closure, a traffic surge or an ambulance being unavailable. Outputs: coverage change, population and highway km gaining access, change in time to hospital, remaining gaps, and a prioritised intervention plan with its assumptions. No lives-saved claims.
- **Predictive emergency demand:** XGBoost crash/emergency-demand risk by segment and time window (historical crashes, time, traffic, road type, weather, geometry, season), compared against a baseline. Also an ETA model.
- **Natural-language Planning Assistant:** e.g. "Which stretches have the worst coverage and what if we move two ambulances…". It must query the real computed results and state its assumptions.

### Product surfaces (four views of one incident/resource network)
- **A. Public emergency experience:** SOS, voice/text, location, crash report, status, language, approved instructions.
- **B. Emergency operations dashboard:** incident queue, map plus location confidence, triage summary, ambulance/responder status, hospital acceptance status, escalation/human takeover, timeline and audit.
- **C. Hospital receiving portal:** incoming notification, pre-arrival info, accept/decline/clarify, capability, ETA updates, handover.
- **D. Readiness and planning dashboard:** coverage map, high-risk segments, demand prediction, optimisation, what-if analysis, performance and delay analytics.

### AI principle
LLMs understand, converse, summarise and coordinate. ML predicts. Optimisation allocates and ranks. Rules and humans control safety-critical actions.

- **AI never holds authority for:** dispatch; hospital acceptance; medical instructions beyond protocol; closing incidents.
- **Fail-safes:** if the AI fails, transfer to a human or 112. If the hospital doesn't respond, the ambulance workflow continues.
- **Deployment needs:** RBAC, data minimisation, encryption, consent, retention, a full audit trail of AI actions, fake-report protection, rate limits, duplicate-incident detection, manual fallback and disaster recovery.

### Proposed stacks (user's suggestions)
- **CrashCare version:** Next.js+TS, shadcn+Tailwind+21st.dev, MapLibre, FastAPI, Sarvam STT/TTS or ResQ voice stack, LLM with constrained JSON, Python rules, OSRM/GraphHopper, PostgreSQL+PostGIS, WebSockets.
- **RescueGrid version:** OSMnx, NetworkX, GeoPandas, PostGIS, OR-Tools, FastAPI, Plotly, Next.js, shadcn, MapLibre.
- Note: the user has now chosen local-only, Groq as the LLM, and local Postgres.

### Demo the user envisions (12 steps)
1. Map of the corridor showing hospitals, ambulances and responders.
2. Trigger a crash, manually or as a simulated phone alert.
3. Talk to the voice agent.
4. The incident record populates live.
5. The hospital agent contacts 2 simulated hospitals in parallel.
6. One accepts and the other declines or times out.
7. The dispatch agent proposes an ambulance.
8. The control room approves.
9. The ambulance moves on the map.
10. The hospital gets a pre-arrival update.
11. Handover.
12. Inspect the timeline.

Then switch to the planning dashboard for the coverage gaps.

### Data plan
- **Real:** OSM roads; hospital locations (verified manually); MoRTH crash data; hotspots where published.
- **Simulated:** ambulance bases, live ambulance locations, hospital acceptance and weather.
- Real vs simulated must be visible in the UI.

### Metrics
- **Coordination:** SOS→incident, →control-room acknowledgement, →dispatch acknowledgement, →hospital response; % confirmed hospital responses; repeated questions avoided.
- **Voice/agent:** extraction accuracy vs human labels; ambiguous-location handling; correct escalation; rate of unsupported claims; performance with noise and language switching.
- **Crash detection:** precision, recall, false alerts per riding hour, phone placements.
- **Readiness:** % of segments covered within thresholds, response-time distribution, improvement after repositioning, coverage under unavailability or closures.
- Scene-arrival time, hospital-arrival time and definitive-care time are measured separately.

### Risks
No 112/108 API (simulated adapters); hospital doesn't respond (timeout and escalate, never delay dispatch); false crash alerts (confirm, threshold, manual SOS); bad GPS (fuse with landmarks, human confirmation); AI misunderstanding (structured confirmation, human takeover); stale hospital data (verified profiles, freshness shown); connectivity (keep the human call path); privacy; false ETA promises (show only operator-confirmed status).

### User's build priority order (now: build all, end to end)
1. Voice agent that creates a structured incident.
2. Multi-agent hospital + dispatch coordination.
3. Control-room dashboard with approvals.
4. Hospital portal.
5. Coverage map with ambulances and hospital suitability.
6. Demand prediction and optimisation.
7. Mobile crash detection as an additional channel.

## Earlier report's recommendation (already in reports/Road safety hackathon winning strategy.md)
- **Raksha Setu (Theme 3):** crash detection on any budget Android phone for 2W riders with a cancel countdown, severity-scored triage packet and offline SMS/dial-112 fallback; a Next.js dispatch dashboard with capability-aware routing (Odisha 108 may now go to empanelled private hospitals, but transfers after stabilisation are barred, so the first choice decides the outcome); NHAI 10-minute SLA tracking; mocked PM RAHAT/eDAR handoff; bystander mode.
- **Pilot:** Ganjam district, the Berhampur–Bhanjanagar–Taptapani corridor (an IEMS camera corridor; top-100 district), with Sundargarh as the second.
- **Fallback:** GatiSathi (Theme 1).

## Later user decisions (2026-12-20, after the agents/voice research): these override the earlier notes
- **Voice output (TTS): Edge TTS** (Microsoft Edge read-aloud voices through the open-source `edge-tts` Python package or a Node port). It is free and needs no key. Check the available hi-IN / en-IN / or-IN voices. Not Sarvam, Orpheus or Piper.
- **LLM: Groq `openai/gpt-oss` models** (120b/20b). The user reports they handle Hindi and Hinglish well, so use them for the conversational agent and for extraction. Speech-to-text stays on Groq Whisper.
- **Scope: this is a proof of concept.** A perfect, production-grade end-to-end voice pipeline is NOT required; a basic working voice loop is fine (e.g. push-to-talk or simple VAD → Groq Whisper → gpt-oss → Edge TTS). Prefer the simplest robust option over LiveKit-level complexity unless the cost is low.

## Further user decisions (2026-12-20): these override "basic push-to-talk" above
- **Voice must be a proper REAL-TIME voice agent**, experienced like a phone call: "instead of calling 112 and talking to a human, you call and talk to an AI agent, with a human fallback". Use a real-time agentic voice pipeline built on **Pipecat** with **Silero VAD**, turn-taking and barge-in, Groq Whisper for STT, Groq gpt-oss for the LLM and Edge TTS for voice output. Include **human operator handoff/takeover** (a live call transfer to a control-room human who can join or take over the call).
- **Design for low or no internet, rural India first-class.** This covers bad networks, intermittent connectivity and no data at all. Degraded modes must exist and be demonstrated: SMS fallback, a direct call to 112, store-and-forward queues, low-bitrate audio, offline maps/cached data, retries, and dashboard states when a field device is offline.

## Naming decision (2026-12-20, confirmed by the user)
- **The product name is PranRekha (प्राणरेखा, "the line of life / lifeline").** Tagline: "From crash to care, one unbroken line." It replaces both "Raksha Setu" and "RescueGrid" as the public product name.
- "Raksha Setu" was dropped because an existing HackQuest project uses that name for a transport-safety and accident-alert system.
