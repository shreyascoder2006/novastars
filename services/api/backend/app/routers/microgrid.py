from __future__ import annotations

from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..deps import get_db
from ..microgrid import plant
from ..microgrid.profiles import DEFAULT_TARIFF, TariffBlock
from ..microgrid.service import PROVENANCE, SimInputs, run, to_jsonable
from ..microgrid.sources import SEASON_MONTHS, SourceError, build_source, suggest_sizing

router = APIRouter(prefix="/api/microgrid", tags=["microgrid"])


class SourceIn(BaseModel):
    type: Literal["demo_plant", "factory", "custom"] = "demo_plant"
    factory_id: Optional[str] = None
    daily_kwh: Optional[float] = Field(None, gt=0, le=1_000_000)  # custom only, e.g. read from a bill
    efficiency_fixes: bool = False  # demo plant only: fix compressor leaks and idle running first


class TariffBlockIn(BaseModel):
    start_h: float = Field(ge=0, le=24)
    end_h: float = Field(ge=0, le=24)
    price: float = Field(ge=0, le=50)


class MicrogridIn(BaseModel):
    source: SourceIn = SourceIn()
    solar_kwp: float = Field(60, ge=0, le=100_000)
    battery_kwh: float = Field(120, ge=0, le=500_000)
    battery_kw: float = Field(40, ge=0, le=200_000)
    round_trip_efficiency: float = Field(0.90, ge=0.5, le=1.0)
    battery_wear_inr_per_kwh: float = Field(2.0, ge=0, le=50)
    grid_charging: bool = True
    month: int = Field(4, ge=1, le=12)
    cloud_factor: float = Field(0.85, ge=0.3, le=1.0)
    carbon_shadow_inr_per_kg: float = Field(0.9, ge=0, le=50)
    demand_inr_per_kva_month: float = Field(350, ge=0, le=5000)
    export_inr_per_kwh: float = Field(2.5, ge=0, le=20)
    tariff: Optional[list[TariffBlockIn]] = None


@router.get("/defaults")
def defaults():
    """Default assumptions, so the UI can show exactly what it is running on."""
    return {
        "tariff": [{"start_h": b.start_h, "end_h": b.end_h, "price": b.price} for b in DEFAULT_TARIFF],
        "season_months": list(SEASON_MONTHS),
        "working_days_per_year": plant.WORKING_DAYS_PER_YEAR,
        "provenance": PROVENANCE,
    }


@router.get("/source")
def source_info(type: Literal["demo_plant", "factory"] = "demo_plant", factory_id: str | None = None,
                efficiency_fixes: bool = False, session: Session = Depends(get_db)):
    """Describe a load source and suggest equipment sizing for it."""
    try:
        s = build_source(session, type, factory_id, efficiency_fixes)
    except SourceError as e:
        raise HTTPException(e.status, e.message)
    return {
        "kind": s.kind, "name": s.name, "daily_kwh": round(s.daily_kwh, 1), "peak_kw": round(float(s.load_kw.max()), 1),
        "lat": s.lat, "lon": s.lon, "notes": s.notes, "breakdown": to_jsonable(s.breakdown) if s.breakdown else None,
        "suggested": suggest_sizing(s.daily_kwh),
    }


@router.post("/simulate")
def simulate(body: MicrogridIn, session: Session = Depends(get_db)):
    try:
        s = build_source(session, body.source.type, body.source.factory_id, body.source.efficiency_fixes, body.source.daily_kwh)
    except SourceError as e:
        raise HTTPException(e.status, e.message)
    tariff = tuple(TariffBlock(b.start_h, b.end_h, b.price) for b in body.tariff) if body.tariff else DEFAULT_TARIFF
    try:
        result = run(SimInputs(
            load_kw=s.load_kw, solar_kwp=body.solar_kwp, battery_kwh=body.battery_kwh, battery_kw=body.battery_kw,
            round_trip_efficiency=body.round_trip_efficiency, battery_wear_inr_per_kwh=body.battery_wear_inr_per_kwh,
            grid_charging=body.grid_charging, month=body.month, lat=s.lat, lon=s.lon, cloud_factor=body.cloud_factor,
            tariff=tariff, export_inr_per_kwh=body.export_inr_per_kwh,
            demand_inr_per_kva_month=body.demand_inr_per_kva_month, carbon_shadow_inr_per_kg=body.carbon_shadow_inr_per_kg,
        ))
    except (RuntimeError, ValueError) as e:
        raise HTTPException(500, f"simulation failed: {e}")
    days = plant.WORKING_DAYS_PER_YEAR
    d = result["deltas"]
    result["source"] = {
        "kind": s.kind, "name": s.name, "daily_kwh": s.daily_kwh, "notes": s.notes,
        "breakdown": s.breakdown,
    }
    result["indicative_annual"] = {
        "basis": f"One representative day in the chosen month x {days} working days. Indicative only.",
        "cost_saved_inr": d["cost_saved_per_day_inr"] * days,
        "tco2e_avoided": d["kg_co2e_avoided_per_day"] * days / 1000,
    }
    result["provenance"] = PROVENANCE
    return to_jsonable(result)
