import { z } from "zod";
import { sql } from "./db";
import { appendEvent, getIncidentRow, incidentDetail, patchIncident } from "./incidents";
import { startLeg } from "./simulator";
import { notifyVoice } from "./voiceBridge";

/**
 * Ambulance crew workflow (the crew's own taps are authoritative; the GPS simulator
 * only auto-advances when no crew action has happened).
 *   dispatched --en_route--> (ack) --on_scene--> on_scene --transporting--> transporting --at_hospital--> at_hospital
 */
export const CrewStatus = z.enum(["en_route", "on_scene", "transporting", "at_hospital"]);
export type CrewStatus = z.infer<typeof CrewStatus>;

const FROM: Record<CrewStatus, string[]> = {
  en_route: ["dispatched"],
  on_scene: ["dispatched"],
  transporting: ["on_scene"],
  at_hospital: ["transporting"],
};

export async function crewJob(ambulanceId: string) {
  const [amb] = await sql`SELECT * FROM ambulances WHERE id=${ambulanceId}`;
  if (!amb) return null;
  const [inc] = await sql<{ id: string }[]>`
    SELECT id FROM incidents WHERE assigned_ambulance_id=${ambulanceId}
      AND status IN ('dispatched','on_scene','transporting','at_hospital') ORDER BY created_at DESC LIMIT 1`;
  const detail = inc ? await incidentDetail(inc.id) : null;
  let hospital = null;
  if (detail?.incident.destination_hospital_id) {
    [hospital] = await sql`SELECT id, name, lat, lng, phone, trauma_level FROM hospitals WHERE id=${detail.incident.destination_hospital_id}`;
  }
  const vitals = inc ? await sql`SELECT * FROM vitals WHERE incident_id=${inc.id} ORDER BY at DESC LIMIT 10` : [];
  return { ambulance: amb, job: detail, hospital: hospital ?? null, vitals };
}

export async function setCrewStatus(ambulanceId: string, crewName: string, status: CrewStatus): Promise<{ ok: boolean; error?: string }> {
  const [inc] = await sql<{ id: string; status: string; lat: number; lng: number; destination_hospital_id: string | null }[]>`
    SELECT id, status, lat, lng, destination_hospital_id FROM incidents WHERE assigned_ambulance_id=${ambulanceId}
      AND status IN ('dispatched','on_scene','transporting','at_hospital') ORDER BY created_at DESC LIMIT 1`;
  if (!inc) return { ok: false, error: "No active job for this unit" };
  if (!FROM[status].includes(inc.status)) return { ok: false, error: `Cannot go to ${status} from ${inc.status}` };
  const [amb] = await sql`SELECT callsign FROM ambulances WHERE id=${ambulanceId}`;
  const cs = amb?.callsign as string;
  switch (status) {
    case "en_route":
      await patchIncident(inc.id, { crew_status: "en_route" });
      await appendEvent(inc.id, "human", "crew.en_route", `${cs} crew (${crewName}) acknowledged the job and is en route`, { by: crewName });
      break;
    case "on_scene":
      await sql`UPDATE ambulances SET lat=${inc.lat}, lng=${inc.lng} WHERE id=${ambulanceId}`;
      await patchIncident(inc.id, { status: "on_scene", crew_status: "on_scene" });
      await appendEvent(inc.id, "human", "ambulance.on_scene", `${cs} on scene — confirmed by crew (${crewName})`, { by: crewName });
      await notifyVoice(inc.id, "ambulance.on_scene");
      break;
    case "transporting": {
      if (!inc.destination_hospital_id) return { ok: false, error: "No hospital has accepted yet — the control room is still confirming" };
      await startLeg(inc.id, ambulanceId, "to_hospital");
      await patchIncident(inc.id, { crew_status: "transporting" });
      await appendEvent(inc.id, "human", "crew.transporting", `${cs} left scene with patient (${crewName})`, { by: crewName });
      break;
    }
    case "at_hospital": {
      const [h] = await sql`SELECT lat, lng, name FROM hospitals WHERE id=${inc.destination_hospital_id}`;
      if (h) await sql`UPDATE ambulances SET lat=${h.lat}, lng=${h.lng} WHERE id=${ambulanceId}`;
      await patchIncident(inc.id, { status: "at_hospital", crew_status: "at_hospital" });
      await appendEvent(inc.id, "human", "ambulance.at_hospital", `${cs} arrived at ${h?.name ?? "hospital"} — confirmed by crew (${crewName})`, { by: crewName });
      break;
    }
  }
  return { ok: true };
}

export const Vitals = z.object({
  gcs: z.number().int().min(3).max(15).optional(),
  sbp: z.number().int().min(30).max(300).optional(),
  dbp: z.number().int().min(10).max(200).optional(),
  pulse: z.number().int().min(0).max(250).optional(),
  spo2: z.number().int().min(30).max(100).optional(),
  rr: z.number().int().min(0).max(80).optional(),
  notes: z.string().max(500).optional(),
});
export type Vitals = z.infer<typeof Vitals>;

/** Red flags drawn from common prehospital trauma-triage criteria (field triage). PoC: needs clinical review. */
export function vitalsRedFlags(v: Vitals): string[] {
  const f: string[] = [];
  if (v.gcs != null && v.gcs <= 13) f.push(`GCS ${v.gcs} (≤13)`);
  if (v.sbp != null && v.sbp < 90) f.push(`SBP ${v.sbp} (<90)`);
  if (v.rr != null && (v.rr < 10 || v.rr > 29)) f.push(`RR ${v.rr}`);
  if (v.spo2 != null && v.spo2 < 90) f.push(`SpO₂ ${v.spo2}% (<90)`);
  if (v.pulse != null && (v.pulse > 130 || v.pulse < 50)) f.push(`Pulse ${v.pulse}`);
  return f;
}

export async function recordVitals(ambulanceId: string, crewName: string, v: Vitals): Promise<{ ok: boolean; error?: string; red_flags?: string[] }> {
  const [inc] = await sql<{ id: string }[]>`SELECT id FROM incidents WHERE assigned_ambulance_id=${ambulanceId}
    AND status IN ('on_scene','transporting','at_hospital') ORDER BY created_at DESC LIMIT 1`;
  if (!inc) return { ok: false, error: "Vitals can be recorded once on scene" };
  await sql`INSERT INTO vitals (incident_id, recorded_by, gcs, sbp, dbp, pulse, spo2, rr, notes)
    VALUES (${inc.id}, ${crewName}, ${v.gcs ?? null}, ${v.sbp ?? null}, ${v.dbp ?? null}, ${v.pulse ?? null}, ${v.spo2 ?? null}, ${v.rr ?? null}, ${v.notes ?? null})`;
  const parts = [
    v.gcs != null && `GCS ${v.gcs}`,
    v.sbp != null && `BP ${v.sbp}/${v.dbp ?? "?"}`,
    v.pulse != null && `HR ${v.pulse}`,
    v.spo2 != null && `SpO₂ ${v.spo2}%`,
    v.rr != null && `RR ${v.rr}`,
  ].filter(Boolean);
  const flags = vitalsRedFlags(v);
  await appendEvent(inc.id, "human", "vitals.recorded", `Pre-arrival vitals (${crewName}): ${parts.join(" · ") || "notes only"}${v.notes ? ` — ${v.notes}` : ""}`, { ...v, red_flags: flags });
  if (flags.length) await appendEvent(inc.id, "system", "vitals.red_flag", `Red flag for receiving ED: ${flags.join(", ")}`, { red_flags: flags });
  return { ok: true, red_flags: flags };
}

export async function incidentVitals(incidentId: string) {
  return sql`SELECT * FROM vitals WHERE incident_id=${incidentId} ORDER BY at DESC`;
}

export { getIncidentRow };
