export * from "./types";
export * from "./triage";
export * from "./ranking";
export * from "./sms";
export * from "./crash";
export * from "./claims";
export { ulid } from "ulid";

/** Escalation-to-human rules (deterministic). */
export interface EscalationInput {
  callerAskedHuman: boolean;
  unintelligibleTurns: number;
  locationAttempts: number;
  locationResolved: boolean;
  callSeconds: number;
  coreFieldsComplete: boolean;
  pipelineErrors: number;
  redFlag: boolean;
}

export function escalationReasons(x: EscalationInput): string[] {
  const r: string[] = [];
  if (x.callerAskedHuman) r.push("Caller asked for a human");
  if (x.unintelligibleTurns >= 2) r.push("Two unintelligible turns");
  if (x.locationAttempts >= 2 && !x.locationResolved) r.push("Location unresolved after two attempts");
  if (x.callSeconds > 180 && !x.coreFieldsComplete) r.push("Over 3 minutes without core fields");
  if (x.pipelineErrors >= 2) r.push("Repeated voice pipeline errors");
  if (x.redFlag) r.push("Red-flag triage: operator should listen in");
  return r;
}
