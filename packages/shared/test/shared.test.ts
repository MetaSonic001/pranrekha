import { describe, expect, it } from "vitest";
import {
  allowedClaims,
  decodeRg1,
  encodeRg1,
  fieldsFromFlags,
  flagsFromFields,
  isGsm7,
  rankAmbulances,
  rankHospitals,
  runLog,
  syntheticLog,
  triage,
  ulid,
  unconfirmedClaims,
  type HospitalCandidate,
  type AmbulanceCandidate,
} from "../src";

describe("triage rules", () => {
  it("unconscious → P1 with ALS and neuro", () => {
    const r = triage({ conscious: "no", breathing: "yes", victims: 1 });
    expect(r.priority).toBe("P1");
    expect(r.needs_als).toBe(true);
    expect(r.needs_neurosurgery).toBe(true);
  });
  it("unknown vitals never default to minor", () => {
    expect(triage({}).priority).toBe("P2");
    expect(triage({}).missing).toContain("location");
  });
  it("conscious, breathing, no bleeding → P3", () => {
    const r = triage({ conscious: "yes", breathing: "yes", severe_bleeding: "no", victims: 1, location: { lat: 19.3, lng: 84.8 } });
    expect(r.priority).toBe("P3");
    expect(r.missing).toHaveLength(0);
  });
  it("three victims → mass casualty", () => {
    const r = triage({ conscious: "yes", breathing: "yes", victims: 3 });
    expect(r.mass_casualty).toBe(true);
    expect(r.priority).toBe("P2");
  });
  it("trapped needs fire service", () => {
    expect(triage({ trapped: "yes", conscious: "yes", breathing: "yes" }).needs_fire).toBe(true);
  });
});

const cap = (lvl: 0 | 1 | 2 | 3, neuro = false) => ({
  trauma_level: lvl,
  emergency_24x7: lvl !== 0,
  icu_beds: lvl === 1 ? 20 : 2,
  neurosurgery: neuro,
  orthopaedics: true,
  blood_bank: lvl !== 0,
  ct_scan: lvl <= 2 && lvl > 0,
});

describe("hospital ranking", () => {
  const hs: HospitalCandidate[] = [
    { id: "phc", name: "PHC near", eta_min: 6, distance_km: 4, capability: cap(0), empanelled: false, accepting: true, is_simulated: true },
    { id: "chc", name: "SDH Bhanjanagar", eta_min: 10, distance_km: 7, capability: cap(3), empanelled: true, accepting: true, is_simulated: true },
    { id: "mkcg", name: "MKCG", eta_min: 55, distance_km: 70, capability: cap(1, true), empanelled: true, accepting: true, is_simulated: true },
  ];
  it("P1 unconscious goes to the neuro-capable trauma centre, not the nearest", () => {
    const r = rankHospitals(hs, triage({ conscious: "no", breathing: "yes" }));
    expect(r[0]!.item.id).toBe("mkcg");
    expect(r.find((x) => x.item.id === "phc")!.eligible).toBe(false);
  });
  it("P3 minor goes to the nearest eligible facility", () => {
    const r = rankHospitals(hs, triage({ conscious: "yes", breathing: "yes", severe_bleeding: "no", victims: 1 }));
    expect(r[0]!.item.id).toBe("chc");
  });
});

describe("ambulance ranking", () => {
  const as: AmbulanceCandidate[] = [
    { id: "b", callsign: "BLS-1", type: "BLS", status: "available", eta_min: 8, distance_km: 5, is_simulated: true },
    { id: "a", callsign: "ALS-1", type: "ALS", status: "available", eta_min: 14, distance_km: 11, is_simulated: true },
    { id: "x", callsign: "ALS-2", type: "ALS", status: "busy", eta_min: 3, distance_km: 1, is_simulated: true },
  ];
  it("prefers available ALS for ALS need over a closer BLS within penalty", () => {
    const r = rankAmbulances(as, triage({ conscious: "no" }));
    expect(r[0]!.item.callsign).toBe("ALS-1");
    expect(r[r.length - 1]!.item.callsign).toBe("ALS-2");
  });
});

describe("RG1 SMS codec", () => {
  it("round-trips within 160 GSM-7 chars", () => {
    const id = ulid();
    const flags = flagsFromFields({ conscious: "no", vehicle_type: "two_wheeler", caller_role: "bystander" });
    const s = encodeRg1({ id, lat: 19.93224, lng: 84.57998, victims: 2, flags, hhmm: "2110", landmark: "Near Jilundi chhak, NH59 towards Aska" });
    expect(s.length).toBeLessThanOrEqual(160);
    expect(isGsm7(s)).toBe(true);
    const d = decodeRg1(s)!;
    expect(d.id).toBe(id);
    expect(d.victims).toBe(2);
    expect(fieldsFromFlags(d.flags, d.victims).conscious).toBe("no");
    expect(d.landmark).toContain("Jilundi");
  });
  it("rejects garbage", () => {
    expect(decodeRg1("help accident")).toBeNull();
  });
});

describe("crash detector", () => {
  it("detects a synthetic crash", () => {
    const ev = runLog(syntheticLog("crash"));
    expect(ev.some((e) => e.type === "crash_suspected")).toBe(true);
  });
  it("ignores a phone dropped while walking", () => {
    expect(runLog(syntheticLog("drop_while_walking")).some((e) => e.type === "crash_suspected")).toBe(false);
  });
  it("ignores a pothole hit (kept moving)", () => {
    expect(runLog(syntheticLog("pothole")).some((e) => e.type === "crash_suspected")).toBe(false);
  });
  it("ignores hard braking", () => {
    expect(runLog(syntheticLog("hard_brake")).some((e) => e.type === "crash_suspected")).toBe(false);
  });
});

describe("claim checker", () => {
  it("blocks 'ambulance on the way' until acknowledged", () => {
    const none = allowedClaims([{ type: "incident.created", actor: "system" }]);
    expect(unconfirmedClaims("The ambulance is on the way", none)).toContain("ambulance_assigned");
    const ok = allowedClaims([{ type: "dispatch.acknowledged", actor: "human" }]);
    expect(unconfirmedClaims("The ambulance is on the way", ok)).toHaveLength(0);
  });
  it("AI cannot self-confirm hospital acceptance", () => {
    const s = allowedClaims([{ type: "hospital.accepted", actor: "ai" }]);
    expect(s.has("hospital_accepted")).toBe(false);
  });
});
