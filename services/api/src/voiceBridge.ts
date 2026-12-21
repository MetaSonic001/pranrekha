import { env } from "./env";
import { appendEvent } from "./incidents";

/**
 * Tells the live voice agent about CONFIRMED status changes so it can update the caller.
 * Only events that pass the claim checker are forwarded; the bot decides wording.
 */
const MESSAGES: Record<string, { en: string; hi: string }> = {
  "dispatch.acknowledged": {
    en: "Update: an ambulance has been assigned and confirmed by the ambulance control room. It is on the way.",
    hi: "अपडेट: एम्बुलेंस कंट्रोल रूम ने एम्बुलेंस भेज दी है, वह रास्ते में है।",
  },
  "hospital.accepted": {
    en: "Update: the receiving hospital has confirmed it is ready for the patient.",
    hi: "अपडेट: अस्पताल ने पुष्टि की है कि वे मरीज़ के लिए तैयार हैं।",
  },
  "ambulance.on_scene": {
    en: "Update: the ambulance crew has reached your location.",
    hi: "अपडेट: एम्बुलेंस टीम आपकी जगह पर पहुँच गई है।",
  },
};

export async function notifyVoice(incidentId: string, event: string, operatorText?: string): Promise<void> {
  const m = MESSAGES[event];
  const body = operatorText ? { event: "operator.message", say: operatorText } : m ? { event, say_en: m.en, say_hi: m.hi } : null;
  if (!body) return;
  try {
    const r = await fetch(`${env.VOICE_URL}/notify/${incidentId}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(env.SERVICE_TOKEN ? { authorization: `Bearer ${env.SERVICE_TOKEN}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(3000),
    });
    if (r.ok) {
      const j = (await r.json()) as { delivered?: boolean };
      if (j.delivered) await appendEvent(incidentId, "system", "voice.notified", `Caller informed: ${event}`, { event });
    }
  } catch {
    // no live call — fine; app/SMS status page still shows confirmed status
  }
}
