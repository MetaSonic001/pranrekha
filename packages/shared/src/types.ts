import { z } from "zod";

export const Tri = z.enum(["yes", "no", "unknown"]);
export type Tri = z.infer<typeof Tri>;

export const Channel = z.enum(["app_auto", "app_sos", "web_sos", "voice", "ptt", "sms", "call_112", "operator"]);
export type Channel = z.infer<typeof Channel>;

export const Priority = z.enum(["P1", "P2", "P3", "P4"]);
export type Priority = z.infer<typeof Priority>;

export const IncidentStatus = z.enum([
  "reported",
  "triaged",
  "dispatch_proposed",
  "dispatched",
  "on_scene",
  "transporting",
  "at_hospital",
  "handed_over",
  "closed",
  "cancelled",
]);
export type IncidentStatus = z.infer<typeof IncidentStatus>;

export const LocationInput = z.object({
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  accuracy_m: z.number().nonnegative().optional(),
  text: z.string().max(500).optional(),
  highway: z.string().max(20).optional(),
  km_marker: z.number().nonnegative().optional(),
  direction: z.string().max(80).optional(),
  landmark: z.string().max(200).optional(),
});
export type LocationInput = z.infer<typeof LocationInput>;

/** Fields the voice agent / forms extract. All optional: they arrive over time. */
export const IncidentFields = z.object({
  caller_role: z.enum(["victim", "bystander", "unknown"]).optional(),
  caller_name: z.string().max(80).optional(),
  caller_phone: z.string().max(20).optional(),
  language: z.enum(["hi", "en", "or", "te", "hinglish"]).optional(),
  location: LocationInput.optional(),
  victims: z.number().int().min(0).max(100).optional(),
  conscious: Tri.optional(),
  breathing: Tri.optional(),
  severe_bleeding: Tri.optional(),
  trapped: Tri.optional(),
  head_injury: Tri.optional(),
  fire_hazard: Tri.optional(),
  traffic_hazard: Tri.optional(),
  vehicle_type: z.enum(["two_wheeler", "car", "truck", "bus", "auto", "pedestrian", "other", "unknown"]).optional(),
  injury_notes: z.string().max(500).optional(),
});
export type IncidentFields = z.infer<typeof IncidentFields>;

export const UpsertIncident = z.object({
  id: z.string().length(26),
  channel: Channel,
  fields: IncidentFields.default({}),
  rider_id: z.string().optional(),
});
export type UpsertIncident = z.infer<typeof UpsertIncident>;

export type TraumaLevel = 1 | 2 | 3 | 0; // 0 = stabilise only (PHC)

export interface HospitalCapability {
  trauma_level: TraumaLevel;
  emergency_24x7: boolean;
  icu_beds: number;
  neurosurgery: boolean;
  orthopaedics: boolean;
  blood_bank: boolean;
  ct_scan: boolean;
}

export interface HospitalCandidate {
  id: string;
  name: string;
  eta_min: number | null;
  distance_km: number | null;
  capability: HospitalCapability;
  empanelled: boolean; // PM-JAY / BSKY / PM-RAHAT designated
  accepting: boolean; // last known status (SIM)
  is_simulated: boolean;
}

export interface AmbulanceCandidate {
  id: string;
  callsign: string;
  type: "ALS" | "BLS" | "NHAI_1033" | "FIRST_RESPONDER";
  status: "available" | "busy" | "offline";
  eta_min: number | null;
  distance_km: number | null;
  is_simulated: boolean;
}

export type Actor = "ai" | "human" | "system" | "adapter";
