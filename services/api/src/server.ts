import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { decodeRg1, fieldsFromFlags, IncidentFields, UpsertIncident, ulid } from "@pranrekha/shared";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { Server } from "socket.io";
import { z } from "zod";
import { analytics, publicTrack } from "./analytics";
import { audit, canViewIncident, identify, requireRole, safeEqual, verifyPin, type Principal } from "./auth";
import { emit, setIncidentAudienceResolver, setIo } from "./bus";
import {
  approveDispatch,
  claimsFor,
  confirmHandover,
  hospitalCandidates,
  hospitalRespond,
  rejectDispatch,
  retryHospitals,
  runCoordinator,
  scheduleCoordinator,
  sweepTimeouts,
} from "./coordinator";
import { crewJob, CrewStatus, incidentVitals, recordVitals, setCrewStatus, Vitals } from "./crew";
import { sql } from "./db";
import { migrate } from "./db/migrate";
import { env } from "./env";
import { addTranscript, appendEvent, getIncidentRow, incidentDetail, patchIncident, upsertIncident, type IncidentRow } from "./incidents";
import { tick } from "./simulator";
import { notifyVoice } from "./voiceBridge";

const ok = <T>(data: T) => ({ ok: true as const, data });
const fail = (reply: FastifyReply, code: number, error: string) => reply.code(code).send({ ok: false, error });
const who = (req: FastifyRequest) => req.principal?.name ?? "public";

const OPS = ["operator"] as const;

/** What an unauthenticated SOS sender may see about their own report: no other people's data. */
function publicView(i: IncidentRow) {
  return {
    id: i.id,
    status: i.status,
    priority: i.priority,
    track_token: i.track_token,
    channels: i.channels,
    location_confidence: i.location_confidence,
    location_label: i.location_label,
    human_takeover: i.human_takeover,
    created_at: i.created_at,
    updated_at: i.updated_at,
  };
}

export async function buildServer() {
  const app = Fastify({ logger: false, bodyLimit: 64 * 1024, trustProxy: false });
  const origins = env.WEB_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);

  await app.register(helmet, { crossOriginResourcePolicy: { policy: "cross-origin" } });
  await app.register(cors, {
    // native apps / curl send no Origin; browsers must be on the allowlist
    origin: (origin, cb) => cb(null, !origin || origins.includes(origin)),
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "OPTIONS"],
    allowedHeaders: ["content-type", "authorization", "x-webhook-secret"],
  });
  await app.register(jwt, { secret: env.JWT_SECRET, sign: { expiresIn: env.JWT_TTL } });
  app.addHook("onRequest", identify);
  await app.register(rateLimit, {
    global: true,
    hook: "preHandler", // after identify(), so signed-in staff get a higher allowance
    max: (req) => (req.principal ? 1200 : env.RATE_LIMIT_PUBLIC),
    timeWindow: "1 minute",
    keyGenerator: (req) => req.principal?.sub ?? req.ip,
    errorResponseBuilder: (_req, ctx) => ({ statusCode: 429, ok: false, error: `Too many requests — retry in ${Math.ceil(ctx.ttl / 1000)} s` }),
  });
  app.setErrorHandler((err: Error & { statusCode?: number; issues?: unknown }, _req, reply) => {
    if (err instanceof z.ZodError) return fail(reply, 400, err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const code = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    if (code >= 500) console.error(err);
    return fail(reply, code, code >= 500 ? "Internal error" : err.message);
  });

  app.get("/health", async () => ok({ service: "api", time: new Date().toISOString() }));

  // ---------- Auth
  app.get("/auth/demo-users", async () =>
    ok(
      await sql`SELECT u.id, u.name, u.role, u.hospital_id, h.name AS hospital_name, u.ambulance_id, a.callsign
        FROM users u LEFT JOIN hospitals h ON h.id=u.hospital_id LEFT JOIN ambulances a ON a.id=u.ambulance_id
        WHERE u.pin_hash IS NOT NULL ORDER BY u.role, u.name`,
    ),
  );
  app.post("/auth/login", { config: { rateLimit: { max: 10, timeWindow: "1 minute", keyGenerator: (r: FastifyRequest) => r.ip } } }, async (req, reply) => {
    const b = z.object({ user_id: z.string().min(1).max(64), pin: z.string().regex(/^\d{4,8}$/) }).parse(req.body);
    const [u] = await sql<{ id: string; name: string; role: Principal["role"]; hospital_id: string | null; ambulance_id: string | null; pin_hash: string | null }[]>`
      SELECT id, name, role, hospital_id, ambulance_id, pin_hash FROM users WHERE id=${b.user_id}`;
    const good = !!u && verifyPin(b.pin, u.pin_hash);
    await audit(u?.id ?? null, "login", good, req.ip);
    if (!good) return fail(reply, 401, "Wrong user or PIN");
    await sql`UPDATE users SET last_login_at=now() WHERE id=${u.id}`;
    const principal: Principal = { sub: u.id, name: u.name, role: u.role, hospital_id: u.hospital_id, ambulance_id: u.ambulance_id };
    return ok({ token: app.jwt.sign(principal), user: principal });
  });
  app.get("/auth/me", { preHandler: requireRole("operator", "hospital", "planner", "ambulance_crew") }, async (req) => ok(req.principal));

  // ---------- Incidents (staff)
  app.get("/incidents", { preHandler: requireRole("operator", "planner") }, async (req) => {
    const q = z.object({ active: z.string().optional() }).parse(req.query);
    const rows = q.active
      ? await sql`SELECT * FROM incidents WHERE status NOT IN ('closed','cancelled','handed_over') ORDER BY created_at DESC LIMIT 100`
      : await sql`SELECT * FROM incidents ORDER BY created_at DESC LIMIT 200`;
    return ok(rows);
  });

  app.get("/incidents/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!req.principal) return fail(reply, 401, "Sign in required");
    if (!(await canViewIncident(req.principal, id))) return fail(reply, 403, "Not involved in this incident");
    const d = await incidentDetail(id);
    if (!d) return fail(reply, 404, "not found");
    return ok({ ...d, allowed_claims: await claimsFor(id) });
  });

  /**
   * Idempotent upsert: app SOS, web SOS, voice tool calls, PTT and SMS all land here.
   * PUBLIC by design (a crash victim cannot log in). The client-generated ULID (80 random bits)
   * acts as the capability for that one report; responses to public callers are redacted.
   */
  app.put("/incidents/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)) return fail(reply, 400, "id must be a ULID");
    const p = UpsertIncident.safeParse({ ...(req.body as object), id });
    if (!p.success) return fail(reply, 400, p.error.message);
    const staff = req.principal && ["operator", "admin", "service"].includes(req.principal.role);
    if (p.data.channel === "operator" && !staff) return fail(reply, 403, "operator channel requires sign-in");
    const r = await upsertIncident({ ...p.data, is_demo: staff ? (req.body as { is_demo?: boolean }).is_demo : false });
    scheduleCoordinator(id, r.created ? 0 : 300);
    return ok({ incident: staff ? r.incident : publicView(r.incident), created: r.created, changed: r.changed });
  });

  /** Public: the SOS sender's own redacted status (knowing the ULID). */
  app.get("/sos/:id", async (req, reply) => {
    const inc = await getIncidentRow((req.params as { id: string }).id);
    if (!inc) return fail(reply, 404, "not found");
    const t = inc.track_token ? await publicTrack(inc.track_token) : null;
    const transcripts = await sql`SELECT speaker, text, at FROM transcripts WHERE incident_id=${inc.id} ORDER BY id DESC LIMIT 20`;
    return ok({ incident: publicView(inc), track: t, transcripts: transcripts.reverse() });
  });

  /** Public family / bystander status page. Confirmed milestones only, no PII. */
  app.get("/track/:token", async (req, reply) => {
    const { token } = req.params as { token: string };
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return fail(reply, 404, "not found");
    const t = await publicTrack(token);
    return t ? ok(t) : fail(reply, 404, "not found");
  });

  app.post("/incidents/:id/transcript", { preHandler: requireRole("operator") }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ speaker: z.enum(["caller", "agent", "operator"]), text: z.string().min(1).max(2000) }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await addTranscript(id, b.data.speaker, b.data.text);
    return ok({});
  });

  /** Cancel: staff always; a public sender only before an ambulance is confirmed (false alarm). */
  app.post("/incidents/:id/cancel", async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ reason: z.string().min(1).max(200), by: z.string().max(80).optional() }).parse(req.body);
    const inc = await getIncidentRow(id);
    if (!inc) return fail(reply, 404, "not found");
    const staff = req.principal && ["operator", "admin", "service"].includes(req.principal.role);
    if (!staff && !["reported", "triaged"].includes(inc.status))
      return fail(reply, 403, "An ambulance is already confirmed — please call 112 to cancel");
    if (["cancelled", "closed", "handed_over"].includes(inc.status)) return fail(reply, 409, `Already ${inc.status}`);
    await patchIncident(id, { status: "cancelled" });
    await sql`UPDATE hospital_requests SET status='cancelled' WHERE incident_id=${id} AND status IN ('sent','acknowledged')`;
    await sql`UPDATE dispatch_proposals SET status='superseded' WHERE incident_id=${id} AND status='proposed'`;
    if (inc.assigned_ambulance_id) await sql`UPDATE ambulances SET status='available', incident_id=NULL WHERE id=${inc.assigned_ambulance_id}`;
    const by = staff ? who(req) : "SOS sender";
    await appendEvent(id, "human", "incident.cancelled", `Cancelled by ${by}: ${b.reason}`, { by });
    return ok({});
  });

  // ---------- Voice / escalation (voice bot service token, or operator)
  app.post("/incidents/:id/escalate", { preHandler: requireRole("operator") }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ reason: z.string().min(1).max(300) }).parse(req.body);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await appendEvent(id, "ai", "voice.escalation_requested", `Voice agent requests human: ${b.reason}`, { reason: b.reason }, "safety");
    return ok({});
  });

  app.post("/incidents/:id/voice-event", { preHandler: requireRole("operator") }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ type: z.string().regex(/^voice\.[a-z_]+$/), message: z.string().min(1).max(400) }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await appendEvent(id, b.data.type === "voice.claim_blocked" ? "ai" : "system", b.data.type, b.data.message, {}, "voice");
    return ok({});
  });

  app.post("/incidents/:id/takeover", { preHandler: requireRole(...OPS) }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ active: z.boolean() }).parse(req.body);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    const operator = who(req);
    await patchIncident(id, { human_takeover: b.active });
    await appendEvent(id, "human", b.active ? "operator.joined" : "operator.left", b.active ? `${operator} took over the call` : `${operator} handed back to AI agent`, { by: operator });
    await fetch(`${env.VOICE_URL}/takeover/${id}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(env.SERVICE_TOKEN ? { authorization: `Bearer ${env.SERVICE_TOKEN}` } : {}) },
      body: JSON.stringify({ active: b.active, operator }),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
    return ok({});
  });

  /** Operator types; the bot speaks it in the operator's place (text takeover). */
  app.post("/incidents/:id/say", { preHandler: requireRole(...OPS) }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = z.object({ text: z.string().min(1).max(500) }).safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    await addTranscript(id, "operator", b.data.text);
    await notifyVoice(id, "operator.message", b.data.text);
    return ok({});
  });

  app.post("/incidents/:id/fields", { preHandler: requireRole(...OPS) }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const f = IncidentFields.safeParse(req.body);
    if (!f.success) return fail(reply, 400, f.error.message);
    if (!(await getIncidentRow(id))) return fail(reply, 404, "not found");
    const r = await upsertIncident({ id, channel: "operator", fields: f.data });
    scheduleCoordinator(id, 50);
    return ok(r.incident);
  });

  app.get("/incidents/:id/vitals", async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!(await canViewIncident(req.principal, id))) return fail(reply, req.principal ? 403 : 401, "Not allowed");
    return ok(await incidentVitals(id));
  });

  // ---------- Dispatch approval (human-in-the-loop)
  app.post("/dispatch/:pid/approve", { preHandler: requireRole(...OPS) }, async (req, reply) => {
    const r = await approveDispatch((req.params as { pid: string }).pid, who(req));
    return r.ok ? ok({}) : fail(reply, 409, r.error!);
  });
  app.post("/dispatch/:pid/reject", { preHandler: requireRole(...OPS) }, async (req, reply) => {
    const b = z.object({ reason: z.string().min(1).max(200) }).parse(req.body);
    const r = await rejectDispatch((req.params as { pid: string }).pid, who(req), b.reason);
    return r.ok ? ok({}) : fail(reply, 409, "Proposal not open");
  });

  // ---------- Hospitals
  app.get("/hospitals", async () => ok(await sql`SELECT * FROM hospitals ORDER BY trauma_level = 0, trauma_level, name`));
  const ownsHospital = (req: FastifyRequest, hid: string) =>
    req.principal && (["operator", "admin", "service"].includes(req.principal.role) || (req.principal.role === "hospital" && req.principal.hospital_id === hid));

  app.get("/hospitals/:hid/requests", { preHandler: requireRole("operator", "hospital") }, async (req, reply) => {
    const { hid } = req.params as { hid: string };
    if (!ownsHospital(req, hid)) return fail(reply, 403, "Not your hospital");
    return ok(
      await sql`SELECT r.*, i.priority, i.fields, i.triage, i.location_label, i.lat, i.lng, i.status AS incident_status, i.crew_status,
          i.created_at AS incident_created, i.destination_hospital_id, i.assigned_ambulance_id, a.callsign,
          (SELECT row_to_json(v) FROM vitals v WHERE v.incident_id=i.id ORDER BY v.at DESC LIMIT 1) AS latest_vitals,
          (SELECT duration_s - extract(epoch FROM now() - started_at) FROM ambulance_tracks t WHERE t.incident_id=i.id AND t.leg='to_hospital') AS eta_s
        FROM hospital_requests r JOIN incidents i ON i.id = r.incident_id LEFT JOIN ambulances a ON a.id=i.assigned_ambulance_id
        WHERE r.hospital_id = ${hid} ORDER BY r.sent_at DESC LIMIT 50`,
    );
  });
  app.post("/incidents/:id/hospitals/retry", { preHandler: requireRole("operator") }, async (req, reply) => {
    const r = await retryHospitals((req.params as { id: string }).id, who(req));
    return r.ok ? ok({ asked: r.asked }) : fail(reply, 409, r.error ?? "cannot retry");
  });

  app.post("/hospital-requests/:rid/respond", { preHandler: requireRole("hospital", "operator") }, async (req, reply) => {
    const { rid } = req.params as { rid: string };
    const b = z
      .object({
        decision: z.enum(["accepted", "declined", "acknowledged"]),
        reason_code: z.enum(["no_icu_bed", "no_neurosurgeon", "no_ot", "no_blood", "ct_down", "overwhelmed", "other"]).optional(),
        note: z.string().max(300).optional(),
      })
      .safeParse(req.body);
    if (!b.success) return fail(reply, 400, b.error.message);
    const [r] = await sql`SELECT hospital_id FROM hospital_requests WHERE id=${rid}`;
    if (!r) return fail(reply, 404, "not found");
    if (!ownsHospital(req, r.hospital_id as string)) return fail(reply, 403, "Not your hospital");
    if (b.data.decision === "declined" && !b.data.reason_code) return fail(reply, 400, "A decline needs a reason code");
    const note = [b.data.reason_code?.replace(/_/g, " "), b.data.note].filter(Boolean).join(" — ") || undefined;
    const res = await hospitalRespond(rid, b.data.decision, who(req), note);
    return res.ok ? ok({}) : fail(reply, 409, res.error!);
  });
  app.patch("/hospitals/:hid", { preHandler: requireRole("hospital", "operator") }, async (req, reply) => {
    const { hid } = req.params as { hid: string };
    if (!ownsHospital(req, hid)) return fail(reply, 403, "Not your hospital");
    const b = z
      .object({
        accepting: z.boolean().optional(),
        icu_beds: z.number().int().min(0).max(500).optional(),
        neurosurgery: z.boolean().optional(),
        ct_scan: z.boolean().optional(),
        blood_bank: z.boolean().optional(),
      })
      .strict()
      .parse(req.body);
    if (!Object.keys(b).length) return fail(reply, 400, "nothing to update");
    const [h] = await sql`UPDATE hospitals SET ${sql(b as never)}, updated_at=now() WHERE id=${hid} RETURNING *`;
    if (!h) return fail(reply, 404, "not found");
    emit("hospital:update", h);
    emit("hospital:update", h, `hosp:${hid}`);
    const changes = Object.entries(b).map(([k, v]) => `${k.replace("_", " ")}=${v}`).join(", ");
    await audit(req.principal?.sub ?? null, `hospital.capacity ${hid}: ${changes}`, true, req.ip);
    return ok(h);
  });
  app.post("/incidents/:id/handover", { preHandler: requireRole("hospital", "operator") }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const inc = await getIncidentRow(id);
    if (!inc) return fail(reply, 404, "not found");
    if (req.principal!.role === "hospital" && req.principal!.hospital_id !== inc.destination_hospital_id) return fail(reply, 403, "Not the receiving hospital");
    const r = await confirmHandover(id, who(req));
    return r.ok ? ok({}) : fail(reply, 409, "Incident not at hospital");
  });
  app.get("/incidents/:id/hospital-options", { preHandler: requireRole(...OPS) }, async (req, reply) => {
    const inc = await getIncidentRow((req.params as { id: string }).id);
    if (!inc || inc.lat == null) return fail(reply, 404, "no location");
    return ok(await hospitalCandidates(inc));
  });

  // ---------- Ambulance crew
  const crewUnit = (req: FastifyRequest) => req.principal?.ambulance_id ?? (req.query as { unit?: string }).unit;
  app.get("/crew/job", { preHandler: requireRole("ambulance_crew") }, async (req, reply) => {
    const unit = crewUnit(req);
    if (!unit) return fail(reply, 400, "No unit assigned to this login");
    const j = await crewJob(unit);
    return j ? ok(j) : fail(reply, 404, "unit not found");
  });
  app.post("/crew/status", { preHandler: requireRole("ambulance_crew") }, async (req, reply) => {
    const b = z.object({ status: CrewStatus }).parse(req.body);
    const unit = crewUnit(req);
    if (!unit) return fail(reply, 400, "No unit assigned to this login");
    const r = await setCrewStatus(unit, who(req), b.status);
    return r.ok ? ok({}) : fail(reply, 409, r.error!);
  });
  app.post("/crew/vitals", { preHandler: requireRole("ambulance_crew") }, async (req, reply) => {
    const v = Vitals.parse(req.body);
    const unit = crewUnit(req);
    if (!unit) return fail(reply, 400, "No unit assigned to this login");
    const r = await recordVitals(unit, who(req), v);
    return r.ok ? ok({ red_flags: r.red_flags }) : fail(reply, 409, r.error!);
  });

  // ---------- Ambulances / map state / reference data
  app.get("/ambulances", { preHandler: requireRole("operator", "planner", "ambulance_crew", "hospital") }, async () =>
    ok(await sql`SELECT * FROM ambulances ORDER BY type, callsign`),
  );
  app.get("/stations", { preHandler: requireRole("operator", "planner") }, async () => ok(await sql`SELECT * FROM stations ORDER BY kind, name`));
  app.get("/users", { preHandler: requireRole("operator") }, async () =>
    ok(await sql`SELECT id, name, role, phone, hospital_id, ambulance_id, language, last_login_at FROM users ORDER BY role, name`),
  );
  app.get("/places", async () => ok(await sql`SELECT * FROM places ORDER BY name`));
  /** Cited Ganjam reference figures (published data; every value carries its source). */
  const refPath = resolve(import.meta.dirname, "../../../data/ganjam_reference.json");
  app.get("/reference", async (_req, reply) => {
    try {
      return ok(JSON.parse(readFileSync(refPath, "utf8")));
    } catch {
      return fail(reply, 404, "reference data missing");
    }
  });
  /** Public map layers for the dashboards: corridors and landmarks (OSM, ODbL). */
  app.get("/layers/:name", async (req, reply) => {
    const files: Record<string, string> = { corridors: "corridors.geojson", landmarks: "osm_landmarks.json" };
    const f = files[(req.params as { name: string }).name];
    if (!f) return fail(reply, 404, "unknown layer");
    try {
      reply.header("cache-control", "public, max-age=3600");
      return ok(JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../data", f), "utf8")));
    } catch {
      return fail(reply, 404, "layer not downloaded");
    }
  });

  // ---------- SMS gateway webhook (android-sms-gateway compatible shape; local mock)
  app.post("/sms/inbound", async (req, reply) => {
    if (env.SMS_WEBHOOK_SECRET) {
      const s = req.headers["x-webhook-secret"];
      const staff = req.principal && ["operator", "admin", "service"].includes(req.principal.role);
      if (!staff && (typeof s !== "string" || !safeEqual(s, env.SMS_WEBHOOK_SECRET))) return fail(reply, 401, "bad webhook secret");
    }
    const b = z
      .object({
        payload: z.object({ message: z.string().max(1600), phoneNumber: z.string().max(20).optional(), receivedAt: z.string().optional() }).optional(),
        message: z.string().max(1600).optional(),
        from: z.string().max(20).optional(),
      })
      .parse(req.body);
    const text = b.payload?.message ?? b.message ?? "";
    if (!text.trim()) return fail(reply, 400, "empty SMS");
    const phone = b.payload?.phoneNumber ?? b.from ?? null;
    const m = decodeRg1(text);
    await sql`INSERT INTO sms_messages (direction, phone, body, incident_id, parsed) VALUES ('in', ${phone}, ${text}, ${m?.id ?? null}, ${!!m})`;
    if (!m) {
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
    return ok({ incident_id: m.id, parsed: true, created: r.created, reply: reply_text });
  });
  app.get("/sms", { preHandler: requireRole(...OPS) }, async () => ok(await sql`SELECT * FROM sms_messages ORDER BY id DESC LIMIT 50`));

  // ---------- KPIs & analytics
  app.get("/kpis", { preHandler: requireRole("operator", "planner") }, async () => {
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
  app.get("/analytics", { preHandler: requireRole("operator", "planner") }, async (req) => {
    const q = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) }).parse(req.query);
    return ok(await analytics(q.days));
  });

  // ---------- Planning proxies (geo service)
  for (const path of ["coverage", "optimize", "whatif", "corridors", "segments", "blackspots"]) {
    app.post(`/planning/${path}`, { preHandler: requireRole("planner", "operator") }, async (req, reply) => {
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
  app.post("/demo/reset", { preHandler: requireRole(...OPS) }, async (req) => {
    const { resetDemo } = await import("./db/seed");
    await resetDemo();
    await audit(req.principal?.sub ?? null, "demo.reset", true, req.ip);
    emit("demo:reset", { at: new Date().toISOString() });
    return ok({});
  });
  app.post("/demo/rerun/:id", { preHandler: requireRole(...OPS) }, async (req) => {
    await runCoordinator((req.params as { id: string }).id);
    return ok({});
  });

  return app;
}

/** Rooms a socket may join, decided server-side from its credential (never from the client). */
export async function roomsFor(app: Awaited<ReturnType<typeof buildServer>>, auth: { token?: string; track?: string }): Promise<string[]> {
  if (auth.token) {
    if (env.SERVICE_TOKEN && safeEqual(auth.token, env.SERVICE_TOKEN)) return ["ops"];
    try {
      const p = app.jwt.verify<Principal>(auth.token);
      if (["operator", "admin", "planner"].includes(p.role)) return ["ops"];
      if (p.role === "hospital" && p.hospital_id) return [`hosp:${p.hospital_id}`];
      if (p.role === "ambulance_crew" && p.ambulance_id) return [`crew:${p.ambulance_id}`];
    } catch {
      return [];
    }
  }
  if (auth.track && /^[A-Za-z0-9_-]{16,64}$/.test(auth.track)) {
    const [r] = await sql`SELECT 1 FROM incidents WHERE track_token=${auth.track}`;
    if (r) return [`track:${auth.track}`];
  }
  return [];
}

export async function start() {
  await migrate();
  const app = await buildServer();
  const origins = env.WEB_ORIGINS.split(",").map((s) => s.trim());
  const io = new Server(app.server, { cors: { origin: origins }, maxHttpBufferSize: 16 * 1024 });
  io.on("connection", async (s) => {
    const rooms = await roomsFor(app, (s.handshake.auth ?? {}) as { token?: string; track?: string });
    if (!rooms.length) {
      s.emit("auth:error", { error: "unauthorised socket" });
      s.disconnect(true);
      return;
    }
    for (const r of rooms) await s.join(r);
    s.emit("auth:ok", { rooms });
  });
  setIo(io);
  setIncidentAudienceResolver(async (id) => {
    const [i] = await sql`SELECT assigned_ambulance_id, track_token FROM incidents WHERE id=${id}`;
    const hs = await sql`SELECT DISTINCT hospital_id FROM hospital_requests WHERE incident_id=${id}`;
    return { hospitals: hs.map((h) => h.hospital_id as string), ambulance: (i?.assigned_ambulance_id as string) ?? null, track: (i?.track_token as string) ?? null };
  });
  setInterval(() => void sweepTimeouts().catch((e) => console.error("sweep", e)), 2000);
  setInterval(() => void tick().catch((e) => console.error("tick", e)), 1000);
  await app.listen({ port: env.API_PORT, host: "0.0.0.0" });
  console.log(`PranRekha API on :${env.API_PORT}`);
  return app;
}

if (process.argv[1]?.endsWith("server.ts")) void start();
