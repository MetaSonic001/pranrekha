"use client";

import { encodeRg1, ulid } from "@pranrekha/shared";
import { Ambulance, Building2, Clock, MessageSquare, MoreHorizontal, RotateCcw, Siren, Timer } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { IncidentDetail, RejectDialog } from "@/components/control/detail";
import { Queue, type QueueFilter } from "@/components/control/queue";
import { GeoMap, MapLegend } from "@/components/geo-map";
import { EmptyState, LiveDot, SimBadge } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  api,
  getSocket,
  type Ambulance as Amb,
  type Detail,
  type Hospital,
  type Incident,
  type IncidentEvent,
  type Kpis,
  type Proposal,
  type Sms,
  type Station,
  type Track,
  type Transcript,
} from "@/lib/api";
import { ACTIVE_STATUSES, clock, dur, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";

function Kpi({ icon: Icon, label, value, tone, hint }: { icon: React.ElementType; label: string; value: React.ReactNode; tone?: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2 px-3" title={hint}>
      <Icon className={cn("size-3.5", tone ?? "text-muted-foreground")} />
      <div className="leading-tight">
        <div className={cn("text-[13px] font-semibold tabular", tone)}>{value}</div>
        <div className="text-[10px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

export default function ControlPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [ambulances, setAmbulances] = useState<Amb[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [corridors, setCorridors] = useState<GeoJSON.FeatureCollection | null>(null);
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [openProposals, setOpenProposals] = useState<Set<string>>(new Set());
  const [tracks, setTracks] = useState<Record<string, Track[]>>({});
  const [filter, setFilter] = useState<QueueFilter>("active");
  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState<Proposal | null>(null);
  const [connected, setConnected] = useState(false);
  const [smsOpen, setSmsOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [apiDown, setApiDown] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selRef = useRef<string | null>(null);
  selRef.current = selectedId;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const d = await api<Detail>(`/incidents/${id}`);
      if (selRef.current !== id) return;
      setDetail(d);
      setTracks((t) => ({ ...t, [id]: d.tracks }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);

  const refreshProposals = useCallback(async (list: Incident[]) => {
    // open proposals for "needs action": derived from each active incident's detail (cheap at PoC scale)
    const active = list.filter((i) => ["triaged", "reported"].includes(i.status) && !i.assigned_ambulance_id);
    const ids = await Promise.all(
      active.map(async (i) => {
        const d = await api<Detail>(`/incidents/${i.id}`).catch(() => null);
        return d?.proposals.some((p) => p.status === "proposed") ? i.id : null;
      }),
    );
    setOpenProposals(new Set(ids.filter(Boolean) as string[]));
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [inc, amb, hosp, k] = await Promise.all([api<Incident[]>("/incidents"), api<Amb[]>("/ambulances"), api<Hospital[]>("/hospitals"), api<Kpis>("/kpis")]);
      setIncidents(inc);
      setAmbulances(amb);
      setHospitals(hosp);
      setKpis(k);
      setApiDown(null);
      void refreshProposals(inc);
    } catch (e) {
      setApiDown((e as Error).message);
    }
    void api<Station[]>("/stations").then(setStations).catch(() => {});
    void api<GeoJSON.FeatureCollection>("/layers/corridors").then(setCorridors).catch(() => {});
  }, [refreshProposals]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  // realtime
  useEffect(() => {
    const s = getSocket();
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    let kpiTimer: ReturnType<typeof setTimeout> | null = null;
    let detailTimer: ReturnType<typeof setTimeout> | null = null;
    const bumpKpis = () => {
      if (kpiTimer) return;
      kpiTimer = setTimeout(() => {
        kpiTimer = null;
        void api<Kpis>("/kpis").then(setKpis).catch(() => {});
      }, 800);
    };
    const bumpDetail = (id: string) => {
      if (selRef.current !== id) return;
      if (detailTimer) clearTimeout(detailTimer);
      detailTimer = setTimeout(() => void loadDetail(id), 250);
    };
    const onUpdate = (row: Incident) => {
      setIncidents((list) => {
        const i = list.findIndex((x) => x.id === row.id);
        if (i === -1) {
          if (row.priority === "P1") toast.warning(`New P1 incident #${shortId(row.id)}`, { description: row.location_label ?? "Location being resolved", action: { label: "Open", onClick: () => setSelectedId(row.id) } });
          return [row, ...list];
        }
        const n = [...list];
        n[i] = row;
        return n;
      });
      bumpKpis();
      bumpDetail(row.id);
    };
    const onEvent = (ev: IncidentEvent) => {
      if (ev.type === "dispatch.proposed") setOpenProposals((s) => new Set(s).add(ev.incident_id));
      if (["dispatch.approved", "dispatch.rejected", "dispatch.superseded", "incident.cancelled"].includes(ev.type))
        setOpenProposals((s) => {
          const n = new Set(s);
          n.delete(ev.incident_id);
          return n;
        });
      if (ev.type === "hospital.declined" || ev.type === "hospital.timed_out") toast.message(ev.message, { icon: <Building2 className="size-4" /> });
      if (ev.type === "voice.escalation_requested") toast.error(ev.message, { action: { label: "Open", onClick: () => (setSelectedId(ev.incident_id), setTab("call")) } });
      if (ev.type === "vitals.red_flag") toast.warning(ev.message);
      if (selRef.current === ev.incident_id) setDetail((d) => (d && d.incident.id === ev.incident_id ? { ...d, events: [...d.events, ev] } : d));
      bumpDetail(ev.incident_id);
      bumpKpis();
    };
    const onTranscript = (t: Transcript) => {
      if (selRef.current === t.incident_id) setDetail((d) => (d ? { ...d, transcripts: [...d.transcripts, t] } : d));
    };
    const onPos = (p: { ambulance_id: string; lat: number; lng: number }) => setAmbulances((a) => a.map((x) => (x.id === p.ambulance_id ? { ...x, lat: p.lat, lng: p.lng, status: "busy" } : x)));
    const onTrack = (t: Track) =>
      setTracks((all) => ({ ...all, [t.incident_id]: [...(all[t.incident_id] ?? []).filter((x) => x.leg !== t.leg), { ...t, started_at: new Date().toISOString() }] }));
    const onHosp = (h: Hospital) => setHospitals((l) => l.map((x) => (x.id === h.id ? h : x)));
    const onReset = () => {
      setIncidents([]);
      setDetail(null);
      setSelectedId(null);
      setTracks({});
      setOpenProposals(new Set());
      void loadAll();
      toast.info("Demo reset — fleet back at base");
    };
    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);
    s.on("incident:update", onUpdate);
    s.on("incident:event", onEvent);
    s.on("incident:transcript", onTranscript);
    s.on("ambulance:position", onPos);
    s.on("ambulance:track", onTrack);
    s.on("hospital:update", onHosp);
    s.on("demo:reset", onReset);
    s.on("auth:error", () => toast.error("Live updates refused — sign in again"));
    if (s.connected) setConnected(true);
    return () => {
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
      s.off("incident:update", onUpdate);
      s.off("incident:event", onEvent);
      s.off("incident:transcript", onTranscript);
      s.off("ambulance:position", onPos);
      s.off("ambulance:track", onTrack);
      s.off("hospital:update", onHosp);
      s.off("demo:reset", onReset);
      s.off("auth:error");
    };
  }, [loadDetail, loadAll]);

  const approve = useCallback(
    async (p: Proposal) => {
      setBusy(true);
      try {
        await api(`/dispatch/${p.id}/approve`, { body: {} });
        toast.success(`${p.callsign} sent to 108 — waiting for acknowledgement`);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [],
  );
  const reject = async (p: Proposal, reason: string) => {
    setRejecting(null);
    try {
      await api(`/dispatch/${p.id}/reject`, { body: { reason } });
      toast.success("Rejected — next-best unit will be proposed");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // keyboard: J/K move, A approve, R reject, T takeover, / search, Esc close
  const visible = useMemo(() => incidents.filter((i) => (filter === "all" ? true : ACTIVE_STATUSES.includes(i.status))), [incidents, filter]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [contenteditable], [role=dialog], [role=combobox]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const idx = visible.findIndex((i) => i.id === selectedId);
      if (e.key === "j" || e.key === "ArrowDown") (e.preventDefault(), setSelectedId(visible[Math.min(visible.length - 1, idx + 1)]?.id ?? null));
      else if (e.key === "k" || e.key === "ArrowUp") (e.preventDefault(), setSelectedId(visible[Math.max(0, idx - 1)]?.id ?? null));
      else if (e.key === "/") (e.preventDefault(), searchRef.current?.focus());
      else if (e.key === "Escape") setSelectedId(null);
      else if (detail) {
        const open = detail.proposals.find((p) => p.status === "proposed");
        if (e.key === "a" && open) void approve(open);
        else if (e.key === "r" && open) setRejecting(open);
        else if (e.key === "t") void api(`/incidents/${detail.incident.id}/takeover`, { body: { active: !detail.incident.human_takeover } }).catch((er) => toast.error(er.message));
        else if (e.key === "1") setTab("overview");
        else if (e.key === "2") setTab("call");
        else if (e.key === "3") setTab("timeline");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, selectedId, detail, approve]);

  const resetDemo = async () => {
    try {
      await api("/demo/reset", { body: {} });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const highlight = useMemo(() => Object.fromEntries((detail?.hospital_requests ?? []).map((r) => [r.hospital_id, r.status])), [detail]);
  const allTracks = useMemo(() => {
    const activeIds = new Set(incidents.filter((i) => ["dispatched", "transporting"].includes(i.status)).map((i) => i.id));
    return Object.entries(tracks)
      .filter(([id]) => activeIds.has(id) || id === selectedId)
      .flatMap(([, t]) => t);
  }, [tracks, incidents, selectedId]);
  const selected = incidents.find((i) => i.id === selectedId) ?? null;
  const focus = selected?.lat != null ? { lat: selected.lat, lng: selected.lng! } : null;

  return (
    <AppShell
      roles={["operator"]}
      area="ops"
      title={
        <span className="flex items-center gap-2">
          Ganjam control room <LiveDot on={connected} />
        </span>
      }
      actions={
        <div className="hidden items-center divide-x divide-border xl:flex">
          <Kpi icon={Siren} label="active" value={kpis?.active ?? "—"} />
          <Kpi icon={Siren} label="P1 active" value={kpis?.p1_active ?? "—"} tone={Number(kpis?.p1_active) > 0 ? "text-p1" : undefined} />
          <Kpi icon={Ambulance} label="units free (SIM)" value={kpis ? `${kpis.ambulances_available}/${kpis.ambulances_total}` : "—"} />
          <Kpi icon={Building2} label="hospital replies pending" value={kpis?.hospital_pending ?? "—"} />
          <Kpi icon={Timer} label="avg to dispatch ack" value={dur(kpis?.avg_dispatch_s)} hint="From SOS to 108 acknowledgement, last 24 h (NAS target < 3 min)" />
          <Kpi icon={Clock} label="avg to hospital yes" value={dur(kpis?.avg_hospital_s)} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="ml-2 h-8 w-8" aria-label="More">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Demo & gateways</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setSmsOpen(true)}>
                <MessageSquare /> SMS gateway inbox <SimBadge className="ml-auto" />
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => window.open("/sos", "_blank")}>
                <Siren /> Open public SOS page
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => void resetDemo()}>
                <RotateCcw /> Reset demo data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      }
      commands={[
        {
          group: "Incidents",
          items: incidents
            .filter((i) => ACTIVE_STATUSES.includes(i.status))
            .slice(0, 12)
            .map((i) => ({ label: `#${shortId(i.id)} ${i.priority ?? ""} ${i.location_label ?? ""}`, hint: i.status, run: () => setSelectedId(i.id) })),
        },
        {
          group: "Actions",
          items: [
            { label: "Show incidents needing action", run: () => setFilter("action") },
            { label: "SMS gateway inbox", run: () => setSmsOpen(true) },
            { label: "Reset demo data", run: () => void resetDemo() },
          ],
        },
      ]}
    >
      {() => (
        <div className="ops h-full">
          {apiDown && <div className="border-b border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">{apiDown} — is the API running (npm run dev:api)?</div>}
          <ResizablePanelGroup orientation="horizontal" id="control-layout">
            <ResizablePanel defaultSize="25%" minSize="250px" maxSize="40%">
              <Queue incidents={incidents} selectedId={selectedId} onSelect={setSelectedId} openProposals={openProposals} now={now} filter={filter} setFilter={setFilter} searchRef={searchRef} />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize="43%" minSize="25%">
              <div className="relative h-full">
                <GeoMap
                  incidents={incidents.filter((i) => ACTIVE_STATUSES.includes(i.status) || i.id === selectedId)}
                  ambulances={ambulances}
                  hospitals={hospitals}
                  stations={stations}
                  corridors={corridors}
                  tracks={allTracks}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  focus={focus}
                  highlightHospitals={highlight}
                />
                <MapLegend />
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize="32%" minSize="320px" maxSize="50%">
              {detail && detail.incident.id === selectedId ? (
                <IncidentDetail d={detail} now={now} busy={busy} onApprove={approve} onReject={setRejecting} tab={tab} setTab={setTab} onClose={() => setSelectedId(null)} />
              ) : (
                <div className="flex h-full flex-col items-center justify-center">
                  <EmptyState icon={Siren} title="Select an incident" body="Pick one from the queue or the map. Keyboard: J/K to move, A to approve, R to reject, T to take over the call, / to search." />
                </div>
              )}
            </ResizablePanel>
          </ResizablePanelGroup>
          <RejectDialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)} onConfirm={(r) => rejecting && void reject(rejecting, r)} />
          <SmsSheet open={smsOpen} onOpenChange={setSmsOpen} />
        </div>
      )}
    </AppShell>
  );
}

function SmsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [msgs, setMsgs] = useState<Sms[]>([]);
  const [free, setFree] = useState("Accident near Gangapur chhak, bike and truck, 2 people hurt");
  const load = useCallback(() => void api<Sms[]>("/sms").then(setMsgs).catch(() => {}), []);
  useEffect(() => {
    if (!open) return;
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [open, load]);
  const sendRg1 = async () => {
    const d = new Date();
    const text = encodeRg1({ id: ulid(), lat: 19.3712, lng: 84.5722, victims: 1, flags: 0x45, hhmm: `${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`, landmark: "Digapahandi bypass" });
    await api("/sms/inbound", { body: { payload: { message: text, phoneNumber: "+919000000077" } } }).catch((e) => toast.error(e.message));
    load();
  };
  const sendFree = async () => {
    await api("/sms/inbound", { body: { message: free, from: "+919000000078" } }).catch((e) => toast.error(e.message));
    load();
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            SMS gateway <SimBadge label="local gateway" />
          </SheetTitle>
          <SheetDescription>When there is no data network the rider app sends a 160-character RG1 SMS. It merges into the same incident by its id. Free-text SMS creates an incident for an operator to read.</SheetDescription>
        </SheetHeader>
        <div className="flex gap-2 px-4">
          <Button size="sm" onClick={sendRg1}>
            Simulate app SMS (RG1)
          </Button>
        </div>
        <div className="space-y-2 px-4">
          <Textarea value={free} onChange={(e) => setFree(e.target.value)} rows={2} className="text-sm" />
          <Button size="sm" variant="outline" onClick={sendFree}>
            Simulate free-text SMS
          </Button>
        </div>
        <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
          <div className="space-y-2">
            {msgs.length === 0 && <p className="text-sm text-muted-foreground">No SMS yet.</p>}
            {msgs.map((m) => (
              <div key={m.id} className={cn("rounded-xl p-2.5 text-xs", m.direction === "in" ? "bg-muted" : "ml-8 bg-teal/12")}>
                <div className="mb-1 flex justify-between text-[10.5px] text-muted-foreground">
                  <span>{m.direction === "in" ? `from ${m.phone ?? "?"}` : `to ${m.phone ?? "?"}`}</span>
                  <span>
                    {m.direction === "in" ? (m.parsed ? "RG1 parsed ✓" : "free text") : "outbound"} · {clock(m.at)}
                  </span>
                </div>
                <div className="font-mono break-all">{m.body}</div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
