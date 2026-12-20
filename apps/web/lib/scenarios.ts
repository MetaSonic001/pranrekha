"use client";

import { encodeRg1, flagsFromFields, ulid } from "@pranrekha/shared";
import { api, type Fields } from "./api";

/**
 * Scripted demo scenarios. They drive the REAL API (same endpoints the app, voice bot and SMS gateway use);
 * only the caller is scripted. Used for the demo video and when no Groq key is available.
 */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Scenario {
  id: string;
  title: string;
  blurb: string;
  run: (log: (s: string) => void, onId?: (id: string) => void) => Promise<string>;
}

async function put(id: string, channel: string, fields: Fields, is_demo = true) {
  await api(`/incidents/${id}`, { method: "PUT", body: { channel, fields, is_demo } });
}
async function say(id: string, speaker: "caller" | "agent", text: string) {
  await api(`/incidents/${id}/transcript`, { body: { speaker, text } });
}

export const SCENARIOS: Scenario[] = [
  {
    id: "ravi",
    title: "Ravi — auto crash on NH-59 → voice → P1",
    blurb: "Rider app detects a crash near Gangapur. Bystander Sunita answers the voice agent in Hindi; head injury + unresponsive escalates to P1 and re-targets hospitals to trauma + neuro (MKCG).",
    run: async (log, onId) => {
      const id = ulid();
      onId?.(id);
      log("Rider app: crash detected (speed drop + 6.2 g + stillness), 15 s countdown expired");
      await put(id, "app_auto", { location: { lat: 19.865, lng: 84.612, accuracy_m: 12, highway: "NH-59", direction: "Bhanjanagar" }, vehicle_type: "two_wheeler", caller_role: "victim", caller_name: "Ravi Pradhan", caller_phone: "+91 90000 00001" });
      await sleep(3500);
      log("Voice call: bystander answers in Hindi");
      await put(id, "voice", { caller_role: "bystander", language: "hi" });
      await say(id, "agent", "प्राणरेखा इमरजेंसी लाइन। मैं आपकी मदद करूँगी। क्या आप सुरक्षित हैं? दुर्घटना ठीक कहाँ हुई है?");
      await sleep(2500);
      await say(id, "caller", "हाँ, मैं ठीक हूँ। गंगापुर चौक से थोड़ा आगे, NH-59 पर, भंजनगर की तरफ़। बाइक वाला गिरा है।");
      await put(id, "voice", { location: { landmark: "Gangapur chhak", text: "NH-59 a little past Gangapur chhak towards Bhanjanagar" }, victims: 1 });
      await say(id, "agent", "समझ गई। क्या घायल व्यक्ति आपकी बात का जवाब दे रहा है?");
      await sleep(3000);
      await say(id, "caller", "नहीं, कुछ बोल नहीं रहा। सिर से खून आ रहा है। हेलमेट टूटा हुआ है।");
      await put(id, "voice", { conscious: "no", head_injury: "yes", severe_bleeding: "yes", injury_notes: "Unresponsive, bleeding from head, helmet cracked" });
      log("Voice agent saved: unconscious, head injury, bleeding → triage rules escalate");
      await say(id, "agent", "हेलमेट मत उतारिए, गर्दन मत हिलाइए। साफ़ कपड़े से खून वाली जगह पर ज़ोर से दबाइए। क्या वह साँस ले रहा है?");
      await sleep(3000);
      await say(id, "caller", "हाँ, साँस ले रहा है।");
      await put(id, "voice", { breathing: "yes", trapped: "no", fire_hazard: "no" });
      await say(id, "agent", "ठीक है। मदद की व्यवस्था हो रही है, पुष्टि होते ही मैं आपको बताऊँगी। उसके पास रहिए।");
      log("Now: approve dispatch in the control room, then accept as Dr. Anil (MKCG)");
      return id;
    },
  },
  {
    id: "sms",
    title: "No data — RG1 SMS from NH-326 (Digapahandi)",
    blurb: "Phone has signal but no data. The app sends a 160-char RG1 SMS; the gateway turns it into the same incident ID.",
    run: async (log, onId) => {
      const id = ulid();
      onId?.(id);
      const f: Fields = { conscious: "no", severe_bleeding: "yes", vehicle_type: "two_wheeler", caller_role: "bystander" };
      const now = new Date();
      const text = encodeRg1({ id, lat: 19.3712, lng: 84.5722, victims: 2, flags: flagsFromFields(f as never), hhmm: `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`, landmark: "Digapahandi bypass" });
      log(`SMS → gateway: ${text}`);
      await api("/sms/inbound", { body: { payload: { message: text, phoneNumber: "+91 90000 00077" } } });
      log("Parsed and merged under the client ULID; auto-reply SMS queued");
      return id;
    },
  },
  {
    id: "minor",
    title: "Bystander web SOS — minor crash near Aska",
    blurb: "Low-acuity: conscious, breathing, no bleeding. Expect P3/P4 and a BLS proposal, not the ALS unit.",
    run: async (log, onId) => {
      const id = ulid();
      onId?.(id);
      await put(id, "web_sos", { location: { lat: 19.6012, lng: 84.6553, accuracy_m: 25 }, caller_role: "bystander", victims: 1, conscious: "yes", breathing: "yes", severe_bleeding: "no", trapped: "no", vehicle_type: "auto", injury_notes: "Auto overturned, driver has arm pain" });
      log("Web SOS with tap answers submitted");
      return id;
    },
  },
  {
    id: "bus",
    title: "Bus vs truck on NH-16 — mass casualty, trapped",
    blurb: "Multiple victims, trapped, fuel leak: P1 with fire & rescue flag; NHAI 1033 unit considered; two hospitals asked in parallel.",
    run: async (log, onId) => {
      const id = ulid();
      onId?.(id);
      await put(id, "call_112", { location: { lat: 19.552, lng: 85.06, accuracy_m: 80, highway: "NH-16", landmark: "near Ganjam toll" }, caller_role: "bystander", victims: 9, trapped: "yes", fire_hazard: "yes", conscious: "unknown", vehicle_type: "bus", injury_notes: "Bus hit stationary truck, several passengers trapped, diesel leaking" });
      log("112 handoff created the incident (SIM adapter)");
      return id;
    },
  },
];
