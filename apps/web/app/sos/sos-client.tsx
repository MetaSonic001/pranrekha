"use client";

import { encodeRg1, flagsFromFields, ulid } from "@pranrekha/shared";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, ChevronLeft, Hand, Headset, Loader2, MapPin, MessageSquare, Mic, MicOff, Phone, PhoneOff, Share2, ShieldCheck, WifiOff, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LifelineStepper, Wordmark } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { api, trackSocket, type Fields, type Incident, type Transcript, type TrackView } from "@/lib/api";
import { useAreaTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl border border-border bg-card shadow-sm", className)}>{children}</div>;
}
type PublicIncident = Pick<Incident, "id" | "status" | "priority" | "track_token" | "human_takeover" | "lat" | "lng">;
interface SosView {
  incident: PublicIncident;
  track: TrackView | null;
  transcripts: Transcript[];
}
import { T, type Lang } from "./strings";
import { startCall, type CallHandle, type CallState } from "./voice";

const DEMO = { lat: 19.865, lng: 84.612, accuracy_m: 15, highway: "NH-59", landmark: "Gangapur" };
type Loc = { lat: number; lng: number; accuracy_m?: number; demo?: boolean };
type Mode = "home" | "choose" | "call" | "tap";

const QUESTIONS = ["victims", "conscious", "breathing", "severe_bleeding", "trapped", "head_injury", "fire_hazard", "vehicle_type"] as const;

export default function SosClient() {
  useAreaTheme("public");
  const [lang, setLang] = useState<Lang>("hi");
  const t = T[lang];
  const [mode, setMode] = useState<Mode>("home");
  const [loc, setLoc] = useState<Loc | null>(null);
  const [locState, setLocState] = useState<"idle" | "locating" | "ok" | "fail">("idle");
  const [role, setRole] = useState<"victim" | "bystander">("bystander");
  const [incidentId, setIncidentId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SosView | null>(null);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [fields, setFields] = useState<Fields>({});
  const [offline, setOffline] = useState(false);
  const [autoCall, setAutoCall] = useState(false);

  // URL flags (?demo=1, ?call=1, ?lang=en, ?id=…) read on the client
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ql = q.get("lang");
    if (ql === "en" || ql === "or" || ql === "hi") setLang(ql);
    if (q.get("demo") === "1") {
      setLoc({ ...DEMO, demo: true });
      setLocState("ok");
    } else locate();
    if (q.get("call") === "1") setAutoCall(true);
    const id = q.get("incident") ?? q.get("id"); // mobile WebView passes ?incident=<ULID>&lang=hi&call=1
    if (id && id.length === 26) {
      setIncidentId(id);
      setMode("choose");
    }
    const on = () => setOffline(!navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locate = () => {
    if (!navigator.geolocation) return setLocState("fail");
    setLocState("locating");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLoc({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy_m: Math.round(p.coords.accuracy) });
        setLocState("ok");
      },
      () => setLocState("fail"),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  };

  const refresh = useCallback(async (id: string) => {
    try {
      const d = await api<SosView>(`/sos/${id}`, { auth: false });
      setDetail(d);
      setTranscripts(d.transcripts);
    } catch {
      /* offline — keep last state */
    }
  }, []);

  useEffect(() => {
    if (!incidentId) return;
    void refresh(incidentId);
    const poll = setInterval(() => void refresh(incidentId), 15000); // weak-network fallback
    return () => clearInterval(poll);
  }, [incidentId, refresh]);

  // live updates via a socket that can only see this one report's redacted status
  const token = detail?.incident.track_token ?? null;
  useEffect(() => {
    if (!token || !incidentId) return;
    const s = trackSocket(token);
    let t: ReturnType<typeof setTimeout> | null = null;
    s.on("track:changed", () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => void refresh(incidentId), 300);
    });
    return () => {
      s.disconnect();
    };
  }, [token, incidentId, refresh]);

  const triggerSos = async () => {
    const id = ulid();
    const l = loc ?? { ...DEMO, demo: true };
    if (!loc) setLoc(l);
    const f: Fields = {
      caller_role: role,
      language: lang,
      location: l.demo ? { lat: l.lat, lng: l.lng, accuracy_m: l.accuracy_m, highway: DEMO.highway, landmark: DEMO.landmark } : { lat: l.lat, lng: l.lng, accuracy_m: l.accuracy_m },
    };
    setIncidentId(id);
    setFields(f);
    setMode("choose");
    history.replaceState(null, "", `/sos?id=${id}${l.demo ? "&demo=1" : ""}${lang !== "hi" ? `&lang=${lang}` : ""}`);
    try {
      await api(`/incidents/${id}`, { method: "PUT", body: { channel: "web_sos", fields: f, is_demo: !!l.demo } });
      void refresh(id);
    } catch {
      setOffline(true); // fall back to SMS ladder; same ULID
    }
  };

  useEffect(() => {
    if (autoCall && incidentId && mode === "choose") setMode("call");
  }, [autoCall, incidentId, mode]);

  const cancelSos = async () => {
    if (!incidentId) return;
    try {
      await api(`/incidents/${incidentId}/cancel`, { body: { reason: "False alarm (SOS sender)" }, auth: false });
      toast.success(t.cancelled);
      void refresh(incidentId);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fff4ee] to-background">
      <header className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/" aria-label="PranRekha home">
          <Wordmark sub={false} />
        </Link>
        <ToggleGroup type="single" variant="outline" size="sm" value={lang} onValueChange={(v) => v && setLang(v as Lang)} aria-label="Language">
          <ToggleGroupItem value="or" className="px-2.5 text-xs">ଓଡ଼ିଆ</ToggleGroupItem>
          <ToggleGroupItem value="hi" className="px-2.5 text-xs">हिंदी</ToggleGroupItem>
          <ToggleGroupItem value="en" className="px-2.5 text-xs">EN</ToggleGroupItem>
        </ToggleGroup>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-16">
        {mode === "home" ? (
          <HomeScreen t={t} loc={loc} locState={locState} role={role} setRole={setRole} onSos={triggerSos} useDemo={() => { setLoc({ ...DEMO, demo: true }); setLocState("ok"); }} />
        ) : (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {t.incident} <span className="font-mono text-foreground">…{incidentId?.slice(-6)}</span>
              </span>
              {loc && (
                <span className="flex items-center gap-1">
                  <MapPin size={12} /> {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)} {loc.demo && "(demo)"}
                </span>
              )}
            </div>

            <StatusPanel t={t} track={detail?.track ?? null} takeover={!!detail?.incident.human_takeover} />
            {detail?.track?.cancelled ? (
              <Card className="border-muted p-4 text-sm text-muted-foreground">{t.cancelled}</Card>
            ) : (
              <>
                {token && <ShareCard t={t} token={token} />}
                {detail && ["reported", "triaged"].includes(detail.incident.status) && (
                  <button onClick={() => void cancelSos()} className="mx-auto flex items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-4">
                    <XCircle className="size-4" /> {t.cancel}
                  </button>
                )}
              </>
            )}

            {mode === "choose" && (
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setMode("call")} className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl bg-brand p-5 text-left text-white shadow-lg shadow-brand/20 transition hover:brightness-105">
                  <Headset size={28} />
                  <span className="text-lg leading-tight font-semibold">{t.talk}</span>
                  <span className="text-xs opacity-90">{t.talkSub}</span>
                </button>
                <button onClick={() => setMode("tap")} className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-border bg-card p-5 text-left transition hover:bg-muted">
                  <Hand size={28} className="text-teal" />
                  <span className="text-lg leading-tight font-semibold">{t.tap}</span>
                  <span className="text-xs text-muted-foreground">{t.tapSub}</span>
                </button>
              </div>
            )}

            {mode === "call" && lang === "or" && <p className="text-center text-sm text-muted-foreground">{t.voiceLangNote}</p>}
            {mode === "call" && incidentId && <CallPanel t={t} lang={lang === "en" ? "en" : "hi"} incidentId={incidentId} transcripts={transcripts} onFallback={() => setMode("tap")} onEnd={() => setMode("choose")} />}
            {mode === "tap" && incidentId && <TapFlow t={t} incidentId={incidentId} fields={fields} setFields={setFields} onDone={() => setMode("choose")} />}

            <FirstAid t={t} />
            <OfflinePanel t={t} incidentId={incidentId!} loc={loc} fields={fields} forced={offline} />
          </>
        )}
      </main>
    </div>
  );
}

function HomeScreen({ t, loc, locState, role, setRole, onSos, useDemo }: { t: (typeof T)[Lang]; loc: Loc | null; locState: string; role: "victim" | "bystander"; setRole: (r: "victim" | "bystander") => void; onSos: () => void; useDemo: () => void }) {
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);
  const started = useRef(0);
  const HOLD_MS = 1200;

  const down = () => {
    started.current = performance.now();
    const step = () => {
      const p = Math.min(1, (performance.now() - started.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        navigator.vibrate?.(200);
        onSos();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  const up = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (progress < 1) setProgress(0);
  };

  const C = 2 * Math.PI * 104;
  return (
    <div className="flex flex-col items-center gap-6 pt-6 text-center">
      <h1 className="text-2xl leading-tight font-semibold">{t.title}</h1>
      <div className="relative flex h-64 w-64 items-center justify-center">
        <span className="pulse-ring absolute inset-6 rounded-full bg-brand/25" />
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 240 240">
          <circle cx="120" cy="120" r="104" stroke="#fde3d6" strokeWidth="10" fill="none" />
          <circle cx="120" cy="120" r="104" stroke="#FF6B35" strokeWidth="10" fill="none" strokeDasharray={C} strokeDashoffset={C * (1 - progress)} strokeLinecap="round" />
        </svg>
        <button
          aria-label={t.hold}
          onPointerDown={down}
          onPointerUp={up}
          onPointerLeave={up}
          onContextMenu={(e) => e.preventDefault()}
          className="relative flex h-48 w-48 cursor-pointer touch-none flex-col items-center justify-center rounded-full bg-gradient-to-b from-[#ff7d4d] to-[#e5531f] text-white shadow-2xl shadow-brand/40 select-none active:scale-95"
        >
          <span className="text-5xl font-black tracking-tight">SOS</span>
          <span className="mt-1 text-sm opacity-90">{progress > 0 ? t.holding : t.hold}</span>
        </button>
      </div>
      <button onClick={onSos} className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4">
        {t.tapInstead}
      </button>

      <Card className="w-full p-4 text-left">
        <div className="mb-2 text-xs font-medium text-muted-foreground">{t.iAm}</div>
        <div className="grid grid-cols-2 gap-2">
          {(["bystander", "victim"] as const).map((r) => (
            <button key={r} onClick={() => setRole(r)} className={cn("cursor-pointer rounded-xl border p-3 text-sm font-medium transition", role === r ? "border-brand bg-brand/10 text-brand-ink" : "border-border hover:bg-muted")}>
              {r === "victim" ? t.victim : t.bystander}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            {locState === "locating" ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} className={loc ? "text-ok" : ""} />}
            {locState === "locating" ? t.locating : loc ? (loc.demo ? t.demoLoc : `${t.gotLoc} ±${loc.accuracy_m ?? "?"} m`) : "GPS —"}
          </span>
          {!loc?.demo && (
            <button onClick={useDemo} className="cursor-pointer text-xs text-brand-ink underline underline-offset-2">
              {t.useDemo}
            </button>
          )}
        </div>
      </Card>
      <p className="text-xs text-muted-foreground">{t.sub}</p>
    </div>
  );
}

function StatusPanel({ t, track, takeover }: { t: (typeof T)[Lang]; track: TrackView | null; takeover: boolean }) {
  const labels: Record<string, string> = { received: t.logged, ambulance: t.ambAssigned, scene: t.ambOnScene, hospital_ready: t.hospAccepted };
  const steps = (track?.steps ?? [{ key: "received", label: t.logged, at: null }]).filter((s) => s.key in labels || s.at).map((s) => ({ ...s, label: labels[s.key] ?? s.label }));
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        <ShieldCheck size={13} className="text-ok" /> {t.status}
        {track?.eta_s != null && <span className="ml-auto font-normal normal-case tabular">ETA ~{Math.ceil(track.eta_s / 60)} min</span>}
      </div>
      <div className="p-4">
        <LifelineStepper steps={steps} cancelled={track?.cancelled} dense text={{ now: t.stepNow, wait: t.stepWait }} />
        {takeover && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-teal/10 px-3 py-2 text-sm">
            <Headset size={16} className="text-teal" /> {t.operator}
          </div>
        )}
        {!track?.steps?.[1]?.at && !track?.cancelled && (
          <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 size={14} className="animate-spin" /> {t.arranging}
          </div>
        )}
      </div>
    </Card>
  );
}

function ShareCard({ t, token }: { t: (typeof T)[Lang]; token: string }) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/track/${token}` : `/track/${token}`;
  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: "PranRekha", text: t.share, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      toast.success(t.copied);
    }
  };
  return (
    <button onClick={() => void share()} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left shadow-sm hover:bg-accent">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-info/10 text-info">
        <Share2 className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{t.share}</span>
        <span className="block truncate text-xs text-muted-foreground">{t.shareSub}</span>
      </span>
    </button>
  );
}

function Orb({ local, remote, state }: { local: number; remote: number; state: CallState }) {
  const level = Math.max(local, remote);
  const botTalking = remote > local && remote > 0.02;
  return (
    <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
      <motion.div
        className="absolute inset-0 rounded-full blur-2xl"
        style={{ background: botTalking ? "radial-gradient(circle, #14B8A6aa, transparent 70%)" : "radial-gradient(circle, #FF6B35aa, transparent 70%)" }}
        animate={{ scale: 1 + level * 1.6 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      />
      <motion.div
        className="relative h-32 w-32 rounded-full shadow-xl"
        style={{
          background: botTalking
            ? "conic-gradient(from 180deg, #14B8A6, #5eead4, #0d9488, #14B8A6)"
            : "conic-gradient(from 0deg, #FF6B35, #ffb08f, #e5531f, #FF6B35)",
        }}
        animate={{ scale: 1 + level * 0.5, rotate: state === "connected" ? 360 : 0 }}
        transition={{ scale: { type: "spring", stiffness: 400, damping: 18 }, rotate: { repeat: Infinity, duration: 8, ease: "linear" } }}
      />
      {state === "connecting" && <Loader2 className="absolute animate-spin text-white" size={32} />}
    </div>
  );
}

function CallPanel({ t, lang, incidentId, transcripts, onFallback, onEnd }: { t: (typeof T)[Lang]; lang: "hi" | "en"; incidentId: string; transcripts: Transcript[]; onFallback: () => void; onEnd: () => void }) {
  const [state, setState] = useState<CallState>("idle");
  const [local, setLocal] = useState(0);
  const [remote, setRemote] = useState(0);
  const [mic, setMic] = useState(true);
  const audio = useRef<HTMLAudioElement>(null);
  const call = useRef<CallHandle | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void startCall({ incidentId, language: lang, audioEl: audio.current!, onState: setState, onLocalLevel: setLocal, onRemoteLevel: setRemote })
      .then((h) => {
        if (cancelled) void h.end();
        else call.current = h;
      })
      .catch(() => setState("failed"));
    return () => {
      cancelled = true;
      void call.current?.end();
    };
  }, [incidentId, lang]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 1e9, behavior: "smooth" });
  }, [transcripts.length]);

  return (
    <Card className="p-4">
      <audio ref={audio} autoPlay />
      <Orb local={local} remote={remote} state={state} />
      <div className="mt-2 text-center text-sm font-medium">
        {state === "connecting" || state === "idle" ? t.connecting : state === "connected" ? (remote > local && remote > 0.02 ? t.speaking : t.listening) : state === "failed" ? <span className="text-p1">{t.callFailed}</span> : "—"}
      </div>
      <div ref={scroller} className="mt-4 max-h-60 space-y-2 overflow-y-auto">
        {transcripts.map((m) => (
          <div key={m.id} className={cn("flex", m.speaker === "caller" ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed", m.speaker === "caller" ? "bg-brand text-white" : m.speaker === "operator" ? "bg-teal/15 text-foreground" : "bg-muted")}>
              {m.speaker === "operator" && <span className="mb-0.5 block text-[10px] font-semibold text-teal uppercase">Operator</span>}
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-3">
        <Button variant="outline" size="lg" onClick={() => { call.current?.setMic(!mic); setMic(!mic); }}>
          {mic ? <Mic size={18} /> : <MicOff size={18} />}
        </Button>
        <Button variant="destructive" size="lg" onClick={async () => { await call.current?.end(); onEnd(); }}>
          <PhoneOff size={18} /> {t.endCall}
        </Button>
        {state === "failed" && (
          <Button variant="secondary" size="lg" onClick={onFallback}>
            <Hand size={18} /> {t.tap}
          </Button>
        )}
      </div>
    </Card>
  );
}

function TapFlow({ t, incidentId, fields, setFields, onDone }: { t: (typeof T)[Lang]; incidentId: string; fields: Fields; setFields: (f: Fields) => void; onDone: () => void }) {
  const [i, setI] = useState(0);
  const q = QUESTIONS[i];
  const answer = async (patch: Fields) => {
    const next = { ...fields, ...patch };
    setFields(next);
    void api(`/incidents/${incidentId}`, { method: "PUT", body: { channel: "web_sos", fields: patch } }).catch(() => {});
    if (i + 1 >= QUESTIONS.length) setI(QUESTIONS.length);
    else setI(i + 1);
  };
  if (!q)
    return (
      <Card className="p-6 text-center">
        <CheckCircle2 className="mx-auto text-ok" size={40} />
        <p className="mt-2 font-medium">{t.done}</p>
        <Button className="mt-4" variant="outline" onClick={onDone}>OK</Button>
      </Card>
    );
  return (
    <Card className="p-5">
      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
        <button disabled={i === 0} onClick={() => setI(i - 1)} className="flex cursor-pointer items-center gap-1 disabled:opacity-30">
          <ChevronLeft size={14} /> {t.back}
        </button>
        <span className="tabular">{i + 1} / {QUESTIONS.length}</span>
      </div>
      <div className="mb-4 h-1 overflow-hidden rounded bg-muted">
        <div className="h-full bg-brand transition-all" style={{ width: `${((i + 1) / QUESTIONS.length) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={String(q)} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          <h2 className="mb-5 text-xl leading-snug font-semibold">{t.q[q]}</h2>
          {q === "victims" ? (
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button key={n} onClick={() => answer({ victims: n })} className="h-16 cursor-pointer rounded-xl border border-border text-2xl font-semibold hover:bg-muted">
                  {n === 4 ? "4+" : n}
                </button>
              ))}
            </div>
          ) : q === "vehicle_type" ? (
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(t.vehicles).map(([k, v]) => (
                <button key={k} onClick={() => answer({ vehicle_type: k })} className="h-14 cursor-pointer rounded-xl border border-border text-sm font-medium hover:bg-muted">
                  {v}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => answer({ [q]: "yes" } as Fields)} className="h-20 cursor-pointer rounded-xl bg-[#0c0a09] text-xl font-semibold text-white hover:brightness-125">{t.yes}</button>
              <button onClick={() => answer({ [q]: "no" } as Fields)} className="h-20 cursor-pointer rounded-xl border-2 border-[#0c0a09] text-xl font-semibold hover:bg-muted">{t.no}</button>
              <button onClick={() => answer({ [q]: "unknown" } as Fields)} className="h-20 cursor-pointer rounded-xl border border-border text-base text-muted-foreground hover:bg-muted">{t.unsure}</button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Card>
  );
}

function FirstAid({ t }: { t: (typeof T)[Lang] }) {
  return (
    <div className="rounded-2xl border-2 border-p2/60 bg-[#fff8e6] p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#8a5a00]">
        <AlertTriangle size={16} /> {t.firstAidTitle}
      </div>
      <ul className="grid gap-1.5 text-sm text-[#3d2a00]">
        {t.firstAid.map((x) => (
          <li key={x} className="flex gap-2">
            <span className="text-p2">●</span>
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

function OfflinePanel({ t, incidentId, loc, fields, forced }: { t: (typeof T)[Lang]; incidentId: string; loc: Loc | null; fields: Fields; forced: boolean }) {
  const [show, setShow] = useState(forced);
  useEffect(() => {
    setShow((s) => s || forced);
  }, [forced]);
  const now = new Date();
  const sms =
    loc && incidentId
      ? encodeRg1({
          id: incidentId,
          lat: loc.lat,
          lng: loc.lng,
          victims: fields.victims ?? 1,
          flags: flagsFromFields(fields as never),
          hhmm: `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`,
          landmark: fields.location?.landmark,
        })
      : "";
  if (!show)
    return (
      <button onClick={() => setShow(true)} className="flex cursor-pointer items-center justify-center gap-2 text-xs text-muted-foreground underline underline-offset-4">
        <WifiOff size={13} /> {t.simulateOffline}
      </button>
    );
  return (
    <Card className="border-p2/50 p-4">
      <div className="flex items-center gap-2 font-semibold">
        <WifiOff size={16} className="text-p2" /> {t.offline}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{t.offlineSub}</p>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-muted p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">{sms}</pre>
      <div className="mt-1 text-right text-[10px] text-muted-foreground tabular">{sms.length}/160 GSM-7</div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={`sms:+910000000112?body=${encodeURIComponent(sms)}`} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-p2 font-medium text-[#1a1200]">
          <MessageSquare size={18} /> {t.sendSms}
        </a>
        <a href="tel:112" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#b42318] font-medium text-white">
          <Phone size={18} /> {t.call112}
        </a>
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground">SMS gateway number is SIM (local Android gateway in the PoC).</p>
    </Card>
  );
}
