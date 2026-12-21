import { ulid } from "@pranrekha/shared";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runCoordinator } from "../src/coordinator";
import { sql } from "../src/db";
import { migrate } from "../src/db/migrate";
import { resetDemo, seedStatic } from "../src/db/seed";
import { buildServer, roomsFor } from "../src/server";

let app: FastifyInstance;
const SVC = { authorization: "Bearer test-service-token-0123456789abcdef" };
const ASKA = { lat: 19.61, lng: 84.66 }; // near Aska on SH-17 / NH-59
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tokens: Record<string, string> = {};
async function login(userId: string) {
  if (!tokens[userId]) {
    const r = await app.inject({ method: "POST", url: "/auth/login", payload: { user_id: userId, pin: "2468" } });
    expect(r.statusCode, r.body).toBe(200);
    tokens[userId] = r.json().data.token;
  }
  return { authorization: `Bearer ${tokens[userId]}` };
}
const req = (method: string, url: string, headers: Record<string, string> = {}, payload?: object) =>
  app.inject({ method: method as "GET", url, headers, ...(payload ? { payload } : {}) });

beforeAll(async () => {
  await migrate();
  await seedStatic();
  await resetDemo();
  app = await buildServer();
});
afterAll(async () => {
  await app.close();
  await sql.end();
});

describe("authentication", () => {
  it("lists demo staff without secrets", async () => {
    const r = await req("GET", "/auth/demo-users");
    const users = r.json().data as Record<string, unknown>[];
    expect(users.length).toBeGreaterThanOrEqual(8);
    expect(users.some((u) => u.role === "rider")).toBe(false);
    expect(JSON.stringify(users)).not.toContain("scrypt");
  });
  it("rejects a wrong PIN and audits it", async () => {
    const r = await req("POST", "/auth/login", {}, { user_id: "u-priya", pin: "0000" });
    expect(r.statusCode).toBe(401);
    const [a] = await sql`SELECT * FROM auth_audit WHERE user_id='u-priya' AND ok=false ORDER BY id DESC LIMIT 1`;
    expect(a).toBeTruthy();
  });
  it("issues a token carrying role and scope", async () => {
    const r = await req("GET", "/auth/me", await login("u-anil"));
    expect(r.json().data).toMatchObject({ role: "hospital", hospital_id: "mkcg" });
  });
  it("rejects forged tokens", async () => {
    const r = await req("GET", "/incidents", { authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYWRtaW4ifQ.x" });
    expect(r.statusCode).toBe(401);
  });
});

describe("authorisation (role + scope)", () => {
  it("staff endpoints need sign-in", async () => {
    for (const url of ["/incidents", "/ambulances", "/kpis", "/analytics", "/sms", "/users", "/stations"]) {
      expect((await req("GET", url)).statusCode, url).toBe(401);
    }
    expect((await req("POST", "/demo/reset")).statusCode).toBe(401);
    expect((await req("POST", "/planning/coverage", {}, {})).statusCode).toBe(401);
  });
  it("crew and hospital cannot approve dispatch or reset the demo", async () => {
    for (const u of ["u-crew", "u-anil", "u-rakesh"]) {
      expect((await req("POST", "/dispatch/x/approve", await login(u), {})).statusCode, u).toBe(403);
      expect((await req("POST", "/demo/reset", await login(u))).statusCode, u).toBe(403);
    }
  });
  it("a hospital sees only its own requests and cannot edit another hospital", async () => {
    expect((await req("GET", "/hospitals/mkcg/requests", await login("u-swati"))).statusCode).toBe(403);
    expect((await req("PATCH", "/hospitals/mkcg", await login("u-swati"), { accepting: false })).statusCode).toBe(403);
    expect((await req("GET", "/hospitals/bcms/requests", await login("u-swati"))).statusCode).toBe(200);
  });
  it("hospital capacity patch rejects unknown fields (no mass assignment)", async () => {
    const r = await req("PATCH", "/hospitals/mkcg", await login("u-anil"), { trauma_level: 1, empanelled: true });
    expect(r.statusCode).toBe(400);
  });
  it("users list never exposes PIN hashes", async () => {
    const r = await req("GET", "/users", await login("u-priya"));
    expect(r.statusCode).toBe(200);
    expect(r.body).not.toContain("scrypt");
    expect(r.body).not.toContain("pin_hash");
  });
});

describe("public SOS surface", () => {
  it("accepts an SOS without login but returns a redacted view", async () => {
    const id = ulid();
    const r = await req("PUT", `/incidents/${id}`, {}, { channel: "web_sos", fields: { location: ASKA, caller_phone: "+919000000055" } });
    expect(r.statusCode).toBe(200);
    const inc = r.json().data.incident;
    expect(inc.track_token).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(inc.fields).toBeUndefined();
    expect(r.body).not.toContain("+919000000055");
    // but cannot read the full incident
    expect((await req("GET", `/incidents/${id}`)).statusCode).toBe(401);
    const s = await req("GET", `/sos/${id}`);
    expect(s.json().data.incident.status).toBeDefined();
    expect(s.body).not.toContain("+919000000055");
  });
  it("rejects non-ULID ids, operator channel spoofing and oversized bodies", async () => {
    expect((await req("PUT", "/incidents/1;DROP", {}, { channel: "web_sos", fields: {} })).statusCode).toBe(400);
    expect((await req("PUT", `/incidents/${ulid()}`, {}, { channel: "operator", fields: {} })).statusCode).toBe(403);
    const big = await req("PUT", `/incidents/${ulid()}`, {}, { channel: "web_sos", fields: { injury_notes: "x".repeat(70_000) } });
    expect(big.statusCode).toBe(413);
  });
  it("sends security headers and refuses unknown browser origins", async () => {
    const ok = await req("GET", "/health", { origin: "http://localhost:3000" });
    expect(ok.headers["x-content-type-options"]).toBe("nosniff");
    expect(ok.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    const evil = await req("GET", "/health", { origin: "https://evil.example" });
    expect(evil.headers["access-control-allow-origin"]).toBeUndefined();
  });
  it("sockets join only rooms their credential allows", async () => {
    expect(await roomsFor(app as never, {})).toEqual([]);
    expect(await roomsFor(app as never, { token: "garbage" })).toEqual([]);
    expect(await roomsFor(app as never, { token: tokens["u-anil"] ?? (await login("u-anil")).authorization.slice(7) })).toEqual(["hosp:mkcg"]);
    expect(await roomsFor(app as never, { token: (await login("u-priya")).authorization.slice(7) })).toEqual(["ops"]);
    expect(await roomsFor(app as never, { track: "doesnotexist00000000" })).toEqual([]);
  });
});

describe("crew workflow, vitals, agencies, family tracking", () => {
  const id = ulid();
  let unit = "";

  it("rider SOS → police informed (real OSM station) + family SMS with track link", async () => {
    await req("PUT", `/incidents/${id}`, SVC, {
      channel: "app_auto",
      rider_id: "u-ravi",
      fields: { location: { ...ASKA, accuracy_m: 10 }, conscious: "no", breathing: "yes", trapped: "yes", victims: 1, vehicle_type: "two_wheeler" },
    });
    await runCoordinator(id);
    const d = (await req("GET", `/incidents/${id}`, SVC)).json().data;
    expect(d.incident.priority).toBe("P1");
    const kinds = d.notifications.map((n: { kind: string }) => n.kind);
    expect(kinds).toContain("police");
    expect(kinds).toContain("fire"); // trapped → fire & rescue
    expect(kinds).toContain("family");
    const police = d.notifications.find((n: { kind: string }) => n.kind === "police");
    const [st] = await sql`SELECT osm_id FROM stations WHERE id=${police.target_id}`;
    expect(st.osm_id).toMatch(/^(node|way|relation)\//);
    const [sms] = await sql`SELECT body FROM sms_messages WHERE incident_id=${id} AND direction='out' ORDER BY id DESC LIMIT 1`;
    expect(sms.body).toContain(`/track/${d.incident.track_token}`);
    expect(sms.body).not.toMatch(/GCS|unconscious|P1/); // no medical details to family
  });

  it("track page shows confirmed milestones only", async () => {
    const [i] = await sql`SELECT track_token FROM incidents WHERE id=${id}`;
    const t = (await req("GET", `/track/${i.track_token}`)).json().data;
    expect(t.steps[0].at).toBeTruthy(); // received
    expect(t.steps[1].at).toBeNull(); // ambulance NOT yet confirmed → not claimed
    expect(JSON.stringify(t)).not.toMatch(/Ravi|9000000|u-ravi|conscious/);
  });

  it("operator approves; the assigned crew sees the job, others do not", async () => {
    let d = (await req("GET", `/incidents/${id}`, SVC)).json().data;
    const p = d.proposals.find((x: { status: string }) => x.status === "proposed");
    expect((await req("POST", `/dispatch/${p.id}/approve`, await login("u-priya"), {})).statusCode).toBe(200);
    await wait(1600); // 108 adapter ack (SIM)
    d = (await req("GET", `/incidents/${id}`, SVC)).json().data;
    unit = d.incident.assigned_ambulance_id;
    expect(unit).toBeTruthy();
    await sql`UPDATE users SET ambulance_id=${unit} WHERE id='u-crew'`;
    await sql`UPDATE users SET ambulance_id='nhai-1033-nh16-1' WHERE id='u-crew2'`;
    delete tokens["u-crew"];
    delete tokens["u-crew2"];
    const job = (await req("GET", "/crew/job", await login("u-crew"))).json().data;
    expect(job.job.incident.id).toBe(id);
    const other = (await req("GET", "/crew/job", await login("u-crew2"))).json().data;
    expect(other.job).toBeNull();
    expect((await req("GET", `/incidents/${id}`, await login("u-crew2"))).statusCode).toBe(403);
    expect((await req("GET", `/incidents/${id}`, await login("u-crew"))).statusCode).toBe(200);
  });

  it("crew status ladder is enforced; vitals raise red flags for the ED", async () => {
    const crew = await login("u-crew");
    expect((await req("POST", "/crew/status", crew, { status: "transporting" })).statusCode).toBe(409);
    expect((await req("POST", "/crew/vitals", crew, { gcs: 8 })).statusCode).toBe(409); // not on scene yet
    expect((await req("POST", "/crew/status", crew, { status: "en_route" })).statusCode).toBe(200);
    expect((await req("POST", "/crew/status", crew, { status: "on_scene" })).statusCode).toBe(200);
    const v = await req("POST", "/crew/vitals", crew, { gcs: 8, sbp: 84, dbp: 50, pulse: 128, spo2: 91, rr: 30, notes: "helmet off, scalp laceration" });
    expect(v.json().data.red_flags).toEqual(expect.arrayContaining(["GCS 8 (≤13)", "SBP 84 (<90)", "RR 30"]));
    expect((await req("POST", "/crew/vitals", crew, { gcs: 2 })).statusCode).toBe(400); // out of range
  });

  it("hospital sees pre-arrival vitals; decline needs a reason code; crew transports after acceptance", async () => {
    const d = (await req("GET", `/incidents/${id}`, SVC)).json().data;
    const open = d.hospital_requests.filter((r: { status: string }) => ["sent", "acknowledged"].includes(r.status));
    const mk = open.find((r: { hospital_id: string }) => r.hospital_id === "mkcg");
    expect(mk).toBeTruthy();
    const anil = await login("u-anil");
    const list = (await req("GET", "/hospitals/mkcg/requests", anil)).json().data;
    const row = list.find((r: { incident_id: string }) => r.incident_id === id);
    expect(row.latest_vitals.gcs).toBe(8);
    expect((await req("POST", `/hospital-requests/${mk.id}/respond`, anil, { decision: "declined" })).statusCode).toBe(400);
    expect((await req("POST", `/hospital-requests/${mk.id}/respond`, anil, { decision: "accepted" })).statusCode).toBe(200);
    const crew = await login("u-crew");
    expect((await req("POST", "/crew/status", crew, { status: "transporting" })).statusCode).toBe(200);
    expect((await req("POST", "/crew/status", crew, { status: "at_hospital" })).statusCode).toBe(200);
    // only the receiving hospital can confirm handover
    expect((await req("POST", `/incidents/${id}/handover`, await login("u-swati"), {})).statusCode).toBe(403);
    expect((await req("POST", `/incidents/${id}/handover`, anil, {})).statusCode).toBe(200);
    const [i] = await sql`SELECT track_token, status FROM incidents WHERE id=${id}`;
    expect(i.status).toBe("handed_over");
    const t = (await req("GET", `/track/${i.track_token}`)).json().data;
    expect(t.steps.every((s: { at: string | null }) => s.at)).toBe(true);
    expect(t.steps[3].label).toContain("MKCG");
  });

  it("public cancel is refused once an ambulance is confirmed", async () => {
    const r = await req("POST", `/incidents/${id}/cancel`, {}, { reason: "false alarm" });
    expect(r.statusCode).toBe(403);
  });

  it("analytics computes intervals from the event log", async () => {
    const a = (await req("GET", "/analytics?days=7", await login("u-rakesh"))).json().data;
    expect(a.incidents).toBeGreaterThan(0);
    expect(a.dispatch.n).toBeGreaterThan(0);
    expect(a.trauma_capable_first_pct).toBe(100);
    expect(a.benchmarks.dispatch_s.target).toBe(180);
  });
});

describe("hospital loop recovery", () => {
  const id = ulid();
  it("operator can re-ask timed-out hospitals; never while requests are open; crew cannot", async () => {
    await req("PUT", `/incidents/${id}`, SVC, { channel: "web_sos", fields: { location: { ...ASKA, accuracy_m: 10 }, conscious: "no", breathing: "yes", victims: 1 } });
    await runCoordinator(id);
    const op = await login("u-priya");
    const open = await req("POST", `/incidents/${id}/hospitals/retry`, op, {});
    expect(open.statusCode).toBe(409); // still waiting on replies
    expect((await req("POST", `/incidents/${id}/hospitals/retry`, await login("u-crew"), {})).statusCode).toBe(403);
    await sql`UPDATE hospital_requests SET status='timed_out', responded_at=now() WHERE incident_id=${id}`;
    const r = await req("POST", `/incidents/${id}/hospitals/retry`, op, {});
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data.asked).toBeGreaterThan(0);
    const reopened = await sql`SELECT status, deadline_at FROM hospital_requests WHERE incident_id=${id} AND status='sent'`;
    expect(reopened.length).toBe(r.json().data.asked);
    expect(new Date(reopened[0].deadline_at as string).getTime()).toBeGreaterThan(Date.now());
    const [ev] = await sql`SELECT actor, data FROM incident_events WHERE incident_id=${id} AND type='hospital.request_resent' LIMIT 1`;
    expect(ev.actor).toBe("human");
  });
});

describe("abuse limits", () => {
  it("login is rate-limited per IP", async () => {
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await req("POST", "/auth/login", {}, { user_id: "u-priya", pin: "1111" })).statusCode;
    expect(last).toBe(429);
  });
});
