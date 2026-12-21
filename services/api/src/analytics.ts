import { sql } from "./db";

/**
 * Interval analytics measured from the append-only event log (never from self-reported fields),
 * compared with National Ambulance Services 2026 benchmarks and NHAI's 10-minute norm.
 */
export const BENCHMARKS = {
  dispatch_s: { target: 180, source: "NAS 2026: dispatch < 3 min" },
  scene_s: { target: 1200, stretch: 600, source: "NAS 2026: reach patient < 20 min (goal 10); NHAI 10 min on NH" },
  hospital_confirm_s: { target: 300, source: "PranRekha target: named hospital acceptance < 5 min" },
};

export async function analytics(days = 30) {
  const rows = await sql<{
    id: string;
    priority: string | null;
    status: string;
    channels: string[];
    is_demo: boolean;
    created: string;
    dispatch_ack: string | null;
    on_scene: string | null;
    hospital_accepted: string | null;
    at_hospital: string | null;
    handed_over: string | null;
    dest_trauma: number | null;
    req_total: number;
    req_confirmed: number;
    req_timed_out: number;
  }[]>`
    SELECT i.id, i.priority, i.status, i.channels, i.is_demo, i.created_at AS created,
      (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='dispatch.acknowledged') AS dispatch_ack,
      (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='ambulance.on_scene') AS on_scene,
      (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='hospital.accepted') AS hospital_accepted,
      (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='ambulance.at_hospital') AS at_hospital,
      (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='handover.confirmed') AS handed_over,
      h.trauma_level AS dest_trauma,
      (SELECT count(*)::int FROM hospital_requests r WHERE r.incident_id=i.id AND r.status<>'cancelled') AS req_total,
      (SELECT count(*)::int FROM hospital_requests r WHERE r.incident_id=i.id AND r.status IN ('accepted','declined')) AS req_confirmed,
      (SELECT count(*)::int FROM hospital_requests r WHERE r.incident_id=i.id AND r.status='timed_out') AS req_timed_out
    FROM incidents i LEFT JOIN hospitals h ON h.id=i.destination_hospital_id
    WHERE i.created_at > now() - make_interval(days => ${days})
    ORDER BY i.created_at DESC`;

  const secs = (a: string | null, b: string | null) => (a && b ? (new Date(b).getTime() - new Date(a).getTime()) / 1000 : null);
  const per = rows.map((r) => ({
    id: r.id,
    priority: r.priority,
    status: r.status,
    channels: r.channels,
    is_demo: r.is_demo,
    created: r.created,
    dispatch_s: secs(r.created, r.dispatch_ack),
    scene_s: secs(r.created, r.on_scene),
    hospital_confirm_s: secs(r.created, r.hospital_accepted),
    to_hospital_s: secs(r.created, r.at_hospital),
    handover_s: secs(r.created, r.handed_over),
    trauma_capable_first: r.dest_trauma == null ? null : r.dest_trauma >= 1 && r.dest_trauma <= 2,
    req_total: r.req_total,
    req_confirmed: r.req_confirmed,
    req_timed_out: r.req_timed_out,
  }));

  const median = (xs: number[]) => {
    if (!xs.length) return null;
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
  };
  const p90 = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * 0.9))]! : null);
  const metric = (k: "dispatch_s" | "scene_s" | "hospital_confirm_s", target: number) => {
    const xs = per.map((p) => p[k]).filter((x): x is number => x != null);
    return { n: xs.length, median: median(xs), p90: p90(xs), within_target_pct: xs.length ? Math.round((100 * xs.filter((x) => x <= target).length) / xs.length) : null };
  };
  const severe = per.filter((p) => (p.priority === "P1" || p.priority === "P2") && p.trauma_capable_first != null);
  const reqTotal = per.reduce((a, p) => a + p.req_total, 0);
  const reqConf = per.reduce((a, p) => a + p.req_confirmed, 0);
  const channels: Record<string, number> = {};
  for (const p of per) for (const c of p.channels) channels[c] = (channels[c] ?? 0) + 1;
  const byPriority: Record<string, number> = {};
  for (const p of per) byPriority[p.priority ?? "—"] = (byPriority[p.priority ?? "—"] ?? 0) + 1;

  return {
    window_days: days,
    incidents: per.length,
    benchmarks: BENCHMARKS,
    dispatch: metric("dispatch_s", BENCHMARKS.dispatch_s.target),
    scene: metric("scene_s", BENCHMARKS.scene_s.target),
    hospital_confirm: metric("hospital_confirm_s", BENCHMARKS.hospital_confirm_s.target),
    trauma_capable_first_pct: severe.length ? Math.round((100 * severe.filter((p) => p.trauma_capable_first).length) / severe.length) : null,
    hospital_contacts_confirmed_pct: reqTotal ? Math.round((100 * reqConf) / reqTotal) : null,
    hospital_timeouts: per.reduce((a, p) => a + p.req_timed_out, 0),
    channels,
    by_priority: byPriority,
    per_incident: per.slice(0, 100),
    note: "Intervals are computed from the append-only event log. Demo incidents run on compressed simulated time.",
  };
}

/** Redacted public status for the family/bystander track page: confirmed milestones only, no PII. */
export async function publicTrack(token: string) {
  const [inc] = await sql<{ id: string; status: string; created_at: string; destination_hospital_id: string | null; assigned_ambulance_id: string | null; updated_at: string }[]>`
    SELECT id, status, created_at, destination_hospital_id, assigned_ambulance_id, updated_at FROM incidents WHERE track_token=${token}`;
  if (!inc) return null;
  const ev = await sql<{ type: string; at: string }[]>`SELECT type, min(at) AS at FROM incident_events WHERE incident_id=${inc.id}
    AND type IN ('incident.created','dispatch.acknowledged','ambulance.on_scene','hospital.accepted','ambulance.at_hospital','handover.confirmed','incident.cancelled')
    GROUP BY type`;
  const at = (t: string) => ev.find((e) => e.type === t)?.at ?? null;
  let hospital: string | null = null;
  if (inc.destination_hospital_id && at("hospital.accepted")) {
    const [h] = await sql`SELECT name FROM hospitals WHERE id=${inc.destination_hospital_id}`;
    hospital = (h?.name as string) ?? null;
  }
  let eta_s: number | null = null;
  if (inc.assigned_ambulance_id && (inc.status === "dispatched" || inc.status === "transporting")) {
    const [t] = await sql`SELECT duration_s, started_at FROM ambulance_tracks WHERE incident_id=${inc.id} AND leg=${inc.status === "dispatched" ? "to_scene" : "to_hospital"}`;
    if (t) eta_s = Math.max(0, Math.round((t.duration_s as number) - (Date.now() - new Date(t.started_at as string).getTime()) / 1000));
  }
  return {
    ref: inc.id.slice(-6),
    status: inc.status,
    cancelled: inc.status === "cancelled",
    steps: [
      { key: "received", label: "SOS received", at: at("incident.created") },
      { key: "ambulance", label: "Ambulance confirmed and on the way", at: at("dispatch.acknowledged") },
      { key: "scene", label: "Ambulance crew with the patient", at: at("ambulance.on_scene") },
      { key: "hospital_ready", label: hospital ? `Hospital ready: ${hospital}` : "Hospital confirmed ready", at: at("hospital.accepted") },
      { key: "arrived", label: "Arrived at hospital", at: at("ambulance.at_hospital") },
      { key: "handover", label: "Handed over to hospital team", at: at("handover.confirmed") },
    ],
    eta_s,
    updated_at: inc.updated_at,
  };
}
