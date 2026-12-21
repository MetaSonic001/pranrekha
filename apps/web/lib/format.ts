import type { Priority } from "./api";

export const PRIORITY: Record<Priority, { label: string; hex: string; desc: string }> = {
  P1: { label: "P1", hex: "#D55E00", desc: "Immediate — life-threatening" },
  P2: { label: "P2", hex: "#E69F00", desc: "Urgent — serious, provisional until vitals known" },
  P3: { label: "P3", hex: "#C9B800", desc: "Delayed — minor injuries" },
  P4: { label: "P4", hex: "#56B4E9", desc: "No injury / information" },
};

export const STATUS_LABEL: Record<string, string> = {
  reported: "Reported",
  triaged: "Triaged",
  dispatch_proposed: "Awaiting approval",
  dispatched: "Ambulance en route",
  on_scene: "On scene",
  transporting: "To hospital",
  at_hospital: "At hospital",
  handed_over: "Handed over",
  closed: "Closed",
  cancelled: "Cancelled",
};

export const ACTIVE_STATUSES = ["reported", "triaged", "dispatch_proposed", "dispatched", "on_scene", "transporting", "at_hospital"];

export const CHANNEL_LABEL: Record<string, string> = {
  app_auto: "Auto-detect",
  app_sos: "App SOS",
  web_sos: "Web SOS",
  voice: "AI voice",
  ptt: "Voice note",
  sms: "SMS",
  call_112: "112 call",
  operator: "Operator",
};

export function ago(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "—";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60 ? `${s % 60}s` : ""}`.trim();
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export function clock(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

export function dur(s: number | null | undefined): string {
  if (s == null || Number.isNaN(s)) return "—";
  const x = Math.max(0, Math.round(s));
  if (x < 60) return `${x}s`;
  const m = Math.floor(x / 60);
  if (m < 60) return `${m}m ${String(x % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

export function shortId(id: string): string {
  return id.slice(-6);
}

export function initials(name: string): string {
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export const ROLE_LABEL: Record<string, string> = {
  operator: "112/108 operator",
  hospital: "Hospital ED",
  ambulance_crew: "Ambulance crew",
  planner: "NHAI / district planner",
  admin: "Administrator",
};
