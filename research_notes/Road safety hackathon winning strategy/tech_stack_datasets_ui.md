# Tech Stack, Datasets and UI/UX References for a Road-Safety Hackathon PoC (Next.js + TS web, React Native mobile)

Research date: 2026-12-20. I made about 20 search/fetch calls. Items marked "unverified" in Inferences come from general knowledge and were not confirmed with a fetched source this session.

## 1. React Native / Expo mobile capabilities (crash detection, background, SMS, on-device ML)

### Takeaway
Expo can sample the accelerometer well enough for crash detection: values come in g, and you can go above 200 Hz with a permission. But Expo's sensor listeners are not documented to keep running in the background, so a reliable background crash detector needs a native Android foreground service, or the demo should run with the app in the foreground. Fully automatic SMS is effectively blocked by Play policy, so the realistic options are a user-confirmed SMS composer or sending server-side once connectivity exists. On-device CV is practical with react-native-fast-tflite v3 + VisionCamera frame processors.

### Cited Findings
**Sensors**
- `Accelerometer.setUpdateInterval(intervalMs)` sets the "desired interval" in milliseconds. Values are in g-force (1 g = 9.81 m/s²). — [Expo Accelerometer docs](https://docs.expo.dev/versions/latest/sdk/accelerometer/)
- From Android 12 (API 31) the system limits each sensor to 200 Hz. To go higher, add `android.permission.HIGH_SAMPLING_RATE_SENSORS` to app.json permissions. The page says nothing about background behaviour. — [Expo Accelerometer docs](https://docs.expo.dev/versions/latest/sdk/accelerometer/)
- Developers on the Expo forums report that `Accelerometer.addListener()` stops firing once the app is backgrounded. — [Expo forum: sensors when backgrounded](https://forums.expo.dev/t/cant-get-any-sensor-to-work-when-app-is-backgrounded/45465); [Expo forum: accelerometer not working in background](https://forums.expo.dev/t/accelerometer-not-working-in-background-in-react-native-expo/52310); [Expo forum: record accelerometer in background](https://forums.expo.dev/t/record-accelerometer-data-in-the-background/61555)

**Background location**
- Background location uses `TaskManager.defineTask` in top-level scope plus expo-location background updates. Expo's own guide says a foreground-service notification keeps the task alive, and that `killServiceOnDestroy: false` matters. Android 14+ requires `FOREGROUND_SERVICE_LOCATION`. — [Expo blog: resilient activity tracker](https://expo.dev/blog/how-to-build-a-resilient-activity-tracker-with-expo); [Expo TaskManager docs](https://docs.expo.dev/versions/latest/sdk/task-manager)
- The TaskManager task dies with the process, so swipe-to-kill stops tracking. A community package adds a START_STICKY foreground service and a boot receiver to work around this. — [expo-persistent-background-location README](https://cdn.jsdelivr.net/npm/expo-persistent-background-location@0.1.3/README.md)

**SMS and calls**
- expo-sms opens the default SMS app's composer, so a person still has to press send. Expo removed READ_SMS in SDK 32 to comply with Play policy. — [Expo forum: READ_SMS policy](https://forums.expo.dev/t/removing-the-read-sms-permission-on-android-for-google-plays-new-policy/17220); [Expo forum: fix for READ_SMS](https://forums.expo.dev/t/fix-for-read-sms-permission-on-android-for-google-plays-new-policy/17327)
- Google Play restricts the SMS and Call Log permission groups to default SMS/Phone/Assistant handlers. Other apps get exceptions only case by case. — [Google Play Console Help: SMS/Call Log permissions](https://support.google.com/googleplay/android-developer/answer/9047303); [Android docs: permissions used only in default handlers](https://developer.android.com/guide/topics/permissions/default-handlers)
- One user reports `sendSMSAsync` failing with "No messaging application available" in EAS builds only. Test this on a real device. — [Expo forum](https://forums.expo.dev/t/sendsmsasync-results-in-no-messaging-application-available-for-eas-builds-only/53647)

**On-device ML**
- react-native-fast-tflite is at v3.0.1 and built on Nitro Modules, so it also needs `react-native-nitro-modules`. There is a v2→v3 migration guide. It supports GPU delegates (CoreML on iOS, GPU/NNAPI on Android). The model is boxed, unboxed inside a VisionCamera worklet, and run with `runSync`. — [npm: react-native-fast-tflite](https://www.npmjs.com/package/react-native-fast-tflite); [README v3.0.1](https://unpkg.com/react-native-fast-tflite@3.0.1/README.md)
- Frames must be resized to the model's input size first. vision-camera-resize-plugin does this, for example to 192×192 RGB uint8. — [npm: vision-camera-resize-plugin](https://npmjs.com/package/vision-camera-resize-plugin)
- Alternative: React Native ExecuTorch (Software Mansion) has a 2026 guide that combines VisionCamera v5, a GPU resizer and worklets for object detection. — [RN ExecuTorch camera integration](https://docs.swmansion.com/react-native-executorch/docs/extensions/camera-integration); [SWM blog: on-device AI in RN](https://magic.swmansion.com/blog/on-device-ai-ml-in-react-native-137918d0331b/)
- The older `vision-camera-realtime-object-detection` package was not updated for VisionCamera V3+. Avoid it. — [npm](https://www.npmjs.com/package/vision-camera-realtime-object-detection)

**Mappls on mobile**
- `mappls-map-react-native` exists on npm. — [npm: mappls-map-react-native](https://npmjs.com/package/mappls-map-react-native)

### Inferences
- Recommended crash-detection architecture for a 2-day build: use an Expo dev build (not Expo Go). Sample at 50–100 Hz while the app is in the foreground and a "Ride mode" screen is active, with screen-on/keep-awake. In the README, say honestly that background detection requires a native foreground service. That is a known limitation, consistent with the forum reports above.
- Detection logic: trigger when the acceleration-magnitude spike exceeds a threshold (patents cite 3–4 g examples; see section 3), then check for a sudden speed drop to ~0 from GPS and post-impact stillness. Show a 10–30 s cancel countdown before alerting, which cuts false positives such as a dropped phone.
- Alerting with weak network: (a) POST to a backend (Supabase Edge Function) that sends SMS through an Indian SMS gateway, with retry/queue; (b) if offline, open a prefilled SMS composer through expo-sms with a Google Maps link and plus-code, which needs one tap; (c) `Linking.openURL('tel:112')`. Silent SMS from the phone isn't Play-compliant, so state that up front as a design choice.
- Helmet detection on-device: export YOLO (n-size) to TFLite INT8 and run it through fast-tflite in a VisionCamera frame processor. Expect to write your own YOLO output decoding and NMS, or export with NMS embedded (see section 3).

### Gaps
- I found no official Expo statement on accelerometer sampling while backgrounded or with the screen off. Behaviour varies by OEM (aggressive battery killers on Xiaomi, Oppo and Vivo are common in India). Test on target devices.
- I didn't verify iOS background-mode limits (no background accelerometer without special modes) with a fetched source this session.
- I didn't verify the exact current Expo SDK number. Docs list versions up to at least v59. — [Expo location v59](https://docs.expo.dev/versions/v59.0.0/sdk/location/)

## 2. Web: Next.js map dashboards, routing, realtime, PostGIS hotspots, deployment

### Takeaway
PostGIS `ST_ClusterDBSCAN`, served as vector tiles from Supabase and rendered with MapLibre, is a documented, low-cost path for a hotspot map. Mappls (MapmyIndia) has a React web package, but it moved to a new auth mechanism in August 2025, so the open MapLibre stack carries less risk for a hackathon. Use Mappls only if the India-specific map data or a "made-in-India" angle matters.

### Cited Findings
- `ST_ClusterDBSCAN` is a window function that takes `eps` (distance) and `minpoints`. It is "a quick and easy way to extract clusters from point data." — [Crunchy Data: PostGIS clustering with DBSCAN](https://www.crunchydata.com/blog/postgis-clustering-with-dbscan)
- Projecting to a metric CRS makes eps easier to choose, and the function also handles non-point geometries such as road segments. — [PostGIS DBSCAN tutorial](https://riccardoscott1.github.io/articles/Geospatial-Series/DBSCAN-in-PostGIS); [DBSCAN implementations overview](https://riccardoscott1.github.io/articles/Geospatial-Series/DBSCAN-general)
- Supabase documents generating Mapbox Vector Tiles from PostGIS with `ST_AsMVT`, and rendering large tables in MapLibre through `addProtocol` plus supabase-js RPC. — [Supabase blog: Generate vector tiles with PostGIS](https://supabase.com/blog/postgis-generate-vector-tiles)
- ClusterBuster (Chargetrip) runs ST_ClusterDBSCAN once per zoom level for zoom-dependent clusters. — [ClusterBuster](https://awesome.ecosyste.ms/projects/github.com%2Fchargetrip%2Fclusterbuster)
- Client-side point clustering with MapLibre is documented. — [Stadia Maps: clustering with MapLibre](https://docs.stadiamaps.com/tutorials/clustering-styling-points-with-maplibre)
- Mappls web: `npm i mappls-web-maps` with `import { mappls, mappls_plugin } from "mappls-web-maps"`. The official JS repo's main branch documents an Authorization & Authentication mechanism introduced in August 2025. Version numbers conflict between sources (npm page shows 3.0.4, Socket shows 3.8.0). — [GitHub: mappls-web-maps](https://github.com/mappls-api/mappls-web-maps); [GitHub: mappls-web-maps-js](https://github.com/mappls-api/mappls-web-maps-js); [Socket: mappls-web-maps](https://socket.dev/npm/package/mappls-web-maps); [npm](https://www.npmjs.com/package/mappls-web-maps)

### Inferences (stack recommendation; library details unverified this session)
- Web: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, with `react-map-gl/maplibre` or raw `maplibre-gl` on a free OSM-based style (OpenFreeMap or MapTiler free tier). Add deck.gl `HeatmapLayer` / `HexagonLayer` for the KDE-style density view, and use PostGIS DBSCAN for the discrete "black spot" polygons.
- Backend: Supabase (Postgres + PostGIS + Realtime + Edge Functions + Auth). Realtime `postgres_changes` on an `incidents` table drives a live dispatch board. Firebase works too but lacks PostGIS. Deploy the web app to Vercel and keep heavy routing outside Vercel functions.
- Routing for ambulance ETA: self-host OSRM or Valhalla on an India `.osm.pbf` (Geofabrik) in Docker, or use the public OSRM demo server only for demos (rate-limited, not for production). GraphHopper has a hosted free tier. All three are open source. Valhalla supports isochrones ("which hospitals are within 30 min"), which suits the golden-hour story.
- Hotspot method to report honestly: DBSCAN with eps ≈ 250–500 m and minpoints ≈ 3–5 on projected coordinates, weighted by severity in a post-aggregation step (DBSCAN itself doesn't weight).

### Gaps
- I didn't fetch current docs for deck.gl, Supabase Realtime, OSRM, Valhalla or GraphHopper, or Vercel limits. Confirm versions before pinning.
- Mappls free-tier quotas and the new auth flow were not verified.

## 3. CV models and datasets (helmet, triple-riding, plates, signs, crash sensors, accident stats, OSM, hospitals)

### Takeaway
Ultralytics now presents YOLO26 as its current family and exports to LiteRT (.tflite). INT8 is supported. Export does **not** run on Windows, so use Colab, WSL or Linux. Roboflow Universe has small, mostly Indian-sourced helmet/triple-riding/plate datasets. Better-documented options are AI City Challenge 2023 Track 5 (Indian CCTV helmet videos), IDD (Indian driving scenes), IRTSD (37-class Indian traffic signs) and MTSD (global signs). Labelled phone-crash sensor data barely exists publicly, so most teams use thresholds plus controlled simulations.

### Cited Findings
**YOLO export**
- Current export: `yolo export model=yolo26n.pt format=litert` (install `ultralytics[export-litert]`). `format="tflite"` has been deprecated since 8.4.83 but still writes a .tflite. `int8=True` gives INT8 calibrated on your data. FP16 LiteRT export errors out. Export runs on Linux x86-64 and Apple-silicon macOS only, **not Windows**. YOLO11 appears only as a legacy example, where 8.4.82 exported with `nms=True` embedded. — [Ultralytics TFLite/LiteRT integration](https://docs.ultralytics.com/integrations/tflite/)

**Helmet / triple riding / plates**
- Roboflow "Triple Ride Detection" (Harshas Workspace): classes triple riding, motorcycle, number plate, with helmet, without helmet; CC BY 4.0. — [Roboflow Universe](https://universe.roboflow.com/harshas-workspace/triple-ride-detection)
- Roboflow "Triple riding detection" (AITask), public domain. — [Roboflow Universe](https://universe.roboflow.com/ai-lisrp/triple-riding-detection-ysta9)
- Roboflow "Helmet detection and license plate recognition…" (St. Francis Institute of Technology, Mumbai): helmet, motorcycle, not-helmet; CC BY 4.0. — [Roboflow Universe](https://universe.roboflow.com/st-francis-institute-of-technology-borivaliw-mumbai/helmet-detection-and-license-plate-recognition-using-deep-learning-yolo)
- Others: Helmet & no-helmet rider + licence plate (GW Khadatkar and SV Wasule) — [Roboflow](https://universe.roboflow.com/gw-khadatkar-and-sv-wasule/helmet-and-no-helmet-rider-detection); Helmet, Rider, ANPR (YOLOv5/8/9 formats) — [Roboflow](https://universe.roboflow.com/onlytusik/helmet-rider-anpr-detection/dataset/4); Helmet&NumberPlate (MIT) — [Roboflow](https://universe.roboflow.com/bhumik/helmet-numberplate)
- AI City Challenge 2023 Track 5 targeted helmet violations, used Indian traffic-camera video, and had 100 videos each in train and test. The 2024 (8th) challenge repeated the helmet track. — [AI City Challenge 2023 paper](https://arxiv.org/pdf/2304.07500); [Track 5 GA-YOLOv5 paper](https://arxiv.org/pdf/2304.09248); [8th AI City Challenge](https://arxiv.org/html/2404.09432v1)
- A 2022 paper built helmet/rider annotations on a subset of IDD. — [arXiv 2204.08364](https://arxiv.org/pdf/2204.08364.pdf)

**Indian driving scenes**
- IDD: about 10k finely annotated images, 34 classes, from 182 drive sequences in Hyderabad and Bengaluru, mostly at 1080p. A 2019 challenge page says 30 classes. Variants include IDD-Lite (~50 MB, 7 classes), a 20k-image segmentation set, and packages with stereo/GPS/LiDAR/OBD data. Download requires registration at idd.insaan.iiit.ac.in. — [arXiv 1811.10200](https://arxiv.org/pdf/1811.10200); [IIIT INAI IDD page](https://inai.iiit.ac.in/domains/idd.html); [CVIT IDD challenge](https://cvit.iiit.ac.in/ncvpripg19/idd-challenge/index.html); [IDD-3D](https://arxiv.org/pdf/2210.12878)

**Traffic signs (speed-limit detection)**
- IRTSD-Datasetv1: 5,141 phone images, 37 classes, from 90+ Indian cities. — [IEEE DataPort](https://ieee-dataport.org/documents/irtsd-datasetv1-indian-road-traffic-sign-detection-dataset)
- Indian Traffic Sign Detection Benchmark (YOLO format): 1,264 images. — [IEEE DataPort](https://ieee-dataport.org/documents/indian-traffic-sign-detection-benchmark-dataset-yolo-format)
- Roboflow "indian-traffic-signs-detection-2" (Tech Mahindra Altavec): 37 classes, including Speed Limit 20/30/40, Speed Breaker and School Ahead. — [Roboflow](https://universe.roboflow.com/tech-mahindra-altavec/indian-traffic-signs-detection-2); also [Roboflow Indian Traffic Sign (CC BY 4.0)](https://universe.roboflow.com/sdi/indian-traffic-sign)
- Mapillary Traffic Sign Dataset: 52k fully annotated images. The arXiv version reports 313 classes, the ECCV 2020 version 400 classes and 255k signs. Free for academic research. — [arXiv 1909.04422](https://arxiv.org/abs/1909.04422v2); [ECCV 2020](https://www.ecva.net/papers/eccv_2020/papers_ECCV/html/4217_ECCV_2020_paper.php); [Mapillary blog](https://blog.mapillary.com/update/2019/06/27/mapillary-traffic-sign-dataset.html)

**Phone crash-detection thresholds / data**
- Crash-detection patents give example acceleration thresholds of 3 g, 4 g and 8 g, raise thresholds for heavier vehicles, and use tiers of 3/8/60 g for severity. These are design examples, not validated values. — [USPTO "Automatic crash detection"](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9916698); [USPTO 10728378](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10728378)
- An academic Android crash-detection app (MOVER) using acceleration thresholds reported >90% success on a test track with simulated crashes. — [CORE PDF](https://core.ac.uk/download/232196698.pdf)

**Accident statistics**
- data.gov.in has state/UT-wise accident catalogues, e.g. "State/UT wise Total Number of Road Accidents, Persons Killed/Injured…". — [data.gov.in catalog](https://data.gov.in/catalog/stateut-wise-total-number-road-accidents-persons-killedinjured-fatal-accidents-due)
- OpenCity republishes MoRTH state-wise accidents for 2019–2023 and fatalities for 2020–2024 as CSV. — [OpenCity 2019–2023](https://data.opencity.in/dataset/road-accidents-in-india-2023/resource/state-wise-road-accidents-data-from-2019-2023); [OpenCity fatalities 2020–2024](https://data.opencity.in/dataset/road-accidents-in-india-2024/resource/b834e6cb-52f9-4ae5-8b00-ff1416141df0)
- Dataful republishes MoRTH series such as killed per 100 accidents by state and accidents on State Highways. — [Dataful 19586](https://dataful.in/datasets/19586/); [Dataful 19575](https://dataful.in/datasets/19575)
- IndiaAI AIKosh hosts older accident tables, e.g. accidents by road condition (2014). — [AIKosh](https://aikosh.indiaai.gov.in/home/datasets/details/accidents_classified_according_to_road_condition_during_2014.html)

**OpenStreetMap maxspeed**
- Globally, only about 12% of OSM roads had maxspeed tagged (2022 diary). I found no India-specific figure. — [OSM diary: inferring default speed limits](https://www.openstreetmap.org/user/westnordost/diary/399412)
- The OSM wiki says India's default speed values "seem questionable" and need local checking. — [OSM wiki: OSM tags for routing/Maxspeed](https://wiki.openstreetmap.org/wiki/OSM_tags_for_routing/Maxspeed)
- Users of offline speed limiters report missing maxspeed tags in Indian map extracts. — [OSM community thread](https://community.openstreetmap.org/t/issue-with-southern-zone-map-missing-maxspeed-tags-for-offline-speed-limiter/130954)

**Trauma centres / ambulance**
- The MoRTH/MoHFW trauma-care scheme on national highways (11th and 12th Plans) aimed for a trauma centre roughly every 100 km. Counts differ: 140 sanctioned (2015 answer) vs 116 in 17 states in the 11th Plan plus 80 in the 12th (2021 answer). Parliamentary-answer annexures list hospitals by state. — [Lok Sabha answer AU1117](https://eparlib.nic.in/bitstream/123456789/956823/1/AU1117.pdf); [eparlib AU4789](https://eparlib.nic.in/bitstream/123456789/769424/1/AU4789.pdf); [eparlib AU1270](https://eparlib.nic.in/bitstream/123456789/2973838/1/AU1270.pdf)
- A 2019 report found none of the 80 hospitals supported for upgrading in 2012–2017 functional as of August 2019. — [Scroll.in](https://scroll.in/article/952127/scroll_in)

### Inferences
- Fastest credible helmet model: merge 2–3 CC BY / public-domain Roboflow sets, fine-tune YOLO26n or YOLO11n in Colab, export INT8 LiteRT, and report mAP50 separately on a held-out **night/rain** slice you collect yourselves. Add a few AI City 2023 frames if the licence permits. Ultralytics models are AGPL-3.0 (unverified this session). Credit this and the dataset licences in the README.
- Speed-sign camera + OSM fallback: because OSM maxspeed coverage in India is sparse, a "speed context" feature should combine OSM maxspeed where it exists, a highway-class default (NH/SH/rural), and on-device speed-sign detection trained on IRTSD or Roboflow. Report coverage on your test route.
- Hospital layer: geocode the trauma-centre annexures and add OSM `amenity=hospital` (with an `emergency=yes` filter). Label clearly that facility capability isn't verified (Scroll's finding supports this caveat).
- No public 108/112 ERSS API was found, so model dispatch as "alert to contacts + nearest hospital list + one-tap call to 112/108" and pitch the integration as a post-pilot step.

### Gaps
- iRAD/eDAR (MoRTH's crash database) public access was not researched in depth. Assume it is not openly downloadable without confirming.
- I found no reliable public, labelled smartphone vehicle-crash accelerometer dataset. Fall-detection datasets such as SisFall are a common proxy, but I didn't verify them this session.
- AI City Challenge dataset licence and download terms were not verified.
- No current India-specific OSM maxspeed percentage. Compute it yourself, e.g. with an Overpass or osmium tag count on the India extract.
- No machine-readable official trauma-centre list on data.gov.in was found.

## 4. Simulating crashes and conditions safely for demos

### Takeaway
For a hackathon, the safe and reproducible approach is to record real ride sensor logs, drop-test the phone in a padded enclosure, and replay the logs through the same detection code in CI. CARLA/SUMO co-simulation exists for synthetic crash scenarios, but it is heavy for a 2-day build.

### Cited Findings
- A 2025 digital-twin platform couples CARLA (sensor data) with SUMO (traffic flow) and PhysX vehicle dynamics, to address under-reported historical crash data. — [arXiv 2504.17968](https://arxiv.org/html/2504.17968v1)
- OpenCAMS (2025) couples SUMO, CARLA and OMNeT++ for safety and cybersecurity research. — [arXiv 2507.09186](https://arxiv.org/pdf/2507.09186)
- TRACE reconstructs NHTSA crash reports in CARLA using OSM topology, giving 52 scenarios. — [arXiv 2604.22068](https://arxiv.org/abs/2604.22068)
- AccidentSim generates physically realistic collision videos from accident reports. — [AccidentSim](https://ar5iv.labs.arxiv.org/html/2503.20654)
- Earlier work generated CARLA accident scenarios from NTSB descriptions to augment training data. OpenCDA describes CARLA–SUMO co-simulation. — [arXiv 2207.00191](https://arxiv.org/pdf/2207.00191); [OpenCDA](https://arxiv.org/pdf/2107.06260)
- The MOVER crash-detection study validated thresholds with crash simulations on a test track. — [CORE PDF](https://core.ac.uk/download/232196698.pdf)

### Inferences
- Demo protocol: (1) record 30–60 min of normal two-wheeler/car rides with a sensor-logger screen (CSV at 100 Hz), including potholes, speed breakers, hard braking and phone drops (the main false-positive sources); (2) staged "crash" by dropping or impacting the phone inside a padded box or helmet from 1–2 m onto foam (never on a moving vehicle); (3) ship `replay.ts`, which streams CSVs through the detector, and report a confusion matrix (TP/FP/FN) per scenario, including night and rain rides. That meets the "everything in the video runs from the repo" rule.
- For CV under hard conditions: collect your own night and rain clips (dashcam/phone), and optionally use augmentation (Albumentations rain, fog, low-light) as synthetic stress tests. Report them separately from real data.

### Gaps
- No fetched source on phone-drop-test methodology standards. The approach above is my recommendation, not a cited standard.

## 5. UI/UX references and component libraries

### Takeaway
"Certainty UI" could not be verified as a real library. The user most likely means **Aceternity UI** (or possibly Cult UI or Kokonut UI, both shadcn-registry libraries on 21st.dev). Use shadcn/ui as the base and Tremor-style or shadcn chart blocks for the dashboard. Keep Aceternity/Magic UI for the landing and pitch page only. Dribbble has dispatcher and ambulance control-centre concepts to borrow layouts from.

### Cited Findings
**Libraries**
- I searched for "Certainty UI" and found no matching library. Cult UI and Kokonut UI are both shadcn-ecosystem, motion-rich libraries installed through the shadcn CLI and listed on 21st.dev. — [Cult UI README](https://cdn.jsdelivr.net/gh/nolly-studio/cult-ui@main/README.md); [21st.dev Cult UI](https://21st.dev/@cult-ui/library/cult-ui); [Kokonut UI docs](https://www.mintlify.com/kokonut-labs/kokonutui/introduction); [21st.dev Kokonut UI](https://21st.dev/@kokonutd/library/kokonut-ui)
- Aceternity UI offers spotlight, parallax, 3D cards, animated backgrounds and landing sections. Magic UI focuses on animated marketing/landing components, and its Pro tier adds templates (pricing differs between sources). 21st.dev is a community registry of shadcn-compatible components. These sources are mostly vendor or affiliate blogs. — [21st.dev: Aceternity alternatives](https://21st.dev/blog/aceternity-ui-alternatives); [21st.dev: Magic UI alternatives](https://21st.dev/blog/magic-ui-alternatives); [vp0: 21st vs Magic UI vs Aceternity](https://vp0.com/blogs/21st-dev-vs-magic-ui-vs-aceternity); [Aceternity vs shadcn](https://ui.aceternity.com/compare/aceternity-vs-shadcn); [PkgPulse 2026 comparison](https://www.pkgpulse.com/guides/aceternity-ui-vs-magic-ui-vs-shadcn-animated-react-2026)
- shadcn block libraries are catalogued in one roundup. — [AdminLTE: shadcn/ui block libraries](https://adminlte.io/blog/shadcn-ui-block-libraries/); [awesome-shadcn-ui](https://github.com/2-fly-4-ai/awesome-shadcnui)

**Dribbble / design references**
- Callert: dispatcher dashboard and life-saving app concepts (dispatcher + caller pain points). — [Dribbble: Callert life-saving app](https://dribbble.com/shots/14459621-Callert-Life-saving-app-concept)
- Emergency collection (includes Dr+ Emergency Ambulance Control Center and ambulance booking/tracking concepts). — [Dribbble collection: Emergency](https://dribbble.com/maisacarvalho/collections/7483922-Emergency)
- Polaris Mobility Dispatch Portal ride list, a dispatcher work queue for ambulance/stretcher transport. — [Dribbble](https://dribbble.com/shots/6347925-Polaris-Mobility-Dispatch-Portal-Ride-List)
- Connnect Map Overview, a first-responder mission-critical map. — [Dribbble](https://www.dribbble.com/shots/22942267-Connnect-Map-Overview)
- SOS and GPS tag pages for rider SOS app patterns. — [Dribbble SOS tag](https://dribbble.com/Akshit_Gupta/tags/sos); [Dribbble GPS tag](https://dribbble.com/Akshit_Gupta/tags/gps)
- Map UI collections. — [Dribbble map collection](https://dribbble.com/khushipro/collections/7025649-map); [Dribbble map collection 2](https://dribbble.com/thekartist/collections/7101766-Map)
- Real CAD reference: NexCAD, a computer-aided dispatch platform for 911 centres with real-time unit tracking. — [Contra: NexCAD](https://contra.com/p/EXsL2NXg-nex-cad-computer-aided-dispatch-platform-for-emergency-services)

### Inferences (design patterns; component names unverified this session)
- **Command-centre dashboard layout:** a three-pane layout with a left incident queue (severity badge, time since crash, golden-hour countdown), a centre full-bleed dark map (incident pins, ambulance and hospital markers, DBSCAN hotspot polygons, heatmap toggle) and a right detail drawer (sensor-spike sparkline, location, nearest 3 hospitals with ETA, actions). Use a dark theme with one alert colour (red/amber) and use colour only for severity. Built from shadcn `Sidebar`, `Sheet`, `Badge`, `Tabs`, `Command` (⌘K incident search), `Chart` (Recharts-based) and `DataTable`. Tremor (now part of Vercel) suits KPI tiles and bar lists.
- **Rider app (React Native):** one big "Ride mode" toggle, a live speed vs. limit gauge, a full-screen crash countdown with a huge "I'm OK" cancel button (works with gloves, high contrast, voice and vibration), and an offline banner showing queued alerts. HeroUI Native or NativeWind + React Native Reusables (shadcn-style for RN) keep the visual language consistent with the web.
- **Landing/pitch page:** Aceternity or Magic UI hero (spotlight or globe/map beams showing crash hotspots), animated number tickers for the stats, a bento grid of features. Keep it to one page because judges care about the PoC.
- **Accessibility under hard conditions:** large touch targets, WCAG contrast in sunlight and at night, and Hindi plus regional-language strings for the alert screen.

### Gaps
- Dribbble pages are image-heavy. I verified titles and tags but not individual screen details.
- I didn't verify current versions or availability of HeroUI Native, Tremor or shadcn chart blocks.

## 6. Low-cost hardware add-on (ESP32 + MPU6050 crash sensor, BLE)

### Takeaway
A helmet- or bike-mounted ESP32 + MPU6050 crash/fall sensor costs roughly ₹350–500 in parts (before battery and enclosure). It can stream over BLE to the phone, which avoids the phone's background-sensor limits.

### Cited Findings
- MPU6050 prices in India: robu.in ~₹165 incl. GST (from a bundle block, so verify), Probots ₹199 incl. GST, Rytronics ₹119 (sale), IndiaMART ₹98–140 per piece. — [robu.in MPU-6050](https://robu.in/?p=2846); [Probots GY-521](https://probots.co.in/mpu6050-6dof-imu-sensor-module-gyroscope-accelerometer-gy521.html); [Rytronics IMU](https://rytronics.in/product-tag/imu); [IndiaMART](https://m.indiamart.com/proddetail/mpu6050-triple-axis-gyro-accelerometer-module-2855602581155.html); [Robocraze](https://www.robocraze.com/motion-processing-unit-mpu-6050)
- NodeMCU ESP32 module listed at ₹225 per piece on IndiaMART. — [IndiaMART (via search results)](https://m.indiamart.com/robostudio/accelerometer-sensor.html)

### Inferences
- Bill of materials: ESP32 dev board (~₹225–450), MPU6050 (~₹120–200), TP4056 charger and 18650 or LiPo cell, plus a 3D-printed or ABS enclosure. A helmet-clip version also supports a "helmet worn" check (motion/IMU, or a cheap IR or limit-switch strap sensor), which links Theme 2 (two-wheelers) with Theme 3 (crash alert). The MPU6050's default ±2 g range must be set to ±16 g to capture impacts. Its maximum of ±16 g means severe impacts saturate, so report that as a limitation. For a React Native BLE client, `react-native-ble-plx` is the usual choice (unverified this session).
- Hardware is optional. The phone-only PoC is more reproducible for judges; treat hardware as a "post-pilot / low-cost upgrade" slide.

### Gaps
- I couldn't confirm a robu.in ESP32 price. Prices change often, so check live listings.
- MPU6050 range and saturation behaviour, and react-native-ble-plx's current status, were not verified with a fetched source this session.
