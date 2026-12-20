"""Geo service tests on a synthetic grid graph (no network download needed)."""
import networkx as nx
import pytest
from fastapi.testclient import TestClient

import app as geo


def grid_graph():
    g = nx.MultiDiGraph()
    # 11x11 grid, 0.01 deg spacing (~1.1 km), centred near Aska; row 5 is "NH59" trunk
    for i in range(11):
        for j in range(11):
            g.add_node((i, j), y=19.55 + i * 0.01, x=84.60 + j * 0.01)
    for i in range(11):
        for j in range(11):
            for di, dj in ((0, 1), (1, 0)):
                a, b = (i, j), (i + di, j + dj)
                if b[0] > 10 or b[1] > 10:
                    continue
                trunk = i == 5 and di == 0
                attrs = dict(length=1100.0, travel_time=1100 / ((60 if trunk else 30) / 3.6),
                             highway="trunk" if trunk else "tertiary", ref="NH59" if trunk else None, name="Aska Road" if trunk else "")
                g.add_edge(a, b, **attrs)
                g.add_edge(b, a, **attrs)
    return g


@pytest.fixture(autouse=True)
def net():
    geo.set_network(geo.Network(grid_graph()))
    yield
    geo.set_network(None)


client = TestClient(geo.app)


def test_health():
    r = client.get("/health").json()
    assert r["graph_loaded"] and r["nodes"] == 121


def test_route_prefers_trunk():
    r = client.post("/route", json={"origin": {"lat": 19.60, "lng": 84.60}, "destination": {"lat": 19.60, "lng": 84.70}}).json()
    assert 9 < r["distance_km"] < 12
    assert r["duration_min"] < 15  # 11 km at ~54 km/h effective
    assert r["coords"][0] == [84.6, 19.6]


def test_matrix_shape_and_symmetry():
    pts = [{"lat": 19.55, "lng": 84.60}, {"lat": 19.65, "lng": 84.70}]
    r = client.post("/matrix", json={"origins": pts, "destinations": pts[:1]}).json()
    assert len(r["minutes"]) == 2 and r["minutes"][0][0] < 1
    assert r["minutes"][1][0] > 10


def test_snap_finds_corridor():
    r = client.post("/snap", json={"lat": 19.6001, "lng": 84.655}).json()
    assert r["road_ref"] == "NH59" and "NH-59" in r["label"]


def test_coverage_more_bases_more_coverage():
    one = client.post("/coverage", json={"bases": [{"id": "a", "lat": 19.55, "lng": 84.60}], "threshold_min": 14}).json()
    two = client.post("/coverage", json={"bases": [{"id": "a", "lat": 19.55, "lng": 84.60}, {"id": "b", "lat": 19.65, "lng": 84.70}], "threshold_min": 14}).json()
    assert two["corridor_covered_pct"] >= one["corridor_covered_pct"]
    assert two["crash_points_covered_pct"] > one["crash_points_covered_pct"]
    assert one["segments"]["features"]


def test_rain_reduces_coverage():
    b = [{"id": "a", "lat": 19.60, "lng": 84.65}]
    dry = client.post("/coverage", json={"bases": b, "threshold_min": 6, "include_segments": False}).json()
    wet = client.post("/coverage", json={"bases": b, "threshold_min": 6, "condition": "rain", "include_segments": False}).json()
    assert wet["crash_points_covered_pct"] <= dry["crash_points_covered_pct"]


def test_mclp_improves_coverage():
    r = client.post("/optimize", json={"existing": [{"id": "a", "lat": 19.55, "lng": 84.60}], "new_sites": 2, "threshold_min": 6, "candidate_spacing_km": 2}).json()
    assert r["status"] == "Optimal"
    assert len(r["new_sites"]) == 2
    assert r["covered_after_pct"] > r["covered_before_pct"]


def test_whatif_delta():
    r = client.post("/whatif", json={"bases": [{"id": "a", "lat": 19.55, "lng": 84.60}], "add": [{"id": "n", "lat": 19.60, "lng": 84.70}], "threshold_min": 6}).json()
    assert r["delta_crash_pct"] > 0


def test_no_graph_returns_503():
    geo.set_network(None)
    orig = geo.GRAPH_PATH
    geo.GRAPH_PATH = geo.Path("does-not-exist.graphml")
    try:
        assert client.post("/route", json={"origin": {"lat": 1, "lng": 1}, "destination": {"lat": 1, "lng": 1}}).status_code == 503
    finally:
        geo.GRAPH_PATH = orig
