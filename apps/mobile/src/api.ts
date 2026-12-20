import type { IncidentFields } from "@pranrekha/shared";
import { API_URL } from "./config";

export type Claim = "incident_logged" | "ambulance_assigned" | "ambulance_on_scene" | "hospital_accepted" | "operator_joined";

export interface IncidentView {
  id: string;
  status: string;
  priority: string | null;
  location_label: string | null;
  claims: Claim[];
}

async function j<T>(path: string, init?: RequestInit, timeoutMs = 6000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API_URL}${path}`, { ...init, signal: ctl.signal, headers: { "content-type": "application/json" } });
    const body = (await r.json()) as { ok: boolean; data: T; error?: string };
    if (!body.ok) throw new Error(body.error ?? `HTTP ${r.status}`);
    return body.data;
  } finally {
    clearTimeout(timer);
  }
}

/** Idempotent: the same ULID from the app, SMS and voice always lands on the same incident. */
export function upsertIncident(id: string, channel: "app_auto" | "app_sos", fields: IncidentFields, riderId?: string) {
  return j(`/incidents/${id}`, { method: "PUT", body: JSON.stringify({ channel, fields, rider_id: riderId, is_demo: true }) });
}

export async function getIncident(id: string): Promise<IncidentView> {
  const d = await j<{ incident: { id: string; status: string; priority: string | null; location_label: string | null }; allowed_claims: Claim[] }>(`/incidents/${id}`);
  return { ...d.incident, claims: d.allowed_claims };
}

export function cancelIncident(id: string, reason: string) {
  return j(`/incidents/${id}/cancel`, { method: "POST", body: JSON.stringify({ by: "rider", reason }) });
}

/** Offline outbox: retries queued upserts until the network returns (same ULID → no duplicates). */
const outbox = new Map<string, () => Promise<unknown>>();
export function queue(id: string, fn: () => Promise<unknown>) {
  outbox.set(id, fn);
}
setInterval(() => {
  for (const [id, fn] of outbox) fn().then(() => outbox.delete(id)).catch(() => {});
}, 5000);
export const pending = () => outbox.size;
