import type { IncidentFields } from "./types";

/**
 * RG1 compact SOS SMS (GSM-7, fits in one 160-char SMS).
 *   RG1 <ULID26> <lat>,<lng> V<victims> F<flags-hex> T<HHMM> [L:<landmark>]
 * flags bit0 unconscious, bit1 not-breathing, bit2 severe-bleeding, bit3 trapped,
 *       bit4 fire, bit5 caller-is-victim, bit6 two-wheeler, bit7 head-injury
 */
export interface Rg1 {
  id: string;
  lat: number;
  lng: number;
  victims: number;
  flags: number;
  hhmm: string;
  landmark?: string;
}

const FLAG = { unconscious: 1, notBreathing: 2, bleeding: 4, trapped: 8, fire: 16, victim: 32, twoWheeler: 64, head: 128 };

export function flagsFromFields(f: IncidentFields): number {
  let x = 0;
  if (f.conscious === "no") x |= FLAG.unconscious;
  if (f.breathing === "no") x |= FLAG.notBreathing;
  if (f.severe_bleeding === "yes") x |= FLAG.bleeding;
  if (f.trapped === "yes") x |= FLAG.trapped;
  if (f.fire_hazard === "yes") x |= FLAG.fire;
  if (f.caller_role === "victim") x |= FLAG.victim;
  if (f.vehicle_type === "two_wheeler") x |= FLAG.twoWheeler;
  if (f.head_injury === "yes") x |= FLAG.head;
  return x;
}

export function fieldsFromFlags(flags: number, victims: number): IncidentFields {
  return {
    victims,
    conscious: flags & FLAG.unconscious ? "no" : "unknown",
    breathing: flags & FLAG.notBreathing ? "no" : "unknown",
    severe_bleeding: flags & FLAG.bleeding ? "yes" : "unknown",
    trapped: flags & FLAG.trapped ? "yes" : "unknown",
    fire_hazard: flags & FLAG.fire ? "yes" : "unknown",
    caller_role: flags & FLAG.victim ? "victim" : "bystander",
    vehicle_type: flags & FLAG.twoWheeler ? "two_wheeler" : "unknown",
    head_injury: flags & FLAG.head ? "yes" : "unknown",
  };
}

const GSM7 = /^[A-Za-z0-9 @£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà]*$/;

export function encodeRg1(m: Rg1): string {
  const core = `RG1 ${m.id} ${m.lat.toFixed(5)},${m.lng.toFixed(5)} V${m.victims} F${m.flags.toString(16).toUpperCase().padStart(2, "0")} T${m.hhmm}`;
  if (!m.landmark) return core;
  const clean = m.landmark.replace(/[^A-Za-z0-9 ,.-]/g, "").trim();
  const room = 160 - core.length - 3;
  return room > 3 && clean ? `${core} L:${clean.slice(0, room)}` : core;
}

const RE = /^RG1 ([0-9A-HJKMNP-TV-Z]{26}) (-?\d{1,3}\.\d{1,6}),(-?\d{1,3}\.\d{1,6}) V(\d{1,3}) F([0-9A-F]{1,2}) T(\d{4})(?: L:(.*))?$/i;

export function decodeRg1(text: string): Rg1 | null {
  const m = RE.exec(text.trim());
  if (!m) return null;
  const lat = Number(m[2]);
  const lng = Number(m[3]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return {
    id: m[1]!.toUpperCase(),
    lat,
    lng,
    victims: Number(m[4]),
    flags: parseInt(m[5]!, 16),
    hhmm: m[6]!,
    landmark: m[7]?.trim() || undefined,
  };
}

export function isGsm7(s: string): boolean {
  return GSM7.test(s);
}
