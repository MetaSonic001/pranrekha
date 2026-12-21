"use client";

import { Layers } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Map, { Layer, Marker, NavigationControl, Popup, Source, type MapRef } from "react-map-gl/maplibre";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import type { Ambulance, Hospital, Incident, Station, Track } from "@/lib/api";
import { PRIORITY } from "@/lib/format";
import { useHtmlTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const DARK_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
export const LIGHT_STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
export const GANJAM = { longitude: 84.72, latitude: 19.6, zoom: 8.6 };

/** MapLibre v6 spawns a module worker; under Turbopack we serve it from /public (copied by `npm run assets`). */
let lib: Promise<typeof import("maplibre-gl")> | null = null;
export function mapLib() {
  if (!lib)
    lib = import("maplibre-gl").then((m) => {
      m.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      return m;
    });
  return lib;
}

export const AMB_COLOR: Record<Ambulance["type"], string> = { ALS: "#14B8A6", BLS: "#56B4E9", NHAI_1033: "#CC79A7", FIRST_RESPONDER: "#C9B800" };
const CORRIDOR_COLOR: Record<string, string> = { NH16: "#0072B2", NH59: "#FF6B35", NH326: "#E69F00", SH17: "#E69F00", NH157: "#CC79A7", NH516A: "#56B4E9" };

export interface Blackspot {
  lat: number;
  lng: number;
  crashes: number;
  share_pct: number;
  near: string | null;
}

export type LayerKey = "corridors" | "hospitals" | "stations" | "fleet" | "blackspots" | "coverage";

export function GeoMap({
  incidents = [],
  ambulances = [],
  hospitals = [],
  tracks = [],
  stations = [],
  corridors,
  blackspots = [],
  coverage,
  newSites = [],
  selectedId,
  onSelect,
  focus,
  highlightHospitals,
  initialLayers = ["corridors", "hospitals", "fleet"],
  showLayerControl = true,
  className,
  scene,
}: {
  incidents?: Incident[];
  ambulances?: Ambulance[];
  hospitals?: Hospital[];
  tracks?: Track[];
  stations?: Station[];
  corridors?: GeoJSON.FeatureCollection | null;
  blackspots?: Blackspot[];
  coverage?: GeoJSON.FeatureCollection | null;
  newSites?: { lat: number; lng: number; label?: string | null }[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  focus?: { lat: number; lng: number; zoom?: number } | null;
  highlightHospitals?: Record<string, string>;
  initialLayers?: LayerKey[];
  showLayerControl?: boolean;
  className?: string;
  scene?: { lat: number; lng: number } | null;
}) {
  const ref = useRef<MapRef>(null);
  const theme = useHtmlTheme();
  const dark = theme === "dark";
  const [layers, setLayers] = useState<Set<LayerKey>>(new Set(initialLayers));
  const [popup, setPopup] = useState<{ lat: number; lng: number; node: React.ReactNode } | null>(null);
  const on = (k: LayerKey) => layers.has(k);

  useEffect(() => {
    if (focus && ref.current) ref.current.flyTo({ center: [focus.lng, focus.lat], zoom: focus.zoom ?? Math.max(ref.current.getZoom(), 10.5), duration: 1100 });
  }, [focus?.lat, focus?.lng, focus?.zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  const hospGeo = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: hospitals.map((h) => ({
        type: "Feature" as const,
        properties: { id: h.id, name: h.name, trauma: h.trauma_level, status: highlightHospitals?.[h.id] ?? "", accepting: h.accepting ? 1 : 0, sim: h.is_simulated ? 1 : 0 },
        geometry: { type: "Point" as const, coordinates: [h.lng, h.lat] },
      })),
    }),
    [hospitals, highlightHospitals],
  );
  const stationGeo = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: stations.map((s) => ({ type: "Feature" as const, properties: { name: s.name, kind: s.kind }, geometry: { type: "Point" as const, coordinates: [s.lng, s.lat] } })),
    }),
    [stations],
  );
  const trackGeo = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: tracks.map((t) => ({
        type: "Feature" as const,
        properties: { leg: t.leg, sel: t.incident_id === selectedId ? 1 : 0 },
        geometry: { type: "LineString" as const, coordinates: t.coords },
      })),
    }),
    [tracks, selectedId],
  );
  const corridorGeo = useMemo(() => {
    if (!corridors) return null;
    return {
      ...corridors,
      features: corridors.features.map((f) => ({ ...f, properties: { ...f.properties, color: CORRIDOR_COLOR[String(f.properties?.ref)] ?? "#8b93a5" } })),
    };
  }, [corridors]);
  const blackGeo = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: blackspots.map((b) => ({ type: "Feature" as const, properties: { n: b.crashes, near: b.near ?? "", share: b.share_pct }, geometry: { type: "Point" as const, coordinates: [b.lng, b.lat] } })),
    }),
    [blackspots],
  );

  const halo = dark ? "#0b0f17" : "#ffffff";
  const toggleable: { k: LayerKey; label: string; hint: string; available: boolean }[] = [
    { k: "corridors", label: "Highway corridors", hint: "NH-16, NH-59, NH-326/SH-17 (OSM)", available: !!corridors },
    { k: "hospitals", label: "Hospitals", hint: "Trauma-capable highlighted", available: hospitals.length > 0 },
    { k: "fleet", label: "Ambulances & 1033", hint: "Live positions (SIM)", available: ambulances.length > 0 },
    { k: "stations", label: "Police & fire", hint: "Real OSM stations", available: stations.length > 0 },
    { k: "blackspots", label: "Crash clusters", hint: "Synthetic, calibrated to 2024", available: blackspots.length > 0 },
    { k: "coverage", label: "Response-time coverage", hint: "Road segments by minutes", available: !!coverage },
  ];

  return (
    <div className={cn("relative h-full w-full", className)}>
      <Map
        ref={ref}
        mapLib={mapLib()}
        initialViewState={GANJAM}
        mapStyle={dark ? DARK_STYLE : LIGHT_STYLE}
        style={{ width: "100%", height: "100%" }}
        attributionControl={{ compact: true }}
        interactiveLayerIds={["hosp", "station", "black"]}
        onClick={(e) => {
          const f = e.features?.[0];
          if (!f?.properties) return setPopup(null);
          const p = f.properties as Record<string, string | number>;
          const node =
            f.layer.id === "hosp" ? (
              <div>
                <div className="font-medium">{p.name}</div>
                <div className="text-[11px] opacity-70">
                  {Number(p.trauma) ? `Trauma level ${p.trauma}` : "Stabilise-only / capability unknown"} · {Number(p.sim) ? "capability SIM" : "OSM"}
                </div>
              </div>
            ) : f.layer.id === "station" ? (
              <div>
                <div className="font-medium">{p.name}</div>
                <div className="text-[11px] opacity-70">{p.kind === "fire" ? "Fire station" : "Police station"} · OpenStreetMap</div>
              </div>
            ) : (
              <div>
                <div className="font-medium">{p.n} crashes in cluster</div>
                <div className="text-[11px] opacity-70">
                  near {p.near || "—"} · {p.share}% of district · synthetic
                </div>
              </div>
            );
          setPopup({ lat: e.lngLat.lat, lng: e.lngLat.lng, node });
        }}
      >
        <NavigationControl position="bottom-right" showCompass={false} />

        {coverage && on("coverage") && (
          <Source id="coverage" type="geojson" data={coverage}>
            <Layer
              id="coverage-line"
              type="line"
              paint={{
                "line-color": ["step", ["coalesce", ["get", "minutes"], 999], "#009E73", 10.01, "#C9B800", 20.01, "#E69F00", 30.01, "#D55E00"],
                "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.5, 12, 4],
                "line-opacity": 0.9,
              }}
              layout={{ "line-cap": "round" }}
            />
          </Source>
        )}
        {corridorGeo && on("corridors") && (
          <Source id="corridors" type="geojson" data={corridorGeo}>
            <Layer id="corridor-casing" type="line" paint={{ "line-color": halo, "line-width": 5, "line-opacity": 0.6 }} layout={{ "line-cap": "round" }} />
            <Layer id="corridor" type="line" paint={{ "line-color": ["get", "color"], "line-width": 2.2, "line-opacity": 0.85 }} layout={{ "line-cap": "round" }} />
          </Source>
        )}
        {blackspots.length > 0 && on("blackspots") && (
          <Source id="blackspots" type="geojson" data={blackGeo}>
            <Layer
              id="black-heat"
              type="heatmap"
              paint={{
                "heatmap-weight": ["interpolate", ["linear"], ["get", "n"], 1, 0.2, 30, 1],
                "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 8, 18, 12, 40],
                "heatmap-opacity": 0.55,
                "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)", 0.3, "#E69F00", 0.7, "#D55E00", 1, "#9b2c00"],
              }}
            />
            <Layer
              id="black"
              type="circle"
              paint={{
                "circle-radius": ["interpolate", ["linear"], ["get", "n"], 1, 4, 40, 13],
                "circle-color": "#D55E00",
                "circle-opacity": 0.25,
                "circle-stroke-color": "#D55E00",
                "circle-stroke-width": 1.5,
              }}
            />
          </Source>
        )}
        <Source id="tracks" type="geojson" data={trackGeo}>
          <Layer id="track-casing" type="line" paint={{ "line-color": halo, "line-width": 7, "line-opacity": 0.7 }} layout={{ "line-cap": "round", "line-join": "round" }} />
          <Layer
            id="track"
            type="line"
            paint={{
              "line-color": ["match", ["get", "leg"], "to_hospital", "#14B8A6", "#FF6B35"],
              "line-width": ["case", ["==", ["get", "sel"], 1], 4.5, 2.5],
              "line-opacity": ["case", ["==", ["get", "sel"], 1], 1, 0.55],
            }}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
        </Source>
        {on("hospitals") && (
          <Source id="hospitals" type="geojson" data={hospGeo}>
            <Layer
              id="hosp"
              type="circle"
              paint={{
                "circle-radius": ["match", ["get", "trauma"], 1, 8, 2, 7, 3, 5.5, 3.5],
                "circle-color": [
                  "match",
                  ["get", "status"],
                  "accepted", "#009E73",
                  "sent", "#FF6B35",
                  "acknowledged", "#E69F00",
                  "declined", "#CC79A7",
                  "timed_out", "#CC79A7",
                  dark ? "#e7e9ee" : "#334155",
                ],
                "circle-stroke-color": halo,
                "circle-stroke-width": 1.5,
                "circle-opacity": ["case", ["==", ["get", "trauma"], 0], 0.4, ["==", ["get", "accepting"], 0], 0.5, 0.95],
              }}
            />
            <Layer
              id="hosp-label"
              type="symbol"
              minzoom={10}
              filter={[">", ["get", "trauma"], 0]}
              layout={{ "text-field": ["get", "name"], "text-size": 10.5, "text-offset": [0, 1.2], "text-anchor": "top", "text-max-width": 12 }}
              paint={{ "text-color": dark ? "#a3abbd" : "#334155", "text-halo-color": halo, "text-halo-width": 1.2 }}
            />
          </Source>
        )}
        {stations.length > 0 && on("stations") && (
          <Source id="stations" type="geojson" data={stationGeo}>
            <Layer
              id="station"
              type="circle"
              paint={{
                "circle-radius": 5,
                "circle-color": ["match", ["get", "kind"], "fire", "#D55E00", "#0072B2"],
                "circle-stroke-color": halo,
                "circle-stroke-width": 2,
              }}
            />
          </Source>
        )}

        {on("fleet") &&
          ambulances.map((a) => (
            <Marker key={a.id} longitude={a.lng} latitude={a.lat} anchor="center">
              <div
                title={`${a.callsign} · ${a.type} · ${a.status} (SIM)`}
                className="flex items-center justify-center border text-[8px] font-bold shadow-md transition-transform"
                style={{
                  width: a.type === "FIRST_RESPONDER" ? 12 : 19,
                  height: a.type === "FIRST_RESPONDER" ? 12 : 19,
                  background: a.status === "busy" ? AMB_COLOR[a.type] : dark ? "#111723" : "#fff",
                  borderColor: AMB_COLOR[a.type],
                  color: a.status === "busy" ? "#0b0f17" : AMB_COLOR[a.type],
                  borderRadius: a.type === "FIRST_RESPONDER" ? 999 : 5,
                  borderWidth: 1.5,
                }}
              >
                {a.type === "FIRST_RESPONDER" ? "" : a.type === "NHAI_1033" ? "N" : a.type[0]}
              </div>
            </Marker>
          ))}

        {newSites.map((s, i) => (
          <Marker key={`ns-${i}`} longitude={s.lng} latitude={s.lat} anchor="bottom">
            <div className="flex flex-col items-center" title={s.label ?? "Proposed base"}>
              <div className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground shadow">+{i + 1}</div>
              <div className="h-2 w-0.5 bg-primary" />
            </div>
          </Marker>
        ))}

        {scene && (
          <Marker longitude={scene.lng} latitude={scene.lat} anchor="center">
            <div className="relative flex h-9 w-9 items-center justify-center">
              <span className="pulse-ring absolute inset-0 rounded-full bg-p1" />
              <span className="relative h-4 w-4 rotate-45 rounded-[3px] border-2 border-white bg-p1" />
            </div>
          </Marker>
        )}

        {incidents
          .filter((i) => i.lat != null && i.lng != null)
          .map((i) => {
            const c = i.priority ? PRIORITY[i.priority].hex : "#8b93a5";
            const sel = i.id === selectedId;
            const live = !["handed_over", "closed", "cancelled"].includes(i.status);
            return (
              <Marker
                key={i.id}
                longitude={i.lng!}
                latitude={i.lat!}
                anchor="center"
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  onSelect?.(i.id);
                }}
              >
                <button aria-label={`Incident ${i.id.slice(-6)} ${i.priority ?? ""}`} className="relative flex cursor-pointer items-center justify-center" style={{ width: 36, height: 36 }}>
                  {live && <span className="pulse-ring absolute inset-0 rounded-full" style={{ background: c }} />}
                  <span
                    className="relative"
                    style={{
                      width: sel ? 22 : 17,
                      height: sel ? 22 : 17,
                      background: c,
                      transform: "rotate(45deg)",
                      border: sel ? `2.5px solid ${dark ? "#fff" : "#0b0f17"}` : `1.5px solid ${halo}`,
                      borderRadius: 3,
                      opacity: live ? 1 : 0.45,
                    }}
                  />
                </button>
              </Marker>
            );
          })}
        {popup && (
          <Popup longitude={popup.lng} latitude={popup.lat} onClose={() => setPopup(null)} closeButton={false} offset={10}>
            {popup.node}
          </Popup>
        )}
      </Map>

      {showLayerControl && (
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="secondary" className="absolute top-3 right-3 h-8 gap-1.5 shadow-md">
              <Layers className="size-3.5" /> Layers
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-2">
            {toggleable
              .filter((t) => t.available)
              .map((t) => (
                <label key={t.k} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent">
                  <div className="flex-1">
                    <div className="text-sm">{t.label}</div>
                    <div className="text-[11px] text-muted-foreground">{t.hint}</div>
                  </div>
                  <Switch
                    checked={on(t.k)}
                    onCheckedChange={(v) =>
                      setLayers((s) => {
                        const n = new Set(s);
                        if (v) n.add(t.k);
                        else n.delete(t.k);
                        return n;
                      })
                    }
                  />
                </label>
              ))}
            <div className="px-2 pt-1 text-[10px] text-muted-foreground">Basemap © OpenStreetMap contributors, © CARTO · roads & facilities ODbL</div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

export function MapLegend({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute bottom-3 left-3 rounded-lg border border-border bg-card/90 px-3 py-2 text-[10.5px] text-muted-foreground shadow-sm backdrop-blur", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rotate-45 bg-p1" /> Incident
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border-[1.5px] border-teal" /> ALS
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border-[1.5px] border-p4" /> BLS
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border-[1.5px] border-bad" /> NHAI 1033
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-info" /> Police
        </span>
        <span className="flex items-center gap-1">
          <span className="h-0.5 w-3 bg-brand" /> to scene
        </span>
        <span className="flex items-center gap-1">
          <span className="h-0.5 w-3 bg-teal" /> to hospital
        </span>
      </div>
    </div>
  );
}
