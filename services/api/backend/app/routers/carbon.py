from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import models as db
from ..deps import get_db
from ..microgrid import plant
from ..microgrid.cluster import annual_potential

router = APIRouter(prefix="/api/carbon", tags=["carbon"])

SCOPE2_FUEL = "grid_electricity"


@router.get("/factories/{factory_id}/ledger")
def ledger(factory_id: str, session: Session = Depends(get_db)):
    """Monthly Scope 1 and Scope 2 (location-based) for one factory, plus what a site microgrid
    would remove from Scope 2. Scope 3 is not covered."""
    f = session.get(db.Factory, factory_id)
    if f is None:
        raise HTTPException(404, f"factory '{factory_id}' not found")

    rows = session.execute(
        select(
            db.EmissionRecord.month, db.EmissionRecord.fuel_key,
            func.sum(db.EmissionRecord.co2e_t), func.min(db.EmissionRecord.emission_factor_kgco2e_per_unit),
            func.min(db.EmissionRecord.emission_factor_source),
        )
        .join(db.Equipment, db.EmissionRecord.equipment_id == db.Equipment.id)
        .where(db.Equipment.factory_id == factory_id)
        .group_by(db.EmissionRecord.month, db.EmissionRecord.fuel_key)
    ).all()

    monthly: dict[str, dict[str, float]] = {}
    fuels: dict[str, dict] = {}
    for month, fuel, t, ef, src in rows:
        m = monthly.setdefault(month, {"scope1_tco2e": 0.0, "scope2_tco2e": 0.0})
        m["scope2_tco2e" if fuel == SCOPE2_FUEL else "scope1_tco2e"] += float(t)
        fl = fuels.setdefault(fuel, {"fuel": fuel, "scope": 2 if fuel == SCOPE2_FUEL else 1, "tco2e": 0.0,
                                      "emission_factor": float(ef), "source": src})
        fl["tco2e"] += float(t)

    series = [{"month": k, "scope1_tco2e": round(v["scope1_tco2e"], 2), "scope2_tco2e": round(v["scope2_tco2e"], 2)}
              for k, v in sorted(monthly.items())]
    s1 = sum(v["scope1_tco2e"] for v in monthly.values())
    s2 = sum(v["scope2_tco2e"] for v in monthly.values())
    total = s1 + s2
    months = len(monthly)

    out = {
        "factory": {"id": f.id, "name": f.name, "cluster_id": f.cluster_id, "sector": f.sector,
                    "output_tonnes_per_year": f.output_tonnes_per_year, "data_source": f.data_source},
        "period_months": months,
        "totals": {
            "scope1_tco2e": round(s1, 1), "scope2_tco2e": round(s2, 1), "total_tco2e": round(total, 1),
            "scope2_share": round(s2 / total, 3) if total else 0.0,
            "kgco2e_per_tonne_output": (round(total * 1000 / f.output_tonnes_per_year * 12 / months, 1)
                                       if f.output_tonnes_per_year and months else None),
        },
        "monthly": series,
        "fuels": sorted((dict(v, tco2e=round(v["tco2e"], 1)) for v in fuels.values()), key=lambda v: -v["tco2e"]),
        "microgrid": None,
        "method": "Location-based Scope 2 = grid kWh x CEA v19.0 factor; Scope 1 = fuel quantity x IPCC 2006 factor. Scope 3 is not covered.",
    }

    annual = plant.annual_electricity_kwh(session, factory_id)
    if annual and s2 > 0:
        pot = annual_potential(plant.daily_kwh_from_annual(annual), f.lat, f.lon)
        annualised_s2 = s2 / months * 12
        out["microgrid"] = {
            "sizing": pot["sizing"],
            "tco2e_avoided_per_year": round(pot["tco2e_avoided_per_year"], 1),
            "cost_saved_inr_per_year": round(pot["cost_saved_inr_per_year"]),
            "scope2_after_tco2e_per_year": round(max(0.0, annualised_s2 - pot["tco2e_avoided_per_year"]), 1),
            "basis": pot["basis"],
        }
    return out
