"""Download every OpenStreetMap dataset PranRekha uses for the Ganjam pilot (ODbL).

  uv run python fetch_data.py            # all stages, resumes from cache
  uv run python fetch_data.py places     # one stage

Stages and outputs (repo root):
  graph       data/cache/ganjam_drive.graphml   drivable graph trunk..unclassified with travel times
  corridors   data/corridors.geojson            NH-59 / NH-326 / SH-17 / NH-16 / NH-157 / NH-516A lines
  facilities  data/osm_facilities.json          hospitals, clinics, doctors, police, fire stations
  places      data/osm_places.json              towns, villages, hamlets, localities (voice/location gazetteer)
  landmarks   data/osm_landmarks.json           toll booths, fuel stations, bus stations, bridges, temples on corridors

Overpass is slow and rate-limited; each stage is one large query with mirror fallback,
so a partial run keeps finished stages.
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
CACHE = DATA / "cache"
CACHE.mkdir(parents=True, exist_ok=True)

# Ganjam pilot bbox: south, west, north, east (Overpass order)
S, W, N, E = 19.05, 84.10, 20.20, 85.25
BB = f"{S},{W},{N},{E}"
MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
CORRIDOR_REFS = {"NH59", "NH326", "SH17", "NH16", "NH157", "NH516A"}
UA = {"User-Agent": "PranRekha-hackathon-poc/0.2 (road-safety research; contact via repo)"}


def overpass(query: str, cache_name: str, timeout: int = 900) -> dict:
    cache = CACHE / f"overpass_{cache_name}.json"
    if cache.exists() and cache.stat().st_size > 100:
        print(f"  cache hit {cache.name}")
        return json.loads(cache.read_text(encoding="utf8"))
    last = None
    for attempt in range(3):
        for url in MIRRORS:
            try:
                print(f"  → {url.split('/')[2]} (attempt {attempt + 1})", flush=True)
                r = httpx.post(url, data={"data": query}, headers=UA, timeout=timeout)
                if r.status_code == 200 and r.text.lstrip().startswith("{"):
                    j = r.json()
                    if j.get("remark", "").lower().startswith("runtime error"):
                        raise RuntimeError(j["remark"][:200])
                    cache.write_text(r.text, encoding="utf8")
                    print(f"    ok: {len(j.get('elements', []))} elements")
                    return j
                last = f"{r.status_code} {r.text[:120]!r}"
                print(f"    failed: {last}")
            except Exception as e:  # noqa: BLE001
                last = str(e)[:200]
                print(f"    error: {last}")
        time.sleep(30 * (attempt + 1))
    raise SystemExit(f"Overpass failed for {cache_name}: {last}")


def center(el: dict) -> tuple[float, float] | None:
    if "lat" in el:
        return el["lat"], el["lon"]
    c = el.get("center")
    return (c["lat"], c["lon"]) if c else None


# ---------------------------------------------------------------- graph
def stage_graph() -> None:
    import networkx as nx
    import osmnx as ox

    print("Road graph (trunk..unclassified)…")
    # One bbox-wide query times out on public Overpass; fetch a 4x4 grid of tiles and merge by id.
    hw = "^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified)$"
    n_tiles = 4
    dlat, dlng = (N - S) / n_tiles, (E - W) / n_tiles
    elements: dict[tuple[str, int], dict] = {}
    for i in range(n_tiles):
        for k in range(n_tiles):
            bb = f"{S + i * dlat:.4f},{W + k * dlng:.4f},{S + (i + 1) * dlat:.4f},{W + (k + 1) * dlng:.4f}"
            q = f"""[out:json][timeout:240];
            way["highway"~"{hw}"]({bb});
            (._;>;);
            out body;"""
            tj = overpass(q, f"drive_{i}_{k}", timeout=300)
            for e in tj["elements"]:
                elements[(e["type"], e["id"])] = e
            time.sleep(2)
    j = {"elements": list(elements.values())}
    nodes = {e["id"]: e for e in j["elements"] if e["type"] == "node"}
    g = nx.MultiDiGraph(crs="epsg:4326")
    for nid, n in nodes.items():
        g.add_node(nid, y=n["lat"], x=n["lon"])
    for w in (e for e in j["elements"] if e["type"] == "way"):
        t = w.get("tags", {})
        nd = [x for x in w["nodes"] if x in nodes]
        oneway = t.get("oneway") in ("yes", "1", "true") or t.get("junction") == "roundabout"
        attrs = {k: t[k] for k in ("highway", "ref", "name", "maxspeed", "lanes", "surface") if k in t}
        attrs["osmid"] = w["id"]
        for a, b in zip(nd, nd[1:]):
            g.add_edge(a, b, **attrs, oneway=oneway, reversed=False)
            if not oneway:
                g.add_edge(b, a, **attrs, oneway=oneway, reversed=True)
    g = ox.distance.add_edge_lengths(g)
    g = ox.simplify_graph(g)
    # Indian rural defaults (km/h) where maxspeed is missing; editable assumptions
    hwy_speeds = {"motorway": 80, "trunk": 60, "primary": 50, "secondary": 40, "tertiary": 35, "unclassified": 25,
                  "trunk_link": 40, "primary_link": 35, "secondary_link": 30, "tertiary_link": 25, "motorway_link": 50}
    g = ox.add_edge_speeds(g, hwy_speeds=hwy_speeds)
    g = ox.add_edge_travel_times(g)
    ox.save_graphml(g, CACHE / "ganjam_drive.graphml")
    print(f"  nodes={g.number_of_nodes()} edges={g.number_of_edges()}")
    stage_corridors(g)


def stage_corridors(g=None) -> None:
    import osmnx as ox

    if g is None:
        g = ox.load_graphml(CACHE / "ganjam_drive.graphml")
    edges = ox.graph_to_gdfs(g, nodes=False)
    feats = []
    for _, row in edges.iterrows():
        ref = row.get("ref")
        refs = ref if isinstance(ref, list) else [ref]
        norm = set()
        for r in refs:
            if isinstance(r, str):
                for part in r.replace(",", ";").split(";"):
                    norm.add(part.replace(" ", "").replace("-", "").upper())
        hit = norm & CORRIDOR_REFS
        if hit:
            feats.append({"type": "Feature", "properties": {"ref": sorted(hit)[0], "name": str(row.get("name") or "")},
                          "geometry": json.loads(json.dumps(row.geometry.__geo_interface__))})
    (DATA / "corridors.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": feats}))
    print(f"  corridor features={len(feats)}")


# ---------------------------------------------------------------- facilities
def stage_facilities() -> None:
    print("Facilities…")
    q = f"""[out:json][timeout:300];
    (nwr["amenity"~"^(hospital|clinic|doctors|police|fire_station)$"]({BB});
     nwr["healthcare"~"^(hospital|clinic|centre)$"]({BB}););
    out center tags;"""
    j = overpass(q, "facilities")
    out = []
    for el in j["elements"]:
        c = center(el)
        if not c:
            continue
        t = el.get("tags", {})
        kind = t.get("amenity") or t.get("healthcare") or "unknown"
        out.append({
            "osm_id": f"{el['type']}/{el['id']}", "kind": kind, "name": t.get("name") or t.get("name:en"),
            "name_or": t.get("name:or"), "lat": round(c[0], 6), "lng": round(c[1], 6),
            "emergency": t.get("emergency"), "operator_type": t.get("operator:type"), "beds": t.get("beds"),
            "phone": t.get("phone") or t.get("contact:phone"),
        })
    (DATA / "osm_facilities.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf8")
    kinds: dict[str, int] = {}
    for f in out:
        kinds[f["kind"]] = kinds.get(f["kind"], 0) + 1
    print(f"  facilities={len(out)} {kinds}")


# ---------------------------------------------------------------- places (gazetteer)
def stage_places() -> None:
    print("Places (gazetteer)…")
    q = f"""[out:json][timeout:300];
    node["place"~"^(city|town|village|hamlet|suburb|neighbourhood|locality)$"]({BB});
    out body;"""
    j = overpass(q, "places")
    out = []
    for el in j["elements"]:
        t = el.get("tags", {})
        name = t.get("name:en") or t.get("name")
        if not name:
            continue
        out.append({"name": name, "name_or": t.get("name:or"), "name_hi": t.get("name:hi"), "kind": t["place"],
                    "lat": round(el["lat"], 6), "lng": round(el["lon"], 6), "osm_id": f"node/{el['id']}"})
    (DATA / "osm_places.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf8")
    print(f"  places={len(out)}")


# ---------------------------------------------------------------- landmarks
def stage_landmarks() -> None:
    print("Landmarks…")
    q = f"""[out:json][timeout:300];
    (node["barrier"="toll_booth"]({BB});
     nwr["amenity"~"^(fuel|bus_station)$"]({BB});
     way["bridge"="yes"]["highway"~"^(trunk|primary)$"]({BB});
     nwr["highway"="milestone"]({BB}););
    out center tags;"""
    j = overpass(q, "landmarks")
    out = []
    for el in j["elements"]:
        c = center(el)
        if not c:
            continue
        t = el.get("tags", {})
        kind = "toll" if t.get("barrier") == "toll_booth" else t.get("amenity") or ("bridge" if t.get("bridge") else t.get("highway", "landmark"))
        name = t.get("name") or t.get("brand") or t.get("ref") or ""
        out.append({"kind": kind, "name": name, "ref": t.get("ref"), "lat": round(c[0], 6), "lng": round(c[1], 6), "osm_id": f"{el['type']}/{el['id']}"})
    (DATA / "osm_landmarks.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf8")
    kinds: dict[str, int] = {}
    for f in out:
        kinds[f["kind"]] = kinds.get(f["kind"], 0) + 1
    print(f"  landmarks={len(out)} {kinds}")


STAGES = {"facilities": stage_facilities, "places": stage_places, "landmarks": stage_landmarks, "graph": stage_graph, "corridors": stage_corridors}

if __name__ == "__main__":
    want = sys.argv[1:] or ["facilities", "places", "landmarks", "graph"]
    for s in want:
        STAGES[s]()
    print("done")
