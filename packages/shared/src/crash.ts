/**
 * Two-wheeler crash detector for phone IMU + GPS, in plain TypeScript.
 *
 * Pipeline (after WreckWatch, ACM 2011 and published crash-detection patents):
 *  1. ARM: GPS speed >= armSpeedKmh within the last armWindowS seconds
 *     (vehicle in motion — ignores drops while walking).
 *  2. IMPACT: acceleration magnitude >= impactG in >= 3 of 5 consecutive samples
 *     (a dropped phone peaks around 2–3 g; hard braking stays well below 4 g).
 *  3. SPEED DROP: within dropWindowS after impact, speed falls below stopSpeedKmh
 *     (or GPS unavailable → skip, rely on stillness).
 *  4. STILLNESS: in the stillWindowS after the drop, std-dev of |a| < stillStdG
 *     (rider/phone lying still).
 * Output CRASH_SUSPECTED → app shows countdown; never auto-escalates silently.
 */
export interface Sample {
  t: number; // seconds
  ax: number; // g, including gravity
  ay: number;
  az: number;
  speedKmh?: number | null;
}

export interface DetectorConfig {
  armSpeedKmh: number;
  armWindowS: number;
  impactG: number;
  dropWindowS: number;
  stopSpeedKmh: number;
  stillWindowS: number;
  stillStdG: number;
  stillDeadlineS: number;
}

export const DEFAULT_DETECTOR: DetectorConfig = {
  armSpeedKmh: 15,
  armWindowS: 10,
  impactG: 4,
  dropWindowS: 6,
  stopSpeedKmh: 5,
  stillWindowS: 3,
  stillStdG: 0.15,
  stillDeadlineS: 15,
};

export type DetectorEvent =
  | { type: "armed"; t: number }
  | { type: "impact"; t: number; peakG: number }
  | { type: "crash_suspected"; t: number; peakG: number; speedBeforeKmh: number | null; confidence: number }
  | { type: "impact_dismissed"; t: number; reason: string };

export function magnitude(s: Sample): number {
  return Math.sqrt(s.ax * s.ax + s.ay * s.ay + s.az * s.az);
}

function std(xs: number[]): number {
  if (xs.length === 0) return Infinity;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
}

export class CrashDetector {
  private cfg: DetectorConfig;
  private lastMovingT = -Infinity;
  private lastSpeed: number | null = null;
  private speedBeforeImpact: number | null = null;
  private window: number[] = [];
  private impact: { t: number; peak: number } | null = null;
  private dropT: number | null = null;
  private still: { t: number; m: number }[] = [];
  private armedEmitted = false;

  constructor(cfg: Partial<DetectorConfig> = {}) {
    this.cfg = { ...DEFAULT_DETECTOR, ...cfg };
  }

  reset(): void {
    this.impact = null;
    this.dropT = null;
    this.still = [];
    this.window = [];
  }

  /** Feed one sample; returns any events produced. */
  push(s: Sample): DetectorEvent[] {
    const out: DetectorEvent[] = [];
    const c = this.cfg;
    const m = magnitude(s);
    if (s.speedKmh != null) {
      this.lastSpeed = s.speedKmh;
      if (s.speedKmh >= c.armSpeedKmh) {
        this.lastMovingT = s.t;
        if (!this.armedEmitted) {
          this.armedEmitted = true;
          out.push({ type: "armed", t: s.t });
        }
      }
    }
    const armed = s.t - this.lastMovingT <= c.armWindowS;

    if (!this.impact) {
      this.window.push(m);
      if (this.window.length > 5) this.window.shift();
      const hits = this.window.filter((x) => x >= c.impactG).length;
      if (hits >= 3) {
        const peak = Math.max(...this.window);
        if (armed) {
          this.impact = { t: s.t, peak };
          this.speedBeforeImpact = this.lastSpeed;
          out.push({ type: "impact", t: s.t, peakG: round(peak) });
        } else {
          out.push({ type: "impact_dismissed", t: s.t, reason: "not armed (vehicle not moving)" });
        }
        this.window = [];
      }
      return out;
    }

    // Post-impact
    const since = s.t - this.impact.t;
    if (this.dropT === null) {
      const gpsMissing = s.speedKmh == null;
      if (gpsMissing || (s.speedKmh ?? 99) < c.stopSpeedKmh) this.dropT = s.t;
      else if (since > c.dropWindowS) {
        out.push({ type: "impact_dismissed", t: s.t, reason: "kept moving after impact (pothole/bump?)" });
        this.reset();
      }
      return out;
    }
    this.still.push({ t: s.t, m });
    this.still = this.still.filter((x) => s.t - x.t <= c.stillWindowS);
    const covered = this.still.length > 2 && s.t - this.still[0]!.t >= c.stillWindowS * 0.9;
    if (covered && std(this.still.map((x) => x.m)) < c.stillStdG) {
      const peak = this.impact.peak;
      const conf = Math.min(
        0.99,
        0.5 + Math.min(0.3, (peak - c.impactG) * 0.05) + ((this.speedBeforeImpact ?? 0) >= 25 ? 0.15 : 0.05),
      );
      out.push({
        type: "crash_suspected",
        t: s.t,
        peakG: round(peak),
        speedBeforeKmh: this.speedBeforeImpact,
        confidence: round(conf),
      });
      this.reset();
      return out;
    }
    if (since > c.stillDeadlineS) {
      out.push({ type: "impact_dismissed", t: s.t, reason: "no stillness after impact (rider moving normally)" });
      this.reset();
    }
    return out;
  }
}

const round = (x: number) => Math.round(x * 100) / 100;

/** Run a whole recorded/synthetic log through a fresh detector. */
export function runLog(samples: Sample[], cfg?: Partial<DetectorConfig>): DetectorEvent[] {
  const d = new CrashDetector(cfg);
  return samples.flatMap((s) => d.push(s));
}

/** Synthetic sensor logs for tests and the app's demo/replay mode (clearly synthetic). */
export function syntheticLog(kind: "crash" | "drop_while_walking" | "pothole" | "hard_brake", hz = 50): Sample[] {
  const out: Sample[] = [];
  const dt = 1 / hz;
  let t = 0;
  const noise = (k: number) => (Math.sin(t * 37.1) + Math.cos(t * 53.3)) * k;
  const ride = (secs: number, speed: number, vib = 0.15) => {
    for (let i = 0; i < secs * hz; i++, t += dt) out.push({ t, ax: noise(vib), ay: noise(vib), az: 1 + noise(vib), speedKmh: speed });
  };
  const spike = (g: number, n: number, speed: number | null) => {
    for (let i = 0; i < n; i++, t += dt) out.push({ t, ax: g * 0.6, ay: g * 0.5, az: g * 0.62, speedKmh: speed });
  };
  const lie = (secs: number, speed: number | null) => {
    for (let i = 0; i < secs * hz; i++, t += dt) out.push({ t, ax: 0.02, ay: 0.01, az: 0.99 + noise(0.01), speedKmh: speed });
  };
  switch (kind) {
    case "crash":
      ride(8, 42);
      spike(6.5, 6, 30);
      lie(1, 3);
      lie(5, 0);
      break;
    case "drop_while_walking":
      ride(8, 4, 0.3);
      spike(5, 4, 3);
      lie(5, 0);
      break;
    case "pothole":
      ride(8, 40, 0.3);
      spike(4.6, 4, 38);
      ride(10, 38, 0.3);
      break;
    case "hard_brake":
      ride(6, 50);
      for (let i = 0; i < 2 * hz; i++, t += dt) out.push({ t, ax: 0.8, ay: 0.1, az: 1, speedKmh: 50 - i });
      ride(10, 0, 0.4);
      break;
  }
  return out;
}
