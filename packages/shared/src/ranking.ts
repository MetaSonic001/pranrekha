import type { AmbulanceCandidate, HospitalCandidate } from "./types";
import type { TriageResult } from "./triage";

export interface Ranked<T> {
  item: T;
  score: number; // lower is better (effective minutes)
  eligible: boolean;
  reasons: string[];
}

/**
 * Rank receiving hospitals: capability first, then empanelment, then travel time.
 * Odisha rule (Dec 2026): 108 cannot transfer after stabilisation, so the first
 * destination must be able to give definitive care for the triage need.
 */
export function rankHospitals(cands: HospitalCandidate[], t: TriageResult): Ranked<HospitalCandidate>[] {
  return cands
    .map((h) => {
      const reasons: string[] = [];
      let eligible = true;
      const cap = h.capability;
      if (h.eta_min === null) {
        eligible = false;
        reasons.push("No road route");
      }
      if (t.min_trauma_level > 0) {
        if (cap.trauma_level === 0 || cap.trauma_level > t.min_trauma_level) {
          eligible = false;
          reasons.push(`Needs trauma level ≤${t.min_trauma_level}; has ${cap.trauma_level === 0 ? "stabilise-only" : "L" + cap.trauma_level}`);
        } else reasons.push(`Trauma L${cap.trauma_level} meets need`);
      }
      if (t.needs_neurosurgery && !cap.neurosurgery) {
        eligible = false;
        reasons.push("No neurosurgery for suspected head injury");
      }
      if (!cap.emergency_24x7) {
        eligible = false;
        reasons.push("No 24×7 emergency");
      }
      if (!h.accepting) reasons.push("Last status: not accepting (will still be asked if nothing else)");
      let score = h.eta_min ?? 999;
      if (!h.empanelled) {
        score += 15;
        reasons.push("Not PM-RAHAT/empanelled (+15 min penalty)");
      } else reasons.push("Empanelled for cashless treatment");
      if (!h.accepting) score += 30;
      if (t.priority === "P1" && cap.icu_beds > 0) reasons.push(`${cap.icu_beds} ICU beds (SIM)`);
      if (t.priority === "P1" && cap.icu_beds === 0) score += 20;
      reasons.push(`ETA ${h.eta_min ?? "?"} min`);
      return { item: h, score: Math.round(score * 10) / 10, eligible, reasons };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || a.score - b.score);
}

/** Rank ambulances: availability, then capability match, then ETA. */
export function rankAmbulances(cands: AmbulanceCandidate[], t: TriageResult): Ranked<AmbulanceCandidate>[] {
  return cands
    .map((a) => {
      const reasons: string[] = [];
      let eligible = a.status === "available" && a.eta_min !== null && a.type !== "FIRST_RESPONDER";
      if (a.status !== "available") reasons.push(`Status ${a.status}`);
      let score = a.eta_min ?? 999;
      if (t.needs_als && a.type === "BLS") {
        score += 10;
        reasons.push("BLS for ALS need (+10 min penalty)");
      } else if (t.needs_als && a.type === "ALS") reasons.push("ALS matches need");
      else reasons.push(`${a.type} suitable`);
      if (a.type === "NHAI_1033") reasons.push("NHAI highway ambulance");
      reasons.push(`ETA ${a.eta_min ?? "?"} min, ${a.distance_km ?? "?"} km`);
      if (a.eta_min === null) eligible = false;
      return { item: a, score: Math.round(score * 10) / 10, eligible, reasons };
    })
    .sort((x, y) => Number(y.eligible) - Number(x.eligible) || x.score - y.score);
}

/** Nearest trained first responders (patrol, Rakshak volunteers) — informed in parallel. */
export function nearestResponders(cands: AmbulanceCandidate[], max = 2): AmbulanceCandidate[] {
  return cands
    .filter((c) => c.type === "FIRST_RESPONDER" && c.status === "available" && c.eta_min !== null)
    .sort((a, b) => (a.eta_min ?? 0) - (b.eta_min ?? 0))
    .slice(0, max);
}
