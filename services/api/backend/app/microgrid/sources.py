"""Where a simulation's load comes from, with sensible equipment sizing for that load."""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from sqlalchemy.orm import Session

from ..db import models as db
from . import plant
from .service import DEFAULT_LAT, DEFAULT_LON

SEASON_MONTHS = (1, 4, 7, 10)  # one representative day per season stands in for the year
SOLAR_YIELD_KWH_PER_KWP_DAY = 5.0  # rough planning figure used only to size equipment


class SourceError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


@dataclass
class Source:
    kind: str
    name: str
    load_kw: np.ndarray
    lat: float
    lon: float
    daily_kwh: float
    notes: list[str]
    breakdown: dict | None = None


def suggest_sizing(daily_kwh: float, solar_share: float = 0.30, battery_share: float = 0.12) -> dict:
    """PV sized to generate `solar_share` of daily energy; a ~3-hour battery holding
    `battery_share` of daily energy. A starting point, not an engineering design."""
    kwp = solar_share * daily_kwh / SOLAR_YIELD_KWH_PER_KWP_DAY
    kwh = battery_share * daily_kwh
    return {"solar_kwp": round(kwp, 1), "battery_kwh": round(kwh, 1), "battery_kw": round(kwh / 3, 1)}


def build_source(session: Session, kind: str, factory_id: str | None, efficiency_fixes: bool = False,
                 daily_kwh: float | None = None) -> Source:
    if kind == "demo_plant":
        b = plant.demo_plant_breakdown(efficiency_fixes)
        return Source(
            kind=kind, name="Demo Plant 01", load_kw=plant.demo_plant_load(efficiency_fixes),
            lat=DEFAULT_LAT, lon=DEFAULT_LON, daily_kwh=b["total_kwh"],
            notes=[
                "Nine consumers with stated rated power, load factor and hours (synthetic).",
                "Roof fit is about 13 kWp on the demo building; larger arrays assume carport or ground mounting.",
            ],
            breakdown=b,
        )
    if kind == "custom":
        if not daily_kwh:
            raise SourceError(422, "daily_kwh is required when source.type is 'custom'")
        return Source(
            kind=kind, name="Your plant", load_kw=plant.template_load(daily_kwh), lat=DEFAULT_LAT, lon=DEFAULT_LON,
            daily_kwh=daily_kwh,
            notes=["Daily energy comes from your bill; the within-day shape is a two-shift template."],
        )
    if kind == "factory":
        if not factory_id:
            raise SourceError(422, "factory_id is required when source.type is 'factory'")
        f = session.get(db.Factory, factory_id)
        if f is None:
            raise SourceError(404, f"factory '{factory_id}' not found")
        annual = plant.annual_electricity_kwh(session, factory_id)
        if not annual:
            raise SourceError(422, f"factory '{factory_id}' has no grid electricity records")
        daily = plant.daily_kwh_from_annual(annual)
        return Source(
            kind=kind, name=f.name, load_kw=plant.template_load(daily), lat=f.lat, lon=f.lon, daily_kwh=daily,
            notes=[
                f"Annual grid electricity {annual / 1000:,.0f} MWh from seeded {f.data_source} records, "
                f"spread over {plant.WORKING_DAYS_PER_YEAR} working days.",
                "The within-day shape is a two-shift template; only the daily energy comes from the data.",
            ],
        )
    raise SourceError(422, f"unknown source type '{kind}'")
