"""API tests. They need the seeded database:  cd backend && python -m alembic upgrade head && python -m app.db.seed_loader"""
from __future__ import annotations

import sys
import warnings
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
warnings.filterwarnings("ignore")

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.routers import city  # noqa: E402


@pytest.fixture(scope="module")
def client():
    c = TestClient(app)
    try:
        ok = len(c.get("/api/factories/summary").json()) > 0
    except Exception:
        ok = False
    if not ok:
        pytest.skip("database not seeded; run the seed loader first")
    return c


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_demo_plant_simulation_shape_and_conservation(client):
    r = client.post("/api/microgrid/simulate", json={})
    assert r.status_code == 200
    j = r.json()
    assert len(j["hours"]) == 96
    assert set(j["scenarios"]) == {"grid_only", "solar_only", "naive_battery", "optimized"}
    s = j["scenarios"]["optimized"]["series"]
    for t in range(96):
        resid = s["pv_used_kw"][t] + s["grid_kw"][t] + s["discharge_kw"][t] - s["charge_kw"][t] - s["export_kw"][t] - j["inputs"]["load_kw"][t]
        assert abs(resid) < 0.01
    assert j["deltas"]["cost_saved_per_day_inr"] > 0
    assert j["provenance"]


def test_simulation_rejects_bad_input(client):
    assert client.post("/api/microgrid/simulate", json={"solar_kwp": -5}).status_code == 422
    assert client.post("/api/microgrid/simulate", json={"month": 13}).status_code == 422
    assert client.post("/api/microgrid/simulate", json={"source": {"type": "factory"}}).status_code == 422
    assert client.post("/api/microgrid/simulate", json={"source": {"type": "factory", "factory_id": "nope"}}).status_code == 404


def test_factory_source_and_sizing(client):
    fid = client.get("/api/factories/summary").json()[0]["id"]
    j = client.get("/api/microgrid/source", params={"type": "factory", "factory_id": fid}).json()
    assert j["daily_kwh"] > 0 and j["suggested"]["solar_kwp"] > 0
    r = client.post("/api/microgrid/simulate", json={"source": {"type": "factory", "factory_id": fid}, **{
        k: j["suggested"][k] for k in ("solar_kwp", "battery_kwh", "battery_kw")}})
    assert r.status_code == 200
    assert r.json()["deltas"]["kg_co2e_avoided_per_day"] > 0


def test_efficiency_fixes_lower_the_demo_plant_load(client):
    a = client.get("/api/microgrid/source", params={"type": "demo_plant"}).json()
    b = client.get("/api/microgrid/source", params={"type": "demo_plant", "efficiency_fixes": True}).json()
    assert b["daily_kwh"] < a["daily_kwh"]


def test_city_overview_matches_factory_ledgers(client):
    j = client.get("/api/city/overview").json()
    assert j["totals"]["factories"] == len(client.get("/api/factories/summary").json())
    cluster = next(c for c in j["clusters"] if not c["suppressed"] and c["factory_count"] <= 25)
    ids = [f["id"] for f in client.get(f"/api/clusters/{cluster['id']}/factories").json()]
    total = sum(client.get(f"/api/carbon/factories/{i}/ledger").json()["totals"]["total_tco2e"] for i in ids)
    assert total == pytest.approx(cluster["total_tco2e"], rel=2e-3)
    assert cluster["scope1_tco2e"] + cluster["scope2_tco2e"] == pytest.approx(cluster["total_tco2e"], abs=0.2)


def test_city_overview_suppresses_small_cells(client, monkeypatch):
    monkeypatch.setattr(city, "MIN_CELL", 10_000)
    j = client.get("/api/city/overview").json()
    assert j["clusters"] and all(c["suppressed"] for c in j["clusters"])
    for c in j["clusters"]:
        assert "total_tco2e" not in c and "microgrid" not in c
    assert j["totals"]["tco2e"] == 0


def test_ledger_months_sum_to_totals(client):
    fid = client.get("/api/factories/summary").json()[0]["id"]
    j = client.get(f"/api/carbon/factories/{fid}/ledger").json()
    assert j["period_months"] == len(j["monthly"])
    assert sum(m["scope1_tco2e"] + m["scope2_tco2e"] for m in j["monthly"]) == pytest.approx(j["totals"]["total_tco2e"], abs=0.1 * len(j["monthly"]))
    assert sum(f["tco2e"] for f in j["fuels"]) == pytest.approx(j["totals"]["total_tco2e"], abs=0.1 * len(j["fuels"]))
    assert client.get("/api/carbon/factories/nope/ledger").status_code == 404
