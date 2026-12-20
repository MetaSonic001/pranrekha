# Ganjam (Odisha) pilot corridor: seed-data dossier for RescueGrid

Researched 2026-12-20. OSM figures come from live Overpass API queries run on 2026-12-20 (osm_base timestamp 2026-12-20T15:24Z). The queries used the area `name=Ganjam, admin_level=5`, sent to https://overpass-api.de/api/interpreter. Re-run them at build time to refresh. OSM data is © OpenStreetMap contributors under ODbL (attribution is required in the UI).

Overpass queries used (reproducible):
```
[out:json][timeout:150];area["name"="Ganjam"]["admin_level"="5"]->.a;
(nwr["amenity"~"hospital|clinic|police|fire_station"](area.a);nwr["healthcare"="hospital"](area.a);node["barrier"="toll_booth"](area.a););out center tags;

[out:json][timeout:120];area["name"="Ganjam"]["admin_level"="5"]->.a;
way["highway"~"^(trunk|primary)$"]["ref"](area.a);out tags geom;
```
Note: the public overpass-api.de endpoint repeatedly returned "502 at capacity" during this session. The seed script should cache results to GeoJSON once, or download the Geofabrik extract for eastern India/Odisha and filter it locally with osmium.

## Road geometry: which roads make up the corridor, their length, tolls and chainage

### Takeaway
The pilot corridor is two IEMS-camera corridors, both two-lane:
- **Berhampur–Bhanjanagar**, on NH-59 (with NH-157 north of Aska/Bhanjanagar per one report).
- **Berhampur–Taptapani**, on SH-17 (Berhampur–Digapahandi) plus NH-326.

The 4-lane NH-16 crosses Ganjam for about 70 km of centreline; OSM shows 143.9 way-km, which double-counts the dual carriageway. NH-16 chainage is published (Gurapalli plaza covers km 362–419.6; Puintola–Ichchhapuram is km 419.6–484), so a km-stone location model is feasible on NH-16. OSM tags the route refs well across Ganjam.

### Cited Findings
- IEMS e-challan was switched on (article dated 1 Aug 2026) for the **Brahmapur–Taptapani** and **Berhampur–Bhanjanagar** corridors, among others.
  - The article calls Taptapani "NH/SH" and Bhanjanagar "NH", both two-lane, in Ganjam.
  - Speed limits: two-wheelers 50 km/h; LMV and HMV 60 km/h (+5% tolerance).
  - Offences detected: over-speed, triple riding, no helmet, wrong side.
  - No camera count or violation counts are given.
  - Source: [OdishaBytes, 1 Aug 2026](https://odishabytes.com/odisha-launches-e-challan-enforcement-on-4-more-highway-corridors/)
- Deccan Chronicle lists the four corridors as Manguli–Sambalpur, Sambalpur–Raipur, Berhampur–Bhanjanagar and Bhanjanagar–Taptapani. OdishaBytes describes only three. — [Deccan Chronicle](https://www.deccanchronicle.com/nation/odisha-govt-activate-ai-cameras-on-four-national-highway-corridors-1976832); [OdishaBytes](https://odishabytes.com/odisha-launches-e-challan-enforcement-on-4-more-highway-corridors/) (the corridor naming conflicts: "Berhampur–Taptapani" vs "Bhanjanagar–Taptapani")
- An earlier OdishaBytes IEMS report gives route numbers: Brahmapur–Taptapani = **NH-326 and SH-17**; Brahmapur–Bhanjanagar = **NH-59 and NH-157**. — [OdishaBytes (expansion report, via search snippet)](https://odishabytes.com/odisha-expands-automated-e-challan-system-against-traffic-violators/amp/) (seen only as a snippet; not fetched)
- OSM route refs in Ganjam (trunk/primary ways). Way-km is the sum of way lengths, so oneway dual carriageways count twice:

  | ref | OSM way-km | bbox (lat/lon min → max) | notes |
  |---|---|---|---|
  | NH16 | 143.9 (+34.6 tagged "NH16;NH516A", +3.3 Berhampur bypass) | 19.067,84.653 → 19.688,85.178 | trunk, mostly oneway pairs; names "Behrampur Bypass", "Chilika Bypass" |
  | NH59 | 141.8 | 19.275,84.123 → 19.91,84.896 | trunk; names "Aska Road", "GopalPur Road" |
  | NH157 | 76.3 | 19.601,84.415 → 20.164,84.672 | trunk |
  | NH326 | 68.0 | 19.379,84.276 → 19.6,84.633 | trunk (Aska → Taptapani side) |
  | SH17 | 24.5 | 19.325,84.564 → 19.379,84.769 | primary (Berhampur → Digapahandi side) |
  | NH516A | 32.7 | 19.272,84.897 → 19.526,85.224 | trunk |
  | SH36 / SH30 / SH22 / SH31 / SH21 / SH29 etc. | 96.2 / 86.8 / 62.5+50.7 / 41.8 / 45.1 / 36.5 | — | primary; note inconsistent ref spelling ("SH22" vs "SH 22", "SH36" vs "SH-36") |

  — Source: Overpass API query run 2026-12-20, https://overpass-api.de/api/interpreter (OSM)
- NH-16 chainage and tolls:
  - **Gurapalli toll plaza** covers Sunakhala–Puintola, km 362.000–419.600: 57.6 km tollable, 4 project lanes, 8 toll lanes. — [Goodreturns toll listing](https://www.goodreturns.in/gurapalli-toll-plaza-tp449.html) (aggregator; verify against the NPCI plaza master)
  - The Puintola–Ichchhapuram section of NH-16 (old NH-5) runs km 419.600–484.000, about 64.4 km by subtraction. — [MoRTH reply PDF](https://morth.gov.in/sites/default/files/858-859376216426182179421819728479021.pdf) (from a search snippet)
  - Ichapur–Tangi on NH-16 in Odisha is about 140 km and four-lane. — [Rajya Sabha PQ](https://rsdebate.nic.in/bitstream/123456789/746199/1/PQ_262_06122023_U419_p371_p383.pdf) (snippet)
  - Six-laning of the 110 km Tangi/Chandpur bypass–Berhampur stretch is pending. — [OrissaPOST](https://www.orissapost.com/?p=789773) (snippet)
  - NPCI's FASTag plaza master lists (with plaza coordinates/IDs) can seed the toll plazas. — [NPCI Plaza Master Apr 2025](https://www.npci.org.in/PDF/netc/Plaza-Master-April-2025.pdf) (not opened)
- OSM has two unnamed `barrier=toll_booth` nodes in Ganjam, at **19.63817, 85.14015** (node/2954631017) and **19.63825, 85.14003** (node/2954631018), on NH-16 in north Ganjam. — Overpass 2026-12-20

### Inferences
- Use NH-59 Berhampur→Aska→Bhanjanagar as corridor A, and SH-17 Berhampur→Digapahandi plus NH-326 →Taptapani as corridor B.
- The NH-326 bbox reaches lon 84.276, west of Taptapani, so clip corridor B at Taptapani.
- OSM geometry is good enough for OSRM/OSMnx routing. Lengths should be computed from centreline after merging oneway pairs.
- NH-16 km-stones can be simulated by linear referencing from the published chainage anchors: km 419.6 at Puintola. The Gurapalli plaza range (km 362–419.6) is mostly in Khordha/Ganjam; check which side of the border it sits.
- The two-wheeler speed limit of 50 km/h on the corridor is a usable rule for the rider-app speed nudge.

### Gaps
- There is no official length for Berhampur–Bhanjanagar or Berhampur–Taptapani. Compute from OSM.
- I could not confirm the name of the OSM toll booth at 19.638, 85.140 (likely the NH-16 plaza north of Ganjam town). No source gave the plaza's name or chainage.
- "Sorada Toll Gate, Karadabadi" is named as an accident zone (see crash section), but it has no coordinates in OSM results.
- AADT/traffic volume on NH-16 or the corridor: none found. Simulate it.

## Hospitals and facilities

### Takeaway
OSM has **71 hospital and 54 clinic** features in Ganjam, heavily clustered in Berhampur. Coordinates exist for the key anchors: MKCG Medical College, Chhatrapur district hospital, Bhanjanagar SDH, CHC Khandadeuli, and 13+ "Government Hospital" PHC-type nodes. Capability data is thin and conflicting:
- MKCG has about 1,190 beds and a 24/7 trauma centre per its own site, but there are reports of an unused trauma building and super-specialist shortages.
- Trauma centres for Bhanjanagar and Khallikote were announced in 2023.

Capability fields (trauma level, ICU, neurosurgery) must be marked "simulated/unverified" unless confirmed.

### Cited Findings
- **MKCG Medical College & Hospital, Berhampur:**
  - OSM way/245628747 at 19.30992, 84.81205 ("General medicine"), and way/245628815 "M.K.C.G. Medical College Hospital" at 19.30796, 84.81112. — Overpass 2026-12-20
  - 1,190+ beds in recent listings; an older report said 1,082 beds against more than 1,200 daily patients. Its site claims a 24/7 trauma centre and "centre of excellence for Trauma Care in Southern Odisha". Another report says the trauma care centre was "lying unused" (date unclear). — [Wikipedia](https://en.wikipedia.org/wiki/MKCG_Medical_College); [OrissaPOST](https://www.orissapost.com/resentment-brews-over-lack-of-infra-at-mkcg) (via search summary; not fetched)
  - Neurology/neurosurgery are affected by super-specialist shortages. — [OdishaTV](https://odishatv.in/news/odisha/healthcare-goes-for-toss-in-mkcg-hospital-sans-super-specialist-doctors-250078) (snippet)
  - 30 emergency beds in casualty (third-party listing). — [Careers360](https://www.careers360.com/colleges/mkcg-medical-college-berhampur/facilities) (low confidence)
- **District HQ Hospital, Chhatrapur:** OSM way/354246372 "Chatrapur Main Hospital" at 19.35594, 84.98802, tagged emergency=yes, operator government. — Overpass
- **Bhanjanagar SDH:** OSM node/7079232173 "Bhanjanagar Sdh" at 19.93224, 84.57998. "Ghumsur Hospital" node/7715905847 is nearby at 19.9343, 84.57982 and may be a duplicate or alias. — Overpass
- **CHC Khandadeuli:** node/7085652259 at 19.48456, 85.01055 (government). — Overpass
- **"Government Hospital" nodes (likely PHC/CHC; type not tagged)**, from Overpass 2026-12-20:
  - Pudamari 19.43628, 84.47018
  - Bellagam 19.42918, 84.82588
  - Patapur 19.45094, 84.59627
  - Hatiotta 19.68957, 84.76962
  - Sahaspur 19.42131, 84.60461
  - Banthapalli 19.31232, 84.72072
  - Kanchuru 19.42331, 84.76857
  - J. Dayanidhipur 19.48719, 84.82838
  - Gangapur 19.77867, 84.60838
  - Kankorada 19.46444, 84.66509
  - Sumandi 19.16332, 84.52952
  - Chikili Talapada 19.57419, 85.01523
  - Bishnuchakra 19.7477, 84.67487
  - Gopalpur 19.26014, 84.90526
  - unnamed 19.70127, 84.83191 and 19.83011, 84.56151
  - Ayushman Arogya Mandir 19.41884, 84.86731
  - Maternity Centre 19.44972, 84.76406
  - Police Hospital, Chhatrapur 19.36116, 84.98292
- **Private hospitals in Berhampur with OSM coordinates**, from Overpass 2026-12-20:
  - Amit Hospital 19.31486, 84.79317
  - Aastha 19.31192, 84.80549
  - Abhaya 19.31389, 84.80071
  - Ayush 19.31734, 84.80307
  - Gurudev 19.31449, 84.80195
  - Sri Ram 19.30876, 84.81849
  - Neelachala 19.30669, 84.80583
  - Jasodhara Life 19.32115, 84.77094
  - Berhampur Cardiac & Multi Speciality 19.3068, 84.80851
  - Apollo Hospital 19.31125, 84.80506
  - City Hospital 19.31274, 84.79346
  - Kalinga Hospital 19.31433, 84.77597
  - New Kalinga 19.31027, 84.80521
  - KGN Sparsh 19.30523, 84.80066
  - Christian Hospital for Women & Children 19.30572, 84.7981 (emergency=yes)
  - Red Cross Hospital 19.31488, 84.78616
  - Ashutosh Hospital 19.3078, 84.81935
  - Kiran Orthopaedics Centre (clinic) 19.31412, 84.80092
  - Samantara Hospital, Bhanjanagar 19.94833, 84.57719
  - Suresh Hospital 19.17043, 84.72014
  - Gurukrupa Hospital 19.6055, 84.67021
  - Sachidananda Hospital 19.20031, 84.61483
- **BSKY-empanelled hospitals in Ganjam (older list, date unclear):** Aastha, Abhaya, Aishrat, Amit, Asutosh, Ayush, Devine, Ecos Eye, Gurudev, Jasodhara Life, Modern Eye Care, New Neelachal, Radha Swami Seva Sadan, Sankara Eye, Sri Ram, Sri Satyasai. — [Bhadrak district PDF with Ganjam section](https://bhadrak.odisha.gov.in/sites/default/files/2023-06/2019072461.pdf) (snippet). The current list is at [bsky.odisha.gov.in](https://bsky.odisha.gov.in) and [NHM Odisha "Empanelled Hospital Under BSKY-V20" PDF](https://nhmodisha.gov.in/writereaddata/Upload/Documents/Empanelled%20Hospital%20Under%20BSKY-V20.pdf) (not opened)
- **PM-JAY empanelled per a directory with HFR-style IDs:** Amit Hospital (HOSP21P110337), Yasoda Nursing Home (HOSP21P110388), Sai Aaradhya (HOSP21P110373), Sairam (HOSP21P110377), Prushottam (HOSP21P110749), Aeshrat Nursing Home (HOSP21P110336), Sara Hospital (HOSP21P25244242). — [publicservicesmap.in, e.g. Amit](https://www.publicservicesmap.in/hospitals/centre/amit-hospital-ganjam-odisha-hosp21p110337) (aggregator; verify on the PM-JAY hospital finder)
- **Trauma facilities:**
  - 2023 report: two more trauma care centres were to be set up at **Khallikote and Bhanjanagar**, in addition to the existing one in Berhampur. — [OrissaPOST](https://www.orissapost.com/two-more-trauma-care-centres-soon-in-ganjam-district) (snippet)
  - Statewide: 33 TCFs (3 Level I, 4 Level II, 26 Level III) in a 2022 report, vs "106 trauma care facilities, 1,560 beds" in a 2023 report. The two counts conflict and are probably defined differently. — [ETV Bharat](https://etvbharat.com/en/!state/odisha-government-to-strengthen-trauma-care-centres-in-hospitals-national-highways-enn24121005452); [Kalinga TV, 55 TCFs along NHs](https://kalingatv.com/?p=388677) (snippets)
  - MoHFW "List of 196 Trauma Care Facilities" PDF — [mohfw.gov.in](https://main.mohfw.gov.in/sites/default/files/List%20of%20Trauma%20Care.pdf) (Odisha rows not checked). MoHFW programme brief: Level III = district/tehsil hospitals of 100–200 beds; Level II gives definitive care for severe trauma. — [MoHFW brief](https://MAIN.MOHFW.GOV.IN/sites/default/files/Prog%20brief%20Trauma%20component%20.pdf)

### Inferences
- Seed MKCG as the corridor's only "definitive trauma" destination, labelled "Level I/II claimed, verified = false".
- Seed Chhatrapur DHH and Bhanjanagar SDH as Level III candidates (simulated).
- Seed the Government Hospital nodes as PHC-level "stabilise only".
- Seed BSKY/PM-JAY private hospitals as "empanelled (per list dated X)". This is exactly the decision Odisha's no-transfer rule makes high-stakes.
- There are OSM gaps: no named CHC nodes for Aska, Hinjilicut, Digapahandi, Polasara or Kabisuryanagar were returned. Add these from HFR/NHM lists or mark them as manually geocoded.

### Gaps
- I did not reach the ABDM HFR public API, the data.gov.in facility CSV, or the PM-JAY hospital finder export (budget). These are the next sources for CHC/PHC coordinates and NIN/HFR IDs.
- There is no verified ICU bed count, neurosurgery availability or trauma level for any Ganjam facility.
- I could not confirm a PM-RAHAT designated-hospital list for Ganjam.

## Ambulances

### Takeaway
Odisha's 108 statewide fleet is **860 operational (411 ALS, 449 BLS)** as of Sept 2025, with 421 replacements approved. A larger "1,366 EMAS fleet" figure probably includes 102 Janani vehicles and other services. There is no Ganjam breakdown. Balasore (61: 15 ALS/46 BLS) is the only published district figure and can serve as a template for scaling Ganjam's fleet. The contracted 108 response-time benchmark is 30 min (102: 35 min).

### Cited Findings
- Sept 22, 2025: 860 operational 108 ambulances (411 ALS, 449 BLS); replacement of 421 approved. Balasore has 61 (15 ALS, 46 BLS), with 21 within a 30 km radius of the DHH. No operator named. — [Ommcom News](https://ommcomnews.com/odisha-news/odisha-has-860-operational-108-ambulances-health-minister/)
- A 2024 account gives an EMAS fleet of 1,366 (including 411 ALS and 6 boat ambulances), about 1.3 lakh patients/month, and a response time under 20 min. This conflicts with the 860 figure; it likely includes 102. — [search summary of Statesman/OmmCom sources](https://ommcomnews.com/odisha-news/5t-fulfills-promise-of-reduction-in-ambulance-response-time-to-20-minutes) (snippet)
- The original 2013 plan was 420 ambulances at 20:80 ALS:BLS, with Ganjam in phase 1. Targets were 20 min urban, 25 semi-urban, 35 rural. A 2023 corrigendum revised them to 30 min for 108 and 35 min for 102. — [Odisha Annual Reference 2014](https://magazines.odisha.gov.in/orissaannualreference/2014/pdf/227.pdf); [NHM Odisha corrigendum](https://nhmodisha.gov.in/wp-content/uploads/2023/08/Corregendum108102104.pdf) (snippets)
- CM flagged off 150 new 108 ambulances. — [Sambad English](https://sambadenglish.com/latest-news/odisha-cm-flags-off-150-new-108-ambulances-to-strengthen-emergency-healthcare-services-10940297) (snippet; date not checked)
- 108 service description — [NHM Odisha 108 page](https://nhmodisha.gov.in/frm108services.aspx) (not opened)

### Inferences
- Simulate Ganjam's fleet by population share: Ganjam is about 8.4% of Odisha's 2011 population (3.53 M of about 41.97 M). Note that the 41.97 M state total is from the Census 2011 headline, not fetched here. That gives roughly 60–75 vehicles, about 48% ALS.
- Label all bases and live positions "simulated".

### Gaps
- I did not verify the current operator; the user suggested Ziqitza.
- No figures found for 1033 NHAI ambulances on NH-16 Odisha, the Ganjam 102 count, or a district response time. The 2024 CAG Odisha report ([Report No. 7](https://cag.gov.in/uploads/download_audit_report/2024/Report-No.-7,-2024,-Odisha-06a2bddfc267485.54946769.pdf)) likely has 108 availability data; I did not open it.

## Crash data

### Takeaway
Ganjam figures:
- **2023:** 740 accidents, 405 deaths.
- **2024:** 818 accidents, 391 deaths, 546 injuries. That is about 46% of deaths on NHs and about 41% of accidents attributed to over-speeding. A later report says 820 accidents, 392 deaths, 710 injuries, with 171 deaths on NHs and 110 on SHs.

Ganjam is one of MoRTH's 100 most accident-prone districts. Named accident zones include NH-16 Girisola–Puintala and Sorada Toll Gate, Karadabadi.

### Cited Findings
- 2024: 818 accidents, 391 deaths, 546 injuries; 2023: 740 accidents, 405 deaths. About 46% of deaths on NH; about 41% of accidents over-speeding; ranked 3rd in the state.
  - Jan 2025: 61 accidents, 30 deaths (Ganjam police district 21, Berhampur police district 9).
  - Source: [OrissaPOST, 12 Feb 2025](https://www.orissapost.com/road-accidents-in-ganjam-claimed-391-lives-in-2024)
- Aug 2025 report: 820 accidents, 392 deaths, 710 injuries in 2024; 171 deaths on NH, 110 on SH; 60% of those killed were not wearing helmets; Ganjam and Sundargarh are among India's 100 most accident-prone districts. — [OdishaBytes](https://odishabytes.com/odishas-sundargarh-ganjam-among-indias-100-most-accident-prone-districts/) (via search summary; the injury figures conflict with OrissaPOST)
- One report says Ganjam had the most road deaths in the state: accidents down 13.42% Jan–Sep year on year, but deaths up 4.58% (year unclear, likely 2025). — [OrissaPOST](https://www.orissapost.com/ganjam-tops-list-in-road-mishap-deaths) (snippet)
- Named accident-prone zones (undated): NH near Ujaleswari Temple, Palala Maharaja College Square, Golanthara Square, Haldiapadar Square, Bhanjanagar Jilundi, Sorada Toll Gate Karadabadi. — [OrissaPOST](https://www.orissapost.com/rising-road-deaths-spark-concern-in-ganjam/) (snippet; the attribution of the list to this exact URL is uncertain among the OrissaPOST results)
- Black spots identified on the NH from Girisola to Puintala (about 2021–22). — [OrissaPOST](https://www.orissapost.com/spurt-in-road-mishaps-in-ganjam) (snippet; date uncertain)
- Odisha state deaths: 5,739 (2023), 6,142 (2024), 6,483 (2025). — from an earlier research note citing [OdishaBytes](https://odishabytes.com/odisha-recorded-18-road-accident-deaths-each-day-in-2025-minister-informs-assembly/amp)
- Odisha Transport road safety programmes: [DEESHA](https://odishatransport.gov.in/content/DEESHA/1) and [Rakshak](https://odishatransport.gov.in/content/Rakshak/1)

### Inferences
- Seed historical crashes synthetically to match the district totals: about 820 accidents/year, about 47% of deaths on NH and 28% on SH. Place hotspot weights at the named squares once they are geocoded.
- Golanthara and Haldiapadar are on NH-16 near Berhampur; Jilundi is near Bhanjanagar. Geocode manually and label the source.

### Gaps
- There is no official 2025 Ganjam annual total, no IEMS violation counts for the Ganjam corridors, and no Kaggle/data.gov.in Odisha district-level crash dataset verified in this pass.
- No coordinates for the black spots.

## Population and exposure

### Takeaway
Ganjam's 2011 population was 3,529,031, the largest of Odisha's 30 districts. Village-level exposure should come from WorldPop/GHSL rasters (not fetched). No AADT figures were found.

### Cited Findings
- Population 3,529,031 (Census 2011), the most populous district in Odisha. — [Wikipedia: Ganjam district](https://en.wikipedia.org/wiki/Ganjam_district)
- The Census 2011 catalogue (district code 388 per search summary) — [censusindia.gov.in NADA](https://censusindia.gov.in/nada/index.php/catalog/10217)

### Gaps
- WorldPop/GHSL extraction along the corridor buffers and NH-16 AADT were not researched. Use WorldPop 100 m India rasters at build time and simulate AADT.

## Police and first responders

### Takeaway
OSM has 13 police and 3 fire-station features in Ganjam, including Purushottampur PS and Fire Station and the Chhatrapur PS/SP office. Coverage is incomplete: there are no OSM police nodes for Aska, Digapahandi, Bhanjanagar town, etc. Rakshak has trained 12,865 first responders statewide (no Ganjam split). The first phase of 112 ERVs gave Ganjam 3 vehicles.

### Cited Findings
- OSM police (Overpass 2026-12-20):
  - Town Thana (Berhampur) 19.31377, 84.78269
  - Baidyanathpur PS 19.30567, 84.80579
  - Chamakhandi PS 19.3406, 84.93414
  - Chhatrapur Main PS 19.35176, 84.97947
  - Police Station 19.35319, 84.98651
  - SP Office 19.35358, 84.98326
  - Purushottampur PS 19.52002, 84.88161
  - SDPO office 19.51935, 84.88983
  - Police Station (way) 19.88603, 84.63725, near Bhanjanagar
  - RPF Chhatrapur Outpost 19.35983, 84.97468
  - OSAP 8th Bn 19.38006, 85.02658
- OSM fire stations: Chatrapur Fire Station 19.35827, 84.99425; Purushottampur Fire Station 19.51203, 84.87258; Fire station (Berhampur) 19.31246, 84.78954. — Overpass
- Rakshak was launched in Nov 2021 with a target of 30,000. 381 master trainers and 12,865 first responders have been trained across 30 districts and posted near accident-prone zones (eateries, etc.). A planned integration of the Rakshak portal with 108 is reported. — [Palladium, Jun 2024](https://thepalladiumgroup.com/news/Bridging-Safety-Gaps-A-Community-Led-Road-Safety-Movement-Unfolds-in-India); [OdishaBytes launch](https://odishabytes.com/naveen-inaugurates-rakshak-to-train-30000-first-responders-to-road-accidents/)
- 112 ERSS: the first phase deployed 112 ERVs (3 in Ganjam); 112 later added ambulance/fire access, led by the Fire Services DG. — [Hans India](https://thehansindia.com/news/national/odisha-govt-launches-106-emergency-response-vehicles-736755); [OdishaTV](https://odishatv.in/news/odisha/dial-112-for-ambulance-fire-services-to-provide-emergency-aid-in-odisha-270495) (snippets; figures in titles conflict: 106 vs 112 ERVs)

### Gaps
- No figures found for Odisha Highway Patrol units in Ganjam, the Ganjam Rakshak count, 112 call volumes or the 112 operator. Simulate Rakshak volunteers at named dhabas/squares with a "simulated" label.

## Odisha policies to embed

### Takeaway
Odisha now lets 108 take road-crash victims to the nearest PM-JAY/Gopabandhu-empanelled private hospital. Both private and government hospitals must stabilise first, regardless of medico-legal formalities or payment. 108 is barred from shifting the patient onward after stabilisation. Empanelled hospitals are tagged in the dispatch system. PM-RAHAT gives free treatment for up to 7 days if the victim reaches hospital within 24 h.

### Cited Findings
- Reported 10 Dec 2026: the order lets 108 carry road-accident victims to the nearest PM-JAY or Gopabandhu-empanelled hospital; previously only government hospitals were allowed.
  - Both government and private hospitals must stabilise without waiting on medico-legal or payment formalities.
  - 108 may not shift the patient to a higher facility after initial stabilisation.
  - NHM asked the operator to tag empanelled hospitals in dispatch.
  - Source: [OdishaBytes](https://odishabytes.com/odisha-allows-108-ambulances-to-transport-road-accident-victims-to-empanelled-private-hospitals/amp/) (via search summary; the full order text was not found)
- PM-RAHAT, Odisha: empanelled hospitals must give free emergency treatment for up to 7 days to MV-accident victims brought within 24 h. — [ThePrint](https://theprint.in/india/odisha-directs-empanelled-hospitals-to-offer-free-treatment-to-accident-victims-under-pm-rahat/3014070/); [OrissaPOST](https://www.orissapost.com/road-accident-victims-to-get-free-emergency-care-in-odisha-under-pm-rahat/) (snippets)
- Odisha's 2019 golden-hour SOP for free treatment — [Republic](https://www.republicworld.com/india/odisha-government-to-strengthen-golden-hour-management-with-sop)

### Inferences
- The routing rule engine should rank destinations by capability first, then by empanelment (PM-JAY/BSKY flag), then by ETA. It should show a warning that "post-stabilisation transfer by 108 is barred", because the first destination decides definitive care.

### Gaps
- No Odisha Rah-Veer/Good Samaritan award counts and no 112 operator/call volumes were found.

## Languages

### Takeaway
Ganjam first languages (Census 2011): **Odia 91.29%, Telugu 7.17%, Kui 0.44%, Sora 0.42%**. The voice/UI priority should be Odia > Telugu > Hindi/English. Hindi's share is not reported among first languages.

### Cited Findings
- Odia 91.29%, Telugu 7.17%, Kui 0.44%, Sora 0.42% (Census 2011). — [Wikipedia: Ganjam district](https://en.wikipedia.org/wiki/Ganjam_district) (secondary; the official C-16 table is on censusindia.gov.in)

### Gaps
- The Hindi first-language share was not found. Second-language (bilingualism) data was not checked.
