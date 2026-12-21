import type { Actor, Channel, IncidentFields } from "@pranrekha/shared";
import { newTrackToken } from "./auth";
import { emitIncident } from "./bus";
import { sql } from "./db";

export interface IncidentRow {
  id: string;
  status: string;
  priority: string | null;
  channel: string;
  channels: string[];
  fields: IncidentFields;
  triage: Record<string, unknown> | null;
  lat: number | null;
  lng: number | null;
  location_confidence: string | null;
  location_label: string | null;
  rider_id: string | null;
  summary: string | null;
  assigned_ambulance_id: string | null;
  destination_hospital_id: string | null;
  human_takeover: boolean;
  escalation: string[];
  last_seen_at: string;
  created_at: string;
  updated_at: string;
  is_demo: boolean;
  track_token: string | null;
  crew_status: string | null;
}

export async function appendEvent(
  incidentId: string,
  actor: Actor,
  type: string,
  message: string,
  data: Record<string, unknown> = {},
  agent?: string,
): Promise<void> {
  const [ev] = await sql`
    INSERT INTO incident_events (incident_id, actor, agent, type, message, data)
    VALUES (${incidentId}, ${actor}, ${agent ?? null}, ${type}, ${message}, ${sql.json(data as never)})
    RETURNING *`;
  void emitIncident(incidentId, "incident:event", ev);
}

function mergeFields(a: IncidentFields, b: IncidentFields): IncidentFields {
  const out: IncidentFields = { ...a };
  for (const [k, v] of Object.entries(b) as [keyof IncidentFields, unknown][]) {
    if (v === undefined || v === null) continue;
    if (k === "location") out.location = { ...(a.location ?? {}), ...(v as object) };
    // never downgrade a known yes/no back to unknown
    else if (v === "unknown" && a[k] !== undefined && a[k] !== "unknown") continue;
    else (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

export async function getIncidentRow(id: string): Promise<IncidentRow | null> {
  const [r] = await sql<IncidentRow[]>`SELECT * FROM incidents WHERE id = ${id}`;
  return r ?? null;
}

/** Idempotent upsert keyed by client ULID: the same SOS via app, SMS and voice merges. */
export async function upsertIncident(input: {
  id: string;
  channel: Channel;
  fields: IncidentFields;
  rider_id?: string;
  is_demo?: boolean;
}): Promise<{ incident: IncidentRow; created: boolean; changed: string[] }> {
  const existing = await getIncidentRow(input.id);
  const lat = input.fields.location?.lat;
  const lng = input.fields.location?.lng;
  if (!existing) {
    const [row] = await sql<IncidentRow[]>`
      INSERT INTO incidents (id, channel, channels, fields, lat, lng, rider_id, is_demo, track_token)
      VALUES (${input.id}, ${input.channel}, ${[input.channel]}, ${sql.json(input.fields as never)},
              ${lat ?? null}, ${lng ?? null}, ${input.rider_id ?? null}, ${input.is_demo ?? false}, ${newTrackToken()})
      ON CONFLICT (id) DO NOTHING
      RETURNING *`;
    if (row) {
      await appendEvent(row.id, "system", "incident.created", `Incident created via ${labelChannel(input.channel)}`, {
        channel: input.channel,
        fields: input.fields,
      });
      void emitIncident(row.id, "incident:update", row);
      return { incident: row, created: true, changed: Object.keys(input.fields) };
    }
  }
  const cur = existing ?? (await getIncidentRow(input.id))!;
  const merged = mergeFields(cur.fields ?? {}, input.fields);
  const changed = Object.keys(input.fields).filter(
    (k) => JSON.stringify((cur.fields as Record<string, unknown>)[k]) !== JSON.stringify((merged as Record<string, unknown>)[k]),
  );
  const channels = cur.channels.includes(input.channel) ? cur.channels : [...cur.channels, input.channel];
  const [row] = await sql<IncidentRow[]>`
    UPDATE incidents SET fields = ${sql.json(merged as never)}, channels = ${channels},
      lat = COALESCE(${merged.location?.lat ?? null}, lat), lng = COALESCE(${merged.location?.lng ?? null}, lng),
      last_seen_at = now(), updated_at = now()
    WHERE id = ${input.id} RETURNING *`;
  if (!cur.channels.includes(input.channel)) {
    await appendEvent(input.id, "system", "incident.channel_merged", `Same incident also reported via ${labelChannel(input.channel)} — merged, not duplicated`, {
      channel: input.channel,
    });
  }
  if (changed.length) {
    await appendEvent(input.id, input.channel === "operator" ? "human" : "ai", "incident.fields_updated", `Updated: ${changed.join(", ")}`, {
      changed,
      values: Object.fromEntries(changed.map((k) => [k, (merged as Record<string, unknown>)[k]])),
      channel: input.channel,
    }, "intake");
  }
  void emitIncident(input.id, "incident:update", row);
  return { incident: row!, created: false, changed };
}

export async function patchIncident(id: string, patch: Partial<Record<keyof IncidentRow, unknown>>): Promise<IncidentRow> {
  const cols = Object.keys(patch);
  const vals = patch as Record<string, unknown>;
  for (const k of ["triage", "escalation", "fields"]) if (k in vals) vals[k] = sql.json(vals[k] as never);
  const [row] = await sql<IncidentRow[]>`UPDATE incidents SET ${sql(vals as never, ...(cols as never[]))}, updated_at = now() WHERE id = ${id} RETURNING *`;
  void emitIncident(id, "incident:update", row);
  return row!;
}

export async function addTranscript(incidentId: string, speaker: "caller" | "agent" | "operator", text: string): Promise<void> {
  const [t] = await sql`INSERT INTO transcripts (incident_id, speaker, text) VALUES (${incidentId}, ${speaker}, ${text}) RETURNING *`;
  await sql`UPDATE incidents SET last_seen_at = now() WHERE id = ${incidentId}`;
  void emitIncident(incidentId, "incident:transcript", t);
}

export async function incidentDetail(id: string) {
  const inc = await getIncidentRow(id);
  if (!inc) return null;
  const [events, transcripts, proposals, requests] = await Promise.all([
    sql`SELECT * FROM incident_events WHERE incident_id = ${id} ORDER BY seq`,
    sql`SELECT * FROM transcripts WHERE incident_id = ${id} ORDER BY id`,
    sql`SELECT p.*, a.callsign, a.type AS ambulance_type, a.base_name FROM dispatch_proposals p JOIN ambulances a ON a.id = p.ambulance_id WHERE p.incident_id = ${id} ORDER BY created_at`,
    sql`SELECT r.*, h.name AS hospital_name, h.trauma_level, h.lat AS hospital_lat, h.lng AS hospital_lng FROM hospital_requests r JOIN hospitals h ON h.id = r.hospital_id WHERE r.incident_id = ${id} ORDER BY sent_at, rank`,
  ]);
  const [tracks, notifications, vitals] = await Promise.all([
    sql`SELECT * FROM ambulance_tracks WHERE incident_id = ${id}`,
    sql`SELECT * FROM notifications WHERE incident_id = ${id} ORDER BY sent_at`,
    sql`SELECT * FROM vitals WHERE incident_id = ${id} ORDER BY at DESC`,
  ]);
  return { incident: inc, events, transcripts, proposals, hospital_requests: requests, tracks, notifications, vitals };
}

export function labelChannel(c: string): string {
  return (
    {
      app_auto: "rider app (auto crash detection)",
      app_sos: "rider app SOS",
      web_sos: "public web SOS",
      voice: "AI voice call",
      ptt: "voice note (low bandwidth)",
      sms: "SMS (no data network)",
      call_112: "112 call handoff",
      operator: "control-room operator",
    } as Record<string, string>
  )[c] ?? c;
}
