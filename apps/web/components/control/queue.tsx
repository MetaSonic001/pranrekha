"use client";

import { AlertTriangle, Bot, Headphones, MessageSquare, Phone, Search, Smartphone, Wifi } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Incident } from "@/lib/api";
import { ACTIVE_STATUSES, ago, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EmptyState, PriorityBadge, StatusPill } from "../pr";

const CH_ICON: Record<string, React.ElementType> = { app_auto: Smartphone, app_sos: Smartphone, web_sos: Wifi, voice: Headphones, ptt: Phone, sms: MessageSquare, operator: Bot, call_112: Phone };
const PRANK: Record<string, number> = { P1: 0, P2: 1, P3: 2, P4: 3 };
const DISPATCH_SLA_S = 180; // NAS 2026: dispatch within 3 minutes

export type QueueFilter = "action" | "active" | "all";

/** What a human must do next for this incident (drives the "Needs action" filter). */
export function needsAction(i: Incident, openProposals: Set<string>): string | null {
  if (openProposals.has(i.id) || i.status === "dispatch_proposed") return "Approve dispatch";
  if (i.escalation?.length) return i.escalation[0].startsWith("Missing") ? "Details missing" : "Operator review";
  if (i.status === "reported" || (i.status === "triaged" && !i.assigned_ambulance_id)) return "Awaiting proposal";
  if (i.status === "at_hospital") return "Awaiting handover";
  return null;
}

export function Queue({
  incidents,
  selectedId,
  onSelect,
  openProposals,
  now,
  filter,
  setFilter,
  searchRef,
}: {
  incidents: Incident[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  openProposals: Set<string>;
  now: number;
  filter: QueueFilter;
  setFilter: (f: QueueFilter) => void;
  searchRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return incidents
      .filter((i) => (filter === "all" ? true : filter === "active" ? ACTIVE_STATUSES.includes(i.status) : ACTIVE_STATUSES.includes(i.status) && needsAction(i, openProposals)))
      .filter((i) => !ql || i.id.toLowerCase().includes(ql) || (i.location_label ?? "").toLowerCase().includes(ql) || (i.fields?.location?.text ?? "").toLowerCase().includes(ql))
      .sort((a, b) => {
        const aa = needsAction(a, openProposals) ? 0 : 1;
        const bb = needsAction(b, openProposals) ? 0 : 1;
        if (aa !== bb) return aa - bb;
        const p = (PRANK[a.priority ?? ""] ?? 9) - (PRANK[b.priority ?? ""] ?? 9);
        return p || new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [incidents, filter, q, openProposals]);

  const counts = useMemo(
    () => ({
      action: incidents.filter((i) => ACTIVE_STATUSES.includes(i.status) && needsAction(i, openProposals)).length,
      active: incidents.filter((i) => ACTIVE_STATUSES.includes(i.status)).length,
      all: incidents.length,
    }),
    [incidents, openProposals],
  );

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-2.5">
        <div className="relative">
          <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search id, place, landmark  ( / )" className="h-8 pl-8 text-xs" />
        </div>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as QueueFilter)}>
          <TabsList className="grid h-8 w-full grid-cols-3">
            <TabsTrigger value="action" className="text-xs">
              Action {counts.action > 0 && <span className="ml-1 rounded-full bg-p1 px-1.5 text-[10px] font-semibold text-white tabular">{counts.action}</span>}
            </TabsTrigger>
            <TabsTrigger value="active" className="text-xs">
              Active <span className="ml-1 text-muted-foreground tabular">{counts.active}</span>
            </TabsTrigger>
            <TabsTrigger value="all" className="text-xs">
              All <span className="ml-1 text-muted-foreground tabular">{counts.all}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {list.length === 0 ? (
          <EmptyState
            title={filter === "action" ? "Nothing needs you right now" : "No incidents"}
            body={filter === "action" ? "New SOS reports, dispatch proposals and AI escalations appear here first." : "Run a demo scenario or open the public SOS page to create one."}
          />
        ) : (
          <ul className="divide-y divide-border" role="listbox" aria-label="Incident queue">
            {list.map((i) => {
              const act = ACTIVE_STATUSES.includes(i.status) ? needsAction(i, openProposals) : null;
              const age = (now - new Date(i.created_at).getTime()) / 1000;
              const slaBreach = !i.assigned_ambulance_id && ACTIVE_STATUSES.includes(i.status) && age > DISPATCH_SLA_S;
              return (
                <li key={i.id}>
                  <button
                    role="option"
                    aria-selected={i.id === selectedId}
                    onClick={() => onSelect(i.id)}
                    className={cn(
                      "relative w-full px-3 py-2.5 text-left transition-colors hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-none",
                      i.id === selectedId && "bg-accent",
                    )}
                  >
                    {i.id === selectedId && <span className="absolute inset-y-0 left-0 w-0.5 bg-primary" />}
                    <div className="flex items-center gap-2">
                      <PriorityBadge p={i.priority} />
                      <span className="font-mono text-[11px] text-muted-foreground">#{shortId(i.id)}</span>
                      <span className="flex items-center gap-0.5 text-muted-foreground">
                        {i.channels.slice(0, 3).map((c) => {
                          const I = CH_ICON[c] ?? Phone;
                          return <I key={c} className="size-3" aria-label={c} />;
                        })}
                      </span>
                      <span className={cn("ml-auto text-[11px] tabular", slaBreach ? "font-semibold text-p1" : "text-muted-foreground")} title={slaBreach ? "Over the 3-minute dispatch target (NAS 2026)" : "Time since report"}>
                        {ago(i.created_at, now)}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[13px] font-medium">{i.location_label ?? i.fields?.location?.text ?? (i.lat ? `${i.lat.toFixed(4)}, ${i.lng?.toFixed(4)}` : "Location unknown")}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <StatusPill status={i.status} />
                      {i.human_takeover && <span className="rounded-full bg-ok/15 px-1.5 py-0.5 text-[10px] font-medium text-ok">Operator on call</span>}
                      {act && (
                        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-p1/12 px-1.5 py-0.5 text-[10px] font-semibold text-p1">
                          <AlertTriangle className="size-3" /> {act}
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
}
