# Theme 1 — Safer Speeds on Rural Roads and Highways (India): landscape, what works, gaps, candidate PoCs

Research date: 2026-12-20. Many figures come from secondary write-ups of MoRTH PDFs that I could not fully parse; flagged where so.

## 1. Latest official data (MoRTH "Road Accidents in India" 2024 and 2025)

### Takeaway
The hackathon's numbers match MoRTH's *Road Accidents in India 2024* report (released around June 2026). A **2025 edition is already out** and is worse: about 1.85 lakh deaths, a record, with over-speeding at about 70% and the rural share up to 71.5%. NHs are about 2% of road length but carry about 36.6% of deaths. About 13,795 NH black spots have been identified, and only about 5,000–5,800 have long-term fixes.

### Cited Findings
**2024 report**
- 2024: 4,87,707 accidents, 1,77,175 deaths, 4,71,441 injuries. That is 485 deaths a day, and severity was 36.3 deaths per 100 accidents (21.6 in 2005) — [Policy Edge summary](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks)
- NHs in 2024: 1,50,958 accidents (about 31%) and 64,772 deaths (36.6%) — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks). NHs are about 2.1% of the road network (secondary) — [Datacorp blog](https://www.datacorp.tech/beyond-the-gantry-why-indias-road-safety-push-needs-enforcement-that-moves/). The Supreme Court (Apr 2026) uses "~2% of road length, ~30% of fatalities" — [In Re: Phalodi Accident, 2026 INSC 388](https://indiankanoon.org/doc/78882038/)
- Rural areas had 62.4% of accidents and 70.8% of deaths in 2024 — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks)
- Over-speeding was linked to about 70% of accidents, injuries and deaths. A more precise secondary breakdown gives 70.74% of accidents and 70.28% of deaths — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks); figures surfaced in search of [MoRTH 2024 PDF (OpenCity mirror)](https://data.opencity.in/dataset/33d29ab0-f9e8-4fc7-b404-c93c1ed8e1b8/resource/30af828c-3513-4c74-a919-8daa708f077d/download/road-accidents-in-india-2024.pdf)
- Over-speeding's share is highest on NHs. The 2025 report gives over-speeding on NHs as 75.6% of accidents and 76.5% of deaths in 2025, against 74.9% and 74.6% in 2024 — [MoRTH Road Accidents in India 2025 PDF](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf) (seen via search snippet only; I did not open the PDF)
- Time of day in 2024: the highest accident share fell in 18:00–21:00, then 15:00–18:00. The summary gives no percentages — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks)
- Ages 18–45 were 66.1% of deaths and men 85.8%. Tamil Nadu had the most accidents (67,526) and Uttar Pradesh the most deaths (24,118). The top 10 states had about 75% of deaths — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks)

**2025 report (newer; consider citing it in the pitch)**
- 2025: 5,03,945 accidents (+3.3%), 1,84,769 deaths (+4.3%, the highest ever) and 4,94,321 injuries — [Autocar Pro](https://www.autocarpro.in/news/road-accidents-in-india-rise-33-percent-to-504-lakh-in-2025-fatalities-increase-43-percent-to-185-lakh-136594); [Team-BHP](https://www.team-bhp.com/news/504-lakh-road-accidents-india-2025-185-lakh-fatalities)
- Over-speeding accounted for 70.4% of deaths, 70.2% of accidents and 69.9% of injuries in 2025. Rural areas had 71.5% of deaths, NHs 36.6%, and NHs plus SHs together 58.4%. Two-wheelers were about 47.7% of deaths — [MoRTH 2025 PDF](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf) / [Deccan Herald](https://www.deccanherald.com/india/road-accidents-in-india-claimed-185-lakh-lives-in-2025-morth-4251784)
- Crash types in 2025: hit-from-back was 25.9% of accidents and 23.9% of deaths. Head-on was 19.2% of accidents and 18.9% of deaths — [Deccan Herald](https://www.deccanherald.com/india/rear-end-crashes-top-indias-road-accident-chart-in-2025-claim-over-44000-lives-4251991)
- Coverage says "straight roads and clear weather" are major risk factors in 2025 — [Dynamite News](https://www.dynamitenews.com/national/india-road-accident-deaths-2025-21-deaths-every-hour)
- A June 2026 report calls 21:00–22:00 the "deadliest driving hour". The source may be telematics or insurance data rather than MoRTH — [Business Today](https://www.businesstoday.in/personal-finance/insurance/story/indias-deadliest-driving-hour-is-between-9-pm-and-10-pm-new-road-safety-report-finds-539021-2026-06-24). A telematics study found driving behaviour gets markedly worse after 8 PM (cited in search results; source not verified)

**Black spots (NHs)**
- Feb 2025: 13,795 black spots identified on NHs. Short-term fixes were done at 9,525 and permanent fixes at 4,777 — [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2100384)
- Mar 2025: long-term fixes at 5,036 — [Rajya Sabha PQ](https://rsdebate.nic.in/bitstream/123456789/757577/1/PQ_267_12032025_U1538_p385_p386.pdf). Jul 2025: 5,324 — [Swarajya](https://swarajyamag.com/amp/story/news-brief%2Flong-term-rectification-measures-completed-on-5324-black-spots-on-national-highways-gadkari). Dec 2025: 5,773, with a further 3,705 assessed as not needing long-term work — [Swarajya](https://swarajyamag.com/amp/story/infrastructure/long-term-rectification-works-completed-at-5773-accident-prone-black-spots-on-national-highways-centre) (news reports, not the original replies)
- Black-spot definition: a site where accidents with deaths or grievous injuries recur. The MoRTH rule is about 500 m stretches with 5 crashes or 10 deaths over 3 years (the criterion is from my background knowledge; the PIB release only gives "repeatedly") — [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2100384)
- Pune example: NHAI says it fixed 16 of 22 black spots in the Pune division (Aug 2025), and residents dispute the progress — [Construction World](https://www.constructionworld.in/transport-infrastructure/highways-and-roads-infrastructure/nhai-fixes-16-of-22-accident-hotspots-near-pune/77175)

### Inferences
- Black-spot identification needs **3 years of crash history**, so it is reactive by design. After about 7 years of work, roughly 60% of identified spots still lack long-term fixes. This is the "data latency" gap.
- A large share of rural deaths sit on SH, MDR and village roads that NHAI programmes and ATMS do not cover.
- The deaths concentrate on straight roads, in clear weather and in the evening. That points to speed and behaviour, plus night visibility, rather than geometry alone.

### Gaps
- I could not open the official 2024 or 2025 PDFs. The exact night-time %, head-on % for 2024, and the speeding split for SH and rural roads need checking in Tables 1.5 and 7.3.
- I found no figures for black spots on state highways.

## 2. Deployed government systems and policy

### Takeaway
Enforcement in India is concentrated on **expressways and 4/6-lane NHs**: ATMS, ANPR, section-speed cameras and e-challans under MV Act s.136A. A Supreme Court order of April 2026 now **mandates** ATMS on all 4/6-lane NHs and speed cameras, lighting, retro-reflective signs and transverse bar markings at every black spot. Two-lane rural NHs and SHs, and the approach roads to these corridors, remain largely unenforced. Speed-limit data is fragmented and not machine-readable.

### Cited Findings
**Supreme Court, In Re: Phalodi Accident (Suo Moto WP(C) 9/2025, 13 Apr 2026)**
- NHAI must make ATMS work (TMCC cameras, VSDS speed detectors, VIDS, VMS, emergency call boxes) "across all 4/6-lane highways and expressways" under the Policy Circular of 10.10.2023, and fix non-working units within 60 days — [Indian Kanoon](https://indiankanoon.org/doc/78882038/)
- MoRTH and NHAI must publish the black-spot list within 45 days. A policy framework must require high-intensity LED or high-mast lighting, speed enforcement cameras, retro-reflective signs and transverse bar markings at every black spot. Full installation is due within 4 months of that framework — [Indian Kanoon](https://indiankanoon.org/doc/78882038/)
- Other directions in the order — [Indian Kanoon](https://indiankanoon.org/doc/78882038/):
  - No heavy vehicles may park on the NH carriageway. This is enforced through ATMS alerts and GPS-timestamped e-challans.
  - Patrols every 50 km or less; BLS ambulances and cranes every 75 km or less; truck lay-byes every 75 km.
  - No new dhabas within the right of way.
  - An inter-state committee to cover driving-hour limits.
  - Encroachments are reported through the Rajmargyatra app or the 1033 helpline.
- A separate summary says a MoRTH **SOP for s.136A electronic enforcement dated 28 Oct 2025** exists and that the Court floated a public online dashboard — [Verdictum PDF of judgment](https://www.verdictum.in/pdf_upload/2026/04/18/63765202534270046judgemsc-1776117.pdf) (search-snippet level; the Indian Kanoon text did not mention s.136A, so this needs verifying)

**ATMS, cameras and e-challans in practice**
- NHAI plans ATMS on 1,205 km of NHs in Delhi-NCR, integrated with the e-Challan platform — [Business Standard (Jun 2026)](https://www.business-standard.com/economy/news/nhai-atms-national-highways-traffic-management-delhi-ncr-126062600294_1.html)
- The Delhi–Gurugram and Dwarka expressways have 190 cameras over about 56 km, 65 of them for speed enforcement — [Tribune](https://www.tribuneindia.com/news/delhi/to-curtail-overspeeding-nhai-installs-190-cameras-on-delhi-gurugram-dwarka-e-ways)
- Khammam–Devarapalli NH has 56 ANPR speed cameras. The report did not say when challans would start — [Urban Acres](https://urbanacres.in/nhai-prepares-speed-challan-ua67975295ae5f6968/)
- Mumbai–Pune Expressway: about ₹470 crore of e-challans were issued in a year, mostly for speeding (over 1.7 million car speed challans), but only about ₹51 crore was recovered — [Business Standard](https://www.business-standard.com/india-news/e-challans-worth-470-crore-issued-on-mumbai-pune-expressway-in-a-year-125081000388_1.html); [Angel One](https://www.angelone.in/news/economy/ai-cameras-on-mumbai-pune-expressway-issued-470-crore-in-e-challans)
- Bengaluru–Mysuru Expressway uses paired cameras for section (average) speed, about 60 cameras — [ParkPlus](https://parkplus.io/car-news/60-cameras-installed-on-the-bengaluru-mysuru-expressway-to-curb-speeding-challans-to-be-issues). Sources disagree on whether fines come out of FASTag: a news site says ₹1,000 is deducted from FASTag ([News24](https://news24online.com/india/bengaluru-mysore-expressway-are-you-driving-over-100-fine-automated-from-fastag-yas/155892/)), while an explainer says FASTag cannot be debited for fines ([Spinny](https://www.spinny.com/blog/expressway-and-fastag-challans/)). Delhi's Transport Commissioner only *proposed* FASTag deduction — [Autocar Pro](https://www.autocarpro.in/news-national/deduct-e-challan-fines-through-fastag-delhi-transport-commissioner-118194)
- Vadodara–Mumbai Expressway has lane-wise limits and a ₹1,500 fine above 120 km/h — [Gujarat Samachar](https://english.gujaratsamachar.com/news/gujarat/drive-above-120-kmph-on-vadodara-mumbai-expressway-pay-1-500-fine-28576910363.html). The Delhi–Vadodara Expressway issues lane-discipline e-challans — [Trak.in](https://trak.in/stories/e-challans-for-lane-discipline-starts-on-delhi-vadodara-expressway-heres-what-motorists-need-to-know/)
- The Centre reportedly moved to ease expressway enforcement, with Gadkari calling for a **20% tolerance** above the limit. The date and status are unclear — [Swarajya](https://swarajyamag.com/infrastructure/centre-moves-to-ease-expressway-speed-enforcement-as-gadkari-calls-for-20-per-cent-tolerance)
- I found no national FASTag-based point-to-point enforcement scheme, only proposals and per-expressway paired ANPR (sources above).

**Speed limits**
- Notification S.O. 1522(E) of 6 Apr 2018 sets M1 (car) limits at 120 km/h on expressways, 100 km/h on 4-lane-plus divided NHs, and 70 km/h in municipal limits and on other roads. Lower limits apply to other vehicle classes. States and local bodies can set lower limits. There is a 5% tolerance before action under s.183 — [ACMA copy of notification](https://www.acma.in/uploads/ciculer-attachement/FN-April2018-Speedlimits.pdf); [Rajya Sabha reply](https://rsdebate.nic.in/bitstream/123456789/708999/2/PQ_251_10022020_U926_p222_p223.pdf). Wikipedia wrongly gives 110 km/h for NHs — [Wikipedia](https://en.wikipedia.org/wiki/Speed_limits_in_India)

**Speed governors (AIS-018) and VLTD (AIS-140)**
- CMVR Rule 118, amended in 2002, left the speed-governor mandate to the states. The truck limit is about 60 km/h. As of 2017, few states had even invited applications from approved manufacturers — [MoRTH AIS page](https://morth.gov.in/en/ais?page=6); [Insurance NewsNet](https://insurancenewsnet.com/oarticle/decisive-modi-government-makes-speed-governors-mandatory-for-commercial-vehicles-from-january-31st); [Autocar India "U-turn"](https://autocarindia.com/car-news/government-makes-a-u-turn-on-speed-governors-409588)
- Puducherry's order makes the owner liable for tampering, requires device data to go to VAHAN, and requires a 16-digit device ID — [Puducherry Transport](https://transport.py.gov.in/sites/default/files/SLD_1-1-2.pdf)
- G.S.R. 485(E) of 18 Jul 2025 requires AIS-140 location-recording capability on freight tractors from 1 Oct 2026. The Hindi text was partly garbled, and I could not verify whether it was enforced — [MoRTH notification](https://morth.gov.in/sites/default/files/notifications_document/1-G.S.R.%20485%28E%29-dated%2018th-%20July%2C-2025.pdf)
- Industry estimate: speed governors on commercial vehicles could cut deaths by 20–25% — [Autocar Pro](https://www.autocarpro.in/news-national/speed-governors-cvs-reduce-road-fatalities-india-20253)

**iRAD / eDAR**
- This is a World Bank-funded MoRTH database built by IIT Madras. It runs in 32+ states and UTs. Police stations and state HQs access it through a web app and GIS dashboard, and eDAR went live in 2024 — [Delhi Central iRAD](https://dccentral.delhi.gov.in/en/dccentral/iradedar-central-delhi); [iRAD overview PDF (Jan 2025)](https://dccentral.delhi.gov.in/sites/default/files/dccentral/generic_multiple_files/irad_overview.pdf); [CoERS](https://coers.iitm.ac.in/irad/)
- I found **no public or researcher open-data access**. Only aggregate district tables are published, for example Delhi district portals with monthly 2025 tables and police-station case lists — [DM South East](https://dmsoutheast.delhi.gov.in/irad-edar-south-east). The helpdesk is helpdesk.irad@supportgov.in

**Navigation alerts**
- In Dec 2021, MoRTH, IIT Madras and MapmyIndia (Mappls) signed an MoU. The app gives voice and visual alerts for accident-prone zones, sharp curves, speed breakers and potholes — [Construction World](https://www.constructionworld.in/transport-infrastructure/highways-and-roads-infrastructure/morth--iit-madras--mapmyindia-to-launch-navigation-app-for-road-safety-/31520); [IITM ACR](https://acr.iitm.ac.in/iitm_in_news/iit-madras-mapmyindia-and-morth-sign-mou-to-make-road-travel-a-safer-bet)
- State police deals:
  - Punjab: about 784 black spots mapped, with Punjabi voice alerts — [FPJ](https://www.freepressjournal.in/amp/india/punjab-in-a-first-mappls-app-to-alert-commuters-about-black-holes-on-roads-to-ensure-safety)
  - Gujarat (Nov 2025): black spots, speed-limit info and advisories — [DeshGujarat](https://deshgujarat.com/2025/11/18/gujarat-police-mapmyindia-ink-mou-mappls-app-to-provide-real-time-traffic-alerts-black-spot-updates/)
  - UP Police: speed limits and accident-prone zones — [MarketScreener](https://www.marketscreener.com/quote/stock/C-E-INFO-SYSTEMS-LIMITE-130945925/news/C-E-Info-Systems-Limited-Signs-MoU-Between-Uttar-Pradesh-Police-and-Mapmylndia-41867515/)
- Google Maps India has "Accident-prone area alerts" built with authorities, plus an NHAI partnership — [Google India blog](https://blog.google/intl/en-in/products/explore-communicate/google-maps-in-india-keeping-you-informed-with-new-safety-disruption-alerts/)

**iRASTE (Intel, IIIT-H INAI, CSIR-CRRI, Mahindra)**
- In Nagpur, ADAS was fitted on the city bus fleet together with black-spot and "grey spot" (potential future black spot) analysis. The target was a 50% cut in accidents, and the ADAS was *projected* to cut collisions by up to 60%. CSIR-CRRI produced geometric design plans for 38 black spots and 33 grey spots. The project closed in May 2024 ("#RoadAhead") — [INAI iRASTE Nagpur](https://inai.iiit.ac.in/iraste-nagpur.html); [IndiaAI case study](https://indiaai.gov.in/case-study/using-predictive-ai-to-reimagine-road-safety-in-india); [YourStory](https://yourstory.com/2021/09/iraste-help-india-reduce-road-fatalities)
- In Telangana, work is on NH44, with infrastructure fixes under way at 3 sites and a tender out for 3 more. The page claims "excellent results" in Nagpur without figures — [INAI iRASTE Telangana](https://inaix.iiit.ac.in/iraste-telangana.html)
- **I found no published measured before/after crash reduction for iRASTE.**

**Zero Fatality Corridor (SaveLIFE, MSRDC, Mumbai–Pune Expressway)**
- Deaths fell from 151 (2016) to 63 (2023), a 58.3% drop, and were down 32% since 2022. The programme fixed over 3,500 engineering issues, tightened enforcement, optimised ambulance placement and ran campaigns. The 2021 interim figure was 52% (COVID-adjusted) — [Outlook](https://www.outlookindia.com/national/zero-fatality-corridor-crash-deaths-down-by-583-on-mumbai-pune-e-way-since-2016-says-report); [Autocar Pro](https://www.autocarpro.in/news-national/mumbaipune-expressway-zerofatality-corridor-project-reduces-deathsby-52-79757); [SSIR](https://ssir.org/articles/entry/a_new_model_for_saving_lives_on_roads_around_the_world)

**iRAP / IndiaRAP**
- NHAI's first IndiaRAP project covers about 2,400 carriageway km in UP, Tamil Nadu and Maharashtra (UP 791 km, TN 188 km, MH 309 km assessed) — [iRAP](https://irap.org/?p=2303); [iRAP workshops](https://irap.org/indiarap-news-nhai-workshops-across-india-to-review-results-and-improve-nh-safety-in-3-states/)
- IIT Kharagpur with IndiaRAP assessed 1,400 km of West Bengal SHs — [iRAP news](https://irap.org/tag/indiarap/)
- Earlier, about 12,000 km were assessed across 12 states — [Business Standard](https://www.business-standard.com/article/pti-stories/irap-keen-to-assess-accident-prone-highways-in-india-117111900307_1.html)
- NHAI also runs a highway rating scheme that includes safety — [NHAI notice](https://nhai.gov.in/assets/pdf/highway%20rating%20notice-with%20Attachements.pdf)

### Inferences
- The Supreme Court order creates **immediate institutional demand**: 45-day black-spot lists, 4-month installation of countermeasures, compliance dashboards and patrol coverage every 50 km. A tool that audits countermeasure compliance at black spots, such as lighting, transverse bar markings, signs and cameras, maps directly onto an order NHAI must meet.
- The e-challan collection rate on Mumbai–Pune is about 11%. Enforcement without consequence is weak, which strengthens the case for *prevention* (driver-side warnings) on roads that will never get cameras.
- Speed-limit information sits across gazette notifications, state notifications and sign boards. Commercial apps (Mappls) have it only where state police MoUs exist.

### Gaps
- I did not obtain the s.136A rules text or the 28-Oct-2025 SOP.
- I found no status on whether ATMS has actually been rolled out after the SC order, which was listed for compliance after 2 months.
- Sukhad Yatra and Rajmargyatra features were not researched in depth. Rajmargyatra is mentioned in the SC order for encroachment complaints.
- No national ISA (intelligent speed assistance) mandate for India was found in searches. Assume none exists, but verify against the Bharat NCAP / AIS-ADAS discussion.
- I found no evaluated evidence in the Indian context for rumble strips, transverse bar markings or cat-eyes, beyond their inclusion in the SC order and IRC codes.

## 3. Startups, industry and research

### Takeaway
Private fleet telematics and video telematics (Netradyne, Intangles, LocoNav, Mappls) report large reductions in speeding, but almost all the figures are vendor self-reports. They serve **paying fleets**, not the rural two-wheeler riders, private car drivers or small truck owners who die on rural roads. The research on truck driver fatigue in India is solid.

### Cited Findings
- **Netradyne (Driver-i):**
  - KR Group, over 6 months: 64% fewer distraction events, 65% fewer drowsiness alerts, "100% speeding correction", over 90% less phone use (vendor-published) — [Netradyne](https://www.netradyne.com/news/kr-group-deploys-netradynes-ai-to-build-a-culture-of-safer-driving-across-hazardous-goods-and-passenger-fleets); [Autocar Pro](https://www.autocarpro.in/news/kr-group-reports-sharp-drop-in-driver-risk-events-after-ai-fleet-safety-rollout-133033)
  - Hitachi Cash Management: 72% fewer speeding violations and 50% fewer accidents — [Netradyne](https://www.netradyne.com/customer-stories/hitachi-cash-management-reduces-accidents-by-50-elevates-fleet-security-with-netradyne)
  - IISc and Zoomcar pilot: 14% fewer accidents with alerts on — [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/ai-can-reduce-accidents-study-by-netradyne-iisc-zoomcar-917301.html)
- **Intangles:** an inline driving scorecard covering over-speeding and harsh braking. It claims fuel gains, not crash reductions — [Telematics Wire](https://www.telematicswire.net/?p=68111)
- **LocoNav:** driver scorecards covering over-speeding, harsh acceleration and braking, and sharp turns — [LocoNav](https://loconav.com/fleet-management-solutions/driver-scorecard)
- **Truck fatigue research:** a study of 453 long-haul drivers in Mumbai, Indore and Nagpur found financial incentives raised the odds of falling asleep at the wheel 1.58× (Mahajan et al., TR-F 2019) — [Loughborough repository](https://repository.lboro.ac.uk/articles/Effects_of_driver_work-rest_patterns_lifestyle_and_payment_incentives_on_long-haul_truck_driver_sleepiness/9497444/files/17124113.pdf); [related paper](https://cir.nii.ac.jp/crid/1360576123224604032)
- A SaveLIFE survey found 49% of drivers nationally keep driving when sleepy, and 52.5% in Bengaluru. Trucks were involved in about 15.8% of deaths (RAI 2018) — [IndiaSpend](https://indiaspend.com/why-trucks-kill-so-many-on-indian-roads/); [Quartz](https://qz.com/india/1802052/overworked-truck-drivers-causing-more-road-accidents-in-india)
- **Speed-limit map coverage:** an unverified forum claim says under 1% of Indian OSM road elements carry `maxspeed` — [OSM Community](https://community.openstreetmap.org/t/issue-with-southern-zone-map-missing-maxspeed-tags-for-offline-speed-limiter/130954). Global OSM coverage was about 12% (SotM 2022), and the default India speed rules on the OSM wiki are flagged as "questionable" — [SotM talk](https://media.ccc.de/v/sotm2022-18524-inferring-default-speed-limits); [OSM wiki Maxspeed](https://wiki.openstreetmap.org/wiki/OSM_tags_for_routing/Maxspeed)
- The Google Roads API Speed Limits service exists but is restricted to certain plans and regions — [Google Developers](https://developers.google.com/maps/documentation/roads/speed-limits)
- IIT Madras CoERS (funded by MoRTH) builds iRAD and runs road-safety hackathons — [CoERS hackathon](https://ed.iitm.ac.in/~vb/coers/Hackathon.html)
- An ITU AI for Good report covers AI-based prediction of potential black spots in India — [ITU](https://www.itu.int/net/epub/TSB/2024-AI-for-Good-Innovate-for-Impact/files/basic-html/page149.html)

### Inferences
- Phone-only (no hardware) speed and risk alerts are underserved for the rural mass market. The incumbents sell to fleets, and Mappls and Google alerts depend on black-spot lists that lag by 3+ years.
- Near-miss telematics (harsh braking clusters, speeding hot zones) could find "grey spots" before deaths accumulate. iRASTE validated the idea with bus ADAS, but it needed Intel/Mobileye hardware.

### Gaps
- I found no independent peer-reviewed evaluation of the Indian ADAS and telematics vendors.
- I found no figures on Google Maps speed-limit display coverage in India.
- IDD (India Driving Dataset, IIIT-H) and Mapillary coverage of rural India were not checked.
- I found no academic work on dashcam signage and lighting audits specific to Indian rural roads. Likely candidates are IIIT-H CVIT and IIT Bombay, but this is unverified.

## 4. What NHAI / MoRTH explicitly ask for (calls, RFPs, hackathons)

### Takeaway
I found no Smart India Hackathon problem statement on black spots or over-speeding. The clearest "ask" is the April 2026 Supreme Court directions (ATMS everywhere on 4/6-lane roads, black-spot countermeasures, patrol tracking, dashboards), plus the MoRTH-backed Safer India Hackathon and CoERS hackathons.

### Cited Findings
- No SIH black-spot or speed problem statement appeared in the retrieved lists. The Safer India Hackathon (Indian Road Safety Campaign with MoRTH) and the CoERS hackathon are related — [MyGov Road Safety Hackathon 2021](https://innovateindia.mygov.in/roadsafety-hackathon-2021/); [CoERS](https://ed.iitm.ac.in/~vb/coers/Hackathon.html); [SIH PS list copy](https://www.driems.ac.in/wp-content/uploads/2025/09/Smart-India-Hackathon_PROBLEM-STATEMENTS.pdf)
- The SC order's concrete deliverables are — [Indian Kanoon](https://indiankanoon.org/doc/78882038/):
  - a published black-spot list
  - countermeasure installation at every black spot
  - ATMS operational status
  - drone surveys (DRAMS) twice a year
  - District Highway Safety Task Forces meeting fortnightly
  - a consolidated compliance report within 75 days

### Inferences
- A pitch line could read: "Supports NHAI/District Task Forces to meet SC directions in *In Re: Phalodi Accident* (2026)." That gives the judged "pilot readiness / who deploys it" criterion a credible buyer.

### Gaps
- NHAI's innovation portal and current tenders for "speed enforcement" were not searched.
- I could not confirm a 2025 or 2026 SIH statement on this topic.

## 5. Gaps summary and 3–5 candidate project ideas (buildable by a Next.js/TS + React Native dev)

### Takeaway
The best openings are prevention on roads with **no cameras** (2-lane NH, SH, MDR), **proactive** risk identification before 3 years of deaths, and **compliance auditing** of the countermeasures the SC order requires. All three can be built as phone-plus-web software with open data.

### Cited Findings (evidence underpinning gaps)
- Rural roads have 70.8–71.5% of deaths, and NHs plus SHs 58.4% — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks); [Deccan Herald](https://www.deccanherald.com/india/road-accidents-in-india-claimed-185-lakh-lives-in-2025-morth-4251784)
- ATMS is mandated only on 4/6-lane NHs and expressways — [Indian Kanoon](https://indiankanoon.org/doc/78882038/)
- Black spots need multi-year crash history, and only about 5.8k of about 13.8k have long-term fixes — [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2100384); [Swarajya](https://swarajyamag.com/amp/story/infrastructure/long-term-rectification-works-completed-at-5773-accident-prone-black-spots-on-national-highways-centre)
- OSM speed-limit coverage in India is very low (unverified <1%) — [OSM Community](https://community.openstreetmap.org/t/issue-with-southern-zone-map-missing-maxspeed-tags-for-offline-speed-limiter/130954)
- Evening and night hours have the most crashes — [Policy Edge](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks)
- e-challan recovery is about 11% on Mumbai–Pune — [Angel One](https://www.angelone.in/news/economy/ai-cameras-on-mumbai-pune-expressway-issued-470-crore-in-e-challans)

### Inferences — candidate ideas
1. **"SafeSpeed Rural": a phone-only intelligent speed assistance app with a context-aware speed advisory (React Native, offline).**
   - It infers a *safe* speed, not just the legal one, from OSM road class, lanes, divided or undivided, curvature computed from geometry, settlements, schools and junctions near the road, black-spot proximity, and night or low light.
   - It gives voice alerts in local languages, works offline for low-connectivity rural areas, and gamifies trip scores.
   - Novelty: Mappls and Google alert on *listed* black spots and the legal limit where known. This fills the gap with *inferred* limits and night-adjusted advisories on unenforced 2-lane roads.
   - Demo: drive replay or simulated GPS trace on a real NH/SH, with alerts firing.
   - Data: OSM (road class, maxspeed where present), the 2018 S.O. 1522(E) limits table, published black-spot lists (state police and Mappls-style), sunrise and sunset times.
   - Honest limits: GPS speed error, OSM gaps, no proof yet of behaviour change. Cite ISA evidence from Europe (not researched here).
2. **"GreySpot": crowdsourced near-miss and speed-risk map for proactive black-spot detection (RN data logger plus Next.js dashboard).**
   - Phones log accelerometer harsh-braking and swerve events and speed-over-advisory. Clusters are scored to flag "grey spots" years before the 3-year fatality threshold. It mirrors iRASTE's idea without the ADAS hardware.
   - Dashboard for District Highway Safety Task Forces, which the SC order requires to meet fortnightly.
   - Data: own collection; aggregate district iRAD tables; validate against known black spots, such as Delhi district or Punjab's 784.
   - Novelty: iRASTE needed bus ADAS hardware, while this uses phones and is open.
3. **"Countermeasure Auditor": dashcam or phone-video audit of SC-mandated black-spot countermeasures.**
   - It checks lighting at night (luminance), retro-reflective signs, transverse bar markings, speed-camera presence and missing chevrons on curves.
   - Pipeline: phone video → frames → an off-the-shelf detector (a YOLO model trained on Indian traffic signs; Mapillary or IDD datasets) → geo-tagged compliance report per black spot. The output is a dashboard for NHAI and SC compliance reporting.
   - This is buildable with a TS frontend and a hosted model API. The ML is the riskiest part; report accuracy honestly, especially at night and in rain.
4. **"Section-Speed Lite": low-cost point-to-point average-speed enforcement for 2-lane highways and SHs.**
   - Uses timestamps from existing toll and FASTag reads or cheap ANPR at two points.
   - PoC: a simulator plus web dashboard computing average speed between gantries, issuing a warning SMS first (graduated nudges) before a challan.
   - Policy hooks: s.136A, the 5% tolerance, and the reported proposed 20% tolerance.
   - Risk: the legal basis and the FASTag-for-fines question are unresolved (sources conflict), and the demo depends on simulated data.
5. **"Night-Haul Guardian": fatigue and speed co-pilot for truck drivers (RN).**
   - Uses the phone camera for an eye-closure (PERCLOS) estimate on-device, for example with MediaPipe, plus a speed and hours-driven tracker.
   - Suggests the nearest lay-bye or dhaba, linking to the SC's 75 km lay-bye mandate.
   - Evidence: the 1.58× sleep odds from incentives, and 49% of drivers keep driving while sleepy.
   - Overlaps Netradyne's drowsiness alerts, but phone-only for owner-drivers who cannot afford fleet telematics.

**Recommendation:** Idea 1 combined with Idea 2 is the strongest pairing for a web/mobile developer. Idea 1 is the user app; Idea 2 is the authority dashboard fed by the same app's telemetry. Together they show a deployer (District Task Force or NHAI) and a two-sided flywheel, and every piece runs from the repo with OSM data. Idea 3 adds novelty if ML capacity exists.

### Gaps
- I did not verify the exact OSM `maxspeed` coverage for India. Run a taginfo or Overpass query on India highway=trunk/primary for the pitch.
- I did not check the licences and coverage of IDD and Mapillary rural imagery.
- I found no Indian RCT or quantified evaluation of app-based speed alerts. International ISA evidence (for example EU GSR ISA mandate studies) still needs sourcing.
- data.gov.in accident datasets (state- and NH-wise tables) were not individually catalogued.
