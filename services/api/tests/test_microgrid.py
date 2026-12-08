"""Engine tests for the microgrid optimizer. Run from services/api:  python -m pytest tests -q"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.microgrid import plant, profiles  # noqa: E402
from app.microgrid.service import SimInputs, run  # noqa: E402

DT = profiles.DT_H


def sim(**kw):
    load = kw.pop("load", plant.demo_plant_load())
    return run(SimInputs(load_kw=load, **kw))


def test_tariff_wraps_past_midnight():
    price = profiles.tariff_vector()
    hours = profiles.step_hours()
    assert price[hours < 6].min() == price[hours < 6].max() == 6.5  # 22:00-06:00 block wraps
    assert price[(hours >= 18) & (hours < 22)].max() == 8.5
    assert price[(hours >= 6) & (hours < 18)].max() == 7.5


def test_carbon_intensity_keeps_the_cea_annual_mean():
    ci = profiles.carbon_intensity_vector()
    assert ci.mean() == pytest.approx(profiles.CEA_V19_GRID_KG_PER_KWH, rel=1e-9)
    flat = profiles.carbon_intensity_vector(shape_strength=0)
    assert np.allclose(flat, profiles.CEA_V19_GRID_KG_PER_KWH)


def test_solar_is_zero_at_night_and_plausible_by_day():
    pv = profiles.solar_profile_per_kwp(month=4, lat=22.3, lon=71.2)
    hours = profiles.step_hours()
    assert pv[(hours < 5) | (hours > 19.5)].max() == 0.0
    daily = pv.sum() * DT
    assert 4.0 < daily < 6.5  # kWh per kWp per day for a Gujarat spring day with a cloud factor
    assert 0.5 < pv.max() < 0.85  # kW per kWp at noon
    noon = pv[int(12.5 / DT)]
    assert noon == pv.max() or noon > 0.9 * pv.max()


def test_demo_plant_matches_the_karkhana_energy_model():
    b = plant.demo_plant_breakdown()
    # Karkhana's lib/energy.ts gives about 923 kWh/day for these nine consumers
    assert 915 < b["total_kwh"] < 930
    load = plant.demo_plant_load()
    assert load.sum() * DT == pytest.approx(b["total_kwh"], rel=1e-6)
    # idle 47.3 kWh + leaks 60 kWh of ~923 kWh, the same split Karkhana's energy page shows
    assert b["no_work_share"] == pytest.approx((47.31 + 60.0) / b["total_kwh"], rel=1e-3)


def test_efficiency_fixes_cut_idle_and_leak_energy():
    base = plant.demo_plant_breakdown(False)
    fixed = plant.demo_plant_breakdown(True)
    assert fixed["idle_kwh"] == pytest.approx(base["idle_kwh"] * 0.5)
    assert fixed["off_hour_kwh"] == pytest.approx(base["off_hour_kwh"] * 0.3)
    assert fixed["total_kwh"] < base["total_kwh"]
    assert plant.demo_plant_load(True).sum() < plant.demo_plant_load(False).sum()


@pytest.mark.parametrize("scenario", ["grid_only", "solar_only", "naive_battery", "optimized"])
def test_every_scenario_conserves_energy(scenario):
    r = sim()
    load = r["inputs"]["load_kw"]
    s = r["scenarios"][scenario]["series"]
    resid = s["pv_used_kw"] + s["grid_kw"] + s["discharge_kw"] - s["charge_kw"] - s["export_kw"] - load
    assert np.abs(resid).max() < 1e-4


def test_battery_limits_are_respected():
    r = sim(battery_kwh=100, battery_kw=30)
    s = r["scenarios"]["optimized"]["series"]
    assert s["charge_kw"].max() <= 30 + 1e-6 and s["discharge_kw"].max() <= 30 + 1e-6
    assert s["soc_kwh"].min() >= 10 - 1e-6 and s["soc_kwh"].max() <= 95 + 1e-6
    assert s["soc_kwh"][-1] >= 50 - 1e-6  # ends the day at least as full as it started
    assert np.minimum(s["charge_kw"], s["discharge_kw"]).max() < 1e-3  # no simultaneous charge and discharge


def test_cost_only_optimizer_never_costs_more_than_the_rules():
    r = sim(carbon_shadow_inr_per_kg=0.0)
    m = {k: v["metrics"]["total_cost_inr"] for k, v in r["scenarios"].items()}
    assert m["optimized"] <= m["naive_battery"] + 1e-6
    assert m["optimized"] <= m["solar_only"] + 1e-6
    assert m["optimized"] < m["grid_only"]


def test_without_a_battery_the_optimizer_matches_solar_first():
    r = sim(battery_kwh=0, battery_kw=0, carbon_shadow_inr_per_kg=0.0)
    opt = r["scenarios"]["optimized"]["metrics"]
    rule = r["scenarios"]["solar_only"]["metrics"]
    assert opt["total_cost_inr"] == pytest.approx(rule["total_cost_inr"], rel=1e-4)
    assert opt["kg_co2e"] == pytest.approx(rule["kg_co2e"], rel=1e-4)


def test_a_higher_carbon_price_lowers_emissions():
    cheap = sim(carbon_shadow_inr_per_kg=0.0)["scenarios"]["optimized"]["metrics"]
    dear = sim(carbon_shadow_inr_per_kg=5.0)["scenarios"]["optimized"]["metrics"]
    assert dear["kg_co2e"] <= cheap["kg_co2e"] + 1e-6
    assert dear["total_cost_inr"] >= cheap["total_cost_inr"] - 1e-6  # carbon is bought with cash


def test_peak_demand_falls_when_a_battery_is_added():
    none = sim(solar_kwp=0, battery_kwh=0, battery_kw=0)["scenarios"]["optimized"]["metrics"]["peak_grid_kw"]
    with_batt = sim(solar_kwp=0, battery_kwh=150, battery_kw=50)["scenarios"]["optimized"]["metrics"]["peak_grid_kw"]
    assert with_batt < none


def test_solar_cuts_grid_emissions():
    r = sim()
    assert r["deltas"]["kg_co2e_avoided_per_day"] > 0
    assert r["scenarios"]["solar_only"]["metrics"]["kg_co2e"] < r["scenarios"]["grid_only"]["metrics"]["kg_co2e"]


def test_charging_from_solar_only_is_respected():
    r = sim(grid_charging=False)
    s = r["scenarios"]["optimized"]["series"]
    assert (s["charge_kw"] <= s["pv_used_kw"] + 1e-6).all()


def test_results_are_deterministic():
    a = sim()["scenarios"]["optimized"]["series"]["grid_kw"]
    b = sim()["scenarios"]["optimized"]["series"]["grid_kw"]
    assert np.allclose(a, b)


def test_bad_load_shape_is_rejected():
    with pytest.raises(ValueError):
        run(SimInputs(load_kw=np.zeros(10)))


def test_custom_source_uses_the_daily_energy_it_is_given():
    from app.microgrid.sources import SourceError, build_source

    s = build_source(None, "custom", None, daily_kwh=745.6)
    assert s.load_kw.sum() * DT == pytest.approx(745.6)
    with pytest.raises(SourceError):
        build_source(None, "custom", None)


def test_wave_never_exposes_a_factory_that_does_not_share():
    from app.routers.city import wave_rows

    f = lambda i, consent, kwh: {"id": f"f{i}", "name": f"Factory {i}", "sector": "x", "consent": consent, "daily_kwh": kwh}
    rows, omitted = wave_rows([f(1, True, 10.0), f(2, False, 99.0)])
    assert [r["id"] for r in rows] == ["f1"] and omitted == 1
    rows, omitted = wave_rows([f(1, True, 10.0), f(2, False, 10.0), f(3, False, 20.0), f(4, False, 60.0)])
    assert omitted == 0
    assert [r["daily_kwh"] for r in rows if r["id"].startswith("anon")] == [30.0] * 3
