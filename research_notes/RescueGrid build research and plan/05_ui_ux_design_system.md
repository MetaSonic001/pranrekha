# RescueGrid UI/UX design system and component plan (five surfaces)

Scope: concrete libraries, component and block names, URLs and design references for: (1) the rider/victim/bystander React Native app; (2) the public web SOS page; (3) the control-room ops dashboard (Next.js); (4) the hospital receiving portal; (5) the highway readiness planning dashboard. This file builds on, and does not repeat, §5 of `Road safety hackathon winning strategy/tech_stack_datasets_ui.md`. That section already covers Cult UI and Kokonut UI, the "Certainty UI = probably Aceternity" note, the AdminLTE and awesome-shadcn roundups, the Dribbble map collections, and the guidance to keep Aceternity/Magic UI on the landing page only.

**How the sources were checked (read this first).** Research ran under a cap of roughly 15 tool calls. Some findings were fetched or seen in search results this session; they are marked **[verified this session]**. Others cite the official docs URL from prior knowledge without re-fetching it; they are marked **[docs URL, not re-fetched]**, and their exact versions must be checked at `npm view <pkg> version` before the build. Several search results report releases dated after June 2026, such as shadcn's July–October 2026 changes. They are reported as the official changelog shows them.

---

## 1. Web libraries: versions, compatibility, and what to mix or avoid

### Takeaway
Use **shadcn/ui (CLI v4, Tailwind v4, React 19)** as the single design-system base for all four web surfaces, and pull in other libraries **only as shadcn registries** that copy source into the repo:
- ElevenLabs UI for voice;
- LiveKit Agents UI, as an alternative for voice;
- mapcn for maps;
- Magic UI and Aceternity for the landing page only.

Do **not** mix HeroUI v3 into the same Next.js app. HeroUI is built on React Aria with its own token and BEM system. shadcn's newest primitives (Human-in-the-Loop, Trace, Questionnaire, chat components and AI Elements) map almost one-to-one onto RescueGrid's "AI proposes, human approves" pattern.

### Cited findings

**shadcn/ui (base system)** [verified this session]
- **CLI and presets:** shadcn/cli v4 shipped in March 2026. Later changes added the `shadcn preset`, `shadcn apply` (April 2026), `shadcn eject` (May 2026) and `shadcn migrate cn` commands. — [shadcn changelog](https://ui.shadcn.com/docs/changelog); [CLI v4 entry](https://ui.shadcn.com/docs/changelog/2026-03-cli-v4); [DEV summary of the March 2026 update (CLI v4, agent skills, design-system presets)](https://dev.to/codedthemes/shadcnui-march-2026-update-cli-v4-ai-agent-skills-and-design-system-presets-1gp1)
- **Primitive base:** Base UI became the default primitive library for new projects in July 2026. Radix (the unified `radix-ui` package since February 2026) and React Aria (July 2026) are both still first-class bases. — [Base UI default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default); [Radix unified package](https://ui.shadcn.com/docs/changelog/2026-02-radix-ui); [changelog](https://ui.shadcn.com/docs/changelog)
- **Styles:** New visual styles were released: "Luma" (March 2026), "Sera" (April 2026) and "Rhea" (May 2026). Trace and Code Block ship "across eight styles". — [Luma](https://ui.shadcn.com/docs/changelog/2026-03-luma); [Sera](https://ui.shadcn.com/docs/changelog/2026-04-sera); [changelog](https://ui.shadcn.com/docs/changelog)
- **Blocks:** Blocks are available for both Radix and Base UI (February 2026). — [2026-02 blocks](https://ui.shadcn.com/docs/changelog/2026-02-blocks)
- **Components directly useful to RescueGrid:**
  - **Human in the Loop** (August 2026). The page title is confirmed; the detail page returned 404 when fetched.
  - **Trace** (October 2026): a list of agent steps. Each line has an icon, a title, an optional description and a status (running, error, pending). Lines can expand, nest, or open a dialog, sheet, drawer or popover.
  - **Code Block:** logs and diffs, with a small size for use inside a Trace.
  - **Questionnaire** (August 2026): multi-step single/multi-select questions with freeform answers, skipping, validation and keyboard shortcuts. A headless version is in `@shadcn/react`.
  - **Chat components** (June 2026): Message Scroller, Message, Bubble, Marker and Attachment.
  - **AI Elements:** 21 agentic-interface patterns that replace AI SDK Elements.
  - **Toast** (July 2026, Base UI): actions, status types, promises, stacking and swipe-dismiss.
  - **Dynamic Search** (July 2026).
  - Source: [shadcn changelog](https://ui.shadcn.com/docs/changelog); [InfoQ on the conversational primitives and the scroll-fade/shimmer CSS utilities](https://infoq.com/news/2026/08/shadcn-conversational-primitives)
- **Registries:** Public GitHub repos can be installed as registries (June 2026), and private ones too (August 2026). Registry Include/Validate was added. There is also a `cn` package that replaces `clsx` + `twMerge` (September 2026). — [changelog](https://ui.shadcn.com/docs/changelog); [cn](https://ui.shadcn.com/docs/changelog/2026-09-cn)
- **Longstanding items still relevant:**
  - the Sidebar component (October 2024);
  - Tailwind v4 support (February 2025);
  - React 19 (October 2024);
  - the MCP server (CLI 3.0, August 2025);
  - `npx shadcn create` (December 2025).
  - Source: [changelog](https://ui.shadcn.com/docs/changelog)
- **Existing pieces RescueGrid would use** [docs URL, not re-fetched]:
  - the `sidebar-07` (collapsible to icons) and `dashboard-01` blocks;
  - the `data-table` pattern (TanStack Table);
  - the Chart component (Recharts wrapper);
  - Command (cmdk), Sonner, Drawer (vaul), Resizable (react-resizable-panels), Sheet, Hover Card, Badge, Kbd and Input OTP.
  - Source: [blocks](https://ui.shadcn.com/blocks); [charts](https://ui.shadcn.com/charts); [data-table](https://ui.shadcn.com/docs/components/data-table); [sidebar](https://ui.shadcn.com/docs/components/sidebar)

**HeroUI v3** [verified this session]
- v3.0.0 was released in March 2026. It is a ground-up rewrite built on React Aria Components and Tailwind CSS v4, with OKLCH colour variables, BEM modifiers and 75+ components. The docs have since reached patch 3.2.x. — [HeroUI v3.0.0 release](https://heroui.com/docs/react/releases/v3-0-0); [All releases](https://heroui.com/docs/react/releases); [InfoQ](https://infoq.com/news/2026/07/heroui-v3-rewrite)
- **HeroUI Native:** 37 components with shared tokens, built on **Uniwind** for Tailwind v4, Apache-2.0 licensed. — [HeroUI Native](https://heroui.com/native); [Native docs](https://heroui.com/docs/native/)

**ElevenLabs UI (voice)** [verified this session; the components page returned HTTP 429]
- It is an open-source shadcn-based component library and custom registry, with **Orb** (3D, Three.js, audio-reactive, agent-state visualisation), **Waveform** (canvas: recording, playback scrubbing, mic input), **Live Waveform**, messages and conversation components.
- Install with `npx shadcn@latest add https://ui.elevenlabs.io/r/orb.json`. One directory lists 28 components.
- Source: [ElevenLabs UI docs](https://ui.elevenlabs.io/docs); [launch blog](https://elevenlabs.io/blog/elevenlabs-ui); [21st.dev listing](https://21st.dev/@ElevenLabs/library/elevenlabs-ui); [21st.dev orb](https://21st.dev/@ElevenLabs-crawled/components/orb.md)

**LiveKit Agents UI (alternative voice visualisers)** [verified this session]
- Install as `npx shadcn@latest add @agents-ui/{name}` or `@agents-ui/all`.
- Visualisers: **AgentAudioVisualizerBar, Radial, Wave, Aura** (a WebGL shader) and a Grid variant. They are driven by `useAgent()` from `@livekit/components-react`.
- The marketing page instead uses the `@livekit/agents-ui-…` naming, so verify the name in the registry.
- Source: [Agents UI overview](https://docs.livekit.io/frontends/agents-ui/); [audio visualizers](https://docs.livekit.io/frontends/agents-ui/audio-visualizer); [Aura](https://docs.livekit.io/reference/components/shadcn/component/agent-audio-visualizer-aura/); [livekit.com/ui](https://livekit.com/ui)

**Other libraries** [docs URL, not re-fetched; confirm versions]
- **Motion** (formerly framer-motion; import from `motion/react`): layout animations, `AnimatePresence` and number springs. — [motion.dev docs](https://motion.dev/docs/react)
- **Magic UI:** shadcn-registry animation components:
  - Number Ticker, Animated Beam, Border Beam, Globe, Bento Grid, Marquee, Shimmer Button, Animated List and Dot Pattern;
  - **Animated List** suits a live incident feed.
  - Source: [magicui.design/docs](https://magicui.design/docs)
- **Aceternity UI:** Spotlight, Background Beams, Lamp, World Map (dotted map with arcs), Timeline, Sticky Scroll Reveal, Container Scroll Animation, Bento Grid and Hover Effect. — [ui.aceternity.com/components](https://ui.aceternity.com/components)
- **21st.dev:** a community registry that hosts mapcn and ElevenLabs UI among others. Install through `npx shadcn add` with 21st URLs. — [21st.dev mapcn](https://21st.dev/@mapcn/library/mapcn); [21st.dev ElevenLabs](https://21st.dev/@ElevenLabs/library/elevenlabs-ui)
- **Small utilities:**
  - **cmdk** — [GitHub pacocoursey/cmdk](https://github.com/pacocoursey/cmdk)
  - **sonner** — [sonner.emilkowal.ski](https://sonner.emilkowal.ski)
  - **vaul** — [vaul.emilkowal.ski](https://vaul.emilkowal.ski)
  - **react-resizable-panels** — [GitHub bvaughn](https://github.com/bvaughn/react-resizable-panels)
  - All four sit underneath shadcn's Command, Sonner, Drawer and Resizable components, so install them through shadcn rather than separately.
- **Tremor:** Tremor (now "Tremor Raw", copy-paste, Tailwind-based) overlaps with shadcn Charts. Pick one; prefer shadcn Charts for token consistency. — [tremor.so](https://tremor.so)

### Inferences
- **Mix:** shadcn (Base UI default, or Radix if a block needs it) + shadcn Charts + ElevenLabs UI Orb/Waveform + mapcn + Magic UI Number Ticker/Animated List + Motion. Every one of these is a shadcn registry that copies source and shares CSS variables, so a single theme switch themes them all.
- **Avoid mixing:**
  - HeroUI v3 (web) with shadcn in one app, because the token and primitive systems duplicate each other.
  - Tremor alongside shadcn Charts.
  - Aceternity's heavy effects (Spotlight, Beams, Lamp) inside operational screens. Motion in ops screens must stay under about 200 ms and functional; follow the `prefers-reduced-motion` guidance in the Motion docs.
- **Choosing a primitive base:**
  - Use **Base UI** as the base (the new default) unless a specific block exists only for Radix.
  - React Aria is attractive for accessibility. HeroUI uses it, but mixing it in adds complexity.
- **RescueGrid-specific shadcn mapping:**
  - **Human in the Loop** → dispatch-proposal approval and hospital-contact approval.
  - **Trace** → the live multi-agent activity panel (Location Agent ✓, Triage Agent running, Hospital Agent: "Hospital A declined 00:42", "Hospital B pending").
  - **Questionnaire** → the bystander triage questions (conscious? breathing? bleeding? trapped?).
  - **Chat components** → the transcript.
  - **Toast** → alerts.

### Gaps
- The detail page for "Human in the Loop" returned 404, so its exact component API is unknown. Read it with `npx shadcn view` or from the docs site before the build.
- Whether shadcn Charts now runs on Recharts v3 was not verified this session. Check `components/ui/chart.tsx` after install.
- Next.js 16 compatibility was not explicitly verified for each library. shadcn's `create` supports Next by default, so the risk is low.
- The exact current versions of Motion, Magic UI and Aceternity were not fetched.

---

## 2. Map UI patterns (ops, planning, public, hospital ETA)

### Takeaway
Two options:
- **mapcn**, a shadcn-style MapLibre component set, for quick markers, popups and routes in the ops, hospital and public views.
- **react-map-gl/maplibre + `@deck.gl/maplibre` `MapboxOverlay`/`MapLibreOverlay` in interleaved mode** for the heavy planning layers: TripsLayer ambulance trails, H3/Hexagon coverage, and isochrone polygons.

Use one dark basemap (CARTO Dark Matter in the demo, or OpenFreeMap "dark") so all surfaces look alike.

### Cited findings
- **mapcn** [verified this session]:
  - React map components on MapLibre GL in the shadcn copy-in style. Install with `npx shadcn@latest add https://mapcn.vercel.app/maps/map.json`, which brings in maplibre-gl.
  - It skips react-map-gl, so you own the map instance.
  - Its registry has 9 components (markers, popups, routes, controls).
  - The default demo uses keyless CARTO tiles; for production, check CARTO's terms.
  - Source: [mapcn docs](https://mapcn.vercel.app/docs); [README](https://cdn.jsdelivr.net/gh/anmolsaini16/mapcn@main/README.md); [21st.dev](https://21st.dev/@mapcn/library/mapcn)
- "shadcn map" (shadcn-map.vercel.app) is a different and less documented project. — [shadcn.io listing](https://www.shadcn.io/awesome/item/shadcn-map)
- **deck.gl + MapLibre** [verified this session]:
  - `@deck.gl/maplibre` is the recommended integration for MapLibre v4.5.1, v5 and v6.
  - Its overlay supports overlaid or interleaved rendering. Interleaved mode shares MapLibre's WebGL2 context, and `beforeId` places a deck layer below map labels.
  - With React, use `Map` + `useControl` from `react-map-gl/maplibre`.
  - Source: [deck.gl: Using with MapLibre](https://deck.gl/docs/developer-guide/base-maps/using-with-maplibre); [deck.gl maplibre API](https://deck.gl/docs/api-reference/maplibre/overview)
- **TripsLayer** renders animated vehicle paths from timestamped waypoints (`currentTime`, `trailLength`). — [TripsLayer API](https://deck.gl/docs/api-reference/geo-layers/trips-layer). One example draws it interleaved over MapLibre, but uses `@deck.gl/mapbox`; follow the official docs instead. — [MEOS.js deck.gl guide](https://mobilitydb.github.io/MEOS.js/guide/deckgl)
- **Other layers** [docs URL, not re-fetched]:
  - `H3HexagonLayer` / `HexagonLayer` / `HeatmapLayer` for crash density and coverage — [deck.gl layer catalog](https://deck.gl/docs/api-reference/layers)
  - `PathLayer` with per-segment colour for the green/amber/red corridor coverage
  - `IconLayer` for ambulances and hospitals
  - `ScatterplotLayer` with a pulsing radius for live incidents

### Inferences
- **Layout pattern (all map surfaces):**
  - A full-bleed map with floating translucent shadcn `Card`s (`bg-background/80 backdrop-blur`).
  - The left rail is the incident queue (ops) or the layer toggles (planning).
  - A right `Sheet`/`Resizable` panel holds the selected entity.
  - The bottom holds the timeline scrubber (planning what-if, and incident replay).
  - The top-left legend always shows **"REAL / SIMULATED"** badges per layer. The user requires this.
- **Ambulance animation:**
  - Ops: animate the marker along the OSRM route geometry with `requestAnimationFrame` and interpolation (TripsLayer `currentTime` driven by a Motion `useAnimationFrame`).
  - Planning: TripsLayer replays historical or simulated runs.
- **Coverage:**
  - Draw corridor segments as a `PathLayer`, coloured by travel time to the nearest suitable facility.
  - Draw isochrones (10/20/30 min, from Valhalla) as stacked translucent `GeoJsonLayer` polygons.
  - Use H3 hexes for demand.
- **Location confidence (ops):** draw a semi-transparent circle whose radius is the uncertainty. This mirrors Apple's "search radius" concept from the user's research. Also show a carriageway-direction chevron.

### Gaps
- The current OpenFreeMap or CARTO dark style URLs and terms were not fetched this session.
- A canonical TripsLayer + react-map-gl + interleaved example was not found.

---

## 3. Voice-agent UI (web SOS page, ops "live call" panel, mobile)

### Takeaway
Use the **ElevenLabs UI Orb** as the hero element of the voice screen, with **Live Waveform** under it for the mic level. Add a **live transcript** (shadcn Message/Bubble + Message Scroller), and beside it a **structured incident card** whose fields fill in one by one with Motion `layout` and the `shimmer` utility while they are pending. Each field shows a confidence chip and a "confirm" tick.

The voice runtime is Groq-backed rather than ElevenLabs/LiveKit hosted, so drive the Orb from a local `AnalyserNode` volume plus an agent-state enum (`listening | thinking | speaking`).

### Cited findings
- **ElevenLabs UI Orb:** audio reactivity plus agent-state visualisation. **Waveform/Live Waveform:** mic input and playback. — [ElevenLabs UI docs](https://ui.elevenlabs.io/docs); [blog](https://elevenlabs.io/blog/elevenlabs-ui) [verified this session]
- **LiveKit Agents UI:** Bar/Radial/Wave/Aura visualisers take `state` and `audioTrack` from hooks. Mirror the same state model even without LiveKit. — [LiveKit audio visualizer](https://docs.livekit.io/frontends/agents-ui/audio-visualizer) [verified this session]
- **shadcn chat primitives:** Message Scroller, Message, Bubble, Marker and Attachment, plus the `shimmer` and `scroll-fade` CSS utilities. — [InfoQ](https://infoq.com/news/2026/08/shadcn-conversational-primitives); [changelog](https://ui.shadcn.com/docs/changelog) [verified this session]
- **Trace** suits the visible "agents working in parallel" panel. — [changelog](https://ui.shadcn.com/docs/changelog)

### Inferences
- **Live-filling card fields:** Location (with confidence %), Victims, Conscious, Breathing, Bleeding, Trapped, Hazards, Caller role, Language.
- **Field states:** empty (dashed), `pending` (shimmer), `filled` (value animates in), `confirmed by caller` (tick), `conflict` (amber, from the Safety Agent).
- **Transcript:** keep one bilingual line per utterance (original Odia/Hindi plus an English gloss in muted text).
- Show a persistent **"Talk to a human / Call 112"** button on every voice screen. This is the fail-safe principle from the user's notes.

### Gaps
- The ElevenLabs Orb's exact props (e.g. `agentState`, `colors`, `getInputVolume`) could not be confirmed because the components page returned 429.

---

## 4. Command-centre (control-room) UX best practice

### Takeaway
Design for **situation awareness under time pressure**:
- one persistent map plus a priority-sorted queue;
- colour **and** shape/text for severity;
- **keyboard-first** operation (cmdk palette and single-key actions);
- an explicit **propose → approve/edit/reject** card for every AI action;
- an immutable timeline.

Research on dispatchers shows that colour-coding and sorting help target selection, and that technology interference causes loss of situation awareness and overload. Reduce, don't decorate.

### Cited findings
- A controlled experiment tested **colour-coding and sorting** as prioritisation aids for dispatchers under varying complexity and time pressure. — [McNab, Hess & Valacich 2011, AIS THCI](https://aisel.aisnet.org/thci/vol3/iss1/2/)
- EMS dispatchers build and maintain a **"mental picture"**, and awareness varies by incident type. — [Blandford & Wong 2004 (UCL)](https://discovery-pp.ucl.ac.uk/id/eprint/5158/1/5158.pdf)
- NG9-1-1 call-taking interface research names situation awareness and media flow as the core concerns, with prototypes tested on mock calls. — [Dash et al. 2022, Frontiers in Human Dynamics](https://www.frontiersin.org/articles/10.3389/fhumd.2022.670647)
- NIST interviewed 193 first responders. Technology interference causes **distraction, loss of situational awareness and cognitive overload**, and **location accuracy** is a top priority for communications staff. — [NIST SP 1286 pt.1](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.1286pt1.pdf)
- Product inspiration from Dribbble and Contra:
  - Callert dispatcher dashboard (ambulance/dispatch/map tags) — [Callert life-saving app concept](https://dribbble.com/shots/14459621-Callert-Life-saving-app-concept)
  - Polaris Mobility dispatch portal list view — [Dribbble](https://dribbble.com/shots/6347925-Polaris-Mobility-Dispatch-Portal-Ride-List)
  - "NEX CAD" computer-aided dispatch concept — [Contra](https://contra.com/p/EXsL2NXg-nex-cad-computer-aided-dispatch-platform-for-emergency-services)
  - A curated emergency collection — [Dribbble Emergency collection](https://dribbble.com/maisacarvalho/collections/7483922-Emergency)
  - A geospatial collection — [Dribbble Geospatial](https://dribbble.com/kevinsmithdesign/collections/7607650-Geospatial)
  - A dark "incidents" dashboard tag — [Dribbble incidents](https://dribbble.com/dinbin/tags/incidents)
  - All verified this session via search results; dark theming is not confirmed for each.

### Inferences (concrete ops layout: "RescueGrid Ops")
- **Three-column `ResizablePanelGroup`:**
  - **Left (320 px):** the incident queue as a shadcn `data-table` / virtualised list. Sort by severity → age; each row has a P1–P4 chip, an age timer that turns amber past the SLA, and a source icon (app auto-detect / SOS / bystander / 112).
  - **Centre:** the map.
  - **Right (420 px):** the incident detail tabs: Summary, Triage, Dispatch, Hospital, Timeline.
- **Top bar:** the KPI strip (Magic UI Number Ticker): open incidents, unacknowledged >60 s, ambulances available, hospitals accepting.
- **Approval card (Human-in-the-Loop):**
  - The proposal sentence ("Dispatch ALS-07 from Bhanjanagar CHC, ETA 14 min, 9.2 km"), followed by *why* (ranked alternatives in a collapsible), the data freshness, and the AI confidence.
  - Buttons: **Approve (A)**, **Edit (E)**, **Reject (R)**, with a required reason on reject.
  - The card never auto-approves. Approvals are logged with operator ID and timestamp.
- **Closed-loop status chips** on every outbound action: `sent → acknowledged → accepted / declined / timed-out`. A countdown ring shows the timeout.
- **Keyboard-first operation:**
  - `⌘K` palette (cmdk): "go to incident", "assign", "call hospital".
  - `J/K` move through the queue; `Enter` opens; `A/E/R` act on approvals.
  - `Kbd` hints are shown in the buttons.
- **Alerts:** a new P1 gets an audio chime, a row flash, and a sonner toast with an action. Never use modal pop-ups that steal focus mid-call.
- **Timeline/audit:** a vertical list in the Trace style. Every agent, human and system event carries an actor badge (AI / Human / System) and can be replayed on the map.

### Gaps
- Public UI documentation from RapidSOS, Carbyne, Hexagon or Motorola CommandCentral was not retrieved this session, so no specific screens are cited.

---

## 5. Mobile (React Native) libraries and emergency-app UX

### Takeaway
Two stack options:
- **Expo (SDK 55+) + Expo Router + HeroUI Native or react-native-reusables on Uniwind/Tailwind v4 + Reanimated 4 + @gorhom/bottom-sheet + expo-haptics + Lottie.** Uniwind is the lower-risk Tailwind-v4 engine right now, because NativeWind v5 is still RC and NativeWind v4 is the stable release.
- If you want shadcn parity across web and mobile, pick **react-native-reusables** (shadcn for RN). It supports both NativeWind and Uniwind.

### Cited findings
- **HeroUI Native:** 37 components on Uniwind (Tailwind v4), Apache-2.0. — [heroui.com/native](https://heroui.com/native) [verified this session]
- **react-native-reusables** supports Nativewind and Uniwind, and its CLI has a `doctor` command. — [GitHub](https://www.github.com/mrzachnugent/react-native-reusables); [freeCodeCamp handbook](https://freecodecamp.org/news/how-to-use-shadcn-ui-in-react-native-applications-full-handbook) [verified this session]
- **NativeWind:** v5 is in preview/RC (`nativewind@5.0.0-rc.0` + `react-native-css@3.1.0-rc.0`); v4 is the stable release. — [NativeWind v5 install](https://www.nativewind.dev/v5/getting-started/installation); [RC release](https://newreleases.io/project/npm/nativewind/release/5.0.0-rc.0)
- **gluestack-ui v5** was in alpha in March 2026. — [gluestack v5 alpha](https://gluestack.io/blogs/gluestack-ui-v5-alpha-release)
- **Reanimated 4:**
  - Stable. Adds CSS-compatible animations (transitions/keyframes).
  - **New Architecture only**; worklets moved to `react-native-worklets` (Babel plugin `react-native-worklets/plugin`).
  - 4.6.0 supports RN 0.87 with Worklets 0.12.x.
  - Source: [SWM blog](https://swmansion.com/blog/reanimated-4-stable-release-the-future-of-react-native-animations-ba68210c3713); [migration guide](https://docs.swmansion.com/react-native-reanimated/docs/guides/migration-from-3.x/); [4.6.0 changelog](https://swmansion.com/changelog/reanimated-4-6-0/)
- **Platform SOS references** [verified this session]:
  - Android Emergency SOS triggers on 5+ power presses. Settings let you choose a **5-second countdown** or a **touch-and-hold confirmation**.
  - It needs Android 12+ and does not work in Battery Saver or airplane mode.
  - Source: [Google Android Help](https://support.google.com/android/answer/9319337?hl=en-IN); [android.com Personal Safety](https://www.android.com/articles/personal-safety-app/)
- **Apple Crash Detection:**
  - Shows an alert and auto-calls emergency services with location if the user doesn't respond. Per the user's research, it shares coordinates and a search radius.
  - [docs URL, not re-fetched] The countdown length, about 20 s, is from training knowledge and needs confirming.
  - Source: [Apple Support: Crash Detection](https://support.apple.com/en-in/104959)
- **WCAG 2.2 targets:**
  - 2.5.8 Target Size (Minimum, AA) is 24×24 CSS px; 2.5.5 (Enhanced, AAA) is 44×44.
  - 2.5.7 requires a non-drag alternative to any dragging movement.
  - Source: [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum); [What's new in WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **Other libraries** [docs URL, not re-fetched]:
  - @gorhom/bottom-sheet — [docs](https://gorhom.dev/react-native-bottom-sheet/)
  - expo-haptics — [docs](https://docs.expo.dev/versions/latest/sdk/haptics/)
  - lottie-react-native — [docs](https://docs.expo.dev/versions/latest/sdk/lottie/)
  - Expo Router — [docs](https://docs.expo.dev/router/introduction/)
  - react-native-skia — [shopify.github.io/react-native-skia](https://shopify.github.io/react-native-skia/)

### Inferences (mobile screens)
- **Ride mode home:**
  - One giant SOS button (≥ 160 dp; well above WCAG AAA 44 px, for gloves) with **press-and-hold 2 s to confirm**. The hold progress ring is drawn with Skia or a Reanimated CSS animation, with a haptic tick each 0.5 s.
  - The hold mirrors Android's touch-and-hold option.
  - Provide a non-drag tap alternative (2.5.7): tapping opens a confirm sheet with one large "Send SOS" button.
- **Crash-detected screen:**
  - Full-screen red, with a huge countdown (e.g. 30 s → 0) and continuous vibration plus a TTS prompt in the chosen language.
  - The **"I'm OK" cancel button fills the lower half of the screen** (thumb zone, glove-friendly). "Send help now" sits above it.
  - This follows the Android 5 s countdown and Apple's Crash Detection auto-call model, stretched for helmeted riders.
- **Low literacy and multilingual:**
  - Icon + colour + single word.
  - Odia/Hindi/English language picker as flags/script glyphs (ଓଡ଼ିଆ / हिंदी / EN).
  - Voice-first prompts.
  - Test that text in Noto Sans Oriya doesn't clip (conjuncts are taller); the line-height rule is under §7.
- **Offline state:**
  - A persistent amber banner: "No internet — SOS will be sent by SMS / call 112".
  - A queue chip showing pending alerts.
  - A `@gorhom/bottom-sheet` shows the live status after SOS (ambulance assigned / hospital confirmed), and it only shows operator-confirmed states.
- **Bystander mode:** the same Questionnaire flow as the web: big yes/no buttons, one question per screen, and the "do not move the injured person" card always visible.

### Gaps
- Expo SDK 55/57 compatibility with HeroUI Native and Uniwind was not confirmed from official docs. The NativeWind RC guide targets Expo 57.0.22.
- Mobbin URLs were not retrieved, because Mobbin requires login.

---

## 6. Dribbble/Behance and product inspiration (by surface)

### Takeaway
A few relevant Dribbble shots and collections were verified via search. Gather more by searching Dribbble directly ("ambulance dispatch dark", "hospital ER board", "SOS app") in the user's browser.

### Cited findings
- **Dispatch/ambulance:**
  - [Callert life-saving app concept](https://dribbble.com/shots/14459621-Callert-Life-saving-app-concept)
  - [Polaris Mobility Dispatch Portal](https://dribbble.com/shots/6347925-Polaris-Mobility-Dispatch-Portal-Ride-List)
  - [NEX CAD on Contra](https://contra.com/p/EXsL2NXg-nex-cad-computer-aided-dispatch-platform-for-emergency-services)
- **SOS mobile:**
  - [Dribbble "sos" tag (Akshit Gupta)](https://dribbble.com/Akshit_Gupta/tags/sos)
  - [Emergency collection](https://dribbble.com/maisacarvalho/collections/7483922-Emergency)
- **Map-heavy dashboards:**
  - [Geospatial collection](https://dribbble.com/kevinsmithdesign/collections/7607650-Geospatial)
  - [Map collection (Ercevic)](https://dribbble.com/Ercevic/collections/4354999-Map)
  - [UI Dashboards bucket](https://dribbble.com/artpagsuyoin/buckets/237840-UI-Dashboards)
- **Voice-agent visual language:**
  - [ElevenLabs UI](https://ui.elevenlabs.io/docs)
  - [LiveKit Agents UI](https://livekit.com/products/agents-ui)
- **Platform SOS flows:**
  - [Android Emergency SOS](https://support.google.com/android/answer/9319337?hl=en-IN)
  - [Apple Crash Detection](https://support.apple.com/en-in/104959)

### Gaps
- No hospital ER intake board shot was verified.
- No Behance projects were verified.
- The dark theme of each listed shot is not confirmed.

---

## 7. Typography, colour tokens and severity semantics

### Takeaway
- **Fonts:** Geist Sans (UI) + Geist Mono (timers, IDs, coordinates, km markers) on web. Noto Sans Oriya and Noto Sans Devanagari as script fallbacks on web and mobile.
- **Base colours:** shadcn's neutral OKLCH variables.
- **Severity:** a colour-blind-safe scale that *always* pairs colour with a shape and a label.
- **Dark mode** is the default for ops and planning; **light mode** is the default for the public SOS page and the hospital portal (bright ED environments).

### Cited findings
- HeroUI v3 and shadcn on Tailwind v4 both use CSS-variable OKLCH colour tokens. — [HeroUI v3 release](https://heroui.com/docs/react/releases/v3-0-0); [shadcn theming](https://ui.shadcn.com/docs/theming) (shadcn link: docs URL, not re-fetched)
- Fonts [docs URL, not re-fetched]:
  - [Geist font (Vercel)](https://vercel.com/font)
  - [Noto Sans Oriya on Google Fonts](https://fonts.google.com/noto/specimen/Noto+Sans+Oriya)
  - [Noto Sans Devanagari](https://fonts.google.com/noto/specimen/Noto+Sans+Devanagari)
  - [IBM Plex](https://www.ibm.com/plex/), an alternative with good Devanagari coverage
- The Okabe–Ito colour-blind-safe palette: orange #E69F00, sky blue #56B4E9, bluish green #009E73, yellow #F0E442, blue #0072B2, vermillion #D55E00, reddish purple #CC79A7, black. — [Okabe & Ito, "Color Universal Design"](https://jfly.uni-koeln.de/color/) [docs URL, not re-fetched]
- Colour-coding helps dispatcher prioritisation. — [McNab et al. 2011](https://aisel.aisnet.org/thci/vol3/iss1/2/)

### Inferences (proposed tokens, to validate with a contrast checker)
- **Severity scale** (dark-mode values, pairing a shape with the colour):

  | Level | Colour | Shape / label |
  |---|---|---|
  | P1 Critical | vermillion `#D55E00` (bg tint `oklch(0.35 0.12 40)`) | filled ◆ + "P1" |
  | P2 Serious | orange `#E69F00` | ▲ + "P2" |
  | P3 Minor | yellow `#F0E442` (text dark) | ● + "P3" |
  | P4 / Info | sky blue `#56B4E9` | ○ + "P4" |

- **Status colours** (separate from severity, so they never collide):

  | Status | Colour |
  |---|---|
  | Confirmed/accepted | bluish green `#009E73` |
  | Pending | neutral with a shimmer |
  | Declined/timed-out | reddish purple `#CC79A7` with ✕ |
  | Simulated-data badge | dashed outline + "SIM" |

- **Coverage map:** use a sequential, colour-blind-safe ramp rather than pure red/green: bluish green ≤10 min → yellow ≤20 → orange ≤30 → vermillion >30. Always label minutes on hover.
- **Type scale:**
  - Ops body 14 px, data tables 13 px with tabular numbers (`font-variant-numeric: tabular-nums`).
  - Mobile emergency screens ≥ 20 sp body and 48–72 sp countdown.
  - Odia line-height ≥ 1.6.
- Check every foreground/background pair against WCAG AA 4.5:1 (normal text). Yellow chips need dark text.

### Gaps
- The Okabe–Ito values come from the cited original source, but that page was not re-fetched this session.
- The proposed OKLCH tints are design suggestions, not sourced.

---

## 8. Landing / "story" page for judges

### Takeaway
One scroll-told page that opens with **novelty** (the guideline says to start with novelty):
- Aceternity Spotlight hero ("The golden hour is lost in hand-offs");
- Magic UI Number Ticker stats (MoRTH 2025: 1,84,769 deaths; 47.7% two-wheelers);
- an Aceternity World Map or Magic UI Animated Beam showing the "victim → control room → ambulance → hospital" closed loop;
- Sticky Scroll Reveal walking through the 12-step demo;
- an embedded live map.

### Cited findings
- **Magic UI:** Number Ticker, Animated Beam, Bento Grid, Globe, Animated List. — [magicui.design/docs](https://magicui.design/docs) [docs URL, not re-fetched]
- **Aceternity UI:** Spotlight, World Map, Timeline, Sticky Scroll Reveal, Container Scroll Animation. — [ui.aceternity.com/components](https://ui.aceternity.com/components) [docs URL, not re-fetched]
- The statistics come from the user's MoRTH research summary (see `00_user_research_and_decisions.md`) and must be re-verified against the MoRTH report before use.

### Inferences
- Build it as a route (`/story`) in the same Next.js app, reusing the tokens, so it doubles as the opening of the 2-minute video.

### Gaps
- The current component names on Aceternity and Magic UI were not re-fetched this session.

---

## Cross-surface component map (summary)

| Surface | Base | Key components |
|---|---|---|
| Rider app (RN) | Expo Router + HeroUI Native **or** react-native-reusables (Uniwind) | Hold-to-confirm SOS (Skia/Reanimated 4), crash countdown, @gorhom/bottom-sheet status, expo-haptics, Lottie success/ambulance, offline banner, voice Orb (RN port or Skia waveform) |
| Public SOS web | Next.js + shadcn (light) | ElevenLabs Orb + Live Waveform, Message/Bubble transcript, Questionnaire triage, live-filling incident Card, mapcn pin-drop, "Call 112" fixed button |
| Ops dashboard | shadcn (dark), Resizable, Sidebar | data-table queue, mapcn/deck.gl map, Human-in-the-Loop approval cards, Trace agent panel, Sonner/Toast alerts, cmdk palette, Kbd, Number Ticker KPIs, timeline |
| Hospital portal | shadcn (light) | Incoming-patient Card with Accept/Decline/Clarify, ETA countdown, mini mapcn route, capability toggles (ICU/OT/CT), handover checklist, audio chime |
| Planning dashboard | shadcn (dark) + react-map-gl + deck.gl | PathLayer coverage, H3/Hexagon demand, isochrones, TripsLayer replay, fleet-size Slider, A/B compare (Resizable split), shadcn Charts, chat-style planning assistant (Message components) |
