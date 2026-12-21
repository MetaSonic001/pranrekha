"use client";

import {
  Ambulance as AmbIcon,
  Bot,
  Building2,
  Check,
  CircleDot,
  Cog,
  Flame,
  HeartPulse,
  MessageSquare,
  Phone,
  PlugZap,
  Shield,
  Siren,
  User,
} from "lucide-react";
import type { IncidentEvent, Priority, TrackStep } from "@/lib/api";
import { clock, PRIORITY, STATUS_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ brand */

export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#FF6B35" />
      <path d="M4 17h6l2.5-6 4 12 3-9 2 3H28" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className, sub = true }: { className?: string; sub?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight">
          PranRekha <span className="font-normal text-muted-foreground">प्राणरेखा</span>
        </div>
        {sub && <div className="text-[11px] text-muted-foreground">From crash to care, one unbroken line</div>}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- severity */

/** Okabe–Ito colour + distinct shape per priority (never colour alone). */
export function PriorityShape({ p, size = 10 }: { p: Priority | null; size?: number }) {
  const c = p ? PRIORITY[p].hex : "#8b93a5";
  if (p === "P1")
    return (
      <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden>
        <path d="M5 0.5 9.5 9.5H0.5Z" fill={c} />
      </svg>
    );
  if (p === "P2")
    return (
      <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden>
        <path d="M5 0.5 9.5 5 5 9.5 0.5 5Z" fill={c} />
      </svg>
    );
  if (p === "P3")
    return (
      <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden>
        <rect x="1" y="1" width="8" height="8" rx="1.5" fill={c} />
      </svg>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden>
      <circle cx="5" cy="5" r="4.5" fill={c} />
    </svg>
  );
}

export function PriorityBadge({ p, className, large }: { p: Priority | null; className?: string; large?: boolean }) {
  const c = p ? PRIORITY[p].hex : "#8b93a5";
  return (
    <span
      title={p ? PRIORITY[p].desc : "Not yet triaged"}
      className={cn("inline-flex items-center gap-1 rounded-md border font-semibold tabular", large ? "px-2 py-1 text-sm" : "px-1.5 py-0.5 text-[11px]", className)}
      style={{ borderColor: `${c}66`, background: `${c}1f`, color: c }}
    >
      <PriorityShape p={p} size={large ? 11 : 9} />
      {p ?? "—"}
    </span>
  );
}

const STATUS_TONE: Record<string, string> = {
  reported: "bg-muted text-muted-foreground",
  triaged: "bg-p2/15 text-p2",
  dispatched: "bg-brand/15 text-brand",
  on_scene: "bg-info/15 text-info dark:text-p4",
  transporting: "bg-teal/15 text-teal",
  at_hospital: "bg-ok/15 text-ok",
  handed_over: "bg-ok/15 text-ok",
  cancelled: "bg-muted text-muted-foreground line-through",
  closed: "bg-muted text-muted-foreground",
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium", STATUS_TONE[status] ?? "bg-muted", className)}>{STATUS_LABEL[status] ?? status}</span>;
}

/** Marks anything not backed by a real integration. */
export function SimBadge({ className, label = "SIM" }: { className?: string; label?: string }) {
  return (
    <span
      title="Simulated in this proof of concept — no live government integration"
      className={cn("inline-flex items-center rounded border border-dashed border-p2/60 px-1 py-px text-[9px] font-semibold tracking-wide text-p2", className)}
    >
      {label}
    </span>
  );
}

export function SourceTag({ kind, className }: { kind: "real" | "synthetic" | "sim" | "osm"; className?: string }) {
  const m = {
    real: ["REAL", "border-ok/50 text-ok"],
    osm: ["OSM", "border-info/50 text-info dark:text-p4"],
    synthetic: ["SYNTHETIC", "border-bad/60 text-bad"],
    sim: ["SIM", "border-p2/60 text-p2 border-dashed"],
  }[kind];
  return <span className={cn("inline-flex rounded border px-1 py-px text-[9px] font-semibold tracking-wide", m[1], className)}>{m[0]}</span>;
}

/* ------------------------------------------------------------- countdown */

export function CountdownRing({ total, remaining, size = 44, label }: { total: number; remaining: number; size?: number; label?: string }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, remaining / Math.max(1, total)));
  const color = frac > 0.5 ? "var(--ok)" : frac > 0.2 ? "var(--p2)" : "var(--p1)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="timer" aria-label={`${Math.ceil(remaining)} seconds left`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={4} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1s linear, stroke .3s" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[13px] font-semibold tabular">{Math.max(0, Math.ceil(remaining))}</span>
        {label && <span className="text-[8px] text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- timeline */

function eventIcon(e: IncidentEvent) {
  const t = e.type;
  if (t.startsWith("agency")) return e.data?.kind === "fire" ? Flame : Shield;
  if (t.startsWith("family")) return MessageSquare;
  if (t.startsWith("vitals")) return HeartPulse;
  if (t.startsWith("hospital")) return Building2;
  if (t.startsWith("ambulance") || t.startsWith("dispatch") || t.startsWith("crew")) return AmbIcon;
  if (t.startsWith("voice") || t.startsWith("operator")) return Phone;
  if (t.startsWith("sms")) return MessageSquare;
  if (e.actor === "ai") return Bot;
  if (e.actor === "human") return User;
  if (e.actor === "adapter") return PlugZap;
  return Cog;
}

const ACTOR_TONE: Record<IncidentEvent["actor"], string> = {
  ai: "text-info dark:text-p4 bg-info/10",
  human: "text-ok bg-ok/10",
  system: "text-muted-foreground bg-muted",
  adapter: "text-bad bg-bad/10",
};

export function Timeline({ events, compact }: { events: IncidentEvent[]; compact?: boolean }) {
  return (
    <ol className="relative space-y-0">
      {events.map((e, i) => {
        const Icon = eventIcon(e);
        const warn = /red_flag|declined|timed_out|escalation|claim_blocked|cancelled/.test(e.type);
        return (
          <li key={String(e.seq)} className="relative flex gap-2.5 pb-3">
            {i < events.length - 1 && <span className="absolute top-6 bottom-0 left-[11px] w-px bg-border" />}
            <span className={cn("relative z-10 mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full", warn ? "bg-p1/15 text-p1" : ACTOR_TONE[e.actor])}>
              <Icon size={12} />
            </span>
            <div className="min-w-0 flex-1">
              <div className={cn("leading-snug", compact ? "text-xs" : "text-[13px]")}>{e.message}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                <span className="tabular">{clock(e.at)}</span>
                <span>·</span>
                <span className="uppercase tracking-wide">{e.agent ? `${e.agent} agent` : e.actor === "adapter" ? "adapter (SIM)" : e.actor}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------- milestones */

export function LifelineStepper({ steps, cancelled, dense, text = { now: "In progress — shown here only once confirmed", wait: "Waiting" } }: { steps: TrackStep[]; cancelled?: boolean; dense?: boolean; text?: { now: string; wait: string } }) {
  const lastDone = steps.reduce((acc, s, i) => (s.at ? i : acc), -1);
  return (
    <ol className="space-y-0">
      {steps.map((s, i) => {
        const done = !!s.at;
        const current = !done && i === lastDone + 1 && !cancelled;
        return (
          <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
            {i < steps.length - 1 && <span className={cn("absolute top-7 bottom-0 left-[13px] w-0.5", i < lastDone ? "bg-ok" : "bg-border")} />}
            <span
              className={cn(
                "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2",
                done ? "border-ok bg-ok text-white" : current ? "border-brand bg-brand/10 text-brand" : "border-border bg-card text-muted-foreground",
              )}
            >
              {done ? <Check size={14} strokeWidth={3} /> : current ? <CircleDot size={14} className="blink-soft" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <div className={cn(dense ? "text-sm" : "text-[15px]", "font-medium", !done && !current && "text-muted-foreground")}>{s.label}</div>
              <div className="text-xs text-muted-foreground tabular">{done ? clock(s.at) : current ? text.now : text.wait}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ----------------------------------------------------------------- misc */

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="pointer-events-none inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1 font-mono text-[10px] text-muted-foreground">{children}</kbd>;
}

export function EmptyState({ icon: Icon = Siren, title, body, children }: { icon?: React.ElementType; title: string; body?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon size={20} />
      </div>
      <div className="font-medium">{title}</div>
      {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
      {children}
    </div>
  );
}

export function LiveDot({ on, label }: { on: boolean; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground" title={on ? "Live updates connected" : "Reconnecting…"}>
      <span className="relative flex h-2 w-2">
        {on && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", on ? "bg-ok" : "bg-p2")} />
      </span>
      {label ?? (on ? "Live" : "Reconnecting")}
    </span>
  );
}
