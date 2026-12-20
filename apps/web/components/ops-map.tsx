"use client";

import { useEffect, useMemo, useRef } from "react";
import Map, { Layer, Marker, NavigationControl, Popup, Source, type MapRef } from "react-map-gl/maplibre";
import { useState } from "react";
import type { Ambulance, Hospital, Incident, Track } from "@/lib/api";
import { priorityHex } from "./ui";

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

const AMB_COLOR: Record<Ambulance["type"], string> = { ALS: "#14B8A6", BLS: "#56B4E9", NHAI_1033: "#CC79A7", FIRST_RESPONDER: "#F0E442" };

export function OpsMap({
  incidents,
  ambulances,
  hospitals,
  tracks,
  selectedId,
  onSelect,
  focus,
  highlightHospitals,
}: {
  incidents: Incident[];
  ambulances: Ambulance[];
  hospitals: Hospital[];
  tracks: Track[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  focus?: { lat: number; lng: number } | null;
  highlightHospitals?: Record<string, string>; // hospital_id -> status
}) {
  const ref = useRef<MapRef>(null);
  const [popup, setPopup] = useState<{ lat: number; lng: number; html: React.ReactNode } | null>(null);

  useEffect(() => {
    if (focus && ref.current) ref.current.flyTo({ center: [focus.lng, focus.lat], zoom: Math.max(ref.current.getZoom(), 10), duration: 1200 });
  }, [focus?.lat, focus?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const hospGeo = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: hospitals.map((h) => ({
        type: "Feature" as const,
        properties: { id: h.id, name: h.name, trauma: h.trauma_level, status: highlightHospitals?.[h.id] ?? "" },
        geometry: { type: "Point" as const, coordinates: [h.lng, h.lat] },
      })),
    }),
    [hospitals, highlightHospitals],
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

  return (
    <Map
      ref={ref}
      mapLib={mapLib()}
      initialViewState={GANJAM}
      mapStyle={DARK_STYLE}
      style={{ width: "100%", height: "100%" }}
      attributionControl={{ compact: true }}
      interactiveLayerIds={["hosp"]}
      onClick={(e) => {
        const f = e.features?.[0];
        if (f && f.properties) {
          const p = f.properties as { name: string; trauma: number };
          setPopup({
            lat: e.lngLat.lat,
            lng: e.lngLat.lng,
            html: (
              <div>
                <div className="font-medium">{p.name}</div>
                <div className="text-[11px] opacity-70">{p.trauma ? `Trauma level ${p.trauma}` : "Stabilise only"} · capability SIM</div>
              </div>
            ),
          });
        }
      }}
    >
      <NavigationControl position="bottom-right" showCompass={false} />
      <Source id="tracks" type="geojson" data={trackGeo}>
        <Layer id="track-casing" type="line" paint={{ "line-color": "#000", "line-width": 6, "line-opacity": 0.5 }} layout={{ "line-cap": "round", "line-join": "round" }} />
        <Layer
          id="track"
          type="line"
          paint={{
            "line-color": ["match", ["get", "leg"], "to_hospital", "#14B8A6", "#FF6B35"],
            "line-width": ["case", ["==", ["get", "sel"], 1], 4, 2.5],
            "line-opacity": ["case", ["==", ["get", "sel"], 1], 1, 0.6],
          }}
          layout={{ "line-cap": "round", "line-join": "round" }}
        />
      </Source>
      <Source id="hospitals" type="geojson" data={hospGeo}>
        <Layer
          id="hosp"
          type="circle"
          paint={{
            "circle-radius": ["match", ["get", "trauma"], 1, 7, 2, 6, 3, 5, 3.5],
            "circle-color": [
              "match",
              ["get", "status"],
              "accepted", "#009E73",
              "sent", "#FF6B35",
              "acknowledged", "#E69F00",
              "declined", "#CC79A7",
              "timed_out", "#CC79A7",
              "#e7e9ee",
            ],
            "circle-stroke-color": "#0b0d12",
            "circle-stroke-width": 1.5,
            "circle-opacity": ["case", ["==", ["get", "trauma"], 0], 0.45, 0.95],
          }}
        />
        <Layer
          id="hosp-label"
          type="symbol"
          minzoom={10}
          filter={[">", ["get", "trauma"], 0]}
          layout={{ "text-field": ["get", "name"], "text-size": 10, "text-offset": [0, 1.2], "text-anchor": "top", "text-max-width": 12 }}
          paint={{ "text-color": "#a3abbd", "text-halo-color": "#0b0d12", "text-halo-width": 1.2 }}
        />
      </Source>

      {ambulances.map((a) => (
        <Marker key={a.id} longitude={a.lng} latitude={a.lat} anchor="center">
          <div
            title={`${a.callsign} · ${a.type} · ${a.status} (SIM)`}
            className="flex items-center justify-center rounded-md border text-[8px] font-bold shadow-md transition-transform"
            style={{
              width: a.type === "FIRST_RESPONDER" ? 12 : 18,
              height: a.type === "FIRST_RESPONDER" ? 12 : 18,
              background: a.status === "busy" ? AMB_COLOR[a.type] : "#12151c",
              borderColor: AMB_COLOR[a.type],
              color: a.status === "busy" ? "#0b0d12" : AMB_COLOR[a.type],
              borderRadius: a.type === "FIRST_RESPONDER" ? 999 : 5,
            }}
          >
            {a.type === "FIRST_RESPONDER" ? "" : a.type === "NHAI_1033" ? "N" : a.type[0]}
          </div>
        </Marker>
      ))}

      {incidents
        .filter((i) => i.lat != null && i.lng != null)
        .map((i) => {
          const c = i.priority ? priorityHex[i.priority] : "#8b93a5";
          const sel = i.id === selectedId;
          return (
            <Marker key={i.id} longitude={i.lng!} latitude={i.lat!} anchor="center" onClick={(e) => { e.originalEvent.stopPropagation(); onSelect(i.id); }}>
              <div className="relative flex cursor-pointer items-center justify-center" style={{ width: 34, height: 34 }}>
                {!["handed_over", "closed", "cancelled"].includes(i.status) && <span className="pulse-ring absolute inset-0 rounded-full" style={{ background: c }} />}
                <div
                  className="relative flex items-center justify-center font-bold"
                  style={{
                    width: sel ? 22 : 18,
                    height: sel ? 22 : 18,
                    background: c,
                    transform: "rotate(45deg)",
                    border: sel ? "2px solid #fff" : "1.5px solid #0b0d12",
                    borderRadius: 3,
                  }}
                />
              </div>
            </Marker>
          );
        })}
      {popup && (
        <Popup longitude={popup.lng} latitude={popup.lat} onClose={() => setPopup(null)} closeButton={false} offset={10}>
          {popup.html}
        </Popup>
      )}
    </Map>
  );
}

export function MapLegend() {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-border bg-card/90 px-3 py-2 text-[10px] text-muted-foreground backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rotate-45 bg-p1" /> Incident</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-teal" /> ALS</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-p4" /> BLS</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-bad" /> NHAI 1033</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full border border-p3" /> Rakshak</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#e7e9ee]" /> Hospital (OSM)</span>
        <span className="flex items-center gap-1"><span className="h-0.5 w-3 bg-brand" /> to scene</span>
        <span className="flex items-center gap-1"><span className="h-0.5 w-3 bg-teal" /> to hospital</span>
      </div>
      <div className="mt-1">Fleet positions &amp; capabilities SIM · basemap © OpenStreetMap, CARTO</div>
    </div>
  );
}
