"use client";

import { Ambulance, BedDouble, Bell, BellOff, Brain, Check, CheckCircle2, Droplets, HeartPulse, Loader2, MapPin, ScanLine, ShieldAlert, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { VitalsStrip } from "@/components/control/detail";
import { CountdownRing, EmptyState, LiveDot, PriorityBadge, SimBadge } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api, getSocket, type Hospital, type HospitalRequest, type Principal } from "@/lib/api";
import { ago, clock, dur, PRIORITY, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";

const DECLINE_REASONS = [
  ["no_icu_bed", "No ICU / HDU bed"],
  ["no_neurosurgeon", "Neurosurgeon not available"],
  ["no_ot", "Operation theatre busy"],
  ["no_blood", "Blood bank short"],
  ["ct_down", "CT scanner down"],
  ["overwhelmed", "Emergency overwhelmed"],
  ["other", "Other"],
] as const;

function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.18);
    });
  } catch {
    /* audio blocked until first interaction */
  }
}

function Fact({ label, v, bad }: { label: string; v?: string; bad?: boolean }) {
  if (!v || v === "unknown") return null;
  return <span className={cn("rounded-md px-1.5 py-0.5 text-xs", bad ? "bg-p1/12 font-medium text-p1" : "bg-muted text-muted-foreground")}>{label}</span>;
}

function RequestCard({ r, now, onRespond }: { r: HospitalRequest; now: number; onRespond: (r: HospitalRequest, d: "accepted" | "declined" | "acknowledged") => void }) {
  const total = (new Date(r.deadline_at).getTime() - new Date(r.sent_at).getTime()) / 1000;
  const remaining = (new Date(r.deadline_at).getTime() - now) / 1000;
  const f = r.fields ?? {};
  const pr = r.priority ?? null;
  return (
    <article className="overflow-hidden rounded-2xl border-2 bg-card shadow-sm" style={{ borderColor: pr ? `${PRIORITY[pr].hex}88` : undefined }}>
      <div className="flex items-start gap-3 p-4">
        <CountdownRing total={total} remaining={remaining} size={58} label="sec" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge p={pr} large />
            <span className="font-mono text-sm text-muted-foreground">#{shortId(r.incident_id)}</span>
            {r.status === "acknowledged" && <span className="rounded-full bg-p2/15 px-2 py-0.5 text-xs font-medium text-p2">You are reviewing</span>}
          </div>
          <h3 className="mt-1.5 text-lg leading-snug font-semibold">{r.summary}</h3>
          <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5" /> {r.location_label ?? "Location being confirmed"} · road ETA {r.eta_min != null ? `${Math.round(r.eta_min)} min` : "—"}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Fact label="Unconscious" v={f.conscious === "no" ? "y" : undefined} bad />
            <Fact label="Breathing problem" v={f.breathing === "no" ? "y" : undefined} bad />
            <Fact label="Head injury" v={f.head_injury === "yes" ? "y" : undefined} bad />
            <Fact label="Heavy bleeding" v={f.severe_bleeding === "yes" ? "y" : undefined} bad />
            <Fact label="Trapped" v={f.trapped === "yes" ? "y" : undefined} bad />
            <Fact label={`${f.victims ?? "?"} victim(s)`} v={f.victims != null ? "y" : undefined} />
            <Fact label={(f.vehicle_type ?? "").replace("_", "-")} v={f.vehicle_type} />
          </div>
          {r.triage?.needs_neurosurgery && (
            <div className="mt-2 flex items-center gap-1.5 text-sm font-medium text-p1">
              <Brain className="size-4" /> Likely needs neurosurgery — accept only if available now
            </div>
          )}
          {r.latest_vitals && (
            <div className="mt-3">
              <VitalsStrip v={r.latest_vitals} />
            </div>
          )}
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2 border-t border-border bg-muted/40 p-3">
        <Button size="lg" className="h-12 bg-ok text-base text-white hover:bg-ok/90" onClick={() => onRespond(r, "accepted")}>
          <Check className="size-5" /> Accept patient
        </Button>
        {r.status === "sent" && (
          <Button size="lg" variant="outline" className="h-12" onClick={() => onRespond(r, "acknowledged")}>
            Reviewing
          </Button>
        )}
        <Button size="lg" variant="outline" className="h-12 border-bad/50 text-bad hover:bg-bad/10" onClick={() => onRespond(r, "declined")}>
          <X className="size-5" /> Decline
        </Button>
      </div>
    </article>
  );
}

function IncomingCard({ r, now, loadedAt, onHandover }: { r: HospitalRequest; now: number; loadedAt: number; onHandover: (r: HospitalRequest) => void }) {
  const status = r.incident_status ?? "";
  const eta = r.eta_s != null ? Math.max(0, r.eta_s - (now - loadedAt) / 1000) : null;
  const step = status === "at_hospital" ? 3 : status === "transporting" ? 2 : status === "on_scene" ? 1 : 0;
  const labels = ["Ambulance to scene", "Crew with patient", "On the way to you", "Arrived — confirm handover"];
  const red =
    r.latest_vitals &&
    [r.latest_vitals.gcs != null && r.latest_vitals.gcs <= 13, r.latest_vitals.sbp != null && r.latest_vitals.sbp < 90, r.latest_vitals.spo2 != null && r.latest_vitals.spo2 < 90].some(Boolean);
  return (
    <article className={cn("rounded-2xl border bg-card p-4", status === "at_hospital" ? "border-ok ring-2 ring-ok/30" : "border-border")}>
      <div className="flex items-center gap-2">
        <PriorityBadge p={r.priority ?? null} />
        <span className="font-mono text-sm text-muted-foreground">#{shortId(r.incident_id)}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-sm font-medium">
          <Ambulance className="size-4 text-teal" /> {r.callsign ?? "Ambulance"}
        </span>
      </div>
      <div className="mt-2 font-medium">{r.summary.replace(" Can your emergency department receive this patient?", "")}</div>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {labels.map((l, i) => (
          <div key={l} className="space-y-1">
            <div className={cn("h-1.5 rounded-full", i <= step ? (i === 3 ? "bg-ok" : "bg-teal") : "bg-muted")} />
            <div className={cn("text-[10.5px] leading-tight", i === step ? "font-medium" : "text-muted-foreground")}>{l}</div>
          </div>
        ))}
      </div>
      {status === "transporting" && eta != null && (
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-semibold tabular">{dur(eta)}</span>
          <span className="text-sm text-muted-foreground">until arrival (demo time runs faster)</span>
        </div>
      )}
      {r.latest_vitals ? (
        <div className="mt-3">
          {red && (
            <div className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-p1">
              <ShieldAlert className="size-4" /> Red flags — prepare resus bay
            </div>
          )}
          <VitalsStrip v={r.latest_vitals} />
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Vitals appear here as soon as the crew records them.</p>
      )}
      {status === "at_hospital" && (
        <Button size="lg" className="mt-4 h-12 w-full bg-ok text-base text-white hover:bg-ok/90" onClick={() => onHandover(r)}>
          <CheckCircle2 className="size-5" /> Confirm patient handed over
        </Button>
      )}
    </article>
  );
}

function CapacityPanel({ h, onPatch }: { h: Hospital; onPatch: (b: Partial<Hospital>) => void }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Capacity right now</h2>
        <SimBadge label="SIM data" />
      </div>
      <label className={cn("mt-3 flex items-center justify-between rounded-xl border p-3", h.accepting ? "border-ok/40 bg-ok/[0.06]" : "border-p1/40 bg-p1/[0.06]")}>
        <div>
          <div className="font-medium">{h.accepting ? "Accepting trauma patients" : "Diverting — not accepting"}</div>
          <div className="text-xs text-muted-foreground">The hospital agent skips you while diverting.</div>
        </div>
        <Switch checked={h.accepting} onCheckedChange={(v) => onPatch({ accepting: v })} />
      </label>
      <div className="mt-3 flex items-center justify-between rounded-xl border border-border p-3">
        <div className="flex items-center gap-2">
          <BedDouble className="size-4 text-muted-foreground" />
          <div>
            <div className="font-medium">ICU / HDU beds free</div>
            <div className="text-xs text-muted-foreground">Used for P1 routing</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="outline" className="h-10 w-10 text-lg" onClick={() => onPatch({ icu_beds: Math.max(0, h.icu_beds - 1) })} aria-label="One fewer bed">
            −
          </Button>
          <span className="w-10 text-center text-xl font-semibold tabular">{h.icu_beds}</span>
          <Button size="icon" variant="outline" className="h-10 w-10 text-lg" onClick={() => onPatch({ icu_beds: h.icu_beds + 1 })} aria-label="One more bed">
            +
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        {(
          [
            ["neurosurgery", "Neurosurgeon on call", Brain],
            ["ct_scan", "CT scanner working", ScanLine],
            ["blood_bank", "Blood bank stocked", Droplets],
          ] as const
        ).map(([k, label, Icon]) => (
          <label key={k} className="flex items-center gap-3 rounded-xl border border-border p-3">
            <Icon className="size-4 text-muted-foreground" />
            <span className="flex-1 text-sm">{label}</span>
            <Switch checked={!!h[k]} onCheckedChange={(v) => onPatch({ [k]: v } as Partial<Hospital>)} />
          </label>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {h.trauma_level ? `Trauma level ${h.trauma_level}` : "Stabilise-only"} · {h.empanelled ? "PM-JAY / BSKY empanelled (PM-RAHAT eligible)" : "not empanelled"} · coordinates from OpenStreetMap
      </p>
    </section>
  );
}

function HospitalWorkspace({ user }: { user: Principal }) {
  const [hid, setHid] = useState<string | null>(user.hospital_id ?? null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [reqs, setReqs] = useState<HospitalRequest[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [connected, setConnected] = useState(false);
  const [sound, setSound] = useState(true);
  const [loading, setLoading] = useState(true);
  const [declining, setDeclining] = useState<HospitalRequest | null>(null);
  const [reason, setReason] = useState<string>("no_icu_bed");
  const [note, setNote] = useState("");
  const [loadedAt, setLoadedAt] = useState(() => Date.now());
  const seen = useRef<Set<string>>(new Set());
  const first = useRef(true);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    void api<Hospital[]>("/hospitals").then((l) => {
      setHospitals(l);
      if (!hid) setHid(l.find((h) => h.trauma_level === 1)?.id ?? l[0]?.id ?? null);
    });
  }, [hid]);

  const load = useCallback(async () => {
    if (!hid) return;
    try {
      const r = await api<HospitalRequest[]>(`/hospitals/${hid}/requests`);
      setReqs(r);
      setLoadedAt(Date.now());
      const fresh = r.filter((x) => x.status === "sent" && !seen.current.has(x.id));
      r.forEach((x) => seen.current.add(x.id));
      if (!first.current && fresh.length) {
        if (sound) chime();
        toast.warning(`New patient request: ${fresh[0]!.priority ?? ""}`, { description: fresh[0]!.summary });
      }
      first.current = false;
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [hid, sound]);

  useEffect(() => {
    first.current = true;
    seen.current = new Set();
    void load();
    const t = setInterval(load, 10000); // fallback when the socket drops on a weak network
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const s = getSocket();
    const nudge = () => void load();
    const onH = (h: Hospital) => setHospitals((l) => l.map((x) => (x.id === h.id ? h : x)));
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("incident:changed", nudge);
    s.on("incident:update", nudge); // operators viewing a hospital board receive the ops stream
    s.on("hospital:update", onH);
    if (s.connected) setConnected(true);
    return () => {
      s.off("incident:changed", nudge);
      s.off("incident:update", nudge);
      s.off("hospital:update", onH);
    };
  }, [load]);

  const h = hospitals.find((x) => x.id === hid);
  const open = reqs.filter((r) => r.status === "sent" || r.status === "acknowledged");
  const incoming = reqs.filter((r) => r.status === "accepted" && r.destination_hospital_id === hid && !["handed_over", "closed", "cancelled"].includes(r.incident_status ?? ""));
  const history = reqs.filter((r) => !open.includes(r) && !incoming.includes(r)).slice(0, 20);
  const stats = useMemo(() => {
    const done = reqs.filter((r) => r.responded_at);
    const times = done.map((r) => (new Date(r.responded_at!).getTime() - new Date(r.sent_at).getTime()) / 1000);
    return { answered: done.length, timeouts: reqs.filter((r) => r.status === "timed_out").length, median: times.length ? times.sort((a, b) => a - b)[Math.floor(times.length / 2)] : null };
  }, [reqs]);

  useEffect(() => {
    document.title = open.length ? `(${open.length}) Patient request — PranRekha` : "Hospital ED — PranRekha";
  }, [open.length]);

  const respond = async (r: HospitalRequest, decision: "accepted" | "declined" | "acknowledged", reasonCode?: string, n?: string) => {
    if (decision === "declined" && !reasonCode) {
      setDeclining(r);
      return;
    }
    try {
      await api(`/hospital-requests/${r.id}/respond`, { body: { decision, reason_code: reasonCode, note: n || undefined } });
      toast.success(decision === "accepted" ? "Accepted — the crew and control room are told now" : decision === "declined" ? "Declined — the next hospital is being asked" : "Marked as reviewing");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
      void load();
    }
  };
  const handover = async (r: HospitalRequest) => {
    try {
      await api(`/incidents/${r.incident_id}/handover`, { body: {} });
      toast.success("Handover confirmed — PM-RAHAT claim packet generated");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const patch = async (b: Partial<Hospital>) => {
    if (!hid) return;
    try {
      const updated = await api<Hospital>(`/hospitals/${hid}`, { method: "PATCH", body: b });
      setHospitals((l) => l.map((x) => (x.id === hid ? updated : x)));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          {user.role === "hospital" ? (
            <h1 className="truncate text-lg font-semibold">{h?.name ?? "…"}</h1>
          ) : (
            <Select value={hid ?? undefined} onValueChange={setHid}>
              <SelectTrigger className="h-9 w-[320px]">
                <SelectValue placeholder="Choose hospital" />
              </SelectTrigger>
              <SelectContent>
                {hospitals
                  .filter((x) => x.trauma_level > 0)
                  .map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          )}
          <div className="text-xs text-muted-foreground">
            Emergency department · {stats.answered} answered · median reply {dur(stats.median)} · {stats.timeouts} timed out
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <LiveDot on={connected} label={connected ? "Live" : `Polling · ${ago(new Date(loadedAt).toISOString(), now)} ago`} />
          <Button variant="outline" size="sm" className="h-9" onClick={() => (setSound((s) => !s), !sound && chime())}>
            {sound ? <Bell className="size-4" /> : <BellOff className="size-4" />} {sound ? "Sound on" : "Muted"}
          </Button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ScrollArea className="min-h-0">
          <div className="space-y-6 p-4">
            <section>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                Needs your answer {open.length > 0 && <span className="rounded-full bg-p1 px-2 py-0.5 text-xs text-white tabular">{open.length}</span>}
              </h2>
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Loading…
                </div>
              ) : open.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border">
                  <EmptyState icon={HeartPulse} title="No patient requests waiting" body="When the hospital agent picks you for a crash victim, the request appears here with a countdown. Silence is never taken as a yes: if the timer runs out, the next hospital is asked." />
                </div>
              ) : (
                <div className="space-y-3">
                  {open.map((r) => (
                    <RequestCard key={r.id} r={r} now={now} onRespond={(x, d) => void respond(x, d)} />
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">Coming to you</h2>
              {incoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No accepted patient on the way.</p>
              ) : (
                <div className="grid gap-3 xl:grid-cols-2">
                  {incoming.map((r) => (
                    <IncomingCard key={r.id} r={r} now={now} loadedAt={loadedAt} onHandover={(x) => void handover(x)} />
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">Recent</h2>
              <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                {history.length === 0 && <p className="p-4 text-sm text-muted-foreground">Nothing yet today.</p>}
                {history.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <PriorityBadge p={r.priority ?? null} />
                    <span className="font-mono text-xs text-muted-foreground">#{shortId(r.incident_id)}</span>
                    <span className="min-w-0 flex-1 truncate">{r.summary.replace(" Can your emergency department receive this patient?", "")}</span>
                    <span className="text-xs text-muted-foreground">{clock(r.sent_at)}</span>
                    <span
                      className={cn(
                        "w-24 text-right text-xs font-semibold",
                        r.status === "accepted" ? "text-ok" : r.status === "declined" || r.status === "timed_out" ? "text-bad" : "text-muted-foreground",
                      )}
                    >
                      {r.status === "timed_out" ? "No reply" : r.status === "cancelled" ? "Not needed" : r.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </ScrollArea>
        <aside className="min-h-0 border-l border-border">
          <ScrollArea className="h-full">
            <div className="space-y-4 p-4">
              {h ? <CapacityPanel h={h} onPatch={(b) => void patch(b)} /> : null}
              <div className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
                <div className="mb-1 font-medium text-foreground">Why answer fast?</div>
                In Odisha, 108 cannot move a patient again after stabilisation, so the first hospital is the last hospital. A quick, honest decline sends the ambulance to a hospital that can treat the patient.
              </div>
            </div>
          </ScrollArea>
        </aside>
      </div>

      <Dialog open={!!declining} onOpenChange={(o) => !o && setDeclining(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Why can&apos;t you take this patient?</DialogTitle>
            <DialogDescription>A reason is required. It helps the district fix gaps and is recorded in the audit trail.</DialogDescription>
          </DialogHeader>
          <RadioGroup value={reason} onValueChange={setReason} className="gap-1">
            {DECLINE_REASONS.map(([k, l]) => (
              <label key={k} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2.5 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                <RadioGroupItem value={k} /> <span className="text-sm">{l}</span>
              </label>
            ))}
          </RadioGroup>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Optional note (e.g. neurosurgeon back at 6 am)" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeclining(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const r = declining!;
                setDeclining(null);
                void respond(r, "declined", reason, note);
                setNote("");
              }}
            >
              Decline and ask next hospital
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function HospitalPage() {
  return (
    <AppShell roles={["hospital", "operator"]} area="field" title="Hospital emergency department">
      {(user) => <HospitalWorkspace user={user} />}
    </AppShell>
  );
}
