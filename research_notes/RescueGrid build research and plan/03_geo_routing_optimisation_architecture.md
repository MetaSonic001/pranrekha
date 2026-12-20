# RescueGrid: Geospatial, Routing, Optimisation, ML and Backend Architecture (local-first, Ganjam/Odisha pilot)

Research date: 2026-12-20. I made about 20 search/fetch calls. Every claim under "Cited Findings" has a URL. Recommendations under "Inferences" that rest on general knowledge rather than a page fetched this session are marked **(unverified this session)**, so pin and check those versions before building. This file builds on `Road safety hackathon winning strategy/tech_stack_datasets_ui.md` and does not repeat its Expo-sensor, CV, dataset and UI findings.

## 1. Local routing engine on an Odisha OSM extract: OSRM vs Valhalla vs GraphHopper (and pgRouting)

### Takeaway
Use **Valhalla** as the main engine. It is the only one of the three with all of these built in and verified: isochrones (`contours` with `time` in minutes, `polygons: true`), a matrix service, per-request `top_speed`/`fixed_speed`/`ignore_oneways`/`ignore_closures`, and `exclude_polygons` for road-closure what-ifs. These map directly onto Modules 1, 5 and 6. OSRM has a fast `/table` matrix with `scale_factor` and `fallback_speed`, but no isochrone service, and it needs a re-extract for any profile change. A Ganjam-sized extract is small, so memory is not a deciding factor on Docker Desktop.

### Cited Findings
**Valhalla**
- Docker: `ghcr.io/valhalla/valhalla-scripted` builds tiles from a PBF dropped in `/custom_files`, or from URLs passed as `-e tile_urls=<pbf-url>`. It serves on port 8002, e.g. `docker run -dt --name valhalla -p 8002:8002 -v $PWD/custom_files:/custom_files ghcr.io/valhalla/valhalla-scripted:latest`. — [Valhalla docker README](https://github.com/valhalla/valhalla/blob/master/docker/README.md)
- Useful env vars: `build_elevation` (False), `build_admins` and `build_time_zones` (True), `build_tar` (True, for faster reloads), `force_rebuild`, `use_tiles_ignore_pbf`, and `server_threads` (lower it if the build is OOM-killed). Configure through `custom_files/valhalla.json`. — [Valhalla docker README](https://github.com/valhalla/valhalla/blob/master/docker/README.md)
- The README uses `:latest` tags and pins no specific release. — [Valhalla docker README](https://github.com/valhalla/valhalla/blob/master/docker/README.md)
- Costing models: `auto`, `bus`, `taxi`, `truck`, `motor_scooter`, `motorcycle` (BETA), `bicycle`, `pedestrian`, `bikeshare`, `multimodal`, `auto_pedestrian`. There is no dedicated emergency/ambulance costing. — [Valhalla route API reference](https://valhalla.github.io/valhalla/api/route/api-reference/)
- Auto costing options:
  - `top_speed`: 10–252 KPH, default 140.
  - `fixed_speed`: 1–252 KPH, which overrides computed speed.
  - `ignore_closures`, `ignore_oneways`, `ignore_restrictions`, `ignore_access`.
  - `use_highways`: 0–1.
  - `shortest`.
  - Top-level request options include `exclude_polygons` (rings to avoid) and `date_time`.
  — [Valhalla route API reference](https://valhalla.github.io/valhalla/api/route/api-reference/)
- The same reference links Isochrone, Matrix, Map matching, Locate, Optimized route, Expansion, Elevation and Status services. — [Valhalla route API reference](https://valhalla.github.io/valhalla/api/route/api-reference/)
- Isochrone parameters:
  - `contours`: an array of `{time (min) | distance (km), color}`, at most 4 contours by default.
  - `polygons`: boolean; `true` returns Polygon/MultiPolygon.
  - `denoise`: 0–1.
  - `generalize`: Douglas-Peucker tolerance in metres. It may self-intersect.
  — [Valhalla isochrone API](https://valhalla.github.io/valhalla/api/isochrone/)

**OSRM**
- Services: `route`, `nearest`, `table`, `match`, `trip` and `tile`. **No isochrone service.** — [OSRM API v5.24 docs](https://project-osrm.org/docs/v5.24.0/api/)
- `table` parameters:
  - `sources`/`destinations`: indices.
  - `annotations=duration,distance`.
  - `fallback_speed`: a straight-line estimate when there is no route.
  - `scale_factor`: scales durations.
  — [OSRM API v5.24 docs](https://project-osrm.org/docs/v5.24.0/api/)
- The profile is fixed by the Lua profile used at `osrm-extract` time. — [OSRM API v5.24 docs](https://project-osrm.org/docs/v5.24.0/api/)

**Comparisons**
- Blog comparisons say OSRM is fastest for fixed car/bike profiles, while Valhalla and GraphHopper evaluate edge costs at query time, which gives them flexible costing. — [sumguy: OSRM vs Valhalla vs GraphHopper](https://sumguy.com/osrm-vs-valhalla-vs-graphhopper/); [pistack 2026 guide](https://www.pistack.xyz/posts/2026-04-25-graphhopper-vs-osrm-vs-valhalla-self-hosted-routing-engines-guide-2026/)
- On memory:
  - One blog says Valhalla loads tiles on demand, so it uses less RAM than OSRM's memory-mapped files. — [sumguy](https://sumguy.com/osrm-vs-valhalla-vs-graphhopper/)
  - Another gives planet-scale figures of about 55 GB for OSRM and an 8–16 GB heap for GraphHopper. — [pistack](https://www.pistack.xyz/posts/2026-04-25-graphhopper-vs-osrm-vs-valhalla-self-hosted-routing-engines-guide-2026/)
  - These are blog numbers and they conflict. No authoritative benchmark was found.
- The OpenRouteService workshop compares engines, including isochrone support. — [ORS workshop: why openrouteservice](https://giscience.github.io/openrouteservice-workshop/getting_started/02_why.html)

**OSM extracts**
- Geofabrik India sizes: all of India `india-latest.osm.pbf` 1.6 GB; Eastern Zone 237 MB; Central 337 MB; Southern 536 MB. The page does not list which states each zone covers. — [Geofabrik India](https://download.geofabrik.de/asia/india.html)

### Inferences
- **Recommended setup:** Valhalla (`valhalla-scripted`) on a small extract clipped to Ganjam plus a buffer. Clip it with `osmium extract -b <bbox>` from the Eastern Zone PBF, or use a BBBike custom extract. A district-scale graph should build in minutes and use well under 2 GB RAM on Docker Desktop/WSL2 **(unverified this session; benchmark it)**. Set the WSL2 memory limit in `.wslconfig` if builds are killed **(unverified)**.
- **Ambulance profile:** Valhalla has no emergency costing, so use the `auto` costing plus post-hoc empirical multipliers (see §5). `ignore_oneways: true` would be unrealistic for highway ambulances, so leave it off.
- **What-if road closure (Module 6):** send `exclude_polygons` with a small buffer polygon around the closed segment, then recompute the matrix or isochrones. This is a live call, with no graph rebuild.
- **Matrices for optimisation:** compute candidate-site × demand-point (segment midpoint) matrices once, with Valhalla Matrix (`sources_to_targets`) or OSRM `/table`. Cache them in Postgres (`travel_time_matrix(origin_id, dest_id, scenario_id, seconds)`) and feed them to spopt/OR-Tools.
- **Optional second engine:** OSRM is worth adding only if matrix speed becomes a bottleneck, which is unlikely at district scale.
- **pgRouting:** it keeps everything inside Postgres (`pgr_dijkstra`, `pgr_drivingDistance` for catchments) **(unverified this session)**, but needs osm2pgrouting import and hand-tuned costs, and it is slower to build out. Use it at most for SQL-side "reachable segments" queries. Valhalla stays primary.

### Gaps
- The exact Valhalla release/tag as of Dec 2026, and Valhalla matrix service limits (`max_matrix_distance`, location counts), were not fetched.
- Which states the Geofabrik "Eastern Zone" contains (is Odisha in it?) is unconfirmed. Inspect the zone's `.poly` file, or fall back to the 1.6 GB all-India file plus osmium clipping.
- GraphHopper's current version and Docker setup were not fetched. I found no verified Windows/Docker Desktop memory benchmark for any engine on an Indian extract.

## 2. PostGIS, Postgres, H3, highway segmentation and vector tiles

### Takeaway
Run the official `postgis/postgis:17-3.5` image. Its README says it installs `h3`/`h3_postgis` from h3-pg's main branch, so the version may show as unreleased. Store corridors as segmented lines (500 m / 1 km) with H3 cells as the aggregation key. Serve the dynamic layers (segments coloured by coverage, incidents) with **Martin** (`ghcr.io/maplibre/martin`, v1.13.0 seen on docs.rs). Martin auto-discovers PostGIS tables/functions and also serves PMTiles, so one container covers both the basemap and data tiles.

### Cited Findings
- **Image tags:** the postgis/docker-postgis README lists `postgis/postgis:17-3.5` (PostgreSQL 17, PostGIS 3.5.2, debian bullseye), plus 14/15/16-3.5. — [docker-postgis README (mirror)](https://github.com/ImreSamu/docker-postgis/blob/32eeb6f20e999857fbc806834c28fd111052a7bd/README.md); [postgis/docker-postgis](https://github.com/postgis/docker-postgis)
- **H3 in that image:** the README says the images install h3 and h3_postgis from h3-pg's main branch, a development branch, so the extension version may appear as unreleased. — [docker-postgis README (mirror)](https://github.com/ImreSamu/docker-postgis/blob/32eeb6f20e999857fbc806834c28fd111052a7bd/README.md)
- **Third-party images:**
  - `imresamu/postgis` adds pgRouting and h3-pg. — [docker-postgis README (mirror)](https://github.com/ImreSamu/docker-postgis/blob/32eeb6f20e999857fbc806834c28fd111052a7bd/README.md)
  - `perrygeo/just-use-postgres` ships PostGIS 3.7.0 with h3_postgis, built with Nix. — [Docker Hub: just-use-postgres](https://hub.docker.com/r/perrygeo/just-use-postgres)
- I found no `18-3.6` official tag in the search. — [postgis/docker-postgis](https://github.com/postgis/docker-postgis)
- **Martin:**
  - Generates vector tiles on the fly from PostGIS, automatically discovering compatible tables and functions.
  - Serves PMTiles/MBTiles plus styles, sprites and font glyphs.
  - Requires PostGIS ≥ 3.0; ≥ 3.1 recommended.
  - Image: `ghcr.io/maplibre/martin`. The Docker Hub `maplibre/martin` image looks stale.
  - Latest version seen: 1.13.0.
  — [Martin README on docs.rs 1.13.0](https://docs.rs/crate/martin/1.13.0/source/README.md); [maplibre/martin GitHub](https://github.com/maplibre/martin); [Martin book](https://maplibre.org/martin/print.html)
- **Earlier note (already researched):** Supabase documents the `ST_AsMVT` route pattern. — [Supabase blog](https://supabase.com/blog/postgis-generate-vector-tiles)

### Inferences
**Segmentation SQL pattern (unverified this session; standard PostGIS functions)**
1. Build the corridor line: `ST_LineMerge(ST_Union(geom))` of OSM ways with `ref` NH-59 (Berhampur–Bhanjanagar–Taptapani; confirm the NH/SH refs in OSM), transformed to UTM 45N (EPSG:32645).
2. Cut it into 500 m pieces with `generate_series(0, floor(ST_Length/500))` and `ST_LineSubstring(geom, i*500/len, LEAST((i+1)*500/len,1))`.
3. Store each segment with `seg_id`, `chainage_start_m`, `chainage_end_m`, `h3_r8 = h3_lat_lng_to_cell(ST_Centroid, 8)`.
- Use `ST_Segmentize` only to densify vertices, not to cut.

**H3 resolution**
- res 8 (~0.7 km² hex) for demand/risk aggregation on the planning dashboard; res 7 for the district overview **(unverified)**.
- Use `h3-js` v4 on the client and deck.gl `H3HexagonLayer` for rendering **(unverified)**.

**Tile strategy**
- Martin serves the function source `coverage_segments(z,x,y, query_params)`, which returns MVT coloured by the latest scenario's coverage.
- Martin also serves a self-hosted Protomaps PMTiles basemap for Odisha, which works offline.
- Avoid pg_tileserv; Martin covers the same need and also does PMTiles **(pg_tileserv not researched)**.
- For small layers (fewer than ~5k features: hospitals, ambulances, incidents), skip tiles and send GeoJSON from Next.js route handlers.

### Gaps
- Whether a PostgreSQL 18 + PostGIS 3.6 official tag exists by Dec 2026 is unconfirmed. Check Docker Hub tags.
- I didn't verify the h3-pg release version or the API names (`h3_lat_lng_to_cell` is the v4 name).

## 3. Coverage and location optimisation (MCLP, LSCP, p-median, p-center, DSM/backup)

### Takeaway
**PySAL spopt 0.8.0** has every classic model the planner needs, in one API: `LSCP`, `LSCPB` (backup coverage), `MCLP`, `PMedian`, `KNearestPMedian`, `PCenter`, `PDispersion` and `FRLM`. It runs on PuLP, which can call HiGHS/CBC. Use spopt for the standard models. Use OR-Tools CP-SAT/MIP, or PuLP directly, for the custom **double-standard model (DSM)**, which has a published India (Delhi) application.

### Cited Findings
- spopt version 0.8.0, `locate` classes: `LSCP`, `LSCPB(name, problem, solver)`, `MCLP`, `PMedian(…aij, weights_sum)`, `KNearestPMedian`, `PCenter(…aij)`, `PDispersion`, `FRLM`. A CLSCP-SO (capacitated) tutorial exists. — [spopt API (stable)](https://pysal.org/spopt/stable/api.html)
- India-specific literature:
  - **Delhi (TRB 2020, Wajid, Nezamuddin, Unnikrishnan):** a robust double-standard model with O-D travel-time variability. The secondary response standard dropped from 34 to 18 min uncongested and from 53 to 28 min congested. — [TRB 2020 Delhi paper PDF](https://nitc.trec.pdx.edu/sites/default/files/TRB%202020%20-%20PSU%20-%20Ambulance%20Location%20Optimization%20Incorporating%20O-D%20Travel%20Time%20Variability-%20A%20Case%20Study%20of%20Delhi.pdf)
  - **IIT Delhi thesis (Shayesta Wajid, 2023):** ambulance location for coverage and survivability in Delhi. — [IIT Delhi abstract](https://home.iitd.ac.in/public/storage/viva_abstracts/Shayesta_abstract_1690519530.pdf); [IIT Delhi repository](https://ir.iitd.ac.in/bitstreams/0caa7439-a26f-4050-b104-099c8500174b/download)
  - **IIT Kharagpur et al. (Opsearch 2023):** a location-allocation model with a memetic algorithm. — [IDEAS/RePEc](https://ideas.repec.org/a/spr/opsear/v60y2023i1d10.1007_s12597-022-00612-1.html)
- Survey of ambulance routing and location problems. — [arXiv 2001.05288](https://arxiv.org/pdf/2001.05288)
- An integrated optimisation + simulation approach to ambulance location (METU thesis). — [METU PDF](https://open.metu.edu.tr/bitstream/handle/11511/25383/index.pdf)
- Optimisation-augmented ML for EMS vehicle operations (2025). — [arXiv 2503.11848](https://arxiv.org/pdf/2503.11848)

### Inferences
**Model formulation for RescueGrid Module 2**
- Demand points: 500 m segment midpoints, weighted by predicted demand from XGBoost (§5) × severity weight.
- Candidates: existing 108 bases (simulated), PHC/CHC sites, police stations and toll plazas.
- `aij`: the Valhalla matrix, in seconds × the Indian multiplier.
- Coverage standard: S = 10 min (aspirational NAS) and 20 min (NAS benchmark). That gives a natural DSM, with r1 = 10 min covered at least once and r2 = 20 min covered by all.

**Models to expose in the UI**
1. MCLP: "with p ambulances, maximise demand covered within S". This drives the fleet-size slider.
2. LSCP: the minimum fleet for 100% coverage within 20 min.
3. LSCPB / DSM: backup coverage, so the corridor stays covered when the nearest unit is busy.
4. p-median: minimise average weighted response time.
5. p-center: minimise the worst case (equity view).

**Solvers**
- PuLP + HiGHS (`pulp.HiGHS_CMD` or `highspy`) **(unverified this session)**. District scale (~200 demand points × ~50 candidates) solves in under a second, so live slider interaction is feasible.
- OR-Tools CP-SAT for custom DSM constraints **(version unverified)**.
- Keep the solver in Python. Don't port it to `javascript-lp-solver`/`highs-js`; those exist **(unverified)**, but Python has the spopt models ready-made.

**Pitch angle**
- "We implement the same double-standard family used in the IIT Delhi ambulance study, applied to a rural NH corridor with network travel times."

### Gaps
- I found no paper that applies MCLP specifically to India's 108/EMRI network or to Odisha.
- spopt's `from_cost_matrix`/`from_geodataframe` constructor signatures were not on the fetched API page. Check the per-class docs.
- OR-Tools, PuLP and HiGHS current versions were not fetched.

## 4. Discrete-event simulation of ambulance operations

### Takeaway
SimPy is the standard choice. **ELASPY** (SimPy 4.0.1, GPL-3) and **cnsp/ems-optimization** (SimPy DES + MIP for ambulance staging) are the closest reference implementations. Use SimPy to stress-test each optimised deployment under Poisson crash arrivals, busy units and road closures. This turns Module 6 what-ifs into response-time *distributions* rather than single numbers.

### Cited Findings
- ELASPY: a Python DES of ambulance response for electric/diesel ambulances. Its dependencies include simpy 4.0.1; GPL-3; low recent activity. — [ELASPY docs](https://nanned.github.io/ELASPY); [ecosyste.ms record](https://science.ecosyste.ms/projects/12340)
- cnsp/ems-optimization: SimPy DES with 2,700+ runs across 9 experiment sets, combined with MIP ambulance staging (Manhattan). — [GitHub cnsp/ems-optimization](https://github.com/cnsp/ems-optimization)
- NHS England AmbModelOpen: an ambulance DES in R/simmer, useful as a methods reference. — [GitHub nhsengland/AmbModelOpen](https://github.com/nhsengland/AmbModelOpen); [docs](https://nhsengland.github.io/AmbModelOpen)
- EMSTrack/Algorithms: ambulance dispatch simulation and analysis library. SimPy use not confirmed. — [GitHub EMSTrack/Algorithms](https://www.github.com/EMSTrack/Algorithms)
- EMS management/visualisation tools paper (2024). — [arXiv 2409.09154](https://arxiv.org/html/2409.09154v1)

### Inferences
**Simulation model (`sim/ems.py`)**
- Crashes: a non-homogeneous Poisson process per segment, with rates from the XGBoost hour × segment predictions.
- Each ambulance is a `simpy.Resource(capacity=1)`.
- Phases: chute time ~ U(1, 3) min; drive = matrix × multiplier × lognormal noise; scene time ~ U(10, 20); transport to the *suitable* hospital (Module 4) rather than the nearest; handover; return.
- Random unavailability: MTBF/MTTR for breakdowns and crew changes.
- Outputs: P50/P90 response, the % of calls within 10/20 min (NAS), and unit utilisation.
- Run 1,000 replications with a seed. Report confidence intervals.
- **These parameters are illustrative, not cited; label them as assumptions in the UI.**
- Write a fresh MIT-licensed SimPy model and use ELASPY only for ideas, since GPL-3 code would impose its licence on the repo.
- Expose it through FastAPI as `POST /simulate {scenario_id, n_reps}`. Run it as a background job (§6) and stream progress over SSE.

### Gaps
- The current SimPy version was not fetched (ELASPY pins 4.0.1).

## 5. ML: segment-time crash demand, synthetic data, and ETA vs Indian ambulance speeds

### Takeaway
No public study gives a usable average Indian ambulance speed in km/h. The available evidence is in minutes, and it is bad. Maharashtra's average emergency response is **134.5 min** across districts. CAG found the 108 rural 30-minute target met in only **72%** of cases. So use routing-engine ETA × an empirical, scenario-tunable multiplier, which is honest and explainable, and don't train a separate ETA model without real GPS traces. For demand, train XGBoost/LightGBM on a clearly labelled **synthetic** segment × hour dataset generated from public priors, compared against a historical-mean baseline.

### Cited Findings
- **Maharashtra (Scientific Reports 2023):** average response time across districts was 134.5 min for emergency cases and 222.8 min for inter-facility transfers. Lower population density, lower road density and fewer hospitals go with longer times. — [Scientific Reports s41598-023-48713-1](https://www.nature.com/articles/s41598-023-48713-1.pdf)
- **CAG audit:** the 108 target is 20 min urban / 30 min rural on average, and the 30-minute target was met in only 72% of cases. — [CAG report PDF](https://cag.gov.in/uploads/icisa_it_reports/f081103b45fccc4748d202e6c6ea7fbe-06245a65d635d22-75261345.pdf)
- **Delhi TRB 2020:** models time-of-day O-D travel-time variability, with travel time expressed in min/km. — [TRB 2020 Delhi](https://nitc.trec.pdx.edu/sites/default/files/TRB%202020%20-%20PSU%20-%20Ambulance%20Location%20Optimization%20Incorporating%20O-D%20Travel%20Time%20Variability-%20A%20Case%20Study%20of%20Delhi.pdf)
- **ThePrint (Ziqitza 108):** GPS-monitored ambulances with a 20–30 min call-to-scene target. — [ThePrint](https://theprint.in/theprint-valuead-initiative/108-ambulances-operated-by-ziqitza-healthcare-ltd-improved-response-time-with-gps-technology/670622)
- **Vision IAS (secondary):** a summary of a June 2025 Hindu article claims urban response times of 25–30 min and a 12–15% reduction with GPS. This is a secondary source; treat it cautiously. — [Vision IAS](https://visionias.in/current-affairs/upsc-daily-news-summary/article/2025-06-13/the-hindu/science-and-technology/reclaiming-the-golden-hour-how-technology-can-help-beat-urban-traffic-and-save-lives)
- **Earlier note (already researched):** OSM `maxspeed` coverage in India is sparse and India's defaults are questionable, which affects the routing engine's speed assumptions. — [OSM wiki](https://wiki.openstreetmap.org/wiki/OSM_tags_for_routing/Maxspeed)

### Inferences
**ETA**
- `eta_ambulance = valhalla_seconds(auto, top_speed=80) × m(road_class, hour, terrain)`.
- Defaults:
  - m = 1.15 on NH by day and 1.35 on rural/ghat roads (e.g. the Taptapani ghat section).
  - Add a 1–3 min chute/turnout time.
- **The defaults are assumptions, not evidence. Show them on an "Assumptions" panel and make them editable.**
- Calibrate against the 2024 NH survey (25–35 min arrival on core highways) from the user's research file as a sanity check.
- `OSRM scale_factor` gives the same multiplier natively if OSRM is used.

**Synthetic demand data (`ml/synth.py`)**
- For each 500 m segment, derive features:
  - From OSM: road class, lanes, curvature (sum of bearing changes per km), junction density, distance to the nearest town, the presence of ghat/curves.
  - From time: hour, weekday, month/monsoon flag.
  - Exposure: an AADT proxy from road class.
- Generate crash counts as Poisson(λ), where λ = base × exp(β·x). Pick β so totals match public priors: Odisha district-level annual crash and death totals from MoRTH/OpenCity tables, two-wheeler share of about 48%, and night/weekend peaks.
- Inject the known black-spot locations as high-λ segments, if Odisha black spots are published.
- **Label the dataset SYNTHETIC in the data, the model card and the UI.**

**Model**
- XGBoost `objective='count:poisson'` (or LightGBM `poisson`) **(unverified this session)**.
- Use a time-based split.
- Metrics: Poisson deviance, MAE versus a historical-mean-per-segment-hour baseline, and top-k% segment hit rate (the "black-spot capture" curve).
- Use SHAP for explanations on the planning dashboard.
- Calibration: a reliability plot of predicted vs observed counts, by decile.
- Be honest about the limits: a model trained on synthetic data mainly checks that the pipeline works. The README must say real iRAD/eDAR data would replace it.

### Gaps
- I found no Indian study with ambulance travel speeds in km/h, and none on Odisha 108 response times. Search EMRI/Odisha 108 annual reports later.
- XGBoost/LightGBM current versions were not fetched.
- I didn't find Odisha-specific black-spot coordinates this session.

## 6. Backend architecture (monorepo, ORM, realtime, jobs, auth)

### Takeaway
Use a pnpm + Turborepo monorepo with `apps/web` (Next.js), `apps/mobile` (Expo/React Native), `services/geo` (FastAPI: optimisation, SimPy, ML, routing proxy) and `packages/db` (Drizzle schema shared by web and mobile types). Drizzle has first-class `geometry(point, srid 4326)` columns with GiST indexes. Other geometry types need custom types or raw SQL, which is fine because the heavy geo work happens in SQL/PostGIS and Python.

### Cited Findings
- Drizzle PostGIS guide: `geometry('location', { type: 'point', mode: 'xy', srid: 4326 })` with a GiST index. You must create the extension yourself (`CREATE EXTENSION postgis;`) in a custom migration. — [Drizzle PostGIS geometry point guide](https://orm.drizzle.team/docs/guides/postgis-geometry-point); [Drizzle pg extensions docs](https://orm.drizzle.team/docs/extensions/pg)
- Drizzle v0.31 added the predefined `point` type for geometry(Point). Other types are supported by passing a type string, or through community custom types. — [Drizzle v0.31 release notes](https://orm.drizzle.team/docs/latest-releases/drizzle-orm-v0310); [community gist](https://gist.github.com/ItsWendell/38ebe96b34d00d9138ce23cc363d7009)
- Prisma documents PostGIS via extensions and raw queries for geometry fields. — [Prisma PostGIS docs](https://www.prisma.io/docs/orm/extensions/postgis.md)

### Inferences (versions unverified this session; pin them on scaffold)
**ORM**
- Choose **Drizzle**. It has a geometry type, SQL-first `sql\`ST_DWithin(...)\`` templates, and lightweight migrations.
- Prisma would push every spatial query into `$queryRaw`.

**Realtime**
- Use **Socket.IO** on a small Node `realtime` service that listens to Postgres `LISTEN/NOTIFY`. `pg_notify('incident_events', json)` fires from triggers on `incident_events`.
- This gives bidirectional rooms (control-room, hospital-{id}, ambulance-{id}, and an incident room for the RN app).
- It matches the ERSS 2.0 "push, not polling" principle from the user's research.
- Use SSE only for one-way job progress (SimPy/optimiser).
- Skip Supabase Realtime and ElectricSQL; they add containers for little gain locally.

**Jobs**
- Use **pg-boss** so there's no Redis, and the queue sits in the same Postgres.
- Jobs: agent timeouts (the hospital didn't respond in 90 s → escalate), SimPy runs, matrix recomputes and ambulance animation ticks.
- BullMQ+Redis is the alternative if Redis is added anyway.

**Auth**
- Use **Better Auth** with its organization/role plugin for RBAC.
- Roles: `call_taker`, `dispatcher`, `control_supervisor`, `hospital_ed`, `ambulance_crew`, `planner`, `admin`.
- The public SOS/bystander endpoints are unauthenticated, with rate limits plus device fingerprinting.
- Keep an `audit_log` table (append-only, trigger-enforced) recording every AI proposal, human approval and external "contact".

**Next.js**
- Use the App Router, Route Handlers for REST/GeoJSON and Server Actions for approvals.
- The Next.js server calls FastAPI over internal HTTP. LLM calls (Groq) go in Next.js or a `services/agents` Node/Python worker with constrained JSON output.

**docker-compose layout**
```
services:
  db:        postgis/postgis:17-3.5   (5432; init: postgis, h3, h3_postgis, pgrouting optional)
  valhalla:  ghcr.io/valhalla/valhalla-scripted:latest (8002; ./data/osm/ganjam.osm.pbf)
  martin:    ghcr.io/maplibre/martin  (3001; DATABASE_URL + /data/odisha.pmtiles)
  nominatim: mediagis/nominatim:5.1   (8080; PBF_PATH=ganjam.osm.pbf)   # optional, see §8
  geo:       ./services/geo (FastAPI, uvicorn 8000; spopt, pulp/highs, simpy, xgboost, h3)
  realtime:  ./services/realtime (Socket.IO 4000; LISTEN/NOTIFY)
  web:       pnpm dev (3000)  — run natively on Windows for hot reload
  mobile:    Expo dev build on device/emulator (not in compose)
```

### Gaps
- I didn't fetch current Next.js (15 vs 16), Turborepo, Better Auth, pg-boss, Graphile Worker or Socket.IO versions or docs. Verify them at scaffold time.

## 7. Web and mobile map rendering

### Takeaway
On the web, use MapLibre GL JS v5 with `react-map-gl/maplibre` v8 and deck.gl v9.x via `MapboxOverlay`. deck.gl 9.3 shipped on 13 Apr 2026 and added an interleaved `slot` prop. On mobile, use `@maplibre/maplibre-react-native`, which needs an Expo dev build and does **not** work in Expo Go. It has an Expo config plugin and an `OfflineManager.createPack` API for offline Odisha packs. Source code for v11.3.3 was seen.

### Cited Findings
**deck.gl**
- v9 moved to luma.gl v9; `MapboxLayer` was removed in favour of `MapboxOverlay`. — [deck.gl What's New](https://deck.gl/docs/whats-new); [deck.gl v9 upgrade guide](https://github.com/visgl/deck.gl/blob/v9.0.3/docs/upgrade-guide.md)
- v9.1 (Jan 2025) added MapLibre v5 globe support. v9.3 (13 Apr 2026) added the `slot` prop for interleaved layer ordering. — [deck.gl What's New](https://deck.gl/docs/whats-new)

**react-map-gl**
- v8.0 (Jan 2025) split the code per library and added the `react-map-gl/maplibre` endpoint for maplibre-gl ≥ 4. — [react-map-gl What's New](https://visgl.github.io/react-map-gl/docs/whats-new); [upgrade guide](https://visgl.github.io/react-map-gl/docs/upgrade-guide)
- kepler.gl pairs react-map-gl ^8.1.1, maplibre-gl ^4 and deck.gl 9.2.x, plus `@vis.gl/react-maplibre`. — [kepler.gl upgrade guide v3.3](https://docs.kepler.gl/upgrade-guide-v3.3.md)
- The recommended integration is `MapboxOverlay` from `@deck.gl/mapbox` inside a react-map-gl `<Map>`. — [deck.gl commit example](https://github.com/visgl/deck.gl/commit/fd1c1bbe7997dfba5c75e0cefdb4ca152a8ea764)

**maplibre-react-native**
- Cannot be used in Expo Go. Install with `npx expo install @maplibre/maplibre-react-native` and add the plugin to `plugins` in the app config. — [MapLibre RN Expo setup](https://maplibre.org/maplibre-react-native/docs/setup/expo)
- Plugin props set the native versions under `android`/`ios`. — [Library customizations](https://maplibre.org/maplibre-react-native/docs/setup/library-customizations)
- `OfflineManager.createPack(options, progressListener, errorListener)` takes a style URL, zoom range and bounds. — [OfflineManager docs](https://maplibre.org/maplibre-react-native/docs/modules/offline-manager); [v11.3.3 source](https://cdn.jsdelivr.net/npm/@maplibre/maplibre-react-native@11.3.3/src/modules/offline/OfflineManager.ts)
- v10.0.0 was released 2025-01-14 with Expo plugin props. The default export is deprecated; use named imports. — [v10.0.0 release](https://newreleases.io/project/github/maplibre/maplibre-react-native/release/v10.0.0); [v10 migration](https://maplibre.org/maplibre-react-native/docs/setup/migrations/v10)
- The repo describes itself as maps "in Expo and React Native" for Android and iOS. — [GitHub maplibre-react-native](https://github.com/maplibre/maplibre-react-native)

### Inferences
**Web layers**
- `TripsLayer` for animated ambulances: timestamps come from the Valhalla route shape × ETA, and `currentTime` is driven by `requestAnimationFrame`.
- `PathLayer` for the proposed and alternative routes.
- `H3HexagonLayer` for demand.
- MVT segments from Martin, styled green/amber/red as a native MapLibre layer, below labels.
- `IconLayer` for hospitals by capability tier.
- `turf.js` for client-side buffers and along-line distance.
- These layer names are standard deck.gl `@deck.gl/geo-layers` **(their v9.3 status is unverified this session)**.

**Basemap**
- Use a self-hosted Protomaps PMTiles cut to Odisha, served by Martin or the `pmtiles` protocol, for a fully offline demo. OpenFreeMap is the online fallback **(neither verified this session)**.
- Use a dark style for the control room.

**Mobile**
- Use the same PMTiles/style URL via the LAN IP for the dev build.
- Pre-download a Ganjam-corridor offline pack at zoom 8–15 with `createPack`, so the rider/bystander map works without data.

### Gaps
- The exact current maplibre-gl JS v5.x patch and deck.gl 9.3.x patch were not fetched. Protomaps/OpenFreeMap terms and the `pmtiles extract` CLI were not verified this session. New Architecture support for maplibre-react-native was not confirmed.

## 8. Location intelligence for the Location Agent (geocoding, km stones, DIGIPIN)

### Takeaway
Combine three local mechanisms:
1. A **local Nominatim** (`mediagis/nominatim`, tag 5.1, `PBF_PATH`) on the Ganjam extract, for landmarks and villages.
2. **Linear referencing** of km stones/chainage along the corridor in PostGIS (`ST_LineLocatePoint` / `ST_LineInterpolatePoint`).
3. **DIGIPIN** encode/decode from India Post's official open-source repo, with npm/PyPI ports. DIGIPIN gives every incident a shareable 10-character national grid code.

### Cited Findings
**Nominatim**
- `mediagis/nominatim` quick start uses `PBF_URL` (Geofabrik extract) on tag 5.1. Use `PBF_PATH` with a mounted `/nominatim/data` for local files; it can't be combined with `PBF_URL`. Imports need `--shm-size` and plenty of memory. GPL-2.0; OSM data ODbL. — [Docker Hub mediagis/nominatim](https://hub.docker.com/r/mediagis/nominatim); [afi.io Nominatim Docker guide](https://blog.afi.io/blog/run-a-free-geocoder-with-nominatim-docker.md); [Railway Nominatim template](https://railway.com/deploy/nominatim.md)

**Photon**
- The only Docker result found was a community image that downloads a prebuilt index, with an unclear update date. — [Docker Hub thomasnordquist/photon-geocoder](https://hub.docker.com/r/thomasnordquist/photon-geocoder)

**DIGIPIN**
- India Post's DIGIPIN is an open-source national addressing grid, developed with IIT Hyderabad and NRSC/ISRO. — [India Post DIGIPIN](https://www.indiapost.gov.in/digipin)
- The official repo `INDIAPOST-gov/digipin` is a Node.js project with an API to generate and decode DIGIPINs. — [GitHub INDIAPOST-gov/digipin](https://github.com/INDIAPOST-gov/digipin); [Analytics India Mag](https://analyticsindiamag.com/ai-news-updates/india-post-open-sources-digipin-digital-address-system-with-new-web-portals-for-pin-code-access)
- Third-party libraries:
  - npm: `digipinjs` (v1.3.0 README seen) — [npm digipinjs](https://www.npmjs.com/package/digipinjs); [unpkg digipinjs@1.3.0](https://app.unpkg.com/digipinjs@1.3.0/files/README.md); [dev.to intro](https://dev.to/rajat/introducing-digipinjs-indias-digital-postal-index-number-digipin-library-23ba)
  - PyPI: `digipinpy` (claims to implement the official spec) — [PyPI digipinpy](https://pypi.org/project/digipinpy/)
  - PyPI: `indiapost-geocode` — [PyPI indiapost-geocode](https://pypi.org/project/indiapost-geocode/)
- Licence statements conflict between wrappers (MIT vs Apache-2.0 for the underlying code). Check the official repo's LICENSE. — [dev.to digipinjs](https://dev.to/rajat/introducing-digipinjs-indias-digital-postal-index-number-digipin-library-23ba); [digipinindia README](https://unpkg.com/digipinindia@1.1.0/README.md)

### Inferences
**Location Agent pipeline**
1. Inputs: GPS fix (with accuracy), bystander pin, or free text such as "NH-59, near km 34, 1 km before Aska bypass, towards Bhanjanagar".
2. The Groq LLM extracts structured slots `{road_ref, km_marker, landmark, direction, side}` as constrained JSON.
3. Resolve the slots:
   - The landmark goes to the local Nominatim, restricted to a corridor viewbox.
   - The km marker goes to `ST_LineInterpolatePoint(corridor, (km*1000 - chainage_offset)/len)`.
   - A GPS fix goes to `ST_LineLocatePoint` to get the chainage and segment.
4. Fuse the candidates and compute a confidence from their spread in metres.
5. If the carriageway or direction is ambiguous (divided NH), ask a single clarifying question.
6. Output the lat/lon, segment ID, chainage, DIGIPIN and confidence.

**Km-stone data**
- OSM has few `highway=milestone` nodes in rural India **(unverified)**, so seed a `km_markers` table by interpolation from a known zero point. Label it "derived chainage, simulated".

**Photon**
- Skip Photon. Nominatim is enough for a district.
- To avoid a heavy Nominatim import entirely, a lighter alternative is a `places` table loaded from OSM `place=*` and `amenity=*` nodes with Postgres `pg_trgm` fuzzy search **(unverified)**. That is probably faster to build and also handles Odia transliterations through an alias column.

**DIGIPIN usage**
- Generate it server-side with the official algorithm port, and show it on the incident card and the SMS fallback text.

### Gaps
- The Photon official Docker/import flow was not verified. The DIGIPIN official repo's LICENSE file and the exact algorithm were not read directly. The Nominatim import time and RAM for a Ganjam-sized extract were not measured.
