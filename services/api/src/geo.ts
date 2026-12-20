import { env } from "./env";

export interface LatLng {
  lat: number;
  lng: number;
}
export interface Route {
  duration_min: number;
  distance_km: number;
  coords: [number, number][]; // [lng, lat]
  source: "road_graph" | "fallback";
}

const R = 6371;
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Fallback when the geo service is down: straight line × 1.4 detour at 35 km/h. */
function fallback(a: LatLng, b: LatLng): Route {
  const d = haversineKm(a, b) * 1.4;
  return { duration_min: (d / 35) * 60, distance_km: d, coords: [[a.lng, a.lat], [b.lng, b.lat]], source: "fallback" };
}

async function post<T>(path: string, body: unknown, timeoutMs = 8000): Promise<T> {
  const r = await fetch(`${env.GEO_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!r.ok) throw new Error(`geo ${path} ${r.status}`);
  return (await r.json()) as T;
}

export async function route(a: LatLng, b: LatLng, vehicle: "ambulance" | "car" = "ambulance"): Promise<Route> {
  try {
    const r = await post<Route>("/route", { origin: a, destination: b, vehicle });
    return { ...r, source: "road_graph" };
  } catch {
    return fallback(a, b);
  }
}

/** Travel minutes from each origin to one destination (or vice versa). */
export async function matrix(origins: LatLng[], destinations: LatLng[], vehicle: "ambulance" | "car" = "ambulance"): Promise<{
  minutes: (number | null)[][];
  km: (number | null)[][];
  source: string;
}> {
  try {
    const r = await post<{ minutes: (number | null)[][]; km: (number | null)[][] }>("/matrix", { origins, destinations, vehicle }, 15000);
    return { ...r, source: "road_graph" };
  } catch {
    const minutes = origins.map((o) => destinations.map((d) => fallback(o, d).duration_min));
    const km = origins.map((o) => destinations.map((d) => fallback(o, d).distance_km));
    return { minutes, km, source: "fallback" };
  }
}

export async function snap(p: LatLng): Promise<{ label: string; road_ref: string | null; km_from_start: number | null } | null> {
  try {
    return await post("/snap", p, 4000);
  } catch {
    return null;
  }
}
