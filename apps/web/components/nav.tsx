"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Building2, Map, Radio, Siren, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { SimBadge } from "./ui";

export const DEMO_USERS = [
  { id: "u-ravi", name: "Ravi Pradhan", role: "Rider", href: "/sos" },
  { id: "u-sunita", name: "Sunita Sahu", role: "Bystander", href: "/sos" },
  { id: "u-priya", name: "Priya Mohanty", role: "112/108 operator", href: "/control" },
  { id: "u-anil", name: "Dr. Anil Behera", role: "MKCG casualty", href: "/hospital?h=mkcg" },
  { id: "u-swati", name: "Dr. Swati Patnaik", role: "BCMS emergency", href: "/hospital?h=bcms" },
  { id: "u-rakesh", name: "Rakesh Das", role: "NHAI planner", href: "/planning" },
] as const;

const LINKS = [
  { href: "/sos", label: "SOS", icon: Siren },
  { href: "/control", label: "Control room", icon: Radio },
  { href: "/hospital", label: "Hospital", icon: Building2 },
  { href: "/planning", label: "Planning", icon: Map },
];

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <rect width="24" height="24" rx="6" fill="#FF6B35" />
        <path d="M3 13h4l2-5 3 9 2-6 1.5 2H21" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      PranRekha
      <span className="hidden font-normal text-muted-foreground sm:inline">प्राणरेखा</span>
    </span>
  );
}

export function useDemoUser(defaultId: string) {
  const [id, setId] = useState(defaultId);
  useEffect(() => {
    const v = localStorage.getItem("pr-user");
    if (v) setId(v);
  }, []);
  return DEMO_USERS.find((u) => u.id === id) ?? DEMO_USERS.find((u) => u.id === defaultId)!;
}

export function TopNav({ right, dark }: { right?: React.ReactNode; dark?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<string | null>(null);
  useEffect(() => {
    setUser(localStorage.getItem("pr-user"));
  }, []);
  const u = DEMO_USERS.find((x) => x.id === user);
  return (
    <header className={cn("relative z-30 flex h-12 shrink-0 items-center gap-4 border-b border-border px-4", dark ? "bg-[#0b0d12]" : "bg-card")}>
      <Link href="/">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
              path?.startsWith(l.href) ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <l.icon size={15} />
            <span className="hidden md:inline">{l.label}</span>
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        {right}
        <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground lg:flex">
          <SimBadge /> = simulated (fleet, capabilities, adapters)
        </span>
        <div className="relative">
          <button onClick={() => setOpen(!open)} className="flex cursor-pointer items-center gap-2 rounded-full border border-border px-2.5 py-1 text-xs hover:bg-muted">
            <UserRound size={14} />
            {u ? u.name : "Demo user"}
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
              <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Switch demo user</div>
              {DEMO_USERS.map((d) => (
                <Link
                  key={d.id}
                  href={d.href}
                  onClick={() => {
                    localStorage.setItem("pr-user", d.id);
                    setUser(d.id);
                    setOpen(false);
                  }}
                  className="flex items-center justify-between px-3 py-2 text-sm hover:bg-muted"
                >
                  <span>{d.name}</span>
                  <span className="text-[11px] text-muted-foreground">{d.role}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function LiveDot({ ok }: { ok: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span className={cn("h-2 w-2 rounded-full", ok ? "bg-ok" : "bg-bad")} />
      {ok ? "live" : "offline"}
      <Activity size={12} className={ok ? "text-ok" : "text-bad"} />
    </span>
  );
}
