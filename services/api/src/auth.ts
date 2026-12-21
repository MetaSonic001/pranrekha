import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { sql } from "./db";
import { env } from "./env";

/**
 * Authentication & authorisation.
 * - Staff log in with user id + PIN (scrypt-hashed) and receive a short-lived JWT.
 * - Machine callers (voice bot, scripts) use a static service token from .env.
 * - The SMS gateway webhook uses a shared secret header.
 * - Public (no-login) callers may only create/update an SOS by its client ULID and read
 *   a redacted status via an unguessable track token.
 */
export type Role = "rider" | "bystander" | "operator" | "hospital" | "planner" | "ambulance_crew" | "admin" | "service";

export interface Principal {
  sub: string;
  name: string;
  role: Role;
  hospital_id?: string | null;
  ambulance_id?: string | null;
}

declare module "fastify" {
  interface FastifyRequest {
    principal?: Principal;
  }
}
declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: Principal;
    user: Principal;
  }
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  const h = scryptSync(pin, salt, 32);
  return `scrypt$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function verifyPin(pin: string, stored: string | null): boolean {
  if (!stored) return false;
  const [kind, saltHex, hashHex] = stored.split("$");
  if (kind !== "scrypt" || !saltHex || !hashHex) return false;
  const h = scryptSync(pin, Buffer.from(saltHex, "hex"), 32);
  const expected = Buffer.from(hashHex, "hex");
  return expected.length === h.length && timingSafeEqual(expected, h);
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function newTrackToken(): string {
  return randomBytes(16).toString("base64url");
}

/** Resolve the caller (JWT or service token). Never throws; leaves principal undefined for public callers. */
export async function identify(req: FastifyRequest): Promise<void> {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return;
  const token = h.slice(7).trim();
  if (env.SERVICE_TOKEN && safeEqual(token, env.SERVICE_TOKEN)) {
    req.principal = { sub: "svc", name: "PranRekha service", role: "service" };
    return;
  }
  try {
    req.principal = await req.jwtVerify<Principal>();
  } catch {
    /* invalid/expired token → treated as public; guarded routes will 401 */
  }
}

export const STAFF: Role[] = ["operator", "admin", "service"];

export function requireRole(...roles: Role[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.principal) return reply.code(401).send({ ok: false, error: "Sign in required" });
    if (req.principal.role === "admin" || req.principal.role === "service") return;
    if (!roles.includes(req.principal.role)) return reply.code(403).send({ ok: false, error: "Not allowed for your role" });
  };
}

/** Is this principal allowed to see full details of an incident? */
export async function canViewIncident(p: Principal | undefined, incidentId: string): Promise<boolean> {
  if (!p) return false;
  if (["operator", "admin", "service", "planner"].includes(p.role)) return true;
  if (p.role === "hospital" && p.hospital_id) {
    const [r] = await sql`SELECT 1 FROM hospital_requests WHERE incident_id=${incidentId} AND hospital_id=${p.hospital_id} LIMIT 1`;
    return !!r;
  }
  if (p.role === "ambulance_crew" && p.ambulance_id) {
    const [r] = await sql`SELECT 1 FROM incidents WHERE id=${incidentId} AND assigned_ambulance_id=${p.ambulance_id}`;
    return !!r;
  }
  return false;
}

export async function audit(userId: string | null, action: string, ok: boolean, ip?: string): Promise<void> {
  await sql`INSERT INTO auth_audit (user_id, action, ok, ip) VALUES (${userId}, ${action}, ${ok}, ${ip ?? null})`;
}
