import { ulid, type TriageResult } from "@pranrekha/shared";
import { emit } from "./bus";
import { sql } from "./db";
import { env } from "./env";
import { haversineKm, matrix } from "./geo";
import { appendEvent, type IncidentRow } from "./incidents";

/**
 * Agencies agent: every road crash is a medico-legal case, so the nearest police station is
 * informed; fire & rescue when someone is trapped or there is a fire; NHAI 1033 patrol when the
 * crash is on a national highway. Stations are REAL OpenStreetMap features; delivery and
 * acknowledgement are SIMULATED (no public police/fire dispatch API).
 */
export async function agenciesAgent(inc: IncidentRow, t: TriageResult): Promise<void> {
  if (inc.lat == null || inc.lng == null) return;
  const already = await sql<{ kind: string }[]>`SELECT kind FROM notifications WHERE incident_id=${inc.id}`;
  const have = new Set(already.map((r) => r.kind));
  const wants: ("police" | "fire")[] = [];
  if (!have.has("police")) wants.push("police");
  if (t.needs_fire && !have.has("fire")) wants.push("fire");
  for (const kind of wants) await notifyNearestStation(inc, kind);

  const onNh = /NH-?\d+/i.test(inc.location_label ?? "");
  if (onNh && !have.has("nhai_1033")) {
    const id = ulid();
    const [ins] = await sql`INSERT INTO notifications (id, incident_id, kind, target_name, channel)
      SELECT ${id}, ${inc.id}, 'nhai_1033', 'NHAI 1033 highway helpline (route patrol)', 'sim'
      WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE incident_id=${inc.id} AND kind='nhai_1033') RETURNING id`;
    if (ins) {
      await appendEvent(inc.id, "ai", "agency.notified", "NHAI 1033 informed: crash on a national highway — route patrol & traffic management (SIM)", { kind: "nhai_1033" }, "agencies");
      scheduleAck(inc.id, id, "NHAI 1033 control acknowledged (SIM)");
    }
  }
}

async function notifyNearestStation(inc: IncidentRow, kind: "police" | "fire"): Promise<void> {
  const stations = await sql<{ id: string; name: string; lat: number; lng: number }[]>`SELECT id, name, lat, lng FROM stations WHERE kind=${kind}`;
  if (!stations.length) return;
  // shortlist by straight line, then road ETA
  const shortlist = stations
    .map((s) => ({ ...s, km: haversineKm({ lat: inc.lat!, lng: inc.lng! }, s) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
  const m = await matrix(shortlist.map((s) => ({ lat: s.lat, lng: s.lng })), [{ lat: inc.lat!, lng: inc.lng! }], "car");
  const ranked = shortlist
    .map((s, i) => ({ ...s, eta: m.minutes[i]?.[0] ?? null }))
    .sort((a, b) => (a.eta ?? 1e9) - (b.eta ?? 1e9));
  const best = ranked[0]!;
  const id = ulid();
  const [ins] = await sql`INSERT INTO notifications (id, incident_id, kind, target_id, target_name, eta_min, channel)
    SELECT ${id}, ${inc.id}, ${kind}, ${best.id}, ${best.name}, ${best.eta == null ? null : Math.round(best.eta * 10) / 10}, 'sim'
    WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE incident_id=${inc.id} AND kind=${kind}) RETURNING id`;
  if (!ins) return;
  const label = kind === "police" ? "Police (MLC case, scene safety)" : "Fire & rescue (trapped / fire)";
  await appendEvent(
    inc.id,
    "ai",
    "agency.notified",
    `${label}: ${best.name} informed, ~${best.eta?.toFixed(0) ?? "?"} min away (station: OSM; message: SIM)`,
    { kind, station_id: best.id, eta_min: best.eta, km: best.km },
    "agencies",
  );
  scheduleAck(inc.id, id, `${best.name} acknowledged (SIM)`);
}

function scheduleAck(incidentId: string, notificationId: string, message: string, ms = 2500): void {
  setTimeout(() => {
    void (async () => {
      const [r] = await sql`UPDATE notifications SET status='acknowledged', acknowledged_at=now() WHERE id=${notificationId} AND status='sent' RETURNING kind`;
      if (r) await appendEvent(incidentId, "adapter", "agency.acknowledged", message, { kind: r.kind });
    })().catch((e) => console.error("agency ack", e));
  }, ms);
}

/**
 * Family notification: when a registered rider's SOS fires, their emergency contact receives an
 * SMS with a tracking link (confirmed status only, no medical details). SMS delivery is SIMULATED
 * (written to the sms_messages outbox).
 */
export async function notifyFamily(inc: IncidentRow): Promise<void> {
  if (!inc.rider_id || !inc.track_token) return;
  const [u] = await sql<{ name: string; meta: { emergency_contact?: string } }[]>`SELECT name, meta FROM users WHERE id=${inc.rider_id}`;
  const contact = u?.meta?.emergency_contact;
  if (!u || !contact) return;
  const phone = contact.match(/\+?\d[\d\s]{8,}/)?.[0]?.replace(/\s/g, "") ?? null;
  const id = ulid();
  const [ins] = await sql`INSERT INTO notifications (id, incident_id, kind, target_name, channel)
    SELECT ${id}, ${inc.id}, 'family', ${contact}, 'sms_sim'
    WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE incident_id=${inc.id} AND kind='family') RETURNING id`;
  if (!ins) return;
  const link = `${env.PUBLIC_WEB_URL}/track/${inc.track_token}`;
  const body = `PranRekha: ${u.name.split(" ")[0]} may have had a road accident. Help is being arranged. Live status: ${link}`;
  await sql`INSERT INTO sms_messages (direction, phone, body, incident_id) VALUES ('out', ${phone}, ${body}, ${inc.id})`;
  await appendEvent(inc.id, "system", "family.notified", `Emergency contact (${contact.split(",")[0]}) sent a status link by SMS (SIM)`, { kind: "family" });
  emit("sms:outbound", { incident_id: inc.id, body });
}
