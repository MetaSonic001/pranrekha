"""Fetch real OpenStreetMap data for the Ganjam pilot area and cache it.

Outputs (repo root):
  data/cache/ganjam_drive.graphml   road graph (trunk..tertiary) with travel times
  data/osm_facilities.json           hospitals, clinics, police, fire stations (real OSM, ODbL)
  data/corridors.geojson             NH-59 / NH-326 / SH-17 / NH-16 corridor lines

Data (c) OpenStreetMap contributors, ODbL.
"""

from __future__ import annotations

import json
from pathlib import Path

import os
import osmnx as ox

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
CACHE = DATA / "cache"
CACHE.mkdir(parents=True, exist_ok=True)

# Ganjam pilot bbox (left, bottom, right, top) covering the Berhampur–Bhanjanagar,
# Berhampur–Taptapani and NH-16 corridors.
BBOX = (84.10, 19.05, 85.25, 20.20)

ox.settings.use_cache = True
ox.settings.cache_folder = str(CACHE / "osmnx")
ox.settings.requests_timeout = 300
ox.settings.overpass_url = os.environ.get("OVERPASS_URL", "https://overpass-api.de/api")

ROAD_FILTER = (
    '["highway"~"motorway|motorway_link|trunk|trunk_link|primary|primary_link|'
    'secondary|secondary_link|tertiary|tertiary_link"]'
)
CORRIDOR_REFS = {"NH59", "NH326", "SH17", "NH16", "NH157"}


def fetch_graph() -> None:
    print("Downloading road graph…")
    g = ox.graph_from_bbox(BBOX, network_type="drive", custom_filter=ROAD_FILTER, simplify=True)
    g = ox.add_edge_speeds(g)
    g = ox.add_edge_travel_times(g)
    ox.save_graphml(g, CACHE / "ganjam_drive.graphml")
    print(f"  nodes={g.number_of_nodes()} edges={g.number_of_edges()}")

    # Corridor lines for the map
    edges = ox.graph_to_gdfs(g, nodes=False)
    feats = []
    for _, row in edges.iterrows():
        ref = row.get("ref")
        refs = ref if isinstance(ref, list) else [ref]
        refs = {str(r).replace(" ", "").replace("-", "").upper() for r in refs if isinstance(r, str)}
        hit = refs & CORRIDOR_REFS
        if not hit:
            continue
        feats.append(
            {
                "type": "Feature",
                "properties": {"ref": sorted(hit)[0], "name": str(row.get("name") or "")},
                "geometry": json.loads(json.dumps(row.geometry.__geo_interface__)),
            }
        )
    (DATA / "corridors.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": feats}))
    print(f"  corridor features={len(feats)}")


def fetch_facilities() -> None:
    print("Downloading facilities…")
    tags = {"amenity": ["hospital", "clinic", "police", "fire_station"], "healthcare": ["hospital"]}
    gdf = ox.features_from_bbox(BBOX, tags)
    out = []
    for idx, row in gdf.iterrows():
        geom = row.geometry
        pt = geom if geom.geom_type == "Point" else geom.centroid
        amenity = row.get("amenity") if isinstance(row.get("amenity"), str) else None
        hc = row.get("healthcare") if isinstance(row.get("healthcare"), str) else None
        kind = amenity or hc or "unknown"
        name = row.get("name")
        out.append(
            {
                "osm_id": f"{idx[0]}/{idx[1]}",
                "kind": kind,
                "name": name if isinstance(name, str) else None,
                "lat": round(pt.y, 6),
                "lng": round(pt.x, 6),
                "emergency": row.get("emergency") if isinstance(row.get("emergency"), str) else None,
                "operator_type": row.get("operator:type") if isinstance(row.get("operator:type"), str) else None,
                "beds": row.get("beds") if isinstance(row.get("beds"), str) else None,
            }
        )
    (DATA / "osm_facilities.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
    by_kind: dict[str, int] = {}
    for f in out:
        by_kind[f["kind"]] = by_kind.get(f["kind"], 0) + 1
    print(f"  facilities={len(out)} {by_kind}")


if __name__ == "__main__":
    fetch_facilities()
    fetch_graph()
