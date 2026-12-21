/**
 * Records the PranRekha demo from the REAL running apps (no mock-ups):
 *   control room (web :3000/control), MKCG hospital (web :3000/hospital?h=mkcg), rider phone (Expo web :8081).
 * Each window is recorded by Playwright; timestamped marks go to video/out/rec/marks.json so build.py can cut
 * exactly the right moments. The voice call lines are posted to the API at the moments their audio will play.
 *
 * Prereqs: npm run db:start · npm run dev:api · npm run dev:web · npm run dev:mobile · (npm run dev:geo for real roads)
 *          npm run video:build -- audio   (for call-line timings)
 * Run:     npm run video:record
 */
import { readFileSync, mkdirSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium, type BrowserContext, type Page } from "playwright";

const ROOT = resolve("video");
const OUT = join(ROOT, "out", "rec");
const API = process.env.API_URL ?? "http://localhost:4000";
const WEB = process.env.WEB_URL ?? "http://localhost:3000";
const MOBILE = process.env.MOBILE_URL ?? "http://localhost:8081";
const sb = JSON.parse(readFileSync(join(ROOT, "storyboard.json"), "utf8"));
const audio = JSON.parse(readFileSync(join(ROOT, "out", "audio.json"), "utf8")) as { call: { who: string; dur: number }[] };

const t0 = Date.now();
const now = () => (Date.now() - t0) / 1000;
const marks: Record<string, number> = {};
const mark = (k: string) => {
  marks[k] = now();
  console.log(`${marks[k]!.toFixed(1).padStart(6)}s  ${k}`);
};
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

async function call<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(`${API}${path}`, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(process.env.SERVICE_TOKEN ? { authorization: `Bearer ${process.env.SERVICE_TOKEN}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = (await r.json()) as { ok: boolean; data: T; error?: string };
  if (!j.ok) throw new Error(`${method} ${path}: ${j.error}`);
  return j.data;
}
async function until<T>(what: string, fn: () => Promise<T | null | undefined | false>, timeoutS = 120): Promise<T> {
  const end = Date.now() + timeoutS * 1000;
  while (Date.now() < end) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await sleep(0.4);
  }
  throw new Error(`timed out waiting for ${what}`);
}
const detail = (id: string) => call<any>("GET", `/incidents/${id}`);

type Src = { ctx: BrowserContext; page: Page; start: number; phone?: boolean };

async function main() {
  mkdirSync(OUT, { recursive: true });
  await call("POST", "/demo/reset");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const open = async (name: string, url: string, w: number, h: number, phone = false): Promise<Src> => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, recordVideo: { dir: join(OUT, name), size: { width: w, height: h } }, colorScheme: "light", locale: "en-IN" });
    const page = await ctx.newPage();
    const start = now();
    await page.goto(url, { waitUntil: "networkidle" }).catch(() => page.goto(url));
    return { ctx, page, start, phone };
  };
  const src: Record<string, Src> = {
    control: await open("control", `${WEB}/control`, 1600, 900),
    hospital: await open("hospital", `${WEB}/hospital?h=mkcg`, 1600, 900),
    mobile: await open("mobile", MOBILE, 430, 900, true),
  };
  await sleep(4); // let maps/tiles settle

  // ---------------------------------------------------------------- 1. crash on the rider's phone
  const m = src.mobile.page;
  await m.getByText("डेमो: रिकॉर्ड की गई दुर्घटना चलाएँ").click();
  mark("mobile_replay");
  await m.getByText("अभी मदद भेजें").waitFor({ timeout: 30_000 });
  mark("mobile_countdown");
  await sleep(4);
  await m.getByText("अभी मदद भेजें").click();
  const inc = await until("rider incident", async () => (await call<any[]>("GET", "/incidents?active=1")).find((i) => i.channel === "app_auto"), 30);
  const id: string = inc.id;
  await sleep(1);
  mark("mobile_sent");
  await sleep(4);

  // ---------------------------------------------------------------- 2. Hindi voice intake on the control room
  src.control.page.bringToFront().catch(() => {});
  mark("call_start");
  await sleep(0.6);
  for (const [i, turn] of (sb.call as any[]).entries()) {
    mark(`turn_${i}`);
    await call("POST", `/incidents/${id}/transcript`, { speaker: turn.who, text: turn.text });
    if (turn.fields) await call("PUT", `/incidents/${id}`, { channel: "voice", fields: turn.fields, is_demo: true });
    await sleep((audio.call[i]?.dur ?? 4) + 0.4);
  }
  mark("call_end");

  // ---------------------------------------------------------------- 3. P1 + withdrawals visible, then operator approves
  await sleep(12);
  await until("dispatch proposal", async () => (await detail(id)).proposals.find((p: any) => p.status === "proposed"), 60);
  mark("pre_approve");
  await sleep(1.5);
  await src.control.page.locator("body").click({ position: { x: 800, y: 20 } }).catch(() => {});
  await src.control.page.keyboard.press("a");
  await until("approved", async () => (await detail(id)).proposals.find((p: any) => p.status === "approved"), 20).catch(async () => {
    const p = (await detail(id)).proposals.find((x: any) => x.status === "proposed");
    if (p) await call("POST", `/dispatch/${p.id}/approve`, { operator: "Priya Mohanty (operator)" });
  });
  await sleep(0.8);
  mark("approved");

  // ---------------------------------------------------------------- 4. MKCG named doctor accepts
  const h = src.hospital.page;
  const accept = h.getByRole("button", { name: /Accept patient/ }).first();
  await accept.waitFor({ timeout: 90_000 });
  mark("hosp_request");
  await sleep(2);
  const reviewing = h.getByRole("button", { name: /Reviewing/ }).first();
  if (await reviewing.isVisible().catch(() => false)) {
    await reviewing.click();
    await sleep(2);
  }
  await accept.click();
  await sleep(0.8);
  mark("hosp_accepted");

  // ---------------------------------------------------------------- 5. caller sees confirmed status; SMS fallback
  await sleep(3.5);
  mark("status_show");
  await sleep(6);
  await m.getByText("✉ SMS").click();
  await sleep(0.6);
  mark("sms_open");
  await sleep(6);
  await m.getByText(/वापस|Back/).first().click().catch(() => {});

  // ---------------------------------------------------------------- 6. transport + handover
  await until("arrival at hospital", async () => (await detail(id)).incident.status === "at_hospital", 300);
  await sleep(1.5);
  mark("pre_handover");
  await sleep(1.5);
  await h.getByRole("button", { name: /Confirm handover/ }).click();
  await h.getByText(/PM-RAHAT \/ eDAR packet/).waitFor({ timeout: 15_000 });
  mark("handover_done");
  await sleep(5);

  // ---------------------------------------------------------------- save
  const sources: Record<string, { file: string; start: number; phone?: boolean }> = {};
  for (const [name, s] of Object.entries(src)) {
    const v = s.page.video();
    await s.ctx.close();
    const p = await v!.path();
    const dest = join(OUT, `${name}.webm`);
    if (existsSync(dest)) renameSync(dest, dest + ".old");
    renameSync(p, dest);
    sources[name] = { file: dest.replace(/\\/g, "/"), start: s.start, phone: s.phone };
  }
  await browser.close();
  writeFileSync(join(OUT, "marks.json"), JSON.stringify({ incident: id, sources, marks }, null, 1));
  console.log(`\nrecorded incident ${id} → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
