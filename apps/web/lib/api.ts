"use client";

import { io, type Socket } from "socket.io-client";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const VOICE_URL = process.env.NEXT_PUBLIC_VOICE_URL ?? "http://localhost:7860";

export type Tri = "yes" | "no" | "unknown";
export type Priority = "P1" | "P2" | "P3" | "P4";
export type Role = "operator" | "hospital" | "planner" | "ambulance_crew" | "admin";

export interface Principal {
  sub: string;
  name: string;
  role: Role;
  hospital_id?: string | null;
  ambulance_id?: string | null;
}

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

export interface Triage {
  priority: Priority;
  rules: string[];
  missing: string[];
  needs_als: boolean;
  needs_fire: boolean;
  min_trauma_level: number;
  needs_neurosurgery: boolean;
}

export interface Incident {
  id: string;
  status: string;
  priority: Priority | null;
  channel: string;
  channels: string[];
  fields: Fields;
  triage: Triage | null;
  lat: number | null;
  lng: number | null;
  location_confidence: string | null;
  location_label: string | null;
  summary: string | null;
  rider_id: string | null;
  assigned_ambulance_id: string | null;
  destination_hospital_id: string | null;
  human_takeover: boolean;
  escalation: string[];
  crew_status: string | null;
  track_token: string | null;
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
  id?: number | string;
  incident_id?: string;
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

export interface Vitals {
  id?: number;
  incident_id?: string;
  at: string;
  recorded_by: string;
  gcs: number | null;
  sbp: number | null;
  dbp: number | null;
  pulse: number | null;
  spo2: number | null;
  rr: number | null;
  notes: string | null;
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
  triage?: Triage | null;
  location_label?: string;
  incident_status?: string;
  crew_status?: string | null;
  destination_hospital_id?: string | null;
  callsign?: string | null;
  latest_vitals?: Vitals | null;
  eta_s?: number | null;
}

export interface Notification {
  id: string;
  incident_id: string;
  kind: "police" | "fire" | "family" | "nhai_1033";
  target_id: string | null;
  target_name: string;
  eta_min: number | null;
  channel: string;
  status: "sent" | "acknowledged" | "failed";
  sent_at: string;
  acknowledged_at: string | null;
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
  notifications: Notification[];
  vitals: Vitals[];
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
  phone?: string | null;
}

export interface Station {
  id: string;
  osm_id: string;
  kind: "police" | "fire";
  name: string;
  lat: number;
  lng: number;
}

export interface TrackStep {
  key: string;
  label: string;
  at: string | null;
}
export interface TrackView {
  ref: string;
  status: string;
  cancelled: boolean;
  steps: TrackStep[];
  eta_s: number | null;
  updated_at: string;
}

export interface Kpis {
  active: number;
  p1_active: number;
  avg_dispatch_s: number | null;
  avg_hospital_s: number | null;
  total_24h: number;
  ambulances_available: number;
  ambulances_total: number;
  hospital_pending: number;
}

export interface Sms {
  id: number;
  direction: "in" | "out";
  phone: string | null;
  body: string;
  incident_id: string | null;
  parsed: boolean | null;
  at: string;
}

export interface DemoUser {
  id: string;
  name: string;
  role: Role;
  hospital_id: string | null;
  hospital_name: string | null;
  ambulance_id: string | null;
  callsign: string | null;
}

// ---------------------------------------------------------------- session

const TOKEN_KEY = "pr.token";
const USER_KEY = "pr.user";
// Per-tab session: lets one machine run several roles side by side (demo) and
// signs out when a shared control-room browser closes the tab.

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}
export function getStoredUser(): Principal | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.sessionStorage.getItem(USER_KEY) ?? "null") as Principal | null;
  } catch {
    return null;
  }
}
export function storeSession(token: string, user: Principal) {
  window.sessionStorage.setItem(TOKEN_KEY, token);
  window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
  socket?.disconnect();
  socket = null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type Listener = () => void;
const unauthorisedListeners = new Set<Listener>();
export function onUnauthorised(l: Listener) {
  unauthorisedListeners.add(l);
  return () => {
    unauthorisedListeners.delete(l);
  };
}

export async function api<T = unknown>(path: string, init?: { method?: string; body?: unknown; timeoutMs?: number; auth?: boolean }): Promise<T> {
  const token = init?.auth === false ? null : getToken();
  const headers: Record<string, string> = {};
  if (init?.body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  let r: Response;
  try {
    r = await fetch(`${API_URL}${path}`, {
      method: init?.method ?? (init?.body !== undefined ? "POST" : "GET"),
      headers,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(init?.timeoutMs ?? 15000),
      cache: "no-store",
    });
  } catch (e) {
    throw new ApiError((e as Error).name === "TimeoutError" ? "The server took too long to answer" : "Cannot reach the PranRekha server", 0);
  }
  const j = (await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }))) as { ok: boolean; data?: T; error?: string };
  if (r.status === 401 && token) unauthorisedListeners.forEach((l) => l());
  if (!j.ok) throw new ApiError(j.error ?? `HTTP ${r.status}`, r.status);
  return j.data as T;
}

// ---------------------------------------------------------------- realtime

let socket: Socket | null = null;
let socketKey = "";

/** Staff socket: rooms are assigned by the server from the JWT (ops / hosp:<id> / crew:<unit>). */
export function getSocket(): Socket {
  const token = getToken() ?? "";
  if (socket && socketKey === token) return socket;
  socket?.disconnect();
  socketKey = token;
  socket = io(API_URL, { transports: ["websocket", "polling"], auth: { token } });
  return socket;
}

/** Public socket for a single track token (family / SOS sender). */
export function trackSocket(track: string): Socket {
  return io(API_URL, { transports: ["websocket", "polling"], auth: { track }, forceNew: true });
}
