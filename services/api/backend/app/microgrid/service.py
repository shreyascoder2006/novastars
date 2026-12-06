"""Compose profiles + dispatch into one simulation, shared by the API routers."""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

from . import dispatch as dp
from .profiles import (
    CEA_V19_GRID_KG_PER_KWH, DEFAULT_TARIFF, DT_H, STEPS, TariffBlock,
    carbon_intensity_vector, solar_profile_per_kwp, step_hours, tariff_vector,
)

DEFAULT_LAT, DEFAULT_LON = 22.3, 71.2  # central Gujarat; callers pass the real site coordinates


@dataclass
class SimInputs:
    load_kw: np.ndarray
    solar_kwp: float = 60.0
    battery_kwh: float = 120.0
    battery_kw: float = 40.0
    round_trip_efficiency: float = 0.90
    battery_wear_inr_per_kwh: float = 2.0
    grid_charging: bool = True
    month: int = 4
    lat: float = DEFAULT_LAT
    lon: float = DEFAULT_LON
    cloud_factor: float = 0.85
    performance_ratio: float = 0.80
    tariff: tuple[TariffBlock, ...] = DEFAULT_TARIFF
    export_inr_per_kwh: float = 2.5
    demand_inr_per_kva_month: float = 350.0
    power_factor: float = 0.95
    grid_kg_per_kwh: float = CEA_V19_GRID_KG_PER_KWH
    ci_shape_strength: float = 1.0
    carbon_shadow_inr_per_kg: float = 0.9  # ~INR 900 per tCO2e, the indicative CCTS price used in Induscope


def run(inp: SimInputs) -> dict:
    load = np.asarray(inp.load_kw, dtype=float)
    if load.shape != (STEPS,):
        raise ValueError(f"load must have {STEPS} steps, got {load.shape}")
    pv = inp.solar_kwp * solar_profile_per_kwp(
        inp.month, inp.lat, inp.lon, performance_ratio=inp.performance_ratio, cloud_factor=inp.cloud_factor,
    )
    battery = dp.BatterySpec(
        energy_kwh=inp.battery_kwh, power_kw=inp.battery_kw, round_trip_efficiency=inp.round_trip_efficiency,
        wear_inr_per_kwh=inp.battery_wear_inr_per_kwh, grid_charging=inp.grid_charging,
    )
    no_battery = dp.BatterySpec()
    eco = dp.Economics(
        price_inr_per_kwh=tariff_vector(inp.tariff),
        ci_kg_per_kwh=carbon_intensity_vector(inp.grid_kg_per_kwh, inp.ci_shape_strength),
        export_inr_per_kwh=inp.export_inr_per_kwh,
        demand_inr_per_kva_month=inp.demand_inr_per_kva_month,
        power_factor=inp.power_factor,
        carbon_shadow_inr_per_kg=inp.carbon_shadow_inr_per_kg,
    )
    zero_pv = np.zeros(STEPS)
    scenarios = {
        "grid_only": (dp.grid_only(load), no_battery, zero_pv),
        "solar_only": (dp.rule_based(load, pv, no_battery), no_battery, pv),
        "naive_battery": (dp.rule_based(load, pv, battery), battery, pv),
        "optimized": (dp.optimize(load, pv, battery, eco), battery, pv),
    }
    out_scen: dict[str, dict] = {}
    for name, (d, bat, pv_s) in scenarios.items():
        resid = dp.check_balance(load, d)
        if resid > 1e-4:  # never return a dispatch that breaks conservation of energy
            raise RuntimeError(f"{name} dispatch violates power balance by {resid:.4f} kW")
        out_scen[name] = {
            "metrics": dp.score(load, pv_s, bat, eco, d),
            "series": {
                "grid_kw": d.grid_kw, "export_kw": d.export_kw, "pv_used_kw": d.pv_used_kw,
                "charge_kw": d.charge_kw, "discharge_kw": d.discharge_kw, "soc_kwh": d.soc_kwh,
            },
        }
    base = out_scen["grid_only"]["metrics"]
    opt = out_scen["optimized"]["metrics"]
    naive = out_scen["naive_battery"]["metrics"]
    deltas = {
        "cost_saved_per_day_inr": base["total_cost_inr"] - opt["total_cost_inr"],
        "kg_co2e_avoided_per_day": base["kg_co2e"] - opt["kg_co2e"],
        "peak_reduction_kw": base["peak_grid_kw"] - opt["peak_grid_kw"],
        "peak_reduction_pct": (1 - opt["peak_grid_kw"] / base["peak_grid_kw"]) * 100 if base["peak_grid_kw"] else 0.0,
        "optimizer_vs_naive_cost_inr": naive["total_cost_inr"] - opt["total_cost_inr"],
        "optimizer_vs_naive_kg_co2e": naive["kg_co2e"] - opt["kg_co2e"],
    }
    return {
        "hours": step_hours(),
        "inputs": {
            "load_kw": load, "solar_kw": pv, "price_inr_per_kwh": eco.price_inr_per_kwh,
            "ci_kg_per_kwh": eco.ci_kg_per_kwh,
        },
        "scenarios": out_scen,
        "deltas": deltas,
        "solar_yield_kwh_per_kwp_day": float(pv.sum() * DT_H / inp.solar_kwp) if inp.solar_kwp > 0 else 0.0,
    }


def to_jsonable(x):
    """numpy arrays to rounded lists, recursively."""
    if isinstance(x, np.ndarray):
        return [round(float(v), 3) for v in x]
    if isinstance(x, dict):
        return {k: to_jsonable(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [to_jsonable(v) for v in x]
    if isinstance(x, (np.floating, float)):
        return round(float(x), 3)
    return x


PROVENANCE = [
    {"input": "Solar output", "kind": "simulated", "basis": "Clear-sky irradiance model on a south-facing tilted plane x performance ratio x cloud factor. Not PVGIS."},
    {"input": "Grid carbon intensity", "kind": "calculated", "basis": "Annual mean 0.727 kgCO2/kWh from CEA CO2 Baseline Database v19.0; the hourly shape around it is illustrative."},
    {"input": "Tariff and demand charge", "kind": "simulated", "basis": "Editable demo values. Replace with your tariff order."},
    {"input": "Dispatch", "kind": "calculated", "basis": "Exact linear programme (HiGHS) over 96 fifteen-minute steps; power balance is verified on every run."},
    {"input": "Plant load", "kind": "simulated", "basis": "Synthetic demo plant, or a seeded synthetic factory's annual electricity spread over a two-shift template."},
]
