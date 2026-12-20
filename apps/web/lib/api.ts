"use client";

import { io, type Socket } from "socket.io-client";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const VOICE_URL = process.env.NEXT_PUBLIC_VOICE_URL ?? "http://localhost:7860";

export type Tri = "yes" | "no" | "unknown";
export type Priority = "P1" | "P2" | "P3" | "P4";

export interface Fields {
  caller_role?: "victim" | "bystander" | "unknown";
  caller_name?: string;
  caller_phone?: string;
  language?: string;
  location?: { lat?: number; lng?: number; accuracy_m?: number; text?: string; highway?: string; landmark?: string; direction?: string };
  victims?: number;
  conscious?: Tri;
  breathing?: Tri;
  severe_bleeding?: Tri;
  trapped?: Tri;
  head_injury?: Tri;
  fire_hazard?: Tri;
  traffic_hazard?: Tri;
  vehicle_type?: string;
  injury_notes?: string;
}

export interface Incident {
  id: string;
  status: string;
  priority: Priority | null;
  channel: string;
  channels: string[];
  fields: Fields;
  triage: { priority: Priority; rules: string[]; missing: string[]; needs_als: boolean; needs_fire: boolean; min_trauma_level: number; needs_neurosurgery: boolean } | null;
  lat: number | null;
  lng: number | null;
  location_confidence: string | null;
  location_label: string | null;
  summary: string | null;
  assigned_ambulance_id: string | null;
  destination_hospital_id: string | null;
  human_takeover: boolean;
  escalation: string[];
  created_at: string;
  updated_at: string;
  is_demo: boolean;
}

export interface IncidentEvent {
  seq: number | string;
  incident_id: string;
  at: string;
  actor: "ai" | "human" | "system" | "adapter";
  agent: string | null;
  type: string;
  message: string;
  data: Record<string, unknown>;
}

export interface Transcript {
  id: number | string;
  incident_id: string;
  at: string;
  speaker: "caller" | "agent" | "operator";
  text: string;
}

export interface Proposal {
  id: string;
  incident_id: string;
  ambulance_id: string;
  callsign: string;
  ambulance_type: string;
  base_name: string;
  eta_min: number | null;
  distance_km: number | null;
  reasons: string[];
  alternatives: { callsign: string; type: string; eta_min: number | null; reasons: string[] }[];
  status: string;
  decided_by: string | null;
  reject_reason: string | null;
  created_at: string;
}

export interface HospitalRequest {
  id: string;
  incident_id: string;
  hospital_id: string;
  hospital_name?: string;
  trauma_level?: number;
  rank: number;
  eta_min: number | null;
  reasons: string[];
  summary: string;
  status: "sent" | "acknowledged" | "accepted" | "declined" | "timed_out" | "cancelled";
  responder_name: string | null;
  response_note: string | null;
  sent_at: string;
  deadline_at: string;
  responded_at: string | null;
  // joined (hospital view)
  priority?: Priority;
  fields?: Fields;
  location_label?: string;
  incident_status?: string;
}

export interface Track {
  incident_id: string;
  ambulance_id: string;
  leg: "to_scene" | "to_hospital";
  coords: [number, number][];
  duration_s: number;
  started_at: string;
}

export interface Detail {
  incident: Incident;
  events: IncidentEvent[];
  transcripts: Transcript[];
  proposals: Proposal[];
  hospital_requests: HospitalRequest[];
  tracks: Track[];
  allowed_claims: string[];
}

export interface Ambulance {
  id: string;
  callsign: string;
  type: "ALS" | "BLS" | "NHAI_1033" | "FIRST_RESPONDER";
  base_name: string;
  base_lat: number;
  base_lng: number;
  lat: number;
  lng: number;
  status: "available" | "busy" | "offline";
  incident_id: string | null;
  is_simulated: boolean;
}

export interface Hospital {
  id: string;
  osm_id: string | null;
  name: string;
  lat: number;
  lng: number;
  ownership: string;
  trauma_level: number;
  emergency_24x7: boolean;
  icu_beds: number;
  neurosurgery: boolean;
  orthopaedics: boolean;
  blood_bank: boolean;
  ct_scan: boolean;
  empanelled: boolean;
  accepting: boolean;
  is_simulated: boolean;
  capability_source: string;
}

export interface User {
  id: string;
  name: string;
  role: string;
  phone: string | null;
  hospital_id: string | null;
  language: string;
}

export class ApiError extends Error {}

export async function api<T = unknown>(path: string, init?: { method?: string; body?: unknown; timeoutMs?: number }): Promise<T> {
  const r = await fetch(`${API_URL}${path}`, {
    method: init?.method ?? (init?.body !== undefined ? "POST" : "GET"),
    headers: init?.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(init?.timeoutMs ?? 15000),
    cache: "no-store",
  });
  const j = (await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }))) as { ok: boolean; data?: T; error?: string };
  if (!j.ok) throw new ApiError(j.error ?? `HTTP ${r.status}`);
  return j.data as T;
}

let socket: Socket | null = null;
export function getSocket(): Socket {
  if (!socket) socket = io(API_URL, { transports: ["websocket", "polling"] });
  return socket;
}
