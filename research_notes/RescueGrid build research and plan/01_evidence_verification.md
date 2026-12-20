# RescueGrid evidence verification: primary sources for every pitch-deck statistic

Research date: 2026-12-20. Method:
- I downloaded and text-extracted four primary PDFs: the MoRTH RAI 2025 report, the NHM/NHSRC NAS 2026 guidelines, the MHA ERSS 2.0 guidelines and the SC order of 26 May 2026. Quotes and page numbers below come from those extracts.
- I pulled the PubMed metadata and PMC full text for the Indian studies.
- I used web searches for the rest.

Page numbering:
- "PDF p." means the page index in the PDF file.
- In the NAS guidelines, PDF pages equal printed pages.
- In MoRTH RAI 2025, printed page = PDF page − 31 (for example, printed p.128 is PDF p.159).

Status labels:
- **VERIFIED** means confirmed in the primary text.
- **CORRECTED** means the source says something different from the user's version.
- **UNVERIFIED** means no source was found; keep it off slides or flag it as such.

## 1. MoRTH "Road Accidents in India 2025": release date, headline figures, e-DAR data-quality caveats

### Takeaway
Every headline number the user quoted is VERIFIED in the official PDF. The only correction is the release date: the report came out in **December 2026** (news coverage dates it to Friday 11 Dec 2026), not November.

The report also contains an official table of e-DAR data-quality problems (Table 10.2). It matches the user's list almost word for word. It is a strong, citable statement of the gap RescueGrid addresses: hospital linkage, geo-tagging, multi-agency coordination and audit trails.

### Cited Findings
- **Official PDF:** https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf. It is published by the MoRTH Transport Research Wing and compiled from State/UT police returns — [MoRTH RAI 2025 PDF](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Release date:** news reports say MoRTH released it on Friday 11 December 2026. Coverage is dated 12–16 Dec 2026. The user's "November 2026" is wrong — [Autocar India](https://www.autocarindia.com/industry/india-records-504-lakh-accidents-and-185-lakh-fatalities-in-2025-441596); [ETV Bharat, 12 Dec 2026](https://www.etvbharat.com/en/bharat/road-accidents-in-india-claimed-one-point-eight-five-lakh-lives-in-2025-according-to-ministry-of-road-transport-and-highways-enn26121204944); [Autocar Pro](https://www.autocarpro.in/news/road-accidents-in-india-rise-33-percent-to-504-lakh-in-2025-fatalities-increase-43-percent-to-185-lakh-136594)
- **Headline totals (VERIFIED):** 5,03,945 accidents (+3.3%), 1,84,769 killed (+4.3%) and 4,94,321 injured (+4.9%), against 4,87,707 / 1,77,175 / 4,71,441 in 2024 (Highlights, PDF p.22; Table 1.1, PDF p.30). 1,84,769 ÷ 365 ≈ 506 deaths per day — [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Rural share (VERIFIED):** "71.5%" of deaths were in rural areas (Highlights, PDF p.23) — [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Over-speeding (VERIFIED):** linked to 70.4% of persons killed across all roads (PDF p.22 and Table, PDF p.78) — [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Over-speeding on National Highways (VERIFIED):** 75.6% of NH accidents and **76.5% of NH fatalities** in 2025, up from 74.9% and 74.6% in 2024 (PDF p.69). The 76.5% is a share of NH deaths only, not all deaths — [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf); [Asia Insurance Post](https://asiainsurancepost.com/archives/87001)
- **Two-wheelers and pedestrians (VERIFIED):**
  - Two-wheeler users: 88,070 deaths (47.7%), up 7.7% on 2024.
  - Pedestrians: 37,681 deaths (20.4%).
  - Cars/taxis/vans: 11.2% (PDF p.104–105).
  - Two-wheelers plus pedestrians = 68.1% (arithmetic).
  - [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Other useful figures:**
  - NH alone: 67,644 deaths (PDF p.62); NHs had 36.6% of fatalities.
  - NH+SH are about 5.1% of the network but carry 51.5% of accidents and 58.4% of deaths.
  - Riders not wearing helmets: 59,161 deaths.
  - Occupants not wearing seatbelts: 14,712 deaths.
  - Ages 18–45: 63.9% of deaths.
  - [Autocar Pro](https://www.autocarpro.in/news/road-accidents-in-india-rise-33-percent-to-504-lakh-in-2025-fatalities-increase-43-percent-to-185-lakh-136594); NH figures cross-checked in [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **e-DAR caveat, Explanatory Note (PDF p.9–10):**
  - TRW and e-DAR figures differ because e-DAR is "a dynamic database" and because of "differences in the completeness of reporting, classification and mapping of accident attributes".
  - Authentication and reconciliation are "being progressively strengthened".
  - e-DAR–CCTNS integration is "being progressively implemented".
  - [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **RAI 2025 is not built on e-DAR (para 10.10, printed p.127–128 / PDF p.158–159):** because of these limitations, the report "has not been prepared on the basis of e-DAR data". It uses the older consolidated police reporting method instead — [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Table 10.2, "Challenges in collection of road accident data and digital transition (TRW → e-DAR)" (printed p.128 / PDF p.159).** It lists ten areas, each with an existing challenge and a proposed e-DAR mitigation. The user's list matches it:

  | # | Area | Existing challenge | Proposed e-DAR mitigation |
  |---|---|---|---|
  | 1 | Reporting timeliness | Delays in data from States/UTs | Real-time reporting by first responders |
  | 2 | Data completeness | Missing or partially filled forms | Mandatory validated fields |
  | 3 | Evidence capture | Limited photographic and forensic evidence | Geo-tagged photos, videos and scene diagrams |
  | 4 | Hospital linkage | "No automatic linkage with trauma care and hospitals", so post-accident deaths are under-reported | Digital hospital integration and victim tracking |
  | 5 | Geo-tagging | Manual location reporting, so black spots are mapped inaccurately | Automated GPS coordinates |
  | 6 | Investigation workflow | Paper-based | End-to-end digital lifecycle |
  | 7 | Multi-agency coordination | "Limited integration with Transport, Highways and Health Departments" | Inter-operable multi-agency digital platform |
  | 8 | Audit trail | Manual verification | System-generated audit logs |
  | 9 | Analytics | Static annual reports | AI-enabled analytics |
  | 10 | Field capacity | Uneven readiness across States/UTs | Mobile standardised reporting |

  [MoRTH RAI 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf)
- **Conflicting figures to avoid:** one outlet quotes 5,13,563 accidents and 1,83,382 deaths, attributed to a Lok Sabha reply. These do not match the official report — [streamlinefeed](https://streamlinefeed.co.ke/news/india-records-183000-road-fatalities-2025-highway-audits-intensify)

### Inferences
- Table 10.2 is MoRTH itself saying that hospital linkage, geo-tagging, multi-agency integration and audit trails are missing. RescueGrid's shared incident record, timestamped audit trail and hospital-acceptance loop fit those named gaps directly. This can be a slide: "MoRTH's own gap list → RescueGrid feature".
- On the deck, use "1,84,769 deaths (≈506/day), highest ever, MoRTH RAI 2025 (Dec 2026)".

### Gaps
- The exact release date comes from news reports. The PDF's own date line was not extracted.

## 2. MoHFW/NHM "Operational Guidelines for National Ambulance Service (NAS)" 2026

### Takeaway
All user claims are VERIFIED, with one page correction. The 20-minute and 10-minute benchmarks are on **pp.29–30**; the KPI target is on p.60; p.45 is about training, not the benchmark.

The guideline sets out the exact workflow RescueGrid automates: receive, triage, nearest appropriate ambulance by GPS, suggested destination, coordinate facility readiness, record all timestamps. It also asks for GIS mapping of beds, blood and ICU/OT/ED readiness.

### Cited Findings
- **PDF and release:** https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf, released by Health Minister J.P. Nadda on 29 June 2026 — [NHM PDF](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf); [Onmanorama](https://www.onmanorama.com/upsc/current-affairs/2026/07/01/nadda-launches-operational-guidelines-for-ambulance-services.html)
- **Fleet (p.20, VERIFIED):**
  - "As of December 2025, NHM supports 28,472 ambulances [ALS: 3287, BLS: 15472, PTV: 3912, Boat: 19, Bike: 81 and Others 5701]".
  - "People in 34 States and Union Territories can access ambulance service by calling 108, 102, or 112."
  - Implementation, fleet and quality "still vary widely across States and UTs".
  - [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Benchmarks (pp.29–30, VERIFIED):**
  - p.29: reach the patient "preferably within 20 minutes, with a long-term goal of 10 minutes in busy urban and peri-urban areas". Base locations should "minimise travel time, not only distance".
  - p.30: "Response Time up to 20 minutes should be used as the standard measure"; States "should gradually aim to bring it closer to 10 minutes"; districts should find "slow" areas and adjust base locations.
  - [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Definitive-care linkage (p.29):** ambulances should take patients "to a functional facility where they can receive definitive care (e.g. … trauma centre…)", and referral linkages should be mapped and shared with call centres. This is the official basis for "the appropriate hospital, not the nearest one" — [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Highway coordination (p.30):**
  - Patrol vehicles, crash rescue vehicles and ambulances "should work in coordination in accident/trauma cases (e.g. at highway stretches)".
  - Ambulances give essential pre-hospital care only and then move quickly to the appropriate facility.
  - [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Six time intervals (p.31):** dispatch time, chute time, response time, time on scene, transport time and return time. These map directly onto RescueGrid's timeline schema — [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **GIS mapping (p.32):**
  - "All public health facilities and ambulances should be incorporated into a GIS and GPS mapping system", along with "mapping of the vacant number of beds, blood availability and Operation theatre/ICU/Emergency… readiness".
  - Police and Fire "should also be integrated into the real-time information system".
  - At district level, start with a simple map of bases, facilities and high-risk areas updated every 6–12 months, and compare response times across blocks to find underserved areas.
  - [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Scientific deployment (p.29):** use call data from the Integrated Command & Dispatch Centre to find "accident-prone stretches" — [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Evidence base (p.21 and p.53):**
  - The multi-State NAS study found "Gaps in call-triage, documentation and use of GPS".
  - States with stronger triage and GPS-based deployment showed better response times (p.21).
  - It found "variation in call handling, triage, response time monitoring and integration with the 112 single emergency number across the nine States" (p.53).
  - [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **Mandated call-centre workflow (§10.2, pp.53–54, VERIFIED):**
  1. Receive the call: answer within 3–5 rings; record name, phone, location, emergency type and special risks.
  2. Triage: life-threatening / urgent / non-emergency, with high-priority calls handled first.
  3. Dispatch: "Identify the nearest appropriate ambulance (ALS, BLS or PTV) using GPS"; "Inform the EMT and driver about the location and suggested destination facility"; "Record dispatch time, time of arrival at the scene, start time of transport and time of arrival at the facility".
  4. Support field staff: "Coordinate with facilities to ensure readiness to receive the patient (… emergency room, ICU)".
  5. Document and report every call and trip.

  Also: provide on-site callers with pre-arrival instructions (p.55) — [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **KPIs (pp.60–61):**
  - Call-to-scene average under 20 minutes.
  - 100% of the fleet with functional GPS.
  - 95% of calls answered within 20 s.
  - Under 1% abandoned calls.
  - 100% call-back of dropped calls.
  - Dispatch time under 3 minutes.
  - [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)
- **112 integration (p.20, p.53):** States are to "progressively integrate ambulance call handling with the unified emergency number 112"; every State must run an Integrated Command & Dispatch Centre — [NHM NAS 2026](https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf)

### Inferences
- RescueGrid's KPI dashboard can use the NAS targets verbatim: under 3 min dispatch, under 20 min call-to-scene, 100% GPS and 95% pick-up in 20 s. That shows judges the product is built to official benchmarks.
- "Coordinate with facilities to ensure readiness" is mandated, but nothing in the document specifies a closed-loop accept/decline mechanism. That is RescueGrid's opening.

### Gaps
- The page reference "p.45" for the benchmark is not right; p.45 covers EMT training. Use pp.29–30.

## 3. MHA ERSS 2.0 Guidelines (January 2026)

### Takeaway
VERIFIED. The document is dated "January 2026" and was generated from eOffice on 19/01/2026. It requires multi-modal intake and analytics, and its API section labels push APIs "RECOMMENDED" and pull APIs "NOT RECOMMENDED".

### Cited Findings
- **PDF:** https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf. Cover reads "January 2026"; file no. 2/1/2023-WS-IV; issued as an amendment building on ERSS 1.0. The mha.gov.in server returns 403 to some bots, but a direct download works — [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)
- **Structure (p.4):** State Emergency Response Centre (SERC/PSAP), District Coordination Centres, and rescue vehicles with Mobile Data Terminals. It notes that 100/101/108 were historically run from separate control rooms — [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)
- **Channels (p.5, item 1):** "voice calls, SOS, SMS, email, Web requests, WhatsApp, Chat, Media Crawling, social media, IoT signal, integration with external helplines". p.9 adds that ERSS 2.0 "shall support integration with social media such as WhatsApp" — [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)
- **Other requirements (p.5):**
  - Multiple dispatch options.
  - Enhanced vehicle management.
  - Drone and surveillance integration.
  - "Advanced Analytics and visualisation support… predictive analytics, and data driven decision support".
  - Enterprise real-time monitoring.
  - [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)
- **External integration (p.5–6):**
  - "Standard and secure Application Programming Interfaces (API) shall be used".
  - "Push API (RECOMMENDED): External systems send data to ERSS 2.0 in real-time when an incident occurs".
  - "Pull API (NOT RECOMMENDED)… not suitable for emergencies".
  - [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)
- **Response-time metric (p.7):**
  - Total RT = call-taker RT + dispatcher RT + Emergency Response Unit (ERU) RT.
  - Cap thresholds: 5 min for the call taker, 5 min for the dispatcher, 50 min for the ERU.
  - It also defines a "Normalized Response Time".
  - [MHA ERSS 2.0](https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf)

### Inferences
- RescueGrid's "ERSS adapter" should be a push-webhook producer (an outbound POST on incident create and update), matching the MHA recommendation. Include the call-taker, dispatcher and ERU timing split in the incident timeline.

### Gaps
- The extracted text did not mention road crashes specifically.

## 4. Supreme Court orders: SaveLIFE (26 May 2026) and In Re: Phalodi (13 Apr 2026)

### Takeaway
The May order is VERIFIED from the signed PDF: SaveLIFE Foundation v. Union of India, WP(C) 726/2024, 2026 INSC 567, 26 May 2026. It gives nine interim directions with three-month deadlines, covering:
- integrating 100/101/108/102/1033/1091 into 112;
- Good Samaritan grievance systems;
- a medical rescue protocol;
- real-time GPS/VLTD integration of every ambulance with 112;
- a trauma registry and facility grading;
- PM RAHAT.

The April Phalodi order is mostly verified, through secondary sources only.

### Cited Findings
- **Citation:** "2026 INSC 567", Writ Petition (Civil) No. 726 of 2024, SaveLIFE Foundation & Anr. v. Union of India & Ors. Bench: J.K. Maheshwari and Atul S. Chandurkar, JJ. Dated 26 May 2026, digitally signed 27 May 2026. Interim directions were issued after affidavits from 34 States/UTs — [SCI order PDF](https://api.sci.gov.in/supremecourt/2024/49959/49959_2024_3_60_71558_FinalOrder_26-May-2026.pdf)
- **Directions (p.9–12; list (a)–(i)):**
  - (a) "complete full technical and operational integration of all emergency / ambulance helplines (100, 101, 108, 102, 1033, 1091, etc.) into helpline 112 within a period of three months", with mass-media publicity.
  - (b) functional physical and digital Good Samaritan Grievance Redressal Systems with State and District nodal authorities, within three months, plus monthly meetings with minutes uploaded.
  - (c) the Union (MoHFW/MoRTH) "is permitted to issue a medical rescue protocol for trauma cases in a period of three months"; States are to operationalise it within three months of issue.
  - (d) AIS-125 compliance for all ambulances; "GPS / VLTD fitment and real-time integration with helpline 112"; periodic audits of response times, quality of care, equipment and outcomes; all within three months.
  - (e) adopt the NCAHP EMT curriculum.
  - (f) MoHFW to issue a trauma registry data format within eight weeks, and States to set up State Trauma Registries linked to a Coordinated Trauma Registry within four months.
  - (g) grade and designate all public and private facilities, extending beyond NHs to SH, MDR and urban areas, within three months.
  - (h) fully operationalise PM RAHAT: designate hospitals, onboard SHAs onto TMS, deploy district police on eDAR. Non-implementation "would amount to a violation of the MV Act".
  - (i) multilingual campaigns on 112, Section 134A and PM RAHAT within one month.
  - The matter is to be relisted after four months.
  - [SCI order PDF](https://api.sci.gov.in/supremecourt/2024/49959/49959_2024_3_60_71558_FinalOrder_26-May-2026.pdf)
- **Article 21 (p.5):** the Court said the "right to trauma care of citizens is an integral part of right to life enshrined under Article 21". It describes bystander "reactive paralysis" from fear of legal proceedings — [SCI order PDF](https://api.sci.gov.in/supremecourt/2024/49959/49959_2024_3_60_71558_FinalOrder_26-May-2026.pdf)
- **Press coverage** links the order to the 2024 NH survey (PMID 38605810) — [The Week, 30 May 2026](https://www.theweek.in/news/health/2026/05/30/swiftness-is-quite-literally-like-medicine-sc-calls-trauma-care-part-of-right-to-life-orders-emergency-helplines-merged-into.html)
- **In Re: Phalodi Accident v. NHAI (2026 INSC 388; Suo Motu WP(C) 9/2025):**
  - Order dated 13 Apr 2026, same bench.
  - Background: the Nov 2025 Phalodi (Rajasthan) and Rangareddy (Telangana) crashes, 34 dead in total.
  - Article 142 interim directions on encroachments, parking and black spots. MoRTH/NHAI are to identify and publish black spots within 45 days, with a compliance report in 75 days. **Detail is from secondary sources.**
  - [Verdictum](https://www.verdictum.in/supreme-court/in-re-phalodi-accident-v-national-highways-authority-of-india-2026-insc-388-safety-commuter-article-21-morth-1612354); [LiveLaw order PDF](https://www.livelaw.in/pdf_upload/2026/05/20/2026-livelaw-sc-391-in-re-phalodi-accident-13-apr-2026-675043.pdf); [SCC Online on Nov 2025 cognizance](https://www.scconline.com/blog/post/2025/11/13/supreme-court-suo-motu-rajasthan-telangana-road-accidents-nhai-morth/)

### Inferences
- The May 2026 order creates a three-month national compliance push. Its outputs are the inputs RescueGrid needs:
  - a 112-integrated ambulance GPS feed;
  - graded trauma facilities, which feed the capability-aware routing;
  - a trauma registry, which the incident record can export to;
  - response-time audits, which the timeline produces automatically.
- Pitch line: "RescueGrid is a compliance-ready layer for the Supreme Court's 26 May 2026 directions (a), (d), (f) and (g)."

### Gaps
- The full text of the Phalodi order was not read; the detail comes from secondary sources.
- No compliance status after the four-month relisting (about late Sept 2026) was found.

## 5. Indian emergency-care evidence studies

### Takeaway
- **The 2024 NH survey:** VERIFIED. The authors are from ISRO NRSC and AIIMS Jodhpur. The "72%" is the core-highway ambulance-arrival rate in the full text.
- **The Kerala study:** VERIFIED.
- **The Jaipur–Jodhpur GIS study:** VERIFIED.
- **The Maharashtra 108 paper:** it exists (Health Systems & Reform, Taylor & Francis, 2024), but its "golden hour exceeded in most districts" conclusion is **not verified**.
- **The "54% of ambulances over 20 min / 1.9% of facilities met all parameters" study:** **NOT FOUND** after several targeted searches. Do not use it.

### Cited Findings
- **NH survey: Giribabu D et al., J Family Med Prim Care 2024;13(2):704–712, PMID 38605810, PMC11006034.** Authors are from NRSC/ISRO Jodhpur and the AIIMS Jodhpur School of Public Health.
  - 225 participants (victims, relatives, rescuers); accidents dated 2017–2022.
  - Abstract: "Ninety percent… reported successful contact with the ambulance call/service centre, but only ~75% success rate exists for ambulances to reach the accident scene."
  - Core highways: arrival took 25–35 min.
  - Patients went to the nearest hospital "(irrespective of having a trauma facility)" about 12–20 km away, taking about 15–25 min, and were often referred onward.
  - Total time to emergency care was "nearly 60 minutes or greater".
  - Full text: arrival success was ~78% overall, falling to "~72%" on core highways.
  - [PubMed](https://pubmed.ncbi.nlm.nih.gov/38605810/); [PMC full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC11006034/); [DOI](https://doi.org/10.4103/jfmpc.jfmpc_1832_23)
  - **Correction:** the earlier notes listed PMC11368294 for this study. That ID is a different, 11-state cardiac study. The correct ID is PMC11006034.
- **Jaipur–Jodhpur GIS: Dandabathula G et al., J Family Med Prim Care 2024;13(11):5286–5295, PMID 39722916, PMC11668479.** Authors are from NRSC/ISRO, AIIMS Jodhpur and the MoHFW Central Bureau of Health Intelligence.
  - GIS network analysis of an 805 km NH circuit.
  - 89.5% (718.5 km) can reach a healthcare unit within 30 min; the remaining 10.5% (≈84.5 km by arithmetic) cannot.
  - Recommends "a national-level assessment".
  - Assumes an ambulance speed of 60 km/h.
  - [PubMed](https://pubmed.ncbi.nlm.nih.gov/39722916/); [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11668479/); [DOI](https://doi.org/10.4103/jfmpc.jfmpc_1024_24)
- **Kerala: "Prehospital Care for Road Traffic Injury Victims", J Emerg Trauma Shock 2024, PMID 39552832, PMC11563236.**
  - 920 RTI victims at Jubilee Mission Medical College, Thrissur, a Level-I trauma centre, Jan–Apr 2019.
  - "Two percent (17/920) of first responders had some sort of training in trauma care".
  - "Three percent (26/920) had received some form of prehospital care".
  - "No attempt at field stabilization occurred in any case."
  - Time to any help at the scene: 8 ± 12.9 min. Time to first medical contact: 25 ± 16 min.
  - Injury severity: 81.1% mild, 3.9% severe.
  - [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11563236/); [DOI](https://doi.org/10.4103/jets.jets_139_23)
  - Caveat: the 17/920 figure uses victims as the denominator, with one first responder per victim.
- **Maharashtra 108: Sarkar, Parmar, Jana & Saunik, "Analyzing the Maharashtra Ambulance Service '108': The Prospect and Challenges", Health Systems & Reform, Dec 2024, DOI 10.1080/23288604.2024.2380251.** The abstract reports calls spread across districts with "variable service delivery times". The road-crash definitive-care finding was **not verified** — [DOAJ record](https://doaj.org/article/1b213fb134a149159d2999d9cbb877a6)
- **Companion Maharashtra study (Scientific Reports 2023):**
  - 38,823 calls in Nov 2022 across 36 districts.
  - Reported mean of 134.5 min for emergencies; the definition is unclear and it should not be compared with response times.
  - Longer times go with lower population, road and hospital density.
  - [Sci Rep](https://www.nature.com/articles/s41598-023-48713-1.pdf)
- **SaveLIFE audit of highway emergency care** (7 hospitals, four 108 ambulances): found poorly maintained ambulances and no pre-hospital notification system. This could stand in for the unfound "54%" study as a qualitative point — [SaveLIFE Good Practices report](https://savelifefoundation.org/wp-content/uploads/2024/06/Road-Safety-Good-Practices-In-India-_-Full-Report.pdf)

### Inferences
- The strongest Indian evidence chain for the deck runs through four peer-reviewed sources, three by ISRO/AIIMS-affiliated authors:
  1. 1 in 4 ambulance requests never reach the scene (~72% arrival on core highways).
  2. 25–35 min to reach the scene, then the nearest hospital regardless of trauma capability, then referral.
  3. About 60+ minutes in total.
  4. 10.5% of an 805 km NH circuit is beyond 30-minute reach (GIS).
  5. 2% of first responders are trained and 3% of victims get any prehospital care (Kerala).
- The Jaipur–Jodhpur paper is the published precedent for RescueGrid Module 1 (corridor coverage), and its authors explicitly call for a national-level assessment.

### Gaps
- **"54% of audited ambulances exceeded 20 minutes; 1.9% of facilities met all parameters"**: no PMC, PubMed or web source found. Treat it as unverified or misattributed, and drop it unless the user can supply the paper.
- **Maharashtra "total time to definitive care exceeded golden hour in most districts"**: the full text was not accessible, so it is not verified.

## 6. PM-RAHAT / Cashless Treatment Scheme 2025: the 112 workflow and eDAR–TMS API link

### Takeaway
VERIFIED, from PIB plus a transcription of the guidelines. The primary MoRTH PDF was not opened directly.
- The S.O. 2489(E) guidelines (4 June 2025) set out a five-step SOP for the 112 operator.
- They link e-DAR and NHA TMS via APIs, mapping the "e-DAR Victim ID" to the TMS patient ID.
- The scheme was renamed with a "Prime Minister" prefix by gazette amendments in Feb 2026.

### Cited Findings
- **Notifications:** scheme S.O. 2015(E), 5 May 2025; guidelines S.O. 2489(E), 4 June 2025; under MV Act s.162. Up to ₹1.5 lakh per victim for up to 7 days — [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2220125); [Lok Sabha AU3088](https://eparlib.sansad.in/bitstream/123456789/2994834/1/AU3088_2vePs4.pdf); guidelines listed on the [MoRTH MV legislation page](https://morth.gov.in/en/Motor-Vehicle-Legislation)
- **112 Operator SOP (transcription of the guidelines):**
  1. Confirm the caller is at the location.
  2. Obtain "Details of the road accident and injury… from the caller"; identify the nearest empanelled hospital and share its name, location and contact.
  3. "The request may be forwarded to 108 or any other helpline for an ambulance", with location, injury type and hospital.
  4. Inform the police station with jurisdiction (accident site, victim and hospital details).
  5. Send the caller a confirmation naming the police station.

  [Knowt transcription of S.O. 2489(E)](https://knowt.com/note/32cafb79-19e4-4edb-a0f5-0886ccb6c624/2-Re-SO-2489E-dated-4th-June-2025Gui) (secondary; verify against the MoRTH PDF)
- **Technology:**
  - The NHA TMS and MoRTH e-DAR are linked through APIs.
  - The "e-DAR Victim ID, will be mapped with the patient's unique identifier in TMS".
  - Police approve or reject the TMS request within 24 h, with a 24 h extension through the DGP/nodal officer for life-threatening cases.
  - Hospitals are paid for up to 48 h if the ID expires without police action.
  - Non-empanelled hospitals give stabilisation only, under NHA criteria.
  - Grievance helpline: 14555.
  - [Knowt transcription](https://knowt.com/note/32cafb79-19e4-4edb-a0f5-0886ccb6c624/2-Re-SO-2489E-dated-4th-June-2025Gui); [ThePrint on stabilisation](https://theprint.in/economy/govt-notifies-cashless-treatment-scheme-for-road-accident-victims-nationwide/2616815)
- **2026 renaming:** gazette amendments to the scheme and guidelines; S.O. 951(E) amends S.O. 2489(E). PM-RAHAT was launched on 13 Feb 2026 — [eGazette 270413](https://egazette.gov.in/WriteReadData/2026/270413.pdf); [eGazette 270414](https://egazette.gov.in/WriteReadData/2026/270414.pdf); [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2228172)
- **Uptake:** by about July 2026, 7,871 of 12,727 claims were settled (~62%) — [Business Standard](https://www.business-standard.com/india-news/pm-rahat-scheme-settles-62-claims-disburses-10-crore-since-launch-govt-126073100388_1.html)

### Inferences
- RescueGrid's incident record should keep `edar_victim_id` and `tms_patient_id` placeholders and show a 24 h / 48 h police-confirmation countdown in mock mode. It must never decide eligibility.

### Gaps
- The primary MoRTH guidelines PDF was not opened. The SOP wording above comes from a third-party transcription.

## 7. Hackathon and ecosystem facts

### Takeaway
Most hackathon claims are only partly verifiable:
- **IITM CoERS 2023 winners:** VERIFIED from the IITM press release. The "₹7.5 lakh + incubation" is NOT verified.
- **CoERS National Road Safety Hackathon 2025:** "3,700+ registrations" NOT verified. A 12 Dec date and a "Top-10 finalists" mention were found.
- **BIMSTEC 2026:** the winners Cipher, CivicsForge and Tejas are supported by an article headline only.
- **UYIR 2025:** NexTurn's 1st prize VERIFIED (professional category); "145 teams / 12 states" NOT verified.
- **NHAI–HOA winners and Smart FOB 2.0:** NOT verified.
- **NHAI programmes:** the 40,000 km dashcam and 20,933 km NSV figures are VERIFIED.
- **Gaurav Sen's Pothole Reporter:** VERIFIED from news coverage, but no GitHub URL was found.

### Cited Findings
- **IITM CoERS Road Safety Hackathon 2023 (with HL Mando and MoRTH):**
  - Started early 2023 with 47 teams; 6 finalists; press release dated 22 Dec 2023.
  - 1st: Team Safety Guardians (Chalapathi IT, IIIT Nuzvid, IIT Bombay), a Bike Safety Enhancement System that detects rash driving with an IMU and detects falls/crashes with a phone alert.
  - 1st runner-up: IIT Roorkee, a LiDAR lane-departure warning.
  - 2nd runner-up: Tons of Tech, assistance for first responders through signal pre-emption.
  - No prize amounts are stated.
  - [IITM press release](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national)
- **CoERS National Road Safety Hackathon 2025:** the event page lists 12 Dec; stage-1 deadline 17 Nov 2025. A participant's LinkedIn post mentions "Top 10 finalist teams" — [CoERS event](https://coers.iitm.ac.in/?p=278676); [LinkedIn (participant)](https://in.linkedin.com/in/aryy8)
- **BIMSTEC AI Road Safety Hackathon:** held at IIT Madras on 16 Jul 2026 with BIMSTEC-nation participants. The Careers360 headline reads "Indian teams Cipher, Civics Forge, Tejas win top honours". BIMSTEC track prize pool: ₹1,00,000 — [IITM press release](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-brings-bimstec-nations-together-its-first-ever); [Careers360](https://news.careers360.com/iit-madraas-hosts-first-bimstec-internatinal-ai-road-safety-hackathon-indian-teams-cipher-civics-forge-tejas-wins-top-honours); [DT Next](https://www.dtnext.in/news/chennai/iit-madras-hosts-first-bimstec-ai-road-safety-hackathon-eyes-regional-collaboration)
- **UYIR Road Safety Hackathon 2025:**
  - Finale 8–9 Feb 2025 at SKCET Coimbatore, organised by the district administration, city police and UYIR.
  - Professional category: 1st NexTurn (₹1 lakh), 2nd DromoLys, 3rd Intel/Dassault.
  - [Covai Post](https://www.covaipost.com/coimbatore/sri-krishna-college-of-engineering-and-technology-hosts-uyir-road-safety-hackathon-2025-minister-v-senthil-balaji-presented-the-awards); [SKCET brochure](https://skcet.ac.in/wp-content/uploads/2025/01/Road-Sfaety-Hackathaon-brochure-Final.pdf)
- **NHAI–HOAI Road Safety Hackathon 2025:** focused on foot-overbridge (FOB) usage; prizes ₹2 L / 1.5 L / 1 L. Source is an unofficial blog — [blog](https://freplacementofficer.blogspot.com/2025/01/road-safety-hackathon.html)
- **NHAI AI Dashcam Analytics System:** about 40,000 km in five zones, on route patrol vehicles, announced 20 Mar 2026 — [News On Air](https://www.newsonair.gov.in/nhai-to-introduce-ai-powered-dashcam-monitoring-system-for-operations-management); [Construction World](https://www.constructionworld.in/latest-construction-technology/nhai-deploys-ai-dashcam-monitoring-across-40000-kilometres/88671)
- **NHAI Network Survey Vehicles:** 20,933 km in 23 states, feeding an AI "Data Lake" (NHAI press release, 22 Oct 2025) — [NHAI PR](https://nhai.gov.in/nhai/sites/default/files/2025-10/NHAI_Press_Release-NHAI22.pdf); [Business Today](https://www.businesstoday.in/industry/infra/story/nhai-to-deploy-ai-survey-vehicles-on-20000-km-highways-for-real-time-monitoring-499215-2025-10-22)
- **NHAI 10-minute norm:** ≤10 min from ticket acceptance for crashes within 10 km; ₹10,000 penalty — [Swarajya](https://swarajyamag.com/infrastructure/nhai-mandates-10-minute-ambulance-response-within-10-km-of-highway-accidents-links-delays-to-rs-10000-penalty)
- **NHAI High Fatality Zones:** 1,083 HFZs across 77 NHs and 6,948 critical spots (secondary) — [NE Herald](https://www.neherald.com/health/nhai-tightens-ambulance-rules-10-minute-response-mandated-for-highway-accidents)
- **Gaurav Sen, "Pothole Reporter" (Bengaluru, Aug–Sep 2026):**
  - The app uses the phone camera, GPS and sensors to detect potholes and match them to about 2,900 government contracts, then drafts complaints naming the contractor.
  - One drive found 12 potholes and produced 12 complaints.
  - Sen opened the project on GitHub after demand. Coverage does not give the URL.
  - Sen notes that naming a contractor does not guarantee repair.
  - [Business Today](https://www.businesstoday.in/technology/artificial-intelligence/story/no-hiding-behind-potholes-bengaluru-engineers-ai-app-tracks-road-damage-names-contractors-549536-2026-08-17); [ThePrint](https://theprint.in/tech/pothole-reporter-how-bengaluru-techie-turned-yrs-of-frustration-over-broken-roads-into-ai-led-action/3025029/); [Analytics India Mag](https://analyticsindiamag.com/ai-features/a-bengaluru-educator-built-an-ai-pothole-detector-now-he-wants-govt-to-use-it); [The Better India, 16 Sep 2026](https://thebetterindia.com/innovation/bengaluru-engineer-pothole-detection-app-gps-camera-ai-12540706)

### Inferences
- The past-winner pattern is useful for positioning. The 2023 IITM winner was a bike crash-detect-and-alert system, so crash detection alone is not novel. RescueGrid must lead with the closed-loop coordination layer.

### Gaps
- **Not verified:**
  - CoERS 2025: 3,700+ registrations, the 15 Dec finale date, the winners, the problem statements and "RoadEye".
  - IITM 2023: ₹7.5 lakh plus incubation.
  - BIMSTEC: 21 teams. A LinkedIn post cites 21 finalist teams and 19,000+ registrations, which may be the source of the user's "21".
  - BIMSTEC: the "Road Legal" and "Road SOS" projects.
  - NHAI–HOA: the winners (IIM Shillong, IIT Madras, KIIT) and Smart FOB 2.0.
  - UYIR: 145 teams / 12 states.
  - AIC IIT Delhi–Honda startups and GUARDIA (ThinkSafe 2026).
  - The Gaurav Sen GitHub URL.
- Keep these off slides, or cite the user's LinkedIn sources directly.

## 8. International evidence for the impact case

### Takeaway
Strong, citable anchors:
- Trauma-centre care cuts the risk of death by about 25% (MacKenzie, NEJM 2006).
- Trauma systems give a pooled mortality OR of about 0.85 (Celso 2006).
- 1.73–1.97 million lives a year could be saved in LMICs if their injury case-fatality matched high-income countries (Mock 2012). That is 34–38% of injury deaths.
- Optimised base location measurably raises coverage (for example 91% → 97% with two added bases).
- eCall's "−40% urban / −50% rural response time" and "~2,500 lives a year" are EU ex-ante projections, and must be labelled as such.

The user's "eCall: 10% cut in response time" figure was not found; the EU sources say 40–50%.

### Cited Findings
- **MacKenzie et al., NEJM 2006:** "a 25 percent overall decrease in the risk of death" with trauma-centre care. Adjusted in-hospital mortality was 7.6% vs 9.5% — [Johns Hopkins summary](https://publichealth.jhu.edu//2006/mackenzie-trauma)
- **Celso et al., J Trauma 2006 (systematic review):** 8 of 14 studies showed improved survival after trauma systems were introduced. Quality-weighted OR 0.85 (≈15% lower odds of death; this is an odds ratio, not risk) — [BestBets / review summary](https://core.ac.uk/download/195654223.pdf); [PMC protocol citing it](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7523867/)
- **Prehospital trauma systems in developing countries (meta-analysis, PMID 22743393):** they reduce mortality. The effect size was not extracted — [PubMed mirror](https://git.lsit.ucsb.edu/publicdata/nih-gov/raw/branch/main/pubmed.ncbi.nlm.nih.gov/22743393/index.html)
- **Direct transport vs transfer:**
  - Nirula et al.: interhospital transfer of severely injured patients is associated with higher mortality than direct triage to a Level-I centre.
  - Evidence is mixed; one meta-analysis found no difference, with high heterogeneity.
  - [BestBets appraisal](https://bestbets.org/appraisals/appraisal.php?id=1334); [Cornell: direct transport within organised state trauma system reduces mortality in severe TBI](https://cbic.weill.cornell.edu/publications/direct-transport-within-organized-state-trauma-system-reduces-mortality-patients-severe-traumatic); [Right Patient, Right Place, Right Time (PubMed 32684018)](https://pubmed.ncbi.nlm.nih.gov/32684018/)
- **Mock et al., World J Surg 2012:** "Between 1,730,000 and 1,965,000 lives could be saved in low income and middle income countries if case fatality rates among seriously injured persons could be reduced to those in high income countries", which is 34–38% of all injury deaths — [PubMed 22419411](https://pubmed.ncbi.nlm.nih.gov/22419411/); [DOI](https://doi.org/10.1007/s00268-012-1459-6)
- **WHO "Prehospital Trauma Care Systems" (2005):** much of the world lacks access to prehospital trauma care — [Bull WHO editorial 2006](https://scielosp.org/article/bwho/2006.v84n7/507-507). WHO 2025 guidance: "Prehospital emergency care – operational guidance for ambulance systems" — [WHO](https://www.who.int/publications/i/item/9789240114067)
- **Location optimisation:**
  - HEMS (Australia): adding two optimally placed bases raised 45-min coverage from 91% to 97%; seven optimal bases cover 98% — [BMC Emerg Med 2017, PMID 29037168](https://doi.org/10.1186/s12873-017-0142-5)
  - Norway: 90% coverage with 4 bases and 100% with 9; moving or adding one or two bases improves the current structure — [Inj Prev 2017, PMID 27325670](https://doi.org/10.1136/injuryprev-2016-041973)
- **eCall:**
  - EU 2011 impact assessment SEC(2011)1019/1020 — [EC IA](https://ec.europa.eu/smart-regulation/impact/ia_carried_out/docs/ia_2011/sec_2011_1019_en.pdf)
  - ETSC: response time cut by "50% in rural areas and 40% in urban areas", with a caution on the estimates — [ETSC 2013](https://etsc.eu/wp-content/uploads/2014/03/eCall_ETSC_Position_30-September-2013.pdf)
  - "Could help prevent 2,500 road deaths… a year" (a projection) — [Euronews/EC 2019](https://www.euronews.com/2019/01/11/new-eu-wide-ecall-system-saves-lives-by-saving-time)
  - Ex-post evaluations are more cautious — [Trafa 2024](https://www.trafa.se/globalassets/pm/2024/pm-2024-9-future-2g-3g-ecall-risks.pdf); [Traficom 2026](https://www.traficom.fi/files/media/publication/eCall_effects_Traficom_Research_Reports%202_2026.pdf)
- **US EMS response time and crash mortality** (association study) — [PubMed 30725080](https://pubmed.ncbi.nlm.nih.gov/30725080/)

### Inferences
- Deck framing: "Getting the right patient to the right hospital matters. Trauma-centre care cuts the risk of death by ~25% (NEJM 2006). Yet in India victims go to the nearest hospital regardless of trauma capability (Giribabu 2024)." This is the evidence for RescueGrid's capability-aware routing.
- Present eCall numbers only as "EU projected".

### Gaps
- Hospital pre-notification and mortality: no source retrieved in this pass.
- Lancet Global Health Commission (Kruk 2018) on poor-quality care: not retrieved.
- The "10% eCall response-time cut" figure: no source found.

## 9. Deck-ready citation table

### Takeaway
Use only the VERIFIED rows on slides. Rows marked ✗ should be dropped or replaced.

### Cited Findings

| Claim | Verified value | Source URL | Primary/secondary | Caveat |
|---|---|---|---|---|
| Road deaths, 2025 | 1,84,769 (+4.3%), ≈506/day, highest ever | https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf | Primary | Released ~11 Dec 2026, not Nov |
| Road accidents, 2025 | 5,03,945 (+3.3%) | same | Primary | |
| Rural share of deaths | 71.5% | same (PDF p.23) | Primary | |
| Over-speeding share of deaths | 70.4% (all roads) | same (PDF p.22, 78) | Primary | |
| Over-speeding on NH | 76.5% of NH deaths; 75.6% of NH accidents | same (PDF p.69) | Primary | NH only |
| Two-wheeler deaths | 88,070 (47.7%) | same (PDF p.104) | Primary | |
| Pedestrian deaths | 37,681 (20.4%) | same (PDF p.104) | Primary | 2W+ped = 68.1% |
| NH+SH share | ~5.1% of network, 58.4% of deaths | same; https://www.autocarpro.in/news/road-accidents-in-india-rise-33-percent-to-504-lakh-in-2025-fatalities-increase-43-percent-to-185-lakh-136594 | Primary/secondary | |
| e-DAR gaps (hospital linkage, geo-tagging, multi-agency, audit trail) | Table 10.2, 10 areas; RAI 2025 "not prepared on the basis of e-DAR data" | same (printed p.127–128) | Primary | |
| NHM ambulance fleet | 28,472 (Dec 2025); ALS 3,287, BLS 15,472 | https://nhm.gov.in/New-Update-2025-26/NAS-Guidline/NAS-guidline-June-2026.pdf (p.20) | Primary | |
| States/UTs with 108/102/112 | 34 | same (p.20) | Primary | |
| Response-time benchmark | ≤20 min standard; aim for 10 min | same (pp.29–30; KPI p.60) | Primary | Not p.45 |
| Dispatch-time KPI | <3 min; 95% of calls answered in 20 s | same (p.61) | Primary | |
| Mandated workflow | Receive → triage → nearest appropriate ambulance (GPS) → destination → coordinate facility readiness → record times | same (pp.53–54) | Primary | |
| GIS mapping mandate | Facilities, ambulances, beds, blood, OT/ICU/ED readiness; police and fire integrated | same (p.32) | Primary | |
| ERSS 2.0 channels | Voice, SOS, SMS, email, web, WhatsApp, chat, media crawling, social, IoT, external helplines | https://www.mha.gov.in/files/inline-documents/GuidelinesERSS20_03112026.pdf (p.5) | Primary | Dated Jan 2026 |
| ERSS 2.0 integration | Secure APIs; Push RECOMMENDED, Pull NOT RECOMMENDED | same (p.5–6) | Primary | |
| ERSS response-time caps | Call taker 5 min, dispatcher 5 min, ERU 50 min | same (p.7) | Primary | |
| SC order merging helplines into 112 | 100/101/108/102/1033/1091 → 112 within 3 months | https://api.sci.gov.in/supremecourt/2024/49959/49959_2024_3_60_71558_FinalOrder_26-May-2026.pdf | Primary | 2026 INSC 567, 26 May 2026 |
| SC: Good Samaritan grievance; rescue protocol; GPS→112; trauma registry; facility grading | Directions (b)–(g) | same | Primary | |
| SC: trauma care is part of Article 21 | Stated in the order | same (p.5) | Primary | |
| In Re Phalodi | 2026 INSC 388, 13 Apr 2026; black-spot list within 45 days | https://www.verdictum.in/supreme-court/in-re-phalodi-accident-v-national-highways-authority-of-india-2026-insc-388-safety-commuter-article-21-morth-1612354 | Secondary | Primary text not read |
| NH survey: call-centre contact | ~90% | https://pubmed.ncbi.nlm.nih.gov/38605810/ | Primary (peer-reviewed) | n=225, self-report, 2017–22 |
| NH survey: ambulance reached the scene | ~75% (abstract); ~72% on core highways | https://pmc.ncbi.nlm.nih.gov/articles/PMC11006034/ | Primary | |
| NH survey: time to scene | 25–35 min on core highways; total ≈60+ min | same | Primary | |
| NH survey: nearest hospital regardless of trauma capability, then referral | Yes | same | Primary | |
| Jaipur–Jodhpur GIS | 805 km; 89.5% (718.5 km) within 30 min; 10.5% (≈84.5 km) not | https://pubmed.ncbi.nlm.nih.gov/39722916/ | Primary | NRSC/ISRO + AIIMS Jodhpur; modelled at 60 km/h |
| Kerala: responders with trauma training | 2% (17/920) | https://pmc.ncbi.nlm.nih.gov/articles/PMC11563236/ | Primary | Single centre, 2019 |
| Kerala: any prehospital care | 3% (26/920); no field stabilisation | same | Primary | |
| "54% of ambulances >20 min; 1.9% of facilities met all parameters" | ✗ NOT FOUND | — | — | Drop |
| Maharashtra 108: definitive care exceeds golden hour | ✗ Not verified; paper exists (DOI 10.1080/23288604.2024.2380251) | https://doaj.org/article/1b213fb134a149159d2999d9cbb877a6 | Primary (abstract only) | Only "variable service times" confirmed |
| Cashless scheme | ₹1.5 lakh, 7 days; S.O. 2015(E) & 2489(E) | https://pib.gov.in/PressReleasePage.aspx?PRID=2220125 | Primary | Renamed PM-RAHAT Feb 2026 |
| 112 operator SOP and eDAR–TMS API (Victim ID ↔ TMS ID) | 5-step SOP; API linkage | https://knowt.com/note/32cafb79-19e4-4edb-a0f5-0886ccb6c624/2-Re-SO-2489E-dated-4th-June-2025Gui | Secondary transcription | Verify against MoRTH PDF |
| PM-RAHAT claims settled | 7,871 of 12,727 (~62%) by ~Jul 2026 | https://www.business-standard.com/india-news/pm-rahat-scheme-settles-62-claims-disburses-10-crore-since-launch-govt-126073100388_1.html | Secondary | |
| NHAI 10-minute ambulance norm | ≤10 min within 10 km; ₹10,000 penalty | https://swarajyamag.com/infrastructure/nhai-mandates-10-minute-ambulance-response-within-10-km-of-highway-accidents-links-delays-to-rs-10000-penalty | Secondary | |
| NHAI AI dashcams | ~40,000 km | https://www.newsonair.gov.in/nhai-to-introduce-ai-powered-dashcam-monitoring-system-for-operations-management | Primary (public broadcaster) | Announced Mar 2026 |
| NHAI NSV | 20,933 km, 23 states | https://nhai.gov.in/nhai/sites/default/files/2025-10/NHAI_Press_Release-NHAI22.pdf | Primary | |
| IITM 2023 winner | Safety Guardians bike crash/rash-driving system | https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national | Primary | ₹7.5 L ✗ not verified |
| CoERS 2025: 3,700+ registrations, finale 15 Dec | ✗ Not verified (event page: 12 Dec; "Top 10 finalists" per LinkedIn) | https://coers.iitm.ac.in/?p=278676 | — | |
| BIMSTEC 2026 winners | Cipher, CivicsForge, Tejas (headline) | https://news.careers360.com/iit-madraas-hosts-first-bimstec-internatinal-ai-road-safety-hackathon-indian-teams-cipher-civics-forge-tejas-wins-top-honours | Secondary | 16 Jul 2026 |
| UYIR 2025 | NexTurn 1st (professional), ₹1 lakh | https://www.covaipost.com/coimbatore/sri-krishna-college-of-engineering-and-technology-hosts-uyir-road-safety-hackathon-2025-minister-v-senthil-balaji-presented-the-awards | Secondary | 145 teams ✗ |
| Pothole Reporter (Gaurav Sen) | ~2,900 contracts; 12 potholes → 12 complaints | https://www.businesstoday.in/technology/artificial-intelligence/story/no-hiding-behind-potholes-bengaluru-engineers-ai-app-tracks-road-damage-names-contractors-549536-2026-08-17 | Secondary | No GitHub URL found |
| Trauma-centre care | −25% risk of death (7.6% vs 9.5%) | https://publichealth.jhu.edu//2006/mackenzie-trauma | Secondary summary of NEJM 2006 | US data |
| Trauma systems | Pooled mortality OR 0.85 | https://core.ac.uk/download/195654223.pdf | Secondary | Odds, not risk |
| Lives saveable in LMICs | 1.73–1.97 M/yr (34–38% of injury deaths) | https://pubmed.ncbi.nlm.nih.gov/22419411/ | Primary | Modelled |
| Base-location optimisation | 91% → 97% coverage with two optimised bases | https://doi.org/10.1186/s12873-017-0142-5 | Primary | HEMS, Australia |
| eCall | −40% urban / −50% rural response time; ~2,500 lives/yr | https://etsc.eu/wp-content/uploads/2014/03/eCall_ETSC_Position_30-September-2013.pdf ; https://www.euronews.com/2019/01/11/new-eu-wide-ecall-system-saves-lives-by-saving-time | Secondary (EC projections) | "10%" ✗ not found |

### Inferences
- The table has 14 primary-source government figures and 5 peer-reviewed Indian studies. That is enough for an evidence slide plus a "Government asks → RescueGrid answers" slide (NAS §10.2, ERSS push API, SC directions (a), (d), (f), (g), MoRTH Table 10.2).

### Gaps
- Items marked ✗ above.
- The primary text of the cashless-scheme guidelines.
- The full Phalodi order.
- Pre-notification outcome evidence.
