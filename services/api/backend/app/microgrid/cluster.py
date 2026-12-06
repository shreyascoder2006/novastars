"""Cluster-scale microgrid potential: one shared PV + battery plant serving an industrial cluster."""
from __future__ import annotations

from . import plant
from .service import SimInputs, run
from .sources import SEASON_MONTHS, suggest_sizing


def annual_potential(daily_kwh: float, lat: float, lon: float, solar_share: float = 0.30, battery_share: float = 0.12) -> dict:
    """Optimised dispatch of a shared microgrid, averaged over one representative day per
    season and scaled to the working year. Indicative: it assumes the cluster's load follows the
    two-shift template and ignores network losses, land and interconnection cost."""
    size = suggest_sizing(daily_kwh, solar_share, battery_share)
    load = plant.template_load(daily_kwh)
    days = []
    for month in SEASON_MONTHS:
        r = run(SimInputs(
            load_kw=load, solar_kwp=size["solar_kwp"], battery_kwh=size["battery_kwh"], battery_kw=size["battery_kw"],
            month=month, lat=lat, lon=lon,
        ))
        days.append(r["deltas"])
    n = len(days)
    avg = lambda k: sum(d[k] for d in days) / n
    working = plant.WORKING_DAYS_PER_YEAR
    return {
        "sizing": size,
        "cost_saved_inr_per_year": avg("cost_saved_per_day_inr") * working,
        "tco2e_avoided_per_year": avg("kg_co2e_avoided_per_day") * working / 1000,
        "peak_reduction_pct": avg("peak_reduction_pct"),
        "basis": f"Mean of {n} seasonal days x {working} working days",
    }
