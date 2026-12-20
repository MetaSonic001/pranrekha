/**
 * Crash-detector evaluation on SYNTHETIC logs (honest baseline; real ride logs are pilot work).
 * Each base log from syntheticLog() is perturbed: amplitude ×0.75–1.3, sensor noise σ up to 0.35 g,
 * GPS speed jitter ±20%, 10% of runs with GPS missing, sample rate 25/50/100 Hz.
 *   npm run eval:detector  → prints a table and writes reports/detector-eval.json
 */
import { CrashDetector, syntheticLog, type Sample } from "@pranrekha/shared";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

const KINDS = ["crash", "drop_while_walking", "pothole", "hard_brake"] as const;
const N = Number(process.env.N ?? 300);

type Profile = "realistic" | "stress";
/** realistic: sensor noise ≤0.05 g at rest, extra road vibration ≤0.3 g only while moving.
 *  stress: ≤0.35 g noise everywhere (e.g. phone picked up / handled after the crash). */
function perturb(log: Sample[], profile: Profile): Sample[] {
  const amp = 0.75 + rnd() * 0.55;
  const restSigma = profile === "stress" ? rnd() * 0.35 : rnd() * 0.05;
  const moveSigma = rnd() * 0.3;
  const sp = 0.8 + rnd() * 0.4;
  const noGps = rnd() < 0.1;
  return log.map((s) => {
    const sigma = (s.speedKmh ?? 0) > 5 ? Math.max(restSigma, moveSigma) : restSigma;
    return {
    t: s.t,
    ax: s.ax * amp + gauss() * sigma,
    ay: s.ay * amp + gauss() * sigma,
    az: s.az * (Math.abs(s.az) > 1.5 ? amp : 1) + gauss() * sigma,
    speedKmh: noGps ? null : s.speedKmh == null ? null : Math.max(0, s.speedKmh * sp),
    };
  });
}

function evaluate(profile: Profile) {
  seed = 42;
const rows: Record<string, { runs: number; alerts: number; latencies: number[] }> = {};
for (const kind of KINDS) {
  rows[kind] = { runs: 0, alerts: 0, latencies: [] };
  for (let i = 0; i < N; i++) {
    const hz = [25, 50, 100][i % 3]!;
    const log = perturb(syntheticLog(kind, hz), profile);
    const d = new CrashDetector();
    const impactT = log.find((s) => Math.sqrt(s.ax ** 2 + s.ay ** 2 + s.az ** 2) > 3)?.t ?? 0;
    let hit: number | null = null;
    for (const s of log) {
      if (d.push(s).some((e) => e.type === "crash_suspected")) {
        hit = s.t;
        break;
      }
    }
    rows[kind]!.runs++;
    if (hit != null) {
      rows[kind]!.alerts++;
      rows[kind]!.latencies.push(hit - impactT);
    }
  }
}

const tp = rows.crash!.alerts;
const fn = rows.crash!.runs - tp;
const fp = KINDS.filter((k) => k !== "crash").reduce((a, k) => a + rows[k]!.alerts, 0);
const negatives = KINDS.filter((k) => k !== "crash").reduce((a, k) => a + rows[k]!.runs, 0);
const lat = rows.crash!.latencies.sort((a, b) => a - b);
const pct = (p: number) => lat[Math.min(lat.length - 1, Math.floor(p * lat.length))] ?? null;
const result = {
  profile,
  per_kind: Object.fromEntries(KINDS.map((k) => [k, { runs: rows[k]!.runs, alerts: rows[k]!.alerts }])),
  recall: tp / (tp + fn),
  precision: tp / Math.max(1, tp + fp),
  false_alert_rate: fp / negatives,
  detection_latency_s: { p50: pct(0.5), p95: pct(0.95) },
};
console.log(`\n== ${profile} ==`);
console.table(Object.fromEntries(KINDS.map((k) => [k, { runs: rows[k]!.runs, alerts: rows[k]!.alerts, rate: (rows[k]!.alerts / rows[k]!.runs).toFixed(3) }])));
console.log(JSON.stringify(result));
return result;
}

const all = { note: "SYNTHETIC perturbed logs only — not a field result", n_per_kind: N, realistic: evaluate("realistic"), stress: evaluate("stress") };
const out = resolve(import.meta.dirname, "../reports/detector-eval.json");
mkdirSync(resolve(out, ".."), { recursive: true });
writeFileSync(out, JSON.stringify(all, null, 2));
