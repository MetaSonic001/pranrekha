"use client";

import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";
import type { Priority } from "@/lib/api";

/* shadcn-style primitives, hand-written (shadcn is copy-in by design) */

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-brand text-white hover:brightness-110 shadow-sm",
        teal: "bg-teal text-white hover:brightness-110 shadow-sm",
        ok: "bg-ok text-white hover:brightness-110 shadow-sm",
        outline: "border border-border bg-card hover:bg-muted",
        ghost: "hover:bg-muted",
        danger: "bg-[#b42318] text-white hover:brightness-110",
        subtle: "bg-muted hover:brightness-95 dark:hover:brightness-125",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-10 px-4",
        lg: "h-12 px-6 text-base",
        xl: "h-16 px-8 text-lg rounded-2xl",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[var(--radius)] border border-border bg-card", className)} {...props} />;
}

export function CardHeader({ title, icon, right, className }: { title: React.ReactNode; icon?: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-2 px-3 pt-3 pb-2", className)}>
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
        {icon}
        {title}
      </div>
      {right}
    </div>
  );
}

export function Badge({ className, children, tone = "muted" }: { className?: string; children: React.ReactNode; tone?: "muted" | "ok" | "bad" | "brand" | "teal" | "warn" }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    ok: "bg-ok/15 text-ok",
    bad: "bg-bad/15 text-bad",
    brand: "bg-brand/15 text-brand",
    teal: "bg-teal/15 text-teal",
    warn: "bg-p2/15 text-p2",
  } as const;
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", tones[tone], className)}>{children}</span>;
}

export function SimBadge({ className, label = "SIM" }: { className?: string; label?: string }) {
  return (
    <span
      title="Simulated data — no live integration in the PoC"
      className={cn("inline-flex items-center rounded-full border border-dashed border-current px-1.5 py-px text-[9px] font-bold tracking-wider text-muted-foreground uppercase", className)}
    >
      {label}
    </span>
  );
}

const PRI: Record<Priority, { color: string; shape: string; text: string; label: string }> = {
  P1: { color: "var(--p1)", shape: "◆", text: "#fff", label: "Critical" },
  P2: { color: "var(--p2)", shape: "▲", text: "#1a1200", label: "Serious" },
  P3: { color: "var(--p3)", shape: "●", text: "#1a1a00", label: "Moderate" },
  P4: { color: "var(--p4)", shape: "○", text: "#001a26", label: "Minor" },
};

export function PriorityChip({ p, size = "sm", withLabel }: { p: Priority | null | undefined; size?: "sm" | "lg"; withLabel?: boolean }) {
  if (!p) return <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">—</span>;
  const s = PRI[p];
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full font-bold tabular", size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-[11px]")}
      style={{ background: s.color, color: s.text }}
    >
      <span aria-hidden>{s.shape}</span>
      {p}
      {withLabel && <span className="font-medium opacity-90">· {s.label}</span>}
    </span>
  );
}

export const priorityColor = (p: Priority | null | undefined) => (p ? PRI[p].color : "#8b93a5");
export const priorityHex: Record<Priority, string> = { P1: "#D55E00", P2: "#E69F00", P3: "#F0E442", P4: "#56B4E9" };

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn("h-9 w-full rounded-lg border border-border bg-card px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring", className)}
      {...props}
    />
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-border bg-muted px-1 font-mono text-[10px] text-muted-foreground">{children}</kbd>;
}

/** Countdown ring for closed-loop requests. */
export function CountdownRing({ deadline, start, size = 28, color = "var(--brand)" }: { deadline: string; start: string; size?: number; color?: string }) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const total = new Date(deadline).getTime() - new Date(start).getTime();
  const left = Math.max(0, new Date(deadline).getTime() - now);
  const frac = total > 0 ? left / total : 0;
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth="3" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={frac < 0.25 ? "var(--p1)" : color} strokeWidth="3" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} strokeLinecap="round" />
      </svg>
      <span className="absolute font-mono text-[9px] tabular">{Math.ceil(left / 1000)}</span>
    </span>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: React.ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm select-none">
      <span
        role="switch"
        aria-checked={checked}
        tabIndex={0}
        onClick={() => onChange(!checked)}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && onChange(!checked)}
        className={cn("relative inline-block h-5 w-9 rounded-full transition-colors", checked ? "bg-ok" : "bg-muted-foreground/40")}
      >
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </span>
      {label}
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange, className }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cn("inline-flex rounded-lg border border-border bg-muted p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn("cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors", value === o.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
