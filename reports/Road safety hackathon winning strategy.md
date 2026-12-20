# Win Theme 3 by fixing Odisha's golden hour

> **⚠️ DEADLINE WARNING: CHECK THE OFFICIAL PORTAL NOW.** A secondary listing says **submissions close 20 December 2026, which is today**. The same listing gives these later dates: **shortlist on 28 Dec 2026**, then a **live pitch to the jury**, then **winners felicitated in Bhubaneswar on 9 Jan 2027**. Prizes are ₹2L per theme: ₹1L, ₹60k and ₹40k ([StartupGrantsIndia listing](https://www.startupgrantsindia.com/road-safety-hackathon-2027-iit-madras-coers)). This is not the organiser's own page. Confirm the closing time and timezone on the official PanIIT / IIT Madras CoERS submission portal immediately ([CoERS](https://coers.iitm.ac.in/?p=250680)). If it really closes today, submit the required idea document first (Track A in the build plan below). The PoC, video and deck are optional extras that earn marks, so add them only if time allows.

**Bottom line.** Enter **Theme 3 (Emergency care)** with **"Raksha Setu"**, a crash-to-care bridge for two-wheeler riders on rural national-highway (NH) corridors in Odisha. The pilot would run on the Berhampur–Bhanjanagar–Taptapani stretch in Ganjam district. The product has two halves. A React Native app turns any budget Android phone into a crash detector, with a cancel countdown, a severity-scored triage packet and an SMS fallback for areas with no data. A Next.js dispatch dashboard sends the victim to the nearest hospital that can actually treat them, not just the nearest designated one, and tracks NHAI's new 10-minute ambulance service level. The choice is narrow but defensible:

- **Organiser fit.** CoERS (IIT Madras), which runs this hackathon, set "RoadSoS" (post-crash trauma access) as a problem statement in 2026. Crash detection with SOS has won first prize more often than any other idea at Indian road-safety hackathons.
- **Policy momentum.** Post-crash care has more new, funded national schemes than any other area: PM RAHAT cashless treatment, the Rah-Veer reward, the NHAI 10-minute norm and the 1033 helpline upgrade.
- **Odisha's own rules create the gap.** Odisha now lets 108 ambulances take victims to empanelled private hospitals but bars transfer after stabilisation, so the *first* hospital choice decides the outcome.
- **Fit to the marks and your skills.** Theme 3 scores highest on PoC (20%) and demo video (10%), and it suits a Next.js/React Native developer.

The honest weakness is impact evidence. Indian studies on the "golden hour" are thin, and crash detection alone is no longer novel. The entry wins only if the twist is front and centre: budget phones, offline operation, capability-aware routing under Odisha's no-transfer rule, and a PM RAHAT/eDAR handoff. Report accuracy honestly, including night, rain and failure cases. **Fallback: Theme 1, "GatiSathi"**, a phone-only speed advisory for unenforced two-lane rural roads plus a "grey-spot" dashboard for the District Highway Safety Task Forces mandated by the Supreme Court. It has the strongest prevention evidence, but its demo is weaker.

## Past winners shipped working two-wheeler prototypes, not ideas

The 2027 event is run by **IIT Madras' Centre of Excellence for Road Safety (CoERS)** as part of the PanIIT Odisha Summit. No earlier PanIIT road-safety hackathon was found, so CoERS's own events are the best predictor of what this jury rewards ([StartupGrantsIndia](https://www.startupgrantsindia.com/road-safety-hackathon-2027-iit-madras-coers); [IITM](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national)). At CoERS's 2023 national ADAS hackathon, 47 teams entered and 6 reached the finale, where they gave **live demonstrations** over several jury rounds. **First prize went to a Bike Safety Enhancement System**: an IMU that detects rash riding, detects a crash when the bike falls, and raises an alert through a phone app. Second was a **LiDAR lane-departure warning that works on faded or missing markings**, a deliberately India-specific design. Third was **ambulance location relayed to a master system that changes traffic signals** along the route ([IITM press release](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-centre-excellence-road-safety-concludes-national)). The same pattern shows up elsewhere:

- **Hackcidents 2023** (IIT Madras with Renault Nissan): won by a device that measures a collision's shock wave and sends location and victim details to hospitals, police and family ([IITM](https://www.iitm.ac.in/happenings/press-releases-and-coverages/pothole-location-alerts-drowsiness-detectors-teams-come)).
- **Smart India Hackathon 2019**: Team Dhruva's bike crash detector "Cognitio" won ₹75,000 ([YourStory](https://yourstory.com/2019/08/team-dhruva-smart-india-hackathon-bike-crash-alert); search snippet only).
- **ThinkSafe Ideathon 2026** (MoRTH/MyGov): the only winner was "GUARDIA – AI Fatigue & Speed Guard for Two-Wheeler Riders" ([MyGov](https://blog.mygov.in/?p=223793)).
- **Kerala 2015**: a smart helmet that lets the engine start only when it is worn took the hardware prize, and the state pledged to implement the winning solution ([World Bank](https://www.worldbank.org/en/news/feature/2015/09/09/promoting-saferoads-to-savelives); snippet only, and implementation is unverified).

The most telling recent signal is the **BIMSTEC AI Road Safety Hackathon (July 2026)**. CoERS and MoRTH set three problem statements, one of which was **RoadSoS: location-based access to trauma centres, ambulances and emergency contacts after a crash**. Among the highlighted solutions was **smartphone crash detection that works without network connectivity**. MoRTH said strong entries would be "groomed and mentored through CoERS to scale" ([IITM](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-brings-bimstec-nations-together-its-first-ever); [IITM node](https://www.iitm.ac.in/hi/node/17946)). CoERS's 2025 virtual hackathon moved toward AI tools for decision-makers, such as an intervention estimator and a "Road Safety Intervention GPT" ([CoERS](https://coers.iitm.ac.in/event/national-road-safety-hackathon-2025/)). That event's winners could not be found.

Failures teach as much. In the 2021 MoRTH/IRSC hackathon, 2,176 ideas were submitted and the jury **recommended none for the planned prizes**, paying ₹5,000 consolation awards instead ([MyGov](https://blog.mygov.in/?p=81133)). At UNITAR's MotoAI hackathon (2025), the only global event found with published judge comments, judges praised **phone-only sensing that needs no extra hardware** and **dashboards that close the loop to policymakers**. They penalised **unclear implementation, privacy gaps around heatmaps, missing metrics and weak differentiation from existing apps** ([UNITAR winners](https://unitar.org/sustainable-development-goals/people/our-portfolio/road-safety-initiative/hackathon/motoai-hackathon-drives-innovation-motorcycle-road-safety/motoai-hackathon-2025-winners)).

The lesson is that this jury rewards a **working, India-specific prototype, shown end to end, that connects to an emergency or enforcement system someone already runs**. Crash detection with SOS has won so often that on its own it is now table stakes. The novelty marks have to come from what happens after detection. One caveat: no source states the jury's reasoning or scores for any CoERS winner. These patterns are inferred from which projects won.

## Each theme has crowded centres and open edges

### Newer data than the brief: the 2025 report

The hackathon text cites MoRTH's *Road Accidents in India 2024*. **The 2025 edition, released in mid-December 2026, is worse**, and quoting it shows judges you are current:

| Measure | 2024 (cited in the brief) | 2025 (latest) |
|---|---|---|
| Accidents | 4,87,707 | 5,03,945 (+3.3%) |
| Deaths | 1,77,175 | 1,84,769 (+4.3%, highest ever) |
| Severity (deaths per 100 accidents) | 36.3 | 36.7 |
| Share of deaths in rural areas | 70.8% | 71.5% |
| Two-wheeler share of deaths | 46.2% | 47.7% |
| Pedestrian share of deaths | 20.6% | 20.4% |
| Share of deaths linked to over-speeding | 70.3% | 70.4% |
| Riders killed without a helmet | — | 59,161 |

NHs plus state highways make up about 5% of the road network but carry **58.4% of deaths** ([Autocar Professional](https://www.autocarpro.in/news/road-accidents-in-india-rise-33-percent-to-504-lakh-in-2025-fatalities-increase-43-percent-to-185-lakh-136594); [Policy Edge, 2024](https://www.policyedge.in/p/morth-road-accidents-report-2024-highways-over-speeding-and-young-adults-remain-key-risks); [Free Press Journal](https://www.freepressjournal.in/india/india-records-506-road-deaths-daily-in-2025-highest-annual-toll-ever-morth)).

**Caveats on these numbers.** All 2025 figures come from news write-ups, not the MoRTH PDF itself. One Business Standard piece gives different totals (5,13,563 accidents and 1,83,382 deaths) ([Business Standard](https://www.business-standard.com/india-news/india-sees-first-decline-in-highway-deaths-since-covid-data-shows-126080300376_1.html)). Before a number goes on a slide, check it against the [MoRTH 2025 PDF](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf). The 70% "over-speeding" share comes from police attribution in FIRs and is known to be over-assigned. Call it "police-attributed", not causal.

**Odisha** is getting worse too. Deaths rose from 5,739 (2023) to 6,142 (2024) to **6,483 (2025), about 18 a day** ([OdishaBytes](https://odishabytes.com/odisha-recorded-18-road-accident-deaths-each-day-in-2025-minister-informs-assembly/amp); [Hans India](https://thehansindia.com/odisha/road-fatalities-rising-despite-safety-steps-1146530)). **Sundargarh and Ganjam are among MoRTH's 100 most accident-prone districts**, and Ganjam recorded 391 deaths in 2024 ([OdishaBytes](https://odishabytes.com/odishas-sundargarh-ganjam-among-indias-100-most-accident-prone-districts/)). Over 2023–2025, Sundargarh had the most deaths (1,515) and Khordha the most accidents (3,644). This comes from a search summary, so verify it ([OrissaPOST](https://www.orissapost.com/road-mishaps-claimed-18364-lives-in-3-years-min/)).

### Theme 1: enforcement is concentrated on the roads that need it least

India's speed response is **camera enforcement on expressways and 4/6-lane NHs**: ATMS, ANPR, section-speed cameras and e-challans under MV Act Section 136A. In *In Re: Phalodi Accident* (April 2026), the Supreme Court ordered NHAI to make ATMS work on all 4/6-lane highways. It also ordered speed cameras, lighting, retro-reflective signs and transverse bar markings at every black spot, District Highway Safety Task Forces meeting fortnightly, and a compliance report within 75 days ([Indian Kanoon](https://indiankanoon.org/doc/78882038/)).

In Odisha, the **IEMS camera e-challan system** started on about 100 km of NH-16 (Panikoili–Rameswar) in July 2024. From August 2026 it expanded to Manguli–Sambalpur, Sambalpur–Raipur, Berhampur–Bhanjanagar and Bhanjanagar–Taptapani ([Ommcom](https://ommcomnews.com/odisha-news/odisha-launches-intelligent-enforcement-system-to-boost-road-safety/); [OdishaBytes](https://odishabytes.com/odisha-launches-e-challan-enforcement-on-4-more-highway-corridors/)). No impact data has been published.

What works:

- **Speed management has the strongest evidence of any lever.** Each 1% rise in mean speed brings about a 4% rise in fatal crash risk ([WHO](https://www.who.int/news-room/fact-sheets/detail/road-traffic-Injuries)).
- **SaveLIFE's Zero Fatality Corridor** cut deaths on the Mumbai–Pune Expressway by 58% between 2016 and 2023, by combining engineering, enforcement and ambulance placement ([Outlook](https://www.outlookindia.com/national/zero-fatality-corridor-crash-deaths-down-by-583-on-mumbai-pune-e-way-since-2016-says-report)).

The gaps:

- **Two-lane NHs, state highways and district roads get no cameras.**
- **Black-spot identification needs three years of deaths.** About 13,795 NH black spots have been identified, and only about 5,773 had long-term fixes by December 2025 ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2100384); [Swarajya](https://swarajyamag.com/amp/story/infrastructure/long-term-rectification-works-completed-at-5773-accident-prone-black-spots-on-national-highways-centre)).
- **Fines often go unpaid.** About ₹470 crore of e-challans were issued on the Mumbai–Pune Expressway, but only about ₹51 crore was recovered ([Business Standard](https://www.business-standard.com/india-news/e-challans-worth-470-crore-issued-on-mumbai-pune-expressway-in-a-year-125081000388_1.html)).
- **Speed-limit data is barely machine-readable.** OpenStreetMap `maxspeed` coverage in India is reported (unverified) at under 1% ([OSM Community](https://community.openstreetmap.org/t/issue-with-southern-zone-map-missing-maxspeed-tags-for-offline-speed-limiter/130954)).
- **Existing alerts lag and vendor evidence is weak.** Mappls and Google black-spot alerts depend on the lagging official lists ([Construction World](https://www.constructionworld.in/transport-infrastructure/highways-and-roads-infrastructure/morth--iit-madras--mapmyindia-to-launch-navigation-app-for-road-safety-/31520)). Fleet telematics vendors report big drops in speeding, but only in self-published figures for paying fleets ([Netradyne](https://www.netradyne.com/customer-stories/hitachi-cash-management-reduces-accidents-by-50-elevates-fleet-security-with-netradyne)).
- **iRASTE** in Nagpur pioneered proactive "grey-spot" detection from bus ADAS data, but it **published no measured before/after crash reduction**. Its 60% figure was a projection ([INAI](https://inai.iiit.ac.in/iraste-nagpur.html); [DST](https://dst.gov.in/ai-make-roads-india-safer-drive)).

### Theme 2: helmet detection is commoditised, so look at correct use, pillions and pedestrians

Two-wheeler users and pedestrians make up about 68% of deaths, the largest victim group. **In 2025, 59,161 people died without a helmet, and 15,925 of them (26.9%) were pillion riders** ([AsiaNews Network](https://asianews.network/one-death-every-nine-minutes-indias-road-accidents-killed-nearly-60000-people-not-wearing-helmets-in-2025/)). Correct helmet use cuts death risk by about 42% ([GRSP](https://www.grsproadsafety.org/new-fact-public-health-print)). In October 2025 the Supreme Court ordered states and NHAI to enforce helmet rules for riders and pillions through e-surveillance, and to write pedestrian-safety rules within six months ([LiveLaw](https://www.livelaw.in/amp/top-stories/supreme-court-issues-directions-to-enforce-helmet-use-curb-wrong-lane-driving-use-of-dazzling-headlights-306174)).

The centre of this theme is crowded:

- **Kerala's AI cameras** and **Bengaluru's**, which generate 87% of the city's challans, already detect riders and pillions without helmets and triple riding ([NewsKarnataka](https://newskarnataka.com/bengaluru/cameras-now-issue-87-of-bengalurus-traffic-challans-constables-just-13/14102025/)). Kerala's claimed fall in deaths comes from ministers, not a controlled study ([Onmanorama](https://www.onmanorama.com/kerala/top-news/2026/06/30/ai-cameras-good-reduced-accident-deaths-transport-min-tells-assembly-echoes-ldf-govt-s-claims-on-safe-kerala-project.html)).
- **Open-source models are easy to find.** Helmet detection with YOLO is a solved problem, and the NVIDIA AI City Challenge has run a helmet-violation track ([arXiv](https://arxiv.org/abs/2404.09432); [GitHub](https://github.com/rumbleFTW/smart-traffic-monitor)).

The open edges:

- **Correct use.** Only 38% of Bengaluru riders wear helmets correctly ([NMJI](https://doi.org/10.25259/NMJI_455_18); via search summary).
- **Pillion use.** Only 1.1% of pillions were observed wearing helmets in Hyderabad ([PubMed](https://pubmed.ncbi.nlm.nih.gov/24529884); via search summary).
- **Supply does not mean wearing.** The draft ABS-plus-two-helmets rule, now pushed to 2028, ensures pillions get a helmet, not that they wear it ([DriveSpark](https://www.drivespark.com/two-wheelers/2026/government-proposes-mandatory-abs-for-l2-two-wheelers-from-april-2028-088689.html)).
- **Rural-highway pedestrian risk.** Peer-reviewed predictors already exist: bus stops, median gaps, roadside eateries, schools and junctions ([SAGE/TRR](https://sage.cnpereading.com/doi/10.1177/03611981261431736)).

### Theme 3: the policy stack is complete on paper, but broken between the links

The national chain now runs: **112 → ambulance → designated hospital → police confirmation in eDAR → TMS claim**. PM RAHAT, launched in February 2026, pays up to ₹1.5 lakh for 7 days of treatment at designated hospitals ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2220125); [Autocar India](https://www.autocarindia.com/industry/government-launches-pm-rahat-scheme-for-road-accident-victims-439046)). In August 2026 **NHAI required ambulances to reach any crash within 10 km in 10 minutes**, with a ₹10,000 penalty for rejecting a ticket ([Swarajya](https://swarajyamag.com/infrastructure/nhai-mandates-10-minute-ambulance-response-within-10-km-of-highway-accidents-links-delays-to-rs-10000-penalty)). In September it announced an AI and caller-location upgrade to the 1033 helpline ([News On Air](https://newsonair.gov.in/nhai-to-upgrade-1033-national-highway-helpline-with-advanced-technology/)).

Odisha's own measures:

- **108 ambulances can now take crash victims to empanelled private hospitals**, but there is **no transfer to a higher facility after stabilisation** ([OdishaBytes](https://odishabytes.com/odisha-allows-108-ambulances-to-transport-road-accident-victims-to-empanelled-private-hospitals/amp/)).
- **PM RAHAT is implemented through district road safety committees** ([OdishaBytes](https://odishabytes.com/odisha-govt-to-implement-pm-rahat-scheme-for-road-accident-victims/)).
- The state reports **107 trauma centres** and plans Level-3 centres every 50 km on NHs ([ETV Bharat](https://etvbharat.com/en/!state/odisha-government-to-strengthen-trauma-care-centres-in-hospitals-national-highways-enn24121005452)).
- The **Rakshak** programme has trained more than 12,865 community first responders and plans to link its app with 108 ([Palladium](https://thepalladiumgroup.com/news/Bridging-Safety-Gaps-A-Community-Led-Road-Safety-Movement-Unfolds-in-India)).

The breaks:

- **Detection depends on premium hardware.** Automatic crash detection exists only on Pixel phones (and only for car crashes) and on Ather scooters ([9to5Google](https://9to5google.com/2023/10/31/google-pixel-car-crash-detection-new-countries/); [Ather](https://atherengineering.substack.com/p/the-safe-bet)). There is no eCall mandate for private vehicles ([Autocar Pro](https://www.autocarpro.in/news-national/ecall-for-cars-in-india-in-the-pipeline-42913)).
- **Few victims arrive in time.** At one 2025 tertiary-centre study in western India, **only 20.6% of crash patients arrived within the golden hour**. Not knowing where nearby facilities were was among the barriers named ([PMC11896012](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11896012/)).
- **Claims stall.** About 20% of cashless-treatment requests were rejected in the pilot, and only about 62% of PM RAHAT claims had been settled about five months after launch ([Daily Pioneer](https://dailypioneer.com/india/nearly-20-per-cent-cashless-treatment-requests-of-road-accident-victims-rejected-since-march-2024); [Business Standard](https://www.business-standard.com/india-news/pm-rahat-scheme-settles-62-claims-disburses-10-crore-since-launch-govt-126073100388_1.html)).
- **Bystanders hold back.** 84% did not know their legal protections ([Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/despite-law-good-samaritans-711050.html)). Only 217 Good Samaritans were rewarded over four years under the earlier scheme ([The Wire](https://m.thewire.in/article/government/rti-reveals-government-rewarded-only-217-good-samaritans-in-four-years)).
- **Sanctioned does not mean functional.** A 2019 report found none of the 80 hospitals funded for trauma upgrades were functional ([Scroll](https://scroll.in/article/952127/scroll_in)).

**Evidence caveats.** The often-quoted claim that "50% of deaths are preventable with timely care" comes from the Law Commission's 201st Report and was seen only through secondary sources ([RMLNLU Journal](https://rmlnlu.ac.in/pdf/RMLNLUJ/RMLNLUJ-Vol-15-2023/12-27.pdf)). The same 2025 study found that arriving within the golden hour was *not* significantly linked to mortality, while consciousness level on arrival was. Do not oversell the golden hour.

## Theme 3 edges out Theme 1 once demo and organiser fit count

No official document ranks the themes. They overlap heavily: a two-wheeler crash on a rural NH at dusk touches all three. The comparison below scores each theme's *best realistic entry* against the hackathon's actual marking weights (1–5 per criterion, weighted to 100). These are judgement scores built from the evidence above, not measured values.

| Criterion (weight) | T1: GatiSathi speed advisory + grey-spot dashboard | T2: pillion/correct-use check or pedestrian risk map | T3: Raksha Setu crash-to-care |
|---|---|---|---|
| Road safety impact (25%) | 4.0: strongest causal lever (speed elasticity), but app-driven behaviour change is unproven | 4.0: largest victim group; helmet effect proven, nudge effect unproven | 3.5: rising severity, but weak Indian golden-hour evidence |
| PoC (20%) | 3.5: GPS replay works; grey-spot validation needs data you lack | 3.5: on-device CV feasible but fiddly | 4.5: sensors → alert → dashboard runs end to end |
| Novelty (10%) | 4.0: inferred limits on unmapped two-lane roads | 3.0: crowded centre | 3.5: only if the routing/offline/PM RAHAT twist leads |
| Technical soundness (10%) | 4.0 | 3.5 | 4.0 |
| Problem and evidence (10%) | 5.0 | 4.5 | 3.5 |
| Feasibility and pilot readiness (10%) | 4.0: SC order, task forces, NHAI telecom-alert precedent | 3.5 | 4.0: 108/112/1033/PM RAHAT buyers exist, but integration is slow |
| Demo video (10%) | 3.0: a drive replay is not dramatic | 3.0 | 5.0: drop → countdown → dashboard lights up |
| Scalability and cost (5%) | 5.0 | 5.0 | 4.5 |
| **Weighted total** | **79** | **74** | **80** |

The totals are close, so tie-breakers decide.

**The case for Theme 3:**

1. **Organiser fit.** CoERS literally posed RoadSoS in 2026, and crash detection with SOS took first prize at CoERS 2023, Hackcidents, SIH 2019 and in the BIMSTEC highlights.
2. **Policy momentum.** Three emergency-care schemes were launched or relaunched within about 15 months, and NHAI has a brand-new 10-minute norm it must prove it meets ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2228172); [MoRTH Rah-Veer](https://morth.nic.in/sites/default/files/Scheme-Guidelines-on-RahVeer.pdf)).
3. **Odisha-specific relevance.** The no-transfer rule turns first-hospital choice into a life-or-death decision that 112's "nearest designated hospital" logic ignores.
4. **Builder fit.** The demo rewards exactly the skills of a web/mobile developer. It needs no ML training risk.

**The steelman for Theme 1:** it attacks causes rather than consequences, it has the best evidence, and NHAI has already piloted location-based phone alerts on high-risk stretches with Jio ([News On AIR](https://www.newsonair.gov.in/nhai-launches-a-pilot-initiative-to-provide-real-time-safety-alerts-for-highway-users)). Prizes are awarded per theme, so Theme 3's popularity with student teams could make it the more crowded field. That is the best reason to switch to the fallback. If you cannot build credible offline handling and capability routing, choose Theme 1, because a plain crash-SOS app will lose on novelty.

As for what authorities would actually deploy: NHAI and Odisha's transport department deploy things that ride on **existing funded programmes, with a named corridor and low capex for the agency** ([PRS: road safety budget head only ~₹400 cr](https://prsindia.org/budgets/parliament/demand-for-grants-2026-27-analysis-road-transport-and-highways)). Raksha Setu is designed to plug into 108/112/1033 and PM RAHAT rather than replace them, and to be piloted on an IEMS-instrumented Ganjam corridor under the district road safety committee.

## Build Raksha Setu: crash detection, capability routing, PM RAHAT handoff

### Name, problem, users and place

**Name:** Raksha Setu ("bridge of protection"). **Theme:** 3, Emergency care that saves crash victims. **Road users protected:** two-wheeler riders and pillions first, since they are 47.7% of deaths. Car occupants are secondary, and bystanders act as first responders.

**Pilot place:** the Berhampur–Bhanjanagar–Taptapani NH corridors in **Ganjam** (a top-100 accident district with 391 deaths in 2024, and already covered by IEMS cameras since August 2026). **Sundargarh**, the highest death count in Odisha over 2023–25, is the second district.

**Problem statement for the idea document:** *A two-wheeler rider who crashes on a rural Ganjam highway at dusk depends on someone noticing and calling for help. Budget phones have no crash detection, and patchy data coverage defeats app-only alerts. Even after a call, 112 routes the victim to the "nearest designated hospital". Under Odisha's no-transfer-after-stabilisation rule, that may be the only hospital the victim ever reaches, whether or not it has a surgeon, CT scanner or free bed. Raksha Setu (1) detects the crash on any Android phone and alerts within seconds, even with no data; (2) sends a triage packet; (3) recommends the nearest hospital that can actually treat the injury; and (4) pre-fills the PM RAHAT/eDAR record so the hospital treats without hesitation.*

State plainly that the crash-to-first-call interval in India is unmeasured. Measuring it in the pilot is part of the contribution.

### Architecture

| Layer | What it does | Stack |
|---|---|---|
| Rider app (React Native, Expo **dev build**, TypeScript) | "Ride Mode" screen with the phone mounted and the screen kept on. Samples accelerometer and gyroscope at 50–100 Hz and reads GPS speed. A detection state machine looks for an impact spike, then rotation, then speed dropping to about 0, then stillness. Shows a 30 s full-screen "I'm OK" countdown with voice and vibration. Then sends the alert, keeps a medical profile (blood group, conditions, emergency contacts), and shows an offline banner with queued alerts. | `expo-sensors`, `expo-location`, `expo-keep-awake`, `expo-sms`, `Linking` (tel:112/108), NativeWind + React Native Reusables or HeroUI Native |
| Bystander mode (same app) | First aid as pictogram steps in Odia, Hindi and English: control bleeding, recovery position, **do not remove the helmet**. A Section 134A "your rights" card. One-tap call to 112. A timestamped, geotagged help log to support a Rah-Veer claim, kept opt-in for privacy. | Same |
| Backend | Incident ingestion, SMS dispatch with retry, hospital readiness table, routing | Supabase (Postgres + PostGIS, Realtime, Edge Functions, Auth); an Indian SMS gateway; **OSRM or Valhalla in Docker on the Geofabrik Odisha extract** (Valhalla isochrones show which hospitals are within 30 minutes) |
| Dispatch dashboard (Next.js App Router + TypeScript) | Live incident queue with severity and a golden-hour timer. A dark map showing incidents, ambulances and hospitals colour-coded by capability. A detail drawer with the impact sparkline and the top 3 *capable* hospitals with ETAs. An NHAI 10-min/10-km SLA timer. "Pre-alert hospital" and "export PM RAHAT/eDAR packet" actions. | shadcn/ui, MapLibre via `react-map-gl/maplibre`, deck.gl, Recharts or Tremor KPIs |
| Hospital page | A simple form the hospital updates: beds, surgeon on call, CT working, blood bank. Receives the pre-alert. | Next.js route with Supabase Realtime |
| Analytics tab (stretch) | Clusters crash and near-crash events with PostGIS `ST_ClusterDBSCAN` for the district task force. This closes the prevention loop the judges like. | PostGIS + vector tiles |
| Optional hardware | ESP32 + MPU6050 helmet clip (about ₹350–500 in parts) over BLE. Works around phone background limits and adds a "helmet worn" signal. | `react-native-ble-plx` (unverified) |

These choices rest on documented constraints:

- **Expo sensor listeners stop when the app is in the background** ([Expo forums](https://forums.expo.dev/t/cant-get-any-sensor-to-work-when-app-is-backgrounded/45465)). So Ride Mode runs in the foreground, and a native foreground service is a stated stretch goal.
- **Google Play restricts silent SMS to default SMS apps** ([Play Console Help](https://support.google.com/googleplay/android-developer/answer/9047303)). So alerts go out through a server-side SMS gateway when data is available, and through a prefilled SMS composer plus a 112 dial when offline. Present this as a deliberate design choice.
- Crash-detection patents use example thresholds of 3, 4 and 8 g ([USPTO](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9916698)). The MOVER study reported over 90% success with thresholds on staged test-track crashes ([CORE](https://core.ac.uk/download/232196698.pdf)). Treat these as starting points to calibrate, not validated values.
- **The MPU6050 saturates at ±16 g.** Set it to that range and list saturation as a limitation.
- The **severity score** (peak g, speed before impact, rotation, post-impact stillness, whether the countdown was cancelled) is a **heuristic triage hint, not a clinical tool**. Say so.

### What to build for real, and what to mock and label

| Build for real (runs from the repo) | Mock or simulate, and label clearly in the demo and README |
|---|---|
| Sensor detection, countdown, alert flow on a real Android phone | Integration with 112 ERSS, 108 and NHAI 1033: no public APIs exist, so show a "dispatch adapter" interface with a mock dispatcher |
| Supabase incidents, Realtime dashboard, SMS to a second phone | eDAR/iRAD and NHA TMS 2.0 PM RAHAT submission: generate the pre-filled packet as JSON/PDF only ([no public eDAR API found](https://coers.iitm.ac.in/irad/)) |
| OSRM/Valhalla routing on real Odisha roads with real hospital coordinates | Hospital readiness: seed plausible values and have one teammate update them live on camera. State that real readiness needs hospital onboarding |
| Hospital list built from trauma-centre annexures in parliamentary answers plus OSM `amenity=hospital` ([Lok Sabha AU1117](https://eparlib.nic.in/bitstream/123456789/956823/1/AU1117.pdf)) | Ambulance positions: simulated GPS tracks along the corridor |
| `replay.ts` harness streaming recorded sensor CSVs through the same detector, with a confusion matrix | The "crash" itself: staged drops in a padded box or helmet onto foam. **Never on a moving vehicle** |

### Build plan

**Track A, if the portal really closes today (≈6–10 hours):**

1. Write the idea document using the problem statement and the eight-point mapping below (about 2 hours).
2. Write a 10-slide deck (about 1.5 hours).
3. Create the repository and build the thinnest working path: Ride Mode detection with a threshold and countdown, which inserts into Supabase, which shows a pin on a Next.js map with the nearest 3 hospitals by straight-line distance. Write an honest README that marks everything else as roadmap (about 4–5 hours).
4. Submit. Do not risk missing the required document for the sake of the optional ones.

**Track B, the build-out for the live jury pitch (≈10 days, 28 Dec – 8 Jan), or the full plan if the portal shows a later deadline:**

| Days | Deliverable |
|---|---|
| 1–2 | Sensor-logger screen. Record at least 3–5 hours and 100+ km of normal two-wheeler riding across potholes, speed breakers, hard braking, phone drops, **night and rain**. Stage 30+ padded-box impacts. |
| 3 | Write `replay.ts`. Tune thresholds on half the logs and report results on the other half. Optional: a small random-forest classifier trained on your own windows plus a public fall dataset (UniMiB SHAR) ([arXiv](https://www.arxiv.org/pdf/1611.07688)). |
| 4 | Self-host OSRM/Valhalla on the Odisha extract. Build the hospital table and capability tags. Write the "nearest capable" ranking. |
| 5 | Edge Function for SMS with retry. Offline composer fallback. Medical profile. |
| 6 | Dashboard polish: queue, drawer, SLA timer, hospital pre-alert page, PM RAHAT packet export. |
| 7 | Bystander mode with first aid, rights card and help log. Odia/Hindi strings. |
| 8 | Evaluation write-up: confusion matrix, false alarms per 100 km, alert latency on 4G/2G/offline, battery drain per hour, device matrix. |
| 9 | Record the demo video, finalise the deck and README, rehearse the live demo with a backup recording. |
| 10 | Buffer, plus the stretch goals (DBSCAN analytics tab, ESP32 clip). |

### Demo video script (≤2 minutes)

| Time | Shot |
|---|---|
| 0:00–0:20 **Problem** | Footage of a real two-lane highway at dusk, filmed by you, with text overlays: "Odisha: 18 deaths a day (2025)". "Ganjam: a top-100 accident district". "Two-wheelers: 47.7% of India's deaths". "Odisha bars transfer after stabilisation, so the first hospital decides." |
| 0:20–1:30 **Solution working** | A rider mounts the phone and turns on Ride Mode. Cut to a padded-box impact (caption: "staged impact, no vehicle"). The countdown runs and nobody cancels. A second phone receives the SMS with a map link and the triage packet. The dashboard updates live: incident pin, severity, golden-hour timer, NHAI 10-min SLA timer. The nearest hospital is shown as "no CT/surgeon"; Raksha Setu recommends the hospital 6 minutes further away that is capable. The hospital page receives the pre-alert. The PM RAHAT packet is exported. Then a two-second airplane-mode clip: the SMS composer and 112 dial fallback. Bystander mode shows "do not remove helmet". |
| 1:30–2:00 **Impact and next steps** | Your measured numbers: detection rate on staged impacts, false alarms per 100 km including night and rain, median alert latency. One line on where it fails. Pilot ask: "Ganjam corridor, 1,000 riders, 10 hospitals, 3 months, with the district road safety committee and 108." Cost per rider: ₹0 in hardware. |

### Honest testing and evaluation plan

Report results **by scenario**, not as one headline accuracy figure:

- **Staged impacts:** true positives and false negatives.
- **Normal riding:** false positives per 100 km, split by day, night and rain.
- **Known false-alarm sources:** potholes, speed breakers, kickstand tip-overs and phone drops, since Ather's engineers call these the core problem ([Ather](https://atherengineering.substack.com/p/the-safe-bet)).
- **Alert delivery time** on 4G, 2G and offline.
- **Battery drain** per hour of Ride Mode.
- **Routing:** how often the "capable" recommendation differs from the nearest hospital, using the seeded readiness data.

Write a "where it fails" section in the README covering:

- low-g slide-outs that never cross the threshold;
- the phone being thrown clear of the rider;
- Indian phone brands (Xiaomi, Oppo, Vivo) that aggressively kill background apps;
- iOS, which is not supported;
- sensor saturation in severe impacts;
- an unconscious victim with no data coverage, where the SMS composer still needs one tap from a bystander;
- stale self-reported hospital readiness;
- the fact that staged drops are not real crashes.

This answers the rule that results must be reported honestly, including failures, and it addresses the "missing metrics" criticism UNITAR's judges raised.

### Deployment pathway and rough costs

These are the realistic hosts:

1. **Ganjam District Road Safety Committee**, which already runs PM RAHAT locally, with the **Odisha Commerce & Transport Department / State Transport Authority** behind it.
2. **Odisha's 108 operator**, for the dispatch adapter.
3. **NHAI's Bhubaneswar regional office / 1033**, for NH incidents and the 10-minute service-level evidence.
4. **IIT Madras CoERS**, for validation. It has a road-safety MoU with Odisha signed in December 2024, with ₹4.52 cr released ([OdishaBytes](https://odishabytes.com/odisha-recorded-18-road-accident-deaths-each-day-in-2025-minister-informs-assembly/amp)).

For distribution, the **Rakshak** first-responder network supplies bystanders. Two-wheeler dealers can onboard riders at registration. Gig and delivery fleets are another channel, and insurers can offer the app under IRDAI's 2022 telematics add-on rules ([Business Standard](https://business-standard.com/article/economy-policy/irdai-permits-general-insurers-to-add-tech-led-add-ons-in-motor-od-cover-122070600551_1.html)).

**Pilot metrics:**

- crash-to-alert time;
- alert-to-ambulance-dispatch time;
- share of victims taken first to a capable hospital;
- PM RAHAT packets accepted without rejection;
- false alarms per 1,000 rides.

**Running costs** (all *my estimates*, so check current prices):

- cloud database and hosting: about ₹2–5k a month at pilot scale;
- a small VM for OSRM on the Odisha extract: about ₹2–4k a month;
- SMS: a fraction of a rupee per message;
- rider hardware: zero;
- optional helmet clip: about ₹600–900 including battery and enclosure, built on the cited ₹350–500 parts cost.

Post-pilot, the app moves to the state data centre or NIC cloud under the transport department, with 1–2 people for operations and maintenance. Present this as **under ₹1 lakh a year for a district**, labelled as an estimate.

### UI/UX direction

**Dashboard.** Use a command-centre layout:

- **Left:** incident queue, built from shadcn `Sidebar`, `Badge` for severity and a golden-hour countdown.
- **Centre:** full-bleed dark MapLibre map with deck.gl layers.
- **Right:** a `Sheet` detail drawer with a `Chart` sparkline of the impact signal, a hospital `DataTable` and action buttons.

Add a `Command` palette (⌘K incident search) and `Tabs` for Live / Hospitals / Analytics. Use one alert colour, red or amber, and only to show severity.

**Layout references:** Dribbble's [Callert dispatcher concept](https://dribbble.com/shots/14459621-Callert-Life-saving-app-concept), the [Emergency collection with Dr+ Ambulance Control Center](https://dribbble.com/maisacarvalho/collections/7483922-Emergency), the [Polaris dispatch ride list](https://dribbble.com/shots/6347925-Polaris-Mobility-Dispatch-Portal-Ride-List), the [Connnect first-responder map](https://www.dribbble.com/shots/22942267-Connnect-Map-Overview), and the real CAD product [NexCAD](https://contra.com/p/EXsL2NXg-nex-cad-computer-aided-dispatch-platform-for-emergency-services).

**Rider app.** One giant Ride Mode toggle, a speed readout, and a full-screen countdown with an "I'm OK" button usable with gloves. Use high contrast for both sunlight and night, plus voice and haptics, with Odia/Hindi strings. Use HeroUI Native or NativeWind + React Native Reusables so the app matches the web's shadcn look.

**Landing/pitch page.** Use Aceternity spotlight or map-beam hero sections and number tickers for the 2025 statistics ([21st.dev on Aceternity](https://21st.dev/blog/aceternity-ui-alternatives)). Keep the effects to the landing page only, because judges score the PoC, not animations. "Certainty UI" could not be verified as a real library. Kokonut UI and Cult UI on 21st.dev are plausible shadcn-compatible alternatives ([21st.dev Kokonut](https://21st.dev/@kokonutd/library/kokonut-ui)).

### Fallback: GatiSathi (Theme 1)

GatiSathi is a phone-only advisory app for two-lane NHs and state highways, where the cameras are not. It infers a *safe* speed, not just the legal limit, from:

- OSM road class and curvature;
- settlements, schools and junctions near the road;
- proximity to published black spots;
- night-time conditions.

The legal limits come from S.O. 1522(E) ([ACMA copy](https://www.acma.in/uploads/ciculer-attachement/FN-April2018-Speedlimits.pdf)). The app gives offline voice alerts in Odia and Hindi. Its harsh-braking and over-advisory events feed a **grey-spot dashboard for Ganjam's District Highway Safety Task Force**, whose fortnightly meetings and compliance reports the Supreme Court mandated ([Indian Kanoon](https://indiankanoon.org/doc/78882038/)).

The stack is the same: Supabase/PostGIS, `ST_ClusterDBSCAN` and MapLibre. The demo replays a GPS trace along Berhampur–Bhanjanagar with alerts firing, and shows grey spots validated against known black spots. Its honest weaknesses are GPS speed error, sparse OSM data and no proven behaviour change. Choose it if you judge Theme 3 too crowded or cannot deliver the routing twist.

## Map every deliverable onto the marking scheme

**Idea submission (required, 8 points)**

| Point | Raksha Setu content |
|---|---|
| Theme | Theme 3, Emergency care, with a link to Theme 2 users (two-wheelers) |
| Problem definition | The no-transfer rule plus no crash detection on budget phones plus "nearest designated, not nearest capable" routing |
| Road users and place | Two-wheeler riders, pillions and bystanders; Berhampur–Bhanjanagar–Taptapani corridors in Ganjam, then Sundargarh |
| Proposed solution | Phone crash detection, triage packet, offline SMS and 112, capability-aware routing, PM RAHAT/eDAR packet, bystander mode |
| Novelty | Any budget Android phone, works without data, capability routing under Odisha's rule, plugs into PM RAHAT and the NHAI 10-minute service level |
| Road safety impact | Rising severity (36.3 → 36.7); 20.6% golden-hour arrival in one study; measurable pilot metrics; no inflated lives-saved claim |
| Evidence | 2025 MoRTH data, Odisha and Ganjam figures, policy documents, own test results |
| Feasibility | Named hosts, costs, mock-vs-real table, post-pilot owner |

**PoC README (8 sections):**

1. Theme and problem.
2. Solution overview.
3. How it works: architecture diagram and detection state machine.
4. Setup and run: `pnpm` web, Expo dev build, `supabase start`, `docker compose up osrm`, seed script, `pnpm replay`.
5. Data and components, crediting every source: OSM/Geofabrik (ODbL), parliamentary trauma-centre lists, UniMiB SHAR if used, Supabase, OSRM/Valhalla, shadcn, MapLibre, deck.gl and any model licences.
6. Results, including where it fails.
7. Demo and pitch links.
8. Team.

Because of the replay harness and seed data, **everything in the video runs from the repo**.

**Pitch deck (≤10 slides, novelty first):**

1. Novelty: "the first hospital decides; we choose a capable one, on any phone, offline".
2. Solution.
3. Current stage, with live screenshots and test numbers.
4. Impact.
5. Feasibility and adoption: hosts and the PM RAHAT/108/1033 fit.
6. Scalability and cost.
7. Team.
8. Roadmap: native foreground service, helmet clip, 108 integration, more districts.

Keep two slides in reserve for evidence and failure modes.

**Where the marks come from:**

- **Impact (25%):** current data plus measurable pilot metrics.
- **PoC (20%):** the end-to-end loop on a real phone.
- **Novelty (10%):** routing, offline operation and PM RAHAT, not detection itself.
- **Technical soundness (10%):** honest constraints (foreground mode, Play SMS policy, saturation).
- **Evidence (10%):** 2025 data with flagged uncertainties.
- **Feasibility (10%):** named Odisha hosts and costs.
- **Video (10%):** the drop-to-dashboard sequence.
- **Scalability (5%):** software only, ₹0 rider hardware.

## Conclusion

The winning move is not inventing a new detector. It is noticing that India's post-crash system was rebuilt in 2025–26, through PM RAHAT, NHAI's 10-minute norm and Odisha's private-hospital routing, and that its weakest joints are now the cheapest to fix in software: the first alert, and the first choice of hospital. A crash-detection app that ends at "SMS sent" repeats the 2019 winner. One that ends at "capable hospital pre-alerted, cashless packet ready, response time logged against NHAI's norm" turns a commodity feature into something a district committee could adopt next quarter.

Two risks deserve respect. First, Theme 3's evidence base is thin, so the credibility gained by honestly reporting false alarms at night and in rain is worth more than any lives-saved projection. Second, because a deadline may be passing today, a submitted idea document beats an unsubmitted perfect demo. Submit first, then build toward the jury pitch, where CoERS's history shows that live, working prototypes win.
