/**
 * Claim checker: the voice agent / app may only tell a victim things that a
 * confirming event proves. Unconfirmed claims are blocked.
 */
export type ClaimKey = "incident_logged" | "ambulance_assigned" | "ambulance_on_scene" | "hospital_accepted" | "operator_joined";

export interface EventLike {
  type: string;
  actor: string;
}

const CONFIRMING: Record<ClaimKey, (e: EventLike) => boolean> = {
  incident_logged: (e) => e.type === "incident.created",
  ambulance_assigned: (e) => e.type === "dispatch.acknowledged" && (e.actor === "adapter" || e.actor === "human"),
  ambulance_on_scene: (e) => e.type === "ambulance.on_scene",
  hospital_accepted: (e) => e.type === "hospital.accepted" && (e.actor === "human" || e.actor === "adapter"),
  operator_joined: (e) => e.type === "operator.joined",
};

export function allowedClaims(events: EventLike[]): Set<ClaimKey> {
  const s = new Set<ClaimKey>();
  for (const k of Object.keys(CONFIRMING) as ClaimKey[]) if (events.some(CONFIRMING[k])) s.add(k);
  return s;
}

const PATTERNS: [ClaimKey, RegExp][] = [
  ["ambulance_assigned", /(ambulance|एम्बुलेंस|एंबुलेंस).{0,40}(on the way|coming|assigned|dispatched|रास्ते|आ रही|भेज दी)/i],
  ["hospital_accepted", /(hospital|अस्पताल).{0,40}(accepted|ready|confirmed|तैयार|स्वीकार)/i],
  ["ambulance_on_scene", /(ambulance|एम्बुलेंस).{0,30}(arrived|reached|पहुँच|पहुंच)/i],
];

/** Returns the claims an utterance makes that are NOT yet confirmed. */
export function unconfirmedClaims(utterance: string, allowed: Set<ClaimKey>): ClaimKey[] {
  return PATTERNS.filter(([k, re]) => re.test(utterance) && !allowed.has(k)).map(([k]) => k);
}
