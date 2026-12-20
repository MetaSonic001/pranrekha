"use client";

import { encodeRg1, ulid } from "@pranrekha/shared";
import {
  Ambulance as AmbIcon,
  Bot,
  Building2,
  Check,
  CircleDot,
  Clapperboard,
  Clock,
  Cpu,
  FileText,
  Headset,
  Inbox,
  MapPin,
  MessageSquare,
  Play,
  Radio,
  RotateCcw,
  Send,
  ShieldAlert,
  Siren,
  User,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { LiveDot, TopNav } from "@/components/nav";
import { MapLegend, OpsMap } from "@/components/ops-map";
import { Badge, Button, Card, CardHeader, CountdownRing, Input, Kbd, PriorityChip, SimBadge, Toggle } from "@/components/ui";
import { api, getSocket, type Ambulance, type Detail, type Hospital, type HospitalRequest, type Incident, type IncidentEvent, type Track, type Transcript } from "@/lib/api";
import { SCENARIOS } from "@/lib/scenarios";
import { ago, CHANNEL_LABEL, clock, cn, STATUS_LABEL } from "@/lib/utils";

const OPERATOR = "Priya Mohanty";

interface Kpis {
  active: string;
  p1_active: string;
  avg_dispatch_s: string | null;
  avg_hospital_s: string | null;
  total_24h: string;
  ambulances_available: string;
  ambulances_total: string;
  hospital_pending: string;
}

export default function ControlClient() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [tracks, setTracks] = useState<Record<string, Track>>({});
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [panel, setPanel] = useState<"none" | "sms" | "scenarios">("none");
  const selRef = useRef<string | null>(null);
  selRef.current = selected;

  const loadAll = useCallback(async () => {
    try {
      const [inc, amb, hos, k] = await Promise.all([
        api<Incident[]>("/incidents?active=1"),
        api<Ambulance[]>("/ambulances"),
        api<Hospital[]>("/hospitals"),
        api<Kpis>("/kpis"),
      ]);
      setIncidents(inc);
      setAmbulances(amb);
      setHospitals(hos);
      setKpis(k);
      setLive(true);
      setSelected((s) => s ?? inc[0]?.id ?? null);
    } catch {
      setLive(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const d = await api<Detail>(`/incidents/${id}`);
      if (selRef.current !== id) return;
      setDetail(d);
      setTracks((t) => {
        const n = { ...t };
        for (const tr of d.tracks) n[`${tr.incident_id}:${tr.leg}`] = tr;
        return n;
      });
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void loadAll();
    const t1 = setInterval(() => void api<Kpis>("/kpis").then(setKpis).catch(() => setLive(false)), 4000);
    const t2 = setInterval(() => void api<Ambulance[]>("/ambulances").then((a) => setAmbulances((cur) => mergeAmb(cur, a))).catch(() => {}), 6000);
    const t3 = setInterval(() => setNow(Date.now()), 1000);
    return () => [t1, t2, t3].forEach(clearInterval);
  }, [loadAll]);

  useEffect(() => {
    if (selected) void loadDetail(selected);
    else setDetail(null);
  }, [selected, loadDetail]);

  // Realtime push (socket.io broadcasts)
  useEffect(() => {
    const s = getSocket();
    let pending: ReturnType<typeof setTimeout> | null = null;
    const refreshSel = () => {
      if (pending) clearTimeout(pending);
      pending = setTimeout(() => selRef.current && void loadDetail(selRef.current), 150);
    };
    const onUpdate = (row: Incident) => {
      setIncidents((list) => {
        const i = list.findIndex((x) => x.id === row.id);
        if (i < 0) {
          if (["closed", "cancelled"].includes(row.status)) return list;
          toast(`New incident via ${CHANNEL_LABEL[row.channel] ?? row.channel}`, { description: row.location_label ?? `…${row.id.slice(-6)}`, icon: <Siren size={16} /> });
          setSelected((s) => s ?? row.id);
          return [row, ...list];
        }
        const prev = list[i]!;
        if (row.priority === "P1" && prev.priority !== "P1") toast.error(`P1 — ${row.location_label ?? row.id.slice(-6)}`, { description: (row.triage?.rules ?? [])[0] });
        const n = [...list];
        n[i] = row;
        return n;
      });
      if (row.id === selRef.current) refreshSel();
    };
    const onEvent = (e: IncidentEvent) => {
      if (e.type === "hospital.accepted") toast.success(e.message);
      if (e.type === "hospital.timed_out" || e.type === "hospital.declined") toast.warning(e.message);
      if (e.type === "voice.claim_blocked") toast.warning("Claim guard", { description: e.message });
      if (e.type === "voice.escalation_requested") toast.error("Voice agent requests a human", { description: e.message });
      if (e.type.startsWith("dispatch.") || e.type.startsWith("ambulance.") || e.type === "handover.confirmed") void api<Ambulance[]>("/ambulances").then((a) => setAmbulances((cur) => mergeAmb(cur, a))).catch(() => {});
      if (e.incident_id === selRef.current) refreshSel();
    };
    const onTranscript = (t: Transcript) => {
      if (t.incident_id === selRef.current) setDetail((d) => (d && !d.transcripts.some((x) => x.id === t.id) ? { ...d, transcripts: [...d.transcripts, t] } : d));
    };
    const onPos = (p: { ambulance_id: string; lat: number; lng: number }) =>
      setAmbulances((list) => list.map((a) => (a.id === p.ambulance_id ? { ...a, lat: p.lat, lng: p.lng, status: "busy" } : a)));
    const onTrack = (t: Omit<Track, "started_at">) => setTracks((x) => ({ ...x, [`${t.incident_id}:${t.leg}`]: { ...t, started_at: new Date().toISOString() } }));
    const onConnect = () => setLive(true);
    const onDisconnect = () => setLive(false);
    const onReset = () => {
      setTracks({});
      setSelected(null);
      setDetail(null);
      void loadAll();
    };
    s.on("demo:reset", onReset);
    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);
    s.on("incident:update", onUpdate);
    s.on("incident:event", onEvent);
    s.on("incident:transcript", onTranscript);
    s.on("ambulance:position", onPos);
    s.on("ambulance:track", onTrack);
    return () => {
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
      s.off("incident:update", onUpdate);
      s.off("incident:event", onEvent);
      s.off("incident:transcript", onTranscript);
      s.off("ambulance:position", onPos);
      s.off("ambulance:track", onTrack);
      s.off("demo:reset", onReset);
    };
  }, [loadDetail, loadAll]);

  const sorted = useMemo(() => {
    const pr = (p: string | null) => (p ? Number(p[1]) : 9);
    const done = (s: string) => (["handed_over", "closed", "cancelled"].includes(s) ? 1 : 0);
    return [...incidents].sort((a, b) => done(a.status) - done(b.status) || pr(a.priority) - pr(b.priority) || +new Date(b.created_at) - +new Date(a.created_at));
  }, [incidents]);

  const openProposal = detail?.proposals.find((p) => p.status === "proposed");

  const approve = useCallback(async () => {
    if (!openProposal) return;
    try {
      await api(`/dispatch/${openProposal.id}/approve`, { body: { operator: OPERATOR } });
      toast.success(`Dispatch approved: ${openProposal.callsign}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [openProposal]);
  const reject = useCallback(async () => {
    if (!openProposal) return;
    await api(`/dispatch/${openProposal.id}/reject`, { body: { operator: OPERATOR, reason: "Operator override — unit known to be unavailable" } }).catch((e) => toast.error((e as Error).message));
  }, [openProposal]);

  // Keyboard: J/K move, A approve, R reject
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      const idx = sorted.findIndex((i) => i.id === selected);
      if (e.key === "j") setSelected(sorted[Math.min(sorted.length - 1, idx + 1)]?.id ?? null);
      else if (e.key === "k") setSelected(sorted[Math.max(0, idx - 1)]?.id ?? null);
      else if (e.key === "a") void approve();
      else if (e.key === "r") void reject();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [sorted, selected, approve, reject]);

  const reset = async () => {
    await api("/demo/reset", { body: {} });
    setTracks({});
    setSelected(null);
    setDetail(null);
    await loadAll();
    toast("Demo reset — fleet back at base");
  };

  const hospHighlight = useMemo(() => {
    const m: Record<string, string> = {};
    for (const r of detail?.hospital_requests ?? []) m[r.hospital_id] = r.status;
    return m;
  }, [detail]);

  const sel = detail?.incident;

  return (
    <div className="dark flex h-screen flex-col bg-background text-foreground">
      <TopNav
        dark
        right={
          <>
            <LiveDot ok={live} />
            <Button size="sm" variant="subtle" onClick={() => setPanel(panel === "scenarios" ? "none" : "scenarios")}>
              <Clapperboard size={14} /> Demo scenarios
            </Button>
            <Button size="sm" variant="subtle" onClick={() => setPanel(panel === "sms" ? "none" : "sms")}>
              <Inbox size={14} /> SMS
            </Button>
            <Button size="sm" variant="subtle" onClick={reset}>
              <RotateCcw size={14} /> Reset demo
            </Button>
          </>
        }
      />
      <KpiStrip k={kpis} />
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[300px] shrink-0 flex-col border-r border-border">
          <div className="flex items-center justify-between px-3 py-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            <span>Incident queue · {incidents.length}</span>
            <span className="flex gap-1 normal-case"><Kbd>J</Kbd><Kbd>K</Kbd></span>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto px-2 pb-2">
            {sorted.length === 0 && (
              <div className="mt-10 px-4 text-center text-sm text-muted-foreground">
                No active incidents.
                <br />
                Open <a href="/sos?demo=1" target="_blank" className="text-brand underline">/sos</a> or run a demo scenario.
              </div>
            )}
            {sorted.map((i) => (
              <button
                key={i.id}
                onClick={() => setSelected(i.id)}
                className={cn(
                  "w-full cursor-pointer rounded-lg border p-2.5 text-left transition",
                  i.id === selected ? "border-brand/70 bg-brand/10" : "border-border bg-card hover:border-muted-foreground/40",
                  ["handed_over", "closed", "cancelled"].includes(i.status) && "opacity-55",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <PriorityChip p={i.priority} />
                  <span className="font-mono text-[11px] text-muted-foreground tabular">{ago(i.created_at, now)}</span>
                </div>
                <div className="mt-1.5 truncate text-sm font-medium">{i.location_label ?? (i.lat ? `${i.lat.toFixed(3)}, ${i.lng?.toFixed(3)}` : "Location pending")}</div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="shrink-0">{STATUS_LABEL[i.status] ?? i.status}</span>
                  <span className="flex flex-wrap justify-end gap-1">
                    {i.channels.map((c) => (
                      <span key={c} className="rounded bg-muted px-1">{CHANNEL_LABEL[c] ?? c}</span>
                    ))}
                  </span>
                </div>
                {i.status === "dispatch_proposed" && <div className="shimmer mt-1.5 rounded bg-p2/15 px-1.5 py-0.5 text-[10px] font-medium text-p2">Needs your approval</div>}
              </button>
            ))}
          </div>
        </aside>

        <section className="relative min-w-0 flex-1">
          <OpsMap
            incidents={incidents}
            ambulances={ambulances}
            hospitals={hospitals}
            tracks={Object.values(tracks)}
            selectedId={selected}
            onSelect={setSelected}
            focus={sel?.lat != null ? { lat: sel.lat, lng: sel.lng! } : null}
            highlightHospitals={hospHighlight}
          />
          <MapLegend />
          {panel === "sms" && <SmsPanel onClose={() => setPanel("none")} />}
          {panel === "scenarios" && <ScenarioPanel onClose={() => setPanel("none")} onStarted={(id) => setSelected(id)} />}
        </section>

        <aside className="flex w-[440px] shrink-0 flex-col overflow-y-auto border-l border-border">
          {!detail || !sel ? (
            <div className="m-auto text-sm text-muted-foreground">Select an incident</div>
          ) : (
            <IncidentDetail d={detail} now={now} onApprove={approve} onReject={reject} ambulances={ambulances} />
          )}
        </aside>
      </div>
    </div>
  );
}

function mergeAmb(cur: Ambulance[], fresh: Ambulance[]) {
  // keep animated positions for moving units (socket is fresher than poll)
  const byId = new Map(cur.map((a) => [a.id, a]));
  return fresh.map((a) => {
    const c = byId.get(a.id);
    return a.status === "busy" && c?.status === "busy" ? { ...a, lat: c.lat, lng: c.lng } : a;
  });
}

function KpiStrip({ k }: { k: Kpis | null }) {
  const fmt = (s: string | null | undefined) => (s == null ? "—" : Number(s) < 60 ? `${s}s` : `${Math.floor(Number(s) / 60)}m ${Number(s) % 60}s`);
  const items = [
    { l: "Active", v: k?.active ?? "—", icon: Siren },
    { l: "P1 active", v: k?.p1_active ?? "—", icon: ShieldAlert, tone: "text-p1" },
    { l: "Avg report → dispatch ack", v: fmt(k?.avg_dispatch_s), icon: Clock },
    { l: "Avg report → hospital accept", v: fmt(k?.avg_hospital_s), icon: Building2 },
    { l: "Ambulances available", v: k ? `${k.ambulances_available}/${k.ambulances_total}` : "—", icon: AmbIcon, sim: true },
    { l: "Hospital requests pending", v: k?.hospital_pending ?? "—", icon: Radio },
    { l: "Incidents (24h)", v: k?.total_24h ?? "—", icon: CircleDot },
  ];
  return (
    <div className="flex shrink-0 gap-px border-b border-border bg-border">
      {items.map((x) => (
        <div key={x.l} className="flex flex-1 items-center gap-3 bg-background px-4 py-2">
          <x.icon size={16} className={cn("text-muted-foreground", x.tone)} />
          <div className="min-w-0">
            <div className={cn("font-mono text-lg leading-none font-semibold tabular", x.tone)}>{x.v}</div>
            <div className="mt-1 flex items-center gap-1 truncate text-[10px] text-muted-foreground">
              {x.l} {x.sim && <SimBadge />}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const ACTOR: Record<string, { icon: typeof Bot; color: string; label: string }> = {
  ai: { icon: Cpu, color: "text-p4", label: "AI agent" },
  human: { icon: User, color: "text-ok", label: "Human" },
  system: { icon: CircleDot, color: "text-muted-foreground", label: "System" },
  adapter: { icon: Radio, color: "text-bad", label: "Adapter (SIM)" },
};

function IncidentDetail({ d, now, onApprove, onReject, ambulances }: { d: Detail; now: number; onApprove: () => void; onReject: () => void; ambulances: Ambulance[] }) {
  const i = d.incident;
  const proposal = d.proposals.find((p) => p.status === "proposed");
  const lastProp = [...d.proposals].reverse().find((p) => ["approved", "acknowledged"].includes(p.status));
  const amb = ambulances.find((a) => a.id === i.assigned_ambulance_id);
  const packet = d.events.find((e) => e.type === "handover.packet");
  const responders = d.events.filter((e) => e.type === "responder.alerted").at(-1);

  return (
    <div className="flex flex-col gap-3 p-3">
      <div>
        <div className="flex items-center gap-2">
          <PriorityChip p={i.priority} size="lg" withLabel />
          <Badge tone={i.status === "handed_over" ? "ok" : i.status === "dispatch_proposed" ? "warn" : "muted"}>{STATUS_LABEL[i.status] ?? i.status}</Badge>
          {i.is_demo && <SimBadge label="demo" />}
          <span className="ml-auto font-mono text-[11px] text-muted-foreground">…{i.id.slice(-8)}</span>
        </div>
        <div className="mt-2 flex items-start gap-1.5 text-sm">
          <MapPin size={15} className="mt-0.5 shrink-0 text-brand" />
          <span>
            {i.location_label ?? "Locating…"}
            {i.location_confidence && <span className="ml-1.5 text-[11px] text-muted-foreground">({i.location_confidence} confidence)</span>}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1 text-[11px] text-muted-foreground">
          {i.channels.map((c) => (
            <span key={c} className="rounded bg-muted px-1.5 py-0.5">{CHANNEL_LABEL[c] ?? c}</span>
          ))}
          <span className="ml-auto tabular">{ago(i.created_at, now)} since report</span>
        </div>
      </div>

      {i.summary && (
        <Card className="p-3 text-[13px] leading-relaxed">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            <FileText size={12} /> Handover summary
          </div>
          {i.summary}
        </Card>
      )}

      {proposal ? (
        <Card className="border-p2/60 bg-p2/5">
          <CardHeader title="Dispatch proposal — awaiting you" icon={<AmbIcon size={13} className="text-p2" />} right={<SimBadge />} />
          <div className="px-3 pb-3">
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-lg font-semibold">
                {proposal.callsign} <span className="text-sm font-normal text-muted-foreground">{proposal.ambulance_type} · {proposal.base_name}</span>
              </div>
              <div className="font-mono text-lg font-semibold tabular">{proposal.eta_min ?? "?"} min</div>
            </div>
            <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
              {proposal.reasons.map((r) => (
                <li key={r}>✓ {r}</li>
              ))}
            </ul>
            {proposal.alternatives.length > 0 && (
              <div className="mt-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
                <div className="mb-1 font-medium">Alternatives</div>
                {proposal.alternatives.map((a) => (
                  <div key={a.callsign} className="flex justify-between">
                    <span>{a.callsign} ({a.type})</span>
                    <span className="tabular">{a.eta_min} min</span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <Button variant="ok" className="flex-1" onClick={onApprove}>
                <Check size={16} /> Approve <Kbd>A</Kbd>
              </Button>
              <Button variant="outline" onClick={onReject}>
                <X size={16} /> Reject <Kbd>R</Kbd>
              </Button>
            </div>
          </div>
        </Card>
      ) : lastProp ? (
        <Card className="p-3">
          <div className="flex items-center gap-2 text-sm">
            <AmbIcon size={16} className="text-teal" />
            <span className="font-medium">{lastProp.callsign}</span>
            <span className="text-muted-foreground">{lastProp.ambulance_type}</span>
            <Badge tone={lastProp.status === "acknowledged" ? "ok" : "warn"} className="ml-auto">
              {lastProp.status === "acknowledged" ? "108 acknowledged" : "approved · awaiting 108"}
            </Badge>
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
            Approved by {lastProp.decided_by}
            {amb && ` · ${amb.status === "busy" ? "moving" : amb.status} · ${amb.lat.toFixed(3)}, ${amb.lng.toFixed(3)}`} <SimBadge />
          </div>
        </Card>
      ) : null}
      {responders && <div className="rounded-lg border border-dashed border-p3/40 px-3 py-2 text-[11px] text-p3">{responders.message}</div>}

      <Card>
        <CardHeader title="Hospital coordination (closed loop)" icon={<Building2 size={13} />} />
        <div className="space-y-1.5 px-3 pb-3">
          {d.hospital_requests.length === 0 && <div className="text-xs text-muted-foreground">Waiting for location / triage…</div>}
          {d.hospital_requests.map((r) => (
            <HospitalRow key={r.id} r={r} />
          ))}
        </div>
      </Card>

      {i.triage && (
        <Card>
          <CardHeader title="Triage rules (deterministic)" icon={<ShieldAlert size={13} />} />
          <div className="px-3 pb-3 text-xs">
            <ul className="space-y-0.5">
              {i.triage.rules.map((r) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-1">
              {i.triage.needs_als && <Badge tone="teal">ALS needed</Badge>}
              {i.triage.needs_fire && <Badge tone="bad">Fire &amp; rescue</Badge>}
              {i.triage.needs_neurosurgery && <Badge tone="brand">Neurosurgery</Badge>}
              {i.triage.min_trauma_level > 0 && <Badge>Trauma L{i.triage.min_trauma_level}+</Badge>}
            </div>
            {i.escalation.length > 0 && <div className="mt-2 rounded bg-p1/10 px-2 py-1 text-[11px] text-p1">{i.escalation.join(" · ")}</div>}
          </div>
        </Card>
      )}

      <FieldsCard d={d} />
      <CallCard d={d} />

      {packet && (
        <Card className="border-ok/50">
          <CardHeader title="PM-RAHAT / eDAR handover packet" icon={<FileText size={13} className="text-ok" />} right={<SimBadge />} />
          <pre className="mx-3 mb-3 max-h-56 overflow-auto rounded bg-muted p-2 font-mono text-[10px] leading-relaxed">{JSON.stringify(packet.data, null, 2)}</pre>
        </Card>
      )}

      <Card>
        <CardHeader title={`Timeline · ${d.events.length} events (append-only)`} icon={<Clock size={13} />} />
        <ol className="relative px-3 pb-3">
          {[...d.events].reverse().map((e) => {
            const a = ACTOR[e.actor] ?? ACTOR.system!;
            return (
              <li key={String(e.seq)} className="flex gap-2 border-l border-border py-1.5 pl-3">
                <a.icon size={13} className={cn("mt-0.5 -ml-[19px] shrink-0 rounded-full bg-card", a.color)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <span className="font-mono tabular">{clock(e.at)}</span>
                    <span className={a.color}>{a.label}</span>
                    {e.agent && <span className="rounded bg-muted px-1">{e.agent}</span>}
                  </div>
                  <div className="text-xs leading-snug">{e.message}</div>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}

function HospitalRow({ r }: { r: HospitalRequest }) {
  const tone = { sent: "brand", acknowledged: "warn", accepted: "ok", declined: "bad", timed_out: "bad", cancelled: "muted" } as const;
  const label = { sent: "sent", acknowledged: "reviewing", accepted: "ACCEPTED", declined: "declined ✕", timed_out: "timed out ✕", cancelled: "released" };
  return (
    <div className={cn("flex items-center gap-2 rounded-lg border p-2", r.status === "accepted" ? "border-ok/60 bg-ok/10" : "border-border")}>
      {["sent", "acknowledged"].includes(r.status) ? <CountdownRing deadline={r.deadline_at} start={r.sent_at} /> : <span className="w-7 text-center font-mono text-[10px] text-muted-foreground">#{r.rank}</span>}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-medium">{r.hospital_name}</div>
        <div className="truncate text-[10px] text-muted-foreground">
          {r.trauma_level ? `Trauma L${r.trauma_level}` : "Stabilise"} · ETA {r.eta_min ?? "?"} min · {r.reasons[0] ?? ""}
          {r.responder_name && ` · ${r.responder_name}`}
        </div>
      </div>
      <Badge tone={tone[r.status]}>{label[r.status]}</Badge>
    </div>
  );
}

const TRI_FIELDS = ["conscious", "breathing", "severe_bleeding", "trapped", "head_injury", "fire_hazard"] as const;

function FieldsCard({ d }: { d: Detail }) {
  const f = d.incident.fields;
  const set = async (k: string, v: string | number) => {
    await api(`/incidents/${d.incident.id}/fields`, { body: { [k]: v } }).catch((e) => toast.error((e as Error).message));
  };
  const danger = (k: string, v?: string) => (v === "yes" && !["conscious", "breathing"].includes(k)) || (v === "no" && ["conscious", "breathing"].includes(k));
  return (
    <Card>
      <CardHeader title="Caller-reported facts (editable)" icon={<User size={13} />} />
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 pb-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Victims</span>
          <input type="number" min={0} defaultValue={f.victims ?? ""} key={`v${f.victims}`} onBlur={(e) => e.target.value && void set("victims", Number(e.target.value))} className="w-14 rounded border border-border bg-muted px-1 text-right tabular" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Vehicle</span>
          <span>{f.vehicle_type?.replace("_", "-") ?? "—"}</span>
        </div>
        {TRI_FIELDS.map((k) => (
          <div key={k} className="flex items-center justify-between">
            <span className="text-muted-foreground">{k.replace("_", " ")}</span>
            <select value={f[k] ?? "unknown"} onChange={(e) => void set(k, e.target.value)} className={cn("rounded border border-border bg-muted px-1 py-0.5", danger(k, f[k]) && "text-p1")}>
              <option value="unknown">?</option>
              <option value="yes">yes</option>
              <option value="no">no</option>
            </select>
          </div>
        ))}
        {f.injury_notes && <div className="col-span-2 mt-1 rounded bg-muted px-2 py-1 text-[11px]">{f.injury_notes}</div>}
        {f.caller_phone && <div className="col-span-2 text-[11px] text-muted-foreground">Caller {f.caller_name ?? ""} {f.caller_phone} · {f.caller_role}</div>}
      </div>
    </Card>
  );
}

function CallCard({ d }: { d: Detail }) {
  const [text, setText] = useState("");
  const i = d.incident;
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void scroller.current?.scrollTo({ top: 1e9 });
  }, [d.transcripts.length]);
  const lastConn = d.events.filter((x) => x.type === "voice.connected").at(-1);
  const lastDisc = d.events.filter((x) => x.type === "voice.disconnected").at(-1);
  const voiceLive = !!lastConn && (!lastDisc || Number(lastDisc.seq) < Number(lastConn.seq));
  const send = async () => {
    if (!text.trim()) return;
    await api(`/incidents/${i.id}/say`, { body: { operator: OPERATOR, text } }).catch((e) => toast.error((e as Error).message));
    setText("");
  };
  return (
    <Card>
      <CardHeader
        title="Voice call & transcript"
        icon={<Headset size={13} />}
        right={
          <div className="flex items-center gap-2">
            {voiceLive && <Badge tone="ok">● live call</Badge>}
            <Toggle checked={i.human_takeover} onChange={(v) => void api(`/incidents/${i.id}/takeover`, { body: { operator: OPERATOR, active: v } })} label={<span className="text-[11px]">Take over</span>} />
          </div>
        }
      />
      <div ref={scroller} className="max-h-64 space-y-1.5 overflow-y-auto px-3">
        {d.transcripts.length === 0 && <div className="pb-2 text-xs text-muted-foreground">No call yet.</div>}
        {d.transcripts.map((t) => (
          <div key={String(t.id)} className="text-xs leading-relaxed">
            <span className={cn("mr-1.5 font-semibold", t.speaker === "caller" ? "text-brand" : t.speaker === "operator" ? "text-teal" : "text-p4")}>
              {t.speaker === "agent" ? <Bot size={11} className="mr-0.5 inline" /> : null}
              {t.speaker}
            </span>
            {t.text}
          </div>
        ))}
      </div>
      <div className="flex gap-2 p-3">
        <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void send()} placeholder={i.human_takeover ? "Type — the caller hears it in the agent's voice" : "Say to caller (agent speaks it)"} />
        <Button size="icon" variant="teal" onClick={send}>
          <Send size={15} />
        </Button>
      </div>
    </Card>
  );
}

interface Sms {
  id: number;
  direction: string;
  phone: string | null;
  body: string;
  at: string;
  parsed: boolean;
  incident_id: string | null;
}

function SmsPanel({ onClose }: { onClose: () => void }) {
  const [msgs, setMsgs] = useState<Sms[]>([]);
  const load = useCallback(() => void api<Sms[]>("/sms").then(setMsgs).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);
  const simulate = async () => {
    const id = ulid();
    const now = new Date();
    const text = encodeRg1({ id, lat: 19.3712, lng: 84.5722, victims: 1, flags: 0x45, hhmm: `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`, landmark: "Digapahandi bypass" });
    await api("/sms/inbound", { body: { payload: { message: text, phoneNumber: "+91 90000 00077" } } });
    load();
  };
  return (
    <Card className="absolute top-3 right-3 z-20 w-[380px] shadow-2xl">
      <CardHeader title="SMS gateway inbox" icon={<MessageSquare size={13} />} right={<div className="flex items-center gap-2"><SimBadge label="local gateway" /><button onClick={onClose} className="cursor-pointer"><X size={14} /></button></div>} />
      <div className="max-h-80 space-y-1.5 overflow-y-auto px-3">
        {msgs.length === 0 && <div className="text-xs text-muted-foreground">No SMS yet.</div>}
        {msgs.map((m) => (
          <div key={m.id} className={cn("rounded-lg p-2 font-mono text-[10px] leading-relaxed break-all", m.direction === "in" ? "bg-muted" : "ml-6 bg-teal/10")}>
            <div className="mb-0.5 flex justify-between font-sans text-[10px] text-muted-foreground">
              <span>{m.direction === "in" ? `from ${m.phone}` : `to ${m.phone}`}</span>
              <span>{m.direction === "in" ? (m.parsed ? "RG1 parsed ✓" : "free text") : "auto-reply"}</span>
            </div>
            {m.body}
          </div>
        ))}
      </div>
      <div className="p-3">
        <Button size="sm" variant="outline" className="w-full" onClick={simulate}>
          <MessageSquare size={14} /> Simulate inbound RG1 SOS SMS
        </Button>
      </div>
    </Card>
  );
}

function ScenarioPanel({ onClose, onStarted }: { onClose: () => void; onStarted: (id: string) => void }) {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <Card className="absolute top-3 right-3 z-20 w-[400px] shadow-2xl">
      <CardHeader title="Demo scenarios (scripted caller, real system)" icon={<Clapperboard size={13} />} right={<button onClick={onClose} className="cursor-pointer"><X size={14} /></button>} />
      <div className="space-y-2 px-3">
        {SCENARIOS.map((s) => (
          <div key={s.id} className="rounded-lg border border-border p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] font-medium">{s.title}</div>
              <Button
                size="sm"
                disabled={!!busy}
                onClick={async () => {
                  setBusy(s.id);
                  setLog([]);
                  try {
                    const id = await s.run((x) => setLog((l) => [...l, x]), (nid) => setTimeout(() => onStarted(nid), 600));
                    onStarted(id);
                  } catch (e) {
                    toast.error((e as Error).message);
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                <Play size={13} /> {busy === s.id ? "Running…" : "Run"}
              </Button>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{s.blurb}</p>
          </div>
        ))}
      </div>
      <div className="m-3 max-h-36 overflow-y-auto rounded bg-muted p-2 font-mono text-[10px] leading-relaxed">
        {log.length === 0 ? <span className="text-muted-foreground">Scenario log…</span> : log.map((l, i) => <div key={i}>› {l}</div>)}
      </div>
    </Card>
  );
}
