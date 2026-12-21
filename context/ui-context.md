# UI Context

## Libraries
- **Web:** shadcn/ui on Tailwind v4 is the base. Supporting libraries: lucide icons, motion, sonner, cmdk, react-resizable-panels, recharts, maplibre-gl with react-map-gl.
- **Voice call UI:** a custom audio-reactive orb in the ElevenLabs/LiveKit agents-ui visual style.
- **Landing page only:** Aceternity/Magic UI-style effects. They are kept off the operations screens.
- **Mobile:** Expo, React Native core components plus Reanimated, styled with tokens that mirror the web tokens.

## Themes
- Set per area by `lib/theme.ts`, which saves each choice in `pr.theme.<area>`:
  - **ops** (`/control`, `/planning`, `/analytics`): dark by default.
  - **field** (`/hospital`, `/crew`): light by default.
  - **public** (`/`, `/sos`, `/track`): always light.
- Dark-mode chart colours are their own validated steps (`--chart-1..5` in `.dark`). They are not the light hexes reused.
- Layout: grid columns use `minmax(0,1fr)` and the shadcn ScrollArea viewport child is forced to block, so long text truncates instead of widening a pane.

## Tokens
- **Brand line:** saffron-coral `#FF6B35` (the PranRekha "life line"). Teal `#14B8A6` means "help on the way".
- **Severity** (Okabe–Ito, colour-blind safe, always shown with a shape and label):

| Priority | Colour | Shape |
|---|---|---|
| P1 | `#D55E00` | ◆ |
| P2 | `#E69F00` | ▲ |
| P3 | `#F0E442` (dark text) | ● |
| P4 | `#56B4E9` | ○ |

- **Status:**
  - accepted/confirmed: `#009E73`
  - pending: neutral with a shimmer
  - declined/timed-out: `#CC79A7` with ✕
  - SIM: dashed outline badge
- **Coverage ramp:** ≤10 min `#009E73` → ≤20 `#F0E442` → ≤30 `#E69F00` → >30 `#D55E00`.
- **Fonts:** Geist Sans and Geist Mono (for IDs, timers, coordinates), with Noto Sans Devanagari and Noto Sans Oriya fallbacks. Odia line-height must be at least 1.6.
- **Radius:** 0.75rem for cards and 9999px for chips. Use tabular numbers for all timers.

## Patterns
- **Control room:** three resizable panels (queue | map | detail) and a KPI strip.
  - Keyboard: J/K to move through the queue, Enter to open, A/E/R to approve/edit/reject, ⌘K for the command palette.
  - Approval cards show the reason, the ranked alternatives and data freshness.
  - Closed-loop status chips show sent → ack → accepted/declined/timed-out with a countdown ring.
  - No modals during a call. Use toasts.
- **SOS:** a hold-to-confirm button (≥160 px) with a tap alternative, and one question per screen with big yes/no buttons. The "Do not move the injured person" card is always visible. The offline banner offers SMS and 112.
- **Inspiration:** Callert dispatcher concept, Polaris dispatch portal, NEX CAD, Dribbble Emergency/Geospatial collections, ElevenLabs UI orb, Android Emergency SOS countdown.
