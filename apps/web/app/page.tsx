"use client";

import { Activity, Ambulance, ArrowRight, BarChart3, Building2, Map, Mic, Radio, ShieldCheck, Siren, Smartphone, Users, WifiOff } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { useAreaTheme } from "@/lib/theme";

const STATS = [
  { n: "818", l: "road crashes in Ganjam district in 2024, with 391 deaths", s: "Ganjam police figures via OrissaPOST" },
  { n: "~1 in 4", l: "highway ambulance requests never reached the scene in one Indian study; the rest took 25–35 min", s: "Giribabu et al., JFMPC 2024 (n=225)" },
  { n: "0", l: "transfers after stabilisation under Odisha 108 rules, so the first hospital must be the right one", s: "Odisha 108 empanelment order" },
];

const STEPS = [
  { t: "Report", d: "App, web, AI voice call, SMS or 112. All channels merge into one record.", icon: Smartphone },
  { t: "Triage", d: "Fixed rules set P1–P4. The AI only asks questions; it never decides priority.", icon: ShieldCheck },
  { t: "Dispatch", d: "Units ranked by capability, then road ETA. A human approves every unit.", icon: Radio },
  { t: "Agencies", d: "Nearest police station, fire and rescue when needed, NHAI 1033 on national highways.", icon: Siren },
  { t: "Hospital", d: "The right hospital, not just the nearest. It must confirm by name before the patient leaves.", icon: Building2 },
  { t: "Handover", d: "The crew sends vitals on the way. Every timestamp is logged for audit and PM-RAHAT.", icon: Activity },
];

const ROLES = [
  { href: "/sos?demo=1", t: "Rider or bystander", d: "Hold-to-SOS, live AI voice in Hindi or English, tap answers in Odia, SMS when offline.", icon: Siren, sign: false },
  { href: "/login?next=/control", t: "112 control room", d: "One queue, live map, approve units, closed-loop hospital requests, take over the call.", icon: Radio, sign: true },
  { href: "/login?next=/crew", t: "Ambulance crew", d: "One large next-step button, route, receiving hospital, and a vitals pad sent ahead to the ED.", icon: Ambulance, sign: true },
  { href: "/login?next=/hospital", t: "Hospital ED", d: "Accept or decline in time with a reason, see incoming patients and vitals, confirm handover.", icon: Building2, sign: true },
  { href: "/login?next=/planning", t: "District planner", d: "Road-network coverage, crash clusters, and an optimiser that places new ambulance bases.", icon: Map, sign: true },
  { href: "/login?next=/analytics", t: "Audit and analytics", d: "Crash-to-care intervals from the event log, compared with national benchmarks.", icon: BarChart3, sign: true },
];

export default function Home() {
  useAreaTheme("public");
  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Wordmark />
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Staff sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/sos?demo=1">
                <Siren className="size-4" /> Try SOS
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-40 h-[480px] bg-[radial-gradient(ellipse_at_top,oklch(0.68_0.19_42/0.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-12 sm:pt-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" /> Pilot design: Ganjam, Odisha · NH-16, NH-59, SH-17
          </div>
          <h1 className="mt-5 max-w-3xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-6xl">From crash to care, one unbroken line.</h1>
          <p className="mt-5 max-w-2xl text-lg text-pretty text-muted-foreground">
            PranRekha connects the caller, 112, the 108 ambulance, police, fire and the hospital on one live record. It works on 2G and SMS, so no handoff is lost and no patient arrives at a hospital that cannot treat them.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link href="/sos?demo=1">
                <Siren className="size-5" /> Raise a demo SOS
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <Link href="/login">
                Open the dashboards <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Mic className="size-4" /> Voice AI with human takeover
            </span>
            <span className="flex items-center gap-1.5">
              <WifiOff className="size-4" /> SMS fallback in 160 characters
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="size-4" /> Family tracking link, no medical data
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-16 md:grid-cols-3">
        {STATS.map((s) => (
          <div key={s.l} className="rounded-2xl border border-border bg-card p-6">
            <div className="text-4xl font-semibold tracking-tight tabular">{s.n}</div>
            <p className="mt-2 text-sm">{s.l}</p>
            <p className="mt-3 text-xs text-muted-foreground">{s.s}</p>
          </div>
        ))}
      </section>

      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">How one incident flows</h2>
          <p className="mt-1 text-muted-foreground">Every step is a timestamped event on the same record, so delays show up and can be measured.</p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="flex gap-4 rounded-2xl border border-border bg-card p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </span>
                <div>
                  <div className="text-xs font-medium text-muted-foreground tabular">Step {i + 1}</div>
                  <div className="font-semibold">{s.t}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">One screen for each person in the chain</h2>
        <p className="mt-1 text-muted-foreground">Staff screens need a sign-in and each role sees only its own work. Demo PIN for every account: 2468.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((r) => (
            <Link key={r.t} href={r.href} className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/50 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary">
                  <r.icon className="size-5" />
                </span>
                <span className="text-xs text-muted-foreground">{r.sign ? "Sign-in" : "Public"}</span>
              </div>
              <div className="mt-4 flex items-center gap-1 font-semibold">
                {r.t} <ArrowRight className="size-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{r.d}</p>
            </Link>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted-foreground">
          <span>PranRekha · Team Enigma Trio · Road Safety Hackathon 2027 (Theme 3: emergency care)</span>
          <span>Prototype. Fleet, hospitals&apos; capacity and incidents are simulated; roads and facilities are from OpenStreetMap.</span>
        </div>
      </footer>
    </main>
  );
}
