"""PranRekha geo service: road-graph routing, travel-time matrices, corridor coverage,
MCLP ambulance placement (PuLP + HiGHS) and what-if analysis for the Ganjam pilot.

Road data: OpenStreetMap (ODbL) via osmnx, cached at data/cache/ganjam_drive.graphml.
Travel time = OSM-derived free-flow time x editable condition multipliers (assumptions, shown in UI).
Crash demand points are SYNTHETIC (seeded), sized to Ganjam's ~818 crashes in 2024, until
iRAD/eDAR access is granted.
"""

from __future__ import annotations

import json
import math
import os
import random
from functools import lru_cache
from pathlib import Path
from typing import Literal

import networkx as nx
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
GRAPH_PATH = Path(os.environ.get("PRANREKHA_GRAPH", DATA / "cache" / "ganjam_drive.graphml"))

ACCESS_KMH = 20.0  # off-network access speed from a point to the nearest graph node
MAJOR = {"motorway", "trunk", "primary", "motorway_link", "trunk_link", "primary_link"}
CORRIDOR_REFS = {"NH59", "NH326", "SH17", "NH16", "NH157", "NH516A"}

# Editable assumptions (shown in the planning UI)
DEFAULT_MULT = {"ambulance": 0.9, "car": 1.0, "night": 1.15, "rain": 1.3, "rural_congestion": 1.1}


class Pt(BaseModel):
    lat: float
    lng: float


class RouteReq(BaseModel):
    origin: Pt
    destination: Pt
    vehicle: Literal["ambulance", "car"] = "ambulance"
    multiplier: float = 1.0


class MatrixReq(BaseModel):
    origins: list[Pt]
    destinations: list[Pt]
    vehicle: Literal["ambulance", "car"] = "ambulance"
    multiplier: float = 1.0


class Base(BaseModel):
    id: str
    lat: float
    lng: float
    type: str = "ALS"


class CoverageReq(BaseModel):
    bases: list[Base]
    threshold_min: float = 20.0
    condition: Literal["normal", "night", "rain"] = "normal"
    multipliers: dict[str, float] | None = None
    include_segments: bool = True


class OptimizeReq(BaseModel):
    existing: list[Base] = Field(default_factory=list)
    new_sites: int = 3
    threshold_min: float = 20.0
    condition: Literal["normal", "night", "rain"] = "normal"
    candidate_spacing_km: float = 6.0


class WhatIfReq(BaseModel):
    bases: list[Base]
    add: list[Base] = Field(default_factory=list)
    remove: list[str] = Field(default_factory=list)
    threshold_min: float = 20.0
    condition: Literal["normal", "night", "rain"] = "normal"


def haversine_km(a_lat: float, a_lng: float, b_lat: float, b_lng: float) -> float:
    r = 6371.0
    dlat = math.radians(b_lat - a_lat)
    dlng = math.radians(b_lng - a_lng)
    s = math.sin(dlat / 2) ** 2 + math.cos(math.radians(a_lat)) * math.cos(math.radians(b_lat)) * math.sin(dlng / 2) ** 2
    return 2 * r * math.asin(math.sqrt(s))


def _first(v):
    if isinstance(v, list):
        return v[0] if v else None
    return v


def _norm_ref(v) -> set[str]:
    refs = v if isinstance(v, list) else [v]
    out = set()
    for r in refs:
        if isinstance(r, str):
            for part in r.replace(",", ";").split(";"):
                out.add(part.replace(" ", "").replace("-", "").upper())
    return out


class Network:
    """Simplified directed road graph with travel times (seconds) per edge."""

    def __init__(self, g: nx.MultiDiGraph | nx.DiGraph):
        dg = nx.DiGraph()
        for n, d in g.nodes(data=True):
            dg.add_node(n, y=float(d["y"]), x=float(d["x"]))
        for u, v, d in g.edges(data=True):
            tt = float(d.get("travel_time") or 0) or (float(d.get("length", 0)) / (40 / 3.6))
            length = float(d.get("length", 0))
            if dg.has_edge(u, v) and dg[u][v]["tt"] <= tt:
                continue
            geom = d.get("geometry")
            coords = None
            if geom is not None and hasattr(geom, "coords"):
                coords = [(round(x, 6), round(y, 6)) for x, y in geom.coords]
            elif isinstance(geom, str) and geom.startswith("LINESTRING"):
                pts = geom[geom.index("(") + 1 : geom.rindex(")")].split(",")
                coords = [tuple(round(float(c), 6) for c in p.split()) for p in pts]
            dg.add_edge(
                u,
                v,
                tt=tt,
                length=length,
                highway=str(_first(d.get("highway")) or ""),
                ref=_norm_ref(d.get("ref")),
                name=str(_first(d.get("name")) or ""),
                coords=coords,
            )
        self.g = dg
        self.rev = dg.reverse(copy=False)
        # Snap only to the main strongly connected network: dangling one-way fragments (bbox edges,
        # half-mapped dual carriageways) would otherwise make every route from that point fail.
        main = max(nx.strongly_connected_components(dg), key=len) if dg.number_of_nodes() else set()
        self.nodes = [n for n in dg.nodes if n in main]
        self.xy = np.array([[dg.nodes[n]["y"], dg.nodes[n]["x"]] for n in self.nodes])
        # equirectangular projection for KD-tree (km)
        self._kx = math.cos(math.radians(float(self.xy[:, 0].mean()))) * 111.32
        self._ky = 110.57
        self.tree = cKDTree(np.c_[self.xy[:, 1] * self._kx, self.xy[:, 0] * self._ky])

    def nearest(self, lat: float, lng: float) -> tuple[object, float]:
        d, i = self.tree.query([lng * self._kx, lat * self._ky])
        return self.nodes[int(i)], float(d)

    def access_s(self, km: float) -> float:
        return km / ACCESS_KMH * 3600

    def edge_coords(self, u, v) -> list[tuple[float, float]]:
        d = self.g[u][v]
        if d.get("coords"):
            return d["coords"]
        return [(self.g.nodes[u]["x"], self.g.nodes[u]["y"]), (self.g.nodes[v]["x"], self.g.nodes[v]["y"])]

    def route(self, a: Pt, b: Pt, mult: float):
        na, da = self.nearest(a.lat, a.lng)
        nb, db = self.nearest(b.lat, b.lng)
        try:
            path = nx.shortest_path(self.g, na, nb, weight="tt")
        except nx.NetworkXNoPath:
            return None
        tt = sum(self.g[u][v]["tt"] for u, v in zip(path, path[1:]))
        km = sum(self.g[u][v]["length"] for u, v in zip(path, path[1:])) / 1000
        coords: list[tuple[float, float]] = [(a.lng, a.lat)]
        for u, v in zip(path, path[1:]):
            seg = self.edge_coords(u, v)
            coords.extend(seg if not coords or seg[0] != coords[-1] else seg[1:])
        if len(path) == 1:
            coords.append((self.g.nodes[na]["x"], self.g.nodes[na]["y"]))
        coords.append((b.lng, b.lat))
        total_s = tt * mult + self.access_s(da) + self.access_s(db)
        return {
            "duration_min": round(total_s / 60, 2),
            "distance_km": round(km + da + db, 2),
            "coords": [[round(x, 6), round(y, 6)] for x, y in coords],
        }

    def times_from(self, src_nodes: list, reverse: bool) -> dict:
        g = self.rev if reverse else self.g
        return nx.multi_source_dijkstra_path_length(g, set(src_nodes), weight="tt") if src_nodes else {}

    def single(self, node, reverse: bool):
        g = self.rev if reverse else self.g
        return nx.single_source_dijkstra(g, node, weight="tt")


@lru_cache(maxsize=1)
def network() -> Network | None:
    if not GRAPH_PATH.exists():
        return None
    import osmnx as ox

    g = ox.load_graphml(GRAPH_PATH)
    return Network(g)


def set_network(n: Network | None) -> None:
    """For tests."""
    global _DEMAND
    network.cache_clear()
    _DEMAND = None
    globals()["_override"] = n


def net() -> Network:
    n = globals().get("_override") or network()
    if n is None:
        raise HTTPException(503, "road graph not loaded — run `uv run python fetch_osm.py`")
    return n


def condition_mult(condition: str, mult: dict[str, float] | None = None) -> float:
    m = {**DEFAULT_MULT, **(mult or {})}
    base = m["ambulance"] * m["rural_congestion"]
    if condition == "night":
        base *= m["night"]
    if condition == "rain":
        base *= m["rain"]
    return base


app = FastAPI(title="PranRekha geo")


@app.get("/health")
def health():
    n = globals().get("_override") or network()
    return {
        "ok": True,
        "graph_loaded": n is not None,
        "nodes": n.g.number_of_nodes() if n else 0,
        "edges": n.g.number_of_edges() if n else 0,
        "assumptions": DEFAULT_MULT,
    }


@app.post("/route")
def route(req: RouteReq):
    n = net()
    m = req.multiplier * (DEFAULT_MULT["ambulance"] if req.vehicle == "ambulance" else 1.0)
    r = n.route(req.origin, req.destination, m)
    if r is None:
        raise HTTPException(404, "no route")
    return r


@app.post("/matrix")
def matrix(req: MatrixReq):
    n = net()
    m = req.multiplier * (DEFAULT_MULT["ambulance"] if req.vehicle == "ambulance" else 1.0)
    on = [n.nearest(p.lat, p.lng) for p in req.origins]
    dn = [n.nearest(p.lat, p.lng) for p in req.destinations]
    minutes: list[list[float | None]] = [[None] * len(dn) for _ in on]
    km: list[list[float | None]] = [[None] * len(dn) for _ in on]

    def length_of(path):
        return sum(n.g[u][v]["length"] for u, v in zip(path, path[1:])) / 1000

    if len(dn) <= len(on):
        for j, (node, dd) in enumerate(dn):
            dist, paths = n.single(node, reverse=True)
            for i, (onode, od) in enumerate(on):
                if onode in dist:
                    minutes[i][j] = round((dist[onode] * m + n.access_s(od) + n.access_s(dd)) / 60, 2)
                    km[i][j] = round(length_of(list(reversed(paths[onode]))) + od + dd, 2)
    else:
        for i, (onode, od) in enumerate(on):
            dist, paths = n.single(onode, reverse=False)
            for j, (node, dd) in enumerate(dn):
                if node in dist:
                    minutes[i][j] = round((dist[node] * m + n.access_s(od) + n.access_s(dd)) / 60, 2)
                    km[i][j] = round(length_of(paths[node]) + od + dd, 2)
    return {"minutes": minutes, "km": km}


@app.post("/snap")
def snap(p: Pt):
    n = net()
    node, d = n.nearest(p.lat, p.lng)
    best = None
    for u, v, e in list(n.g.in_edges(node, data=True)) + list(n.g.out_edges(node, data=True)):
        score = (0 if e["ref"] & CORRIDOR_REFS else 1, 0 if e["highway"] in MAJOR else 1)
        if best is None or score < best[0]:
            best = (score, e)
    if not best:
        return {"label": None, "road_ref": None, "km_from_start": None, "offset_km": round(d, 3)}
    e = best[1]
    ref = sorted(e["ref"])[0] if e["ref"] else None
    pretty = ref.replace("NH", "NH-").replace("SH", "SH-") if ref else None
    label = " ".join(x for x in [pretty, f"({e['name']})" if e["name"] else None] if x) or e["highway"].title() + " road"
    return {"label": label, "road_ref": ref, "km_from_start": None, "offset_km": round(d, 3)}


def _segments(n: Network, times: dict, threshold_s: float, mult: float, with_geom: bool):
    """Classify major/corridor edges by response time from the nearest base."""
    stats: dict[str, dict[str, float]] = {}
    feats = []
    for u, v, e in n.g.edges(data=True):
        refs = e["ref"] & CORRIDOR_REFS
        if not refs and e["highway"] not in MAJOR:
            continue
        tu = times.get(u)
        tv = times.get(v)
        t = None if tu is None and tv is None else min(x for x in (tu, tv) if x is not None) * mult
        key = sorted(refs)[0] if refs else "other_major"
        s = stats.setdefault(key, {"km": 0.0, "covered_km": 0.0, "worst_min": 0.0})
        km = e["length"] / 1000
        s["km"] += km
        if t is not None and t <= threshold_s:
            s["covered_km"] += km
        if t is not None:
            s["worst_min"] = max(s["worst_min"], t / 60)
        if with_geom:
            feats.append(
                {
                    "type": "Feature",
                    "properties": {"ref": key, "minutes": None if t is None else round(t / 60, 1), "km": round(km, 3)},
                    "geometry": {"type": "LineString", "coordinates": [list(c) for c in n.edge_coords(u, v)]},
                }
            )
    for s in stats.values():
        s["pct"] = round(100 * s["covered_km"] / s["km"], 1) if s["km"] else 0.0
        s["km"] = round(s["km"], 1)
        s["covered_km"] = round(s["covered_km"], 1)
        s["worst_min"] = round(s["worst_min"], 1)
    return stats, feats


def _coverage(bases: list[Base], threshold_min: float, condition: str, mult: dict | None, with_geom: bool):
    n = net()
    m = condition_mult(condition, mult)
    src = [n.nearest(b.lat, b.lng)[0] for b in bases]
    # time FROM bases TO each node = forward search from sources
    times = n.times_from(src, reverse=False)
    stats, feats = _segments(n, times, threshold_min * 60, m, with_geom)
    corridor = {k: v for k, v in stats.items() if k != "other_major"}
    tot_km = sum(v["km"] for v in corridor.values()) or 1
    cov_km = sum(v["covered_km"] for v in corridor.values())
    dem = demand_points()
    covered_dem = 0
    for d in dem:
        node, off = n.nearest(d["lat"], d["lng"])
        t = times.get(node)
        if t is not None and t * m + n.access_s(off) <= threshold_min * 60:
            covered_dem += 1
    return {
        "threshold_min": threshold_min,
        "condition": condition,
        "multiplier": round(m, 3),
        "corridor_km": round(tot_km, 1),
        "corridor_covered_pct": round(100 * cov_km / tot_km, 1),
        "crash_points": len(dem),
        "crash_points_covered_pct": round(100 * covered_dem / max(1, len(dem)), 1),
        "by_corridor": corridor,
        "segments": {"type": "FeatureCollection", "features": feats} if with_geom else None,
        "note": "Travel times: OSM free-flow x editable multipliers. Crash points: SYNTHETIC (seeded) until iRAD/eDAR access.",
    }


@app.post("/coverage")
def coverage(req: CoverageReq):
    return _coverage(req.bases, req.threshold_min, req.condition, req.multipliers, req.include_segments)


_DEMAND: list[dict] | None = None


def demand_points(seed: int = 2024, count: int = 818) -> list[dict]:
    """Synthetic crash locations: sampled along major roads, weighted by road class
    (corridor trunk roads x3) and proximity to towns. Clearly labelled synthetic."""
    global _DEMAND
    if _DEMAND is not None and len(_DEMAND) == count:
        return _DEMAND
    n = net()
    rnd = random.Random(seed)
    edges = []
    weights = []
    for u, v, e in n.g.edges(data=True):
        if e["highway"] not in MAJOR and not (e["ref"] & CORRIDOR_REFS):
            continue
        w = e["length"] * (3.0 if e["ref"] & CORRIDOR_REFS else 1.0)
        edges.append((u, v))
        weights.append(w)
    pts = []
    if not edges:
        _DEMAND = []
        return _DEMAND
    for (u, v) in rnd.choices(edges, weights=weights, k=count):
        c = n.edge_coords(u, v)
        a, b = c[0], c[-1]
        t = rnd.random()
        pts.append({"lat": a[1] + (b[1] - a[1]) * t, "lng": a[0] + (b[0] - a[0]) * t, "synthetic": True})
    _DEMAND = pts
    return pts


@app.get("/demand")
def demand():
    return {"points": demand_points(), "synthetic": True}


@app.post("/optimize")
def optimize(req: OptimizeReq):
    """Maximal Covering Location Problem (Church & ReVelle 1974) solved with PuLP/CBC.
    Keeps existing bases, chooses `new_sites` additional sites on major roads."""
    import pulp

    n = net()
    m = condition_mult(req.condition)
    T = req.threshold_min * 60
    dem = demand_points()
    # aggregate demand to nodes
    dnode: dict[object, int] = {}
    for d in dem:
        node, _ = n.nearest(d["lat"], d["lng"])
        dnode[node] = dnode.get(node, 0) + 1
    # candidate sites: major-road nodes spaced by candidate_spacing_km
    cands = []
    for node in n.nodes:
        if not any(n.g[node][v]["highway"] in MAJOR or n.g[node][v]["ref"] & CORRIDOR_REFS for v in n.g.successors(node)):
            continue
        y, x = n.g.nodes[node]["y"], n.g.nodes[node]["x"]
        if all(haversine_km(y, x, n.g.nodes[c]["y"], n.g.nodes[c]["x"]) >= req.candidate_spacing_km for c in cands):
            cands.append(node)
    existing_nodes = [n.nearest(b.lat, b.lng)[0] for b in req.existing]
    # coverage sets: which demand nodes each site reaches within T
    reach: dict[object, set] = {}
    for c in set(cands) | set(existing_nodes):
        dist = nx.single_source_dijkstra_path_length(n.g, c, cutoff=T / m, weight="tt")
        reach[c] = {d for d in dnode if d in dist}
    prob = pulp.LpProblem("mclp", pulp.LpMaximize)
    x = {c: prob.add_variable(f"x_{i}", cat="Binary") for i, c in enumerate(cands)}
    y = {d: prob.add_variable(f"y_{i}", cat="Binary") for i, d in enumerate(dnode)}
    already = set().union(*(reach[e] for e in existing_nodes)) if existing_nodes else set()
    prob += pulp.lpSum(dnode[d] * y[d] for d in dnode)
    prob += pulp.lpSum(x.values()) <= req.new_sites
    for d in dnode:
        if d in already:
            prob += y[d] <= 1
        else:
            prob += y[d] <= pulp.lpSum(x[c] for c in cands if d in reach[c])
    res = prob.solve(pulp.HiGHS(msg=False, timeLimit=60))
    chosen = [c for c in cands if (x[c].value() or 0) > 0.5]
    total = sum(dnode.values()) or 1
    before = sum(dnode[d] for d in already)
    after = sum(dnode[d] for d in dnode if (y[d].value() or 0) > 0.5)
    sites = []
    for c in chosen:
        snapped = snap(Pt(lat=n.g.nodes[c]["y"], lng=n.g.nodes[c]["x"]))
        gain = sum(dnode[d] for d in reach[c] - already)
        sites.append({"lat": n.g.nodes[c]["y"], "lng": n.g.nodes[c]["x"], "label": snapped["label"], "new_crash_points_covered": gain})
    return {
        "method": "MCLP (Church & ReVelle 1974), PuLP + HiGHS",
        "status": res.status.name,
        "solve_s": round(res.time, 2),
        "threshold_min": req.threshold_min,
        "condition": req.condition,
        "candidates": len(cands),
        "crash_points": total,
        "covered_before_pct": round(100 * before / total, 1),
        "covered_after_pct": round(100 * after / total, 1),
        "new_sites": sites,
    }


@app.post("/whatif")
def whatif(req: WhatIfReq):
    before = _coverage(req.bases, req.threshold_min, req.condition, None, False)
    after_bases = [b for b in req.bases if b.id not in set(req.remove)] + req.add
    after = _coverage(after_bases, req.threshold_min, req.condition, None, True)
    return {
        "before": {k: before[k] for k in ("corridor_covered_pct", "crash_points_covered_pct", "by_corridor")},
        "after": after,
        "delta_corridor_pct": round(after["corridor_covered_pct"] - before["corridor_covered_pct"], 1),
        "delta_crash_pct": round(after["crash_points_covered_pct"] - before["crash_points_covered_pct"], 1),
    }


@app.post("/corridors")
def corridors(_: dict | None = None):
    p = DATA / "corridors.geojson"
    if not p.exists():
        raise HTTPException(404, "corridors not fetched")
    return json.loads(p.read_text())


@app.post("/segments")
def segments(req: CoverageReq):
    return coverage(req)


_PLACES: list[dict] | None = None


def _places() -> list[dict]:
    global _PLACES
    if _PLACES is None:
        p = DATA / "osm_places.json"
        _PLACES = [x for x in json.loads(p.read_text(encoding="utf8")) if x.get("kind") in ("city", "town", "village", "suburb")] if p.exists() else []
    return _PLACES


class BlackspotReq(BaseModel):
    cell_km: float = Field(1.5, ge=0.3, le=10)
    top: int = Field(15, ge=1, le=100)


@app.post("/blackspots")
def blackspots(req: BlackspotReq | None = None):
    """Crash clusters on a ~cell_km grid over the SYNTHETIC crash history (818 points calibrated to
    Ganjam's 2024 district total, weighted to the NH/SH corridors). Replace with iRAD/eDAR records in a pilot."""
    req = req or BlackspotReq()
    pts = demand_points()
    d = req.cell_km / 111.0
    cells: dict[tuple[int, int], list[dict]] = {}
    for p in pts:
        cells.setdefault((int(p["lat"] / d), int(p["lng"] / d)), []).append(p)
    ranked = sorted(cells.values(), key=len, reverse=True)[: req.top]
    out = []
    for grp in ranked:
        lat = sum(p["lat"] for p in grp) / len(grp)
        lng = sum(p["lng"] for p in grp) / len(grp)
        near = min(_places(), key=lambda x: haversine_km(lat, lng, x["lat"], x["lng"]), default=None)
        out.append({
            "lat": round(lat, 5), "lng": round(lng, 5), "crashes": len(grp),
            "share_pct": round(100 * len(grp) / max(1, len(pts)), 1),
            "near": near["name"] if near else None,
            "near_km": round(haversine_km(lat, lng, near["lat"], near["lng"]), 1) if near else None,
        })
    return {"cells": out, "total": len(pts), "cell_km": req.cell_km, "synthetic": True,
            "basis": "Synthetic, calibrated to 818 crashes (Ganjam 2024, OrissaPOST 12 Feb 2025); corridor-weighted"}
