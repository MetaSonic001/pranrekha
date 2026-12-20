# Build RescueGrid to close India's crash-to-care loop

**RescueGrid wins Theme 3 if it is presented as the coordination layer that India's 2026 emergency-care rules ask for but do not yet have. It should not be pitched as another crash-detection app or "an AI that replaces 112".** RescueGrid is one shared incident record that every party works from: the rider, the bystander, the 112/108 control room, the ambulance and the hospital. Its parts are:

- **Raksha Setu**, a rider app for budget Android phones. It detects crashes and keeps working with no data, falling back to SMS and then a 112 call.
- A **real-time voice line you can call instead of dialling 112 and waiting for a human**. It is built on Pipecat, Silero VAD, Groq Whisper, Groq `gpt-oss` and Edge TTS, and a human operator can take over at any moment.
- **Parallel agents** that propose a dispatch and contact suitable hospitals with closed-loop acknowledgement. A human approves every operational action.
- A **planning dashboard** that shows which Ganjam highway segments cannot get definitive care fast enough.

Every gap it fills has a primary source:

- MoRTH's own e-DAR gap table lists hospital linkage, geo-tagging, multi-agency coordination and audit trails as missing ([MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)).
- The 2026 National Ambulance Service guideline mandates "coordinate with facilities to ensure readiness" but specifies no closed-loop mechanism ([NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)).
- ERSS 2.0 rates push APIs "RECOMMENDED" and pull APIs "NOT RECOMMENDED" ([MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)).
- The Supreme Court's 26 May 2026 order demands 112 integration, ambulance GPS feeds into 112, a trauma registry and facility grading ([SCI order](https://api.sci.gov.in/supremecourt/2024/49959/49959_2024_3_60_71558_FinalOrder_26-May-2026.pdf)).
- In India today, about a quarter of ambulance requests on national highways never reach the scene, and victims go to the nearest hospital "irrespective of having a trauma facility" ([Giribabu et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11006034/)).
- Odisha now bars 108 from moving a patient to a better hospital after stabilisation, so the first hospital choice decides definitive care ([OdishaBytes](https://odishabytes.com/odisha-allows-108-ambulances-to-transport-road-accident-victims-to-empanelled-private-hospitals/amp/)).

This file is the single master plan for building the whole product locally, end to end, and for producing all four deliverables:

- architecture, data model and libraries;
- the voice pipeline and low-network design;
- testing;
- the idea PPT, PoC repo and README, demo video and pitch deck.

Every figure is labelled verified, corrected or unverified. Every simulated dataset is labelled as simulated.

---

## 1. Deadline: a secondary listing says submissions close today, 20 December 2026

**Confirm the closing date and time on the official PanIIT / IIT Madras CoERS portal before anything else.** The only listing found says three things:

- submissions close **20 December 2026**, which is today;
- the shortlist is announced **28 December 2026**, followed by a live jury pitch;
- winners are felicitated in **Bhubaneswar on 9 January 2027**.

It gives prizes of **₹2 lakh per theme** (₹1 lakh, ₹60,000 and ₹40,000) ([StartupGrantsIndia](https://www.startupgrantsindia.com/road-safety-hackathon-2027-iit-madras-coers)). This is not the organiser's page. CoERS lists "Road Safety Hackathon 2027" in its navigation without the details ([CoERS](https://coers.iitm.ac.in/?p=250680)).

You have decided to build every deliverable with no phases and no optional parts. The build order in §22 is a sequence for one continuous build, not a scope cut. If the portal does close today, the idea-submission PPT (§18.1) is the only artefact that must exist before the deadline, and the drafted content in §18.1 is ready to paste in. If shortlisted, the live jury pitch between 28 Dec and 9 Jan is where the working PoC is judged, which is how CoERS has judged its past finals ([IITM 2023](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national)).

---

## 2. Executive summary: one incident record, five surfaces, humans in authority

### The product in one paragraph

RescueGrid is an AI-assisted, connected road-crash emergency response and care-coordination platform for rural national-highway corridors, piloted on **Ganjam district, Odisha**. Corridor A is Berhampur–Aska–Bhanjanagar (NH-59). Corridor B is Berhampur–Digapahandi–Taptapani (SH-17 + NH-326). Both are IEMS camera corridors, and Ganjam is one of MoRTH's 100 most accident-prone districts ([OdishaBytes IEMS](https://odishabytes.com/odisha-launches-e-challan-enforcement-on-4-more-highway-corridors/); [OdishaBytes top-100](https://odishabytes.com/odishas-sundargarh-ganjam-among-indias-100-most-accident-prone-districts/)).

The platform covers the whole emergency chain: **crash → help requested → assessed → dispatched → suitable hospital selected → hospital prepares → handover**. It complements 112/108 and never replaces them. Its parts are:

- **Raksha Setu**, the React Native rider, victim and bystander app;
- a **public web SOS and bystander page** that needs no account;
- the **"Call RescueGrid" real-time voice agent**, reachable from the app and the web page;
- the **control-room (Ops) dashboard**;
- the **hospital receiving portal**;
- the **readiness and planning dashboard**;
- a **story page** for judges.

All of them are views of one Postgres incident and resource record, updated by push.

### Why it wins

| Winning factor | What RescueGrid shows | Evidence |
|---|---|---|
| Fits the organiser's own problem statements | CoERS set "RoadSoS: location-based access to trauma centres, ambulances and emergency contacts after a crash" at its BIMSTEC hackathon in July 2026. "Smartphone motion sensors that detect crashes even without network connectivity" was a highlighted solution there. | [IITM BIMSTEC](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-brings-bimstec-nations-together-its-first-ever); [IITM node](https://www.iitm.ac.in/hi/node/17946) |
| Leads with novelty beyond detection | Crash detection plus SOS already won CoERS 2023, Hackcidents 2023 and SIH 2019, so it is table stakes. RescueGrid's novelty is what happens after detection: parallel closed-loop coordination, appropriate-not-nearest routing under Odisha's no-transfer rule, offline operation, and planning linked to live operations. | [IITM 2023](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national); [Hackcidents](https://www.iitm.ac.in/happenings/press-releases-and-coverages/pothole-location-alerts-drowsiness-detectors-teams-come) |
| Built to official benchmarks | The KPI strip uses the NAS 2026 targets verbatim: dispatch under 3 min, call-to-scene under 20 min, 95% of calls answered in 20 s. The timeline records the six NAS time intervals and the ERSS call-taker/dispatcher/ERU split. | [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf) pp.31, 60–61; [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf) p.7 |
| A live demo with drama | Call the agent, watch the incident card fill in, see two hospitals contacted in parallel (one declines, one accepts), approve the dispatch, watch the ambulance move, then switch the phone to airplane mode and watch the SMS fallback land on the same incident. | §18.3 |
| Honest, measurable claims | The README and deck report detector precision/recall and false alerts per riding hour by slice, voice extraction accuracy, the unsupported-claim rate (must be 0), and latency. Every simulated dataset is labelled. | §17 |
| Rural-first | It works across a ladder of modes: real-time voice, push-to-talk, SMS, then 112. Odisha still had 1,921 villages with no mobile coverage in Aug 2025. | [OMMCOM](https://ommcomnews.com/odisha-news/1921-odisha-villages-still-off-the-mobile-grid-centre/) |

Your own weighted comparison against the official rubric scored RescueGrid 92.5, a speed-risk system 85.5 and a VRU-conflict system 80.0. These are your judgement scores, not measurements. The earlier research independently ranked Theme 3 first once demo strength and organiser fit were counted.

### What changed from the earlier plan

The earlier Raksha Setu plan used Supabase, OSRM and a single dispatch dashboard. This plan keeps every Raksha Setu feature and makes these changes:

- **Hosting:** everything runs locally. Postgres + PostGIS + H3 runs in Docker.
- **Routing:** Valhalla replaces OSRM, because it has isochrones and closure what-ifs.
- **Voice:** a real-time Pipecat voice agent is added, with human takeover.
- **Agents:** LangGraph.js handles multi-agent coordination with approval interrupts.
- **New surfaces:** a hospital portal and a full planning suite (Modules 1–6, demand prediction, a planning assistant).
- **Network:** low or no network is a first-class design axis.

The AI stack is Groq `openai/gpt-oss-120b`/`20b` for language (you report it handles Hindi and Hinglish well), Groq Whisper for STT and Edge TTS for voice, as you decided.

---

## 3. Evidence base: only verified figures go on slides

Verification method: the four primary PDFs were downloaded and text-extracted: MoRTH RAI 2025, NAS 2026, ERSS 2.0 and the SC order of 26 May 2026. PubMed and PMC were read for the Indian studies.

How to read the page numbers:
- MoRTH printed page = PDF page − 31.
- NAS PDF pages equal printed pages.

### 3.1 Deck-ready citation table (VERIFIED or clearly caveated)

| # | Deck wording | Verified value | Primary source and page | Status / caveat |
|---|---|---|---|---|
| E1 | India's deadliest year on roads | **1,84,769 deaths (+4.3%), ≈506/day; 5,03,945 accidents (+3.3%); 4,94,321 injured** | [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf), Highlights PDF p.22; Table 1.1 PDF p.30 | VERIFIED. Released ~11 Dec 2026 (news), **not November** ([ETV Bharat](https://www.etvbharat.com/en/bharat/road-accidents-in-india-claimed-one-point-eight-five-lakh-lives-in-2025-according-to-ministry-of-road-transport-and-highways-enn26121204944)) |
| E2 | Most deaths are rural | **71.5%** of deaths in rural areas | MoRTH RAI 2025, PDF p.23 | VERIFIED |
| E3 | Two-wheelers and pedestrians | **88,070 two-wheeler deaths (47.7%)**; **37,681 pedestrians (20.4%)**; combined 68.1% | MoRTH RAI 2025, PDF p.104–105 | VERIFIED (68.1% is arithmetic) |
| E4 | Highways carry the burden | NH: **67,644 deaths**, 36.6% of fatalities; NH+SH ≈5.1% of the network but **58.4% of deaths** | MoRTH RAI 2025, PDF p.62; [Autocar Pro](https://www.autocarpro.in/news/road-accidents-in-india-rise-33-percent-to-504-lakh-in-2025-fatalities-increase-43-percent-to-185-lakh-136594) | VERIFIED / secondary for the network share |
| E5 | Speed (police-attributed) | 70.4% of deaths overall; **76.5% of NH deaths** | MoRTH RAI 2025, PDF p.22, 78, 69 | VERIFIED. The 76.5% is a share of NH deaths only. Call it "police-attributed". |
| E6 | MoRTH names our gaps | **Table 10.2** lists 10 data-system gaps, including "No automatic linkage with trauma care and hospitals", manual geo-tagging, "Limited integration with Transport, Highways and Health Departments" and manual audit trail. RAI 2025 "has not been prepared on the basis of e-DAR data". | MoRTH RAI 2025, printed p.127–128 / PDF p.158–159 | VERIFIED (primary) |
| E7 | Ambulance fleet | **28,472 NHM-supported ambulances** (Dec 2025): ALS 3,287, BLS 15,472; 34 States/UTs reach them on 108/102/112 | [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf), p.20 | VERIFIED |
| E8 | Response benchmark | Reach the patient "preferably within 20 minutes", with a long-term goal of 10 min | NAS 2026, **pp.29–30**; KPI p.60 | VERIFIED. **Corrected page: not p.45** (p.45 is EMT training) |
| E9 | Dispatch KPIs | Dispatch < 3 min; 95% of calls answered in 20 s; < 1% abandoned; 100% GPS fleet | NAS 2026, pp.60–61 | VERIFIED |
| E10 | Mandated workflow | Receive → triage → "nearest appropriate ambulance… using GPS" → suggested destination → "coordinate with facilities to ensure readiness" → record dispatch/scene/transport/arrival times | NAS 2026, §10.2 pp.53–54; pre-arrival instructions p.55 | VERIFIED |
| E11 | Appropriate, not nearest | Take patients "to a functional facility where they can receive definitive care (e.g. … trauma centre…)" | NAS 2026, p.29 | VERIFIED |
| E12 | GIS mandate | Map all facilities and ambulances, "vacant number of beds, blood availability and Operation theatre/ICU/Emergency… readiness"; integrate police and fire | NAS 2026, p.32 | VERIFIED |
| E13 | Known system gaps | "Gaps in call-triage, documentation and use of GPS"; "variation in call handling, triage, response time monitoring and integration with the 112" | NAS 2026, p.21, p.53 | VERIFIED |
| E14 | ERSS 2.0 channels | Voice, SOS, SMS, email, web, WhatsApp, chat, media crawling, social media, IoT, external helplines | [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf), p.5 | VERIFIED; dated January 2026 |
| E15 | ERSS 2.0 integration | "Push API (RECOMMENDED)… Pull API (NOT RECOMMENDED)… not suitable for emergencies" | ERSS 2.0, p.5–6 | VERIFIED |
| E16 | ERSS response-time caps | Call taker 5 min + dispatcher 5 min + ERU 50 min | ERSS 2.0, p.7 | VERIFIED |
| E17 | Supreme Court, 26 May 2026 | Integrate **100, 101, 108, 102, 1033, 1091** into 112 within 3 months; Good Samaritan grievance systems; medical rescue protocol; **GPS/VLTD real-time integration of ambulances with 112**; trauma registry; facility grading; PM RAHAT operationalisation | [SCI order, 2026 INSC 567](https://api.sci.gov.in/supremecourt/2024/49959/49959_2024_3_60_71558_FinalOrder_26-May-2026.pdf), p.9–12 | VERIFIED. Your list omitted 1091 |
| E18 | Trauma care is a right | "right to trauma care… integral part of right to life… Article 21" | Same order, p.5 | VERIFIED |
| E19 | 1 in 4 never arrive | ~90% reached the ambulance call centre, but only **~75%** said an ambulance reached the scene (**~72% on core highways**). Arrival took 25–35 min; patients went to the nearest hospital "irrespective of having a trauma facility" and were often referred on; total ≈60+ min | [Giribabu et al., JFMPC 2024, PMID 38605810](https://pubmed.ncbi.nlm.nih.gov/38605810/); [PMC11006034](https://pmc.ncbi.nlm.nih.gov/articles/PMC11006034/) | VERIFIED. n=225, self-reported, 2017–22. **Corrected ID: PMC11006034, not PMC11368294** |
| E20 | Coverage holes are measurable | On an 805 km NH circuit, **89.5% (718.5 km)** is within 30 min of a healthcare unit and **10.5% (≈84.5 km)** is not; authors call for a national assessment | [Dandabathula et al. 2024, PMID 39722916](https://pubmed.ncbi.nlm.nih.gov/39722916/) | VERIFIED. ISRO NRSC + AIIMS Jodhpur; modelled at 60 km/h. This is the published precedent for Module 1 |
| E21 | Untrained first response | **2% (17/920)** of first responders had any trauma training; **3% (26/920)** of victims got any prehospital care; "No attempt at field stabilization" | [Kerala, JETS 2024, PMC11563236](https://pmc.ncbi.nlm.nih.gov/articles/PMC11563236/) | VERIFIED. Single centre, 2019 |
| E22 | Golden-hour arrival is rare (use with caution) | Only **20.6%** of crash patients reached the facility within the golden hour; golden-hour arrival was *not* significantly associated with mortality (p=0.166) | [PMC11896012](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11896012/) | Single-centre study (2025); do not oversell the golden hour |
| E23 | Cashless care | PM-RAHAT: up to ₹1.5 lakh for 7 days; S.O. 2015(E) and 2489(E); renamed Feb 2026 | [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2220125); [PIB launch](https://pib.gov.in/PressReleasePage.aspx?PRID=2228172) | VERIFIED |
| E24 | 112 operator SOP + e-DAR↔TMS API | Five-step SOP; "e-DAR Victim ID, will be mapped with the patient's unique identifier in TMS"; police decide within 24 h (+24 h extension) | [Knowt transcription of S.O. 2489(E)](https://knowt.com/note/32cafb79-19e4-4edb-a0f5-0886ccb6c624/2-Re-SO-2489E-dated-4th-June-2025Gui) | Secondary transcription; check against the MoRTH PDF before quoting verbatim |
| E25 | Claims stall | 7,871 of 12,727 PM-RAHAT claims settled (~62%) by ~July 2026 | [Business Standard](https://www.business-standard.com/india-news/pm-rahat-scheme-settles-62-claims-disburses-10-crore-since-launch-govt-126073100388_1.html) | Secondary |
| E26 | NHAI 10-minute norm | ≤10 min from ticket acceptance for crashes within 10 km; ₹10,000 penalty | [Swarajya](https://swarajyamag.com/infrastructure/nhai-mandates-10-minute-ambulance-response-within-10-km-of-highway-accidents-links-delays-to-rs-10000-penalty) | Secondary |
| E27 | Odisha's first-choice rule | 108 may take crash victims to the nearest PM-JAY/Gopabandhu-empanelled hospital; both public and private hospitals must stabilise; **108 may not shift the patient after stabilisation**; empanelled hospitals tagged in dispatch | [OdishaBytes](https://odishabytes.com/odisha-allows-108-ambulances-to-transport-road-accident-victims-to-empanelled-private-hospitals/amp/) | Secondary (via search summary); the full order text was not found |
| E28 | Odisha burden | **6,483 deaths in 2025 (~18/day)**, up from 6,142 (2024) and 5,739 (2023) | [OdishaBytes, Assembly reply](https://odishabytes.com/odisha-recorded-18-road-accident-deaths-each-day-in-2025-minister-informs-assembly/amp) | Secondary (minister's statement) |
| E29 | Ganjam burden | 2024: **818 accidents, 391 deaths**, about 46% of deaths on NH; Ganjam is among India's 100 most accident-prone districts | [OrissaPOST](https://www.orissapost.com/road-accidents-in-ganjam-claimed-391-lives-in-2024); [OdishaBytes](https://odishabytes.com/odishas-sundargarh-ganjam-among-indias-100-most-accident-prone-districts/) | Secondary; another report gives 820/392 |
| E30 | Rural connectivity | Odisha: **1,921 villages with no mobile coverage**; ≈2,686 without 4G (Aug 2025) | [OMMCOM, Rajya Sabha reply](https://ommcomnews.com/odisha-news/1921-odisha-villages-still-off-the-mobile-grid-centre/) | Secondary; a different reply gives 1,562 |
| E31 | Right destination matters | Trauma-centre care: "25 percent overall decrease in the risk of death" (7.6% vs 9.5%) | [MacKenzie NEJM 2006 summary](https://publichealth.jhu.edu//2006/mackenzie-trauma) | US data |
| E32 | Trauma systems | Pooled mortality OR 0.85 | [Celso 2006 review](https://core.ac.uk/download/195654223.pdf) | An odds ratio, not a risk |
| E33 | The LMIC prize | 1.73–1.97 million lives a year (34–38% of injury deaths) if LMIC case fatality matched HICs | [Mock et al. 2012](https://pubmed.ncbi.nlm.nih.gov/22419411/) | Modelled |
| E34 | Optimised bases work | Two optimally placed bases raised 45-min coverage from 91% to 97% | [BMC Emerg Med 2017](https://doi.org/10.1186/s12873-017-0142-5) | Australian air-ambulance (HEMS) data |
| E35 | eCall (projection only) | −40% urban / −50% rural response time; ~2,500 lives a year | [ETSC 2013](https://etsc.eu/wp-content/uploads/2014/03/eCall_ETSC_Position_30-September-2013.pdf); [Euronews](https://www.euronews.com/2019/01/11/new-eu-wide-ecall-system-saves-lives-by-saving-time) | EU ex-ante projection. Label it "projected" |

The strongest single deck line combines E19 and E31: **"In India a quarter of highway ambulance calls never reach the scene, and those that do take victims to the nearest hospital regardless of trauma capability (ISRO NRSC–AIIMS Jodhpur, 2024). Trauma-centre care cuts the risk of death by about 25% (NEJM 2006)."** A second slide can map MoRTH's own Table 10.2 gaps to RescueGrid features (see §5.3).

### 3.2 Dropped, corrected or flagged claims

| Claim as it reached us | Verdict | Action |
|---|---|---|
| "54% of audited ambulances exceeded 20 min; only 1.9% of facilities met all parameters" (PMC) | **NOT FOUND** after several targeted PubMed/PMC/web searches | **Drop.** Use only if you can produce the paper. The SaveLIFE highway audit (poorly maintained ambulances, no pre-hospital notification) is a qualitative stand-in ([SaveLIFE](https://savelifefoundation.org/wp-content/uploads/2024/06/Road-Safety-Good-Practices-In-India-_-Full-Report.pdf)) |
| Maharashtra 108: "definitive care exceeded the golden hour in most districts" | Paper exists ([DOAJ](https://doaj.org/article/1b213fb134a149159d2999d9cbb877a6)); only "variable service delivery times" is confirmed | Do not quote the golden-hour conclusion |
| MoRTH RAI 2025 "dated November 2026" | **Corrected:** released ~11 Dec 2026 | Cite as "MoRTH RAI 2025 (Dec 2026)" |
| NAS benchmark "pp.30 and 45" | **Corrected:** pp.29–30 (and KPI p.60) | |
| NH survey "PMC11368294" | **Corrected:** PMC11006034 (PMC11368294 is an 11-state cardiac study) | |
| SC order merges "100, 101, 108, 102, 1033" | **Corrected:** also 1091; the order is 2026 INSC 567, 26 May 2026 | |
| "5,13,563 accidents / 1,83,382 deaths" for 2025 | Conflicts with the official report ([streamlinefeed](https://streamlinefeed.co.ke/news/india-records-183000-road-fatalities-2025-highway-audits-intensify)) | Never use |
| eCall "10% cut in response time" | Not found; EU sources say 40–50% (projected) | Drop |
| Law Commission "50% of deaths preventable with timely care" | Seen only through secondary sources ([RMLNLU](https://rmlnlu.ac.in/pdf/RMLNLUJ/RMLNLUJ-Vol-15-2023/12-27.pdf)) | If used, say "attributed to the Law Commission 201st Report" |
| ">80% of victims get no care in the first hour" | No primary source | Drop |
| CoERS 2025: 3,700+ registrations, finale 15 Dec | Not verified (event page says ~12 Dec; "Top 10 finalists" per a participant's LinkedIn) | Keep off slides |
| IITM 2023 winner "₹7.5 lakh + incubation" | Winner verified; prize not verified | Cite the winner only |
| BIMSTEC "21 teams" | Not verified (a LinkedIn post cites 21 finalists, 19,000+ registrations) | Keep off slides |
| UYIR "145 teams from 12 states" | Not verified; NexTurn's 1st prize (₹1 lakh, professional category) verified | |
| NHAI–HOA winners (IIM Shillong, IIT Madras, KIIT) and "Smart FOB 2.0" | Not verified (one unofficial blog on the event) | Keep off slides |
| "13,795 NH black spots, 5,036 long-term rectifications (Mar 2025)" | 13,795 is supported by [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2100384); a later figure of 5,773 rectified by Dec 2025 appears in [Swarajya](https://swarajyamag.com/amp/story/infrastructure/long-term-rectification-works-completed-at-5773-accident-prone-black-spots-on-national-highways-centre); 5,036 was not seen | Use 13,795 only, dated |
| "e-DAR joined by all 36 States/UTs by Nov 2022" | No source located in the notes | Keep off slides until re-sourced |
| NHAI ATMS feature list (VIDES, ANPR, PTZ, VMS, Rajmargyatra) | User-reported (NHAI ATMS policy; PIB); not re-fetched | Use descriptively, not as a statistic |
| Maharashtra MEMS 108 BLS/ALS with GIS/GPS/AVLS | User-reported; not re-fetched | Background only |

---

## 4. Past hackathons reward working, India-specific systems that connect to someone who acts

### What CoERS juries have rewarded

The 2027 event is CoERS's, so CoERS's record is the best predictor.

At the **2023 CoERS national ADAS hackathon**, 47 teams started and 6 reached a finale of live demonstrations judged over several rounds ([IITM](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national); [CoERS](https://coers.iitm.ac.in/?p=250680)). The results:
- **1st: Team Safety Guardians**, an IMU bike-safety system that detects rash riding and crashes and alerts through a phone;
- **2nd: IIT Roorkee**, a LiDAR lane-departure warning that works on faded markings;
- **3rd: Tons of Tech**, ambulance location relayed to change traffic signals for first responders.

Other events show the same pattern:
- **Hackcidents 2023** (IIT Madras with RNTBCI) was won by a collision shock-wave sensor that sends location and victim details to hospitals, police and family ([IITM](https://www.iitm.ac.in/happenings/press-releases-and-coverages/pothole-location-alerts-drowsiness-detectors-teams-come)).
- The **CoERS 2025 virtual hackathon** posed an intervention estimator, a comparative infrastructure analysis and a "Road Safety Intervention GPT" ([CoERS 2025](https://coers.iitm.ac.in/event/national-road-safety-hackathon-2025/)). This was a shift toward AI tools for decision-makers. Its winners were not found. Your note of "RoadEye", an infrastructure-defect finalist from RBG Labs, is unverified.
- The **BIMSTEC AI Road Safety Hackathon (16 July 2026)** was won by Cipher, Civics Forge and Tejas ([Careers360](https://news.careers360.com/iit-madraas-hosts-first-bimstec-internatinal-ai-road-safety-hackathon-indian-teams-cipher-civics-forge-tejas-wins-top-honours)). Its highlights included a road-law chatbot with a quiz, offline smartphone crash detection for RoadSoS, and contractor accountability ([IITM node](https://www.iitm.ac.in/hi/node/17946)). "Road Legal" (Thailand) received special appreciation ([IITM](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-brings-bimstec-nations-together-its-first-ever)). MoRTH said strong entries would be "groomed and mentored through CoERS to scale".
- The **ThinkSafe 2026** ideathon had only one winner, "GUARDIA – AI Fatigue & Speed Guard for Two-Wheeler Riders" ([MyGov](https://blog.mygov.in/?p=223793)).
- **UYIR 2025** in Coimbatore went to NexTurn's "NammaPadhai" in the professional category ([Covai Post](https://www.covaipost.com/coimbatore/sri-krishna-college-of-engineering-and-technology-hosts-uyir-road-safety-hackathon-2025-minister-v-senthil-balaji-presented-the-awards)).

### What juries punish

At the **2021 MoRTH/IRSC hackathon**, 2,176 ideas came in and **none were recommended for the planned prizes**; only ₹5,000 consolation awards were paid ([MyGov](https://blog.mygov.in/?p=81133)). Idea-only entries lose.

**UNITAR's MotoAI 2025** is the only event found with written judge comments ([UNITAR](https://unitar.org/sustainable-development-goals/people/our-portfolio/road-safety-initiative/hackathon/motoai-hackathon-drives-innovation-motorcycle-road-safety/motoai-hackathon-2025-winners)). Judges praised:
- phone-only sensing that needs no extra hardware;
- dashboards that close the loop to policymakers.

They penalised:
- unclear implementation;
- privacy gaps;
- missing metrics;
- "how is this different from existing apps".

### The accountability-loop lesson

Your strongest insight comes from Gaurav Sen's Bengaluru **Pothole Reporter**. It matched AI-detected potholes to about 2,900 government contracts and drafted complaints naming the responsible contractor; one drive gave 12 potholes and 12 complaints ([Business Today](https://www.businesstoday.in/technology/artificial-intelligence/story/no-hiding-behind-potholes-bengaluru-engineers-ai-app-tracks-road-damage-names-contractors-549536-2026-08-17)). Detection only matters when it reaches an accountable actor, and even then naming someone does not guarantee action. RescueGrid applies that pattern to emergencies. Every outbound action needs a named acknowledger, and every silence is timed out and escalated. Your framing question becomes the pitch spine: **"What happens between detecting a safety problem and actually preventing a death?"**

### Differentiation from your own ResQ AI win

Your ResQ AI won the Neural Nexus hackathon with a voice AI for distress calls, urgency assessment and a resource-suggesting dashboard with a human in control. RescueGrid must be materially different, and it is:

- **Domain:** a road-crash domain with Ganjam corridor geography.
- **Detection:** a rider-side crash detector.
- **Coordination:** parallel hospital and dispatch agents with closed-loop acknowledgement.
- **Destination:** capability-aware routing under an Odisha-specific legal constraint.
- **Network:** a no-network ladder.
- **Planning:** a coverage and optimisation suite.

The ResQ-style voice intake is one component out of eight.

### Lessons to apply

| Lesson | Source pattern | How RescueGrid applies it |
|---|---|---|
| Show it live, end to end | CoERS 2023 and Hackcidents finals were live demos | A deterministic demo-seed command runs the 12-step demo with no internet except Groq and Edge TTS, plus a recorded backup |
| India-specific robustness wins | IIT Roorkee's faded-lane LiDAR (2023, 2nd) | Odia/Hindi/Hinglish, km-stone locations, Odisha's no-transfer rule, 2G/SMS ladder |
| Crash detection alone is table stakes | 2023 1st, Hackcidents, SIH 2019, GUARDIA | The detector is one of five activation channels; the novelty is after detection |
| Metrics and privacy are scored | UNITAR comments | Results tables by slice, data minimisation, no background tracking, RBAC and audit |
| Name who acts | Pothole Reporter accountability | Every action has a named acknowledger, a timeout and escalation |
| Decision-maker AI is in fashion at CoERS | Intervention GPT (2025), RoadSoS (2026) | A planning assistant that answers only from computed results |

---

## 5. The ecosystem is complete on paper but broken between the links

### 5.1 What already exists

**ERSS 2.0 (MHA, Jan 2026)** structures emergency response as a State Emergency Response Centre (PSAP), District Coordination Centres and vehicles with Mobile Data Terminals ([ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)). It requires multi-channel intake including SMS, SOS, WhatsApp, web and IoT, plus predictive analytics and push integration (E14–E16). A standalone "AI 112 operator" is therefore not differentiated, because ERSS 2.0 already plans for multi-channel intake and analytics. RescueGrid is positioned as a **coordination layer that pushes structured incidents into ERSS and receives authorised updates**.

**NAS 2026 (MoHFW/NHM, released 29 June 2026)** mandates the receive → triage → dispatch → destination → facility-readiness → timestamps workflow and GIS readiness mapping (E7–E13). It does not specify how facility readiness is confirmed.

**PM-RAHAT** pays for 7 days of care (E23). Its 112 SOP has the operator identify a designated hospital, forward to 108 and inform police. It links e-DAR to NHA TMS through the Victim ID (E24), but only about 62% of claims had settled (E25).

**The SC order of 26 May 2026** set three-month deadlines for (E17):
- helpline integration into 112;
- ambulance GPS feeds into 112;
- facility grading;
- a trauma registry format;
- PM RAHAT operationalisation.

**NHAI** runs:
- ATMS, with AI video incident detection and enforcement (user-reported);
- AI dashcams on route patrol vehicles across ~40,000 km ([News On Air](https://www.newsonair.gov.in/nhai-to-introduce-ai-powered-dashcam-monitoring-system-for-operations-management));
- Network Survey Vehicles over 20,933 km ([NHAI PR](https://nhai.gov.in/nhai/sites/default/files/2025-10/NHAI_Press_Release-NHAI22.pdf));
- the 10-minute ambulance norm (E26), plus an announced AI and caller-location upgrade to 1033 ([News On Air](https://newsonair.gov.in/nhai-to-upgrade-1033-national-highway-helpline-with-advanced-technology/)).

**e-DAR** cannot yet carry the national statistics: MoRTH says RAI 2025 was not built on it, and lists its ten gaps in Table 10.2 (E6).

**Odisha** has:
- the 108 private-hospital rule with no post-stabilisation transfer (E27);
- PM-RAHAT through district road safety committees;
- 860 operational 108 ambulances (411 ALS, 449 BLS) as of Sept 2025 ([Ommcom](https://ommcomnews.com/odisha-news/odisha-has-860-operational-108-ambulances-health-minister/));
- the **Rakshak** programme, which has trained 12,865 community first responders and plans a link with 108 ([Palladium](https://thepalladiumgroup.com/news/Bridging-Safety-Gaps-A-Community-Led-Road-Safety-Movement-Unfolds-in-India)).

**Phones:** Pixel and iPhone crash detection are car-tuned, premium-only and closed to third-party apps ([Google Store](https://store.google.com/us/magazine/car-crash-detection?hl=en-US); [Apple Support](https://support.apple.com/en-in/104959)).

### 5.2 The precise gap

The chain works only if each hand-off is confirmed. The four primary documents mandate parts of it but none specify a shared record with closed-loop acknowledgement:

| Link | What exists | What is missing | What RescueGrid adds |
|---|---|---|---|
| Detection | Pixel/iPhone (car, premium); 112 calls | Budget-Android two-wheeler detection; a no-data path | Raksha Setu detector + countdown + SMS/112 ladder, and an ULID that merges every channel |
| Intake | 112/108 human call-takers; ERSS multi-channel plan | Structured location on highways (km stones, carriageway); multilingual intake at surge | Real-time voice agent with location and triage extraction, human takeover, bystander page with no login |
| Dispatch | NAS "nearest appropriate ambulance by GPS" | A visible proposal with reasons, an acknowledgement loop, SLA timers | Dispatch agent proposal → human approval → unit acknowledgement → NHAI 10-min and NAS timers |
| Destination | 112/PM-RAHAT "nearest designated hospital"; NAS "definitive care" | Capability-aware first choice, critical under Odisha's no-transfer rule | Capability → empanelment → ETA ranking with a "nearest vs recommended" comparison and a no-transfer warning |
| Readiness | NAS "coordinate with facilities to ensure readiness" | A closed-loop accept/decline with a named responder and timeout | Hospital agent: parallel contact of the top 2, accept/decline/clarify, timeout → escalate, never blocks dispatch |
| Records | e-DAR gaps (Table 10.2) | Hospital linkage, geo-tags, audit trail | Append-only timeline, NAS intervals, e-DAR/TMS ID placeholders, trauma-registry-shaped export |
| Planning | NAS district maps updated every 6–12 months; ERSS predictive analytics | Network-time coverage by segment, linked to live ops | Modules 1–6: coverage, MCLP/p-median optimiser, first-responder gaps, suitability, simulation, what-if |

### 5.3 MoRTH's own gap list mapped to RescueGrid (a slide in itself)

| MoRTH Table 10.2 area (E6) | RescueGrid feature |
|---|---|
| Reporting timeliness | Incident created within seconds from app, voice, web, SMS or 112 hand-in |
| Evidence capture | Geo-tagged, timestamped incident record; bystander photo optional (opt-in) |
| Hospital linkage ("no automatic linkage with trauma care") | Hospital accept/handover events linked to the incident; trauma-registry-shaped export |
| Geo-tagging (manual) | GPS + km-stone linear referencing + DIGIPIN + confidence radius |
| Multi-agency coordination | One shared record with role views for 112, 108, hospital, police and highway patrol |
| Audit trail (manual) | Append-only `audit_events` of every AI proposal, human approval and contact |
| Analytics (static reports) | Planning dashboard with live coverage and delay analytics |
| Field capacity (uneven) | Standardised mobile flows; works on 2G or SMS |

### 5.4 What RescueGrid does NOT claim

RescueGrid does not claim:
- to be the first to connect 112, ambulances and hospitals;
- to replace 112, 108, 1033 or human call-takers;
- that its AI decides dispatch, hospital acceptance, medical treatment, PM-RAHAT eligibility or incident closure;
- a lives-saved figure;
- that the crash detector is production-grade (it is validated on staged drops and public pedestrian-fall proxies, never on real crashes);
- that hospital capability, bed status, ambulance positions or acceptance are real (they are simulated and labelled);
- any live API integration with ERSS, 108, e-DAR or NHA TMS (none are public, so the adapters are simulated);
- Odia speech recognition quality (see §10.7);
- that edge-tts is a production voice service (it is an unofficial endpoint; production would use a contracted TTS).

---

## 6. The merged product: RescueGrid, with Raksha Setu as its rider app

### 6.1 Problem statement and positioning

**How might we reduce avoidable delays and coordination failures between crash detection, emergency reporting, dispatch, pre-hospital care, hospital readiness and definitive treatment, especially on rural highways and where the network is poor?**

RescueGrid is "an AI-powered, connected road-crash emergency response and care-coordination platform". It connects victims, bystanders, control rooms, ambulances, highway responders and hospitals through a shared incident workflow. It is a layer on top of 112/108, and it is built to the push-API pattern that ERSS 2.0 recommends.

**Raksha Setu** ("bridge of protection") is the rider-facing app inside RescueGrid. It keeps every feature of the earlier recommendation:
- crash detection on budget Android;
- a cancel countdown;
- a severity-scored triage packet;
- offline SMS and dial-112 fallback;
- capability-aware routing under Odisha's no-transfer rule;
- NHAI 10-minute SLA tracking;
- a mocked PM-RAHAT/e-DAR packet;
- bystander mode;
- the Ganjam pilot corridor.

### 6.2 Users

| User | Surface | Account? | Core need |
|---|---|---|---|
| Crash victim (two-wheeler rider or pillion first; car occupants second) | Raksha Setu app; voice line | Optional local profile; no sign-up to get help | Get help even if unconscious or offline |
| Bystander / Good Samaritan | Web SOS page, app bystander mode, voice line | **None** | Report quickly, get approved instructions, know their legal protection (MV Act s.134A) |
| Call-taker (112/108) | Ops dashboard, live call panel | Yes (RBAC) | A structured incident with confidence, plus takeover |
| Ambulance dispatcher | Ops dashboard approvals | Yes | Proposal with reasons; acknowledgement tracking |
| Ambulance crew | Crew view in the dispatch simulator (ambulance positions are simulated) | Yes | Assignment, route, destination, pre-arrival summary |
| Hospital ED | Hospital portal | Yes | Pre-arrival summary; accept/decline/clarify; handover |
| Police / highway patrol / fire / Rakshak responders | Ops notifications (simulated adapters) | Yes | Location, hazards, jurisdiction |
| District/state health and highway authorities, district road safety committee | Planning dashboard | Yes | Coverage gaps, what-ifs, KPIs |

The public side needs no account. The government side requires authentication, RBAC and an audit log. The roles are `call_taker`, `dispatcher`, `control_supervisor`, `hospital_ed`, `ambulance_crew`, `planner` and `admin`.

### 6.3 Before, during and after the crash

**Before the crash: readiness.** This mode covers:
- coverage gaps by segment;
- hospital capability profiles;
- ambulance and first-responder placement;
- demand forecasting.

It needs **no continuous background tracking of riders**. Raksha Setu samples sensors only while the rider has Ride Mode switched on.

**During the crash: response.** This mode runs the full chain:
1. Activation through one of five channels.
2. Confirmation.
3. Location.
4. Creation of the incident record.
5. A control-room alert.
6. Dispatch and hospital coordination running in parallel.
7. Push status back to the caller.

It also runs the degraded-network ladder.

**After the crash: learning.** This mode records:
- handover tracking;
- delays and referrals;
- the NAS and ERSS time intervals.

The time intervals feed the planning dashboard's delay analytics, so incidents become planning evidence.

### 6.4 Activation channels: automatic detection is never the only way to get help

| Channel | How | Built in the PoC as |
|---|---|---|
| A. OS crash detection | Pixel/iPhone auto-call 112. Third-party apps cannot read these events ([Apple](https://support.apple.com/en-in/104959); [Google](https://store.google.com/us/magazine/car-crash-detection?hl=en-US)) | Documented. Such calls arrive as channel E |
| B. Raksha Setu sensor detection | Impact + speed drop + stillness/orientation → classifier → "We may have detected a crash" → 30 s countdown → escalate | Real, on device, plus replay/demo mode (§12) |
| C. Manual SOS | Press and hold for 2 s in the app; SOS button on the web page; "Call RescueGrid" | Real |
| D. Bystander report | Web page or app bystander mode, no account; voice or one-question-per-screen form | Real |
| E. Existing 112/108 call | A 112 call-taker creates or imports an incident, or a simulated ERSS push arrives | Simulated ERSS adapter (labelled) |

### 6.5 Surfaces (four core views plus supporting ones)

The core four are A–D:
- **A. Public emergency experience:** the Raksha Setu app (rider, victim and bystander modes), the public web SOS/bystander page, and the "Call RescueGrid" voice line.
- **B. Emergency operations dashboard (Ops).**
- **C. Hospital receiving portal.**
- **D. Readiness and planning dashboard.**

The supporting surfaces are:
- a **dispatch/crew simulator** (108 desk and ambulance crew);
- an **SMS gateway console** (mock, plus a real Android gateway);
- the **/story landing page** for judges.

Every surface reads the same incident and resource tables and receives the same push events.

### 6.6 The multi-agent design: parallel agents, one record, humans in authority

The principle is: **LLMs understand, converse, summarise and coordinate. ML predicts. Optimisation allocates and ranks. Rules and humans control safety-critical actions.**

Agents are code nodes in a LangGraph.js graph. They are not free-roaming LLM loops; the LLM is called only where language is needed. All agents read and write one `IncidentState`, which is mirrored to Postgres.

| Agent | Runs in | Inputs | Outputs | LLM use | Authority |
|---|---|---|---|---|---|
| **Emergency Coordination (voice) Agent** | Pipecat bot (Python) | Caller audio | Calm conversation in English, Hindi or Hinglish, with cached Odia prompts. It establishes whether the caller is the victim or a bystander, the location, the number of victims, observable conditions and status updates. It handles noise, interruptions, language switching and yes/no-only callers. | gpt-oss-20b turns (Flows nodes) | None. It can only call idempotent tools and `request_human` |
| **Location Agent** | LangGraph node `normalize` + PostGIS | GPS fix and accuracy, bystander pin, free text (road number, km stone, toll plaza, direction, landmark) | Lat/lon, segment ID, chainage, DIGIPIN, confidence in metres, and a clarifying question if the carriageway is ambiguous | Slot extraction only (strict JSON) | None |
| **Triage Support Agent** | `TriageRules.ts` (deterministic) | Structured answers: conscious, breathing, severe bleeding, trapped, number of victims, fire, traffic hazard | P1–P4 plus rule IDs ("Rule T3 fired"), and approved instruction IDs | None. The voice LLM only asks the questions | Not a doctor. It never advises moving a seriously injured person |
| **Dispatch Coordination Agent** | LangGraph `dispatchPlanner` + geo service | Unit availability, positions, ALS/BLS, Valhalla ETA × multiplier, access | A ranked **proposal** with reasons and alternatives | None (deterministic ranking) | **Proposes only.** `interrupt("approve_dispatch")` waits for a human |
| **Hospital Coordination Agent** | LangGraph `hospitalCoordinator` | Triage severity, capability profiles, empanelment, ETA, freshness of status | Contacts the top 2 in parallel through the portal (optional voice leg), records accept/decline with time and responder, escalates to #3 on timeout | Pre-arrival summary text (120b) | Never claims acceptance without a recorded confirmation. Never delays dispatch. Runs exactly one controlled contact workflow, so there are no duplicate calls |
| **Safety & Escalation Agent** | LangGraph watchdog + pg-boss timers | Missing fields, conflicts, failed contacts, timeouts, low location confidence, call-quality signals | Operator alerts, human takeover requests, escalation to 112 | None | Can only raise alarms and request humans |
| **Incident Documentation Agent** | LangGraph `documentation` | All events | Append-only timeline, milestone summaries, handover note, audit trail, trauma-registry-shaped export | Summaries at milestones (120b) | None |
| **Planning Assistant** | Separate AI SDK `ToolLoopAgent` | A planner's question | An answer citing tool outputs (SQL/HTTP over computed coverage and optimisation results) and stating its assumptions | gpt-oss-120b | Read-only |

**Call merging rule.** There are no uncontrolled three-way calls. The caller leg, the hospital leg and the operator leg are separate sessions. A human conference happens only by explicit operator action, with an AI summary shown first. The approved hospital script template is: *"We have an incoming road-crash patient from the highway near {location}. The caller reports {n} injured person(s), {conscious state}, with {observable injury}. Can your emergency department receive the patient?"* It is filled from structured fields and is never free-generated.

### 6.7 Authority boundaries and fail-safes

| Action | AI may | Human must | Fail-safe |
|---|---|---|---|
| Dispatch an ambulance | Rank and propose with reasons | Approve, edit or reject (reason required on reject) | If the AI fails, the dispatcher picks from the map. Proposals never auto-approve |
| Hospital acceptance | Contact, summarise, record responses | The hospital clicks Accept, or verbally confirms with a named responder that the operator then records | No response → timeout → next facility. Dispatch continues regardless |
| Medical instructions | Select approved instruction IDs only | Clinicians own the library content | LLM free text with medical advice is blocked by ClaimGuard |
| Tell the caller "help is coming" | Speak templated status only when the state shows `acknowledged`/`accepted` with `confirmedBy` set | — | ClaimGuard blocks unsupported claims (target: 0) |
| Close an incident | Draft the summary | Operator closes | `interrupt("operator_close")` |
| PM-RAHAT eligibility | Never | Police/SHA through official systems | Only ID placeholders and a countdown, in mock mode |
| AI failure (LLM, STT or TTS error, timeout) | — | Operator takes over, or the caller is told to dial 112 | Cached phrases plus a "Call 112" button on every screen |

The deployment needs listed in your research are part of the spec. In the PoC they are implemented as working code where marked, and documented for the pilot otherwise:
- RBAC and an audit log (code);
- data minimisation, so no background tracking (code);
- rate limits on public endpoints (code);
- duplicate-incident detection (code);
- fake-report protection: rate limits, device fingerprinting and Prompt Guard screening of free text (code);
- consent screens (code);
- encryption at rest and retention policy (documented for the pilot);
- disaster recovery (documented).

---

## 7. Feature specification by surface and module

### 7.1 Raksha Setu rider/victim/bystander app (React Native, Expo SDK 58 dev build)

| Feature | Behaviour | Acceptance criteria (summary; full list in §17) |
|---|---|---|
| Onboarding and profile | Language picker (ଓଡ଼ିଆ / हिंदी / EN). Optional medical profile (blood group, conditions, two emergency contacts) stored on device and sent only inside an SOS. Permission explainer | No account needed. The profile never leaves the device without an SOS |
| Ride Mode | One giant toggle; keep-awake; foreground service (`location` + `health` type); speed readout and nudge against the corridor's 50 km/h two-wheeler limit ([OdishaBytes](https://odishabytes.com/odisha-launches-e-challan-enforcement-on-4-more-highway-corridors/)); battery estimate | Sensors sample only while Ride Mode is on |
| Crash detection | The algorithm in §12 | Fires on replayed crash CSVs; stays silent on normal-ride CSVs |
| Crash-detected screen | Full-screen red; 30 s countdown with alarm, vibration and a spoken "Are you OK?" in the chosen language (`expo-speech`, plus cached Edge TTS audio). **"I'm OK" fills the lower half** of the screen; "Send help now" sits above it | Cancel logs a cancelled event. Timeout escalates |
| Manual SOS | Press and hold for 2 s with a progress ring and a haptic tick every 0.5 s. A non-drag tap alternative opens a confirm sheet (WCAG 2.5.7) | ≥160 dp target |
| Escalation ladder | 1) POST the incident (ULID). 2) Start a real-time voice call if the network is good. 3) Else push-to-talk store-and-forward. 4) Else open the prefilled structured SMS composer. 5) Offer `tel:112` throughout | Same ULID across all channels; the server merges them into one incident |
| Triage packet | Peak g, pre-impact speed, Δspeed, rotation, stillness, whether the countdown was cancelled, profile fields, location and accuracy, DIGIPIN | Labelled "heuristic triage hint, not clinical" |
| Call RescueGrid | Voice call to the Pipecat agent over SmallWebRTC; orb, live transcript and hang-up; "Talk to a human" button | Works at ~16 kbps Opus. Degrades to push-to-talk |
| Offline state | Amber banner "No internet — SOS will be sent by SMS / call 112". Queue chip showing pending items. Cached nearest hospitals and bases. Offline MapLibre pack for the corridor | Fully functional with airplane mode on (except network sends) |
| Live status sheet | Bottom sheet showing only operator-confirmed states: "Ambulance assigned (ALS-07)", "Hospital confirmed: MKCG" | Never shows unconfirmed claims |
| Bystander mode | One question per screen (conscious? breathing? bleeding? trapped? how many?). The approved instruction card "Do not move the injured person unless there is fire or traffic danger" is always visible, along with "do not remove the helmet" from the earlier plan, a Section 134A "your rights" card and an opt-in, timestamped help log for a Rah-Veer claim ([MoRTH Rah-Veer](https://morth.nic.in/sites/default/files/Scheme-Guidelines-on-RahVeer.pdf)) | No identity is required. The help log is opt-in |
| Demo Mode and Logger | Hidden Logger screen writes 100 Hz CSV. Demo Mode replays a bundled CSV so the alert fires on cue | Used for the video and Maestro tests |

### 7.2 Public web SOS / bystander page (`/sos`, Next.js, light theme, no login)

This page is aimed at bystanders on any phone browser. It has:
- **"Call RescueGrid"**, a voice call over the same Pipecat agent using the browser SmallWebRTC transport;
- a **text/Questionnaire path** for people who cannot talk;
- a **map pin-drop** with GPS and an accuracy circle;
- **live status** pushed over a WebSocket;
- **approved instructions** in the chosen language;
- a fixed **"Call 112"** button.

Its incident card fills in live, field by field, as the agent extracts data. Each field carries a confidence chip and a "confirmed by caller" tick. A low-bandwidth variant (`/sos/lite`) is server-rendered with no map and no JavaScript beyond the form, and its submit is idempotent on a client ULID.

### 7.3 Control-room Ops dashboard (`/ops`, dark theme, RBAC)

The layout uses three resizable columns:

| Column | Width | Contents |
|---|---|---|
| Left | 320 px | Incident queue sorted by severity, then age. Each row has a P1–P4 chip, an age timer that turns amber past the SLA, a source icon (app auto / SOS / bystander / voice / SMS / 112), and a channel badge (LIVE VOICE · PTT · SMS · 112-HANDOFF · OFFLINE) |
| Centre | flexible | The map: incidents with confidence circles and carriageway chevrons, units, hospitals by capability tier, routes, and REAL/SIM badges per layer |
| Right | 420 px | Incident tabs: Summary · Live call · Triage · Dispatch · Hospital · Timeline · Records |

The KPI strip is taken from NAS:
- open incidents;
- incidents unacknowledged for more than 60 s;
- median dispatch time against the 3 min target;
- call-to-scene against the 20 min target;
- units available;
- hospitals accepting.

The panels:

| Panel | Behaviour |
|---|---|
| Live call | Streaming bilingual transcript (original plus an English gloss); the agent state (listening/thinking/speaking); an AI summary; **Take over (text)** and **Join call (audio)** buttons; Hand back |
| Approval cards | One card per AI proposal. It shows the sentence (e.g. "Dispatch ALS-07 from Bhanjanagar base, ETA 14 min, 9.2 km"), why it was chosen (ranked alternatives), data freshness and confidence. Buttons are **Approve (A) / Edit (E) / Reject (R)**, with a reason required on reject. It never auto-approves |
| Closed-loop chips | Every outbound action goes `proposed → approved → sent → delivered → acknowledged → accepted/declined/timed_out → escalated`, with a countdown ring |
| SLA timers | NHAI 10-min/10-km timer for NH incidents; NAS dispatch (<3 min) and call-to-scene (<20 min); ERSS call-taker (5), dispatcher (5) and ERU (50) caps |
| Destination card | **"Nearest vs Recommended"**: the nearest facility (e.g. a PHC, "stabilise only") against the recommended capable facility, with the ETA delta and the warning "Odisha: 108 cannot transfer after stabilisation — this choice is final" |
| Records tab | Mock PM-RAHAT/e-DAR packet: `edar_victim_id` and `tms_patient_id` placeholders; a police confirmation countdown (24 h + 24 h extension; hospital paid up to 48 h if police do not act); export as JSON/PDF; a banner saying "Eligibility is decided by police/SHA, not RescueGrid" |
| Device health | `last_seen_at`; location age (green <60 s, amber <5 min, red beyond); stale badge computed server-side |
| Keyboard | ⌘K palette; J/K to move through the queue; Enter to open; A/E/R for approvals; new P1 gives a chime, a row flash and a toast (never a modal) |
| Duplicate merge | A suspected duplicate (spatial-temporal match, or the same ULID from another channel) shows a "Merge?" prompt; same-ULID merges happen automatically |

### 7.4 Hospital receiving portal (`/hospital`, light theme, per-facility login)

| Feature | Behaviour |
|---|---|
| Incoming card | Chime plus a card holding the minimum-necessary pre-arrival summary: age band if known, number of victims, consciousness, breathing, bleeding, mechanism, ETA and triage flags |
| Actions | **Accept**, **Decline** (with a reason code: no specialist / no bed / CT down / other), **Clarify** (sends a question back to Ops). The responder's name is required |
| ETA updates | A live countdown and a mini route map as the unit moves |
| Capability toggles | ICU, OT, CT, neurosurgery, orthopaedics, blood bank, ED beds free. Every toggle is timestamped with a freshness badge; this data is labelled SIMULATED in the PoC |
| Handover | Checklist plus a "Patient received" timestamp. This resumes the graph's `confirm_handover` interrupt |
| Simulated hospital bot | In unattended demo mode, seeded behaviour: Hospital A accepts after 8 s, Hospital B declines ("no orthopaedic surgeon"), Hospital C times out. Labelled SIMULATED |

### 7.5 Dispatch/crew simulator (`/sim/dispatch`, labelled SIMULATED)

This stands in for the 108 desk and the ambulance crew:
- it receives approved dispatches;
- it acknowledges after a seeded delay;
- it animates the unit along the Valhalla route;
- it posts status changes (en route → on scene → transporting → at hospital).

Each status change feeds the NAS intervals. It also emulates the **ERSS push adapter**: an outbound webhook on incident create and update, plus inbound "112 call created incident" events.

### 7.6 Readiness and planning dashboard (`/plan`, dark theme)

| Module | What it computes | How | UI |
|---|---|---|---|
| **1. Highway Emergency Coverage Intelligence** | For each 500 m segment: time to the nearest ambulance base, the nearest suitable facility and the nearest verified trauma facility; resources within the threshold; adequacy class; access problems | Valhalla matrix/isochrones × ETA multipliers. Dispatch, scene time and transport are counted **separately**, not as circles | Segments coloured on a colour-blind-safe ramp (≤10 / ≤20 / ≤30 / >30 min); isochrone overlays; segment drawer |
| **2. Ambulance Deployment Optimiser** | MCLP (maximise demand covered within S), LSCP (minimum fleet for 100% within 20 min), LSCPB/double-standard backup coverage, p-median (average time), p-centre (worst case) | spopt 0.8.0 on PuLP + HiGHS; custom double-standard model in OR-Tools/PuLP; inputs are demand weights, candidate sites and the travel matrix | Fleet-size slider; existing vs optimised A/B split view. **Any example percentage (e.g. 62% → 76% → 84%) is illustrative only until computed** |
| **3. First Responder Intelligence** | High-risk segments with no patrol station, Rakshak volunteer, crash rescue vehicle or emergency point within a threshold | PostGIS distance/network time; Rakshak locations simulated (labelled) | Gap list; grounded in the Kerala finding that 2% of responders were trained (E21) |
| **4. Hospital Suitability Intelligence** | For each segment, three destinations: nearest hospital, nearest emergency-capable, nearest appropriately equipped trauma facility, and the time penalty between them | Capability profiles (claimed vs verified flags); simulated availability | Three-colour comparison per segment; "suitability gap" heat |
| **5. Incident Simulation and Emergency Routing** | Click anywhere to simulate a crash: resources, ambulance ETA, suitable facility, route, time to hospital, delays | Same ranking code as live ops (shared package) | Map click → result panel; can promote to a live demo incident |
| **6. What-if Planning** | Add an ambulance, responder station or trauma facility; simulate a road closure (Valhalla `exclude_polygons`), a traffic surge (raise the multiplier) or a unit unavailable | Recompute the matrix/coverage, run the optimiser, run SimPy (1,000 seeded replications) | Before/after: coverage change, population and highway km gaining access, change in time to hospital, remaining gaps, a prioritised plan with assumptions. **No lives-saved claims** |
| **Predictive demand** | Crash/emergency demand by segment × time window | XGBoost `count:poisson` on a labelled **synthetic** dataset against a historical-mean baseline; SHAP explanations | H3 hex layer; model card that states SYNTHETIC |
| **Planning Assistant** | Answers questions like "Which stretches have the worst coverage, and what if we move two ambulances?" | Tool calls to the computed results; must cite tool outputs and state assumptions | Chat panel beside the map |
| **Performance analytics** | Distributions of the NAS intervals from incidents (demo plus simulated) | SQL | Charts; scene, hospital and definitive-care times shown **separately** |

### 7.7 Destination logic under Odisha's no-transfer rule

Odisha allows 108 to take crash victims to empanelled private hospitals but bars onward transfer after stabilisation (E27). NAS asks for "a functional facility where they can receive definitive care" (E11). Together these make the first destination effectively final. The ranking is deterministic, explainable and editable:

1. **Capability gate.** The required capability comes from triage. P1/P2 with suspected major trauma (unconscious, breathing problem, severe bleeding, trapped, high-energy mechanism) requires a facility tagged definitive trauma or an equivalent capability set (24×7 ED + OT + ICU, and CT where head injury is suspected). P3/P4 requires an emergency-capable facility. The mapping table lives in config, is shown in the UI as **"assumptions — to be validated by clinicians"**, and is not a clinical protocol.
2. **Empanelment and designation.** Within the facilities that pass the gate, prefer PM-JAY/BSKY-empanelled and PM-RAHAT-designated facilities. In the PoC these flags come from the list dates shown in §14; they are not live.
3. **ETA.** Use the Valhalla ETA × multiplier, with freshness of status as a tiebreak and penalty.
4. **Trade-off guard.** If the capable facility's ETA exceeds the nearest emergency-capable facility's by more than a configurable Δ (default shown as an editable assumption), the system **does not choose silently**. It flags "time vs capability trade-off", shows both options and leaves the choice to the dispatcher, with the no-transfer warning.
5. **Contact.** The Hospital Agent contacts the top two in parallel. The first recorded Accept becomes the proposed destination, which the dispatcher confirms.

The pitch line is: *"Under Odisha's rule, the first hospital is the last hospital. RescueGrid makes that first choice informed, visible and confirmed."*

### 7.8 NHAI 10-minute SLA and NAS/ERSS timing

For incidents on NH segments with a unit within 10 km, a 10-minute timer starts at ticket acceptance (the unit's acknowledgement) and ends at on-scene. A breach is flagged red (E26). Every incident stores NAS dispatch time, chute time, response time, time on scene, transport time and return time ([NAS p.31](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)). It also stores the ERSS call-taker, dispatcher and ERU response times (E16). These intervals feed the KPI strip and the planning analytics.

---

## 8. Architecture: a local monorepo with push everywhere

### 8.1 Monorepo layout (pnpm + Turborepo)

```
rescuegrid/
  apps/
    web/                 Next.js (App Router, TS): /story /sos /sos/lite /ops /hospital /plan /sim/*
      app/api/...        Route handlers: incidents, sms/inbound, voice/tools, geo proxy, test seed
      e2e/               Playwright multi-actor specs
      tests/unit/        Vitest + Testing Library
    mobile/              Expo SDK 58 dev build: Raksha Setu (Expo Router)
      .maestro/          crash_alert_cancel.yaml, crash_alert_escalate.yaml, sos_manual.yaml,
                         bystander_report.yaml, offline_sms_fallback.yaml
  services/
    voice/               Python 3.12 + uv: Pipecat bot (SmallWebRTC), EdgeTTSService, Flows,
                         takeover gate, ClaimGuard filter, tool bridge → web API
    agents/              Node worker: LangGraph.js incidentGraph + Postgres checkpointer, pg-boss timers
    geo/                 FastAPI: Valhalla proxy + multipliers, matrices, spopt/OR-Tools, SimPy, XGBoost, SHAP
    realtime/            Node Socket.IO: LISTEN/NOTIFY fan-out, rooms
    sms-mock/            Tiny HTTP service emitting capcom6-format `sms:received` webhooks (labelled SIMULATED)
  packages/
    db/                  Drizzle schema + SQL migrations (PostGIS, h3, pg_trgm, triggers)
    contracts/           Zod schemas (Incident, IncidentPatch, DispatchProposal, HospitalOffer,
                         TimelineEvent, SmsSos) → JSON Schema (Groq strict) + OpenAPI
    detector/            Pure-TS crash detector + crashModel.ts (m2cgen) + replay CLI
    ranking/             Pure-TS dispatch & destination ranking + triage rules + ClaimGuard (shared by
                         agents, web sim, tests)
    ui/                  Shared tokens (CSS variables), icons, severity/status components
    i18n/                en / hi / or strings, approved-instruction library
  ml/                    synth.py, train_demand.py, train_crash_clf.py (→ m2cgen), model cards
  sim/                   ems.py SimPy model
  data/
    osm/                 ganjam.osm.pbf (clipped), overpass cache GeoJSON
    seed/                facilities.geojson, police_fire.geojson, corridors.geojson, places.csv,
                         ambulances_sim.json, rakshak_sim.json, scenarios/*.json
    rides/               labelled sensor CSVs
    tiles/               odisha.pmtiles
  evals/
    promptfoo/           promptfooconfig.yaml, golden transcripts (EN/HI/Hinglish/OD-proxy + noisy)
    voice/               synthetic call corpus + noise-mixing scripts
  load/k6/               incident_burst.js, ws_fanout.js
  decks/                 build.ts (PptxGenJS): idea_submission.pptx, pitch.pptx; assets/
  video/                 Remotion project
  docs/                  results.md (generated), architecture.md, data-sources.md, model-cards/
  docker-compose.yml  docker-compose.test.yml  Makefile/justfile  .env.example
```

### 8.2 Services: what runs where (all local)

| Service | Image or runtime | Port | Notes |
|---|---|---|---|
| `db` | `postgis/postgis:17-3.5` (PostgreSQL 17, PostGIS 3.5.2; h3/h3_postgis from h3-pg main branch) | 5432 | Init SQL enables postgis, h3, h3_postgis, pg_trgm. You asked for a "local PostgreSQL server", and this container counts as one. A native Windows Postgres install with PostGIS works too, with the same migrations ([docker-postgis](https://github.com/postgis/docker-postgis)) |
| `valhalla` | `ghcr.io/valhalla/valhalla-scripted:latest` (pin a tag at build) | 8002 | Builds tiles from `custom_files/ganjam.osm.pbf`; set `server_threads` low if the build is OOM-killed ([Valhalla docker](https://github.com/valhalla/valhalla/blob/master/docker/README.md)) |
| `martin` | `ghcr.io/maplibre/martin` (1.13.0 seen) | 3001 | Serves PostGIS function tiles (`coverage_segments`) and `odisha.pmtiles` for the offline basemap ([Martin](https://docs.rs/crate/martin/1.13.0/source/README.md)) |
| `geo` | `./services/geo` (FastAPI/uvicorn) | 8000 | Optimisation, SimPy, ML, matrix caching |
| `realtime` | `./services/realtime` (Socket.IO) | 4000 | LISTEN/NOTIFY → rooms |
| `agents` | `./services/agents` (Node) | — | LangGraph worker + pg-boss |
| `sms-mock` | `./services/sms-mock` | 8090 | Emits the same JSON as the real gateway |
| `web` | `pnpm dev`, **native on Windows** for hot reload | 3000 | |
| `voice` | `uv run bot.py`, **native on Windows** | 7860 | Docker Desktop NAT breaks aiortc ICE, so run natively ([Pipecat SmallWebRTC](https://docs.pipecat.ai/server/services/transport/small-webrtc)) |
| `mobile` | Expo dev build on a physical Android phone | 8081 | `adb reverse` for 8081/3000/7860/4000, or same Wi-Fi with the LAN IP |
| Real SMS gateway | Android phone running capcom6/android-sms-gateway (local server mode) | 8080 on phone | Webhook → `http(s)://<laptop>:3000/api/sms/inbound` ([SMS Gateway](https://github.com/capcom6/android-sms-gateway)) |

**Decision: no Nominatim.** Geocoding uses a `places` table loaded from OSM `place=*`/`amenity=*` nodes plus manual corridor landmarks, with `pg_trgm` fuzzy search and an alias column for Odia and transliterated names. This avoids a heavy import, and Nominatim's container needs large memory and shm. **Decision: no LiveKit server.** Pipecat SmallWebRTC is peer-to-peer and needs no media server on a LAN.

### 8.3 Data model outline (Drizzle + raw SQL for geometry)

| Table | Key columns | Notes |
|---|---|---|
| `incidents` | `id` ULID PK (client-generated), `status`, `severity` (P1–P4), `source_channel`, `channels[]`, `location` geometry(Point,4326), `location_confidence_m`, `location_method`, `seg_id`, `chainage_m`, `road_ref`, `direction`, `digipin`, `victims_count`, `caller_role`, `language`, `triage` jsonb, `edar_victim_id`, `tms_patient_id`, `last_seen_at`, `current_mode` (LIVE_VOICE/PTT/SMS/112_HANDOFF/OFFLINE), `is_simulated`, timestamps | Upsert `ON CONFLICT (id) DO UPDATE` merges channels |
| `incident_events` | `id` bigserial, `incident_id`, `ts`, `actor_type` (ai/human/system/device), `actor_id`, `agent`, `type`, `payload` jsonb | **Append-only** (trigger blocks UPDATE/DELETE); a trigger calls `pg_notify('incident_events', …)` |
| `action_requests` | `id` ULID, `incident_id`, `kind` (dispatch/hospital_prealert/police_notify/erss_push/edar_packet/sms_out), `target_type`, `target_id`, `status`, `proposed_by`, `approved_by`, `approved_at`, `sent_at`, `delivered_at`, `ack_at`, `responded_at`, `timeout_at`, `responder_name`, `reason_code`, `payload` | The closed-loop state machine (§8.5) |
| `approvals` | `id`, `action_request_id`, `operator_id`, `decision`, `edited_payload`, `reason`, `ts` | Every human decision |
| `call_sessions` | `id`, `incident_id`, `transport`, `started_at`, `ended_at`, `ai_muted`, `operator_id`, `metrics` jsonb (TTFB per service) | One per voice leg |
| `utterances` | `call_session_id`, `speaker` (caller/agent/operator), `text_orig`, `text_en`, `lang`, `ts`, `stt_model` | Transcript |
| `channel_messages` | `id`, `incident_id`, `channel` (sms/ptt/web/erss), `direction`, `raw`, `parsed` jsonb, `dedupe_key`, `received_at` | SMS and PTT payloads |
| `facilities` | `id`, `name`, `kind` (MCH/DHH/SDH/CHC/PHC/private), `geom`, `osm_id`, `hfr_id`, `emergency`, `trauma_level_claimed`, `trauma_verified`, `capabilities` jsonb, `pmjay`, `bsky`, `pmrahat_designated`, `source`, `source_date`, `data_status` (real/unverified/simulated) | Real coordinates; capabilities labelled |
| `facility_status` | `facility_id`, `ed_beds_free`, `icu_free`, `ct_up`, `surgeon_on_call`, `updated_at`, `updated_by`, `is_simulated` | Freshness badge |
| `ambulances`, `ambulance_bases` | `call_sign`, `type` ALS/BLS, `status`, `geom`, `last_seen_at`, `base_id`, `is_simulated` | All simulated |
| `responders` | `kind` (police/fire/patrol/rakshak/crane), `geom`, `is_simulated` | Police and fire coordinates are real OSM; Rakshak is simulated |
| `road_segments` | `seg_id`, `corridor`, `road_ref`, `geom` (4326 + 32645), `chainage_start_m`, `chainage_end_m`, `h3_r8`, `road_class`, `curvature`, `ghat` | 500 m cut |
| `km_markers` | `road_ref`, `km`, `geom`, `derived` | Derived chainage, labelled simulated |
| `places` | `name`, `aliases[]`, `kind`, `geom`; trigram index | Gazetteer |
| `travel_time_matrix` | `origin_id`, `dest_id`, `scenario_id`, `seconds` | Cached Valhalla matrices |
| `scenarios`, `coverage_results`, `optimisation_runs`, `sim_runs` | Params and results jsonb | Module 1/2/6 outputs |
| `demand_predictions`, `crash_history_synth` | `seg_id`, `hour_bucket`, `lambda`, `model_version`, `is_synthetic` | SYNTHETIC |
| `devices` | `device_id` (random), `last_seen_at`, `last_location`, `mode`, `app_version` | No personal identity |
| `approved_instructions` | `id`, `lang`, `text`, `source`, `version`, `audio_path` | The LLM may select IDs only |
| `triage_rule_firings` | `incident_id`, `rule_id`, `inputs`, `output`, `ts` | Explainability |
| `audit_events` | `id`, `ts`, `actor` (ai/human/system), `agent`, `model`, `prompt_hash`, `input`, `output`, `latency_ms`, `approval_id` | **Insert-only** |
| Better Auth tables | users, sessions, organizations, roles | RBAC |
| `pgboss.*` | Job tables | Timers and jobs |

### 8.4 Incident lifecycle

```
NEW ─► INTAKE ─► TRIAGED ─► DISPATCH_PROPOSED ─► DISPATCH_APPROVED ─► UNIT_ACKNOWLEDGED
                     │                                                       │
                     └─► (parallel) HOSPITAL_CONTACTING ─► HOSPITAL_ACCEPTED ─┤
                                                                             ▼
                          ON_SCENE ─► TRANSPORTING ─► HANDOVER ─► CLOSED (operator only)
Side states: CANCELLED_BY_USER ("I'm OK"), DUPLICATE_MERGED, ESCALATED_TO_HUMAN,
             HANDED_TO_112, STALE (no device contact past threshold)
```

### 8.5 The closed-loop acknowledgement state machine (the novelty, made concrete)

Every `action_request` moves through these states:

```
proposed → approved | rejected
approved → sent → delivered → acknowledged → accepted | declined | timed_out
timed_out | declined → escalated (next target)   ;   any → cancelled (incident closed/merged)
```

| Rule | Description |
|---|---|
| Timeout per kind | Configured per kind, for example a hospital pre-alert at 90 s and a unit acknowledgement at 60 s. Implemented with pg-boss jobs that resume the graph with `{timeout:true}` |
| Named responder | `accepted` requires `responder_name` and is recorded via a button press or an operator-entered verbal confirmation. A voice "yes" alone is never enough |
| No claim before acknowledgement | The caller is told nothing until the state reaches `acknowledged`/`accepted` (ClaimGuard) |
| Independence | Dispatch and hospital actions are independent; a hospital timeout never blocks dispatch |

### 8.6 ULID idempotency across channels

The client (app or web) generates a **ULID when an SOS starts**. Every channel carries it: the HTTP POST, the WebRTC session, push-to-talk uploads, the SMS body (first 10 characters) and later outbox syncs. The server upserts on the ULID and appends each channel's event to the same timeline. If a 112 call or a separate bystander report arrives without the ULID, a spatial-temporal duplicate detector proposes a merge for the operator to confirm (within a few hundred metres and minutes; thresholds configurable).

### 8.7 The Pipecat ↔ LangGraph.js split

**Pipecat owns the live conversation. LangGraph.js owns coordination.** The voice loop must stay under about 1.5–2 s and support barge-in, so it cannot wait on a multi-agent graph ([note 07 reasoning, Pipecat docs](https://docs.pipecat.ai/guides/learn/speech-input)).

| Direction | Mechanism |
|---|---|
| Pipecat → system | Function calls from Flows nodes: `create_incident`, `update_incident(fields)`, `get_incident_status`, `request_human`. Each is an idempotent HTTP POST to `apps/web/api/voice/tools/*`, keyed by `incident_id`, and returns `{ok:true}` immediately. The API writes `incident_events`, and the agents worker picks them up |
| LangGraph → caller | Status changes POST to the bot's control endpoint (`/control/{session}`), which queues a `TTSSpeakFrame` built from an approved template (e.g. "An ambulance has been assigned"). The LLM does not generate these lines |
| Transcripts | Pipecat RTVI transcription events → web API → `utterances` → the Ops live panel |
| Takeover | Ops "Take over" → web API → bot control `ai_muted=true` (§10.5) |

### 8.8 The `incidentGraph` (LangGraph.js, one thread per incident ULID)

```
START
 └─► intake         (voice/web/SMS events; gpt-oss-120b strict-JSON → IncidentPatch; Zod re-parse)
      └─► normalize (Location Agent: gazetteer + km-marker linear referencing + GPS → location+confidence;
                     TriageRules.ts → P1–P4 + rule IDs)
           ├─► dispatchPlanner ─► interrupt("approve_dispatch") ─► dispatchExecute (sim 108 adapter) ─► await ack
           ├─► hospitalCoordinator ─► contact top-2 (portal push) ─► await responses | timeout → escalate #3
           ├─► safetyEscalation (watchdog: missing fields, conflicts, failed contacts, low confidence)
           ├─► erssPush (outbound push webhook on create/update — simulated receiver)
           └─► documentation (append-only timeline; LLM summary only at milestones)
      join ─► handover (interrupt("confirm_handover") from hospital portal) ─► close (interrupt("operator_close")) ─► END
```

Implementation rules from the LangGraph.js docs ([interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)):
- Use a durable Postgres checkpointer.
- A node restarts from the top on resume, so side effects must sit after `interrupt()` or be idempotent.
- Never wrap `interrupt()` in try/catch.
- Keep the order of interrupts stable.
- Parallel interrupts can be resumed with a map from interrupt ID to value.
- Stream with `streamMode: ["updates","messages"]`.
- Long waits are interrupts resumed by webhooks; they are never held in memory.

### 8.9 Realtime push

1. Every state change inserts an `incident_events` row.
2. A trigger calls `pg_notify`.
3. `services/realtime` (Socket.IO) listens and fans out to rooms: `ops`, `hospital:{id}`, `unit:{id}`, `incident:{ulid}` (for the app and web caller) and `plan`.
4. The RN app uses the built-in WebSocket.

SSE is used only for long job progress (SimPy, optimiser). This matches the ERSS 2.0 push-not-poll guidance (E15). The outbound ERSS adapter is a push webhook producer.

---

## 9. The AI layer: Groq for language, deterministic code for safety

### 9.1 What Groq offers in December 2026

Groq's production catalogue is small. The production models are:
- `llama-3.1-8b-instant`;
- `llama-3.3-70b-versatile`;
- **`openai/gpt-oss-120b`** (≈500 tok/s, 131k context);
- **`openai/gpt-oss-20b`** (≈1,000 tok/s);
- **`whisper-large-v3`** (10.3% WER, $0.111/hr, transcription and translation);
- **`whisper-large-v3-turbo`** (12% WER, $0.04/hr).

Preview models include `qwen/qwen3.8-27b`, `meta-models/muse-spark-open`, `minimaxai/minimax-m2.7`, `openai/gpt-oss-safeguard-20b` and `meta-llama/llama-prompt-guard-2-22m`/`86m`. Groq says preview models "may be discontinued at short notice". Groq TTS is English and Saudi Arabic Orpheus only, with no Hindi or Odia ([Groq Models](https://console.groq.com/docs/models); [Groq STT](https://console.groq.com/docs/speech-to-text); [Groq TTS](https://console.groq.com/docs/text-to-speech)).

Five constraints shape the design:
- **Strict JSON-schema decoding** works only on gpt-oss-20b/120b, qwen3.8 and muse-spark. Every property must be in `required`, with `additionalProperties:false` and nullable unions for optional fields. **Structured outputs cannot be combined with streaming or tools** ([Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)).
- **Parallel tool calls** are *not* supported on gpt-oss. Arguments arrive as a JSON string ([Groq Tool Use](https://console.groq.com/docs/tool-use)).
- **Whisper:** `language` takes ISO-639-1 codes; `prompt` (≤224 tokens) guides spelling; **each request is billed for at least 10 s**; `verbose_json` gives timestamps.
- **Base limits** are labelled "Developer plan": about **10 RPM / 100 RPD / 8K TPM / 200K TPD** per gpt-oss model. Whisper has 10 RPM / 100 RPD with **1,800 audio-s/hour and 7,200 audio-s/day**. Limits apply per organisation; cached tokens do not count ([Groq Rate Limits](https://console.groq.com/docs/rate-limits)). The page also has a Free Plan tab, so check your actual limits at `/settings/limits`.
- **Language quality:** you report that gpt-oss handles Hindi and Hinglish well. No Groq-published per-language Whisper WER exists for Hindi or Odia, and Odia is low-resource for Whisper.

### 9.2 Model routing

| Job | Model | Mode | Why |
|---|---|---|---|
| Live conversational turn (Pipecat Flows) | `openai/gpt-oss-20b`, `reasoning_effort="low"` | Streaming text + tool calls (non-strict) | Lowest first-token latency; Pipecat's `GroqLLMService` defaults to 120b, so override it ([Pipecat Groq LLM](https://docs.pipecat.ai/server/services/llm/groq)) |
| Incident extraction (`IncidentPatch`) | `openai/gpt-oss-120b` | **Strict JSON schema**, not streamed | Schema guaranteed; Zod re-parse anyway |
| Location slot extraction | `openai/gpt-oss-20b` | Strict JSON | Small schema |
| Pre-arrival summary, milestone summaries, takeover summary | `openai/gpt-oss-120b` | Text, templated prompt | Quality |
| Planning Assistant | `openai/gpt-oss-120b` | Tools (sequential) | Must cite tool output |
| Free-text screening (SMS/web text) | `meta-llama/llama-prompt-guard-2-86m` | Classifier | Prompt-injection and abuse screen (preview, so wrap it in a fallback) |
| STT | `whisper-large-v3` | Segmented, `language="hi"` or `"en"`, `prompt` seeded with corridor names | Groq recommends v3 for error-sensitive use; Pipecat defaults to turbo, so override it ([Pipecat Groq STT](https://docs.pipecat.ai/server/services/stt/groq)) |
| Fallback LLM | `qwen/qwen3.8-27b` (preview) or `llama-3.3-70b-versatile` | Same contracts | Separate rate-limit bucket |

### 9.3 Groq rate-limit strategy

One 3-minute call could use 15–30 LLM calls plus 15–30 Whisper requests. At the 10 s minimum billing, 30 Whisper requests consume about 300 of the 1,800 audio-seconds per hour. The strategy:

| Tactic | Detail |
|---|---|
| Spend the LLM only on language | (a) the conversational reply, (b) one strict extraction per caller turn, or better, debounced to every 2 turns, and (c) summaries at milestones. Everything else is deterministic TypeScript: triage, ranking, timers, km-stone parsing |
| Spread across buckets | 20b for turns, 120b for extraction and summaries, qwen/llama as fallback. Each model has its own limits |
| Token budgets | Short system prompts. Flows `context_strategy` resets per node, so history does not grow. Cap `max_tokens` |
| Cache | Hash prompt+input → response cache in Postgres for the demo-seed scenarios and eval reruns |
| Back-pressure | A client-side token bucket per model mirrors the documented RPM. On 429, the voice agent plays a cached "one moment" phrase and retries once, then escalates to a human |
| Evals | Run overnight with caching. Whisper evals are limited by 7,200 audio-s/day, which is roughly 720 utterances at the 10 s minimum |
| Key | **Get a paid Developer key before the demo and judging.** The demo must not die on RPD |

### 9.4 Guardrails

1. **`TriageRules.ts`.** A pure function over `{conscious, breathing, severeBleeding, trapped, victimsCount, fire, trafficHazard, mechanism}` that outputs P1–P4 plus rule IDs. It uses a START/SALT-style structure, for example "not breathing → P1" and "cannot walk → at least P2". It is shown as "Rule T3 fired". **Check it against the primary START/SALT and WHO Basic Emergency Care documents before claiming protocol alignment.** Those primary sources were not fetched in this research, and the rule set must be labelled "protocol-inspired, pending clinical review".
2. **Approved instruction library (`approved_instructions`).** ID, language (en/hi/or), text, source, version and pre-rendered audio. The LLM can only output instruction IDs. Core entries:
   - call 112;
   - stay on the line;
   - do not move the injured person unless there is fire or traffic danger;
   - do not remove the helmet;
   - press on heavy bleeding with a cloth;
   - keep the area safe and switch on hazard lights;
   - your legal protection as a Good Samaritan (s.134A).
3. **ClaimGuard.** A deterministic filter that runs **before TTS** (a Pipecat text filter or processor) and before any web or SMS reply. It blocks status claims ("ambulance is on the way", "hospital accepted", "arriving in N minutes") unless the incident state has `dispatch.status ∈ {acknowledged, …}` or `hospital.status = accepted` with `confirmedBy`. Approved status phrases are templated from state. It also blocks medical-advice patterns outside the library. The target is an **unsupported-claim rate of 0**, enforced by tests.
4. **Schema discipline.** Zod schemas in `packages/contracts` are converted with `zod-to-json-schema` into Groq strict schemas. Every output is re-parsed with Zod; on failure the call is retried once, then falls back to the scripted yes/no flow.
5. **Prompt-injection screening** for bystander free text (Prompt Guard 2). SMS text is parsed only by regex. Text never reaches tools directly.
6. **Fallbacks.** If the LLM or STT fails, the agent switches to a scripted yes/no button and DTMF-like flow with a prominent "Call 112". If the TTS fails, it plays cached audio. If a hospital never responds, dispatch proceeds anyway.
7. **Audit log.** Every AI call writes `audit_events`: actor, agent, model, prompt hash, input/output JSON, latency and approval ID. The table is insert-only.

### 9.5 Observability

Self-hosted Langfuse is heavy: ClickHouse needs at least 2 CPU / 8 GiB, plus Redis and Postgres, and Compose is "for local use" ([Langfuse checklist](https://langfuse.com/resources/engineering/self-hosted-langfuse-production-checklist)). **Decision:** log traces to `audit_events`, and Pipecat metrics (`enable_metrics=True`, TTFB per service) to `call_sessions.metrics`. An Ops "AI Trace" view, built on the shadcn Trace component, reads them. This keeps the laptop footprint small.

---

## 10. The real-time voice pipeline: call RescueGrid, get an agent, get a human when it matters

### 10.1 The experience

"Instead of calling 112 and waiting, you call RescueGrid and talk to an AI agent, with a human fallback." The caller taps **Call RescueGrid** in Raksha Setu or on `/sos`. The agent:
1. Answers in under 2 s.
2. Asks the caller's language (Hindi / English / ଓଡ଼ିଆ).
3. Establishes whether the caller is the victim or a bystander.
4. Gets the location (GPS first, then km stone or landmark) and confirms it.
5. Asks yes/no triage questions.
6. Gives approved instructions.
7. Reads back only confirmed status.

A human operator sees the live transcript and the incident card. They can take over by text at once, or join the audio. In a pilot, the same bot can sit behind a phone number (§10.6).

This is positioned as **an AI first-response and overflow layer that feeds 112/ERSS**, not a 112 replacement. ERSS 2.0 already plans multi-channel intake, so the differentiation is the coordination behind the call.

### 10.2 Versions and building blocks

| Component | Choice | Evidence |
|---|---|---|
| Framework | **Pipecat v1.19.0** (18 Dec 2026, Latest); pin `pipecat-ai[groq,webrtc,silero]~=1.19`. BSD-2 licence | [Pipecat releases](https://github.com/pipecat-ai/pipecat/releases); [Rework](https://resources.rework.com/tools/ai-data-infra/livekit-vs-pipecat) |
| VAD | Silero, local CPU, <1 ms per 30 ms chunk; `VADParams(start_secs=0.2, stop_secs=0.2)`; attached to the **user aggregator** (`LLMUserAggregatorParams(vad_analyzer=…)`) | [Pipecat speech input](https://docs.pipecat.ai/guides/learn/speech-input) |
| Turn end | `TurnAnalyzerUserTurnStopStrategy(LocalSmartTurnAnalyzerV3())` (≈8M params, 23 languages); barge-in enabled by default | Same |
| STT | `GroqSTTService` (segmented, final-only; default turbo, so set `whisper-large-v3`). Set the language via `settings=GroqSTTService.Settings(language=…)`; `language=None` errors | [Pipecat Groq STT](https://docs.pipecat.ai/server/services/stt/groq) |
| LLM | `GroqLLMService` (OpenAI-compatible; function calling). Set the model via `settings=GroqLLMService.Settings(...)` (the constructor `model=` is deprecated). `reasoning_effort` low/medium/high; change mid-call with `LLMUpdateSettingsFrame` | [Pipecat Groq LLM](https://docs.pipecat.ai/server/services/llm/groq) |
| Conversation structure | **Pipecat Flows, now inside core** (`from pipecat.flows import FlowManager, NodeConfig, …`); the standalone `pipecat-ai-flows` is frozen | [pipecat-flows README](https://github.com/pipecat-ai/pipecat-flows); [Flows guide](https://docs.pipecat.ai/guides/features/pipecat-flows) |
| TTS | **Custom `EdgeTTSService(TTSService)`** over `edge-tts` 7.4.2 (30 Nov 2026; LGPL-3.0-only AND MIT; MP3 output; no custom SSML) | [PyPI edge-tts](https://pypi.org/project/edge-tts/); [rany2/edge-tts](https://github.com/rany2/edge-tts) |
| Transport, web | `SmallWebRTCTransport` (P2P, no media server; no STUN/TURN on the same LAN); browser package `@pipecat-ai/small-webrtc-transport` (1.10.4 seen) | [SmallWebRTC](https://docs.pipecat.ai/server/services/transport/small-webrtc); [jsDelivr](https://cdn.jsdelivr.net/npm/@pipecat-ai/small-webrtc-transport@1.10.4/README.md) |
| Transport, mobile | `@pipecat-ai/react-native-small-webrtc-transport` (`RNSmallWebRTCTransport`; Android minSdk ≥24; dev client + config plugin). Versions 1.8.0 vs 1.4.1 conflict, so check `npm view` | [RN docs](https://docs.pipecat.ai/client/react-native/transports/small-webrtc); [jsDelivr](https://cdn.jsdelivr.net/npm/@pipecat-ai/react-native-small-webrtc-transport@1.8.0/README.md) |
| Client protocol | RTVI events (`user-transcription`, `bot-transcription`, bot speaking state) via `@pipecat-ai/client-js` (plus `client-react` and Voice UI Kit as seen in the examples) | [RN client](https://docs.pipecat.ai/client/react-native/introduction); [pipecat-examples](https://github.com/pipecat-ai/pipecat-examples) |

### 10.3 Pipeline sketch (Python; check the names against 1.19, marked UNVERIFIED where noted)

```python
# services/voice/bot.py  (sketch — verify class/param names against pipecat 1.19 docs)
stt = GroqSTTService(api_key=GROQ_KEY,
        settings=GroqSTTService.Settings(model="whisper-large-v3", language=Language.HI))
llm = GroqLLMService(api_key=GROQ_KEY,
        settings=GroqLLMService.Settings(model="openai/gpt-oss-20b", reasoning_effort="low"))
tts = EdgeTTSService(voice="hi-IN-SwaraNeural")          # switched per caller language
vad = SileroVADAnalyzer(params=VADParams(start_secs=0.2, stop_secs=0.2))
context = LLMContext(); agg = LLMContextAggregatorPair(context,
        user_params=LLMUserAggregatorParams(vad_analyzer=vad))   # UNVERIFIED exact names
pipeline = Pipeline([
    transport.input(), stt, agg.user(),
    TakeoverGate(session),        # custom FrameProcessor: drops LLM-bound frames when ai_muted
    llm,
    ClaimGuardFilter(session),    # blocks unconfirmed status/medical claims before TTS
    tts, transport.output(), agg.assistant(),
])
task = PipelineTask(pipeline, params=PipelineParams(enable_metrics=True))
flow = FlowManager(task=task, llm=llm, context_aggregator=agg)   # Flows in core since 1.5.0
```

**Flows graph (nodes and the tools each may call):**

| Node | Purpose | Tools |
|---|---|---|
| `greet_language` | Cached greeting; "Hindi, English, ya Odia?"; picks the STT language and TTS voice | `set_language` |
| `role` | Victim or bystander; is the caller safe from traffic? | `update_incident` |
| `location` | Use GPS if the app shared it; else road/km/landmark/direction; read back and confirm; ask one carriageway question if ambiguous | `update_incident`, `get_location_candidates` |
| `triage` | Yes/no questions: conscious? breathing? heavy bleeding? trapped? how many? fire or traffic danger? | `update_incident` |
| `instructions` | Speak approved instruction IDs only (pre-rendered audio preferred) | `get_instructions` |
| `status_loop` | Stay on the line; speak templated confirmed status pushed from LangGraph | `get_incident_status` |
| `human` | Muted AI; operator speaks (text or audio); STT continues | — |

All nodes can call `request_human`. The Flows API details (`NodeConfig` fields, `ContextStrategy.RESET_WITH_SUMMARY`, the built-in `tts_say`/`end_conversation` actions) come from the 0.0.x API and are **UNVERIFIED against 1.19**; check them in the [Flows API reference](https://docs.pipecat.ai/api-reference/pipecat-flows/overview.md).

### 10.4 The Edge TTS custom service

There is no built-in Pipecat Edge TTS service, so subclass `TTSService` and implement `async def run_tts(self, text, context_id)` ([TTSService source](https://reference-server.pipecat.ai/en/latest/_modules/pipecat/services/tts_service.html); [Pipecat TTS guide](https://docs.pipecat.ai/guides/learn/text-to-speech)). The in-tree Piper service is the template. It passes `push_start_frame=True, push_stop_frames=True` and streams through `_stream_audio_frames_from_iterator(…, strip_wav_header=True, context_id=…)` ([Piper source](https://reference-server.pipecat.ai/en/latest/_modules/pipecat/services/piper/tts.html)).

```python
class EdgeTTSService(TTSService):          # sketch; verify helper names against 1.19
    def __init__(self, voice="hi-IN-SwaraNeural", rate="+0%", **kw):
        super().__init__(push_start_frame=True, push_stop_frames=True, **kw)
        self._voice, self._rate = voice, rate
    async def run_tts(self, text, context_id):
        try:
            buf = bytearray()
            async with asyncio.timeout(3.0):                       # per-sentence timeout
                async for ch in edge_tts.Communicate(text, self._voice, rate=self._rate).stream():
                    if ch["type"] == "audio": buf += ch["data"]
            await self.stop_ttfb_metrics()
            c = av.open(io.BytesIO(bytes(buf)))                    # MP3 → PCM s16 mono
            rs = av.AudioResampler(format="s16", layout="mono", rate=self.sample_rate)
            for f in c.decode(audio=0):
                for r in rs.resample(f):
                    yield TTSAudioRawFrame(r.to_ndarray().tobytes(), self.sample_rate, 1, context_id=context_id)
        except Exception as e:
            async for fr in play_cached_phrase(text, context_id): yield fr   # fallback
            yield ErrorFrame(f"edge-tts: {e}"); yield TTSStoppedFrame(context_id=context_id)
```

Design notes:

| Topic | Decision |
|---|---|
| Buffering | Buffer one sentence, then decode. The base class aggregates by sentence, so the added latency is about one sentence; progressive MP3 decoding is not needed for a PoC |
| Voices | `hi-IN-SwaraNeural` / `hi-IN-MadhurNeural` for Hindi and Hinglish; ask gpt-oss to reply in Devanagari for Hindi. `en-IN-NeerjaNeural` / `PrabhatNeural` for English. Roman-script Hinglish reads acceptably on en-IN voices ([voice list](https://github.com/FoloToy/folotoy-server-self-hosting/wiki/Edge%E2%80%90TTS%E2%80%90Voices)) |
| Cached phrases | Generated at build time with edge-tts in en, hi and (if available) or: the greeting, "stay on the line", "connecting you to an operator", "help is being arranged", every approved instruction, and "one moment" |
| Licensing and reliability | edge-tts calls an undocumented Microsoft consumer endpoint with no SLA, which has broken when Microsoft changed tokens. README: "not for production; use a contracted TTS service in a pilot" |

### 10.5 Human fallback and takeover

Pipecat has no built-in "operator joins" feature for SmallWebRTC. Its documented warm transfer uses Daily PSTN dial-out with the bot as the bridge ([Pipecat Daily PSTN](https://docs.pipecat.ai/guides/telephony/daily-pstn)). Deepgram's guidance is that the agent stays on the bridge until the human is ready, and offers a callback if nobody answers ([Deepgram](https://deepgram.com/learn/ai-voice-agent-human-handoffs-warm-transfer-calls)).

Escalation triggers are **rules, not LLM judgement**:
- the caller asks for "insaan/human/operator", or repeats themselves;
- two empty or unintelligible turns (`empty_user_turn`, v1.12+);
- a red-flag triage answer (not breathing, fire, trapped, multiple victims);
- location confidence still low after 2 attempts;
- more than N STT/LLM/TTS errors, or a 429 storm;
- more than 3 minutes without the core fields;
- Odia speech detected, or the caller chooses Odia;
- the operator presses Take over.

The takeover is built in two layers. Both are part of the build.

| Layer | How it works |
|---|---|
| **Text takeover (build first; robust)** | 1. The bot plays the cached "Connecting you to an operator, please stay on the line". 2. Ops shows the transcript plus a one-shot 120b summary (location, victims, injuries). 3. The operator clicks **Take over**, which sets `ai_muted=true`; `TakeoverGate` drops LLM-bound frames. 4. The operator types, and the bot speaks each line through `TTSSpeakFrame` in the caller's language voice. 5. STT keeps transcribing into the incident. 6. **Hand back** un-mutes the AI. |
| **Audio join (riskiest piece)** | The operator's browser connects as a **second SmallWebRTC peer** to the same session (`/api/offer?role=operator&session=<id>`). The bot relays caller audio to the operator and mixes operator audio into the caller output, while the AI stays muted and STT continues. This multi-peer relay is a custom audio-routing processor with **no open-source example found**. Timebox it, and keep the text takeover as the guaranteed path. |
| **Always available** | A `tel:112` button on every caller screen, plus a call-back request recorded in the incident. |

### 10.6 Telephony (pilot path, documented and not run locally)

A real phone number would use **Exotel → WebSocket → `ExotelFrameSerializer`** (8 kHz in and out; DTMF supported) ([serializer reference](https://reference-server.pipecat.ai/en/latest/api/pipecat.serializers.exotel.html); [exotel-chatbot example](https://github.com/pipecat-ai/pipecat-examples/tree/main/exotel-chatbot)). Pipecat added `SIPTransport` in v1.17 ([releases](https://github.com/pipecat-ai/pipecat/releases)). This needs a public URL and an Exotel account, so it breaks "local only" and is documented as the pilot integration.

TRAI's 2026 TCCCPR amendment brings "artificial voice calls" from automated platforms under the A2P framework ([TRAI PR 119/2026](https://www.trai.gov.in/sites/default/files/2026-09/PR_No119of2026.pdf)). Any **outbound** AI calls to hospitals in a pilot therefore need regulatory review. The PoC contacts hospitals through the portal (plus an optional voice leg within the local app) and never dials phones. Whether emergency coordination calls are exempt has not been verified.

### 10.7 Latency budget and risks

| Stage | Estimate (inferred, not measured) |
|---|---|
| VAD stop | 200 ms |
| Smart Turn | ~10–50 ms |
| Groq Whisper segment | ~200–500 ms |
| gpt-oss-20b first sentence | ~200–600 ms |
| Edge TTS first audio (network to Microsoft) | ~300–800 ms |
| **Mouth-to-ear total** | **~1.0–2.2 s** (acceptable for a PoC call) |

Measure it with Pipecat metrics, and put p50/p95 per stage in the README.

| Risk | Mitigation |
|---|---|
| **Odia (91.29% of Ganjam's first-language speakers; [Wikipedia/Census 2011](https://en.wikipedia.org/wiki/Ganjam_district))**. `or-IN` voices exist on Azure (SubhasiniNeural, [json2video](https://json2video.com/ai-voices/azure/voices/or-in-subhasinineural/)) but are **not confirmed in edge-tts's voice list**; Whisper Odia accuracy is unknown | Day 1: run `edge-tts --list-voices` and look for `or-IN`. If Odia voices exist, use them for cached prompts. If not, ship pre-recorded Odia prompts (greeting, instructions, "connecting you to an operator"). Odia callers go to **immediate human takeover** while the AI keeps transcribing for the record. The app UI and SMS are fully Odia. Say this honestly in the pitch: "AI voice in Hindi/English/Hinglish today; Odia speech through human takeover with Odia prompts; Odia ASR is the pilot's research item" |
| edge-tts endpoint breaks or throttles | 3 s per-sentence timeout → cached phrase → text-only mode for the operator |
| Groq 429 / RPD exhaustion | §9.3 strategy; paid key; fallback model; cached "one moment" |
| Docker NAT breaks WebRTC | Run the bot natively on Windows |
| Supply-chain risk in npm WebRTC packages (Socket.dev shows a general "Shai-Hulud" compromise-wave banner) | Pin exact versions; `npm audit`; lockfile review ([Socket.dev](https://socket.dev/npm/package/@pipecat-ai/react-native-small-webrtc-transport)) |
| Noisy roadside audio | Pipecat recommends an upstream noise filter rather than threshold tuning; evaluate at SNR 20/10/5 dB |

---

## 11. Low and no network: a ladder of modes, one incident ID

### 11.1 Why it is first-class

Odisha had **51,176 villages, of which 49,255 had mobile coverage and 48,490 had 4G**. That leaves **1,921 villages with no coverage** and about 2,686 without 4G ([OMMCOM](https://ommcomnews.com/odisha-news/1921-odisha-villages-still-off-the-mobile-grid-centre/)). A different reply gives 1,562 ([Statesman](https://www.thestatesman.com/business/1562-villages-in-odisha-have-no-access-to-mobile-internet-connectivity-mos-1503521511.html)). "Village covered" does not mean a highway ghat section has usable data; the Taptapani section is a ghat road. BIMSTEC's highlighted RoadSoS work was crash detection "even without network connectivity" ([IITM node](https://www.iitm.ac.in/hi/node/17946)).

### 11.2 The mode ladder

| Rung | When | What happens | Bandwidth |
|---|---|---|---|
| 1. **Real-time voice** | RTT < 400 ms and loss < 5% (from NetInfo + `/api/health` ping + WebRTC `getStats()`) | SmallWebRTC Opus mono, 20 ms frames, capped at **~16 kbps** with in-band FEC and DTX | Xiph: ~10 kb/s wideband, 16 kb/s fullband speech; keep 20 ms frames ([Opus settings](https://wiki.xiph.org/Opus_Recommended_Settings); [RFC 7587](https://www.rfc-editor.org/rfc/rfc7587)). Whether aiortc honours the SDP caps is **UNVERIFIED**; test it |
| 2. **Push-to-talk store-and-forward** | EDGE/2G, or the call drops twice | Record 5–15 s clips (Opus/AAC ~12–16 kbps, ~20–30 KB). Queue them in the outbox. Upload with exponential backoff. The server runs Whisper → gpt-oss and returns text plus a short TTS clip | ~20–30 KB per clip |
| 3. **Structured SMS** | No data | Prefilled ≤160-char GSM-7 SMS composer; **the user taps Send** (Play policy restricts silent SMS to default SMS apps) ([Play policy](https://support.google.com/googleplay/android-developer/answer/9047303)) | 1 SMS |
| 4. **Dial 112** | Always visible | `tel:112` intent | Voice network |
| Web `/sos/lite` | Weak browser connection | Server-rendered form, no map, no heavy JS, idempotent submit | A few KB |

### 11.3 The SOS SMS format (RG1)

```
RG1 <ULID-10> <lat5>,<lon5> <S0-S4> <flags> <hhmm> <DIGIPIN> <landmark≤40>
RG1 01JFZ8K2QX 19.31452,84.79403 S3 B1V2F0T1 1432 4P3-JK8-T5M7 NEAR ASKA BYPASS
```

| Field | Meaning |
|---|---|
| `RG1` | Format version |
| `ULID-10` | The first 10 characters of the client ULID. It is the dedupe key and links the SMS to the same incident as the POST and the call |
| `lat5,lon5` | Coordinates to 5 decimals (~1.1 m) |
| `S0–S4` | Severity |
| Flags | `B` breathing unknown/no, `V` victim count, `F` fire, `T` trapped |
| `hhmm` | Time |
| DIGIPIN | India Post grid code ([DIGIPIN](https://www.indiapost.gov.in/digipin)) |
| Landmark | Free text, 40 characters or fewer |

The core is about 70 characters. The server parses it with a strict regex, never an LLM, upserts on the ULID and sets `channel='sms'`.

### 11.4 SMS gateway: real and mock behind one contract

**Real:** an Android phone runs **capcom6/android-sms-gateway** (Apache-2.0, Android 6.0+) in Local mode, on port 8080 with basic auth ([repo](https://github.com/capcom6/android-sms-gateway)). It uses three calls:
- `POST /webhooks {"id","url","event":"sms:received"}` registers the inbound webhook;
- the payload arrives as `{id, webhookId, event, deviceId, payload:{messageId, sender, recipient, simNumber, message, receivedAt}}`;
- `POST /message {"textMessage":{"text":…},"phoneNumbers":[…]}` sends outbound SMS, such as confirmation to the sender or alerts to emergency contacts and responders.

The release build allows plain HTTP only to 127.0.0.1, so a LAN webhook needs the insecure build or HTTPS.

**Mock:** `services/sms-mock` emits byte-identical `sms:received` JSON, and the UI badges those messages "Simulated SMS". Build the mock first; the real phone is then a drop-in. The demo uses **both**: the mock for deterministic recording, and a real phone for the live jury pitch.

### 11.5 Offline outbox and caches on the phone

| Item | Design |
|---|---|
| Outbox | `expo-sqlite` table `outbox(id, incident_id, kind, payload, attempts, next_at)`. It flushes on a NetInfo "reachable" event and on app foreground, with exponential backoff. Every item carries the ULID, so retries are harmless |
| Small flags | MMKV for the last known location, language and profile flags |
| Cached data | Nearest facilities (with capability tier and phone), ambulance bases, approved instructions in three languages with audio, and the corridor gazetteer |
| Offline maps | MapLibre RN `OfflineManager.createPack` for the Ganjam corridor at zoom 8–15 ([OfflineManager](https://maplibre.org/maplibre-react-native/docs/modules/offline-manager)), plus a bundled PMTiles basemap served by Martin for web |
| Offline-capable screens | Crash detection, the countdown, SOS composition, instructions, the "your rights" card and the nearest-hospital list all work with zero connectivity |

### 11.6 Dashboard degraded-state design

Every incident and device shows:
- `last_seen_at`;
- a location-age colour (green <60 s, amber <5 min, red beyond);
- a channel badge (LIVE VOICE / PTT / SMS / 112-HANDOFF / OFFLINE);
- a server-computed "stale" badge.

An incident that arrived by SMS shows "SMS — no live channel; call back via 112/108 desk", and the Safety Agent raises a call-back task. Field-device timeline gaps are drawn explicitly. The system never silently shows old positions as current.

### 11.7 Future channels (documented, not built)

A missed-call/IVR number through Exotel with DTMF ("1 = crash, 2 = injured") can run on the same Pipecat bot behind `ExotelFrameSerializer`. USSD needs a telecom short code, so it is not feasible in a PoC.

### 11.8 Bad-network test methods

| Target | Method |
|---|---|
| Web SOS | Chrome DevTools "Slow 3G", plus a custom 50 kbps / 500 ms / 5% loss profile ([Chrome throttling](https://developer.chrome.com/docs/devtools/settings/throttling)) |
| Android emulator | `-netspeed edge -netdelay gprs` ([emulator CLI](https://developer.android.com/studio/run/emulator-commandline)) |
| UDP media loss and jitter | `tc netem` in WSL2 or a Linux container with `--cap-add NET_ADMIN` (Docker Desktop feasibility **UNVERIFIED**) ([netem](https://man7.org/linux/man-pages/man8/tc-netem.8.html)) |
| Outbox, retries, duplicate suppression | **Toxiproxy** between the app/web and the API. It is TCP-only, so it cannot degrade WebRTC media ([Toxiproxy](https://github.com/Shopify/toxiproxy)) |
| Physical | Airplane-mode toggles mid-SOS on a real phone; a second phone receives or sends the SMS |

---

## 12. Crash detection: a multi-signal gate, replayable and honestly measured

### 12.1 What the evidence says

The published baselines all gate on more than one signal.

**WreckWatch** (Mobile Netw Appl 2011) ([WreckWatch PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)):
- used a **4 g filter** plus a speed gate (the phone must have recently moved at vehicle speed), with acoustics as an optional extra;
- measured a dropped phone peaking near 3 g and found 4 g from braking alone unlikely;
- concluded that acoustic data alone is insufficient.

**US patents** ([US 11074767](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11074767)) describe:
- "at least 3 of 5 samples above 4 g";
- arming only above about 10 km/h;
- a sustained-threshold window.

**Pixel's crash detection** ([Google Store](https://store.google.com/us/magazine/car-crash-detection?hl=en-US); [9to5Google](https://9to5google.com/2022/09/07/google-pixel-car-crash-detection/)):
- fuses accelerometer, GPS speed and microphone with an ML model trained on real and simulated crashes;
- runs a 60 s timer before auto-calling.

Two gaps follow from this. OS crash detection is **car-tuned**, which an Indian delivery-rider paper also notes; its 92.3% recall on a small random-forest set is low-tier evidence and indicative only ([IJRASET](https://www.ijraset.com/best-journal/smartphonebased-crash-detection-for-delivery-riders-a-crossvalidated-random-forest-approach-with-limited-training-trials)). And **no public dataset of phone readings from real two-wheeler crashes was found**.

Ather's engineers name potholes, speed breakers and kickstand tip-overs as the core false-positive problem ([Ather](https://atherengineering.substack.com/p/the-safe-bet)).

### 12.2 The detector (pure TypeScript in `packages/detector`, shared by phone, tests and replay)

| Stage | Rule (defaults are tunable starting points, not validated values) |
|---|---|
| 1. Arm | GPS speed ≥ 15 km/h within the last 10 s |
| 2. Impact | \|a\| from DeviceMotion `accelerationIncludingGravity` (m/s² → g) ≥ **4 g in ≥3 of 5 consecutive samples** at 50–100 Hz. Accept 3–3.5 g only if a jerk or rotation-rate spike also fires |
| 3. Speed drop | GPS speed falls ≥ 60%, or to < 5 km/h, within 5 s |
| 4. Stillness / orientation | In the 3–10 s after impact, std(\|a\|) < 0.15 g and/or orientation changes > 60° from the riding pose |
| 5. Classifier | A 30–40 feature vector (peak g, max jerk, peak rotation rate, pre/post speed, Δspeed, post-impact variance, orientation change, time-to-stillness) feeds a RandomForest (≤50 trees, depth ≤8) trained in Python and exported with **m2cgen** to dependency-free `crashModel.ts` ([m2cgen](https://github.com/BayesWitnesses/m2cgen)). Classes: normal / harsh-brake / pothole-bump / phone-drop / possible-fall / possible-collision |
| 6. UX | "We may have detected a crash" → **30 s** countdown with alarm, vibration and voice prompt (Pixel uses 60 s; the Indian repos found use 10–30 s) → auto-escalate up the §11 ladder |

Skip TFLite: tree models in JS run in microseconds and avoid native build risk. The severity score is a **heuristic triage hint, not a clinical tool**.

### 12.3 Expo specifics (SDK 58)

**Versions.** Expo SDK 58 is current stable (15 Oct 2026); SDK 59 is in beta (16 Dec 2026), so pin 58 ([Expo changelog](https://expo.dev/changelog)). Since 3 Sep 2026, Expo Go requires a login to run projects.

**Sensors.** Use **DeviceMotion**: it gives acceleration with and without gravity, rotation, rotation rate and interval. Android 12+ caps sensors at 200 Hz unless `HIGH_SAMPLING_RATE_SENSORS` is declared ([DeviceMotion](https://docs.expo.dev/versions/latest/sdk/devicemotion/)). Expo sensor listeners are reported to stop when the app is backgrounded ([Expo forum](https://forums.expo.dev/t/cant-get-any-sensor-to-work-when-app-is-backgrounded/45465)).

**Foreground service.** Ride Mode therefore runs in a foreground service typed `location|health`. Declaring HIGH_SAMPLING_RATE_SENSORS satisfies the `health` prerequisite ([Android FGS types](https://developer.android.com/develop/background-work/services/fgs/service-types)). For the demo the app stays in the foreground with keep-awake. The README warns that Xiaomi, Oppo and Vivo battery killers may stop the service.

**Package set** (resolve exact versions with `npx expo install`):
- `expo-dev-client`, `expo-sensors` ~58.0.5, `expo-location` + `expo-task-manager`;
- `expo-keep-awake`, `expo-haptics`, `expo-audio`, `expo-speech`, `expo-sms`;
- `expo-sqlite`, `react-native-mmkv`, `@react-native-community/netinfo`;
- `react-native-background-actions` or Notifee;
- `@maplibre/maplibre-react-native`;
- the Pipecat RN transport.

### 12.4 Replay and demo mode

| Item | Design |
|---|---|
| Log format | `ride_<id>.csv` at 100 Hz: `t_ms, ax, ay, az, agx, agy, agz, rx, ry, rz, alpha, beta, gamma, lat, lon, speed_mps, gps_acc_m, label`, plus an annotation JSON `events:[{t_start,t_end,type}]` |
| `replay.ts` | Streams a CSV in real time or at 10×. One harness serves three consumers: Vitest golden tests (snapshots), the CLI `pnpm detector:eval data/rides/*.csv` (prints the metrics table), and the app's Demo Mode (a bundled CSV fires the alert on cue for the video and Maestro) |
| Staged positives (never on a moving vehicle) | (a) Phone drops of 1–2 m onto a mattress, and onto a hard floor through foam. (b) Phone strapped to a riderless bicycle that topples onto crash mats at walking pace. (c) Swing-and-stop into a padded wall. Each is spliced with a real braking-to-stop GPS speed trace so the multi-signal gate is exercised. **State the splice explicitly** |
| Normal riding | At least 10 riding hours across city, highway and rural roads and four phone placements (pocket, handlebar mount, backpack, seat). Include speed breakers, potholes, hard braking at 20–40 km/h, phone pick-ups and drops, **night and rain** |

### 12.5 Evaluation protocol

**Metrics:**
- **Event-level true positive:** a detection within ±5 s of a labelled crash.
- **Precision** and **recall**.
- **False alerts per riding hour.**
- **False alerts that reached escalation** (not cancelled within 30 s). This is the number that matters for 112 load.
- **Time-to-detect**, median and p95.

**Slices:** day/night, dry/rain, urban/rural/no-GPS-fix, and phone placement.

**Train/test split:** tune on half the logs and report on the other half.

**Proxy benchmark:** run UniMiB SHAR ([arXiv](https://www.arxiv.org/pdf/1611.07688)) and MobiAct falls and ADLs as a "pedestrian fall proxy" sanity check ([dataset review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5539544)), reported separately from own-data results.

**"Where it fails" table:**
- low-g slide-outs;
- falls below 10 km/h with no speed drop;
- the phone thrown clear of the rider;
- the phone in a backpack;
- GPS loss under trees;
- OEM background kills;
- iOS, which is not supported;
- staged drops are not real crashes.

---

## 13. Geo, routing and optimisation: network time, not circles

### 13.1 Routing engine: Valhalla

Valhalla is the only engine verified to have all of the following built in ([API reference](https://valhalla.github.io/valhalla/api/route/api-reference/); [isochrones](https://valhalla.github.io/valhalla/api/isochrone/)):
- **isochrones** (`contours` with `time` in minutes, `polygons:true`, up to 4 contours by default);
- a **matrix** service;
- per-request **`top_speed`/`fixed_speed`**;
- **`exclude_polygons`** for road-closure what-ifs, with no graph rebuild.

OSRM's `/table` has `scale_factor` and `fallback_speed` but **no isochrone service**, and a profile change needs a re-extract ([OSRM API](https://project-osrm.org/docs/v5.24.0/api/)). Valhalla has no ambulance costing, so use `auto` costing with `top_speed≈80` plus empirical multipliers.

**OSM extract.** Clip the Ganjam extract with `osmium extract -b <bbox>`. Start from Geofabrik's Eastern Zone (237 MB), but first confirm Odisha is inside it by checking its `.poly` file; otherwise clip the all-India file (1.6 GB) ([Geofabrik](https://download.geofabrik.de/asia/india.html)).

### 13.2 ETA multipliers (assumptions, editable, shown on an Assumptions panel)

`eta_ambulance = valhalla_seconds(auto, top_speed=80) × m(road_class, hour, terrain) + chute(1–3 min)`

Defaults:
- m = 1.15 on NH by day;
- m = 1.35 on rural and ghat roads, such as the Taptapani ghat.

There is no Indian study of ambulance speed in km/h. The evidence is in minutes, and it is poor:
- Maharashtra reported a 134.5-min average for emergencies, with an unclear definition ([Sci Rep](https://www.nature.com/articles/s41598-023-48713-1.pdf));
- a CAG audit found the 108 rural 30-min target met in only ~72% of cases ([CAG](https://cag.gov.in/uploads/icisa_it_reports/f081103b45fccc4748d202e6c6ea7fbe-06245a65d635d22-75261345.pdf));
- Odisha's 108 contract benchmark was revised to 30 min ([NHM Odisha corrigendum](https://nhmodisha.gov.in/wp-content/uploads/2023/08/Corregendum108102104.pdf)).

As a sanity check, simulated arrival times on core NH segments should be compared with the 25–35 min reported by Giribabu et al. (E19).

### 13.3 PostGIS, H3, segmentation and tiles

Build the corridor in four steps:
1. Run `ST_LineMerge(ST_Union(geom))` over the OSM ways with refs NH59 and SH17/NH326, then transform to **UTM 45N (EPSG:32645)**.
2. Cut 500 m segments with `generate_series` + `ST_LineSubstring`.
3. Store `chainage_start_m`/`chainage_end_m` for each segment.
4. Compute `h3_r8 = h3_lat_lng_to_cell(centroid, 8)` (verify the v4 function name against the installed h3-pg).

Use `ST_Segmentize` only to densify vertices, never to cut.

Linear referencing works in both directions:
- `ST_LineInterpolatePoint` turns a km stone into a point;
- `ST_LineLocatePoint` turns a GPS fix into chainage and segment.

The **`km_markers` table is derived chainage, labelled simulated.** OSM rarely has milestone nodes in rural India (unverified). NH-16 chainage anchors are published: Puintola is km 419.6, and the Gurapalli plaza range is km 362–419.6 ([Goodreturns](https://www.goodreturns.in/gurapalli-toll-plaza-tp449.html); aggregator).

Tiles and layers:
- **Martin** serves a function source `coverage_segments(z,x,y,query)` coloured by scenario, plus the PMTiles basemap.
- Small layers (fewer than ~5k features: facilities, units, incidents) go straight to the client as GeoJSON.
- Drizzle's `geometry('location',{type:'point',mode:'xy',srid:4326})` handles point columns, with GiST indexes. Create the extension in a custom migration ([Drizzle PostGIS](https://orm.drizzle.team/docs/guides/postgis-geometry-point)). Other geometry types use raw SQL.

### 13.4 Location Agent pipeline

1. Inputs: GPS fix with accuracy, a bystander pin, or free text such as "NH-59, near km 34, 1 km before Aska bypass, towards Bhanjanagar".
2. gpt-oss strict-JSON slot extraction produces `{road_ref, km_marker, landmark, direction, side}`.
3. Each slot is resolved separately:
   - the landmark goes to a `places` trigram search inside a corridor viewbox;
   - the km marker goes to `ST_LineInterpolatePoint`;
   - a GPS fix goes to `ST_LineLocatePoint`.
4. The candidates are fused, and confidence is set from their spread in metres.
5. If the carriageway or direction is ambiguous, the agent asks **one** clarifying question.
6. Output: lat/lon, segment, chainage, **DIGIPIN** and confidence.

DIGIPIN comes from India Post's official open-source repo (Node.js) or ports such as `digipinjs` 1.3.0 and `digipinpy`. Wrapper licences conflict, so read the official LICENSE ([INDIAPOST-gov/digipin](https://github.com/INDIAPOST-gov/digipin); [digipinjs](https://www.npmjs.com/package/digipinjs)).

### 13.5 Coverage and location optimisation

**spopt 0.8.0** provides `LSCP`, `LSCPB` (backup coverage), `MCLP`, `PMedian`, `KNearestPMedian`, `PCenter`, `PDispersion` and `FRLM` on PuLP, which can call HiGHS or CBC ([spopt API](https://pysal.org/spopt/stable/api.html)). The double-standard model, which has a published Delhi application, is written in OR-Tools or PuLP ([TRB 2020 Delhi](https://nitc.trec.pdx.edu/sites/default/files/TRB%202020%20-%20PSU%20-%20Ambulance%20Location%20Optimization%20Incorporating%20O-D%20Travel%20Time%20Variability-%20A%20Case%20Study%20of%20Delhi.pdf)).

The formulation:
- **Demand points:** 500 m segment midpoints weighted by predicted demand × a severity weight.
- **Candidate sites:** simulated 108 bases, PHC/CHC sites, police stations and toll plazas.
- **`aij`:** the Valhalla matrix × multipliers.
- **Standards:** r1 = 10 min (the NAS aspiration) and r2 = 20 min (the NAS benchmark).

At district scale (~200 demand points × ~50 candidates) a solve should take under a second, so the fleet slider can update live (inferred; benchmark it). Optimised placement has measurable precedent: in Australian air-ambulance (HEMS) data, two optimally placed bases raised 45-minute coverage from 91% to 97% (E34). Pitch line: *"The same double-standard family as the IIT Delhi ambulance study, applied to a rural NH corridor with network travel times."* No paper applying MCLP to Odisha's 108 network was found.

### 13.6 Discrete-event simulation (SimPy)

Write a fresh MIT-licensed `sim/ems.py`. Use ELASPY (SimPy, **GPL-3**) and cnsp/ems-optimization (SimPy DES + MIP staging) only for ideas ([ELASPY](https://nanned.github.io/ELASPY); [cnsp](https://github.com/cnsp/ems-optimization)). NHS England's AmbModelOpen (R/simmer) is a methods reference ([AmbModelOpen](https://github.com/nhsengland/AmbModelOpen)).

The model:
- **Arrivals:** non-homogeneous Poisson crashes per segment, with rates from the demand model.
- **Ambulances:** each is a `simpy.Resource(capacity=1)`.
- **Timings:** chute ~U(1,3) min; drive = matrix × multiplier × lognormal noise; scene ~U(10,20) min; transport to the *suitable* hospital; handover; return.
- **Failures:** MTBF/MTTR unavailability.
- **Outputs:** P50/P90 response, % within 10/20 min, and utilisation, from 1,000 seeded replications with confidence intervals.

**All parameters are assumptions shown in the UI.** The model is exposed as `POST /simulate`, runs as a background job and streams progress over SSE.

### 13.7 Demand model (XGBoost on labelled synthetic data)

`ml/synth.py` builds one feature row per segment:
- OSM features: road class, lanes, curvature, junction density, distance to the nearest town, ghat flag;
- time features: hour, weekday, month, monsoon flag;
- exposure: an AADT proxy from road class.

Crash counts are drawn as Poisson(λ = base·exp(β·x)), with β calibrated to public priors:
- Ganjam's ~820 accidents a year and ~46% of deaths on NH ([OrissaPOST](https://www.orissapost.com/road-accidents-in-ganjam-claimed-391-lives-in-2024));
- a ~48% two-wheeler share;
- night and weekend peaks;
- named hotspot squares weighted once geocoded.

The model is **XGBoost `count:poisson`** with a time-based split. It is evaluated on Poisson deviance, MAE against a historical-mean baseline, the top-k% segment hit rate and calibration by decile. SHAP drives the explanations. **The dataset, model card and UI all say SYNTHETIC.** The model proves the pipeline works; in a pilot, real e-DAR/iRAD data replaces it.

---

## 14. Ganjam seed-data dossier: real where possible, labelled where not

The OSM data comes from Overpass queries run on 2026-12-20 against the area `name=Ganjam, admin_level=5` ([Overpass](https://overpass-api.de/api/interpreter)). The public endpoint returned "502 at capacity" repeatedly, so the seed script should cache GeoJSON once, or filter a Geofabrik extract locally with osmium. OSM is © OpenStreetMap contributors under ODbL, and attribution is required in the UI.

### 14.1 Corridors (REAL geometry from OSM)

| Corridor | Route refs | OSM way-km in Ganjam (dual carriageways count twice) | Notes |
|---|---|---|---|
| **A: Berhampur–Aska–Bhanjanagar** | NH59 (141.8 way-km; "Aska Road"), NH157 north of Aska/Bhanjanagar (76.3) | bbox NH59: 19.275,84.123 → 19.91,84.896 | IEMS corridor; two-lane ([OdishaBytes](https://odishabytes.com/odisha-launches-e-challan-enforcement-on-4-more-highway-corridors/)) |
| **B: Berhampur–Digapahandi–Taptapani** | SH17 (24.5), NH326 (68.0; clip at Taptapani) | NH326 bbox reaches lon 84.276, west of Taptapani | IEMS corridor; corridor naming conflicts between sources ("Berhampur–Taptapani" vs "Bhanjanagar–Taptapani") ([Deccan Chronicle](https://www.deccanchronicle.com/nation/odisha-govt-activate-ai-cameras-on-four-national-highway-corridors-1976832)) |
| Context: NH-16 | NH16 (143.9 way-km ≈ 70 km centreline; 4-lane) | 19.067,84.653 → 19.688,85.178 | Published chainage anchors allow a km-stone demo |

Official corridor lengths do not exist, so compute them from the merged centreline. Speed limits on the IEMS corridors are **50 km/h for two-wheelers** and 60 km/h for LMV/HMV (+5% tolerance), which is a REAL rule for the rider nudge. Two OSM toll-booth nodes sit on NH-16: 19.63817, 85.14015 and 19.63825, 85.14003 (unnamed).

### 14.2 Facilities (REAL coordinates; capabilities UNVERIFIED or SIMULATED)

| Facility | Coordinates (OSM) | Seed label |
|---|---|---|
| **MKCG Medical College & Hospital, Berhampur** | 19.30796, 84.81112 (way/245628815) | "Definitive trauma, Level I/II claimed, `trauma_verified=false`". ~1,190 beds per recent listings; claims a 24/7 trauma centre; reports of an unused trauma building and super-specialist shortages ([Wikipedia](https://en.wikipedia.org/wiki/MKCG_Medical_College)) |
| District HQ Hospital, Chhatrapur ("Chatrapur Main Hospital") | 19.35594, 84.98802 | Level III candidate (SIMULATED capability); OSM `emergency=yes` |
| Bhanjanagar SDH | 19.93224, 84.57998 (possible alias "Ghumsur Hospital" 19.9343, 84.57982) | Level III candidate (SIMULATED). A trauma centre was announced for Bhanjanagar and Khallikote in 2023 ([OrissaPOST](https://www.orissapost.com/two-more-trauma-care-centres-soon-in-ganjam-district)) |
| CHC Khandadeuli | 19.48456, 85.01055 | CHC, stabilise |
| "Government Hospital" nodes (PHC-type) | Pudamari 19.43628, 84.47018; Bellagam 19.42918, 84.82588; Patapur 19.45094, 84.59627; Hatiotta 19.68957, 84.76962; Sahaspur 19.42131, 84.60461; Banthapalli 19.31232, 84.72072; Kanchuru 19.42331, 84.76857; J. Dayanidhipur 19.48719, 84.82838; Gangapur 19.77867, 84.60838; Kankorada 19.46444, 84.66509; Sumandi 19.16332, 84.52952; Chikili Talapada 19.57419, 85.01523; Bishnuchakra 19.7477, 84.67487; Gopalpur 19.26014, 84.90526 | PHC, "stabilise only" |
| Private (Berhampur) | Apollo 19.31125, 84.80506; Amit 19.31486, 84.79317; Aastha 19.31192, 84.80549; Abhaya 19.31389, 84.80071; Ayush 19.31734, 84.80307; Gurudev 19.31449, 84.80195; Sri Ram 19.30876, 84.81849; Jasodhara Life 19.32115, 84.77094; Berhampur Cardiac & Multi Speciality 19.3068, 84.80851; City 19.31274, 84.79346; Kalinga 19.31433, 84.77597; KGN Sparsh 19.30523, 84.80066; Ashutosh 19.3078, 84.81935; Kiran Orthopaedics (clinic) 19.31412, 84.80092 | "Empanelled per list dated X" where matched. An older BSKY list includes Aastha, Abhaya, Amit, Asutosh, Ayush, Gurudev, Jasodhara Life and Sri Ram ([Bhadrak PDF with Ganjam section](https://bhadrak.odisha.gov.in/sites/default/files/2023-06/2019072461.pdf)); PM-JAY IDs from an aggregator (e.g. Amit HOSP21P110337) ([publicservicesmap](https://www.publicservicesmap.in/hospitals/centre/amit-hospital-ganjam-odisha-hosp21p110337)) |
| Corridor-side private | Samantara Hospital, Bhanjanagar 19.94833, 84.57719; Gurukrupa 19.6055, 84.67021 | Capability SIMULATED |

There are gaps. OSM returned **no named CHC nodes for Aska, Hinjilicut, Digapahandi, Polasara or Kabisuryanagar**. Add them from HFR/NHM lists, or geocode them manually and label them "manually geocoded". No ICU, neurosurgery or verified trauma level was found for any Ganjam facility, so every capability field defaults to SIMULATED with a freshness timestamp.

### 14.3 Police, fire and first responders

| Type | Coordinates | Label |
|---|---|---|
| Police (OSM) | Town Thana Berhampur 19.31377, 84.78269; Baidyanathpur PS 19.30567, 84.80579; Chamakhandi PS 19.3406, 84.93414; Chhatrapur Main PS 19.35176, 84.97947; SP Office 19.35358, 84.98326; Purushottampur PS 19.52002, 84.88161; Police Station near Bhanjanagar 19.88603, 84.63725 | REAL |
| Fire (OSM) | Chatrapur 19.35827, 84.99425; Purushottampur 19.51203, 84.87258; Berhampur 19.31246, 84.78954 | REAL |
| Rakshak volunteers | At named dhabas and squares along the corridors | SIMULATED. Rakshak has trained 12,865 responders statewide, with no Ganjam split ([Palladium](https://thepalladiumgroup.com/news/Bridging-Safety-Gaps-A-Community-Led-Road-Safety-Movement-Unfolds-in-India)) |
| Highway patrol / 112 ERVs | 3 ERVs were allocated to Ganjam in the first 112 phase (sources conflict on 106 vs 112 ERVs statewide) | SIMULATED positions |

### 14.4 Ambulances (all SIMULATED)

Odisha runs 860 operational 108 ambulances, 411 ALS and 449 BLS, as of Sept 2025 ([Ommcom](https://ommcomnews.com/odisha-news/odisha-has-860-operational-108-ambulances-health-minister/)). Ganjam is ~8.4% of the state's 2011 population (3.53 M; the state total of 41.97 M is from the Census headline, not fetched here). That suggests a simulated district fleet of **~60–75 units, ~48% ALS**; the corridor-relevant subset is placed at simulated bases (CHCs, SDH, DHH, MKCG). Every base and live position is labelled SIMULATED.

### 14.5 Crashes, exposure and language

| Item | Value | Use |
|---|---|---|
| Ganjam crashes | 2024: 818 accidents, 391 deaths, 546 injuries; ~46% of deaths on NH ([OrissaPOST](https://www.orissapost.com/road-accidents-in-ganjam-claimed-391-lives-in-2024)). Another report gives 820 / 392 / 710, with 171 NH and 110 SH deaths ([OdishaBytes](https://odishabytes.com/odishas-sundargarh-ganjam-among-indias-100-most-accident-prone-districts/)) | Calibrates the synthetic history (labelled SYNTHETIC) |
| Named accident zones | NH near Ujaleswari Temple, Palala Maharaja College Sq., Golanthara Sq., Haldiapadar Sq., Bhanjanagar Jilundi, Sorada Toll Gate Karadabadi ([OrissaPOST](https://www.orissapost.com/rising-road-deaths-spark-concern-in-ganjam/); attribution uncertain) | Geocode manually; label "named in press; location manually geocoded" |
| Population | 3,529,031 (Census 2011), Odisha's most populous district ([Wikipedia](https://en.wikipedia.org/wiki/Ganjam_district)) | Exposure; use WorldPop 100 m at build time |
| AADT | Not found | SIMULATED from road class |
| Languages | Odia 91.29%, Telugu 7.17%, Kui 0.44%, Sora 0.42% (Census 2011, via Wikipedia) | UI priority Odia > Hindi/English; Telugu is a pilot extension |

### 14.6 Real-vs-simulated labelling scheme

Every data row has `data_status ∈ {real, unverified, simulated, synthetic}` plus `source` and `source_date`. Labels then surface in four places:
- **Map legends:** each layer shows a **REAL**, **SIM** (dashed outline) or **SYNTH** badge.
- **Cards:** facility capability chips show "claimed / verified / simulated".
- **Video:** the Remotion overlay adds a corner "Simulated data" badge whenever simulated layers are on screen.
- **README:** a §5 table lists every dataset with its licence and status.

---

## 15. UI/UX design system: calm, fast and legible under pressure

### 15.1 Libraries per surface

| Surface | Base | Key components |
|---|---|---|
| Raksha Setu (RN) | Expo Router + **react-native-reusables on Uniwind** (shadcn parity), or HeroUI Native (37 components on Uniwind, Apache-2.0). Reanimated 4 (New Architecture only); @gorhom/bottom-sheet; expo-haptics; Lottie; Skia | Hold-to-confirm SOS ring, crash countdown, status bottom sheet, offline banner, voice orb (Skia waveform) ([RNR](https://www.github.com/mrzachnugent/react-native-reusables); [HeroUI Native](https://heroui.com/native); [Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/migration-from-3.x/)) |
| Public SOS (web, light) | Next.js + **shadcn/ui** (CLI v4, Tailwind v4, React 19, Base UI default) | ElevenLabs UI **Orb** + **Live Waveform**; shadcn Message/Bubble/Message Scroller transcript; **Questionnaire** triage; live-filling incident Card; mapcn pin-drop; fixed "Call 112" |
| Ops (web, dark) | shadcn Sidebar (`sidebar-07`), Resizable, data-table (TanStack) | mapcn or react-map-gl + deck.gl; **Human-in-the-Loop** approval cards; **Trace** agent panel; Toast/Sonner; cmdk palette; Kbd; Magic UI Number Ticker KPIs; timeline |
| Hospital portal (web, light) | shadcn | Incoming Card with Accept/Decline/Clarify, ETA countdown, mini route map, capability toggles, handover checklist, chime |
| Planning (web, dark) | shadcn + react-map-gl/maplibre + deck.gl | PathLayer coverage, H3HexagonLayer demand, isochrone GeoJsonLayers, TripsLayer replay, fleet Slider, A/B Resizable split, shadcn Charts, chat-style Planning Assistant |
| /story (web) | shadcn + **Aceternity** (Spotlight, Sticky Scroll Reveal, World Map) + **Magic UI** (Number Ticker, Animated Beam) + Motion | Landing only; heavy effects stay out of ops screens |

Sources:
- shadcn: [changelog](https://ui.shadcn.com/docs/changelog), where Human-in-the-Loop (Aug 2026), Trace (Oct 2026), Questionnaire (Aug 2026), chat primitives (Jun 2026) and Toast (Jul 2026) are listed; [InfoQ](https://infoq.com/news/2026/08/shadcn-conversational-primitives).
- ElevenLabs UI: [docs](https://ui.elevenlabs.io/docs) (install `npx shadcn@latest add https://ui.elevenlabs.io/r/orb.json`).
- mapcn: [docs](https://mapcn.vercel.app/docs).
- deck.gl + MapLibre: [deck.gl](https://deck.gl/docs/developer-guide/base-maps/using-with-maplibre).

The Human-in-the-Loop detail page returned 404, so read its API with `npx shadcn view` before building.

**Mixing rules:**
- Do not mix HeroUI v3 (React Aria plus its own token system) into the shadcn web app ([HeroUI v3](https://heroui.com/docs/react/releases/v3-0-0)).
- Do not use Tremor alongside shadcn Charts.
- Motion in ops screens must stay under about 200 ms, be functional, and respect `prefers-reduced-motion`.
- "Certainty UI" could not be found; you most likely meant Aceternity. Cult UI and Kokonut UI on 21st.dev are alternatives.

### 15.2 Layouts

**Ops** is described in §7.3. All map surfaces follow the same pattern:
- a full-bleed map with floating translucent cards (`bg-background/80 backdrop-blur`);
- a left rail for the queue or layer toggles;
- a right sheet for the selected entity;
- a bottom timeline scrubber for replay and what-if;
- a top-left legend that always shows REAL/SIM badges.

Location confidence is drawn as a translucent radius circle (the "search radius" idea) with a carriageway chevron.

**Voice screens** put the Orb above the Live Waveform, the transcript in one bilingual line per utterance (original plus an English gloss in muted text), and the incident card beside them. Card fields move through these states:
- empty (dashed);
- pending (shimmer);
- filled (animate in);
- confirmed by caller (tick);
- conflict (amber, raised by the Safety Agent).

Every voice screen has a persistent "Talk to a human / Call 112" button.

### 15.3 Tokens

| Token | Value |
|---|---|
| Fonts | Geist Sans (UI), Geist Mono (timers, IDs, coordinates, km markers); Noto Sans Oriya and Noto Sans Devanagari as script fallbacks ([Geist](https://vercel.com/font); [Noto Sans Oriya](https://fonts.google.com/noto/specimen/Noto+Sans+Oriya)) |
| Themes | Dark default for Ops and Planning; light for SOS and Hospital |
| Severity (colour + shape + label, Okabe–Ito based) | **P1** vermillion `#D55E00`, filled ◆ "P1" · **P2** orange `#E69F00`, ▲ · **P3** yellow `#F0E442` (dark text), ● · **P4** sky blue `#56B4E9`, ○ ([Okabe & Ito](https://jfly.uni-koeln.de/color/)) |
| Status (never collides with severity) | Accepted/confirmed bluish green `#009E73` · Pending neutral with shimmer · Declined/timed-out reddish purple `#CC79A7` with ✕ · Simulated: dashed outline + "SIM" |
| Coverage ramp | Bluish green ≤10 min → yellow ≤20 → orange ≤30 → vermillion >30; minutes shown on hover |
| Type scale | Ops body 14 px; tables 13 px with `tabular-nums`; mobile emergency body ≥20 sp; countdown 48–72 sp; Odia line-height ≥1.6 |
| Contrast | WCAG AA 4.5:1 for normal text; yellow chips use dark text |

The OKLCH tints are design suggestions and must be validated with a contrast checker.

### 15.4 Accessibility and emergency UX

| Rule | Basis |
|---|---|
| Touch targets far above WCAG 2.5.5's 44×44 (SOS ≥160 dp) for gloved hands; 2.5.8 minimum is 24×24 | [W3C 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) |
| A non-drag alternative for any hold or drag (2.5.7) | Same |
| Icon + colour + one word for low literacy; voice-first prompts | Design principle |
| Odia conjuncts must not clip | Design principle |
| Hold-to-confirm mirrors Android Emergency SOS, which offers a 5 s countdown or touch-and-hold | [Android Help](https://support.google.com/android/answer/9319337?hl=en-IN) |
| Ops: colour-coding plus sorting aids dispatcher prioritisation | [McNab et al. 2011](https://aisel.aisnet.org/thci/vol3/iss1/2/) |
| Ops: technology interference causes loss of situation awareness and overload; location accuracy is a top priority for communications staff | [NIST SP 1286](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.1286pt1.pdf) |
| Ops: dispatchers keep a "mental picture" that the layout must support | [Blandford & Wong](https://discovery-pp.ucl.ac.uk/id/eprint/5158/1/5158.pdf) |
| Ops: reduce, don't decorate; alerts never steal focus mid-call | Design principle |

### 15.5 Design references

| Area | References |
|---|---|
| Dispatch | [Callert life-saving app concept](https://dribbble.com/shots/14459621-Callert-Life-saving-app-concept); [Polaris dispatch ride list](https://dribbble.com/shots/6347925-Polaris-Mobility-Dispatch-Portal-Ride-List); [NEX CAD (Contra)](https://contra.com/p/EXsL2NXg-nex-cad-computer-aided-dispatch-platform-for-emergency-services); [Connnect first-responder map](https://www.dribbble.com/shots/22942267-Connnect-Map-Overview) |
| Collections | [Emergency](https://dribbble.com/maisacarvalho/collections/7483922-Emergency); [Geospatial](https://dribbble.com/kevinsmithdesign/collections/7607650-Geospatial); [Dribbble SOS tag](https://dribbble.com/Akshit_Gupta/tags/sos) |
| Voice visual language | [ElevenLabs UI](https://ui.elevenlabs.io/docs); [LiveKit Agents UI](https://docs.livekit.io/frontends/agents-ui/) (visual reference only; LiveKit is not used) |
| Platform flows | [Apple Crash Detection](https://support.apple.com/en-in/104959); [Android Emergency SOS](https://support.google.com/android/answer/9319337?hl=en-IN) |

No hospital ED intake board shot and no Behance projects were verified. Search Dribbble directly for "hospital ER board".

---

## 16. Library, version and reference-repo tables

### 16.1 Libraries and versions

"Pin at scaffold" means the version was not verified in this research. Resolve it with `npm view`, `npx expo install` or `uv add`, then lock it.

| Layer | Package | Version seen / status | Licence (where known) |
|---|---|---|---|
| Voice | `pipecat-ai[groq,webrtc,silero]` | **1.19.0** (18 Dec 2026) | BSD-2 |
| Voice | `edge-tts` | **7.4.2** (30 Nov 2026) | LGPL-3.0-only AND MIT |
| Voice | PyAV (`av`) for MP3 decoding | Pin at scaffold | — |
| Voice client (web) | `@pipecat-ai/small-webrtc-transport`, `@pipecat-ai/client-js`, `@pipecat-ai/client-react` | 1.10.4 seen (transport); others pin | — |
| Voice client (RN) | `@pipecat-ai/react-native-small-webrtc-transport` + react-native-webrtc config plugin | 1.8.0 vs 1.4.1 conflict | — |
| LLM / STT | Groq API (OpenAI-compatible) via `groq` (Python) / OpenAI-compatible JS client | Models per §9 | — |
| Agents | `@langchain/langgraph` + Postgres checkpointer (`@langchain/langgraph-checkpoint-postgres`, name to verify) | Pin at scaffold | — |
| Agents | `ai` (Vercel AI SDK) for the Planning Assistant + chat hooks | v7 is `latest` (ai@7.0.173 docs seen); do not mix with v6 | — |
| Contracts | `zod`, `zod-to-json-schema`, `zod-to-openapi` | Pin at scaffold | — |
| Web | Next.js (App Router), React 19, Tailwind v4, shadcn CLI v4 (Base UI default) | Next 15 vs 16 unverified | MIT (shadcn) |
| Web UI | ElevenLabs UI (registry), mapcn (registry), Magic UI, Aceternity, Motion (`motion/react`), cmdk, sonner, vaul, react-resizable-panels | Registry copies | — |
| Maps (web) | `maplibre-gl` v5; `react-map-gl` v8 (`/maplibre`); `deck.gl` 9.3 + `@deck.gl/maplibre`; `h3-js` v4; `@turf/turf` | 9.3 released 13 Apr 2026 | — |
| Mobile | Expo SDK **58** (`expo-sensors ~58.0.5`), Expo Router, Reanimated 4 (+ `react-native-worklets`), Uniwind + react-native-reusables / HeroUI Native, @gorhom/bottom-sheet, expo-sqlite, react-native-mmkv, NetInfo, `@maplibre/maplibre-react-native` (v11.3.3 source seen) | NativeWind v5 is RC; v4 stable | HeroUI Native Apache-2.0 |
| DB | `postgis/postgis:17-3.5`; h3-pg (main branch); pg_trgm | Image tag verified | PostgreSQL / GPL-2 (PostGIS) |
| ORM | Drizzle ORM (≥0.31 for the `point` type) | Pin | Apache-2.0 |
| Realtime / jobs / auth | Socket.IO; pg-boss; Better Auth (organization/roles) | Pin | — |
| Routing / tiles | Valhalla `valhalla-scripted`; Martin 1.13.0; Protomaps PMTiles | Pin a Valhalla tag | MIT (Valhalla), Apache/MIT (Martin) |
| Geo / opt / ML (Python) | FastAPI, GeoPandas, shapely, `spopt` **0.8.0**, PuLP + HiGHS (`highspy`), OR-Tools, SimPy, XGBoost, LightGBM, SHAP, scikit-learn, m2cgen | Pin | — |
| IDs / addressing | `ulid` (TS + Python), `digipinjs` 1.3.0 / official DIGIPIN repo | Check the DIGIPIN LICENSE | — |
| SMS | capcom6/android-sms-gateway (Android app) | Insecure build or HTTPS for LAN | Apache-2.0 |
| Testing | Vitest, @testing-library/react, Playwright, **Maestro** (cli-2.11.0, 29 Sep 2026), pytest + pytest-asyncio + httpx + testcontainers, schemathesis, promptfoo, k6, Toxiproxy | Pin | — |
| Video | Remotion (4.0.525 seen; **check the v5 licence terms**), `@remotion/captions`, scrcpy, OBS / Cap | Cap is AGPLv3 | — |
| Decks | **PptxGenJS** (editable PPTX); python-pptx alternative | Pin | MIT (PptxGenJS) |
| VO for the video | Kokoro-82M (Apache) or Edge TTS en-IN | — | Apache (Kokoro) |

### 16.2 GitHub reference repos

| Repo | URL | Licence | What to borrow |
|---|---|---|---|
| Pipecat | https://github.com/pipecat-ai/pipecat | BSD-2 | Core pipeline, `examples/flows`, Groq services, Piper TTS as the custom-TTS template |
| pipecat-examples | https://github.com/pipecat-ai/pipecat-examples | BSD-2 (verify) | `p2p-webrtc` (SmallWebRTC offer + JS client), `simple-chatbot/client/react-native`, `push-to-talk` (PTT mode + Voice UI Kit), `local-smart-turn`, `exotel-chatbot/inbound` (pilot PSTN), `twilio-chatbot`, `phone-chatbot` (warm/cold transfer patterns), `open-telemetry` |
| pipecat-flows (archived) | https://github.com/pipecat-ai/pipecat-flows | — | Flows concepts; use the in-core API |
| edge-tts | https://github.com/rany2/edge-tts | LGPL-3.0 / MIT | Streaming API, voice listing, troubleshooting |
| Valhalla | https://github.com/valhalla/valhalla | MIT | Docker scripted build, isochrone/matrix APIs |
| Martin | https://github.com/maplibre/martin | MIT/Apache | PostGIS function tiles + PMTiles |
| docker-postgis | https://github.com/postgis/docker-postgis | — | Image + h3 notes |
| spopt (PySAL) | https://pysal.org/spopt/stable/api.html | BSD-3 (verify) | MCLP/LSCP/LSCPB/PMedian/PCenter |
| cnsp/ems-optimization | https://github.com/cnsp/ems-optimization | Check | SimPy DES + MIP staging design |
| ELASPY | https://nanned.github.io/ELASPY | **GPL-3** (ideas only) | Ambulance DES structure |
| NHS AmbModelOpen | https://github.com/nhsengland/AmbModelOpen | Check | DES methods documentation |
| India Post DIGIPIN | https://github.com/INDIAPOST-gov/digipin | Check LICENSE | Encode/decode |
| android-sms-gateway | https://github.com/capcom6/android-sms-gateway | Apache-2.0 | Local SMS webhook/send API |
| m2cgen | https://github.com/BayesWitnesses/m2cgen | Check | RF → TypeScript/JS export |
| maplibre-react-native | https://github.com/maplibre/maplibre-react-native | Check | Offline packs, Expo plugin |
| react-native-reusables | https://www.github.com/mrzachnugent/react-native-reusables | Check | shadcn-for-RN components |
| mapcn | https://mapcn.vercel.app/docs | Check | shadcn-style MapLibre components |
| DispatcherAI | https://github.com/DispatcherAI | Check | Live-transcript operator cockpit; human-final-authority framing |
| oseni99/dispatchai | https://github.com/oseni99/dispatchai | Check | Ranked triage queue; audio over WebSocket |
| wei/OperatorAI | https://github.com/wei/OperatorAI | Check | 911 triage-assistant UX |
| SafeGuard | https://github.com/Bhargav301205/SafeGuard | Check | Mobile + FastAPI crash detection (20 Hz, 3.5 g), honest limitation notes |
| crashaid / CrashGuard / Major_Project / Suraksha | https://github.com/srikeerthi06/crashaid · https://github.com/FLAMA100/CrashGuard · https://github.com/vaibhavpoojari/Major_Project · https://github.com/akash2237778/Suraksha | Check | Countdown UX (10–30 s), jerk-based impact, foreground task patterns |
| Accident-Guard | https://github.com/HiiAliasgar/Accident-Guard | Check | Model for an honest "thresholds not validated" disclaimer |
| HR-IMU fall dataset | https://github.com/nhoyh/HR_IMU_falldetection_dataset | Check | Extra fall proxy data |
| PptxGenJS | https://github.com/gitbrent/PptxGenJS | MIT | Editable deck generation with masters |
| scrcpy | https://github.com/Genymobile/scrcpy | Apache-2.0 | `scrcpy --no-playback --record=phone.mp4` |
| promptfoo | https://www.github.com/promptfoo/promptfoo | MIT | LLM eval harness (`is-json`, `llm-rubric` with a Groq grader) |
| Toxiproxy | https://github.com/Shopify/toxiproxy | MIT | TCP fault injection |
| AI4Bharat IndicConformer (roadmap only) | https://github.com/AI4Bharat/IndicConformerASR | MIT | Future on-prem Odia ASR; not in this build |

---

## 17. Testing strategy: every claim in the deck comes from a test

### 17.1 The test pyramid

| Layer | Tool | Scope |
|---|---|---|
| Unit (TS) | **Vitest** | Detector (golden replays), TriageRules, ranking and destination logic, ClaimGuard, SMS parser, ULID merge, timers |
| Component | Testing Library | Approval card, closed-loop chips, incident card field states, offline banner |
| Unit and integration (Python) | **pytest** (+ pytest-asyncio, httpx, testcontainers or the compose DB) | Geo: travel-time fixtures (Berhampur→MKCG and similar, ±10%, with a frozen extract and a route-hash snapshot). Optimiser: a 5-node MCLP with a hand-computed optimum. SimPy determinism under a seed. EdgeTTSService fallback. Takeover gate |
| Contract | `packages/contracts` → OpenAPI; **schemathesis** against FastAPI; a CI diff of generated vs served OpenAPI | Web ↔ geo ↔ agents payloads |
| Agent graph | Vitest + test DB | Hospital timeout → escalate to #3; **dispatch never waits on the hospital**; interrupt/resume idempotency (resume twice gives no duplicate contact); parallel interrupts |
| Web E2E | **Playwright**, multi-context (Ops + Hospital + SOS in one test, `recordVideo` per context) ([Playwright videos](https://playwright.dev/docs/videos)) | The full 12-step flow; approval; accept/decline; takeover by text |
| Mobile E2E | **Maestro** YAML flows; recommended for Expo over Detox, whose Expo support is community-driven ([pkgpulse](https://www.pkgpulse.com/guides/detox-vs-maestro-vs-appium-react-native-e2e-testing-2026)) | Crash alert → cancel; crash alert → escalate; manual SOS; bystander report; offline SMS fallback (composer opens, prefilled body matches RG1) |
| LLM evals | **promptfoo** with Groq providers; `is-json` with schema, `javascript` field-accuracy asserts, `llm-rubric` (grader set to a Groq model with its own `apiBaseUrl`), `not-contains` for forbidden advice ([promptfoo](https://promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric)) | Extraction accuracy; no unsupported claims; no "move the victim"; red-team cases |
| Voice evals | Custom runner over a synthetic call corpus | WER per language × SNR; per-turn latency p50/p95; escalation correctness |
| Load | **k6** | 200 concurrent SOS POSTs; 500 WebSocket subscribers |
| Bad network | Chrome throttling, emulator netspeed, netem, Toxiproxy, airplane mode | §11.8 |

### 17.2 Acceptance criteria by feature

| Feature | Acceptance criteria (each must pass before demo recording) |
|---|---|
| Crash detection | On the held-out replay set: report precision, recall, false alerts per riding hour and escalated false alerts, by slice. **Zero alerts on the phone-drop-on-floor and speed-breaker CSVs, or the failure is documented.** The alert fires within 10 s of the labelled impact on staged positives |
| Countdown | "I'm OK" cancels within one tap and logs `CANCELLED_BY_USER`. Timeout posts the incident within 2 s when online |
| ULID merge | The same ULID via POST + SMS + PTT gives **exactly one incident** with three channel events (Toxiproxy-induced retries included) |
| SMS path | An RG1 message via the mock and via the real gateway phone creates or merges the incident within 5 s of webhook receipt. A malformed SMS is stored and flagged, never dropped |
| Offline app | With airplane mode on: the detector, countdown, instructions, nearest-hospital list, map and SMS composer all work. The outbox flushes on reconnect with no duplicates |
| Voice: core | A Hindi/Hinglish scripted call produces the incident fields (location, victims, conscious, breathing, bleeding, trapped) with **field-level F1 reported**. Mouth-to-ear p50 and p95 reported |
| Voice: barge-in | The caller interrupting mid-sentence stops TTS within ~300 ms (measured) |
| Voice: escalation | All §10.5 triggers cause `request_human` in tests. Odia selection routes to a human |
| Takeover (text) | Operator text is spoken in the caller's voice language within 2 s. The AI produces no output while muted. Hand back restores the AI |
| Takeover (audio) | Operator and caller hear each other and STT continues. If not achieved, documented as a limitation, with the text takeover shown |
| ClaimGuard | **Unsupported-claim rate = 0** across the eval corpus and red-team prompts. A unit test per blocked pattern |
| Triage | Each rule has a test. Rule IDs appear in the UI |
| Dispatch approval | A proposal never executes without a recorded approval. Reject requires a reason. Every approval is audited |
| Hospital loop | Parallel contact of the top 2. Seeded A accepts, B declines with a reason, C times out and the system escalates. Acceptance always has `responder_name`. Dispatch time is unaffected by hospital latency |
| Destination logic | A test fixture where the nearest facility is a PHC and the capable one is MKCG: the recommendation shows both, with the delta and the no-transfer warning. The trade-off guard triggers above Δ |
| SLA timers | The NHAI 10-min timer starts at unit acknowledgement for NH incidents within 10 km. NAS intervals are computed correctly in a fixture timeline |
| Realtime | An event reaches Ops, Hospital and the caller within 1 s locally (k6 WebSocket fan-out p95 < 1 s) |
| Public API | `http_req_duration p(95) < 300 ms` at 200 concurrent SOS POSTs |
| Planning | Coverage classes match the hand-checked segments. MCLP matches the optimum on the toy instance. The closure what-if changes the matrix (an `exclude_polygons` test). SimPy is reproducible under a seed |
| Demand model | Beats the historical-mean baseline on held-out synthetic data, or is reported honestly if not. The model card says SYNTHETIC |
| Labelling | Snapshot tests confirm REAL/SIM badges render on every simulated layer and card |
| Security basics | Public endpoints are rate-limited. RBAC denies hospital users Ops routes. `audit_events` and `incident_events` reject UPDATE/DELETE |

### 17.3 LLM and voice eval corpus

The corpus has **60–100 synthetic calls** covering:
- scenario;
- language: en-IN, hi, Hinglish, plus Odia prompts tested only for routing;
- caller type: victim, bystander, yes/no-only;
- location style: GPS, km stone, landmark, ambiguous carriageway.

How it is built:
1. Write the ground-truth JSON first.
2. Have an LLM write the transcripts.
3. Synthesise audio with Edge TTS voices.
4. Mix in road, traffic and wind noise at **SNR 20/10/5 dB** with ffmpeg `amix`. The noise source, such as MUSAN, is not verified.

Report:
- field-level precision, recall and F1;
- location-confidence calibration;
- the correct-escalation rate;
- **unsupported-claim rate**;
- WER by language × SNR;
- latency.

Synthetic TTS audio is easier than real callers. Say so in the README, and add a small set of team-recorded real-voice calls as a second slice. EVA-Bench notes that voice-agent results depend on configuration ([arXiv 2605.13841](https://arxiv.org/pdf/2605.13841)). `pnpm report` writes `docs/results.md` from the eval JSON so the README, deck and video quote identical numbers.

---

## 18. The four deliverables, drafted

### 18.1 Idea submission (PPT, 8 points), with content ready to paste

| # | Point | Draft content |
|---|---|---|
| 1 | **Theme** | Theme 3: Emergency care that saves crash victims. It also serves Theme 2 users, since two-wheeler riders and pedestrians are 68.1% of deaths (MoRTH RAI 2025). |
| 2 | **Problem definition** | On rural Indian highways, the crash-to-care chain breaks at every hand-off. About 1 in 4 highway ambulance requests never reach the scene (~72% arrival on core highways). Those that arrive take 25–35 min, and victims go to the nearest hospital "irrespective of having a trauma facility", then get referred onward, with ≈60+ min to emergency care (ISRO NRSC–AIIMS Jodhpur, 2024). NAS 2026 mandates "coordinate with facilities to ensure readiness" but gives no mechanism to confirm it. MoRTH's own Table 10.2 lists "no automatic linkage with trauma care and hospitals", manual geo-tagging and no multi-agency integration. In Odisha, 108 cannot move a patient after stabilisation, so **the first hospital is the last hospital**. Budget phones have no crash detection, and 1,921 Odisha villages have no mobile coverage. |
| 3 | **Road users and place** | Two-wheeler riders and pillions (47.7% of deaths), car occupants, and bystanders as first responders. The responders and operators are 112/108 call-takers, ambulance crews, hospital EDs and district planners. Pilot place: **Ganjam district, Odisha**, on corridor A Berhampur–Aska–Bhanjanagar (NH-59) and corridor B Berhampur–Digapahandi–Taptapani (SH-17/NH-326). Both are IEMS camera corridors. Ganjam is a top-100 accident district (391 deaths in 2024), and 91% of its people speak Odia as a first language. |
| 4 | **Proposed solution** | **RescueGrid**: one shared incident record with five surfaces. (1) **Raksha Setu** app: budget-Android crash detection, a 30 s cancel countdown, a triage packet, and a voice → push-to-talk → SMS → 112 ladder. (2) The **"Call RescueGrid" real-time voice agent** (Pipecat + Silero VAD + Groq Whisper + gpt-oss + Edge TTS) that a human operator can take over. (3) The **Ops dashboard**, where parallel AI agents propose dispatch and contact suitable hospitals, every action is closed-loop (sent → acknowledged → accepted/declined/timed-out) and a human approves. (4) The **hospital portal** with accept/decline/clarify and handover. (5) The **planning dashboard**: segment coverage by network time, an MCLP/p-median ambulance optimiser, first-responder gaps, hospital suitability, SimPy what-ifs. Plus NHAI 10-min SLA tracking and a mock PM-RAHAT/e-DAR packet. It complements 112/108 and never replaces them. |
| 5 | **Novelty** | (a) **Closed-loop, parallel coordination**: hospital contact runs beside dispatch, never delays it, and never claims acceptance without a named confirmation. (b) **Appropriate-not-nearest routing** built for Odisha's no-transfer rule. (c) **Works without data**: SMS, push-to-talk and 112 merge into the same incident through a client-generated ID. (d) **Real-time voice intake with human takeover**, in Hindi, Hinglish and English, with Odia prompts. (e) **Readiness planning linked to live operations**: the same ranking code powers live dispatch and what-if planning. (f) **Built to official benchmarks**: the NAS KPIs, ERSS push API and SC 26 May 2026 directions. We do not claim to be first to connect 112, ambulances and hospitals. |
| 6 | **Road safety impact** | It targets the delays the evidence names: crash-to-alert, unconfirmed dispatch, wrong first hospital and unmeasured intervals. Trauma-centre care cuts the risk of death by ~25% (NEJM 2006), so getting the first destination right matters. Pilot metrics: crash/SOS-to-incident time; time to control-room acknowledgement; dispatch time against NAS <3 min; call-to-scene against <20 min and the NHAI 10-min norm; % of P1/P2 victims whose first destination was trauma-capable; % of hospital contacts confirmed; false alerts per 1,000 rides. **No lives-saved claim.** |
| 7 | **Evidence** | MoRTH RAI 2025 (1,84,769 deaths, 71.5% rural, Table 10.2); NHM NAS 2026 (pp.20, 29–32, 53–55, 60–61); MHA ERSS 2.0 (push API, channels, RT caps); SC 2026 INSC 567 (helplines into 112, GPS into 112, trauma registry, facility grading); Giribabu 2024; Dandabathula 2024 (10.5% of an 805 km NH circuit beyond 30 min); Kerala 2024 (2% of responders trained); Odisha's 108 private-hospital/no-transfer order; plus our own measured detector, voice and system results. |
| 8 | **Feasibility** | Runs fully on a laptop (Next.js, Expo, Pipecat, LangGraph.js, FastAPI, Postgres/PostGIS, Valhalla), with Groq as the only paid API. Real Ganjam roads and facility locations; simulated ambulances, capabilities and acceptance are labelled. Adapters for ERSS/108/e-DAR are simulated because no public APIs exist. Pilot hosts: the Ganjam District Road Safety Committee, Odisha's 108 operator under NHM Odisha, NHAI's Bhubaneswar regional office/1033, and IIT Madras CoERS for validation (it holds an MoU with Odisha). Rider hardware cost: ₹0. |

Build the PPT with PptxGenJS (`decks/build.ts`): one title slide plus 8 content slides using a shared master, with screenshots from `pnpm deck:assets`.

### 18.2 PoC repo README: the 8-section skeleton

The hackathon brief requires the README to cover architecture, setup, datasets/components, results and failure conditions, demo/pitch links, and team.

1. **Overview and novelty.** A one-paragraph pitch, Theme 3, and a 30–90 s GIF of the closed loop. Links to the demo video, the pitch deck and the idea PPT. A "what we do NOT claim" box.
2. **Problem, users and place.** The Ganjam corridors map, evidence bullets with citations (the E-table subset), and the real-vs-simulated statement.
3. **Architecture.** A Mermaid diagram covering the app, web, voice bot, agents, geo, realtime, db and tiles. The agent responsibility and authority table. The incident lifecycle and closed-loop state machine. The Pipecat ↔ LangGraph split. ULID idempotency.
4. **Setup (local, Windows-first).**
   - Prerequisites: Node 22+, pnpm, Python 3.12 + uv, Docker Desktop, Android platform-tools, scrcpy.
   - Run `cp .env.example .env` and add `GROQ_API_KEY`.
   - Run `docker compose up -d` (db, valhalla, martin, geo, realtime, agents, sms-mock).
   - Run `pnpm i && pnpm db:migrate && pnpm seed --scenario ganjam`.
   - Run `pnpm dev` (web) and `uv run services/voice/bot.py`.
   - For mobile: `npx expo run:android`, plus `adb reverse tcp:8081 tcp:8081`, `adb reverse tcp:3000 tcp:3000`, `adb reverse tcp:7860 tcp:7860` and `adb reverse tcp:4000 tcp:4000`.
   - Optional real SMS gateway phone steps.
   - `pnpm demo:seed` resets the database for the 12-step demo.
5. **Datasets and components.** A table of each dataset with its source, licence, date and **REAL / UNVERIFIED / SIMULATED / SYNTHETIC** status (OSM ODbL, MoRTH, NAS, facilities, police/fire, simulated ambulances/Rakshak/capabilities, synthetic crash history). The models used (Groq gpt-oss-20b/120b, whisper-large-v3, Prompt Guard 2, Edge TTS voices) and the libraries with licences.
6. **Test results (generated by `pnpm report`).** Detector metrics by slice; voice extraction F1, WER × SNR and latency p50/p95; unsupported-claim rate; E2E pass rate; k6 latencies; planning results (coverage, optimiser A/B, SimPy distributions), all labelled simulated.
7. **Failure conditions and limitations.**
   - No real 112/108/e-DAR APIs; the adapters are simulated.
   - OEM background kills; iOS not supported.
   - The SMS composer needs a tap.
   - Staged drops are not crashes; public datasets are pedestrian-fall proxies.
   - Odia ASR is not supported (Odia goes through human takeover).
   - edge-tts is unofficial.
   - Groq rate limits.
   - Audio takeover status.
   - Capability data is simulated.
   - Triage rules are pending clinical review.
   - The ETA multipliers are assumptions.
8. **Team and responsibilities, roadmap and licence.** Who built what, the pilot plan, contracted TTS, Odia ASR research, PSTN via Exotel, real hospital onboarding, and the licence (MIT for your code; note the third-party licences, including LGPL edge-tts).

### 18.3 Demo video storyboard (≤ 2:00; 20 s problem, 70 s solution, 30 s impact)

The capture pipeline:
1. Run `pnpm demo:seed`.
2. A Playwright script drives Ops, Hospital and Planning at 1920×1080 with deliberate pacing.
3. scrcpy records the phone (`scrcpy --no-playback --record=phone.mp4`).
4. Write the voiceover script.
5. Generate the voiceover with Kokoro-82M or Edge TTS en-IN.
6. Caption it with Groq Whisper.
7. Assemble in Remotion (`<Series>`, picture-in-picture, captions, a "Simulated data" badge) ([scrcpy](https://github.com/Genymobile/scrcpy/blob/master/doc/recording.md); [Remotion captions](https://www.remotion.dev/docs/captions/api)).
8. Render at h264 and check the length is ≤120 s.

**Check Remotion's licence terms before use** ([Remotion licence](https://www.remotion.dev/docs/license)). OBS or Cap are the manual fallback.

| Time | Scene | On screen | Voiceover (draft) |
|---|---|---|---|
| 0:00–0:07 | **Hook** | Dusk footage of a two-lane Ganjam highway (self-shot); ticker "1,84,769 deaths in 2025: India's highest ever" | "Every day, about 506 people die on India's roads, most of them on rural highways." |
| 0:07–0:14 | **The broken chain** | Animated chain: crash → call → ambulance → hospital, with two links snapping. Stat cards: "~1 in 4 highway ambulance calls never reach the scene", "nearest hospital, regardless of trauma capability" | "On highways, a quarter of ambulance calls never arrive, and victims go to the nearest hospital, whether or not it can treat them." |
| 0:14–0:20 | **Odisha's twist** | Text: "Odisha: 108 cannot transfer after stabilisation. The first hospital is the last hospital." | "In Odisha, that first choice is final." |
| 0:20–0:30 | **Crash** | Phone PiP: Ride Mode → Demo Mode replay (caption "replayed sensor log; staged drop, no vehicle") → red countdown → nobody cancels | "Raksha Setu turns any budget Android into a crash detector. No response in 30 seconds, so it calls for help." |
| 0:30–0:45 | **The call** | Voice screen: orb, Hindi/Hinglish exchange, bilingual transcript; Ops incident card fills field by field with confidence chips | "The rider, or any bystander, talks to RescueGrid's voice agent. It gets the location, the km stone and the injuries, and builds one shared incident in real time." |
| 0:45–0:58 | **Parallel agents** | Ops Trace panel: Location ✓, Triage P1 (Rule T2), Hospital Agent contacting MKCG + Chhatrapur DHH; Chhatrapur declines ("no neurosurgeon"), MKCG accepts (named responder) | "Agents work in parallel. Two hospitals are contacted at once. One declines, one confirms, and every answer is recorded." |
| 0:58–1:08 | **Human authority** | Approval card "Dispatch ALS-07, ETA 14 min" → operator presses A; NHAI 10-min timer starts; "Nearest vs Recommended" card with the no-transfer warning | "AI proposes. A human approves. And RescueGrid shows why the capable hospital beats the nearest one." |
| 1:08–1:18 | **Ambulance and handover** | TripsLayer ambulance moving; hospital portal pre-arrival card, ETA ticking; caller hears the confirmed status; handover timestamp | "The hospital prepares before arrival. The caller hears only confirmed updates." |
| 1:18–1:26 | **No network** | Airplane mode on: SMS composer with the RG1 code → the same incident gains an SMS channel badge; "Take over" by the operator | "No data? It falls back to SMS and 112, on the same incident. And a human can take over the call at any moment." |
| 1:26–1:30 | **Timeline** | Audit timeline with AI/Human/System badges | "Every step is timestamped and auditable." |
| 1:30–1:45 | **Readiness** | Planning: corridor segments red/amber; fleet slider +2 → segments turn green; "SIMULATED fleet" badge | "Before the next crash, planners see which stretches can't get care fast enough, and test where ambulances should go." |
| 1:45–1:55 | **Results** | Measured table: detector recall/false alerts per hour (incl. night and rain), voice F1, latency p50, unsupported claims = 0; one "where it fails" line | "Here's what we measured, including where it fails." |
| 1:55–2:00 | **Ask** | "Pilot: Ganjam corridors · 108 · District Road Safety Committee · CoERS" + logo | "RescueGrid. From crash to care, with no broken links." |

### 18.4 Pitch deck (≤10 slides, opening with novelty)

| # | Slide | Content |
|---|---|---|
| 1 | **Novelty: "The first hospital is the last hospital"** | One line: *closed-loop, parallel crash-to-care coordination that works without data*. Six novelty chips (closed loop, appropriate-not-nearest, offline ladder, real-time voice with human takeover, planning linked to live ops, built to NAS/ERSS/SC). Hero screenshot of Ops with the approval card |
| 2 | **Problem and evidence** | E1, E19, E20, E21, E27, plus MoRTH Table 10.2 gaps; verified sources in the footer |
| 3 | **Users and place** | Ganjam corridor map (real OSM) with facilities (real) and simulated units; user list; language split |
| 4 | **Solution: one incident, five surfaces** | Architecture flow (app/voice/web/SMS/112 → shared record → Ops/Hospital/Planning) |
| 5 | **It works: the live loop** | 4–6 screenshots in sequence: countdown → voice → incident card → hospital accept → dispatch approval → handover |
| 6 | **Safe AI: proposes, never decides** | Authority table, ClaimGuard, approved instructions, audit; "unsupported-claim rate = 0 (measured)" |
| 7 | **Built for no network** | Mode ladder, RG1 SMS, Odisha's 1,921 uncovered villages, dashboard degraded states |
| 8 | **Readiness planning** | Coverage before/after (SIMULATED fleet), MCLP/p-median, SimPy distributions; "no lives-saved claims" |
| 9 | **Results, including failures** | Detector by slice, voice metrics, latency, load; "where it fails" |
| 10 | **Feasibility, scale and team** | Pilot hosts, integration path (ERSS push, 108 adapter, e-DAR/TMS IDs), the SC 26 May 2026 directions it serves, costs (§19), team roles, ask |

Generate both decks with PptxGenJS: editable text, a shared master and dashboard-matching tokens. Export PDF via `soffice --headless --convert-to pdf`. Marp and Slidev PPTX exports are image-per-slide, so avoid them.

### 18.5 Mapping to the marking rubric

The weights are as restated from the hackathon brief in the earlier research. There is no public URL, so confirm them against your copy of the guidelines.

| Criterion (weight) | Where the marks come from |
|---|---|
| Road safety impact (25%) | E-table evidence; the destination logic under Odisha's rule; pilot metrics tied to NAS/NHAI benchmarks; honest no-lives-saved stance |
| PoC (20%) | The full local loop: app → voice → agents → Ops/Hospital → planning; real phone; reproducible seed; tests |
| Novelty (10%) | Closed-loop parallel coordination, offline ladder, voice with takeover, planning linked to live ops (slide 1 and video 0:45–1:26) |
| Technical soundness (10%) | Authority boundaries, deterministic safety code, strict schemas, ULID idempotency, push architecture, measured latency |
| Problem and evidence (10%) | Verified primary sources with page numbers; the dropped-claims discipline (§3.2) |
| Feasibility and pilot readiness (10%) | Named Odisha hosts, simulated adapters ready for real APIs, cost table, SC/NAS/ERSS alignment |
| Demo video (10%) | §18.3 storyboard |
| Scalability and cost (5%) | Software only, ₹0 rider hardware, district-replicable seed pipeline (OSM + facility lists) |

---

## 19. Deployment pathway, stakeholders and costs

### 19.1 Pilot hosts and stakeholders

| Host | Role | Why they would adopt |
|---|---|---|
| **Ganjam District Road Safety Committee**, backed by Odisha's Commerce & Transport Department / STA | Pilot host | Already runs PM-RAHAT locally ([OdishaBytes](https://odishabytes.com/odisha-govt-to-implement-pm-rahat-scheme-for-road-accident-victims/)) |
| **NHM Odisha / the 108 operator** | Dispatch adapter; empanelled-hospital tagging | The Odisha order already asks for empanelled-hospital tagging in dispatch (E27) |
| **Odisha 112 ERSS** | Push-API integration | ERSS 2.0 recommends push (E15); the SC requires 112 integration (E17) |
| **NHAI Bhubaneswar RO / 1033** | NH incidents; 10-min SLA evidence | Needs proof against its 10-minute norm (E26) |
| **Hospitals** | Onboarding | MKCG, the DHH, the SDH and empanelled private hospitals, under PM-RAHAT designation |
| **Rakshak** | Bystander distribution | Its planned 108 link ([Palladium](https://thepalladiumgroup.com/news/Bridging-Safety-Gaps-A-Community-Led-Road-Safety-Movement-Unfolds-in-India)) |
| **IIT Madras CoERS** | Validation | MoU with Odisha signed 23 Dec 2024, with ₹4.52 cr released ([OdishaBytes](https://odishabytes.com/odisha-recorded-18-road-accident-deaths-each-day-in-2025-minister-informs-assembly/amp)) |
| Two-wheeler dealers, gig and delivery fleets, insurers | Rider distribution | IRDAI's 2022 telematics add-on rules ([Business Standard](https://business-standard.com/article/economy-policy/irdai-permits-general-insurers-to-add-tech-led-add-ons-in-motor-od-cover-122070600551_1.html)) |

**Pilot design:** two corridors, a rider cohort (for example 1,000 riders), the corridor-relevant hospitals and 108 units, over 3 months.

**Pilot metrics:**
- SOS-to-incident time;
- time to acknowledgement;
- dispatch time;
- call-to-scene time;
- the share of P1/P2 victims whose first destination was capable;
- the hospital confirmation rate;
- false alerts per 1,000 rides;
- the voice-intake escalation rate.

**Integration needed for real deployment:**
- ERSS push credentials;
- a 108 CAD API or a manual bridge desk;
- hospital onboarding with verified capability profiles;
- e-DAR/TMS access through MoRTH/NHA;
- contracted TTS and ASR;
- an Exotel/SIP number subject to TRAI A2P review.

### 19.2 Costs

| Item | PoC (local) | Pilot (estimate) |
|---|---|---|
| Infrastructure | Your laptop + Docker: ₹0 | State data centre/NIC cloud VM(s) for Postgres/PostGIS, Valhalla, the voice bot and web. The earlier research estimated ~₹2–5k/month for database and hosting plus ~₹2–4k/month for a routing VM at pilot scale, **labelled as an estimate** |
| LLM / STT | Groq usage. Whisper large-v3 is $0.111 per audio-hour ([Groq STT](https://console.groq.com/docs/speech-to-text)); gpt-oss token pricing was not captured, so check the console. **Buy a Developer key** for rate limits | Per-call cost to measure in the pilot |
| TTS | edge-tts: free, unofficial | Contracted TTS (cost to quote) |
| SMS | One Android phone + SIM (SMS gateway) | Gateway phones or an SMS aggregator; a fraction of a rupee per SMS (earlier estimate) |
| Rider hardware | ₹0 | ₹0 |
| People | Team | 1–2 for O&M post-pilot. The earlier estimate was **under ₹1 lakh/year per district** for software running costs, labelled as an estimate |

The budget context: MoRTH's "road transport and safety" head is only about ₹400 cr ([PRS](https://prsindia.org/budgets/parliament/demand-for-grants-2026-27-analysis-road-transport-and-highways)). RescueGrid is therefore pitched as riding on funded programmes (PM-RAHAT, 112 ERSS, NHM 108, NHAI 1033) rather than asking for a new budget line.

---

## 20. Risks and mitigations

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| Deadline is today | High / fatal | Submit the idea PPT first (§18.1); confirm on the portal (§1) |
| No 112/108/e-DAR APIs | Certain / medium | Simulated adapters behind clean interfaces; ERSS push webhook shape; say so |
| Groq rate limits or model churn | High / high | §9.3; paid key; fallback models; caching; no preview model on the critical path |
| edge-tts outage | Medium / high | Timeout → cached phrases → text mode; README disclaimer |
| Odia voice gap (91% Odia district) | Certain / high for pitch credibility | Odia UI/SMS/prompts; immediate human takeover; honest framing; Odia ASR as the pilot research item |
| Audio takeover too complex | Medium / medium | Text takeover built first and always demoed; audio relay timeboxed |
| WebRTC in Docker on Windows | High / medium | Run the bot natively |
| False crash alerts | High / medium | Multi-signal gate, classifier, 30 s countdown, measured false alerts per hour, manual SOS always available |
| Detector never sees a real crash | Certain / medium | Staged protocol, explicit splice disclosure, proxy datasets labelled |
| OEM background kills | High / medium | Foreground service, keep-awake for the demo, README warning |
| Hospital does not respond | Medium / high | Timeout and escalate; dispatch never waits |
| Bad GPS | Medium / medium | Fuse km stone, landmark and pin; confidence radius; one clarifying question; human confirmation |
| AI misunderstanding | Medium / high | Strict schemas, read-back confirmation, takeover triggers, ClaimGuard |
| Stale or simulated hospital data | Certain / medium | Freshness badges, SIM labels, verified flags |
| Privacy | Medium / high | No background tracking; profile stays on device until SOS; minimum-necessary pre-arrival data; RBAC; audit; opt-in help log |
| Fake or prank reports | Medium / medium | Rate limits, device fingerprinting, Prompt Guard on text, operator judgement |
| Supply-chain compromise in npm | Low / high | Exact pins, audit, lockfile review |
| Overclaiming in the pitch | Medium / high | §3.2 discipline; "what we do NOT claim" slide and README box |
| Triage rules challenged clinically | Medium / medium | Labelled "protocol-inspired, pending clinical review"; rules are transparent with IDs |
| TRAI A2P rules for AI calls | Applies to the pilot | No outbound PSTN in the PoC; regulatory review before the pilot |
| Theme 3 crowded with crash-SOS entries | Medium / medium | Lead with the coordination novelty, not detection |

---

## 21. Open items and verification checklist

| # | Item | How to verify | When |
|---|---|---|---|
| 1 | Submission deadline and timezone | Official PanIIT/CoERS portal | Now |
| 2 | Marking weights and deliverable formats (8 idea points, README sections, video ≤2 min, deck ≤10 slides) | Your copy of the official guidelines | Now |
| 3 | `or-IN` voices in edge-tts | `edge-tts --list-voices \| findstr or-IN` | Day 1 |
| 4 | Groq org limits and a paid key | console.groq.com `/settings/limits` | Day 1 |
| 5 | Pipecat 1.19 API names (Flows NodeConfig, aggregator params, TTS helpers, `prompt` support in GroqSTT settings) | docs.pipecat.ai API reference | Day 1 |
| 6 | RN SmallWebRTC transport version and peer dependencies for Expo SDK 58 | `npm view`; RN docs | Day 1 |
| 7 | LangGraph.js + Postgres checkpointer package names and versions; Next.js 15 vs 16; Better Auth, pg-boss, Socket.IO versions | npm | Scaffold |
| 8 | Geofabrik Eastern Zone includes Odisha | Inspect `.poly` | Scaffold |
| 9 | h3-pg function names (v4) in the PostGIS image | `\dx` and the function list | Scaffold |
| 10 | Human-in-the-Loop shadcn component API | `npx shadcn view` | UI build |
| 11 | START/SALT and WHO BEC primary texts for the triage rules | WHO BEC materials; SALT guideline | Before the pitch |
| 12 | PM-RAHAT S.O. 2489(E) primary text (SOP wording, 24/48 h rules) | MoRTH PDF | Before the pitch |
| 13 | Odisha 108 order full text (no-transfer rule) | NHM Odisha / H&FW Dept | Before the pitch |
| 14 | Ganjam facility capabilities and CHC coordinates (Aska, Hinjilicut, Digapahandi, Polasara, Kabisuryanagar) | ABDM HFR, NHM Odisha lists, PM-JAY finder | Seed build |
| 15 | Current BSKY/PM-JAY empanelment for Berhampur hospitals | bsky.odisha.gov.in; PM-JAY finder | Seed build |
| 16 | Named black-spot squares geocoded | Manual geocoding + source note | Seed build |
| 17 | aiortc honours Opus bitrate/FEC caps | Inspect `getStats` at a throttled link | Network tests |
| 18 | `tc netem` usable on Docker Desktop/WSL2 | Try `--cap-add NET_ADMIN` | Network tests |
| 19 | Remotion licence eligibility | remotion.dev/license | Video |
| 20 | DIGIPIN official licence | Repo LICENSE | Scaffold |
| 21 | Whether the "54%/1.9%" paper exists | Ask the original source | Optional; otherwise keep it dropped |
| 22 | Latency of Edge TTS from India; measured mouth-to-ear | Pipecat metrics | Voice build |

---

## 22. Suggested build order for one end-to-end build

This is a sequence for a single continuous build. Nothing is cut or deferred; everything in §6–§18 ships. The order front-loads the pieces that unblock others and the riskiest unknowns.

| Step | Build | Why now |
|---|---|---|
| 0 | Confirm the deadline. If it is today, produce the idea PPT from §18.1 via PptxGenJS and submit | Protects the entry |
| 1 | Monorepo scaffold, docker-compose (db, valhalla, martin), Drizzle migrations, the contracts package, `.env`, Groq key check, the edge-tts voice list check | Unblocks everything; resolves day-1 unknowns |
| 2 | Ganjam seed pipeline: OSM extract + Overpass cache → corridors, 500 m segments, km markers, facilities, police/fire, places gazetteer; simulated units, Rakshak and capabilities with labels | Every surface needs data |
| 3 | Incident core: ULID upsert API, `incident_events` + NOTIFY, the realtime service, Ops skeleton with queue and map, the REAL/SIM legend | The shared record is the product |
| 4 | **Voice agent**: Pipecat bot with SmallWebRTC, Silero, Groq STT/LLM, EdgeTTSService + cached phrases, Flows nodes, tool bridge → incident; web `/sos` call screen with transcript | Your priority #1 and the riskiest integration |
| 5 | LangGraph `incidentGraph`: intake extraction (strict JSON), normalize (Location + TriageRules), the documentation timeline, ClaimGuard | Turns the call into structured state safely |
| 6 | Dispatch and hospital agents with interrupts, pg-boss timeouts, the dispatch/crew simulator, the hospital portal plus simulated hospital bot, approval cards, closed-loop chips, the destination card with the Odisha rule, the SLA timers | Your priorities #2–#4; the core novelty |
| 7 | Human takeover: text takeover, then the audio-join attempt; escalation triggers | Completes the voice story |
| 8 | Low-network ladder: SMS mock + parser, the real gateway phone, `/sos/lite`, degraded badges, Toxiproxy tests | First-class requirement |
| 9 | Raksha Setu app: Ride Mode, Logger, `packages/detector` + replay CLI, countdown, manual SOS, outbox, SMS composer, offline pack, RN voice call, bystander mode, status sheet, Odia/Hindi/English | Your priority #7, built on a stable backend |
| 10 | Ride-data collection plus the staged protocol; classifier training → m2cgen; detector evaluation | Needs the Logger; runs while other work continues |
| 11 | Planning: Valhalla matrices, Module 1 coverage, Module 4 suitability, Module 5 click-to-simulate (shared ranking), the Module 2 optimiser, Module 3 responder gaps, Module 6 what-ifs + SimPy, the synthetic demand model + SHAP, the Planning Assistant | Your priorities #5–#6 |
| 12 | UI polish to the §15 system; the `/story` page; accessibility pass | Judges see quality |
| 13 | Full test suite, evals (promptfoo, voice corpus with noise), k6, bad-network runs; `pnpm report` → `docs/results.md` | Produces the numbers for the deck and video |
| 14 | README (§18.2), the pitch deck (§18.4) and the regenerated idea PPT, with assets from `pnpm deck:assets` | Uses real measured numbers |
| 15 | Demo video (§18.3): seed → Playwright + scrcpy capture → Remotion; check ≤120 s | Last, so it shows the finished product |
| 16 | Live-pitch rehearsal with the real SMS phone and a recorded backup | The jury round |

---

## Conclusion

The research changes what "winning Theme 3" means. In 2026 India wrote down the emergency chain in unusual detail:
- NAS specifies the workflow and the KPIs;
- ERSS 2.0 specifies push integration;
- the Supreme Court set three-month deadlines for 112 integration, ambulance GPS feeds, trauma registries and facility grading;
- MoRTH published its own list of what its data system cannot yet do.

What none of these documents provides is the mechanism that confirms each hand-off. That is the space RescueGrid occupies, and it is why the pitch should lead with the closed loop and Odisha's "first hospital is the last hospital" rule rather than with the crash detector or the voice agent. Both are necessary components, but neither is novel on its own.

The second insight concerns credibility. The 91% Odia-speaking pilot district, simulated hospital data, an unofficial TTS endpoint and a detector that has never seen a real crash could all become weaknesses if they are hidden. Stated openly, with measured results by slice, an unsupported-claim rate of zero, and every simulated layer badged, they become evidence of the technical soundness and feasibility judges reward, and of the discipline a district committee would need before trusting the system with a real victim.
