"use client";

import { Ambulance, BedDouble, Building2, CheckCircle2, Clock, FileText, Hand, MapPin, ShieldCheck, Stethoscope, XCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { TopNav } from "@/components/nav";
import { Badge, Button, Card, CardHeader, CountdownRing, Input, PriorityChip, SimBadge, Toggle } from "@/components/ui";
import { api, getSocket, type Detail, type Hospital, type HospitalRequest, type Incident, type IncidentEvent } from "@/lib/api";
import { ago, clock, cn, STATUS_LABEL } from "@/lib/utils";

const DOCTORS: Record<string, string> = { mkcg: "Dr. Anil Behera", bcms: "Dr. Swati Patnaik" };

export default function HospitalClient() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hid, setHid] = useState<string>("mkcg");
  const [reqs, setReqs] = useState<HospitalRequest[]>([]);
  const [incoming, setIncoming] = useState<Incident[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const hospital = hospitals.find((h) => h.id === hid);
  const doctor = DOCTORS[hid] ?? "Duty Casualty Medical Officer";

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("h");
    if (q) setHid(q);
    void api<Hospital[]>("/hospitals").then(setHospitals).catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    try {
      const [r, inc] = await Promise.all([api<HospitalRequest[]>(`/hospitals/${hid}/requests`), api<Incident[]>("/incidents?active=1")]);
      setReqs(r);
      setIncoming(inc.filter((i) => i.destination_hospital_id === hid));
    } catch {
      /* offline */
    }
  }, [hid]);

  useEffect(() => {
    void load();
    const s = getSocket();
    const onEv = (e: IncidentEvent) => {
      if (e.type === "hospital.request_sent" && (e.data as { hospital_id?: string }).hospital_id === hid) {
        toast.error("New patient request", { description: e.message, duration: 8000 });
        navigator.vibrate?.([200, 100, 200]);
      }
      if (e.type.startsWith("hospital.") || e.type.startsWith("ambulance.") || e.type.startsWith("handover.") || e.type === "triage.updated") void load();
    };
    s.on("incident:event", onEv);
    const t = setInterval(() => void load(), 5000);
    return () => {
      s.off("incident:event", onEv);
      clearInterval(t);
    };
  }, [hid, load]);

  const open = reqs.filter((r) => r.status === "sent" || r.status === "acknowledged");
  const past = reqs.filter((r) => !(r.status === "sent" || r.status === "acknowledged")).slice(0, 8);

  const respond = async (r: HospitalRequest, decision: "accepted" | "declined" | "acknowledged", note?: string) => {
    try {
      await api(`/hospital-requests/${r.id}/respond`, { body: { decision, responder: doctor, note } });
      if (decision === "accepted") toast.success("Accepted — the control room and caller are informed");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const patch = async (b: { accepting?: boolean; icu_beds?: number }) => {
    const h = await api<Hospital>(`/hospitals/${hid}`, { method: "PATCH", body: b }).catch((e) => {
      toast.error((e as Error).message);
      return null;
    });
    if (h) setHospitals((l) => l.map((x) => (x.id === h.id ? h : x)));
  };

  const options = useMemo(() => [...hospitals].filter((h) => h.emergency_24x7 || h.trauma_level > 0).sort((a, b) => (a.trauma_level || 9) - (b.trauma_level || 9)), [hospitals]);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <div className="mx-auto max-w-6xl px-4 py-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal/15 p-2.5">
              <Building2 className="text-teal" size={24} />
            </div>
            <div>
              <select value={hid} onChange={(e) => setHid(e.target.value)} className="cursor-pointer bg-transparent text-xl font-semibold outline-none">
                {options.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Stethoscope size={12} /> {doctor} · Emergency department
                {hospital && (
                  <>
                    · {hospital.trauma_level ? `Trauma level ${hospital.trauma_level}` : "Stabilise only"}
                    {hospital.neurosurgery && " · Neurosurgery"}
                    {hospital.empanelled && " · PM-JAY/BSKY empanelled"} <SimBadge label="capability SIM" />
                  </>
                )}
              </div>
            </div>
          </div>
          {hospital && (
            <Card className="ml-auto flex items-center gap-5 px-4 py-2.5">
              <Toggle checked={hospital.accepting} onChange={(v) => void patch({ accepting: v })} label={<span className="text-sm">{hospital.accepting ? "Accepting patients" : "On diversion"}</span>} />
              <div className="flex items-center gap-2 text-sm">
                <BedDouble size={16} className="text-muted-foreground" /> ICU beds
                <Button size="sm" variant="outline" onClick={() => void patch({ icu_beds: Math.max(0, hospital.icu_beds - 1) })}>−</Button>
                <span className="w-6 text-center font-mono font-semibold tabular">{hospital.icu_beds}</span>
                <Button size="sm" variant="outline" onClick={() => void patch({ icu_beds: hospital.icu_beds + 1 })}>+</Button>
              </div>
            </Card>
          )}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wider text-muted-foreground uppercase">
              <Hand size={15} /> Incoming requests · {open.length}
            </h2>
            {open.length === 0 && (
              <Card className="p-10 text-center text-sm text-muted-foreground">
                No pending requests. When a crash is triaged, PranRekha asks the hospitals that can give definitive care — here first if you fit.
              </Card>
            )}
            <AnimatePresence>
              {open.map((r) => (
                <motion.div key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                  <RequestCard r={r} onRespond={respond} />
                </motion.div>
              ))}
            </AnimatePresence>

            <h2 className="flex items-center gap-2 pt-4 text-sm font-semibold tracking-wider text-muted-foreground uppercase">
              <Ambulance size={15} /> Patients coming to you · {incoming.length}
            </h2>
            {incoming.length === 0 && <div className="text-sm text-muted-foreground">None.</div>}
            {incoming.map((i) => (
              <IncomingCard key={i.id} inc={i} doctor={doctor} now={now} onDone={load} />
            ))}
          </div>

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wider text-muted-foreground uppercase">
              <Clock size={15} /> Recent responses
            </h2>
            <Card className="divide-y divide-border">
              {past.length === 0 && <div className="p-4 text-sm text-muted-foreground">Nothing yet.</div>}
              {past.map((r) => (
                <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <PriorityChip p={r.priority} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{r.location_label ?? r.incident_id.slice(-6)}</div>
                    <div className="text-[11px] text-muted-foreground">{clock(r.sent_at)} · {r.responder_name ?? "—"}</div>
                  </div>
                  <Badge tone={r.status === "accepted" ? "ok" : r.status === "cancelled" ? "muted" : "bad"}>{r.status.replace("_", " ")}</Badge>
                </div>
              ))}
            </Card>
            <Card className="mt-4 p-4 text-xs leading-relaxed text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck size={14} className="text-ok" /> Why you are asked
              </div>
              In Odisha, 108 cannot move a patient after stabilisation, so the first hospital must give definitive care. PranRekha asks only hospitals whose capability matches the triage (trauma level, neurosurgery, ICU), in parallel, with a reply deadline. Your acceptance is recorded with your name and is the only thing that lets the caller hear &quot;hospital ready&quot;.
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function RequestCard({ r, onRespond }: { r: HospitalRequest; onRespond: (r: HospitalRequest, d: "accepted" | "declined" | "acknowledged", note?: string) => void }) {
  const [note, setNote] = useState("");
  const [declining, setDeclining] = useState(false);
  const f = r.fields ?? {};
  const vital = (k: string, v?: string, bad = "yes") => (
    <div className={cn("rounded-lg border px-2 py-1.5 text-center", v === bad ? "border-p1/40 bg-p1/10 text-p1" : "border-border")}>
      <div className="text-[10px] text-muted-foreground uppercase">{k}</div>
      <div className="text-sm font-semibold">{v ?? "?"}</div>
    </div>
  );
  return (
    <Card className={cn("overflow-hidden", r.priority === "P1" && "border-p1/50")}>
      <div className="flex items-center gap-3 border-b border-border px-4 py-3" style={{ background: r.priority === "P1" ? "color-mix(in oklab, var(--p1) 8%, transparent)" : undefined }}>
        <PriorityChip p={r.priority} size="lg" withLabel />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 truncate text-sm font-medium">
            <MapPin size={14} className="shrink-0 text-brand" />
            {r.location_label ?? "Location being confirmed"}
          </div>
          <div className="text-xs text-muted-foreground">
            ETA ~{r.eta_min ?? "?"} min by road · request #{r.rank} · {r.status === "acknowledged" ? "you are reviewing" : "awaiting reply"}
          </div>
        </div>
        <div className="flex flex-col items-center">
          <CountdownRing deadline={r.deadline_at} start={r.sent_at} size={44} />
          <span className="mt-0.5 text-[9px] text-muted-foreground">reply due</span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <p className="text-sm leading-relaxed">{r.summary}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {vital("Conscious", f.conscious, "no")}
          {vital("Breathing", f.breathing, "no")}
          {vital("Bleeding", f.severe_bleeding)}
          {vital("Head inj.", f.head_injury)}
          {vital("Trapped", f.trapped)}
          <div className="rounded-lg border border-border px-2 py-1.5 text-center">
            <div className="text-[10px] text-muted-foreground uppercase">Victims</div>
            <div className="text-sm font-semibold">{f.victims ?? "?"}</div>
          </div>
        </div>
        {r.reasons.length > 0 && <div className="text-[11px] text-muted-foreground">Matched because: {r.reasons.join(" · ")}</div>}
        {declining ? (
          <div className="flex gap-2">
            <Input autoFocus placeholder="Reason (e.g. CT down, no neurosurgeon on duty)" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button variant="danger" onClick={() => onRespond(r, "declined", note || "No capacity")}>Decline</Button>
            <Button variant="ghost" onClick={() => setDeclining(false)}>Cancel</Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="ok" size="lg" className="flex-1" onClick={() => onRespond(r, "accepted", "ED team alerted")}>
              <CheckCircle2 size={18} /> Accept patient
            </Button>
            {r.status === "sent" && (
              <Button variant="outline" size="lg" onClick={() => onRespond(r, "acknowledged")}>
                Reviewing…
              </Button>
            )}
            <Button variant="outline" size="lg" onClick={() => setDeclining(true)}>
              <XCircle size={18} /> Decline
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function IncomingCard({ inc, doctor, now, onDone }: { inc: Incident; doctor: string; now: number; onDone: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  useEffect(() => {
    void api<Detail>(`/incidents/${inc.id}`).then(setD).catch(() => {});
  }, [inc.id, inc.status]);
  const packet = d?.events.find((e) => e.type === "handover.packet");
  const handover = async () => {
    try {
      await api(`/incidents/${inc.id}/handover`, { body: { by: doctor } });
      toast.success("Handover confirmed — PM-RAHAT packet prepared (SIM)");
      onDone();
      setD(await api<Detail>(`/incidents/${inc.id}`));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <PriorityChip p={inc.priority} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{inc.location_label}</div>
          <div className="text-xs text-muted-foreground">{STATUS_LABEL[inc.status]} · reported {ago(inc.created_at, now)} ago</div>
        </div>
        {inc.status === "at_hospital" ? (
          <Button variant="teal" onClick={handover}>
            <FileText size={16} /> Confirm handover
          </Button>
        ) : inc.status === "handed_over" ? (
          <Badge tone="ok">handed over</Badge>
        ) : (
          <Badge tone="teal">{inc.status === "transporting" ? "en route to you" : "ambulance going to scene"}</Badge>
        )}
      </div>
      {inc.summary && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{inc.summary}</p>}
      {packet && (
        <div className="mt-3">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold">
            PM-RAHAT / eDAR packet <SimBadge />
          </div>
          <pre className="max-h-48 overflow-auto rounded-lg bg-muted p-2 font-mono text-[10px]">{JSON.stringify(packet.data, null, 2)}</pre>
        </div>
      )}
    </Card>
  );
}
