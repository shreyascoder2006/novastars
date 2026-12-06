"""Dispatch of a site microgrid (grid + solar + battery) over one representative day.

Four controllers are compared on identical inputs so the value of optimisation is visible:

* grid_only      - no solar, no battery
* solar_only     - solar first, surplus exported, no battery
* naive_battery  - the usual self-consumption rule: charge from surplus solar, discharge to
                   cover deficits, never look ahead
* optimized      - a linear programme over the whole day (scipy / HiGHS): it minimises
                   energy cost + maximum-demand charge + battery wear + a shadow price on
                   grid carbon, subject to power balance and battery limits

All four are scored by the same `score()` so the comparison is like for like. The LP is exact
for the inputs it is given; the inputs themselves (solar, tariff, carbon intensity) are the
modelled series described in profiles.py.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy.optimize import linprog

from .profiles import DT_H, STEPS


@dataclass(frozen=True)
class BatterySpec:
    energy_kwh: float = 0.0
    power_kw: float = 0.0
    round_trip_efficiency: float = 0.90
    soc_min: float = 0.10  # fraction of energy_kwh
    soc_max: float = 0.95
    soc_start: float = 0.50
    wear_inr_per_kwh: float = 2.0  # cost of each kWh discharged (capex / lifetime throughput)
    grid_charging: bool = True

    @property
    def eta(self) -> float:
        return float(np.sqrt(self.round_trip_efficiency))

    @property
    def present(self) -> bool:
        return self.energy_kwh > 0 and self.power_kw > 0


@dataclass(frozen=True)
class Economics:
    price_inr_per_kwh: np.ndarray  # per step
    ci_kg_per_kwh: np.ndarray  # per step
    export_inr_per_kwh: float = 2.5
    demand_inr_per_kva_month: float = 350.0
    power_factor: float = 0.95
    carbon_shadow_inr_per_kg: float = 0.0  # decision weight only, never counted as cash


@dataclass
class Dispatch:
    """All series are kW (or kWh for soc) per 15-minute step."""
    grid_kw: np.ndarray
    export_kw: np.ndarray
    pv_used_kw: np.ndarray  # solar consumed on site or exported
    charge_kw: np.ndarray
    discharge_kw: np.ndarray
    soc_kwh: np.ndarray  # state of charge at the END of each step


def _empty(load: np.ndarray) -> np.ndarray:
    return np.zeros_like(load, dtype=float)


def grid_only(load: np.ndarray) -> Dispatch:
    z = _empty(load)
    return Dispatch(load.astype(float).copy(), z.copy(), z.copy(), z.copy(), z.copy(), z.copy())


def rule_based(load: np.ndarray, pv: np.ndarray, battery: BatterySpec) -> Dispatch:
    """Solar first; charge a battery from surplus; discharge to cover the deficit."""
    n = len(load)
    grid, exp, used, chg, dis, soc_series = (np.zeros(n) for _ in range(6))
    cap = battery.energy_kwh
    smin, smax = battery.soc_min * cap, battery.soc_max * cap
    soc = battery.soc_start * cap
    eta = battery.eta
    for t in range(n):
        direct = min(pv[t], load[t])
        surplus = pv[t] - direct
        deficit = load[t] - direct
        c = d = 0.0
        if battery.present:
            c = min(surplus, battery.power_kw, max(0.0, (smax - soc) / (eta * DT_H)))
            d = min(deficit, battery.power_kw, max(0.0, (soc - smin) * eta / DT_H))
            soc += (eta * c - d / eta) * DT_H
        used[t] = direct + surplus  # all PV is either used on site, stored or exported
        exp[t] = surplus - c
        grid[t] = deficit - d
        chg[t], dis[t], soc_series[t] = c, d, soc
    return Dispatch(grid, exp, used, chg, dis, soc_series)


def optimize(load: np.ndarray, pv: np.ndarray, battery: BatterySpec, eco: Economics) -> Dispatch:
    """Exact LP dispatch. Raises RuntimeError if the solver cannot find an optimum."""
    T = len(load)
    # variable layout, each block of length T: g e c d u s, then one scalar P (peak grid kW)
    G, E, C, D, U, S = (i * T for i in range(6))
    P = 6 * T
    n = 6 * T + 1

    cap = battery.energy_kwh if battery.present else 0.0
    pmax = battery.power_kw if battery.present else 0.0
    smin, smax = battery.soc_min * cap, battery.soc_max * cap
    soc0 = min(max(battery.soc_start * cap, smin), smax)
    eta = battery.eta

    cost = np.zeros(n)
    cost[G:G + T] = (eco.price_inr_per_kwh + eco.carbon_shadow_inr_per_kg * eco.ci_kg_per_kwh) * DT_H
    cost[E:E + T] = -eco.export_inr_per_kwh * DT_H
    cost[D:D + T] = battery.wear_inr_per_kwh * DT_H + 1e-6  # tiny terms stop pointless cycling
    cost[C:C + T] = 1e-6
    cost[P] = eco.demand_inr_per_kva_month / 30.0 / eco.power_factor  # one day's share of the monthly charge

    # equality: power balance (T rows) and battery energy dynamics (T rows)
    a_eq = np.zeros((2 * T, n))
    b_eq = np.zeros(2 * T)
    for t in range(T):
        a_eq[t, U + t] = 1
        a_eq[t, G + t] = 1
        a_eq[t, D + t] = 1
        a_eq[t, C + t] = -1
        a_eq[t, E + t] = -1
        b_eq[t] = load[t]
        r = T + t
        a_eq[r, S + t] = 1
        if t > 0:
            a_eq[r, S + t - 1] = -1
        else:
            b_eq[r] = soc0
        a_eq[r, C + t] = -eta * DT_H
        a_eq[r, D + t] = DT_H / eta

    # inequalities: grid <= peak, export <= solar used, (optional) charge only from solar, end SoC >= start SoC
    rows = 2 * T + (T if not battery.grid_charging else 0) + 1
    a_ub = np.zeros((rows, n))
    b_ub = np.zeros(rows)
    for t in range(T):
        a_ub[t, G + t] = 1
        a_ub[t, P] = -1
        a_ub[T + t, E + t] = 1
        a_ub[T + t, U + t] = -1
    r = 2 * T
    if not battery.grid_charging:
        for t in range(T):
            a_ub[r + t, C + t] = 1
            a_ub[r + t, U + t] = -1
        r += T
    a_ub[r, S + T - 1] = -1
    b_ub[r] = -soc0

    bounds: list[tuple[float, float | None]] = []
    bounds += [(0, None)] * T                      # g
    bounds += [(0, None)] * T                      # e
    bounds += [(0, pmax)] * T                      # c
    bounds += [(0, pmax)] * T                      # d
    bounds += [(0, float(max(pv[t], 0.0))) for t in range(T)]  # u
    bounds += [(smin, smax)] * T                   # s
    bounds += [(0, None)]                          # P

    res = linprog(cost, A_ub=a_ub, b_ub=b_ub, A_eq=a_eq, b_eq=b_eq, bounds=bounds, method="highs")
    if not res.success:
        raise RuntimeError(f"dispatch LP failed: {res.message}")
    x = res.x
    clean = lambda v: np.where(np.abs(v) < 1e-7, 0.0, v)
    return Dispatch(
        grid_kw=clean(x[G:G + T]), export_kw=clean(x[E:E + T]), pv_used_kw=clean(x[U:U + T]),
        charge_kw=clean(x[C:C + T]), discharge_kw=clean(x[D:D + T]), soc_kwh=clean(x[S:S + T]),
    )


def score(load: np.ndarray, pv: np.ndarray, battery: BatterySpec, eco: Economics, d: Dispatch) -> dict:
    """Cash cost and carbon of a dispatch. The carbon shadow price is NOT included in cash."""
    grid_kwh = float(d.grid_kw.sum() * DT_H)
    energy_cost = float((eco.price_inr_per_kwh * d.grid_kw).sum() * DT_H)
    peak_kw = float(d.grid_kw.max()) if len(d.grid_kw) else 0.0
    demand_cost = eco.demand_inr_per_kva_month / 30.0 * peak_kw / eco.power_factor
    export_kwh = float(d.export_kw.sum() * DT_H)
    export_revenue = eco.export_inr_per_kwh * export_kwh
    discharged_kwh = float(d.discharge_kw.sum() * DT_H)
    wear = battery.wear_inr_per_kwh * discharged_kwh
    kg = float((eco.ci_kg_per_kwh * d.grid_kw).sum() * DT_H)
    # Like-for-like across controllers: a battery that ends the day emptier than it started has
    # borrowed energy. Charge that shortfall at the day's cheapest price (the most favourable
    # refill), and credit any surplus the same way; carbon at the day's mean intensity.
    soc_adj_inr = soc_adj_kg = 0.0
    if battery.present and len(d.soc_kwh):
        shortfall = battery.soc_start * battery.energy_kwh - float(d.soc_kwh[-1])
        soc_adj_inr = shortfall / battery.eta * float(eco.price_inr_per_kwh.min())
        soc_adj_kg = shortfall / battery.eta * float(eco.ci_kg_per_kwh.mean())
        kg += soc_adj_kg
    load_kwh = float(load.sum() * DT_H)
    pv_kwh = float(pv.sum() * DT_H)
    on_site_solar = float(d.pv_used_kw.sum() * DT_H) - export_kwh
    return {
        "load_kwh": load_kwh,
        "grid_kwh": grid_kwh,
        "solar_available_kwh": pv_kwh,
        "solar_to_site_kwh": on_site_solar,
        "solar_exported_kwh": export_kwh,
        "solar_curtailed_kwh": max(0.0, pv_kwh - float(d.pv_used_kw.sum() * DT_H)),
        "battery_discharged_kwh": discharged_kwh,
        "peak_grid_kw": peak_kw,
        "energy_cost_inr": energy_cost,
        "demand_cost_inr": demand_cost,
        "export_revenue_inr": export_revenue,
        "battery_wear_inr": wear,
        "stored_energy_adjustment_inr": soc_adj_inr,
        "total_cost_inr": energy_cost + demand_cost + wear - export_revenue + soc_adj_inr,
        "kg_co2e": kg,
        "grid_share": grid_kwh / load_kwh if load_kwh else 0.0,
    }


def check_balance(load: np.ndarray, d: Dispatch, tol: float = 1e-5) -> float:
    """Largest absolute power-balance residual (kW). Used by tests and as a runtime guard."""
    resid = d.pv_used_kw + d.grid_kw + d.discharge_kw - d.charge_kw - d.export_kw - load
    return float(np.abs(resid).max())
