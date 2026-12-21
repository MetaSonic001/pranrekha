import {
  allowedClaims,
  escalationReasons,
  nearestResponders,
  rankAmbulances,
  rankHospitals,
  triage,
  ulid,
  type AmbulanceCandidate,
  type HospitalCandidate,
  type TriageResult,
} from "@pranrekha/shared";
import { agenciesAgent, notifyFamily } from "./agencies";
import { sql } from "./db";
import { env } from "./env";
import { matrix, snap } from "./geo";
import { appendEvent, getIncidentRow, patchIncident, type IncidentRow } from "./incidents";
import { groqChat } from "./llm";
import { notifyVoice } from "./voiceBridge";

/**
 * Coordinator: runs specialised agents IN PARALLEL on one shared incident record.
 * Agents propose; humans (operator, hospital) and adapters confirm.
 */
const locks = new Map<string, Promise<void>>();
const timers = new Map<string, NodeJS.Timeout>();

export function scheduleCoordinator(id: string, delayMs = 250): void {
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      void runCoordinator(id);
    }, delayMs),
  );
}

export async function runCoordinator(id: string): Promise<void> {
  const prev = locks.get(id) ?? Promise.resolve();
  const next = prev.then(() => coordinate(id)).catch((e) => console.error("coordinator", id, e));
  locks.set(id, next);
  await next;
}

const TERMINAL = new Set(["handed_over", "closed", "cancelled"]);

async function coordinate(id: string): Promise<void> {
  let inc = await getIncidentRow(id);
  if (!inc || TERMINAL.has(inc.status)) return;

  // --- Triage agent (deterministic rules) runs first: others depend on priority
  const t = triage(inc.fields);
  const prevT = inc.triage as TriageResult | null;
  if (!prevT || prevT.priority !== t.priority || JSON.stringify(prevT.rules) !== JSON.stringify(t.rules)) {
    inc = await patchIncident(id, {
      triage: t,
      priority: t.priority,
      status: inc.status === "reported" ? "triaged" : inc.status,
    });
    await appendEvent(
      id,
      "system",
      "triage.updated",
      `Priority ${t.priority}${prevT && prevT.priority !== t.priority ? ` (was ${prevT.priority})` : ""}: ${t.rules[0] ?? "default rules"}`,
      { ...t },
      "triage",
    );
    if (prevT && prevT.priority !== t.priority) await retarget(inc, t);
  }

  await Promise.allSettled([
    locationAgent(inc),
    safetyAgent(inc, t),
    dispatchAgent(inc, t),
    hospitalAgent(inc, t),
    documentationAgent(inc, t),
    agenciesAgent(inc, t),
    notifyFamily(inc),
  ]);
}

/** Priority changed: withdraw proposals/requests that no longer fit the clinical need. */
async function retarget(inc: IncidentRow, t: TriageResult): Promise<void> {
  const open = await sql<{ id: string; ambulance_id: string; callsign: string }[]>`
    SELECT p.id, p.ambulance_id, a.callsign FROM dispatch_proposals p JOIN ambulances a ON a.id=p.ambulance_id
    WHERE p.incident_id=${inc.id} AND p.status='proposed'`;
  if (open.length && inc.lat != null && inc.lng != null) {
    const top = (await rankAmbulanceCandidates(inc, t, []))[0];
    for (const p of open) {
      if (top && top.item.id !== p.ambulance_id) {
        await sql`UPDATE dispatch_proposals SET status='superseded' WHERE id=${p.id} AND status='proposed'`;
        await appendEvent(inc.id, "ai", "dispatch.superseded", `${p.callsign} withdrawn: ${t.priority} need is better met by ${top.item.callsign} — re-proposing`, {}, "dispatch");
      } else {
        await sql`UPDATE dispatch_proposals SET reasons=${sql.json(top?.reasons ?? [])} WHERE id=${p.id}`;
        await appendEvent(inc.id, "ai", "dispatch.reconfirmed", `${p.callsign} still the best option for ${t.priority} (${top?.reasons[0] ?? ""})`, {}, "dispatch");
      }
    }
  }
  if (inc.lat == null) return;
  const ranked = rankHospitals(await hospitalCandidates(inc), t);
  const pending = await sql<{ id: string; hospital_id: string }[]>`SELECT id, hospital_id FROM hospital_requests WHERE incident_id=${inc.id} AND status IN ('sent','acknowledged')`;
  for (const r of pending) {
    if (ranked.find((x) => x.item.id === r.hospital_id)?.eligible) continue;
    await sql`UPDATE hospital_requests SET status='cancelled' WHERE id=${r.id}`;
    const [h] = await sql`SELECT name FROM hospitals WHERE id=${r.hospital_id}`;
    await appendEvent(inc.id, "ai", "hospital.request_withdrawn", `Withdrew request to ${h?.name}: cannot give definitive care for ${t.priority} (no transfer allowed after stabilisation)`, {}, "hospital");
  }
}

// ---------------- Location agent
async function locationAgent(inc: IncidentRow): Promise<void> {
  const loc = inc.fields.location;
  if (inc.lat == null || inc.lng == null) {
    if (loc?.text || loc?.landmark) {
      const g = await gazetteer(`${loc.text ?? ""} ${loc.landmark ?? ""}`);
      if (g && inc.location_confidence !== "approximate") {
        await sql`UPDATE incidents SET lat=${g.lat}, lng=${g.lng}, location_confidence='approximate', location_label=${`≈ ${g.name} (from caller description)`} WHERE id=${inc.id}`;
        await appendEvent(inc.id, "ai", "location.resolved", `Location approximated from description: near ${g.name}. Ask caller to confirm.`, g, "location");
        scheduleCoordinator(inc.id);
      }
    }
    return;
  }
  if (inc.location_confidence === "approximate" && loc?.lat == null) return;
  const acc = loc?.accuracy_m;
  const confidence = acc != null && acc <= 50 ? "high" : acc != null && acc <= 300 ? "medium" : loc?.highway || loc?.landmark ? "medium" : "medium";
  if (inc.location_label && inc.location_confidence === confidence) return;
  const s = await snap({ lat: inc.lat, lng: inc.lng });
  const parts = [s?.label, loc?.direction ? `towards ${loc.direction.replace(/^towards\s+/i, "")}` : null, loc?.landmark ? `near ${loc.landmark}` : null].filter(Boolean);
  const label = parts.join(" · ") || `${inc.lat.toFixed(5)}, ${inc.lng.toFixed(5)}`;
  await sql`UPDATE incidents SET location_label=${label}, location_confidence=${confidence} WHERE id=${inc.id}`;
  await appendEvent(inc.id, "ai", "location.resolved", `Location ${confidence} confidence: ${label}`, { label, confidence, snap: s }, "location");
}

async function gazetteer(text: string): Promise<{ name: string; lat: number; lng: number } | null> {
  const q = text.toLowerCase();
  const places = await sql<{ name: string; lat: number; lng: number }[]>`SELECT name, lat, lng FROM places`;
  let best: { name: string; lat: number; lng: number } | null = null;
  for (const p of places) if (q.includes(p.name.toLowerCase()) && (!best || p.name.length > best.name.length)) best = p;
  return best;
}

// ---------------- Safety & escalation agent
async function safetyAgent(inc: IncidentRow, t: TriageResult): Promise<void> {
  const reasons = escalationReasons({
    callerAskedHuman: false,
    unintelligibleTurns: 0,
    locationAttempts: 0,
    locationResolved: inc.lat != null,
    callSeconds: (Date.now() - new Date(inc.created_at).getTime()) / 1000,
    coreFieldsComplete: t.missing.length === 0,
    pipelineErrors: 0,
    redFlag: t.priority === "P1",
  });
  if (t.missing.length) reasons.push(`Missing: ${t.missing.join(", ")}`);
  if (t.needs_fire) reasons.push("Fire & rescue required — notify Odisha Fire Services (SIM)");
  if (JSON.stringify(reasons) === JSON.stringify(inc.escalation)) return;
  await patchIncident(inc.id, { escalation: reasons });
  if (reasons.length) await appendEvent(inc.id, "ai", "safety.flags", reasons.join(" · "), { reasons }, "safety");
}

// ---------------- Dispatch agent
async function ambulanceCandidates(inc: IncidentRow, exclude: string[]) {
  const ambs = await sql<{ id: string; callsign: string; type: AmbulanceCandidate["type"]; status: AmbulanceCandidate["status"]; lat: number; lng: number; is_simulated: boolean; base_name: string }[]>`
    SELECT * FROM ambulances WHERE status = 'available'`;
  const pool = ambs.filter((a) => !exclude.includes(a.id));
  if (!pool.length) return { cands: [] as AmbulanceCandidate[], ambs, source: "none" };
  const m = await matrix(pool.map((a) => ({ lat: a.lat, lng: a.lng })), [{ lat: inc.lat!, lng: inc.lng! }]);
  const cands: AmbulanceCandidate[] = pool.map((a, i) => ({
    id: a.id,
    callsign: a.callsign,
    type: a.type,
    status: a.status,
    eta_min: m.minutes[i]?.[0] != null ? Math.round(m.minutes[i]![0]! * 10) / 10 : null,
    distance_km: m.km[i]?.[0] != null ? Math.round(m.km[i]![0]! * 10) / 10 : null,
    is_simulated: a.is_simulated,
  }));
  return { cands, ambs, source: m.source };
}
async function rankAmbulanceCandidates(inc: IncidentRow, t: TriageResult, exclude: string[]) {
  const { cands } = await ambulanceCandidates(inc, exclude);
  return rankAmbulances(cands, t).filter((r) => r.eligible);
}

async function dispatchAgent(inc: IncidentRow, t: TriageResult): Promise<void> {
  if (inc.lat == null || inc.lng == null) return;
  if (!["reported", "triaged", "dispatch_proposed"].includes(inc.status)) return;
  const [open] = await sql`SELECT id FROM dispatch_proposals WHERE incident_id=${inc.id} AND status IN ('proposed','approved','acknowledged')`;
  if (open) return;
  const rejected = (await sql<{ ambulance_id: string }[]>`SELECT ambulance_id FROM dispatch_proposals WHERE incident_id=${inc.id} AND status='rejected'`).map((r) => r.ambulance_id);
  const { cands, ambs, source } = await ambulanceCandidates(inc, rejected);
  if (!cands.length) {
    await appendEvent(inc.id, "ai", "dispatch.no_resource", "No available ambulance in pool — escalate to 108 district control (SIM)", {}, "dispatch");
    return;
  }
  const ranked = rankAmbulances(cands, t).filter((r) => r.eligible);
  const top = ranked[0];
  if (!top) return;
  const pid = ulid();
  // re-check inside insert to avoid racing duplicate proposals
  const [created] = await sql`
    INSERT INTO dispatch_proposals (id, incident_id, ambulance_id, eta_min, distance_km, reasons, alternatives)
    SELECT ${pid}, ${inc.id}, ${top.item.id}, ${top.item.eta_min}, ${top.item.distance_km}, ${sql.json(top.reasons)},
           ${sql.json(ranked.slice(1, 4).map((r) => ({ callsign: r.item.callsign, type: r.item.type, eta_min: r.item.eta_min, reasons: r.reasons })) as never)}
    WHERE NOT EXISTS (SELECT 1 FROM dispatch_proposals WHERE incident_id=${inc.id} AND status IN ('proposed','approved','acknowledged'))
    RETURNING id`;
  if (!created) return;
  await patchIncident(inc.id, { status: "dispatch_proposed" });
  const base = ambs.find((a) => a.id === top.item.id)?.base_name ?? "";
  await appendEvent(
    inc.id,
    "ai",
    "dispatch.proposed",
    `Proposed ${top.item.callsign} (${top.item.type}) from ${base}, ETA ${top.item.eta_min} min — awaiting operator approval`,
    { proposal_id: pid, ambulance: top.item, reasons: top.reasons, eta_source: source },
    "dispatch",
  );
  // First responders informed in parallel (informational, SIM)
  const fr = nearestResponders(cands);
  if (fr.length)
    await appendEvent(inc.id, "ai", "responder.alerted", `Alerted trained first responder(s): ${fr.map((f) => `${f.callsign} (${f.eta_min} min)`).join(", ")} (SIM)`, { responders: fr }, "dispatch");
}

// ---------------- Hospital coordination agent
export async function hospitalCandidates(inc: IncidentRow): Promise<HospitalCandidate[]> {
  const hs = await sql<{
    id: string; name: string; lat: number; lng: number; trauma_level: 0 | 1 | 2 | 3; emergency_24x7: boolean; icu_beds: number;
    neurosurgery: boolean; orthopaedics: boolean; blood_bank: boolean; ct_scan: boolean; empanelled: boolean; accepting: boolean; is_simulated: boolean;
  }[]>`SELECT * FROM hospitals WHERE emergency_24x7`;
  const m = await matrix([{ lat: inc.lat!, lng: inc.lng! }], hs.map((h) => ({ lat: h.lat, lng: h.lng })), "car");
  return hs.map((h, i) => ({
    id: h.id,
    name: h.name,
    eta_min: m.minutes[0]?.[i] != null ? Math.round(m.minutes[0]![i]! * 10) / 10 : null,
    distance_km: m.km[0]?.[i] != null ? Math.round(m.km[0]![i]! * 10) / 10 : null,
    capability: {
      trauma_level: h.trauma_level,
      emergency_24x7: h.emergency_24x7,
      icu_beds: h.icu_beds,
      neurosurgery: h.neurosurgery,
      orthopaedics: h.orthopaedics,
      blood_bank: h.blood_bank,
      ct_scan: h.ct_scan,
    },
    empanelled: h.empanelled,
    accepting: h.accepting,
    is_simulated: h.is_simulated,
  }));
}

function preArrivalSummary(inc: IncidentRow, t: TriageResult): string {
  const f = inc.fields;
  const yn = (v?: string) => (v === "yes" ? "yes" : v === "no" ? "no" : "unknown");
  return [
    `${t.priority} road crash${f.vehicle_type && f.vehicle_type !== "unknown" ? ` (${f.vehicle_type.replace("_", "-")})` : ""}, ${f.victims ?? "?"} victim(s).`,
    `Conscious: ${yn(f.conscious)}. Breathing: ${yn(f.breathing)}. Severe bleeding: ${yn(f.severe_bleeding)}. Head injury: ${yn(f.head_injury)}. Trapped: ${yn(f.trapped)}.`,
    f.injury_notes ? `Notes: ${f.injury_notes}.` : "",
    `Location: ${inc.location_label ?? "being confirmed"}.`,
    `Can your emergency department receive this patient?`,
  ]
    .filter(Boolean)
    .join(" ");
}

async function hospitalAgent(inc: IncidentRow, t: TriageResult): Promise<void> {
  if (inc.lat == null || inc.lng == null) return;
  if (["at_hospital", ...TERMINAL].includes(inc.status)) return;
  const reqs = await sql<{ id: string; hospital_id: string; status: string }[]>`SELECT id, hospital_id, status FROM hospital_requests WHERE incident_id=${inc.id}`;
  const accepted = reqs.find((r) => r.status === "accepted");
  const pending = reqs.filter((r) => r.status === "sent" || r.status === "acknowledged");
  const cands = await hospitalCandidates(inc);
  const ranked = rankHospitals(cands, t);
  if (accepted) {
    const stillOk = ranked.find((r) => r.item.id === accepted.hospital_id)?.eligible;
    if (stillOk) return;
    await sql`UPDATE hospital_requests SET status='cancelled' WHERE id=${accepted.id}`;
    await patchIncident(inc.id, { destination_hospital_id: null });
    await appendEvent(inc.id, "ai", "hospital.reselect", `Condition escalated to ${t.priority}: accepted hospital no longer suitable — re-coordinating`, {}, "hospital");
  } else if (pending.length >= 2) return;
  const tried = new Set(reqs.map((r) => r.hospital_id));
  const need = 2 - pending.length;
  const nextUp = ranked.filter((r) => r.eligible && !tried.has(r.item.id)).slice(0, need);
  if (!nextUp.length) {
    if (!pending.length && !accepted)
      await appendEvent(inc.id, "ai", "hospital.none_eligible", "No eligible hospital left to ask — operator must call district trauma coordinator", {}, "hospital");
    return;
  }
  const summary = preArrivalSummary(inc, t);
  const deadline = new Date(Date.now() + env.HOSPITAL_TIMEOUT_S * 1000);
  // Parallel requests, one controlled contact per hospital
  await Promise.all(
    nextUp.map(async (r, i) => {
      const rid = ulid();
      const [ins] = await sql`
        INSERT INTO hospital_requests (id, incident_id, hospital_id, rank, eta_min, reasons, summary, deadline_at)
        SELECT ${rid}, ${inc.id}, ${r.item.id}, ${reqs.length + i + 1}, ${r.item.eta_min}, ${sql.json(r.reasons)}, ${summary}, ${deadline}
        WHERE NOT EXISTS (SELECT 1 FROM hospital_requests WHERE incident_id=${inc.id} AND hospital_id=${r.item.id})
        RETURNING id`;
      if (!ins) return;
      await appendEvent(
        inc.id,
        "ai",
        "hospital.request_sent",
        `Asked ${r.item.name} to receive patient (ETA ${r.item.eta_min} min). Reply due in ${env.HOSPITAL_TIMEOUT_S}s`,
        { request_id: rid, hospital_id: r.item.id, reasons: r.reasons },
        "hospital",
      );
    }),
  );
}

// ---------------- Documentation agent (LLM summary; template fallback)
const lastDoc = new Map<string, string>();
async function documentationAgent(inc: IncidentRow, t: TriageResult): Promise<void> {
  const key = JSON.stringify([inc.fields, t.priority, inc.location_label]);
  if (lastDoc.get(inc.id) === key) return;
  lastDoc.set(inc.id, key);
  // Keep open hospital requests in sync with what the caller has since told us (no stale "Breathing: unknown").
  await sql`UPDATE hospital_requests SET summary=${preArrivalSummary(inc, t)} WHERE incident_id=${inc.id} AND status IN ('sent','acknowledged')`;
  const template = preArrivalSummary(inc, t).replace(" Can your emergency department receive this patient?", "");
  const llm = await groqChat({
    model: env.LLM_MODEL_SMART,
    system:
      "You write a 2-sentence factual handover summary of a road-crash incident for an emergency control room in India. Use ONLY the facts given. Never invent injuries, times or names. Plain English.",
    user: JSON.stringify({ fields: inc.fields, priority: t.priority, rules: t.rules, location: inc.location_label }),
    maxTokens: 400,
  });
  const summary = llm?.trim() || template;
  await patchIncident(inc.id, { summary });
  await appendEvent(inc.id, "ai", "doc.summary", summary, { source: llm ? "llm" : "template" }, "documentation");
}

// ---------------- Human & adapter actions
export async function approveDispatch(proposalId: string, operator: string): Promise<{ ok: boolean; error?: string }> {
  const [p] = await sql<{ id: string; incident_id: string; ambulance_id: string; status: string }[]>`
    UPDATE dispatch_proposals SET status='approved', decided_by=${operator}, decided_at=now()
    WHERE id=${proposalId} AND status='proposed' RETURNING *`;
  if (!p) return { ok: false, error: "Proposal not open" };
  const [amb] = await sql`UPDATE ambulances SET status='busy', incident_id=${p.incident_id} WHERE id=${p.ambulance_id} AND status='available' RETURNING callsign`;
  if (!amb) {
    await sql`UPDATE dispatch_proposals SET status='superseded' WHERE id=${p.id}`;
    await appendEvent(p.incident_id, "system", "dispatch.superseded", "Ambulance no longer available — re-proposing", {}, "dispatch");
    scheduleCoordinator(p.incident_id);
    return { ok: false, error: "Ambulance no longer available" };
  }
  await patchIncident(p.incident_id, { assigned_ambulance_id: p.ambulance_id });
  await appendEvent(p.incident_id, "human", "dispatch.approved", `${operator} approved dispatch of ${amb.callsign}`, { proposal_id: p.id, operator });
  // 108 adapter (SIMULATED) acknowledges, then the ambulance starts moving.
  setTimeout(() => void acknowledgeDispatch(p.incident_id, p.id, p.ambulance_id, amb.callsign as string), 1200);
  return { ok: true };
}

async function acknowledgeDispatch(incidentId: string, proposalId: string, ambulanceId: string, callsign: string): Promise<void> {
  await sql`UPDATE dispatch_proposals SET status='acknowledged' WHERE id=${proposalId}`;
  await patchIncident(incidentId, { status: "dispatched" });
  await appendEvent(incidentId, "adapter", "dispatch.acknowledged", `108 control (SIM adapter) acknowledged: ${callsign} en route`, { ambulance_id: ambulanceId });
  const { startLeg } = await import("./simulator");
  await startLeg(incidentId, ambulanceId, "to_scene");
  await notifyVoice(incidentId, "dispatch.acknowledged");
}

export async function rejectDispatch(proposalId: string, operator: string, reason: string): Promise<{ ok: boolean }> {
  const [p] = await sql`UPDATE dispatch_proposals SET status='rejected', decided_by=${operator}, decided_at=now(), reject_reason=${reason}
    WHERE id=${proposalId} AND status='proposed' RETURNING incident_id`;
  if (!p) return { ok: false };
  await appendEvent(p.incident_id as string, "human", "dispatch.rejected", `${operator} rejected proposal: ${reason}`, { proposal_id: proposalId });
  await patchIncident(p.incident_id as string, { status: "triaged" });
  scheduleCoordinator(p.incident_id as string, 50);
  return { ok: true };
}

export async function hospitalRespond(
  requestId: string,
  decision: "accepted" | "declined" | "acknowledged",
  responder: string,
  note?: string,
): Promise<{ ok: boolean; error?: string }> {
  const [r] = await sql<{ id: string; incident_id: string; hospital_id: string; status: string }[]>`
    UPDATE hospital_requests SET status=${decision}, responder_name=${responder}, response_note=${note ?? null}, responded_at=now()
    WHERE id=${requestId} AND status IN ('sent','acknowledged') RETURNING *`;
  if (!r) return { ok: false, error: "Request not open" };
  const [h] = await sql`SELECT name FROM hospitals WHERE id=${r.hospital_id}`;
  const name = h?.name as string;
  if (decision === "acknowledged") {
    await appendEvent(r.incident_id, "human", "hospital.acknowledged", `${name}: ${responder} is reviewing`, { request_id: r.id });
    return { ok: true };
  }
  if (decision === "accepted") {
    const inc = await getIncidentRow(r.incident_id);
    if (inc?.destination_hospital_id) {
      await sql`UPDATE hospital_requests SET status='cancelled' WHERE id=${r.id}`;
      await appendEvent(r.incident_id, "system", "hospital.thanks", `${name} also accepted — not needed, released with thanks`, {});
      return { ok: true };
    }
    await patchIncident(r.incident_id, { destination_hospital_id: r.hospital_id });
    await appendEvent(r.incident_id, "human", "hospital.accepted", `${name} ACCEPTED (confirmed by ${responder})${note ? `: ${note}` : ""}`, {
      request_id: r.id,
      hospital_id: r.hospital_id,
      responder,
    });
    const others = await sql`UPDATE hospital_requests SET status='cancelled' WHERE incident_id=${r.incident_id} AND status IN ('sent','acknowledged') RETURNING hospital_id`;
    if (others.length) await appendEvent(r.incident_id, "system", "hospital.others_released", `Released ${others.length} other pending request(s)`, {});
    await notifyVoice(r.incident_id, "hospital.accepted");
    const { maybeStartTransport } = await import("./simulator");
    await maybeStartTransport(r.incident_id);
  } else {
    await appendEvent(r.incident_id, "human", "hospital.declined", `${name} declined (${responder})${note ? `: ${note}` : ""} — escalating to next`, { request_id: r.id });
    scheduleCoordinator(r.incident_id, 50);
  }
  return { ok: true };
}

/**
 * Operator action when every eligible hospital has gone quiet: ask the best
 * timed-out hospitals again (by original rank) with a fresh deadline.
 * Declines are not re-asked; a hospital that said no keeps its reason.
 */
export async function retryHospitals(incidentId: string, operator: string): Promise<{ ok: boolean; error?: string; asked?: number }> {
  const inc = await getIncidentRow(incidentId);
  if (!inc) return { ok: false, error: "not found" };
  if (inc.destination_hospital_id) return { ok: false, error: "A hospital has already accepted" };
  if (["at_hospital", ...TERMINAL].includes(inc.status)) return { ok: false, error: "Incident is past hospital selection" };
  const open = await sql`SELECT 1 FROM hospital_requests WHERE incident_id=${incidentId} AND status IN ('sent','acknowledged') LIMIT 1`;
  if (open.length) return { ok: false, error: "Requests are still open; wait for replies or the deadline" };
  const deadline = new Date(Date.now() + env.HOSPITAL_TIMEOUT_S * 1000);
  const rows = await sql<{ id: string; hospital_id: string }[]>`
    UPDATE hospital_requests SET status='sent', deadline_at=${deadline}, responded_at=NULL
    WHERE id IN (SELECT id FROM hospital_requests WHERE incident_id=${incidentId} AND status='timed_out' ORDER BY rank LIMIT 2)
    RETURNING id, hospital_id`;
  if (!rows.length) return { ok: false, error: "No timed-out hospital to ask again" };
  for (const r of rows) {
    const [h] = await sql`SELECT name FROM hospitals WHERE id=${r.hospital_id}`;
    await appendEvent(incidentId, "human", "hospital.request_resent", `${operator} asked ${h?.name} again. Reply due in ${env.HOSPITAL_TIMEOUT_S}s`, { request_id: r.id, hospital_id: r.hospital_id, operator }, "hospital");
  }
  return { ok: true, asked: rows.length };
}

/** Sweeper: closed-loop timeouts. */
export async function sweepTimeouts(): Promise<void> {
  const expired = await sql<{ id: string; incident_id: string; hospital_id: string }[]>`
    UPDATE hospital_requests SET status='timed_out', responded_at=now()
    WHERE status IN ('sent','acknowledged') AND deadline_at < now() RETURNING id, incident_id, hospital_id`;
  for (const e of expired) {
    const [h] = await sql`SELECT name FROM hospitals WHERE id=${e.hospital_id}`;
    await appendEvent(e.incident_id, "system", "hospital.timed_out", `${h?.name} did not respond in time — escalating to next hospital`, { request_id: e.id });
    scheduleCoordinator(e.incident_id, 50);
  }
}

export async function confirmHandover(incidentId: string, by: string): Promise<{ ok: boolean }> {
  const inc = await getIncidentRow(incidentId);
  if (!inc || inc.status !== "at_hospital") return { ok: false };
  await patchIncident(incidentId, { status: "handed_over" });
  await appendEvent(incidentId, "human", "handover.confirmed", `Patient handed over — confirmed by ${by}`, { by });
  if (inc.assigned_ambulance_id) {
    await sql`UPDATE ambulances SET status='available', incident_id=NULL WHERE id=${inc.assigned_ambulance_id}`;
  }
  const events = await sql<{ type: string; at: string }[]>`SELECT type, at FROM incident_events WHERE incident_id=${incidentId} ORDER BY seq`;
  const at = (type: string) => events.find((e) => e.type === type)?.at ?? null;
  const packet = {
    scheme: "PM-RAHAT cashless treatment (SIMULATED packet — no real eDAR/TMS API)",
    incident_ref: incidentId,
    edar_victim_ref: `SIM-EDAR-${incidentId.slice(-8)}`,
    crash_time: inc.created_at,
    location: { lat: inc.lat, lng: inc.lng, label: inc.location_label },
    receiving_hospital_id: inc.destination_hospital_id,
    timestamps: {
      reported: at("incident.created"),
      dispatch_ack: at("dispatch.acknowledged"),
      on_scene: at("ambulance.on_scene"),
      hospital_accepted: at("hospital.accepted"),
      at_hospital: at("ambulance.at_hospital"),
      handover: new Date().toISOString(),
    },
    note: "Eligibility is decided by police confirmation in eDAR and NHA TMS — PranRekha only preserves the record.",
  };
  await appendEvent(incidentId, "system", "handover.packet", "PM-RAHAT / eDAR handover packet prepared (SIM)", packet);
  return { ok: true };
}

export async function claimsFor(incidentId: string) {
  const ev = await sql<{ type: string; actor: string }[]>`SELECT type, actor FROM incident_events WHERE incident_id=${incidentId}`;
  return [...allowedClaims(ev)];
}
