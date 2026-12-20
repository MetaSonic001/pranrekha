import cors from "@fastify/cors";
import { decodeRg1, fieldsFromFlags, IncidentFields, UpsertIncident, ulid } from "@pranrekha/shared";
import Fastify, { type FastifyReply } from "fastify";
import { Server } from "socket.io";
import { z } from "zod";
import { emit, setIo } from "./bus";
import {
  approveDispatch,
  claimsFor,
  confirmHandover,
  hospitalCandidates,
  hospitalRespond,
  rejectDispatch,
  runCoordinator,
  scheduleCoordinator,
  sweepTimeouts,
} from "./coordinator";
import { sql } from "./db";
import { migrate } from "./db/migrate";
import { env } from "./env";
import { addTranscript, appendEvent, getIncidentRow, incidentDetail, patchIncident, upsertIncident } from "./incidents";
import { tick } from "./simulator";
import { notifyVoice } from "./voiceBridge";

const ok = <T>(data: T) => ({ ok: true as const, data });
const fail = (reply: FastifyReply, code: number, error: string) => reply.code(code).send({ ok: false, error });

export async function buildServer() {
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true, methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] });

  app.get("/health", async () => ok({ service: "api", time: new Date().toISOString() }));

  // ---------- Incidents
  app.get("/incidents", async (req) => {
    const q = z.object({ active: z.string().optional() }).parse(req.query);
    const rows = q.active
      ? await sql`SELECT * FROM incidents WHERE status NOT IN ('closed','cancelled') ORDER BY created_at DESC LIMIT 100`
      : await sql`SELECT * FROM incidents ORDER BY created_at DESC LIMIT 200`;
    return ok(rows);
  });

  app.get("/incidents/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const d = await incidentDetail(id);
    if (!d) return fail(reply, 404, "not found");
    return ok({ ...d, allowed_claims: await claimsFor(id) });
  });

  /** Idempotent upsert: app SOS, web SOS, voice tool calls, PTT and SMS all land here. */
  app.put("/incidents/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const p = UpsertIncident.safeParse({ ...(req.body as object), id });
    if (!p.success) return fail(reply, 400, p.error.message);
    const r = await upsertIncident({ ...p.data, is_demo: (req.body as { is_demo?: boolean }).is_demo });
    scheduleCoordinator(id, r.created ? 0 : 300);
    return ok({ incident: r.incident, created: r.created, changed: r.changed });
  });

  app.post("/incidents/:id/transcript", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ speaker: z.enum(["caller", "agent", "operator"]), text: z.string().min(1).max(2000) }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await addTranscript(id, b.data.speaker, b.data.text);
    return ok({});
  });

  app.post("/incidents/:id/cancel", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ by: z.string(), reason: z.string() }).parse(req.body);
    const inc = await getIncidentRow(id);
    if (!inc) return fail(reply, 404, "not found");
    await patchIncident(id, { status: "cancelled" });
    await sql`UPDATE hospital_requests SET status='cancelled' WHERE incident_id=${id} AND status IN ('sent','acknowledged')`;
    await sql`UPDATE dispatch_proposals SET status='superseded' WHERE incident_id=${id} AND status='proposed'`;
    if (inc.assigned_ambulance_id) await sql`UPDATE ambulances SET status='available', incident_id=NULL WHERE id=${inc.assigned_ambulance_id}`;
    await appendEvent(id, b.by === "rider" ? "human" : "human", "incident.cancelled", `Cancelled by ${b.by}: ${b.reason}`, {});
    return ok({});
  });

  // ---------- Voice / escalation
  app.post("/incidents/:id/escalate", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ reason: z.string() }).parse(req.body);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await appendEvent(id, "ai", "voice.escalation_requested", `Voice agent requests human: ${b.reason}`, { reason: b.reason }, "safety");
    return ok({});
  });

  /** Voice agent telemetry for the timeline (call connected, claim blocked, …). Restricted to voice.* types. */
  app.post("/incidents/:id/voice-event", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ type: z.string().regex(/^voice\.[a-z_]+$/), message: z.string().min(1).max(400) }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await appendEvent(id, b.data.type === "voice.claim_blocked" ? "ai" : "system", b.data.type, b.data.message, {}, "voice");
    return ok({});
  });

  app.post("/incidents/:id/takeover", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ operator: z.string(), active: z.boolean() }).parse(req.body);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await patchIncident(id, { human_takeover: b.active });
    await appendEvent(id, "human", b.active ? "operator.joined" : "operator.left", b.active ? `${b.operator} took over the call` : `${b.operator} handed back to AI agent`, {});
    await fetch(`${env.VOICE_URL}/takeover/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ active: b.active, operator: b.operator }),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
    return ok({});
  });

  /** Operator types; the bot speaks it in the operator's place (text takeover). */
  app.post("/incidents/:id/say", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ operator: z.string(), text: z.string().min(1).max(500) }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    await addTranscript(id, "operator", b.data.text);
    await notifyVoice(id, "operator.message", b.data.text);
    return ok({});
  });

  app.post("/incidents/:id/fields", async (req, reply) => {
    // operator edits from the control room
    const { id } = req.params as { id: string };
    const f = IncidentFields.safeParse(req.body);
    if (!f.success) return fail(reply, 400, f.error.message);
    const r = await upsertIncident({ id, channel: "operator", fields: f.data });
    scheduleCoordinator(id, 50);
    return ok(r.incident);
  });

  // ---------- Dispatch approval (human-in-the-loop)
  app.post("/dispatch/:pid/approve", async (req, reply) => {
    const { pid } = req.params as { pid: string };
    const b = z.object({ operator: z.string() }).parse(req.body);
    const r = await approveDispatch(pid, b.operator);
    return r.ok ? ok({}) : fail(reply, 409, r.error!);
  });
  app.post("/dispatch/:pid/reject", async (req, reply) => {
    const { pid } = req.params as { pid: string };
    const b = z.object({ operator: z.string(), reason: z.string() }).parse(req.body);
    const r = await rejectDispatch(pid, b.operator, b.reason);
    return r.ok ? ok({}) : fail(reply, 409, "Proposal not open");
  });

  // ---------- Hospitals
  app.get("/hospitals", async () => ok(await sql`SELECT * FROM hospitals ORDER BY trauma_level = 0, trauma_level, name`));
  app.get("/hospitals/:hid/requests", async (req) => {
    const { hid } = req.params as { hid: string };
    return ok(
      await sql`SELECT r.*, i.priority, i.fields, i.location_label, i.lat, i.lng, i.status AS incident_status, i.created_at AS incident_created
        FROM hospital_requests r JOIN incidents i ON i.id = r.incident_id
        WHERE r.hospital_id = ${hid} ORDER BY r.sent_at DESC LIMIT 50`,
    );
  });
  app.post("/hospital-requests/:rid/respond", async (req, reply) => {
    const { rid } = req.params as { rid: string };
    const b = z.object({ decision: z.enum(["accepted", "declined", "acknowledged"]), responder: z.string(), note: z.string().optional() }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    const r = await hospitalRespond(rid, b.data.decision, b.data.responder, b.data.note);
    return r.ok ? ok({}) : fail(reply, 409, r.error!);
  });
  app.patch("/hospitals/:hid", async (req, reply) => {
    const { hid } = req.params as { hid: string };
    const b = z.object({ accepting: z.boolean().optional(), icu_beds: z.number().int().min(0).optional() }).parse(req.body);
    const [h] = await sql`UPDATE hospitals SET ${sql(b as never)}, updated_at=now() WHERE id=${hid} RETURNING *`;
    if (!h) return fail(reply, 404, "not found");
    return ok(h);
  });
  app.post("/incidents/:id/handover", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ by: z.string() }).parse(req.body);
    const r = await confirmHandover(id, b.by);
    return r.ok ? ok({}) : fail(reply, 409, "Incident not at hospital");
  });
  app.get("/incidents/:id/hospital-options", async (req, reply) => {
    const inc = await getIncidentRow((req.params as { id: string }).id);
    if (!inc || inc.lat == null) return fail(reply, 404, "no location");
    return ok(await hospitalCandidates(inc));
  });

  // ---------- Ambulances / map state
  app.get("/ambulances", async () => ok(await sql`SELECT * FROM ambulances ORDER BY type, callsign`));
  app.get("/users", async () => ok(await sql`SELECT * FROM users ORDER BY role, name`));
  app.get("/places", async () => ok(await sql`SELECT * FROM places ORDER BY name`));

  // ---------- SMS gateway webhook (android-sms-gateway compatible shape; local mock)
  app.post("/sms/inbound", async (req, reply) => {
    const b = z
      .object({
        payload: z.object({ message: z.string(), phoneNumber: z.string().optional(), receivedAt: z.string().optional() }).optional(),
        message: z.string().optional(),
        from: z.string().optional(),
      })
      .parse(req.body);
    const text = b.payload?.message ?? b.message ?? "";
    const phone = b.payload?.phoneNumber ?? b.from ?? null;
    const m = decodeRg1(text);
    await sql`INSERT INTO sms_messages (direction, phone, body, incident_id, parsed) VALUES ('in', ${phone}, ${text}, ${m?.id ?? null}, ${!!m})`;
    if (!m) {
      // free-text SMS: still create an incident for a human to read
      const id = ulid();
      await upsertIncident({ id, channel: "sms", fields: { caller_phone: phone ?? undefined, injury_notes: text.slice(0, 500) } });
      await appendEvent(id, "system", "sms.unstructured", `Free-text SMS received — operator must read: "${text.slice(0, 120)}"`, {});
      scheduleCoordinator(id, 0);
      return ok({ incident_id: id, parsed: false });
    }
    const fields = { ...fieldsFromFlags(m.flags, m.victims), location: { lat: m.lat, lng: m.lng, landmark: m.landmark }, caller_phone: phone ?? undefined };
    const r = await upsertIncident({ id: m.id, channel: "sms", fields });
    scheduleCoordinator(m.id, 0);
    const reply_text = `PranRekha: SOS ${m.id.slice(-6)} received. Help is being arranged. Stay safe, keep phone on. If you can, call 112.`;
    await sql`INSERT INTO sms_messages (direction, phone, body, incident_id) VALUES ('out', ${phone}, ${reply_text}, ${m.id})`;
    return reply.send(ok({ incident_id: m.id, parsed: true, created: r.created, reply: reply_text }));
  });
  app.get("/sms", async () => ok(await sql`SELECT * FROM sms_messages ORDER BY id DESC LIMIT 50`));

  // ---------- KPIs (control room strip)
  app.get("/kpis", async () => {
    const [row] = await sql`
      WITH t AS (
        SELECT i.id, i.priority, i.status,
          (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='incident.created') c,
          (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='dispatch.acknowledged') d,
          (SELECT min(at) FROM incident_events e WHERE e.incident_id=i.id AND e.type='hospital.accepted') h
        FROM incidents i WHERE i.created_at > now() - interval '24 hours')
      SELECT count(*) FILTER (WHERE status NOT IN ('closed','cancelled','handed_over')) AS active,
             count(*) FILTER (WHERE priority='P1' AND status NOT IN ('closed','cancelled','handed_over')) AS p1_active,
             round(avg(extract(epoch FROM d - c))::numeric, 0) AS avg_dispatch_s,
             round(avg(extract(epoch FROM h - c))::numeric, 0) AS avg_hospital_s,
             count(*) AS total_24h
      FROM t`;
    const [amb] = await sql`SELECT count(*) FILTER (WHERE status='available' AND type<>'FIRST_RESPONDER') avail, count(*) FILTER (WHERE type<>'FIRST_RESPONDER') total FROM ambulances`;
    const [pend] = await sql`SELECT count(*) n FROM hospital_requests WHERE status IN ('sent','acknowledged')`;
    return ok({ ...row, ambulances_available: amb!.avail, ambulances_total: amb!.total, hospital_pending: pend!.n });
  });

  // ---------- Planning proxies (geo service)
  for (const path of ["coverage", "optimize", "whatif", "corridors", "segments"]) {
    app.post(`/planning/${path}`, async (req, reply) => {
      try {
        const r = await fetch(`${env.GEO_URL}/${path}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(req.body ?? {}),
          signal: AbortSignal.timeout(120000),
        });
        return reply.code(r.status).send(ok(await r.json()));
      } catch (e) {
        return fail(reply, 502, `geo service unavailable: ${(e as Error).message}`);
      }
    });
  }

  // ---------- Demo controls
  app.post("/demo/reset", async () => {
    const { resetDemo } = await import("./db/seed");
    await resetDemo();
    emit("demo:reset", { at: new Date().toISOString() }); // open dashboards clear stale incidents
    return ok({});
  });
  app.post("/demo/rerun/:id", async (req) => {
    await runCoordinator((req.params as { id: string }).id);
    return ok({});
  });

  return app;
}

export async function start() {
  await migrate();
  const app = await buildServer();
  const io = new Server(app.server, { cors: { origin: "*" } });
  io.on("connection", (s) => {
    s.on("join", (room: string) => void s.join(room));
  });
  setIo(io);
  setInterval(() => void sweepTimeouts().catch((e) => console.error("sweep", e)), 2000);
  setInterval(() => void tick().catch((e) => console.error("tick", e)), 1000);
  await app.listen({ port: env.API_PORT, host: "0.0.0.0" });
  console.log(`PranRekha API on :${env.API_PORT}`);
  return app;
}

if (process.argv[1]?.endsWith("server.ts")) void start();
