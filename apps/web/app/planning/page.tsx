"use client";

import { AlertTriangle, Calculator, CloudRain, Flame, Loader2, MapPinPlus, Moon, Sun, Target, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { GeoMap, type Blackspot } from "@/components/geo-map";
import { SimBadge, SourceTag } from "@/components/pr";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { api, type Ambulance, type Hospital, type Station } from "@/lib/api";
import { cn } from "@/lib/utils";

type Cond = "normal" | "night" | "rain";
interface CorridorStat {
  km: number;
  covered_km: number;
  worst_min: number;
  pct: number;
}
interface Coverage {
  threshold_min: number;
  condition: Cond;
  multiplier: number;
  corridor_km: number;
  corridor_covered_pct: number;
  crash_points: number;
  crash_points_covered_pct: number;
  by_corridor: Record<string, CorridorStat>;
  segments: GeoJSON.FeatureCollection | null;
  note: string;
}
interface Optimize {
  method: string;
  status: string;
  solve_s: number;
  candidates: number;
  crash_points: number;
  covered_before_pct: number;
  covered_after_pct: number;
  new_sites: { lat: number; lng: number; label: string | null; new_crash_points_covered: number }[];
}
interface WhatIf {
  delta_corridor_pct: number;
  delta_crash_pct: number;
  after: Coverage;
}
interface Ref {
  crashes: { series: { year: number; accidents: number; deaths: number; injuries: number | null; source: string }[]; share_deaths_on_nh_pct: { value: number }; share_overspeeding_pct: { value: number }; killed_without_helmet_pct: { value: number }; reported_zones: { name: string; source: string }[] };
  ems: { odisha_108_fleet: { operational: number; als: number; bls: number; as_of: string; source: string }; ganjam_fleet_estimate: { low: number; high: number }; odisha_108_contract_response_min: { value: number } };
  district: { population_2011: { value: number }; languages_first_2011: { value: Record<string, number> } };
}

async function geo<T>(path: string, body: unknown): Promise<T> {
  const d = await api<T & { detail?: unknown }>(`/planning/${path}`, { body, timeoutMs: 130000 });
  if (d && typeof d === "object" && "detail" in d) throw new Error(typeof d.detail === "string" ? d.detail : JSON.stringify(d.detail));
  return d;
}

function Stat({ v, l, sub, tag }: { v: React.ReactNode; l: string; sub?: string; tag?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-1">
        <div className="text-2xl font-semibold tabular">{v}</div>
        {tag}
      </div>
      <div className="text-xs">{l}</div>
      {sub && <div className="mt-0.5 text-[10.5px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

function PlanningWorkspace() {
  const [ambs, setAmbs] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [corridors, setCorridors] = useState<GeoJSON.FeatureCollection | null>(null);
  const [black, setBlack] = useState<Blackspot[]>([]);
  const [ref, setRef] = useState<Ref | null>(null);
  const [cond, setCond] = useState<Cond>("normal");
  const [threshold, setThreshold] = useState(20);
  const [cov, setCov] = useState<Coverage | null>(null);
  const [opt, setOpt] = useState<Optimize | null>(null);
  const [whatif, setWhatif] = useState<WhatIf | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [k, setK] = useState(3);

  const bases = useMemo(() => ambs.filter((a) => a.type !== "FIRST_RESPONDER").map((a) => ({ id: a.id, lat: a.base_lat, lng: a.base_lng, type: a.type })), [ambs]);

  useEffect(() => {
    void api<Ambulance[]>("/ambulances").then(setAmbs).catch((e) => setOffline((e as Error).message));
    void api<Hospital[]>("/hospitals").then(setHospitals).catch(() => {});
    void api<Station[]>("/stations").then(setStations).catch(() => {});
    void api<GeoJSON.FeatureCollection>("/layers/corridors").then(setCorridors).catch(() => {});
    void api<Ref>("/reference").then(setRef).catch(() => {});
    void geo<{ cells: Blackspot[] }>("blackspots", { cell_km: 1.5, top: 40 })
      .then((b) => setBlack(b.cells))
      .catch(() => {});
  }, []);

  const runCoverage = useCallback(async () => {
    if (!bases.length) return;
    setBusy("coverage");
    try {
      setCov(await geo<Coverage>("coverage", { bases: bases.filter((b) => !removed.includes(b.id)), threshold_min: threshold, condition: cond, include_segments: true }));
      setOffline(null);
    } catch (e) {
      setOffline(`Geo service unavailable: ${(e as Error).message}. Start it with "npm run dev:geo".`);
    } finally {
      setBusy(null);
    }
  }, [bases, threshold, cond, removed]);
  useEffect(() => {
    void runCoverage();
  }, [runCoverage]);

  const runOptimize = async () => {
    setBusy("optimize");
    setWhatif(null);
    try {
      const o = await geo<Optimize>("optimize", { existing: bases.filter((b) => !removed.includes(b.id)), new_sites: k, threshold_min: threshold, condition: cond });
      setOpt(o);
      toast.success(`Solved in ${o.solve_s}s: ${o.covered_before_pct}% → ${o.covered_after_pct}% of crash points in ${threshold} min`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const runWhatIf = async () => {
    if (!opt) return;
    setBusy("whatif");
    try {
      const w = await geo<WhatIf>("whatif", {
        bases,
        add: opt.new_sites.map((s, i) => ({ id: `new-${i}`, lat: s.lat, lng: s.lng, type: "ALS" })),
        remove: removed,
        threshold_min: threshold,
        condition: cond,
      });
      setWhatif(w);
      setCov(w.after);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const corrStats = cov ? Object.entries(cov.by_corridor).sort((a, b) => b[1].km - a[1].km) : [];
  const baseMarkers: Ambulance[] = ambs.filter((a) => a.type !== "FIRST_RESPONDER" && !removed.includes(a.id)).map((a) => ({ ...a, lat: a.base_lat, lng: a.base_lng, status: "available" }));
  const y24 = ref?.crashes.series.find((s) => s.year === 2024);

  return (
    <div className="ops grid h-full lg:grid-cols-[400px_minmax(0,1fr)]">
      <aside className="min-h-0 border-r border-border">
        <ScrollArea className="h-full">
          <div className="space-y-3 p-3">
            <div>
              <h1 className="text-base font-semibold">Can an ambulance reach every crash in time?</h1>
              <p className="text-xs text-muted-foreground">Road-network travel times on the real Ganjam OSM graph (6,380 junctions). Fleet bases are simulated; crash points are synthetic, calibrated to 2024.</p>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Condition</span>
                <ToggleGroup type="single" size="sm" variant="outline" value={cond} onValueChange={(v) => v && setCond(v as Cond)}>
                  <ToggleGroupItem value="normal" className="gap-1 text-xs">
                    <Sun className="size-3" /> Day
                  </ToggleGroupItem>
                  <ToggleGroupItem value="night" className="gap-1 text-xs">
                    <Moon className="size-3" /> Night
                  </ToggleGroupItem>
                  <ToggleGroupItem value="rain" className="gap-1 text-xs">
                    <CloudRain className="size-3" /> Monsoon
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Target</span>
                <ToggleGroup type="single" size="sm" variant="outline" value={String(threshold)} onValueChange={(v) => v && setThreshold(Number(v))}>
                  <ToggleGroupItem value="10" className="text-xs">
                    10 min · NHAI
                  </ToggleGroupItem>
                  <ToggleGroupItem value="20" className="text-xs">
                    20 · NAS
                  </ToggleGroupItem>
                  <ToggleGroupItem value="30" className="text-xs">
                    30 · 108
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>

            {offline && (
              <div className="rounded-xl border border-p2/50 bg-p2/5 p-3 text-xs">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-p2">
                  <AlertTriangle className="size-3.5" /> Geo service offline
                </div>
                <p className="text-muted-foreground">{offline}</p>
              </div>
            )}

            <Tabs defaultValue="coverage">
              <TabsList className="grid h-8 w-full grid-cols-3">
                <TabsTrigger value="coverage" className="text-xs">
                  Coverage
                </TabsTrigger>
                <TabsTrigger value="optimise" className="text-xs">
                  New bases
                </TabsTrigger>
                <TabsTrigger value="context" className="text-xs">
                  Ganjam data
                </TabsTrigger>
              </TabsList>

              <TabsContent value="coverage" className="space-y-3 pt-2">
                {cov ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <Stat v={`${cov.corridor_covered_pct}%`} l={`highway km within ${cov.threshold_min} min`} sub={`${cov.corridor_km} km of NH/SH`} tag={<SourceTag kind="osm" />} />
                      <Stat v={`${cov.crash_points_covered_pct}%`} l="crash points covered" sub={`${cov.crash_points} synthetic points`} tag={<SourceTag kind="synthetic" />} />
                    </div>
                    <div className="overflow-hidden rounded-xl border border-border bg-card">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/50 text-[10px] text-muted-foreground uppercase">
                          <tr>
                            <th className="px-3 py-1.5 text-left font-medium">Road</th>
                            <th className="text-right font-medium">km</th>
                            <th className="text-right font-medium">covered</th>
                            <th className="px-3 text-right font-medium">worst</th>
                          </tr>
                        </thead>
                        <tbody>
                          {corrStats.map(([r, s]) => (
                            <tr key={r} className="border-t border-border">
                              <td className="px-3 py-1.5 font-medium">{r}</td>
                              <td className="text-right tabular">{s.km}</td>
                              <td className={cn("text-right font-medium tabular", s.pct >= 90 ? "text-ok" : s.pct >= 70 ? "text-p2" : "text-p1")}>{s.pct}%</td>
                              <td className="px-3 text-right tabular">{s.worst_min} min</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">
                      Speed ×{cov.multiplier} ({cov.condition}). {cov.note}
                    </p>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" /> Computing coverage…
                  </div>
                )}
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-2 flex items-center justify-between text-xs font-medium">
                    Bases in the what-if <SimBadge />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {bases.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => setRemoved((r) => (r.includes(b.id) ? r.filter((x) => x !== b.id) : [...r, b.id]))}
                        className={cn("flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px]", removed.includes(b.id) ? "border-p1/50 text-p1 line-through" : "border-border text-muted-foreground hover:text-foreground")}
                        title={removed.includes(b.id) ? "Restore this base" : "Remove this base (what-if)"}
                      >
                        {removed.includes(b.id) && <Trash2 className="size-2.5" />}
                        {ambs.find((a) => a.id === b.id)?.callsign}
                      </button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="optimise" className="space-y-3 pt-2">
                <div className="space-y-2.5 rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Calculator className="size-4 text-muted-foreground" /> Maximal Covering Location (MCLP)
                  </div>
                  <p className="text-xs text-muted-foreground">Chooses new base sites that cover the most crash points within the target time. Exact integer program, solved with HiGHS.</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">New sites</span>
                    <ToggleGroup type="single" size="sm" variant="outline" value={String(k)} onValueChange={(v) => v && setK(Number(v))}>
                      {["1", "2", "3", "4", "5"].map((x) => (
                        <ToggleGroupItem key={x} value={x} className="w-8 text-xs">
                          {x}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </div>
                  <Button className="w-full" onClick={runOptimize} disabled={!!busy || !!offline}>
                    {busy === "optimize" ? <Loader2 className="size-4 animate-spin" /> : <MapPinPlus className="size-4" />} Find best {k} new base{k > 1 ? "s" : ""}
                  </Button>
                </div>
                {opt && (
                  <div className="space-y-2 rounded-xl border border-border bg-card p-3 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>
                        {opt.candidates} candidates · {opt.solve_s}s
                      </span>
                      <span className="font-medium text-ok">{opt.status}</span>
                    </div>
                    <div className="text-sm">
                      Crash points within {threshold} min: <b>{opt.covered_before_pct}%</b> → <b className="text-ok">{opt.covered_after_pct}%</b>
                    </div>
                    {opt.new_sites.map((s, i) => (
                      <div key={i} className="flex justify-between rounded-lg bg-muted px-2 py-1.5">
                        <span>
                          <b className="text-primary">+{i + 1}</b> {s.label ?? `${s.lat.toFixed(3)}, ${s.lng.toFixed(3)}`}
                        </span>
                        <span className="tabular">+{s.new_crash_points_covered} pts</span>
                      </div>
                    ))}
                    <Button variant="secondary" className="w-full" onClick={runWhatIf} disabled={!!busy}>
                      {busy === "whatif" ? <Loader2 className="size-4 animate-spin" /> : <Target className="size-4" />} Show coverage with these bases
                    </Button>
                    {whatif && (
                      <div className="rounded-lg border border-ok/40 bg-ok/10 px-2 py-1.5 text-ok">
                        Highway coverage {whatif.delta_corridor_pct >= 0 ? "+" : ""}
                        {whatif.delta_corridor_pct} pts · crash points {whatif.delta_crash_pct >= 0 ? "+" : ""}
                        {whatif.delta_crash_pct} pts
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="context" className="space-y-3 pt-2">
                {ref ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <Stat v={y24?.accidents ?? "—"} l="road crashes, 2024" sub={`${y24?.deaths ?? "—"} deaths`} tag={<SourceTag kind="real" />} />
                      <Stat v={`${ref.crashes.share_deaths_on_nh_pct.value}%`} l="of deaths on national highways" tag={<SourceTag kind="real" />} />
                      <Stat v={`${ref.crashes.killed_without_helmet_pct.value}%`} l="killed without a helmet" tag={<SourceTag kind="real" />} />
                      <Stat v={`${ref.crashes.share_overspeeding_pct.value}%`} l="crashes from over-speeding" tag={<SourceTag kind="real" />} />
                      <Stat v={ref.ems.odisha_108_fleet.operational} l="108 ambulances in Odisha" sub={`${ref.ems.odisha_108_fleet.als} ALS · ${ref.ems.odisha_108_fleet.bls} BLS (${ref.ems.odisha_108_fleet.as_of})`} tag={<SourceTag kind="real" />} />
                      <Stat v={`${ref.ems.ganjam_fleet_estimate.low}–${ref.ems.ganjam_fleet_estimate.high}`} l="Ganjam share (estimate)" sub="by population; no published split" />
                    </div>
                    <div className="rounded-xl border border-border bg-card p-3">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                        <Flame className="size-3.5 text-p1" /> Reported accident zones
                      </div>
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {ref.crashes.reported_zones.map((z) => (
                          <li key={z.name}>
                            • {z.name} <span className="opacity-60">— {z.source}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
                      Population {ref.district.population_2011.value.toLocaleString("en-IN")} (2011). First languages:{" "}
                      {Object.entries(ref.district.languages_first_2011.value)
                        .map(([l, p]) => `${l} ${p}%`)
                        .join(", ")}
                      . 108 contract response target: {ref.ems.odisha_108_contract_response_min.value} min.
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">Sources: OrissaPOST, OdishaBytes, Ommcom News, NHM Odisha, Census 2011 (see data/ganjam_reference.json).</p>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">Loading reference data…</p>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      </aside>
      <section className="relative min-h-0">
        <GeoMap
          ambulances={baseMarkers}
          hospitals={hospitals.filter((h) => h.trauma_level > 0)}
          stations={stations}
          corridors={corridors}
          coverage={cov?.segments ?? null}
          blackspots={black}
          newSites={opt?.new_sites ?? []}
          initialLayers={["coverage", "hospitals", "fleet", "blackspots"]}
        />
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-border bg-card/90 px-3 py-2 text-[10.5px] text-muted-foreground backdrop-blur">
          <div className="mb-1 font-medium text-foreground">Minutes from nearest base (road network)</div>
          <div className="flex items-center gap-2">
            {[
              ["≤10", "#009E73"],
              ["≤20", "#C9B800"],
              ["≤30", "#E69F00"],
              [">30", "#D55E00"],
            ].map(([l, c]) => (
              <span key={l} className="flex items-center gap-1">
                <span className="h-1 w-4 rounded" style={{ background: c }} /> {l}
              </span>
            ))}
            <span className="ml-2 flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border border-p1 bg-p1/30" /> crash cluster (synthetic)
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function PlanningPage() {
  return (
    <AppShell roles={["planner", "operator"]} area="ops" title="Readiness planning · NHAI PIU Berhampur (SIM)">
      {() => <PlanningWorkspace />}
    </AppShell>
  );
}
