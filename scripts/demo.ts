/**
 * PranRekha demo scenarios — drive the REAL API so the demo/video is reproducible.
 *
 *   npm run demo -- --scenario ravi           # creates Ravi's auto-detected crash; YOU click approve/accept in the UI
 *   npm run demo -- --scenario ravi --auto    # hands-free: also approves dispatch, hospital accepts, handover
 *   npm run demo -- --scenario all --auto     # every scenario, staggered (good for a busy control-room shot)
 *   npm run demo -- --reset                   # reset demo state only
 *
 * Scenarios (all data SIM except OSM coordinates):
 *   ravi     NH-59 near Gangapur: phone detects crash → P2 → voice reveals unconscious + head injury → P1 →
 *            requests retarget to trauma+neuro hospitals → operator approves ALS → MKCG accepts → transport → handover
 *   sms      Aska, no data network: bystander sends one RG1 SMS → same pipeline (flags: bleeding, two-wheeler)
 *   timeout  NH-16 near Chhatrapur: first hospital stays silent → closed-loop timeout → next hospital asked
 *   decline  Berhampur ring road: BCMS declines (no ICU bed) → MKCG accepts
 *   text     Free-text SMS ("accident near Hinjilicut bridge, 2 hurt") → gazetteer location → operator review
 */
import { encodeRg1, flagsFromFields, ulid, type IncidentFields } from "@pranrekha/shared";

const API = process.env.API_URL ?? "http://localhost:4000";
const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? args[i + 1]! : d;
};
const AUTO = flag("auto");
const PACE = Number(opt("pace", "1")); // multiply waits (slower for narration)
const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000 * PACE));
const log = (who: string, m: string) => console.log(`${new Date().toLocaleTimeString()}  ${who.padEnd(10)} ${m}`);

type Api<T = unknown> = { ok: boolean; data: T; error?: string };
async function call<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(`${API}${path}`, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(process.env.SERVICE_TOKEN ? { authorization: `Bearer ${process.env.SERVICE_TOKEN}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = (await r.json()) as Api<T>;
  if (!j.ok) throw new Error(`${method} ${path}: ${j.error}`);
  return j.data;
}
const put = (id: string, channel: string, fields: IncidentFields, extra: object = {}) => call("PUT", `/incidents/${id}`, { channel, fields, is_demo: true, ...extra });
const say = (id: string, speaker: "caller" | "agent", text: string) => call("POST", `/incidents/${id}/transcript`, { speaker, text });

interface Detail {
  incident: { status: string; priority: string; destination_hospital_id: string | null };
  proposals: { id: string; status: string }[];
  hospital_requests: { id: string; hospital_id: string; status: string }[];
}
const detail = (id: string) => call<Detail>("GET", `/incidents/${id}`);

async function until<T>(what: string, fn: () => Promise<T | null | undefined | false>, timeoutS = 90): Promise<T> {
  const end = Date.now() + timeoutS * 1000;
  while (Date.now() < end) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`timed out waiting for ${what}`);
}

async function approveWhenProposed(id: string) {
  const p = await until("dispatch proposal", async () => (await detail(id)).proposals.find((x) => x.status === "proposed"));
  await wait(3);
  await call("POST", `/dispatch/${p.id}/approve`, { operator: "Priya Mohanty (operator)" });
  log("operator", `approved dispatch ${p.id.slice(-6)}`);
}

async function hospitalReply(id: string, hospital: string, decision: "accepted" | "declined", responder: string, note?: string, delayS = 4) {
  const r = await until(`request to ${hospital}`, async () => (await detail(id)).hospital_requests.find((x) => x.hospital_id === hospital && (x.status === "sent" || x.status === "acknowledged")));
  await wait(delayS / 2);
  await call("POST", `/hospital-requests/${r.id}/respond`, { decision: "acknowledged", responder });
  log(hospital, `${responder} reviewing`);
  await wait(delayS / 2);
  await call("POST", `/hospital-requests/${r.id}/respond`, { decision, responder, note });
  log(hospital, `${decision}${note ? ` — ${note}` : ""}`);
}

async function handoverWhenArrived(id: string, by: string) {
  await until("arrival at hospital", async () => (await detail(id)).incident.status === "at_hospital", 240);
  await wait(2);
  await call("POST", `/incidents/${id}/handover`, { by });
  log("hospital", `handover confirmed by ${by} — PM-RAHAT packet prepared (SIM)`);
}

// ------------------------------------------------------------------ scenarios
async function ravi() {
  const id = ulid();
  log("phone", `Ravi's phone: crash detected on NH-59 near Gangapur (impact 6.5 g, 42→0 km/h, still). Countdown expired → SOS ${id.slice(-6)}`);
  await put(id, "app_auto", { caller_role: "victim", caller_name: "Ravi Pradhan", vehicle_type: "two_wheeler", language: "hi", location: { lat: 19.865, lng: 84.612, accuracy_m: 12, highway: "NH-59", direction: "towards Bhanjanagar" } }, { rider_id: "u-ravi" });
  await wait(4);
  // Voice call by a bystander on Ravi's phone (scripted transcript; the live agent does this for real)
  const turns: [("caller" | "agent"), string, IncidentFields?][] = [
    ["agent", "प्राणरेखा इमरजेंसी लाइन। मैं आपकी मदद करूँगी। क्या आप सुरक्षित हैं? दुर्घटना ठीक कहाँ हुई है?"],
    ["caller", "हाँ, मैं सुनीता हूँ, गंगापुर चौक के पास NH-59 पर एक बाइक वाला गिर गया है।", { caller_role: "bystander", caller_name: "Sunita Sahu", victims: 1 }],
    ["agent", "धन्यवाद सुनीता जी। क्या वह व्यक्ति होश में है, आपकी बात का जवाब दे रहा है?"],
    ["caller", "नहीं, वो कुछ बोल नहीं रहा, सिर से खून आ रहा है।", { conscious: "no", head_injury: "yes" }],
    ["agent", "समझ गई। उसका हेलमेट मत उतारिए और गर्दन मत हिलाइए। क्या वह सांस ले रहा है?"],
    ["caller", "हाँ, सांस तो ले रहा है।", { breathing: "yes", severe_bleeding: "no", trapped: "no" }],
    ["agent", "बहुत अच्छा। खून वाली जगह को साफ कपड़े से हल्का दबाकर रखिए। मदद की व्यवस्था की जा रही है।"],
  ];
  for (const [who, text, f] of turns) {
    await wait(who === "agent" ? 2.5 : 3.5);
    await say(id, who, text);
    log(who === "agent" ? "voice AI" : "caller", text);
    if (f) await put(id, "voice", f);
  }
  if (!AUTO) return log("demo", "Now: approve dispatch in /control, accept at /hospital as Dr. Anil (MKCG).");
  await approveWhenProposed(id);
  await hospitalReply(id, "mkcg", "accepted", "Dr. Anil Behera", "Neurosurgery on call, CT ready", 6);
  await handoverWhenArrived(id, "Dr. Anil Behera");
}

async function sms() {
  const id = ulid();
  const f: IncidentFields = { severe_bleeding: "yes", vehicle_type: "two_wheeler", caller_role: "bystander" };
  const text = encodeRg1({ id, lat: 19.6012, lng: 84.6702, victims: 2, flags: flagsFromFields(f), hhmm: new Date().toTimeString().slice(0, 5).replace(":", ""), landmark: "Aska bypass" });
  log("sms", `No data network at Aska. One SMS: ${text} (${text.length}/160)`);
  const r = await call<{ incident_id: string; reply: string }>("POST", "/sms/inbound", { payload: { message: text, phoneNumber: "+919000000002" } });
  log("sms", `gateway reply → ${r.reply}`);
  if (!AUTO) return;
  await approveWhenProposed(id);
  const d = await until("hospital requests", async () => {
    const x = await detail(id);
    return x.hospital_requests.length ? x : null;
  });
  const first = d.hospital_requests[0]!;
  await hospitalReply(id, first.hospital_id, "accepted", "Duty doctor (SIM)", undefined, 5);
}

async function timeout() {
  const id = ulid();
  log("phone", `NH-16 near Chhatrapur: car occupant SOS ${id.slice(-6)} — breathing, heavy bleeding`);
  await put(id, "app_sos", { caller_role: "victim", vehicle_type: "car", victims: 1, conscious: "yes", breathing: "yes", severe_bleeding: "yes", location: { lat: 19.3801, lng: 84.9902, accuracy_m: 25, highway: "NH-16" } });
  log("demo", "Hospitals will stay SILENT → watch the closed-loop timeout escalate to the next hospital in /control.");
  if (AUTO) await approveWhenProposed(id);
}

async function decline() {
  const id = ulid();
  log("web", `Berhampur ring road: bystander web SOS ${id.slice(-6)} — unconscious pedestrian`);
  await put(id, "web_sos", { caller_role: "bystander", vehicle_type: "pedestrian", victims: 1, conscious: "no", breathing: "yes", head_injury: "yes", location: { lat: 19.3215, lng: 84.7802, accuracy_m: 30 } });
  if (!AUTO) return;
  await approveWhenProposed(id);
  await hospitalReply(id, "bcms", "declined", "Dr. Swati Patnaik", "No ICU bed free right now", 4).catch((e) => log("demo", String(e)));
  await hospitalReply(id, "mkcg", "accepted", "Dr. Anil Behera", undefined, 5).catch((e) => log("demo", String(e)));
}

async function text() {
  log("sms", `Free-text SMS: "accident near Hinjilicut bridge, 2 people hurt, one not moving"`);
  const r = await call<{ incident_id: string }>("POST", "/sms/inbound", { payload: { message: "accident near Hinjilicut bridge, 2 people hurt, one not moving", phoneNumber: "+919000000077" } });
  log("sms", `incident ${r.incident_id.slice(-6)} created — location approximated from the gazetteer, operator must confirm`);
}

const SCEN: Record<string, () => Promise<void>> = { ravi, sms, timeout, decline, text };

async function main() {
  await call("GET", "/health").catch(() => {
    console.error(`API not reachable at ${API}. Start it: npm run dev:api`);
    process.exit(1);
  });
  if (flag("reset") || !flag("no-reset")) {
    await call("POST", "/demo/reset");
    log("demo", "demo state reset");
    if (flag("reset") && !args.includes("--scenario")) return;
  }
  const which = opt("scenario", "ravi");
  if (which === "all") {
    await Promise.all([
      ravi(),
      (async () => (await wait(6), sms()))(),
      (async () => (await wait(12), decline()))(),
      (async () => (await wait(18), timeout()))(),
      (async () => (await wait(24), text()))(),
    ]);
  } else {
    const fn = SCEN[which];
    if (!fn) throw new Error(`unknown scenario ${which}; use ${Object.keys(SCEN).join(", ")}, all`);
    await fn();
  }
  log("demo", "scenario script finished");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
