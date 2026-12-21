import type { Server } from "socket.io";

/**
 * Push-based updates (ERSS 2.0 recommends push, not poll), scoped by room:
 *   ops            operators, planners, admins (everything)
 *   hosp:<id>      a hospital's staff (incidents they were asked about)
 *   crew:<amb_id>  an ambulance crew (its assigned incident)
 *   track:<token>  a public status page (redacted status only)
 * Nothing is broadcast to unauthenticated sockets except their own track room.
 */
let io: Server | null = null;
export function setIo(s: Server): void {
  io = s;
}

export function emit(event: string, payload: unknown, room = "ops"): void {
  io?.to(room).emit(event, payload);
}

type Resolver = (incidentId: string) => Promise<{ hospitals: string[]; ambulance: string | null; track: string | null }>;
let resolver: Resolver | null = null;
export function setIncidentAudienceResolver(r: Resolver): void {
  resolver = r;
}

/** Full payload to ops; a lightweight "incident:changed" nudge to involved hospital/crew/track rooms. */
export async function emitIncident(incidentId: string, event: string, payload: unknown): Promise<void> {
  if (!io) return;
  io.to("ops").emit(event, payload);
  if (!resolver) return;
  const a = await resolver(incidentId).catch(() => null);
  if (!a) return;
  const nudge = { incident_id: incidentId, event };
  for (const h of a.hospitals) io.to(`hosp:${h}`).emit("incident:changed", nudge);
  if (a.ambulance) io.to(`crew:${a.ambulance}`).emit("incident:changed", nudge);
  if (a.track) io.to(`track:${a.track}`).emit("track:changed", { event });
}
