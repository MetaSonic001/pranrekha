import type { IncidentFields, Priority, TraumaLevel } from "./types";

/**
 * Deterministic triage support rules (PoC protocol inspired by START/SALT
 * and WHO Basic Emergency Care ABCDE ordering). This is NOT a medical device;
 * a real deployment requires a protocol approved by the state EMS medical
 * authority. The LLM never sets priority: only these rules do.
 */
export interface TriageResult {
  priority: Priority;
  rules: string[]; // human-readable fired rules, shown in UI
  needs_als: boolean;
  needs_fire: boolean;
  needs_police: boolean;
  mass_casualty: boolean;
  min_trauma_level: TraumaLevel; // lower number = higher capability (1 best). 0 = any facility
  needs_neurosurgery: boolean;
  missing: string[]; // critical fields still unknown
}

const rank: Record<Priority, number> = { P1: 1, P2: 2, P3: 3, P4: 4 };
const worse = (a: Priority, b: Priority): Priority => (rank[a] <= rank[b] ? a : b);

export function triage(f: IncidentFields): TriageResult {
  const rules: string[] = [];
  let p: Priority = "P3";
  let needsAls = false;
  let needsFire = false;
  let neuro = false;
  const missing: string[] = [];

  if (!f.location || (f.location.lat === undefined && !f.location.text && !f.location.landmark)) missing.push("location");
  if (f.conscious === undefined || f.conscious === "unknown") missing.push("conscious");
  if (f.breathing === undefined || f.breathing === "unknown") missing.push("breathing");
  if (f.victims === undefined) missing.push("victims");

  if (f.breathing === "no") {
    p = worse(p, "P1");
    needsAls = true;
    rules.push("Not breathing normally → P1, ALS");
  }
  if (f.conscious === "no") {
    p = worse(p, "P1");
    needsAls = true;
    neuro = true;
    rules.push("Unconscious → P1, ALS, neuro-capable destination");
  }
  if (f.severe_bleeding === "yes") {
    p = worse(p, "P1");
    needsAls = true;
    rules.push("Severe bleeding → P1, ALS");
  }
  if (f.head_injury === "yes") {
    p = worse(p, "P2");
    neuro = true;
    rules.push("Head injury → at least P2, neuro-capable destination");
  }
  if (f.trapped === "yes") {
    p = worse(p, "P2");
    needsFire = true;
    rules.push("Trapped → at least P2, fire & rescue");
  }
  if (f.fire_hazard === "yes") {
    p = worse(p, "P1");
    needsFire = true;
    rules.push("Fire hazard → P1, fire service");
  }
  const victims = f.victims ?? 1;
  const mci = victims >= 3;
  if (mci) {
    p = worse(p, "P2");
    needsAls = true;
    rules.push(`${victims} victims → mass-casualty flag, at least P2`);
  }
  // Unknown critical signs: never assume minor. Default to P2 until confirmed.
  if (p === "P3" && (f.conscious === undefined || f.conscious === "unknown" || f.breathing === undefined || f.breathing === "unknown")) {
    p = "P2";
    rules.push("Consciousness/breathing not yet confirmed → provisional P2");
  }
  if (p === "P3" && f.conscious === "yes" && f.breathing === "yes" && f.severe_bleeding !== "yes") {
    rules.push("Conscious and breathing, no severe bleeding → P3");
  }
  if (f.vehicle_type === "two_wheeler" && rank[p] > 1) {
    rules.push("Two-wheeler crash: high-energy mechanism, monitor for deterioration");
  }

  const minTrauma: TraumaLevel = p === "P1" ? 2 : p === "P2" ? 3 : 0;
  return {
    priority: p,
    rules,
    needs_als: needsAls,
    needs_fire: needsFire,
    needs_police: true, // every road crash is a police (MLC) case in India
    mass_casualty: mci,
    min_trauma_level: minTrauma,
    needs_neurosurgery: neuro && p !== "P3",
    missing,
  };
}
