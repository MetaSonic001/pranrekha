import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

export const STATUS_LABEL: Record<string, string> = {
  reported: "Reported",
  triaged: "Triaged",
  dispatch_proposed: "Awaiting approval",
  dispatched: "Ambulance en route",
  on_scene: "On scene",
  transporting: "Transporting",
  at_hospital: "At hospital",
  handed_over: "Handed over",
  closed: "Closed",
  cancelled: "Cancelled",
};

export const CHANNEL_LABEL: Record<string, string> = {
  app_auto: "App · auto-detect",
  app_sos: "App SOS",
  web_sos: "Web SOS",
  voice: "AI voice",
  ptt: "Voice note",
  sms: "SMS",
  call_112: "112",
  operator: "Operator",
};

export const COVERAGE_RAMP = (min: number | null | undefined): string =>
  min == null ? "#6b7280" : min <= 10 ? "#009E73" : min <= 20 ? "#F0E442" : min <= 30 ? "#E69F00" : "#D55E00";
