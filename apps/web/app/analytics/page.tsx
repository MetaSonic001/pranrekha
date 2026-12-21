"use client";

import { CheckCircle2, Clock, Info, Loader2, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/app-shell";
import { PriorityBadge, SourceTag } from "@/components/pr";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { api, type Priority } from "@/lib/api";
import { CHANNEL_LABEL, dur, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Metric {
  n: number;
  median: number | null;
  p90: number | null;
  within_target_pct: number | null;
}
interface PerIncident {
  id: string;
  priority: Priority | null;
  status: string;
  channels: string[];
  is_demo: boolean;
  created: string;
  dispatch_s: number | null;
  scene_s: number | null;
  hospital_confirm_s: number | null;
  handover_s: number | null;
  trauma_capable_first: boolean | null;
  req_total: number;
  req_timed_out: number;
}
interface Analytics {
  window_days: number;
  incidents: number;
  benchmarks: Record<"dispatch_s" | "scene_s" | "hospital_confirm_s", { target: number; source: string }>;
  dispatch: Metric;
  scene: Metric;
  hospital_confirm: Metric;
  trauma_capable_first_pct: number | null;
  hospital_contacts_confirmed_pct: number | null;
  hospital_timeouts: number;
  channels: Record<string, number>;
  by_priority: Record<string, number>;
  per_incident: PerIncident[];
  note: string;
}

function MetricTile({ title, m, target, source }: { title: string; m: Metric; target: number; source: string }) {
  const good = m.median != null && m.median <= target;
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" /> {title}
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular">{dur(m.median)}</span>
        <span className="text-xs text-muted-foreground">median</span>
      </div>
      <div className="mt-1 text-xs text-muted-foreground">
        p90 {dur(m.p90)} · n={m.n}
      </div>
      <div className={cn("mt-3 flex items-center gap-1.5 text-xs font-medium", m.n === 0 ? "text-muted-foreground" : good ? "text-ok" : "text-p1")}>
        {m.n === 0 ? <Info className="size-3.5" /> : good ? <CheckCircle2 className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
        {m.n === 0 ? "No data yet" : `${m.within_target_pct}% within ${dur(target)} target`}
      </div>
      <div className="mt-1 text-[10.5px] text-muted-foreground">{source}</div>
    </div>
  );
}

const cfg = { v: { label: "Seconds", color: "var(--chart-1)" } } satisfies ChartConfig;
const chCfg = { n: { label: "Incidents", color: "var(--chart-1)" } } satisfies ChartConfig;

function AnalyticsWorkspace() {
  const [days, setDays] = useState("30");
  const [a, setA] = useState<Analytics | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setA(null);
    api<Analytics>(`/analytics?days=${days}`)
      .then(setA)
      .catch((e) => setErr((e as Error).message));
  }, [days]);

  const dispatchSeries = useMemo(
    () =>
      (a?.per_incident ?? [])
        .filter((p) => p.dispatch_s != null)
        .slice(0, 30)
        .reverse()
        .map((p) => ({ id: `#${shortId(p.id)}`, v: Math.round(p.dispatch_s!) })),
    [a],
  );
  const channelSeries = useMemo(
    () =>
      Object.entries(a?.channels ?? {})
        .sort((x, y) => y[1] - x[1])
        .map(([c, n]) => ({ c: CHANNEL_LABEL[c] ?? c, n })),
    [a],
  );

  return (
    <ScrollArea className="h-full">
      <div className="ops mx-auto max-w-7xl space-y-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <h1 className="text-lg font-semibold">Crash-to-care intervals</h1>
            <p className="text-xs text-muted-foreground">Measured from the append-only event log, never typed in by hand. Compared with National Ambulance Services 2026 benchmarks.</p>
          </div>
          <ToggleGroup type="single" variant="outline" size="sm" value={days} onValueChange={(v) => v && setDays(v)} className="ml-auto">
            {["1", "7", "30", "90"].map((d) => (
              <ToggleGroupItem key={d} value={d} className="text-xs">
                {d === "1" ? "24 h" : `${d} days`}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        {err && <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{err}</div>}
        {!a ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading…
          </div>
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-3">
              <MetricTile title="SOS → 108 acknowledged" m={a.dispatch} target={a.benchmarks.dispatch_s.target} source={a.benchmarks.dispatch_s.source} />
              <MetricTile title="SOS → crew with patient" m={a.scene} target={a.benchmarks.scene_s.target} source={a.benchmarks.scene_s.source} />
              <MetricTile title="SOS → hospital said yes" m={a.hospital_confirm} target={a.benchmarks.hospital_confirm_s.target} source={a.benchmarks.hospital_confirm_s.source} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [a.incidents, "incidents in window"],
                [a.trauma_capable_first_pct != null ? `${a.trauma_capable_first_pct}%` : "—", "P1/P2 sent first to a trauma-capable hospital"],
                [a.hospital_contacts_confirmed_pct != null ? `${a.hospital_contacts_confirmed_pct}%` : "—", "hospital requests answered (yes or no)"],
                [a.hospital_timeouts, "hospital requests timed out → escalated"],
              ].map(([v, l]) => (
                <div key={String(l)} className="rounded-xl border border-border bg-card p-4">
                  <div className="text-2xl font-semibold tabular">{v}</div>
                  <div className="text-xs text-muted-foreground">{l}</div>
                </div>
              ))}
            </div>
            <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="mb-1 text-sm font-medium">Time to 108 acknowledgement, per incident</div>
                <div className="mb-3 text-xs text-muted-foreground">Dashed line: 3-minute NAS dispatch target. Demo incidents run on compressed time.</div>
                {dispatchSeries.length ? (
                  <ChartContainer config={cfg} className="h-56 w-full">
                    <BarChart data={dispatchSeries} margin={{ left: 0, right: 8, top: 8 }} barCategoryGap={2}>
                      <CartesianGrid vertical={false} strokeOpacity={0.4} />
                      <XAxis dataKey="id" tickLine={false} axisLine={false} fontSize={10} interval="preserveStartEnd" />
                      <YAxis tickLine={false} axisLine={false} fontSize={10} width={40} domain={[0, (m: number) => Math.ceil(Math.max(m, a.benchmarks.dispatch_s.target * 1.25) / 60) * 60]} tickFormatter={(v: number) => `${Math.round(v / 60)}m`} />
                      <ReferenceLine y={a.benchmarks.dispatch_s.target} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "3 min target", position: "insideTopRight", fontSize: 10, fill: "var(--muted-foreground)" }} />
                      <ChartTooltip cursor={{ fillOpacity: 0.08 }} content={<ChartTooltipContent formatter={(v) => `${dur(Number(v))} to acknowledgement`} />} />
                      <Bar dataKey="v" fill="var(--color-v)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <p className="py-10 text-center text-sm text-muted-foreground">No dispatched incidents in this window yet.</p>
                )}
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="mb-1 text-sm font-medium">How reports arrived</div>
                <div className="mb-3 text-xs text-muted-foreground">One incident can arrive through several channels and is merged, not duplicated.</div>
                {channelSeries.length ? (
                  <ChartContainer config={chCfg} className="h-56 w-full">
                    <BarChart data={channelSeries} layout="vertical" margin={{ left: 8, right: 16 }} barCategoryGap={4}>
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis type="category" dataKey="c" tickLine={false} axisLine={false} fontSize={11} width={84} />
                      <ChartTooltip cursor={{ fillOpacity: 0.08 }} content={<ChartTooltipContent />} />
                      <Bar dataKey="n" fill="var(--color-n)" radius={[0, 4, 4, 0]} maxBarSize={18} label={{ position: "right", fontSize: 11, fill: "var(--foreground)" }} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <p className="py-10 text-center text-sm text-muted-foreground">No data.</p>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center gap-2 px-4 pt-3 pb-2 text-sm font-medium">
                Every incident <span className="text-xs font-normal text-muted-foreground">(table view of the charts)</span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Incident</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Channels</TableHead>
                    <TableHead className="text-right">To dispatch ack</TableHead>
                    <TableHead className="text-right">To scene</TableHead>
                    <TableHead className="text-right">To hospital yes</TableHead>
                    <TableHead className="text-right">To handover</TableHead>
                    <TableHead>Right hospital first</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {a.per_incident.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">
                        #{shortId(p.id)} {p.is_demo && <SourceTag kind="sim" className="ml-1" />}
                      </TableCell>
                      <TableCell>
                        <PriorityBadge p={p.priority} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.channels.map((c) => CHANNEL_LABEL[c] ?? c).join(", ")}</TableCell>
                      <TableCell className={cn("text-right tabular", p.dispatch_s != null && p.dispatch_s > a.benchmarks.dispatch_s.target && "text-p1")}>{dur(p.dispatch_s)}</TableCell>
                      <TableCell className="text-right tabular">{dur(p.scene_s)}</TableCell>
                      <TableCell className="text-right tabular">{dur(p.hospital_confirm_s)}</TableCell>
                      <TableCell className="text-right tabular">{dur(p.handover_s)}</TableCell>
                      <TableCell className="text-xs">{p.trauma_capable_first == null ? "—" : p.trauma_capable_first ? "Yes" : "No"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {a.per_incident.length === 0 && <p className="p-4 text-sm text-muted-foreground">No incidents in this window.</p>}
            </div>
            <p className="text-[11px] text-muted-foreground">{a.note}</p>
          </>
        )}
      </div>
    </ScrollArea>
  );
}

export default function AnalyticsPage() {
  return (
    <AppShell roles={["planner", "operator"]} area="ops" title="Analytics">
      {() => <AnalyticsWorkspace />}
    </AppShell>
  );
}
