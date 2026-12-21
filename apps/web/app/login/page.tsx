"use client";

import { Ambulance, ArrowLeft, ArrowRight, Building2, Loader2, LockKeyhole, Map as MapIcon, Radio, ShieldCheck, UserCog } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { LogoMark, Wordmark } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { api, type DemoUser, type Role } from "@/lib/api";
import { HOME_FOR, useAuth } from "@/lib/auth";
import { initials, ROLE_LABEL } from "@/lib/format";
import { useAreaTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const ROLE_ICON: Record<Role, React.ElementType> = { operator: Radio, hospital: Building2, ambulance_crew: Ambulance, planner: MapIcon, admin: UserCog };
const ROLE_ORDER: Role[] = ["operator", "hospital", "ambulance_crew", "planner", "admin"];
const ROLE_BLURB: Record<Role, string> = {
  operator: "Run the Ganjam desk: approve dispatch, watch the AI call, take over.",
  hospital: "Accept or decline incoming patients, see pre-arrival vitals, set capacity.",
  ambulance_crew: "Your job, route, status taps and vitals — built for a moving vehicle.",
  planner: "Coverage, crash clusters and where the next ambulance base should go.",
  admin: "Everything, for pilot administration.",
};

function LoginInner() {
  useAreaTheme("public");
  const { login, user, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [users, setUsers] = useState<DemoUser[] | null>(null);
  const [picked, setPicked] = useState<DemoUser | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api<DemoUser[]>("/auth/demo-users", { auth: false })
      .then(setUsers)
      .catch((e) => setErr((e as Error).message));
  }, []);
  useEffect(() => {
    if (params.get("expired")) toast.info("Your session ended — please sign in again.");
  }, [params]);
  useEffect(() => {
    if (ready && user && !params.get("switch")) router.replace(params.get("next") || HOME_FOR[user.role]);
  }, [ready, user, router, params]);

  const submit = async (code = pin) => {
    if (!picked || code.length < 4) return;
    setBusy(true);
    setErr(null);
    try {
      const u = await login(picked.id, code);
      toast.success(`Signed in as ${u.name}`);
      const next = params.get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : HOME_FOR[u.role]);
    } catch (e) {
      setErr((e as Error).message);
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  const grouped = ROLE_ORDER.map((r) => [r, (users ?? []).filter((u) => u.role === r)] as const).filter(([, l]) => l.length);

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0b0f17] p-10 text-white lg:flex">
        <div className="absolute inset-0 opacity-[0.35]" style={{ background: "radial-gradient(60% 50% at 20% 20%, #ff6b3533, transparent), radial-gradient(50% 40% at 80% 80%, #14b8a633, transparent)" }} />
        <Wordmark className="relative [&_div]:text-white [&_.text-muted-foreground]:text-white/60" />
        <div className="relative space-y-6">
          <svg viewBox="0 0 520 80" className="w-full max-w-lg" aria-hidden>
            <path d="M0 40h120l18-26 26 52 22-42 16 16h318" fill="none" stroke="#ff6b35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lifeline" />
          </svg>
          <h1 className="max-w-md text-3xl leading-tight font-semibold tracking-tight">One shared incident record from the crash to the hospital bed.</h1>
          <ul className="max-w-md space-y-2.5 text-sm text-white/75">
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#14b8a6]" /> Each role sees only what it needs: hospitals see their own patients, crews see their own job.
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#14b8a6]" /> Every action is written to an append-only audit log.
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#14b8a6]" /> The AI proposes; people and systems confirm. Nothing is promised to a caller before it is confirmed.
            </li>
          </ul>
        </div>
        <p className="relative text-xs text-white/45">Proof of concept for the Road Safety Hackathon 2027 · Ganjam, Odisha · Team Enigma Trio</p>
      </div>

      <div className="flex flex-col bg-background">
        <div className="flex items-center justify-between p-4 lg:p-6">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Home
          </Link>
          <LogoMark className="lg:hidden" />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-10">
          {!picked ? (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">Sign in to a workspace</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pick a demo account. Riders and bystanders never need an account: they use the SOS page or the app.</p>
              {err && <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{err}. Is the API running on port 4000?</div>}
              <div className="mt-6 space-y-5">
                {!users && !err && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Loading accounts…
                  </div>
                )}
                {grouped.map(([role, list]) => {
                  const Icon = ROLE_ICON[role];
                  return (
                    <div key={role}>
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        <Icon className="size-3.5" /> {ROLE_LABEL[role]}
                      </div>
                      <div className="grid gap-2">
                        {list.map((u) => (
                          <button
                            key={u.id}
                            onClick={() => (setPicked(u), setPin(""), setErr(null))}
                            className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition hover:border-primary/50 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">{initials(u.name)}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium">{u.name}</span>
                              <span className="block truncate text-xs text-muted-foreground">{u.hospital_name ?? u.callsign ?? ROLE_BLURB[role]}</span>
                            </span>
                            <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <button type="button" onClick={() => setPicked(null)} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-4" /> Choose another account
              </button>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 font-semibold text-primary">{initials(picked.name)}</span>
                <div>
                  <div className="text-lg font-semibold">{picked.name}</div>
                  <div className="text-sm text-muted-foreground">{picked.hospital_name ?? picked.callsign ?? ROLE_LABEL[picked.role]}</div>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">{ROLE_BLURB[picked.role]}</p>
              <label className="mt-6 mb-2 flex items-center gap-1.5 text-sm font-medium">
                <LockKeyhole className="size-4" /> 4-digit PIN
              </label>
              <InputOTP
                maxLength={4}
                value={pin}
                autoFocus
                inputMode="numeric"
                pattern="^[0-9]*$"
                onChange={(v) => {
                  setPin(v);
                  if (v.length === 4) void submit(v);
                }}
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3].map((i) => (
                    <InputOTPSlot key={i} index={i} className={cn("h-14 w-14 text-xl", err && "border-destructive")} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
              <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                Demo PIN for every staff account: <b className="font-mono text-foreground">2468</b>. A pilot would use per-user PINs or state SSO. After 10 failed tries per minute, sign-in is paused.
              </p>
              <Button type="submit" size="lg" className="mt-6 h-12 w-full text-base" disabled={busy || pin.length < 4}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : "Sign in"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
