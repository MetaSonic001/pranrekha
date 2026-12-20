import Link from "next/link";
import { ArrowRight, Building2, Map, MessageSquareText, Mic, Radio, ShieldCheck, Siren, Smartphone, WifiOff } from "lucide-react";
import { Logo } from "@/components/nav";

const STATS = [
  { n: "1,84,769", l: "road deaths in India in 2025 — about 506 a day", s: "MoRTH, Road Accidents in India 2025" },
  { n: "~1 in 4", l: "highway ambulance requests never reached the scene; those that did took 25–35 min", s: "Giribabu et al., JFMPC 2024 (n=225)" },
  { n: "0", l: "transfers allowed after stabilisation by Odisha 108 — the first hospital is the last hospital", s: "Odisha 108 empanelled-hospital order (via OdishaBytes)" },
];

const STEPS = [
  { t: "Crash", d: "Phone detects it, or the rider / a bystander presses SOS — app, web, voice, SMS or 112.", icon: Smartphone },
  { t: "Intake", d: "AI voice agent in Hindi/English asks one question at a time; tap-mode and SMS when the network is weak.", icon: Mic },
  { t: "Triage", d: "Deterministic rules set P1–P4. The LLM never sets priority.", icon: ShieldCheck },
  { t: "Dispatch", d: "Parallel agents rank ambulances by capability then ETA. A human approves.", icon: Radio },
  { t: "Hospital", d: "Appropriate, not nearest: trauma-capable hospitals are asked in parallel and must confirm, by name, in time.", icon: Building2 },
  { t: "Handover", d: "Every timestamp on one record; a PM-RAHAT / eDAR packet is ready at the door.", icon: MessageSquareText },
];

const SURFACES = [
  { href: "/sos?demo=1", t: "SOS / caller", d: "Hold-to-SOS, live AI voice call, tap answers, offline SMS + 112.", icon: Siren, tone: "from-[#FF6B35] to-[#ff9a6b]" },
  { href: "/control", t: "Control room", d: "Live map, approvals, closed-loop hospital requests, takeover.", icon: Radio, tone: "from-[#0f172a] to-[#1e293b]" },
  { href: "/hospital?h=mkcg", t: "Hospital portal", d: "Pre-arrival summary, accept / decline with countdown, handover.", icon: Building2, tone: "from-[#14B8A6] to-[#5eead4]" },
  { href: "/planning", t: "Readiness planning", d: "Coverage by network minutes, MCLP base optimiser, what-ifs.", icon: Map, tone: "from-[#0b3b2e] to-[#009E73]" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0b0d12] text-[#e7e9ee]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo className="text-white" />
        <nav className="flex gap-5 text-sm text-[#8b93a5]">
          <Link href="/control" className="hover:text-white">Control room</Link>
          <Link href="/hospital" className="hover:text-white">Hospital</Link>
          <Link href="/planning" className="hover:text-white">Planning</Link>
          <Link href="/sos" className="font-medium text-[#FF6B35] hover:brightness-110">SOS →</Link>
        </nav>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pt-10 pb-16">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(255,107,53,0.18),transparent_60%)]" />
        <div className="relative">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#252a36] px-3 py-1 text-xs text-[#8b93a5]">
            CoERS Road Safety Hackathon 2027 · Theme 3: Emergency care · Pilot: Ganjam, Odisha
          </p>
          <h1 className="max-w-4xl text-5xl leading-[1.05] font-semibold tracking-tight md:text-6xl">
            From crash to care, <span className="text-[#FF6B35]">one unbroken line.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-[#a3abbd]">
            PranRekha is a coordination layer on top of 112, 108, NHAI 1033, hospitals and PM-RAHAT. One incident record, many channels, every hand-off confirmed by a named human — and the first hospital chosen because it can actually treat the patient.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/control" className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#FF6B35] px-6 font-medium text-white hover:brightness-110">
              Open the control room <ArrowRight size={18} />
            </Link>
            <Link href="/sos?demo=1" className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#252a36] px-6 font-medium hover:bg-[#12151c]">
              Report a crash (SOS)
            </Link>
          </div>

          <svg viewBox="0 0 1000 60" className="mt-12 h-14 w-full" aria-hidden>
            <path d="M0 30 H330 L360 8 L390 52 L420 18 L440 30 H1000" stroke="#FF6B35" strokeWidth="3" fill="none" className="lifeline" />
            <circle cx="0" cy="30" r="5" fill="#FF6B35" />
            <circle cx="1000" cy="30" r="5" fill="#14B8A6" />
          </svg>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 md:grid-cols-3">
        {STATS.map((s) => (
          <div key={s.n} className="rounded-2xl border border-[#252a36] bg-[#12151c] p-6">
            <div className="text-4xl font-semibold text-[#FF6B35] tabular">{s.n}</div>
            <p className="mt-2 text-[15px] text-[#d4d8e1]">{s.l}</p>
            <p className="mt-3 text-xs text-[#6b7385]">{s.s}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-2xl font-semibold">The line, step by step</h2>
        <div className="mt-6 grid gap-3 md:grid-cols-6">
          {STEPS.map((s, i) => (
            <div key={s.t} className="relative rounded-xl border border-[#252a36] bg-[#12151c] p-4">
              <div className="flex items-center justify-between">
                <s.icon size={18} className="text-[#14B8A6]" />
                <span className="font-mono text-xs text-[#6b7385]">0{i + 1}</span>
              </div>
              <div className="mt-3 font-medium">{s.t}</div>
              <p className="mt-1 text-xs leading-relaxed text-[#8b93a5]">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <h2 className="text-2xl font-semibold">Four surfaces, one record</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {SURFACES.map((s) => (
            <Link key={s.href} href={s.href} className="group overflow-hidden rounded-2xl border border-[#252a36] bg-[#12151c] transition hover:border-[#3a4152]">
              <div className={`h-2 bg-gradient-to-r ${s.tone}`} />
              <div className="flex items-start gap-4 p-6">
                <div className="rounded-xl bg-[#1a1e27] p-3">
                  <s.icon size={22} className="text-[#FF6B35]" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-lg font-medium">
                    {s.t} <ArrowRight size={18} className="text-[#6b7385] transition group-hover:translate-x-1 group-hover:text-white" />
                  </div>
                  <p className="mt-1 text-sm text-[#8b93a5]">{s.d}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-16 md:grid-cols-2">
        <div className="rounded-2xl border border-[#252a36] bg-[#12151c] p-6">
          <h3 className="flex items-center gap-2 font-medium"><WifiOff size={18} className="text-[#E69F00]" /> Works when the network doesn&apos;t</h3>
          <p className="mt-2 text-sm text-[#8b93a5]">
            Voice → tap answers → a 160-character RG1 SMS → tel:112. The phone makes the incident ID, so every channel merges into the same record instead of creating duplicates. 1,921 Odisha villages have no mobile coverage at all.
          </p>
        </div>
        <div className="rounded-2xl border border-[#252a36] bg-[#12151c] p-6">
          <h3 className="flex items-center gap-2 font-medium"><ShieldCheck size={18} className="text-[#009E73]" /> Never promises what isn&apos;t confirmed</h3>
          <p className="mt-2 text-sm text-[#8b93a5]">
            The voice agent and the caller&apos;s screen may only say &quot;ambulance on the way&quot; or &quot;hospital ready&quot; after the 108 adapter or a named doctor confirms it. A claim guard rewrites any unconfirmed promise before it is spoken.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-2xl border border-dashed border-[#3a4152] p-6">
          <h3 className="font-medium">Run the demo (3 tabs)</h3>
          <ol className="mt-3 grid gap-2 text-sm text-[#a3abbd] md:grid-cols-3">
            <li><span className="font-mono text-[#FF6B35]">1</span> Open <Link className="underline" href="/control">/control</Link> and press <b>Reset demo</b>.</li>
            <li><span className="font-mono text-[#FF6B35]">2</span> Open <Link className="underline" href="/sos?demo=1">/sos?demo=1</Link> on a phone or second tab, hold SOS, answer by voice or taps.</li>
            <li><span className="font-mono text-[#FF6B35]">3</span> Approve dispatch (A), then accept in <Link className="underline" href="/hospital?h=mkcg">/hospital</Link> as Dr. Anil. Watch the ambulance move.</li>
          </ol>
          <p className="mt-4 text-xs text-[#6b7385]">
            Real: OpenStreetMap roads and facility locations (ODbL). Simulated and labelled SIM: ambulance fleet, hospital capabilities, 108/112/eDAR/PM-RAHAT adapters, crash points. PranRekha complements 112/108 — it does not replace them.
          </p>
        </div>
      </section>
    </main>
  );
}
