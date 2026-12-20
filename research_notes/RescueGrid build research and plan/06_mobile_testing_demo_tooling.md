# RescueGrid: mobile crash detection, end-to-end testing, demo and deliverable tooling

Scope: this file adds to `Road safety hackathon winning strategy/tech_stack_datasets_ui.md`. That file already covers Expo Accelerometer units and the 200 Hz cap, the forum reports that sensors stop in the background, the expo-location/TaskManager foreground-service notification, expo-sms needing the user to tap send, the Play SMS policy, and fast-tflite v3. This file does not repeat those points. Research date: 2026-12-20.

## 1. Crash/fall detection algorithms for two-wheeler riders (phone IMU + GPS)

### Takeaway
The published baseline is a multi-signal gate. WreckWatch used a 4 g acceleration filter, a speed gate (the phone must have been moving at vehicle speed) and an optional acoustic gate. Patents add "N of M samples above 4 g" and a minimum speed change. Pixel adds an ML model, trained on real and simulated crashes, that combines accelerometer, GPS speed and microphone. OS crash detection on Pixel and iPhone is tuned for cars, not two-wheeler falls, which is RescueGrid's opening. Recommended detector: a rule gate (impact + speed drop + stillness) followed by a small tree/logistic classifier exported to plain JS. A TFLite 1D-CNN is unnecessary at hackathon scale.

### Cited Findings
**WreckWatch (White, Thompson et al., Mobile Netw Appl 16:285–303, 2011)**
- Android client plus a Java/MySQL/Jetty/Spring server. Accelerometer and acoustic data detect the crash and notify a dispatch server. The paper estimates that universal automatic crash notification could have saved 2,460 lives (6% of 41,000 US deaths, 2007 data). — [WreckWatch journal PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)
- Drop test: a dropped phone peaked at nearly 3 g on the x-axis. The authors call this "well below the 4G's used as a filter" and note that airbag deployment needs about 60 g. — [WreckWatch PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)
- Sudden-stop test: braking from about 25 mph changed velocity more but over a longer time, so peak acceleration stayed lower. The authors conclude that 4 g from braking alone is unlikely. — [WreckWatch PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)
- The formal model includes a speed-threshold variable that stays set for a time window after the phone was last above a set mph, and a distance-travelled term. 140 dB was chosen as the acoustic threshold. — [WreckWatch PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)
- Acoustic limits: shouting, laughter and a radio at full volume with the windows down all reached about 145 dB, where phone microphones clip. The paper concludes that "acoustic data is not sufficient" alone, and that 145 dB plus 3.5 g together likely indicate a crash. — [WreckWatch PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)

**Patent thresholds (US crash-detection patents)**
- Example rule: in a 5-sample window, a crash is flagged if at least 3 samples exceed 4 g. Other variants require an integrated speed change above a minimum, arm detection only above about 10 km/h, or require the reading to stay above threshold for about 0.5 s. A dropped phone bouncing on a floor reads about 2 g, while a sudden stop reads 4 g or more. — [US 11074767](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11074767); [US 10083550](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10083550); [US 9916698](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9916698)
- Two-wheeler-specific patents (Bosch-style filings) cover classifying and plausibility-checking accidents of two-wheeled vehicles, including a phone thrown from its holder. — [US 12263906](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12263906); [US 12327467](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12327467); [US 12548423](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12548423)

**Google Pixel Car Crash Detection**
- Uses location, motion sensors and microphones. The AI compares accelerometer, GPS and microphone data against test crashes, so it can tell crashes from bumps and swerves. Needs location, physical-activity and microphone permissions. — [Google Store: Car Crash Detection](https://store.google.com/us/magazine/car-crash-detection?hl=en-US)
- Google's lead engineer says the vehicle's speed at the moment of the crash is one of the most important inferred signals. The model was trained on real and simulated crashes. — [9to5Google](https://9to5google.com/2022/09/07/google-pixel-car-crash-detection/)
- Flow: the phone vibrates and sounds an alarm, then a 60-second timer runs, then it auto-calls emergency services with an automated location message. Google warns it may miss crashes and that high-impact activities can trigger it. — [Google Store](https://store.google.com/us/magazine/car-crash-detection?hl=en-US); [Tom's Guide](https://www.tomsguide.com/how-to/how-to-enable-car-crash-detection-on-Pixel)

**Two-wheeler and India-specific work**
- An IJRASET paper (Allewar) on Indian delivery riders uses only the phone accelerometer and gyroscope with a cross-validated random forest. It reports 92.3% recall on a small, imbalanced set of trials. It notes that iPhone and Pixel crash detection is tuned for car impacts, not two-wheeler falls. IJRASET is a low-tier venue, so treat the number as indicative only. — [IJRASET: smartphone crash detection for delivery riders](https://www.ijraset.com/best-journal/smartphonebased-crash-detection-for-delivery-riders-a-crossvalidated-random-forest-approach-with-limited-training-trials); [IJRASET: trial-efficient crash and fall detection](https://www.ijraset.com/research-paper/trial-efficient-crash-and-fall-detection-for-two-wheeler-delivery-riders)
- The IIIT Hyderabad mobility group built a low-cost retrofit (accelerometer + GPS + gyroscope) that uploads over BLE via the phone or over LTE. End-to-end fall detection with hospital notification was still "planned". — [IIIT-H mobility blog](https://mobility.iiit.ac.in/ad_2wheeler_blog.php)
- An ESP32 + MPU6050 + GPS/GSM two-wheeler crash/fall system uses fixed thresholds. — [IJRASET: two-wheeler crash detection and fall analysis](https://www.ijraset.com/best-journal/two-wheeler-crash-detection-and-fall-analysis-system)
- arXiv 2001.00453 describes an accident detection, location tracking and notification approach. — [arXiv 2001.00453](https://arxiv.org/pdf/2001.00453)

**Datasets**
- **Powered two-wheeler fall dataset** (Data in Brief): an IMU (3 accelerometers + 3 gyroscopes) mounted on the motorcycle, staged falls by professional riders: in a curve, on a slippery straight, intentional leaning, and in a roundabout. The sensor is on the bike, not a phone. — [PMC6660605](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6660605/) (PMC served a CAPTCHA on fetch; details from the search snippet)
- **UniMiB SHAR**: Android smartphone acceleration, 11,771 samples, includes 8 fall types. The phone is in the trouser pocket. Matlab files. — [arXiv 1611.07688](https://www.arxiv.org/pdf/1611.07688); [review table PMC5539544](https://pmc.ncbi.nlm.nih.gov/articles/PMC5539544)
- **SisFall**: a waist-worn sensor, one text file per subject and activity, free download from the article's supplementary files. A 2026 study tested 10/20/50/100 Hz and chose 20 Hz. Other work says 50 Hz is generally enough. — [SisFall PMC5298771](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5298771/); [PMC5539544](https://pmc.ncbi.nlm.nih.gov/articles/PMC5539544)
- **MobiFall/MobiAct**: smartphone CSVs, one per subject, activity and trial. — [PMC5539544 table](https://pmc.ncbi.nlm.nih.gov/articles/PMC5539544/table/sensors-17-01513-t002)
- **HR-IMU fall dataset (HIFD)**: wearable heart-rate plus IMU, on GitHub. — [nhoyh/HR_IMU_falldetection_dataset](https://github.com/nhoyh/HR_IMU_falldetection_dataset)

**Open-source phone accident detection repos (what to borrow)**
- SafeGuard (Flutter + FastAPI): accelerometer, gyroscope and GPS velocity at 20 Hz, a 3.5 g resultant threshold, auto call and SMS, incident management. It is the closest architectural match (mobile + Python backend). — [Bhargav301205/SafeGuard](https://github.com/Bhargav301205/SafeGuard)
- CrashAid (Flutter + Firebase): a 10 s cancel window, and flutter_foreground_task keeps detection running when the app is closed. — [srikeerthi06/crashaid](https://github.com/srikeerthi06/crashaid)
- CrashGuard (Flutter): rolling-average spike detection, a cancellable countdown, then GPS and SMS. — [FLAMA100/CrashGuard](https://github.com/FLAMA100/CrashGuard)
- Accident Guard / Major_Project (Flutter): a linear-acceleration threshold and a 30 s countdown, then SMS through method channels. — [vaibhavpoojari/Major_Project](https://github.com/vaibhavpoojari/Major_Project)
- Suraksha (Flutter): a fall-detection multiplier on an impact derived from jerk (d(acc)/dt), plus GPS. — [akash2237778/Suraksha](https://github.com/akash2237778/Suraksha)
- Accident-Detection-System (Android): accelerometer, GPS, pressure and sound fused, then alerts nearby hospitals. — [kushal-p1699/Accident-Detection-System](https://github.com/kushal-p1699/Accident-Detection-System)
- Crash-Alert (Android Java): sends the location plus the nearest hospital's number to contacts. — [anaskhan96/Crash-Alert](https://github.com/anaskhan96/Crash-Alert)
- Accident-Guard (React/TS + Capacitor): its author says the thresholds are experimental and not validated. — [HiiAliasgar/Accident-Guard](https://github.com/HiiAliasgar/Accident-Guard)
- No dedicated React Native accident-detection repo turned up in the search. Most repos are student projects that admit false positives. — (same search; see repos above)

**Classifier export**
- m2cgen converts scikit-learn RandomForest/ExtraTrees, LogisticRegression, XGBoost (gbtree/gblinear) and LightGBM to dependency-free **JavaScript** (and 15+ other languages). — [BayesWitnesses/m2cgen](https://github.com/BayesWitnesses/m2cgen)
- react-native-fast-tflite v3.0.1 is built on Nitro Modules and needs `react-native-nitro-modules`. Its Expo config plugin takes `enableAndroidGpuLibraries` and `enableCoreMLDelegate`. — [fast-tflite README v3.0.1](https://unpkg.com/react-native-fast-tflite@3.0.1/README.md)

### Inferences
- **Recommended detector (two stages, all in plain TS so the same code runs on the phone, in Vitest and in the replay harness):**
  1. *Arm*: GPS speed has been ≥ 15 km/h within the last 10 s (WreckWatch speed variable, patent ~10 km/h arm).
  2. *Impact*: |a| from DeviceMotion `accelerationIncludingGravity` (m/s² → g) is ≥ 4 g in at least 3 of 5 consecutive samples at 50–100 Hz (patent rule). Optionally accept 3–3.5 g if jerk or rotation-rate spikes also fire (SafeGuard 3.5 g; WreckWatch 3.5 g + secondary signal).
  3. *Speed drop*: GPS speed falls by ≥ 60% or to < 5 km/h within 5 s.
  4. *Stillness / orientation*: in the 3–10 s after impact, the std of |a| is < 0.15 g (lying still), and/or orientation (rotation beta/gamma) has changed by more than 60° from the riding pose.
  5. *Classifier*: a 30–40 feature vector (peak g, jerk max, peak rotation rate, pre/post speed, Δspeed, post-impact variance, orientation change, time-to-stillness) goes into a RandomForest (≤ 50 trees, depth ≤ 8) trained in Python and exported with m2cgen to `crashModel.ts`. Output classes: normal / harsh-brake / pothole-bump / phone-drop / possible-fall / possible-collision.
  6. *UX*: a full-screen "We may have detected a crash" alert, with a vibrate-and-alarm 30 s countdown (Pixel uses 60 s; Indian repos use 10–30 s). Then auto-escalate: POST the incident, fall back to the SMS composer, then the `tel:112` intent.
- Skip TFLite for crash detection. Tree models in JS run in microseconds and avoid Nitro/native build risk. Keep fast-tflite only if a later camera feature needs it.
- Training data: use UniMiB/MobiAct pocket falls as "fall-like" negatives and positives for pretraining, plus RescueGrid's own recorded rides (section 3). Report public-dataset results and own-data results separately. These datasets are pedestrian falls, not rider crashes, so state that in the README.
- Pitch line: Pixel and iPhone crash detection is car-tuned (cite the Allewar note) and premium-device-only. RescueGrid targets budget Android two-wheeler riders.

### Gaps
- Could not get the PMC page for the two-wheeler fall dataset (CAPTCHA). Its sample rate, number of falls, download URL and licence are not verified.
- Native sampling rates for SisFall, MobiAct and UniMiB were not confirmed from primary pages.
- I found no public dataset of phone accelerometer readings from real two-wheeler crashes.
- The Allewar delivery-rider paper's full methods were not read.

## 2. Expo specifics (SDK as of Dec 2026)

### Takeaway
Current stable is **Expo SDK 58** (15 Oct 2026); SDK 59 beta came out 16 Dec 2026. Pin SDK 58. Packages follow the SDK major version, e.g. `expo-sensors ~58.0.5`. Use **DeviceMotion** rather than raw Accelerometer, because it gives gravity-removed acceleration, rotation rate and orientation together. Use a **development build** (`expo-dev-client`), because LiveKit, foreground services and Expo Go's login requirement all push that way. Run background detection in a foreground service typed `location` (plus `health` if HIGH_SAMPLING_RATE_SENSORS is declared).

### Cited Findings
- Expo changelog: SDK 59 Beta on 16 Dec 2026, SDK 58 on 15 Oct 2026, SDK 57 on 30 Jun 2026, SDK 56 on 21 May 2026. Since 3 Sep 2026, Expo Go requires login to run projects. — [Expo changelog](https://expo.dev/changelog)
- SDK 55 (Feb 2026) shipped RN 0.83 and React 19.2 and dropped the Legacy Architecture. From SDK 55, package versions match the SDK major. The upgrade guide covers moving from expo-av to **expo-video / expo-audio**. — [Expo SDK 55 changelog](https://expo.dev/changelog/sdk-55); [Upgrading to SDK 55](https://expo.dev/blog/upgrading-to-sdk-55)
- DeviceMotion gives `acceleration` (without gravity, m/s², nullable), `accelerationIncludingGravity` (m/s²), `rotation` (alpha/beta/gamma), `rotationRate` (deg/s), `interval` (ms) and screen `orientation`. `setUpdateInterval(ms)` is available. Android 12+ caps sensors at 200 Hz unless `android.permission.HIGH_SAMPLING_RATE_SENSORS` is declared. The docs say nothing about background behaviour. The docs are for SDK 58, with recommended `expo-sensors ~58.0.5`. — [Expo DeviceMotion docs](https://docs.expo.dev/versions/latest/sdk/devicemotion/)
- Android 14+ foreground-service types:
  - `location`: needs FOREGROUND_SERVICE_LOCATION and a granted fine/coarse location permission. It cannot be started from the background without ACCESS_BACKGROUND_LOCATION.
  - `health`: needs FOREGROUND_SERVICE_HEALTH plus *either* the HIGH_SAMPLING_RATE_SENSORS manifest permission *or* ACTIVITY_RECOGNITION/BODY_SENSORS. It is meant for "fitness… exercise trackers".
  - `specialUse`: needs a justification reviewed by Play.
  - `systemExempted`: includes apps that hold the ROLE_EMERGENCY role.
  - Play requires declaring FGS types in the Play Console.
  — [Android: foreground service types](https://developer.android.com/develop/background-work/services/fgs/service-types)
- `react-native-background-actions` runs HeadlessJS as a foreground service. `@config-plugins/react-native-background-actions` configures it on prebuild. Its page doesn't say whether it sets `foregroundServiceType`. — [Android 14 search summary / npm plugin](https://www.npmjs.com/package/%40techfoundry%2Fexpo-background-actions-plugin); [react-native-background-actions](https://docsearch.algolia.com/mcp/docs/repo/rapsssito/react-native-background-actions)
- LiveKit on Expo needs `@livekit/react-native`, `@livekit/react-native-expo-plugin`, `@livekit/react-native-webrtc`, `@config-plugins/react-native-webrtc` and `livekit-client`. It does **not** work in Expo Go and needs `expo-dev-client`. Call `registerGlobals()`, then `AudioSession.startAudioSession()`, then `<LiveKitRoom serverUrl token>`. Tokens should come from a backend. — [LiveKit Expo docs](https://docs.livekit.io/transport/sdk-platforms/expo/)
- Physical device on a local machine: `adb -s <device> reverse tcp:8081 tcp:8081` (one device at a time), or the same Wi-Fi with the machine's IP. Run `npx expo start --dev-client`, and use `--tunnel` if it is stuck on "Connecting". — [React Native: running on device](https://reactnative.dev/docs/running-on-device); [Medium: Expo 54 dev build on phone](https://medium.com/@cathylai_40144/run-your-expo-app-on-a-physical-phone-with-a-development-build-expo-54-expo-router-fa2adc796b7f); [DEV: Expo 53 physical phone](https://dev.to/cathylai/run-your-expo-app-on-a-physical-phone-with-a-development-build-expo-53-expo-router-h17)

### Inferences
- **Mobile package set (SDK 58):** `expo ~58`, `expo-dev-client`, `expo-sensors` (DeviceMotion), `expo-location` + `expo-task-manager` (background location task), `expo-keep-awake` (Ride Mode screen), `expo-haptics`, `expo-audio` (countdown alarm, voice-note capture for the voice agent), `expo-speech` (spoken "Are you OK?" prompt), `expo-sms` (offline composer fallback), `expo-sqlite` or `react-native-mmkv` (offline outbox queue of incident payloads), `expo-notifications`, LiveKit packages (voice-agent leg), and `react-native-background-actions` or Notifee (foreground service). Before pinning, check each version with `npx expo install` (it resolves SDK-compatible versions automatically).
- **Background strategy:** Ride Mode starts a foreground service with type `location|health`. It declares HIGH_SAMPLING_RATE_SENSORS, which satisfies the `health` prerequisite and allows >200 Hz. The detector runs in the HeadlessJS task. For the demo, the app stays in the foreground with keep-awake, and the README states that OEM battery killers (Xiaomi/Oppo/Vivo) may stop it.
- **Networking on a Windows dev machine:** for USB, run `adb reverse tcp:8081 tcp:8081` (Metro), `adb reverse tcp:8000 tcp:8000` (FastAPI) and `adb reverse tcp:7880 tcp:7880` (a local livekit-server). The app can then use `http://localhost:8000` with no LAN IP and no Windows-firewall changes. On Wi-Fi, allow the ports in Windows Defender Firewall and use `EXPO_PUBLIC_API_URL=http://192.168.x.x:8000`.
- **WebSocket:** RN's built-in `WebSocket` is enough to receive incident status pushes. No extra library is needed.

### Gaps
- Didn't verify the exact current versions of Notifee, react-native-background-actions, react-native-mmkv or the LiveKit RN packages, nor Notifee's `foregroundServiceTypes` support.
- Didn't fetch the official Expo "run on device" page, nor confirm the RN version in SDK 58.
- Didn't re-verify the ElevenLabs/Groq voice pipeline on RN (out of scope; see the voice-agent notes).

## 3. Sensor-replay "demo mode", safe crash simulation, and accuracy metrics

### Takeaway
Record IMU+GPS logs as CSV. Replay them through the *same* TypeScript detector in Node (Vitest) and in the app's Demo Mode. Stage "crash" pulses only with phone drops onto padding or with a stationary padded rig, never on a moving vehicle. WreckWatch's own validation used exactly this drop-test plus sudden-stop design. Report precision, recall and false alerts per riding hour, sliced by condition (day/night, dry/rain, urban/rural, phone placement).

### Cited Findings
- WreckWatch validated its false-positive filter with phone drop tests (about 3 g peak) and a sudden stop from about 25 mph, then designed thresholds above those values. — [WreckWatch PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/wreckwatchj.pdf)
- Patents quote about 2 g for a dropped phone bouncing on a floor and ≥ 4 g for sudden stops. — [US 11074767](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11074767)
- 50 Hz is generally enough for fall detection, and SisFall work chose 20 Hz. — [search summary citing SisFall studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC5539544)
- The earlier notes already propose `replay.ts` plus a confusion matrix per scenario. — (prior file `tech_stack_datasets_ui.md`, section 4)

### Inferences
- **Log format** (`ride_<id>.csv`, 100 Hz): `t_ms, ax, ay, az, agx, agy, agz, rx, ry, rz, alpha, beta, gamma, lat, lon, speed_mps, gps_acc_m, label`. The app gets a hidden "Logger" screen that writes to the FileSystem and shares via the share sheet. Labels come from a tap-to-mark button and an after-the-fact annotation JSON (`events: [{t_start, t_end, type}]`).
- **Data collection protocol (aim for ≥ 10 riding hours total):**
  - Normal rides: city, highway and rural, with the phone in a pocket, a handlebar mount, a backpack, or on a seat.
  - Hard events: speed breakers, potholes, hard braking at 20–40 km/h, phone pick-up and phone drops.
  - Condition coverage: night rides and rain rides recorded deliberately.
  - Staged "crash" positives (stationary only):
    - (a) Drop the phone 1–2 m onto a mattress or cushion and onto a hard floor through foam.
    - (b) Strap the phone to a bicycle at walking pace on grass, or push the bicycle by hand, and let it topple onto crash mats with no rider.
    - (c) Swing-and-stop impact into a padded wall.
  - For every staged positive, append the GPS speed trace from a real braking-to-stop segment so the multi-signal gate is exercised. State this synthetic splice explicitly.
- **Replay harness:** `packages/detector` (pure TS, no RN imports). `replay.ts` streams a CSV in real time or at 10× speed. Shared by:
  - Vitest golden tests (`expect(events).toMatchSnapshot()`);
  - a CLI `pnpm detector:eval data/rides/*.csv` that prints the metrics table;
  - the app's Demo Mode, which feeds a bundled CSV into the detector so the crash alert fires on cue in the demo video.
- **Metrics:**
  - Event-level TP: a detection within ±5 s of a labelled crash.
  - Precision = TP/(TP+FP); recall = TP/(TP+FN).
  - **False alerts per riding hour** = FP / total ride hours. Also report "false alerts that reached the escalation stage", i.e. not cancelled within 30 s; this is the number that matters for 112 load.
  - Time-to-detect (median, p95).
  - Report each slice separately (night, rain, rural/no-GPS-fix, phone placement), with an explicit "Where it fails" table: phone in a backpack, slow-speed falls (< 10 km/h, no speed drop), GPS loss under tree cover or in tunnels, and OEM background kills.
- Also run the detector over UniMiB/MobiAct falls and their activities of daily living (ADLs) as a sanity benchmark, and label the results "pedestrian fall proxy".

### Gaps
- I found no published standard for phone drop-test crash simulation; the protocol above is a recommendation.
- I found no published false-alerts-per-hour benchmark for phone crash detectors to compare against.

## 4. Testing stack and example structures

### Takeaway
Monorepo test pyramid:
- Vitest for TS units (including the detector)
- pytest for FastAPI, agents, geospatial and OR-Tools
- Testing Library for components
- Playwright for web E2E, with two browser contexts (control room + hospital portal) in one test
- Maestro for the Expo app (Maestro is favoured for Expo; Detox's Expo support is community-only)
- promptfoo for LLM-agent evals (JSON-schema + llm-rubric with a Groq grader)
- k6 for load
- a docker-compose Postgres/PostGIS test environment

### Cited Findings
- Maestro vs Detox:
  - Maestro is recommended for Expo because it needs no native build access and its YAML flows run against Expo Go or an EAS/dev binary.
  - Detox's Expo integration is "entirely community-driven", needs `expo prebuild`, and has deeper gray-box sync.
  - As of Oct 2026, Maestro CLI was cli-2.11.0 (29 Sep 2026) and Detox was 20.51.4 (16 Jun 2026).
  — [pkgpulse: Detox vs Maestro vs Appium 2026](https://www.pkgpulse.com/guides/detox-vs-maestro-vs-appium-react-native-e2e-testing-2026); [Maestro: Detox vs Maestro](https://maestro.dev/insights/detox-vs-maestro-reducing-flakiness-react-native); [codersera 2026 comparison](https://codersera.com/blog/maestro-vs-appium-vs-detox-2026/)
- A claimed 70% time reduction for Maestro vs Detox comes from a single self-reported DEV post, so treat it with caution. — [DEV post](https://dev.to/johalputt/we-cut-70-of-mobile-test-time-in-2026-by-ditching-detox-for-maestro-130-48kn)
- Playwright:
  - `recordVideo: {dir}` on a context records every page in that context.
  - Videos are saved when the context closes, so contexts must be closed explicitly.
  - In Playwright Test, the `use.video` option is the simpler route.
  - Manually created `browser.newContext()` contexts aren't covered by `use.video` unless recordVideo is set on them.
  — [Playwright videos docs](https://playwright.dev/docs/videos); [Checkly troubleshooting](https://www.checklyhq.com/blog/playwright-video-troubleshooting)
- promptfoo:
  - `llm-rubric` gives model-graded pass/fail. Its default grader is an OpenAI model, which can be overridden per assertion with a `provider` block or `--grader`.
  - `is-json` takes an optional JSON schema.
  - A community note says each llm-rubric provider needs its own `apiBaseUrl`, because it isn't inherited.
  — [promptfoo llm-rubric](https://promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric); [promptfoo evaluate JSON](https://www.promptfoo.dev/docs/guides/evaluate-json/); [promptfoo assertions](https://promptfoo.dev/docs/configuration/expected-outputs/); [promptfoo GitHub](https://www.github.com/promptfoo/promptfoo)

### Inferences
- **Repo layout (pnpm + Turborepo monorepo):**
```
rescuegrid/
  apps/web/            Next.js: control room, hospital portal, planning, public SOS
    tests/unit/        Vitest + @testing-library/react
    e2e/               Playwright specs
  apps/mobile/         Expo SDK 58 rider app
    .maestro/          crash_alert_cancel.yaml, crash_alert_escalate.yaml, sos_manual.yaml, bystander_report.yaml
  services/api/        FastAPI + SQLAlchemy/asyncpg + PostGIS + OR-Tools + agents
    tests/unit, tests/integration, tests/geo, tests/agents
  packages/detector/   pure-TS crash detector + replay CLI (Vitest)
  packages/contracts/  zod schemas -> OpenAPI (zod-to-openapi) shared by web, mobile and the API
  evals/promptfoo/     promptfooconfig.yaml, golden transcripts (EN/HI/OD + noisy), rubrics
  load/k6/             incident_burst.js, ws_fanout.js
  data/rides/          labelled CSV logs; data/fixtures/ (OSM extract, hospitals.geojson, travel_times.json)
  docker-compose.yml, docker-compose.test.yml, Makefile / justfile
```
- **Contract tests:** `packages/contracts` defines `Incident`, `DispatchProposal`, `HospitalOffer` and `TimelineEvent` as zod schemas. They export the OpenAPI used to validate FastAPI responses (pytest with `openapi-core` or `schemathesis`), and the TS types are reused in web and mobile. A CI step diffs the generated OpenAPI against FastAPI's `/openapi.json`.
- **Playwright multi-actor test (sketch):**
```ts
test('hospital accept closes the loop', async ({ browser }) => {
  const ctl = await browser.newContext({ recordVideo: { dir: 'videos/' }, storageState: 'auth/controller.json' });
  const hosp = await browser.newContext({ recordVideo: { dir: 'videos/' }, storageState: 'auth/hospital_mkcg.json' });
  const c = await ctl.newPage(); const h = await hosp.newPage();
  await c.goto('/control'); await h.goto('/hospital');
  await request.post('/api/test/seed-incident', { data: fixtures.ganjamCrash });
  await expect(h.getByText('Incoming: road crash')).toBeVisible();
  await h.getByRole('button', { name: 'Accept' }).click();
  await expect(c.getByTestId('hospital-status')).toHaveText(/Accepted by MKCG/);
  await ctl.close(); await hosp.close();   // flush videos
});
```
- **Maestro flow (sketch):** `launchApp` → `tapOn: "Demo mode"` → `tapOn: "Replay: crash_drop_01"` → `assertVisible: "We may have detected a crash"` → `tapOn: "I'm OK"` → `assertVisible: "Alert cancelled"`. A second flow waits out the countdown and asserts "Help requested" via `extendedWaitUntil`.
- **pytest groups:**
  - `tests/geo/test_travel_times.py`: known OSRM/OSMnx travel-time fixtures for Berhampur→MKCG and similar pairs, with ±10% tolerance. Freeze the OSM extract, and snapshot the route geometry hash.
  - `tests/opt/test_mclp.py`: a tiny 5-node instance with a hand-computed optimum.
  - `tests/agents/test_escalation.py`: the hospital times out, so escalation goes to the next facility; dispatch must not wait on the hospital.
  - Use `pytest-asyncio`, `httpx.AsyncClient`, and `testcontainers` or the compose Postgres.
- **promptfoo eval design:**
  - Providers: the Groq models used in prod.
  - Tests: golden transcripts → expected incident JSON (`is-json` with schema).
  - `javascript` asserts for field accuracy: location, victims, conscious, bleeding.
  - `llm-rubric` for "never claims hospital acceptance unless confirmed" and "never instructs moving the victim".
  - A `not-contains` check on forbidden medical advice.
  - Add red-team cases: prank calls, language switching, yes/no-only callers.
- **k6:** 200 concurrent SOS POSTs plus 500 WebSocket subscribers. Thresholds: `http_req_duration p(95)<300ms` and WebSocket fan-out < 1 s.
- **Docker-compose test env:** a `postgis/postgis` image, an OSRM backend with the Odisha extract preprocessed, an optional `livekit/livekit-server --dev`, and a seed container running `python -m seed --scenario ganjam`. `act` can run the GitHub Actions workflow locally as an optional extra.

### Gaps
- Didn't verify current versions of Vitest, Playwright, k6, promptfoo, Testing Library, schemathesis or Turborepo. Pin them with `pnpm add` at build time.
- Didn't confirm promptfoo's Groq provider ID syntax (likely `groq:<model>`). Check the promptfoo providers docs.
- Didn't verify that `act` is compatible with Docker Desktop on Windows.

## 5. Demo video tooling (≤ 2 min, 20 s / 70 s / 30 s)

### Takeaway
Capture:
- web with Playwright context video (deterministic, scripted), or OBS/Cap for a live run
- the phone with `scrcpy --no-playback --record=phone.mp4`

Assemble in **Remotion**, a React composition that Claude can write: titles, captions, picture-in-picture of phone and dashboard, the 20/70/30 s structure. The voiceover comes from a local open TTS (Kokoro-82M, Apache) or ElevenLabs through `@remotion/elevenlabs`. Check Remotion's licence (v5 licence changes) before use.

### Cited Findings
- scrcpy records with `scrcpy --no-playback --record=file.mp4` (`-Nr file.mp4`) and stops with Ctrl+C. `--no-playback` replaced `--no-display`. `--no-control` is also available. Audio forwarding works on Android 11+. — [scrcpy recording.md](https://github.com/Genymobile/scrcpy/blob/master/doc/recording.md); [scrcpy audio.md](https://www.GitHub.com/Genymobile/scrcpy/blob/master/doc/audio.md); [scrcpy releases](https://github.com/Genymobile/scrcpy/releases/)
- Playwright context `recordVideo` saves a video per context on close. — [Playwright videos](https://playwright.dev/docs/videos)
- Remotion:
  - `@remotion/captions` (from v4.0.216) provides the Caption type and `createTikTokStyleCaptions`.
  - The caption SDK API is marked not stable.
  - Render with `npx remotion render`.
  - Version snapshots seen: 4.0.489 in the docs and 4.0.525 on unpkg.
  - The licence page references "5.0 License changes" and a licence quiz.
  — [Remotion captions API](https://www.remotion.dev/docs/captions/api); [displaying captions](https://convert.remotion.dev/docs/captions/displaying); [unpkg remotion@4.0.525](https://unpkg.com/remotion@4.0.525/README.md); [Remotion license](https://www.remotion.dev/docs/license)
- Community Remotion "best practices" skills include a voiceover rule using ElevenLabs TTS. — [skillselion remotion-best-practices](https://skillselion.com/skills/remotion-dev/html-in-canvas/remotion-best-practices)
- Kokoro-82M is an open-weight 82M-parameter TTS model under Apache licence. v1.0 (27 Jan 2025) lists 8 languages and 54 voices. Beware of scam lookalike sites. — [hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)
- Cap is an open-source screen recorder for Mac and Windows (Windows 10 1903+), AGPLv3 per its README. — [cap.so open source](https://cap.so/open-source-screen-recorder); [cap.so Windows](https://cap.so/screen-recorder-windows)

### Inferences
- **Pipeline:**
  1. `pnpm demo:seed`: reset the DB to the Ganjam scenario.
  2. `pnpm demo:record`: a Playwright script drives the control room, hospital portal and planning views with deliberate `waitForTimeout` pacing, recording 1920×1080 context video.
  3. In parallel, run `scrcpy -Nr phone.mp4 --max-size 1080` while Demo Mode replays `crash_drop_01.csv` on the real phone.
  4. Generate the voiceover script, then TTS to `vo.wav` (Kokoro locally; Kokoro has an English voice set and Indian-English availability is unverified; or Groq/ElevenLabs if budget allows).
  5. Transcribe `vo.wav` to captions (Whisper via Groq, or `@remotion/install-whisper-cpp`).
  6. Remotion `<Series>`:
     - **0–20 s problem**: stock or own rural highway footage, plus stat cards (MoRTH 2025: 1,84,769 deaths, 47.7% two-wheeler, 71.5% rural) and "25–35 min ambulance arrival".
     - **20–90 s solution**: phone PiP with the crash alert and countdown → control-room incident card populating → hospital A declines, B accepts → dispatch approval → ambulance moving → pre-arrival.
     - **90–120 s impact/next**: the coverage map from red to green under what-if, measured accuracy table (incl. night/rain), pilot plan.
  7. `npx remotion render Main out/rescuegrid_demo.mp4 --codec h264`, and check the file is ≤ 120 s.
- Use OBS Studio as the manual fallback (free, Windows). Screen Studio is macOS-only, so use Cap or FocuSee on Windows if an auto-zoom cursor look is wanted.
- Add a "Simulated data" corner badge in the Remotion overlay whenever simulated hospitals or ambulances are on screen, to meet the honesty requirement.

### Gaps
- Did not verify the Remotion free-licence eligibility terms. From memory: free for individuals and small companies, with a company licence above a team-size threshold. Confirm at remotion.dev/license before use.
- Latest scrcpy version not confirmed (the snapshot showed v2.7; newer releases are likely).
- Kokoro Indian-English voice availability and FocuSee pricing/Windows support were not verified.

## 6. Pitch deck and idea PPT tooling

### Takeaway
Both the idea submission and the pitch deck must be PPT. Generate them programmatically as **editable** PPTX with **PptxGenJS** (MIT, JS, fits the TS monorepo, supports SVG and custom slide masters) or python-pptx. Avoid Marp/Slidev for the submission files, because their PPTX export is image-per-slide and not editable. Render maps and charts as high-res PNG/SVG from the app itself (Playwright screenshots of the MapLibre coverage map, Recharts/Plotly exports), or use native PptxGenJS charts for simple bars.

### Cited Findings
- PptxGenJS: MIT licence; supports SVGs, animated GIFs, YouTube embeds, RTL and Asian fonts, and custom slide masters; supports charts. — [gitbrent/PptxGenJS](https://github.com/gitbrent/PptxGenJS)
- python-pptx is the de facto standard for creating editable .pptx without PowerPoint, at the cost of writing layout code. — [DEV: generating PowerPoint from Python in 2026](https://dev.to/slideforge_5f3f3f08/how-to-generate-powerpoint-from-python-in-2026-4nk2); [DEV: every way to generate slides 2026](https://dev.to/slideforge_5f3f3f08/every-way-to-generate-slides-programmatically-in-2026-1c9k)
- Slidev's PPTX export is captured slide images (text not selectable). Sources conflict on Marp: most describe PPTX as one image per slide, one claims native export. Marp needs a Chromium/Firefox browser for PDF/PPTX. — [deckary: Slidev alternatives](https://deckary.com/blog/slidev-alternatives); [deckary: Marp alternatives](https://deckary.com/blog/marp-alternatives); [dasroot 2026 comparison](https://dasroot.net/posts/2026/04/markdown-presentation-tools-marp-slidev-reveal-js/)

### Inferences
- **Deck pipeline:** `decks/build.ts` (PptxGenJS) holds a shared master (dark navy, accent red/amber/green matching the dashboard tokens, Inter/Noto Sans Odia). It builds both decks:
  - `idea_submission.pptx`: the 8 mandated sections (theme, problem, users and place, solution, novelty, impact, evidence, feasibility).
  - `pitch.pptx`: 10 slides that **open with novelty**: (1) Novelty: closed-loop crash-to-care coordination; (2) Problem + evidence; (3) Users/place: the Ganjam corridor map; (4) Solution flow; (5) Live product screenshots; (6) Agents and safety guardrails; (7) Readiness planning, coverage before/after; (8) Measured results incl. failures; (9) Feasibility/integration with 112/108/eDAR; (10) Pilot plan + team.
- Images: `pnpm deck:assets` runs Playwright, screenshots the live app at 2× DPR, and writes to `decks/assets/`. Charts are exported from the same data the app uses, so numbers stay consistent. Also export PDF (open the PPTX in PowerPoint/LibreOffice: `soffice --headless --convert-to pdf`) and check it is under 50 MB.
- The session has an `anthropic-skills:pptx` skill available to Claude, which can be used to build or check the PPTX.

### Gaps
- Didn't verify the latest PptxGenJS or python-pptx release numbers, nor PptxGenJS speaker-notes support (believed supported, not confirmed here).

## 7. README template covering the required sections

### Takeaway
The README must cover architecture, setup, datasets/components, test results and failure conditions, demo and pitch links, and team responsibilities, alongside the idea points. Structure it so the "results and failure conditions" section is a generated table from the eval scripts. Judges reward honest, reproducible numbers.

### Cited Findings
- The hackathon's PoC README requirements (architecture, setup, datasets/components, test results and failure conditions, demo/pitch links, team responsibilities) and the video structure come from the user's restated guidelines. — (`00_user_research_and_decisions.md`, from the uploaded guidelines pp. 1–5; no public URL)
- Student accident-detection repos openly disclaim unvalidated thresholds and false positives. This is a model for honest limitation sections. — [HiiAliasgar/Accident-Guard](https://github.com/HiiAliasgar/Accident-Guard); [Bhargav301205/SafeGuard](https://github.com/Bhargav301205/SafeGuard)

### Inferences
- **README skeleton (8 sections, mapped to the brief):**
  1. **Overview and novelty**: one-paragraph pitch, theme, a 90-second GIF, links to the demo video, pitch deck and idea PPT.
  2. **Problem and users/place**: the Ganjam corridor, evidence bullets with citations.
  3. **Architecture**: a Mermaid diagram (rider app / bystander web → FastAPI + agents → Postgres/PostGIS → control room / hospital portal / planning), the agent responsibilities table, and the AI-authority boundaries.
  4. **Setup (local, Windows-first)**: prerequisites (Node 22+, pnpm, Python 3.12, Docker Desktop, Android platform-tools, scrcpy); `cp .env.example .env` with a `GROQ_API_KEY` placeholder; `docker compose up -d`; `pnpm i && pnpm seed`; `pnpm dev`; the mobile dev build (`npx expo run:android`) plus the `adb reverse` lines.
  5. **Datasets and components**: a real-vs-simulated table (OSM, MoRTH, hospitals verified manually versus simulated ambulances, acceptance and weather), with licences.
  6. **Test results**: auto-generated tables covering:
     - the crash detector: precision/recall/false alerts per hour by slice, including night, rain, rural/no-GPS and phone placement;
     - agent extraction accuracy (promptfoo);
     - E2E pass rate, k6 latencies, and coverage metrics.
  7. **Failure conditions and limitations**: where it fails, no real 112/108 APIs (adapters simulated), OEM background kills, the SMS composer needing a tap, and pedestrian-fall proxy datasets.
  8. **Team and responsibilities, roadmap, licence**.
- Generate section 6 with `pnpm report` (writes `docs/results.md` from the eval JSON), so the numbers in the README, deck and video match.

### Gaps
- I didn't find and read specific hackathon-winning repo READMEs to quote as exemplars in this session.
