"use client";

import { Ambulance, Building2, CheckCircle2, ChevronRight, Clock, HeartPulse, Loader2, MapPin, Navigation, Phone, Send, ShieldAlert, Siren, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { VitalsStrip } from "@/components/control/detail";
import { GeoMap } from "@/components/geo-map";
import { EmptyState, LiveDot, PriorityBadge, SimBadge } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { api, getSocket, type Ambulance as Amb, type Detail, type Hospital, type Principal, type Vitals } from "@/lib/api";
import { dur, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Job {
  ambulance: Amb;
  job: Detail | null;
  hospital: Pick<Hospital, "id" | "name" | "lat" | "lng" | "trauma_level"> & { phone?: string | null } | null;
  vitals: Vitals[];
}

type Step = { status: "en_route" | "on_scene" | "transporting" | "at_hospital"; label: string; sub: string };

function nextStep(d: Detail, hasHospital: boolean): Step | null {
  const s = d.incident.status;
  const c = d.incident.crew_status;
  if (s === "dispatched" && !c) return { status: "en_route", label: "Acknowledge & start", sub: "Tell control you are moving" };
  if (s === "dispatched") return { status: "on_scene", label: "Arrived at scene", sub: "Starts scene time; unlocks vitals" };
  if (s === "on_scene") return { status: "transporting", label: hasHospital ? "Leave scene with patient" : "Waiting for hospital to accept…", sub: hasHospital ? "Starts the drive to the confirmed hospital" : "Control is confirming a hospital that can treat this patient" };
  if (s === "transporting") return { status: "at_hospital", label: "Arrived at hospital", sub: "The ED confirms handover on their screen" };
  return null;
}

function Num({ label, value, onChange, min, max, unit, warn }: { label: string; value: string; onChange: (v: string) => void; min: number; max: number; unit?: string; warn?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      <div className="relative">
        <Input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn("h-14 pr-12 text-center text-2xl font-semibold tabular", warn && "border-p1 text-p1")}
        />
        {unit && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>}
      </div>
    </label>
  );
}

function VitalsPad({ onSent }: { onSent: () => void }) {
  const [gcs, setGcs] = useState(15);
  const [sbp, setSbp] = useState("");
  const [dbp, setDbp] = useState("");
  const [pulse, setPulse] = useState("");
  const [spo2, setSpo2] = useState("");
  const [rr, setRr] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const n = (s: string) => (s.trim() === "" ? undefined : Number(s));
  const send = async () => {
    setBusy(true);
    try {
      const r = await api<{ red_flags: string[] }>("/crew/vitals", { body: { gcs, sbp: n(sbp), dbp: n(dbp), pulse: n(pulse), spo2: n(spo2), rr: n(rr), notes: notes.trim() || undefined } });
      if (r.red_flags.length) toast.warning(`Sent. Red flags flagged to the ED: ${r.red_flags.join(", ")}`);
      else toast.success("Vitals sent to the receiving hospital");
      setNotes("");
      onSent();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-xs font-medium text-muted-foreground">Glasgow Coma Scale</span>
          <span className={cn("text-3xl font-semibold tabular", gcs <= 8 ? "text-p1" : gcs <= 13 ? "text-p2" : "")}>{gcs}</span>
        </div>
        <Slider min={3} max={15} step={1} value={[gcs]} onValueChange={(v) => setGcs(v[0] ?? 15)} className="py-2" />
        <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
          <span>3 · unresponsive</span>
          <span>8 · protect airway</span>
          <span>15 · alert</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Num label="Systolic BP" value={sbp} onChange={setSbp} min={30} max={300} unit="mmHg" warn={!!sbp && Number(sbp) < 90} />
        <Num label="Diastolic BP" value={dbp} onChange={setDbp} min={10} max={200} unit="mmHg" />
        <Num label="Pulse" value={pulse} onChange={setPulse} min={0} max={250} unit="/min" warn={!!pulse && (Number(pulse) > 130 || Number(pulse) < 50)} />
        <Num label="SpO₂" value={spo2} onChange={setSpo2} min={30} max={100} unit="%" warn={!!spo2 && Number(spo2) < 90} />
        <Num label="Resp. rate" value={rr} onChange={setRr} min={0} max={80} unit="/min" warn={!!rr && (Number(rr) < 10 || Number(rr) > 29)} />
      </div>
      <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} placeholder="Injuries, treatment given (e.g. collar on, bleeding controlled)" className="text-base" />
      <Button size="lg" className="h-14 w-full text-base" onClick={send} disabled={busy}>
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />} Send to hospital
      </Button>
    </div>
  );
}

function CrewWorkspace({ user }: { user: Principal }) {
  const [data, setData] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Job>("/crew/job"));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => {
    const s = getSocket();
    const onPos = (p: { ambulance_id: string; lat: number; lng: number; remaining_s?: number }) => {
      if (p.ambulance_id !== user.ambulance_id) return;
      setPos({ lat: p.lat, lng: p.lng });
      if (p.remaining_s != null) setRemaining(p.remaining_s);
    };
    const nudge = () => void load();
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("ambulance:position", onPos);
    s.on("incident:changed", nudge);
    s.on("ambulance:track", nudge);
    if (s.connected) setConnected(true);
    return () => {
      s.off("ambulance:position", onPos);
      s.off("incident:changed", nudge);
      s.off("ambulance:track", nudge);
    };
  }, [load, user.ambulance_id]);

  const d = data?.job ?? null;
  const step = d ? nextStep(d, !!data?.hospital) : null;
  const tracks = d?.tracks ?? [];
  const amb = data?.ambulance ? { ...data.ambulance, ...(pos ?? {}), status: "busy" as const } : null;
  const scene = d?.incident.lat != null ? { lat: d.incident.lat, lng: d.incident.lng! } : null;
  // Follow the unit while it moves (re-centre every ~2 km so the map is not constantly flying), else show the scene.
  const fk = pos ? `${Math.round(pos.lat * 50)},${Math.round(pos.lng * 50)}` : null;
  const focus = useMemo(() => (pos ? { ...pos, zoom: 12 } : scene ? { ...scene, zoom: 11 } : amb ? { lat: amb.lat, lng: amb.lng, zoom: 11 } : null), [fk, scene?.lat, amb?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const canVitals = d && ["on_scene", "transporting", "at_hospital"].includes(d.incident.status);

  const advance = async () => {
    if (!step) return;
    setBusy(true);
    try {
      await api("/crew/status", { body: { status: step.status } });
      toast.success(step.label.replace("…", ""));
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (loading)
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 size-5 animate-spin" /> Loading your unit…
      </div>
    );

  return (
    <div className="h-full overflow-y-auto bg-muted/30">
      <div className="mx-auto max-w-xl space-y-4 p-3 pb-24 sm:p-5">
        <div className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal/15 text-teal">
            <Ambulance className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{data?.ambulance.callsign}</div>
            <div className="text-xs text-muted-foreground">
              {data?.ambulance.type} · base {data?.ambulance.base_name} <SimBadge />
            </div>
          </div>
          <LiveDot on={connected} />
        </div>

        {!d ? (
          <div className="rounded-2xl bg-card shadow-sm">
            <EmptyState icon={Siren} title="Standing by" body="No job assigned. When control approves your unit and 108 acknowledges, the job appears here with sound and the route.">
              <Button variant="outline" onClick={() => void load()}>
                Refresh
              </Button>
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-2xl bg-card shadow-sm">
              <div className="flex items-center gap-2 p-4 pb-2">
                <PriorityBadge p={d.incident.priority} large />
                <span className="font-mono text-sm text-muted-foreground">#{shortId(d.incident.id)}</span>
                <span className="ml-auto text-sm font-medium text-muted-foreground capitalize">{d.incident.status.replace("_", " ")}</span>
              </div>
              <div className="px-4">
                <div className="flex items-start gap-2 text-lg leading-snug font-semibold">
                  <MapPin className="mt-1 size-5 shrink-0 text-p1" />
                  {d.incident.location_label ?? d.incident.fields.location?.text ?? "Location being confirmed"}
                </div>
                {d.incident.fields.location?.landmark && <div className="mt-0.5 pl-7 text-sm text-muted-foreground">Landmark: {d.incident.fields.location.landmark}</div>}
              </div>
              {remaining != null && ["dispatched", "transporting"].includes(d.incident.status) && (
                <div className="mt-3 flex items-center gap-2 px-4">
                  <Clock className="size-4 text-muted-foreground" />
                  <span className="text-2xl font-semibold tabular">{dur(remaining)}</span>
                  <span className="text-sm text-muted-foreground">to {d.incident.status === "dispatched" ? "scene" : "hospital"} (simulated drive)</span>
                </div>
              )}
              <div className="mt-3 h-56 border-y border-border">
                <GeoMap ambulances={amb ? [amb] : []} tracks={tracks} scene={scene} hospitals={[]} focus={focus} showLayerControl={false} initialLayers={["fleet"]} />
              </div>
              {scene && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${scene.lat},${scene.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-info hover:bg-accent dark:text-p4"
                >
                  <Navigation className="size-4" /> Open turn-by-turn navigation <ChevronRight className="ml-auto size-4" />
                </a>
              )}
            </div>

            {step && (
              <div className="sticky bottom-3 z-10">
                <Button
                  size="lg"
                  onClick={advance}
                  disabled={busy || (step.status === "transporting" && !data?.hospital)}
                  className={cn("h-auto w-full flex-col gap-0.5 rounded-2xl py-4 text-lg shadow-lg", step.status === "at_hospital" && "bg-ok text-white hover:bg-ok/90")}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    {busy ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />} {step.label}
                  </span>
                  <span className="text-xs font-normal opacity-80">{step.sub}</span>
                </Button>
              </div>
            )}
            {d.incident.status === "at_hospital" && (
              <div className="rounded-2xl border border-ok/40 bg-ok/10 p-4 text-sm">
                <b>At hospital.</b> The emergency team confirms handover on their screen. The patient&apos;s PM-RAHAT packet is generated at handover.
              </div>
            )}

            <div className="rounded-2xl bg-card p-4 shadow-sm">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Building2 className="size-4 text-muted-foreground" /> Receiving hospital
              </div>
              {data?.hospital ? (
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{data.hospital.name}</div>
                    <div className="text-xs text-ok">Accepted — they are expecting you{data.hospital.trauma_level ? ` · trauma level ${data.hospital.trauma_level}` : ""}</div>
                  </div>
                  {data.hospital.phone && (
                    <Button asChild size="icon" variant="outline" className="h-12 w-12">
                      <a href={`tel:${data.hospital.phone}`} aria-label="Call hospital">
                        <Phone className="size-5" />
                      </a>
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Control is confirming a hospital. Do not leave until one accepts: in Odisha the first hospital is the last hospital.
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-card p-4 shadow-sm">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <TriangleAlert className="size-4 text-muted-foreground" /> What the caller reported
              </div>
              <div className="flex flex-wrap gap-1.5 text-sm">
                {d.incident.triage?.rules.slice(0, 3).map((r) => (
                  <span key={r} className="rounded-lg bg-muted px-2 py-1">
                    {r}
                  </span>
                ))}
                {d.incident.fields.victims != null && <span className="rounded-lg bg-muted px-2 py-1">{d.incident.fields.victims} victim(s)</span>}
                {d.incident.fields.vehicle_type && <span className="rounded-lg bg-muted px-2 py-1">{d.incident.fields.vehicle_type.replace("_", "-")}</span>}
                {d.incident.triage?.needs_fire && <span className="rounded-lg bg-p1/12 px-2 py-1 text-p1">Fire & rescue informed</span>}
              </div>
              {d.incident.fields.injury_notes && <p className="mt-2 text-sm text-muted-foreground">{d.incident.fields.injury_notes}</p>}
            </div>

            <div className="rounded-2xl bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <HeartPulse className="size-4 text-p1" /> Vitals for the ED
              </div>
              {canVitals ? <VitalsPad onSent={() => void load()} /> : <p className="text-sm text-muted-foreground">Unlocks when you mark “Arrived at scene”.</p>}
              {data!.vitals.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-border pt-3">
                  {data!.vitals.slice(0, 3).map((v, i) => (
                    <VitalsStrip key={v.id ?? i} v={v} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <a href="tel:112" className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-sm font-medium">
          <ShieldAlert className="size-4 text-p1" /> Call 112 control room
        </a>
      </div>
    </div>
  );
}

export default function CrewPage() {
  return (
    <AppShell roles={["ambulance_crew"]} area="field" title="Ambulance crew">
      {(user) => <CrewWorkspace user={user} />}
    </AppShell>
  );
}
