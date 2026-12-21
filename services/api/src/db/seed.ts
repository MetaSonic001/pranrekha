import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { hashPin } from "../auth";
import { env } from "../env";
import { sql } from "./index";
import { migrate } from "./migrate";

/**
 * Ganjam pilot seed.
 * REAL: facility names + coordinates from OpenStreetMap (Overpass, 2026-12-20, ODbL).
 * SIMULATED (is_simulated=true, shown with a SIM badge): hospital capabilities, empanelment flags,
 * accepting status, ambulance fleet/bases, first responders, demo users.
 */
const ROOT = resolve(import.meta.dirname, "../../../..");

type H = [id: string, name: string, lat: number, lng: number, ownership: string, trauma: 0 | 1 | 2 | 3, icu: number, neuro: boolean, empanelled: boolean, osm: string];
export const HOSPITALS: H[] = [
  ["mkcg", "MKCG Medical College & Hospital, Berhampur", 19.30796, 84.81112, "government", 1, 24, true, true, "way/245628815"],
  ["bcms", "Berhampur Cardiac & Multi Speciality Hospital", 19.3068, 84.80851, "private", 2, 10, true, true, "osm"],
  ["chhatrapur-dhh", "District HQ Hospital, Chhatrapur", 19.35594, 84.98802, "government", 3, 4, false, true, "way/354246372"],
  ["bhanjanagar-sdh", "Sub-Divisional Hospital, Bhanjanagar", 19.93224, 84.57998, "government", 3, 2, false, true, "node/7079232173"],
  ["khandadeuli-chc", "CHC Khandadeuli", 19.48456, 85.01055, "government", 0, 0, false, true, "node/7085652259"],
  ["amit", "Amit Hospital, Berhampur", 19.31486, 84.79317, "private", 3, 6, false, true, "osm"],
  ["srirama", "Sri Ram Hospital, Berhampur", 19.30876, 84.81849, "private", 3, 4, false, true, "osm"],
  ["apollo-bam", "Apollo Hospital, Berhampur", 19.31125, 84.80506, "private", 2, 8, false, false, "osm"],
  ["gurukrupa-aska", "Gurukrupa Hospital, Aska", 19.6055, 84.67021, "private", 3, 2, false, false, "osm"],
  ["samantara", "Samantara Hospital, Bhanjanagar", 19.94833, 84.57719, "private", 0, 0, false, false, "osm"],
  ["gangapur-gh", "Government Hospital, Gangapur", 19.77867, 84.60838, "government", 0, 0, false, true, "osm"],
  ["bishnuchakra-gh", "Government Hospital, Bishnuchakra", 19.7477, 84.67487, "government", 0, 0, false, true, "osm"],
  ["patapur-gh", "Government Hospital, Patapur", 19.45094, 84.59627, "government", 0, 0, false, true, "osm"],
  ["hatiotta-gh", "Government Hospital, Hatiotta", 19.68957, 84.76962, "government", 0, 0, false, true, "osm"],
  ["gopalpur-gh", "Government Hospital, Gopalpur", 19.26014, 84.90526, "government", 0, 0, false, true, "osm"],
];

// Simulated fleet. Bases at real town centres (approximate), clearly SIM.
type A = [callsign: string, type: "ALS" | "BLS" | "NHAI_1033" | "FIRST_RESPONDER", base: string, lat: number, lng: number];
export const AMBULANCES: A[] = [
  ["OD-108-BJN-B1", "BLS", "Bhanjanagar SDH", 19.9318, 84.5815],
  ["OD-108-ASK-A1", "ALS", "Aska", 19.6075, 84.6615],
  ["OD-108-ASK-B2", "BLS", "Aska", 19.6062, 84.6588],
  ["OD-108-BAM-A1", "ALS", "Berhampur MKCG", 19.3095, 84.8105],
  ["OD-108-BAM-A2", "ALS", "Berhampur Town", 19.3149, 84.7935],
  ["OD-108-BAM-B1", "BLS", "Berhampur Town", 19.3138, 84.7827],
  ["OD-108-CHT-A1", "ALS", "Chhatrapur DHH", 19.3555, 84.9871],
  ["OD-108-DGP-B1", "BLS", "Digapahandi", 19.3712, 84.5722],
  ["OD-108-PSP-B1", "BLS", "Purushottampur", 19.5200, 84.8816],
  ["OD-108-PLS-B1", "BLS", "Polasara", 19.6930, 84.8110],
  ["OD-108-BGD-A1", "ALS", "Buguda", 19.8080, 84.7930],
  ["NHAI-1033-NH16-1", "NHAI_1033", "NH-16 Ganjam toll plaza", 19.6382, 85.1401],
  ["NHAI-1033-NH59-1", "NHAI_1033", "NH-59 Hinjilicut", 19.4830, 84.7420],
  ["RAKSHAK-GANGAPUR", "FIRST_RESPONDER", "Gangapur chhak (trained dhaba owner)", 19.7790, 84.6080],
  ["RAKSHAK-BJN-PATROL", "FIRST_RESPONDER", "Bhanjanagar highway patrol", 19.8860, 84.6370],
];

const PLACES: [string, number, number, string][] = [
  ["Bhanjanagar", 19.9322, 84.5800, "town"],
  ["Aska", 19.6075, 84.6615, "town"],
  ["Gangapur", 19.7787, 84.6084, "village"],
  ["Hinjilicut", 19.4830, 84.7420, "town"],
  ["Berhampur", 19.3149, 84.7941, "city"],
  ["Brahmapur", 19.3149, 84.7941, "city"],
  ["Chhatrapur", 19.3559, 84.9880, "town"],
  ["Digapahandi", 19.3712, 84.5722, "town"],
  ["Purushottampur", 19.5200, 84.8816, "town"],
  ["Polasara", 19.6930, 84.8110, "town"],
  ["Buguda", 19.8080, 84.7930, "town"],
  ["Gopalpur", 19.2601, 84.9053, "town"],
  ["Bishnuchakra", 19.7477, 84.6749, "village"],
  ["Hatiotta", 19.6896, 84.7696, "village"],
  ["Kankorada", 19.4644, 84.6651, "village"],
  ["Patapur", 19.4509, 84.5963, "village"],
  ["Pudamari", 19.4363, 84.4702, "village"],
  ["Khandadeuli", 19.4846, 85.0106, "village"],
  ["Sumandi", 19.1633, 84.5295, "village"],
  ["MKCG", 19.3080, 84.8111, "landmark"],
];

export const DEMO_USERS = [
  ["u-ravi", "Ravi Pradhan", "rider", "+91 90000 00001", null, "hi", { vehicle: "OD-07-AB-1234 (motorcycle)", blood_group: "B+", emergency_contact: "Mother, +91 90000 00011" }],
  ["u-sunita", "Sunita Sahu", "bystander", "+91 90000 00002", null, "hi", { note: "Tea-stall owner at Gangapur chhak" }],
  ["u-priya", "Priya Mohanty", "operator", null, null, "en", { desk: "Ganjam 112/108 integrated desk (SIM)" }],
  ["u-anil", "Dr. Anil Behera", "hospital", null, "mkcg", "en", { post: "Casualty Medical Officer" }],
  ["u-swati", "Dr. Swati Patnaik", "hospital", null, "bcms", "en", { post: "Emergency physician" }],
  ["u-rakesh", "Rakesh Das", "planner", null, null, "en", { org: "NHAI PIU Berhampur (SIM)" }],
  ["u-crew", "Manoj Nayak", "ambulance_crew", null, null, "or", { unit: "OD-108-ASK-A1" }],
  ["u-crew2", "Sanjay Behera", "ambulance_crew", null, null, "or", { unit: "OD-108-BAM-A1" }],
  ["u-crew3", "Lipsa Sahoo", "ambulance_crew", null, null, "or", { unit: "OD-108-BJN-B1" }],
  ["u-gita", "Dr. Gita Mishra", "hospital", null, "chhatrapur-dhh", "en", { post: "Duty doctor, emergency" }],
  ["u-admin", "PranRekha Admin", "admin", null, null, "en", { note: "Pilot administrator (SIM)" }],
] as const;

/** Staff who can sign in to the dashboards (riders/bystanders never need an account). */
const STAFF_ROLES = new Set(["operator", "hospital", "planner", "ambulance_crew", "admin"]);

export async function seedStatic(): Promise<void> {
  for (const [id, name, lat, lng, own, trauma, icu, neuro, emp, osm] of HOSPITALS) {
    await sql`
      INSERT INTO hospitals (id, osm_id, name, lat, lng, ownership, trauma_level, emergency_24x7, icu_beds, neurosurgery, orthopaedics, blood_bank, ct_scan, empanelled, accepting, capability_source, is_simulated)
      VALUES (${id}, ${osm}, ${name}, ${lat}, ${lng}, ${own}, ${trauma}, ${trauma > 0}, ${icu}, ${neuro}, ${trauma > 0}, ${trauma > 0 && trauma <= 3}, ${trauma > 0 && trauma <= 2},
              ${emp}, true, 'simulated (coordinates: OSM)', true)
      ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, lat=EXCLUDED.lat, lng=EXCLUDED.lng, trauma_level=EXCLUDED.trauma_level,
        emergency_24x7=EXCLUDED.emergency_24x7, icu_beds=EXCLUDED.icu_beds, neurosurgery=EXCLUDED.neurosurgery, empanelled=EXCLUDED.empanelled, accepting=true`;
  }
  // Additional real OSM facilities (display only, stabilise-only, not emergency destinations)
  const f = resolve(ROOT, "data/osm_facilities.json");
  if (existsSync(f)) {
    const feats = JSON.parse(readFileSync(f, "utf8")) as { osm_id: string; name: string; lat: number; lng: number; kind: string }[];
    const known = HOSPITALS.map((h) => [h[2], h[3]]);
    let n = 0;
    for (const x of feats) {
      if (x.kind !== "hospital" || !x.name) continue;
      if (known.some(([la, ln]) => Math.abs(la! - x.lat) < 0.002 && Math.abs(ln! - x.lng) < 0.002)) continue;
      await sql`INSERT INTO hospitals (id, osm_id, name, lat, lng, ownership, trauma_level, emergency_24x7, capability_source, is_simulated)
        VALUES (${"osm-" + x.osm_id.replace("/", "-")}, ${x.osm_id}, ${x.name}, ${x.lat}, ${x.lng}, 'unknown', 0, false, 'OSM only — capability unknown', false)
        ON CONFLICT (id) DO NOTHING`;
      n++;
    }
    console.log(`  + ${n} OSM-only facilities`);
  }
  for (const [cs, type, base, lat, lng] of AMBULANCES) {
    const id = cs.toLowerCase();
    await sql`INSERT INTO ambulances (id, callsign, type, base_name, base_lat, base_lng, lat, lng, status)
      VALUES (${id}, ${cs}, ${type}, ${base}, ${lat}, ${lng}, ${lat}, ${lng}, 'available')
      ON CONFLICT (id) DO UPDATE SET lat=EXCLUDED.base_lat, lng=EXCLUDED.base_lng, status='available', incident_id=NULL, base_name=EXCLUDED.base_name`;
  }
  for (const [name, lat, lng, kind] of PLACES) {
    await sql`INSERT INTO places (name, lat, lng, kind) VALUES (${name}, ${lat}, ${lng}, ${kind}) ON CONFLICT (name) DO UPDATE SET lat=EXCLUDED.lat, lng=EXCLUDED.lng`;
  }
  for (const [id, name, role, phone, hid, lang, meta] of DEMO_USERS) {
    const unit = "unit" in meta ? (meta.unit as string).toLowerCase() : null;
    const pin = STAFF_ROLES.has(role) ? hashPin(env.DEMO_PIN) : null;
    await sql`INSERT INTO users (id, name, role, phone, hospital_id, language, meta, pin_hash, ambulance_id)
      VALUES (${id}, ${name}, ${role}, ${phone}, ${hid}, ${lang}, ${sql.json(meta as never)}, ${pin}, ${unit})
      ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, role=EXCLUDED.role, meta=EXCLUDED.meta, hospital_id=EXCLUDED.hospital_id,
        pin_hash=EXCLUDED.pin_hash, ambulance_id=EXCLUDED.ambulance_id`;
  }
  await seedOsmExtras();
}

/** REAL OpenStreetMap police / fire stations and the place-name gazetteer (data/osm_*.json, ODbL). */
async function seedOsmExtras(): Promise<void> {
  const f = resolve(ROOT, "data/osm_facilities.json");
  if (existsSync(f)) {
    const feats = JSON.parse(readFileSync(f, "utf8")) as { osm_id: string; name: string | null; lat: number; lng: number; kind: string }[];
    let n = 0;
    for (const x of feats) {
      const kind = x.kind === "police" ? "police" : x.kind === "fire_station" ? "fire" : null;
      if (!kind) continue;
      const name = x.name || (kind === "police" ? "Police station" : "Fire station");
      if (/reserve|armed|batallion|battalion|old sp office|rpf/i.test(name)) continue; // not first-response units
      await sql`INSERT INTO stations (id, osm_id, kind, name, lat, lng) VALUES (${x.osm_id.replace("/", "-")}, ${x.osm_id}, ${kind}, ${name}, ${x.lat}, ${x.lng})
        ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, lat=EXCLUDED.lat, lng=EXCLUDED.lng`;
      n++;
    }
    console.log(`  + ${n} OSM police/fire stations`);
  }
  const p = resolve(ROOT, "data/osm_places.json");
  if (existsSync(p)) {
    const places = JSON.parse(readFileSync(p, "utf8")) as { name: string; lat: number; lng: number; kind: string }[];
    const rank: Record<string, number> = { city: 0, town: 1, suburb: 2, village: 3, locality: 4, neighbourhood: 5, hamlet: 6 };
    places.sort((a, b) => (rank[a.kind] ?? 9) - (rank[b.kind] ?? 9));
    let n = 0;
    for (const x of places) {
      if (!x.name || x.name.length < 3) continue;
      const r = await sql`INSERT INTO places (name, lat, lng, kind, source) VALUES (${x.name}, ${x.lat}, ${x.lng}, ${x.kind}, 'osm') ON CONFLICT (name) DO NOTHING RETURNING name`;
      n += r.length;
    }
    console.log(`  + ${n} OSM gazetteer places`);
  }
}

/** Clears live incidents and returns the fleet to base (TRUNCATE bypasses the append-only row trigger by design: demo reset only). */
export async function resetDemo(): Promise<void> {
  await sql`TRUNCATE incident_events, transcripts, dispatch_proposals, hospital_requests, ambulance_tracks, sms_messages, notifications, vitals, incidents RESTART IDENTITY CASCADE`;
  await sql`UPDATE ambulances SET lat=base_lat, lng=base_lng, status='available', incident_id=NULL`;
  await sql`UPDATE hospitals SET accepting=true`;
}

if (process.argv[1]?.endsWith("seed.ts")) {
  (async () => {
    await migrate();
    await seedStatic();
    await resetDemo();
    const [c] = await sql`SELECT (SELECT count(*) FROM hospitals) h, (SELECT count(*) FROM ambulances) a, (SELECT count(*) FROM users) u, (SELECT count(*) FROM places) p, (SELECT count(*) FROM stations) s`;
    console.log(`seeded: ${c!.h} hospitals, ${c!.a} ambulances/responders, ${c!.u} users, ${c!.p} places, ${c!.s} police/fire stations`);
    await sql.end();
  })().catch(async (e) => {
    console.error(e);
    await sql.end();
    process.exit(1);
  });
}
