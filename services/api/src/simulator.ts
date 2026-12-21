import { emit } from "./bus";
import { sql } from "./db";
import { env } from "./env";
import { route } from "./geo";
import { appendEvent, getIncidentRow, patchIncident } from "./incidents";
import { notifyVoice } from "./voiceBridge";

/**
 * SIMULATED ambulance movement along real road-graph routes.
 * Time is compressed by SIM_SPEEDUP for demos (shown in UI).
 */
interface Leg {
  incident_id: string;
  ambulance_id: string;
  leg: "to_scene" | "to_hospital";
  coords: [number, number][];
  duration_s: number;
  started_at: string;
}

function cumulative(coords: [number, number][]): number[] {
  const out = [0];
  for (let i = 1; i < coords.length; i++) {
    const [a, b] = [coords[i - 1]!, coords[i]!];
    out.push(out[i - 1]! + Math.hypot(b[0] - a[0], (b[1] - a[1]) * 1.0));
  }
  return out;
}

export function positionAt(coords: [number, number][], frac: number): [number, number] {
  if (coords.length === 1 || frac <= 0) return coords[0]!;
  if (frac >= 1) return coords[coords.length - 1]!;
  const cum = cumulative(coords);
  const target = frac * cum[cum.length - 1]!;
  let i = cum.findIndex((c) => c >= target);
  if (i <= 0) i = 1;
  const seg = cum[i]! - cum[i - 1]! || 1;
  const t = (target - cum[i - 1]!) / seg;
  const [a, b] = [coords[i - 1]!, coords[i]!];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export async function startLeg(incidentId: string, ambulanceId: string, leg: Leg["leg"]): Promise<void> {
  const [amb] = await sql`SELECT lat, lng, callsign FROM ambulances WHERE id=${ambulanceId}`;
  const inc = await getIncidentRow(incidentId);
  if (!amb || !inc || inc.lat == null || inc.lng == null) return;
  let dest = { lat: inc.lat, lng: inc.lng };
  if (leg === "to_hospital") {
    const [h] = await sql`SELECT lat, lng FROM hospitals WHERE id=${inc.destination_hospital_id}`;
    if (!h) return;
    dest = { lat: h.lat as number, lng: h.lng as number };
  }
  const r = await route({ lat: amb.lat as number, lng: amb.lng as number }, dest, "ambulance");
  const simDuration = Math.min(env.SIM_MAX_LEG_S, Math.max(env.SIM_MIN_LEG_S, (r.duration_min * 60) / env.SIM_SPEEDUP));
  await sql`
    INSERT INTO ambulance_tracks (incident_id, ambulance_id, leg, coords, duration_s, started_at)
    VALUES (${incidentId}, ${ambulanceId}, ${leg}, ${sql.json(r.coords as never)}, ${simDuration}, now())
    ON CONFLICT (incident_id, leg) DO UPDATE SET coords = EXCLUDED.coords, duration_s = EXCLUDED.duration_s, started_at = now(), ambulance_id = EXCLUDED.ambulance_id`;
  if (leg === "to_hospital") await patchIncident(incidentId, { status: "transporting" });
  await appendEvent(
    incidentId,
    "system",
    `ambulance.${leg}_started`,
    `${amb.callsign} ${leg === "to_scene" ? "heading to scene" : "transporting patient to hospital"}: ${r.distance_km.toFixed(1)} km, real ETA ${r.duration_min.toFixed(0)} min (demo runs ${env.SIM_SPEEDUP}× faster)`,
    { route_source: r.source, eta_min: r.duration_min, distance_km: r.distance_km, coords: r.coords },
  );
  const track = { incident_id: incidentId, ambulance_id: ambulanceId, leg, coords: r.coords, duration_s: simDuration };
  emit("ambulance:track", track);
  emit("ambulance:track", track, `crew:${ambulanceId}`);
}

export async function maybeStartTransport(incidentId: string): Promise<void> {
  const inc = await getIncidentRow(incidentId);
  if (!inc || inc.status !== "on_scene" || !inc.destination_hospital_id || !inc.assigned_ambulance_id) return;
  if (inc.crew_status) return; // a crew is using the crew app: they decide when to leave scene
  await startLeg(incidentId, inc.assigned_ambulance_id, "to_hospital");
}

/** Called every second. */
export async function tick(): Promise<void> {
  const legs = await sql<Leg[]>`
    SELECT t.* FROM ambulance_tracks t JOIN incidents i ON i.id = t.incident_id
    WHERE (t.leg='to_scene' AND i.status='dispatched') OR (t.leg='to_hospital' AND i.status='transporting')`;
  for (const l of legs) {
    const elapsed = (Date.now() - new Date(l.started_at).getTime()) / 1000;
    const frac = Math.min(1, elapsed / l.duration_s);
    const [lng, lat] = positionAt(l.coords, frac);
    await sql`UPDATE ambulances SET lat=${lat}, lng=${lng}, updated_at=now() WHERE id=${l.ambulance_id}`;
    const pos = { ambulance_id: l.ambulance_id, incident_id: l.incident_id, lat, lng, leg: l.leg, progress: frac, remaining_s: Math.max(0, l.duration_s - elapsed) };
    emit("ambulance:position", pos);
    emit("ambulance:position", pos, `crew:${l.ambulance_id}`);
    if (frac >= 1) {
      if (l.leg === "to_scene") {
        const [cur] = await sql`SELECT status FROM incidents WHERE id=${l.incident_id}`;
        if (cur?.status !== "dispatched") continue;
        await patchIncident(l.incident_id, { status: "on_scene" });
        await appendEvent(l.incident_id, "adapter", "ambulance.on_scene", "Ambulance reached the scene (GPS geofence, SIM)", {});
        await notifyVoice(l.incident_id, "ambulance.on_scene");
        // Scene time ~ compressed; then transport if a hospital has accepted
        setTimeout(() => void maybeStartTransport(l.incident_id), 8000);
      } else {
        const [cur] = await sql`SELECT status FROM incidents WHERE id=${l.incident_id}`;
        if (cur?.status !== "transporting") continue;
        await patchIncident(l.incident_id, { status: "at_hospital" });
        await appendEvent(l.incident_id, "adapter", "ambulance.at_hospital", "Ambulance arrived at receiving hospital (GPS geofence, SIM) — awaiting handover confirmation", {});
      }
    }
  }
}
