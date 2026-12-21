"use client";

import {
  Ambulance,
  Bot,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Flame,
  Headphones,
  HeartPulse,
  Loader2,
  MapPin,
  MessageSquare,
  PhoneOff,
  Send,
  Shield,
  ShieldAlert,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { api, type Detail, type HospitalRequest, type Notification, type Proposal, type Vitals } from "@/lib/api";
import { ago, CHANNEL_LABEL, clock, PRIORITY, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CountdownRing, EmptyState, Kbd, PriorityBadge, SimBadge, StatusPill, Timeline } from "../pr";

const TRI_FIELDS = [
  ["conscious", "Conscious"],
  ["breathing", "Breathing normally"],
  ["severe_bleeding", "Heavy bleeding"],
  ["head_injury", "Head injury"],
  ["trapped", "Trapped"],
  ["fire_hazard", "Fire / fuel leak"],
] as const;
const danger = (k: string, v?: string) => (["conscious", "breathing"].includes(k) ? v === "no" : v === "yes");

function Section({ title, icon: Icon, right, children, className }: { title: string; icon?: React.ElementType; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-border bg-card", className)}>
      <header className="flex items-center gap-2 px-3 pt-2.5 pb-2">
        {Icon && <Icon className="size-3.5 text-muted-foreground" />}
        <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
        <div className="ml-auto flex items-center gap-1.5">{right}</div>
      </header>
      <div className="px-3 pb-3">{children}</div>
    </section>
  );
}

/* ---------------------------------------------------------------- proposal */

export function ProposalCard({ p, onApprove, onReject, busy }: { p: Proposal; onApprove: () => void; onReject: () => void; busy: boolean }) {
  return (
    <div className="rounded-xl border-2 border-primary/60 bg-primary/[0.06] p-3">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Ambulance className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold tracking-wide text-primary uppercase">Dispatch proposal · needs your approval</div>
          <div className="truncate font-semibold">
            {p.callsign} <span className="font-normal text-muted-foreground">({p.ambulance_type}, {p.base_name})</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold tabular">{p.eta_min != null ? `${Math.round(p.eta_min)} min` : "—"}</div>
          <div className="text-[10px] text-muted-foreground">road ETA · {p.distance_km?.toFixed(1) ?? "?"} km</div>
        </div>
      </div>
      <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
        {p.reasons.slice(0, 3).map((r) => (
          <li key={r} className="flex gap-1.5">
            <Check className="mt-0.5 size-3 shrink-0 text-ok" /> {r}
          </li>
        ))}
      </ul>
      {p.alternatives?.length > 0 && (
        <div className="mt-2 text-[11px] text-muted-foreground">
          Alternatives: {p.alternatives.slice(0, 2).map((a) => `${a.callsign} (${a.type}, ${a.eta_min != null ? Math.round(a.eta_min) : "?"} min)`).join(" · ")}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button className="h-9 min-w-0 flex-1 basis-40" onClick={onApprove} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Approve & send <Kbd>A</Kbd>
        </Button>
        <Button variant="outline" className="h-9" onClick={onReject} disabled={busy}>
          Reject <Kbd>R</Kbd>
        </Button>
      </div>
      <p className="mt-2 text-[10.5px] text-muted-foreground">
        The caller is told an ambulance is coming only after the 108 system acknowledges. <SimBadge label="108 adapter SIM" />
      </p>
    </div>
  );
}

export function RejectDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  const presets = ["Unit not actually available", "Closer unit known to operator", "Road blocked / flooded", "Duplicate incident"];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject this dispatch proposal?</DialogTitle>
          <DialogDescription>The coordinator will propose the next-best unit. Your reason goes into the audit trail.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button key={p} onClick={() => setReason(p)} className={cn("rounded-full border px-2.5 py-1 text-xs", reason === p ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-accent")}>
              {p}
            </button>
          ))}
        </div>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" maxLength={200} />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={!reason.trim()} onClick={() => (onConfirm(reason.trim()), setReason(""))}>
            Reject proposal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------- hospitals */

const REQ_LABEL: Record<HospitalRequest["status"], string> = { sent: "Asked", acknowledged: "Reviewing", accepted: "Accepted", declined: "Declined", timed_out: "No reply", cancelled: "Released" };
const REQ_TONE: Record<HospitalRequest["status"], string> = {
  sent: "text-brand",
  acknowledged: "text-p2",
  accepted: "text-ok",
  declined: "text-bad",
  timed_out: "text-bad",
  cancelled: "text-muted-foreground",
};

function HospitalLoop({ reqs, now, incidentId, accepted }: { reqs: HospitalRequest[]; now: number; incidentId: string; accepted: boolean }) {
  const [busy, setBusy] = useState(false);
  const anyOpen = reqs.some((r) => r.status === "sent" || r.status === "acknowledged");
  const canRetry = !accepted && !anyOpen && reqs.some((r) => r.status === "timed_out");
  const retry = async () => {
    setBusy(true);
    try {
      const r = await api<{ asked: number }>(`/incidents/${incidentId}/hospitals/retry`, { body: {} });
      toast.success(`Asked ${r.asked} hospital${r.asked > 1 ? "s" : ""} again`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (!reqs.length) return <p className="text-xs text-muted-foreground">No hospital asked yet: the hospital agent waits for a location and priority.</p>;
  return (
    <div className="space-y-1.5">
      {reqs.map((r) => {
        const open = r.status === "sent" || r.status === "acknowledged";
        const total = (new Date(r.deadline_at).getTime() - new Date(r.sent_at).getTime()) / 1000;
        const remaining = (new Date(r.deadline_at).getTime() - now) / 1000;
        return (
          <div key={r.id} className={cn("flex items-center gap-2.5 rounded-lg border p-2", r.status === "accepted" ? "border-ok/50 bg-ok/[0.07]" : "border-border", r.status === "cancelled" && "opacity-55")}>
            {open ? <CountdownRing total={total} remaining={remaining} size={36} /> : <span className="flex h-9 w-9 items-center justify-center font-mono text-[10px] text-muted-foreground">#{r.rank}</span>}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium">{r.hospital_name}</div>
              <div className="truncate text-[11px] text-muted-foreground">
                {r.trauma_level ? `Trauma L${r.trauma_level}` : "Stabilise only"} · {r.eta_min != null ? `${Math.round(r.eta_min)} min` : "?"}
                {r.response_note ? ` · ${r.response_note}` : r.reasons?.[0] ? ` · ${r.reasons[0]}` : ""}
              </div>
            </div>
            <span className={cn("text-[11px] font-semibold", REQ_TONE[r.status])}>{REQ_LABEL[r.status]}</span>
          </div>
        );
      })}
      {canRetry && (
        <div className="flex items-center gap-2 rounded-lg border border-p1/40 bg-p1/[0.06] p-2 text-xs">
          <TriangleAlert className="size-4 shrink-0 text-p1" />
          <span className="flex-1">No hospital has said yes. Ask the best ones again, or phone the district trauma coordinator.</span>
          <Button size="sm" variant="outline" className="h-7" onClick={() => void retry()} disabled={busy}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : null} Ask again
          </Button>
        </div>
      )}
      <p className="pt-1 text-[10.5px] text-muted-foreground">Odisha rule: 108 cannot transfer after stabilisation, so the first hospital must be able to give definitive care. Capability data SIM.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- agencies */

const AG: Record<Notification["kind"], { icon: React.ElementType; label: string }> = {
  police: { icon: Shield, label: "Police" },
  fire: { icon: Flame, label: "Fire & rescue" },
  nhai_1033: { icon: TriangleAlert, label: "NHAI 1033" },
  family: { icon: MessageSquare, label: "Family" },
};

function Agencies({ list }: { list: Notification[] }) {
  if (!list.length) return <p className="text-xs text-muted-foreground">No agency informed yet.</p>;
  return (
    <div className="grid gap-1.5">
      {list.map((n) => {
        const a = AG[n.kind];
        return (
          <div key={n.id} className="flex items-center gap-2.5 rounded-lg border border-border p-2">
            <a.icon className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px]">
                <span className="font-medium">{a.label}:</span> {n.target_name}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {n.eta_min != null ? `~${Math.round(n.eta_min)} min away · ` : ""}
                {n.kind === "family" ? "SMS with status link" : n.kind === "police" || n.kind === "fire" ? "station from OSM" : "highway helpline"}
              </div>
            </div>
            <span className={cn("text-[11px] font-semibold", n.status === "acknowledged" ? "text-ok" : "text-p2")}>{n.status === "acknowledged" ? "Ack" : "Sent"}</span>
            <SimBadge />
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- vitals */

export function VitalsStrip({ v, compact }: { v: Vitals; compact?: boolean }) {
  const cells: [string, string | null, boolean][] = [
    ["GCS", v.gcs != null ? String(v.gcs) : null, v.gcs != null && v.gcs <= 13],
    ["BP", v.sbp != null ? `${v.sbp}/${v.dbp ?? "?"}` : null, v.sbp != null && v.sbp < 90],
    ["HR", v.pulse != null ? String(v.pulse) : null, v.pulse != null && (v.pulse > 130 || v.pulse < 50)],
    ["SpO₂", v.spo2 != null ? `${v.spo2}%` : null, v.spo2 != null && v.spo2 < 90],
    ["RR", v.rr != null ? String(v.rr) : null, v.rr != null && (v.rr < 10 || v.rr > 29)],
  ];
  return (
    <div>
      <div className="grid grid-cols-5 gap-1">
        {cells.map(([k, val, bad]) => (
          <div key={k} className={cn("rounded-lg border px-1.5 py-1 text-center", bad ? "border-p1/50 bg-p1/10" : "border-border")}>
            <div className="text-[9.5px] text-muted-foreground uppercase">{k}</div>
            <div className={cn("font-semibold tabular", compact ? "text-sm" : "text-base", bad && "text-p1")}>{val ?? "—"}</div>
          </div>
        ))}
      </div>
      <div className="mt-1 text-[10.5px] text-muted-foreground">
        {v.recorded_by} · {clock(v.at)}
        {v.notes ? ` · ${v.notes}` : ""}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- call */

function CallPanel({ d }: { d: Detail }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const i = d.incident;
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [d.transcripts.length]);
  const lastConn = d.events.filter((x) => x.type === "voice.connected").at(-1);
  const lastDisc = d.events.filter((x) => x.type === "voice.disconnected").at(-1);
  const live = !!lastConn && (!lastDisc || Number(lastDisc.seq) < Number(lastConn.seq));
  const blocked = d.events.filter((x) => x.type === "voice.claim_blocked").length;

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await api(`/incidents/${i.id}/say`, { body: { text: text.trim() } });
      setText("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  };
  const takeover = async (active: boolean) => {
    try {
      await api(`/incidents/${i.id}/takeover`, { body: { active } });
      toast.success(active ? "You are on the call. The AI agent is muted." : "Handed back to the AI agent");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Headphones className="size-4 text-muted-foreground" />
        <div className="text-sm font-medium">{live ? "Live voice call" : d.transcripts.length ? "Call ended" : "No call yet"}</div>
        {live && <span className="blink-soft h-2 w-2 rounded-full bg-ok" />}
        {blocked > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1 rounded-full bg-p2/15 px-1.5 py-0.5 text-[10px] font-semibold text-p2">
                <ShieldAlert className="size-3" /> {blocked} claim{blocked > 1 ? "s" : ""} blocked
              </span>
            </TooltipTrigger>
            <TooltipContent>The claim checker stopped the AI from promising something not yet confirmed.</TooltipContent>
          </Tooltip>
        )}
        <label className="ml-auto flex items-center gap-2 text-xs">
          Take over <Kbd>T</Kbd>
          <Switch checked={i.human_takeover} onCheckedChange={(v) => void takeover(v)} />
        </label>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-2 p-3">
          {d.transcripts.length === 0 && <EmptyState icon={PhoneOff} title="No conversation" body="When the caller talks to the AI agent (app, web or 112), the live transcript shows here." />}
          {d.transcripts.map((t, idx) => {
            const me = t.speaker !== "caller";
            return (
              <div key={String(t.id ?? idx)} className={cn("flex", me ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-1.5 text-[13px] leading-relaxed",
                    t.speaker === "caller" && "rounded-bl-sm bg-muted",
                    t.speaker === "agent" && "rounded-br-sm bg-info/12 dark:bg-p4/12",
                    t.speaker === "operator" && "rounded-br-sm bg-ok/15",
                  )}
                >
                  <div className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-muted-foreground uppercase">
                    {t.speaker === "agent" ? <Bot className="size-3" /> : <UserRound className="size-3" />}
                    {t.speaker === "agent" ? "AI agent" : t.speaker}
                    <span className="font-normal tabular">· {clock(t.at)}</span>
                  </div>
                  {t.text}
                </div>
              </div>
            );
          })}
          <div ref={end} />
        </div>
      </ScrollArea>
      <div className="flex gap-2 border-t border-border p-2.5">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void send()}
          maxLength={500}
          placeholder={i.human_takeover ? "Type: the caller hears it in the agent's voice" : "Message the caller (spoken by the agent)"}
          className="h-9"
        />
        <Button size="icon" className="h-9 w-9" onClick={send} disabled={sending || !text.trim()} aria-label="Send">
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- facts */

function FactsEditor({ d }: { d: Detail }) {
  const f = d.incident.fields;
  const set = async (k: string, v: string | number) => {
    try {
      await api(`/incidents/${d.incident.id}/fields`, { body: { [k]: v } });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
      {TRI_FIELDS.map(([k, label]) => (
        <div key={k} className="flex items-center justify-between gap-2">
          <span className={cn("text-xs", danger(k, f[k]) ? "font-medium text-p1" : "text-muted-foreground")}>{label}</span>
          <Select value={f[k] ?? "unknown"} onValueChange={(v) => void set(k, v)}>
            <SelectTrigger size="sm" className={cn("h-7 w-[78px] text-xs", danger(k, f[k]) && "border-p1/50 text-p1")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unknown">Unknown</SelectItem>
              <SelectItem value="yes">Yes</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ))}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Victims</span>
        <Input
          type="number"
          min={0}
          max={50}
          defaultValue={f.victims ?? ""}
          key={`v${f.victims}`}
          onBlur={(e) => e.target.value && void set("victims", Number(e.target.value))}
          className="h-7 w-[78px] text-right text-xs tabular"
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Vehicle</span>
        <span className="text-xs">{f.vehicle_type?.replace("_", "-") ?? "—"}</span>
      </div>
      {f.injury_notes && <div className="col-span-2 mt-1 rounded-lg bg-muted px-2 py-1.5 text-xs">{f.injury_notes}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- detail */

export function IncidentDetail({
  d,
  now,
  onApprove,
  onReject,
  busy,
  tab,
  setTab,
  onClose,
}: {
  d: Detail;
  now: number;
  onApprove: (p: Proposal) => void;
  onReject: (p: Proposal) => void;
  busy: boolean;
  tab: string;
  setTab: (t: string) => void;
  onClose?: () => void;
}) {
  const i = d.incident;
  const open = d.proposals.find((p) => p.status === "proposed");
  const approved = d.proposals.filter((p) => ["approved", "acknowledged"].includes(p.status)).at(-1);
  const t = i.triage;
  const reqs = useMemo(() => [...d.hospital_requests].sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime() || a.rank - b.rank), [d.hospital_requests]);
  const accepted = d.hospital_requests.find((r) => r.status === "accepted");
  const latestVitals = d.vitals?.[0];
  const conf = i.location_confidence;

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-3 pt-3 pb-2.5">
        <div className="flex items-start gap-2">
          <PriorityBadge p={i.priority} large />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-sm font-semibold">#{shortId(i.id)}</span>
              <StatusPill status={i.status} />
              {i.is_demo && <SimBadge label="DEMO" />}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {ago(i.created_at, now)} ago · via {i.channels.map((c) => CHANNEL_LABEL[c] ?? c).join(" + ")}
            </div>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  void navigator.clipboard.writeText(i.id);
                  toast.success("Incident id copied");
                }}
              >
                <Copy className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy full id</TooltipContent>
          </Tooltip>
          {onClose && (
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose} aria-label="Close">
              <X className="size-4" />
            </Button>
          )}
        </div>
        <div className="mt-2 flex items-start gap-1.5 text-[13px]">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <div className="font-medium">{i.location_label ?? i.fields?.location?.text ?? "Location unknown"}</div>
            <div className="text-[11px] text-muted-foreground">
              {i.lat != null ? `${i.lat.toFixed(5)}, ${i.lng?.toFixed(5)}` : "no GPS"} ·{" "}
              <span className={cn(conf === "high" ? "text-ok" : conf === "approximate" ? "text-p2" : "")}>{conf ?? "unknown"} confidence</span>
              {i.fields?.location?.landmark ? ` · landmark: ${i.fields.location.landmark}` : ""}
            </div>
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
        <TabsList className="mx-3 mt-2 grid h-8 grid-cols-4">
          <TabsTrigger value="overview" className="text-xs">
            Overview
          </TabsTrigger>
          <TabsTrigger value="call" className="text-xs">
            Call {d.transcripts.length > 0 && <span className="ml-1 text-muted-foreground tabular">{d.transcripts.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="timeline" className="text-xs">
            Timeline
          </TabsTrigger>
          <TabsTrigger value="facts" className="text-xs">
            Facts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="min-h-0 flex-1">
          <ScrollArea className="h-full">
            <div className="space-y-2.5 p-3">
              {open && <ProposalCard p={open} busy={busy} onApprove={() => onApprove(open)} onReject={() => onReject(open)} />}
              {i.escalation?.length > 0 && (
                <div className="flex gap-2 rounded-xl border border-p1/40 bg-p1/[0.07] p-3 text-[13px]">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-p1" />
                  <div>
                    <div className="font-semibold text-p1">The AI is asking for a human</div>
                    <div className="text-muted-foreground">{i.escalation.join(" · ")}</div>
                    <Button size="sm" className="mt-2 h-7" onClick={() => setTab("call")}>
                      Open the call
                    </Button>
                  </div>
                </div>
              )}

              <Section title="Triage" icon={ShieldAlert} right={<span className="text-[10.5px] text-muted-foreground">deterministic rules</span>}>
                {t ? (
                  <>
                    <div className="text-[13px] font-medium" style={{ color: PRIORITY[t.priority].hex }}>
                      {PRIORITY[t.priority].desc}
                    </div>
                    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                      {t.rules.slice(0, 4).map((r) => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {t.needs_als && <span className="rounded-md bg-teal/15 px-1.5 py-0.5 text-[10.5px] font-medium text-teal">ALS</span>}
                      {t.min_trauma_level > 0 && <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10.5px]">Trauma ≤ L{t.min_trauma_level}</span>}
                      {t.needs_neurosurgery && <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10.5px]">Neurosurgery</span>}
                      {t.needs_fire && <span className="rounded-md bg-p1/15 px-1.5 py-0.5 text-[10.5px] text-p1">Fire & rescue</span>}
                    </div>
                    {t.missing.length > 0 && <div className="mt-2 rounded-lg bg-p2/10 px-2 py-1.5 text-[11.5px] text-p2">Still unknown: {t.missing.join(", ").replace(/_/g, " ")}</div>}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">Waiting for first facts…</p>
                )}
              </Section>

              <Section
                title="Ambulance"
                icon={Ambulance}
                right={approved && <span className="text-[11px] font-medium text-ok">{approved.status === "acknowledged" ? "108 acknowledged" : "Sent to 108"}</span>}
              >
                {approved ? (
                  <div className="text-[13px]">
                    <span className="font-semibold">{approved.callsign}</span> <span className="text-muted-foreground">({approved.ambulance_type})</span> · approved by {approved.decided_by ?? "—"}
                    {i.crew_status && <div className="mt-0.5 text-xs text-muted-foreground">Crew app: {i.crew_status.replace("_", " ")}</div>}
                  </div>
                ) : open ? (
                  <p className="text-xs text-muted-foreground">Proposal waiting for approval above.</p>
                ) : (
                  <p className="text-xs text-muted-foreground">The dispatch agent proposes the best unit once priority and location are known.</p>
                )}
              </Section>

              <Section title="Hospital — closed loop" icon={Building2} right={accepted && <span className="text-[11px] font-semibold text-ok">Destination confirmed</span>}>
                <HospitalLoop reqs={reqs} now={now} incidentId={d.incident.id} accepted={!!accepted} />
              </Section>

              {latestVitals && (
                <Section title="Pre-arrival vitals" icon={HeartPulse} right={<span className="text-[10.5px] text-muted-foreground">from crew app</span>}>
                  <VitalsStrip v={latestVitals} compact />
                </Section>
              )}

              <Section title="Agencies & family" icon={Shield}>
                <Agencies list={d.notifications ?? []} />
              </Section>

              {i.track_token && (
                <a
                  href={`/track/${i.track_token}`}
                  target="_blank"
                  className="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground"
                >
                  <ExternalLink className="size-3.5" /> Open the public status page this caller's family sees
                </a>
              )}
            </div>
          </ScrollArea>
        </TabsContent>
        <TabsContent value="call" className="min-h-0 flex-1">
          <CallPanel d={d} />
        </TabsContent>
        <TabsContent value="timeline" className="min-h-0 flex-1">
          <ScrollArea className="h-full">
            <div className="p-3">
              <Timeline events={[...d.events].reverse()} compact />
            </div>
          </ScrollArea>
        </TabsContent>
        <TabsContent value="facts" className="min-h-0 flex-1">
          <ScrollArea className="h-full">
            <div className="space-y-2.5 p-3">
              <Section title="Caller-reported facts (editable)" icon={UserRound}>
                <FactsEditor d={d} />
              </Section>
              <Section title="Caller">
                <div className="text-xs text-muted-foreground">
                  {i.fields.caller_name ?? "Name not given"} · {i.fields.caller_phone ?? "no number"} · {i.fields.caller_role ?? "role unknown"} · language {i.fields.language ?? "—"}
                </div>
              </Section>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
