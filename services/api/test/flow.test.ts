import { encodeRg1, flagsFromFields, ulid } from "@pranrekha/shared";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runCoordinator, sweepTimeouts } from "../src/coordinator";
import { sql } from "../src/db";
import { migrate } from "../src/db/migrate";
import { resetDemo, seedStatic } from "../src/db/seed";
import { buildServer } from "../src/server";
import { tick } from "../src/simulator";

let app: FastifyInstance;
const CRASH = { lat: 19.865, lng: 84.612 }; // NH-59 between Gangapur and Bhanjanagar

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

const SVC = { authorization: "Bearer test-service-token-0123456789abcdef" };
const tokens: Record<string, string> = {};
async function login(userId: string): Promise<Record<string, string>> {
  if (!tokens[userId]) {
    const r = await app.inject({ method: "POST", url: "/auth/login", payload: { user_id: userId, pin: "2468" } });
    expect(r.statusCode, r.body).toBe(200);
    tokens[userId] = r.json().data.token;
  }
  return { authorization: `Bearer ${tokens[userId]}` };
}
// The voice bot / SOS clients are public for PUT; reads use the service token like the voice bot does.
const put = (id: string, body: object) => app.inject({ method: "PUT", url: `/incidents/${id}`, payload: body, headers: SVC });
const get = async (id: string) => (await app.inject({ url: `/incidents/${id}`, headers: SVC })).json().data;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("crash-to-care flow", () => {
  const id = ulid();

  it("creates an incident idempotently and triages it", async () => {
    const r1 = await put(id, { channel: "app_auto", fields: { location: { ...CRASH, accuracy_m: 12 }, vehicle_type: "two_wheeler", caller_role: "victim" } });
    expect(r1.json().data.created).toBe(true);
    const r2 = await put(id, { channel: "app_auto", fields: { location: { ...CRASH, accuracy_m: 12 } } });
    expect(r2.json().data.created).toBe(false);
    await runCoordinator(id);
    const d = await get(id);
    expect(d.incident.priority).toBe("P2"); // vitals unknown → provisional P2, never minor
    expect(d.proposals).toHaveLength(1);
  });

  it("voice update escalates to P1 and re-targets hospitals to trauma + neuro", async () => {
    await put(id, { channel: "voice", fields: { conscious: "no", breathing: "yes", head_injury: "yes", victims: 1, caller_role: "bystander" } });
    await runCoordinator(id);
    const d = await get(id);
    expect(d.incident.priority).toBe("P1");
    expect(d.incident.channels).toEqual(expect.arrayContaining(["app_auto", "voice"]));
    const pending = d.hospital_requests.filter((r: { status: string }) => r.status === "sent");
    expect(pending.map((r: { hospital_id: string }) => r.hospital_id).sort()).toEqual(["bcms", "mkcg"]);
    expect(d.events.some((e: { type: string }) => e.type === "incident.channel_merged")).toBe(true);
  });

  it("AI cannot tell caller ambulance is coming before acknowledgement", async () => {
    const d = await get(id);
    expect(d.allowed_claims).not.toContain("ambulance_assigned");
  });

  it("operator approval → 108 adapter ack → ambulance moves", async () => {
    let d = await get(id);
    const p = d.proposals.find((x: { status: string }) => x.status === "proposed");
    expect(["ALS", "BLS", "NHAI_1033"]).toContain(p.ambulance_type);
    const r = await app.inject({ method: "POST", url: `/dispatch/${p.id}/approve`, payload: {}, headers: await login("u-priya") });
    expect(r.json().ok).toBe(true);
    const again = await app.inject({ method: "POST", url: `/dispatch/${p.id}/approve`, payload: {}, headers: await login("u-priya") });
    expect(again.statusCode).toBe(409); // idempotent: no double dispatch
    await wait(1600);
    d = await get(id);
    expect(d.incident.status).toBe("dispatched");
    expect(d.allowed_claims).toContain("ambulance_assigned");
  });

  it("one hospital declines, MKCG accepts; others released", async () => {
    let d = await get(id);
    const bcms = d.hospital_requests.find((r: { hospital_id: string }) => r.hospital_id === "bcms");
    const mkcg = d.hospital_requests.find((r: { hospital_id: string }) => r.hospital_id === "mkcg");
    await app.inject({ method: "POST", url: `/hospital-requests/${bcms.id}/respond`, payload: { decision: "declined", reason_code: "no_neurosurgeon", note: "on leave tonight" }, headers: await login("u-swati") });
    await runCoordinator(id); // escalation asks the next eligible one
    const r = await app.inject({ method: "POST", url: `/hospital-requests/${mkcg.id}/respond`, payload: { decision: "accepted" }, headers: await login("u-anil") });
    expect(r.json().ok).toBe(true);
    d = await get(id);
    expect(d.incident.destination_hospital_id).toBe("mkcg");
    expect(d.allowed_claims).toContain("hospital_accepted");
    expect(d.hospital_requests.filter((x: { status: string }) => x.status === "sent")).toHaveLength(0);
  });

  it("simulated ambulance reaches scene, transports, hands over with PM-RAHAT packet", async () => {
    for (let i = 0; i < 30; i++) {
      await tick();
      const d = await get(id);
      if (d.incident.status === "on_scene") break;
      await wait(100);
    }
    const { maybeStartTransport } = await import("../src/simulator");
    await maybeStartTransport(id);
    for (let i = 0; i < 200; i++) {
      await tick();
      const d = await get(id);
      if (d.incident.status === "at_hospital") break;
      await wait(100);
    }
    expect((await get(id)).incident.status).toBe("at_hospital");
    const h = await app.inject({ method: "POST", url: `/incidents/${id}/handover`, payload: {}, headers: await login("u-anil") });
    expect(h.json().ok).toBe(true);
    const d = await get(id);
    expect(d.incident.status).toBe("handed_over");
    expect(d.events.some((e: { type: string }) => e.type === "handover.packet")).toBe(true);
    const [amb] = await sql`SELECT status FROM ambulances WHERE id=${d.incident.assigned_ambulance_id}`;
    expect(amb!.status).toBe("available");
  });

  it("audit trail is append-only", async () => {
    await expect(sql`UPDATE incident_events SET message='x' WHERE incident_id=${id}`).rejects.toThrow(/append-only/);
  });
});

describe("hospital timeout escalation", () => {
  it("times out silent hospitals and asks the next eligible one", async () => {
    const id = ulid();
    await put(id, { channel: "web_sos", fields: { location: { lat: 19.4, lng: 84.85 }, conscious: "yes", breathing: "yes", severe_bleeding: "no", victims: 1 } });
    await runCoordinator(id);
    let d = await get(id);
    const first = d.hospital_requests.map((r: { hospital_id: string }) => r.hospital_id);
    expect(first).toHaveLength(2);
    await wait(2300);
    await sweepTimeouts();
    await runCoordinator(id);
    d = await get(id);
    expect(d.hospital_requests.filter((r: { status: string }) => r.status === "timed_out")).toHaveLength(2);
    expect(d.hospital_requests.filter((r: { status: string }) => r.status === "sent").length).toBeGreaterThan(0);
  });
});

describe("low-network: SMS fallback merges with app incident", () => {
  it("RG1 SMS with same ULID merges instead of duplicating", async () => {
    const id = ulid();
    await put(id, { channel: "app_sos", fields: { location: { lat: 19.6, lng: 84.66 } } });
    const body = encodeRg1({ id, lat: 19.6, lng: 84.66, victims: 2, flags: flagsFromFields({ conscious: "no" }), hhmm: "2114", landmark: "Aska bus stand" });
    const r = await app.inject({ method: "POST", url: "/sms/inbound", payload: { event: "sms:received", payload: { message: body, phoneNumber: "+919000000001" } } });
    expect(r.json().data.parsed).toBe(true);
    expect(r.json().data.created).toBe(false);
    const d = await get(id);
    expect(d.incident.channels).toEqual(expect.arrayContaining(["app_sos", "sms"]));
    expect(d.incident.fields.victims).toBe(2);
    const [{ n }] = await sql`SELECT count(*)::int n FROM incidents WHERE id=${id}`;
    expect(n).toBe(1);
  });
  it("free-text SMS still creates an incident for a human", async () => {
    const r = await app.inject({ method: "POST", url: "/sms/inbound", payload: { message: "accident near gangapur chhak 2 people hurt", from: "+919000000002" } });
    expect(r.json().data.parsed).toBe(false);
    expect(r.json().data.incident_id).toHaveLength(26);
  });
});

describe("location agent gazetteer", () => {
  it("approximates location from a spoken landmark", async () => {
    const id = ulid();
    await put(id, { channel: "voice", fields: { location: { text: "NH-59 ke paas Gangapur chhak se thoda aage" } } });
    await runCoordinator(id);
    await wait(400);
    await runCoordinator(id);
    const d = await get(id);
    expect(d.incident.location_confidence).toBe("approximate");
    expect(Math.abs(d.incident.lat - 19.7787)).toBeLessThan(0.01);
  });
});
