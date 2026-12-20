"use client";

import { AlertTriangle, Calculator, CloudRain, Loader2, MapPinPlus, Moon, Sun, Target, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Map, { Layer, Marker, NavigationControl, Source } from "react-map-gl/maplibre";
import { toast } from "sonner";
import { TopNav } from "@/components/nav";
import { DARK_STYLE, GANJAM, mapLib } from "@/components/ops-map";
import { Badge, Button, Card, CardHeader, Segmented, SimBadge } from "@/components/ui";
import { api, type Ambulance, type Hospital } from "@/lib/api";
import { cn } from "@/lib/utils";

type Cond = "normal" | "night" | "rain";
interface CorridorStat { km: number; covered_km: number; worst_min: number; pct: number }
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
interface WhatIf { delta_corridor_pct: number; delta_crash_pct: number; after: Coverage }

async function geo<T>(path: string, body: unknown): Promise<T> {
  const d = await api<T & { detail?: unknown }>(`/planning/${path}`, { body, timeoutMs: 130000 });
  if (d && typeof d === "object" && "detail" in d) throw new Error(typeof d.detail === "string" ? d.detail : JSON.stringify(d.detail));
  return d;
}

export default function PlanningClient() {
  const [ambs, setAmbs] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [cond, setCond] = useState<Cond>("normal");
  const [threshold, setThreshold] = useState(20);
  const [cov, setCov] = useState<Coverage | null>(null);
  const [opt, setOpt] = useState<Optimize | null>(null);
  const [whatif, setWhatif] = useState<WhatIf | null>(null);
  const [corridors, setCorridors] = useState<GeoJSON.FeatureCollection | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [k, setK] = useState(3);

  const bases = useMemo(
    () => ambs.filter((a) => a.type !== "FIRST_RESPONDER").map((a) => ({ id: a.id, lat: a.base_lat, lng: a.base_lng, type: a.type })),
    [ambs],
  );

  useEffect(() => {
    void api<Ambulance[]>("/ambulances").then(setAmbs).catch(() => setOffline("API offline — start services/api"));
    void api<Hospital[]>("/hospitals").then(setHospitals).catch(() => {});
    void geo<GeoJSON.FeatureCollection>("corridors", {}).then(setCorridors).catch(() => {});
  }, []);

  const runCoverage = useCallback(async () => {
    if (!bases.length) return;
    setBusy("coverage");
    try {
      setCov(await geo<Coverage>("coverage", { bases: bases.filter((b) => !removed.includes(b.id)), threshold_min: threshold, condition: cond, include_segments: true }));
      setOffline(null);
    } catch (e) {
      setOffline(`Geo service unavailable: ${(e as Error).message}. Start it with \`npm run dev:geo\` (needs the OSM road graph).`);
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
      toast.success(`MCLP solved in ${o.solve_s}s: ${o.covered_before_pct}% → ${o.covered_after_pct}% of crash points`);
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

  const segs = cov?.segments ?? null;
  const corrStats = cov ? Object.entries(cov.by_corridor).sort((a, b) => b[1].km - a[1].km) : [];

  return (
    <div className="dark flex h-screen flex-col bg-background text-foreground">
      <TopNav dark />
      <div className="flex min-h-0 flex-1">
        <aside className="w-[380px] shrink-0 space-y-3 overflow-y-auto border-r border-border p-3">
          <div>
            <h1 className="text-lg font-semibold">Readiness planning</h1>
            <p className="text-xs text-muted-foreground">Rakesh Das · NHAI PIU Berhampur (SIM) — how much of Ganjam&apos;s highways can an ambulance reach in time, and where should the next base go?</p>
          </div>

          <Card className="space-y-3 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Condition</span>
              <Segmented
                value={cond}
                onChange={setCond}
                options={[
                  { value: "normal", label: <span className="flex items-center gap-1"><Sun size={12} />Day</span> },
                  { value: "night", label: <span className="flex items-center gap-1"><Moon size={12} />Night</span> },
                  { value: "rain", label: <span className="flex items-center gap-1"><CloudRain size={12} />Rain</span> },
                ]}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Response target</span>
              <Segmented value={String(threshold) as "10" | "20" | "30"} onChange={(v) => setThreshold(Number(v))} options={[{ value: "10", label: "10 min (NHAI)" }, { value: "20", label: "20 min (NAS)" }, { value: "30", label: "30 min" }]} />
            </div>
          </Card>

          {offline && (
            <Card className="border-p2/50 p-3 text-xs">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-p2">
                <AlertTriangle size={14} /> Geo service offline
              </div>
              <p className="text-muted-foreground">{offline}</p>
            </Card>
          )}

          {cov && (
            <Card>
              <CardHeader title="Coverage by road network time" icon={<Target size={13} />} right={busy === "coverage" && <Loader2 size={13} className="animate-spin" />} />
              <div className="grid grid-cols-2 gap-2 px-3 pb-3">
                <Stat v={`${cov.corridor_covered_pct}%`} l={`corridor km within ${cov.threshold_min} min`} sub={`${cov.corridor_km} km of NH/SH`} />
                <Stat v={`${cov.crash_points_covered_pct}%`} l="crash points covered" sub={`${cov.crash_points} synthetic points`} sim />
              </div>
              <div className="px-3 pb-3 text-[10px] text-muted-foreground">
                Speed multiplier ×{cov.multiplier} ({cov.condition}). {cov.note}
              </div>
            </Card>
          )}

          {corrStats.length > 0 && (
            <Card>
              <CardHeader title="Corridors" />
              <table className="w-full text-xs">
                <thead className="text-[10px] text-muted-foreground uppercase">
                  <tr>
                    <th className="px-3 py-1 text-left font-medium">Road</th>
                    <th className="text-right font-medium">km</th>
                    <th className="text-right font-medium">covered</th>
                    <th className="px-3 text-right font-medium">worst</th>
                  </tr>
                </thead>
                <tbody>
                  {corrStats.map(([ref, s]) => (
                    <tr key={ref} className="border-t border-border">
                      <td className="px-3 py-1.5 font-medium">{ref}</td>
                      <td className="text-right tabular">{s.km}</td>
                      <td className="text-right tabular">
                        <span className={cn(s.pct >= 90 ? "text-ok" : s.pct >= 70 ? "text-p2" : "text-p1")}>{s.pct}%</span>
                      </td>
                      <td className="px-3 text-right tabular">{s.worst_min} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          <Card>
            <CardHeader title="Optimise new bases (MCLP)" icon={<Calculator size={13} />} />
            <div className="space-y-2 px-3 pb-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">New sites</span>
                <Segmented value={String(k) as "1" | "2" | "3" | "4"} onChange={(v) => setK(Number(v))} options={["1", "2", "3", "4"].map((x) => ({ value: x as "1", label: x }))} />
              </div>
              <Button className="w-full" onClick={runOptimize} disabled={!!busy || !!offline}>
                {busy === "optimize" ? <Loader2 size={14} className="animate-spin" /> : <MapPinPlus size={14} />} Find best {k} new base{k > 1 ? "s" : ""}
              </Button>
              {opt && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{opt.method}</span>
                    <Badge tone="ok">{opt.status}</Badge>
                  </div>
                  <div className="text-sm">
                    Crash points within {threshold} min: <b>{opt.covered_before_pct}%</b> → <b className="text-ok">{opt.covered_after_pct}%</b>
                  </div>
                  {opt.new_sites.map((s, i) => (
                    <div key={i} className="flex justify-between rounded bg-muted px-2 py-1">
                      <span>
                        <b className="text-brand">#{i + 1}</b> {s.label ?? `${s.lat.toFixed(3)}, ${s.lng.toFixed(3)}`}
                      </span>
                      <span className="tabular">+{s.new_crash_points_covered}</span>
                    </div>
                  ))}
                  <Button variant="teal" className="w-full" onClick={runWhatIf} disabled={!!busy}>
                    {busy === "whatif" ? <Loader2 size={14} className="animate-spin" /> : null} What-if: add these bases
                  </Button>
                  {whatif && (
                    <div className="rounded border border-ok/40 bg-ok/10 px-2 py-1.5 text-ok">
                      Corridor coverage {whatif.delta_corridor_pct >= 0 ? "+" : ""}
                      {whatif.delta_corridor_pct} pts · crash points {whatif.delta_crash_pct >= 0 ? "+" : ""}
                      {whatif.delta_crash_pct} pts
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Existing bases (click to remove in what-if)" right={<SimBadge />} />
            <div className="flex flex-wrap gap-1 px-3 pb-3">
              {bases.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setRemoved((r) => (r.includes(b.id) ? r.filter((x) => x !== b.id) : [...r, b.id]))}
                  className={cn("flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px]", removed.includes(b.id) ? "border-p1/50 text-p1 line-through" : "border-border text-muted-foreground hover:text-foreground")}
                >
                  {removed.includes(b.id) && <Trash2 size={10} />}
                  {ambs.find((a) => a.id === b.id)?.callsign}
                </button>
              ))}
            </div>
          </Card>
        </aside>

        <section className="relative flex-1">
          <Map mapLib={mapLib()} initialViewState={GANJAM} mapStyle={DARK_STYLE} style={{ width: "100%", height: "100%" }} attributionControl={{ compact: true }}>
            <NavigationControl position="bottom-right" showCompass={false} />
            {corridors && (
              <Source id="corr" type="geojson" data={corridors}>
                <Layer id="corr-line" type="line" paint={{ "line-color": "#FF6B35", "line-width": 1, "line-opacity": 0.35, "line-dasharray": [2, 2] }} />
              </Source>
            )}
            {segs && (
              <Source id="segs" type="geojson" data={segs}>
                <Layer
                  id="segs-line"
                  type="line"
                  layout={{ "line-cap": "round", "line-join": "round" }}
                  paint={{
                    "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 12, 5],
                    "line-color": ["case", ["==", ["get", "minutes"], null], "#6b7280", ["step", ["get", "minutes"], "#009E73", 10, "#F0E442", 20, "#E69F00", 30, "#D55E00"]],
                  }}
                />
              </Source>
            )}
            {hospitals
              .filter((h) => h.trauma_level > 0)
              .map((h) => (
                <Marker key={h.id} longitude={h.lng} latitude={h.lat}>
                  <div title={`${h.name} · trauma L${h.trauma_level} (SIM)`} className="flex h-4 w-4 items-center justify-center rounded-sm border border-white bg-[#12151c] text-[9px] font-bold text-white">
                    H
                  </div>
                </Marker>
              ))}
            {bases.map((b) => (
              <Marker key={b.id} longitude={b.lng} latitude={b.lat}>
                <div className={cn("h-3 w-3 rounded-full border-2", removed.includes(b.id) ? "border-p1 bg-transparent" : "border-teal bg-teal/60")} />
              </Marker>
            ))}
            {opt?.new_sites.map((s, i) => (
              <Marker key={i} longitude={s.lng} latitude={s.lat}>
                <div className="relative flex h-7 w-7 items-center justify-center">
                  <span className="pulse-ring absolute inset-0 rounded-full bg-brand" />
                  <div className="relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand text-[11px] font-bold text-white">{i + 1}</div>
                </div>
              </Marker>
            ))}
          </Map>
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-border bg-card/90 px-3 py-2 text-[10px] text-muted-foreground backdrop-blur">
            <div className="mb-1 font-medium text-foreground">Minutes from nearest base</div>
            <div className="flex items-center gap-2">
              {[
                ["≤10", "#009E73"],
                ["≤20", "#F0E442"],
                ["≤30", "#E69F00"],
                [">30", "#D55E00"],
              ].map(([l, c]) => (
                <span key={l} className="flex items-center gap-1">
                  <span className="h-1 w-4 rounded" style={{ background: c }} />
                  {l}
                </span>
              ))}
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-teal" />base (SIM)</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-brand" />proposed</span>
            </div>
            <div className="mt-1">Roads © OpenStreetMap (ODbL) · travel time = free-flow × condition multiplier</div>
          </div>
          {busy && (
            <div className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs shadow-lg">
              <Loader2 size={13} className="animate-spin" /> Computing {busy}…
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ v, l, sub, sim }: { v: string; l: string; sub?: string; sim?: boolean }) {
  return (
    <div className="rounded-lg bg-muted p-2.5">
      <div className="font-mono text-2xl font-semibold tabular">{v}</div>
      <div className="text-[11px] leading-tight">{l}</div>
      {sub && <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">{sub} {sim && <SimBadge />}</div>}
    </div>
  );
}
