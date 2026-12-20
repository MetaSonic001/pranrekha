"""Backstop road-graph download: major roads only (trunk/primary/secondary), alternate Overpass mirror.

Use when the full fetch_osm.py graph query is stuck in the Overpass queue. Writes the same
data/cache/ganjam_drive.graphml (only if it does not already exist, unless --force).
  uv run python fetch_graph_fast.py [--force] [--mirror https://overpass.kumi.systems/api]
"""

import sys

import osmnx as ox

import fetch_osm as F

MAJOR = '["highway"~"motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link"]'

if __name__ == "__main__":
    out = F.CACHE / "ganjam_drive.graphml"
    if out.exists() and "--force" not in sys.argv:
        print("graph already exists:", out)
        sys.exit(0)
    mirror = sys.argv[sys.argv.index("--mirror") + 1] if "--mirror" in sys.argv else "https://overpass.kumi.systems/api"
    ox.settings.overpass_url = mirror
    ox.settings.cache_folder = str(F.CACHE / "osmnx_fast")
    print(f"Downloading MAJOR road graph from {mirror} …", flush=True)
    g = ox.graph_from_bbox(F.BBOX, network_type="drive", custom_filter=MAJOR, simplify=True)
    g = ox.add_edge_speeds(g)
    g = ox.add_edge_travel_times(g)
    if out.exists() and "--force" not in sys.argv:
        print("full graph arrived first — keeping it")
        sys.exit(0)
    tmp = out.with_suffix(".fast.graphml")
    ox.save_graphml(g, tmp)
    tmp.replace(out)
    print(f"  nodes={g.number_of_nodes()} edges={g.number_of_edges()} → {out}", flush=True)
