from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import models as db
from ..deps import get_db
from ..microgrid import plant
from ..microgrid.cluster import annual_potential

router = APIRouter(prefix="/api/city", tags=["city"])

MIN_CELL = 3  # k-anonymity: a cluster with fewer factories is reported without numbers
SCOPE2_FUEL = "grid_electricity"


@router.get("/overview")
def overview(
    solar_share: float = Query(0.30, ge=0, le=0.8, description="Share of daily electricity the shared PV plant should generate"),
    battery_share: float = Query(0.12, ge=0, le=0.5, description="Battery energy as a share of daily electricity"),
    session: Session = Depends(get_db),
):
    """Industrial clusters as city districts: emissions by scope plus what a shared solar and
    battery microgrid could do for each. Clusters below the k-anonymity floor return no numbers."""
    em = session.execute(
        select(db.Factory.cluster_id, db.EmissionRecord.fuel_key, func.sum(db.EmissionRecord.co2e_t))
        .join(db.Equipment, db.EmissionRecord.equipment_id == db.Equipment.id)
        .join(db.Factory, db.Equipment.factory_id == db.Factory.id)
        .group_by(db.Factory.cluster_id, db.EmissionRecord.fuel_key)
    ).all()
    months = session.scalar(select(func.count(func.distinct(db.EmissionRecord.month)))) or 0
    scope: dict[str, dict[str, float]] = {}
    for cid, fuel, t in em:
        s = scope.setdefault(cid, {"s1": 0.0, "s2": 0.0})
        s["s2" if fuel == SCOPE2_FUEL else "s1"] += float(t)
    elec = plant.cluster_annual_electricity_kwh(session)

    clusters = []
    totals = {"tco2e": 0.0, "scope1": 0.0, "scope2": 0.0, "avoided": 0.0, "saved": 0.0, "factories": 0}
    for c in session.scalars(select(db.Cluster)).all():
        e = elec.get(c.id, {"kwh": 0.0, "factories": 0, "with_data": 0})
        row = {
            "id": c.id, "name": c.name, "district": c.district, "lat": c.lat, "lon": c.lon,
            "dominant_sectors": c.dominant_sectors, "factory_count": e["factories"],
            "suppressed": e["factories"] < MIN_CELL,
        }
        totals["factories"] += e["factories"]
        if not row["suppressed"]:
            s = scope.get(c.id, {"s1": 0.0, "s2": 0.0})
            total = s["s1"] + s["s2"]
            row.update({
                "scope1_tco2e": round(s["s1"], 1), "scope2_tco2e": round(s["s2"], 1), "total_tco2e": round(total, 1),
                "scope2_share": round(s["s2"] / total, 3) if total else 0.0,
                "electricity_mwh": round(e["kwh"] / 1000, 1),
            })
            if e["kwh"] > 0:
                pot = annual_potential(plant.daily_kwh_from_annual(e["kwh"]), c.lat, c.lon, solar_share, battery_share)
                row["microgrid"] = {
                    "solar_kwp": pot["sizing"]["solar_kwp"], "battery_kwh": pot["sizing"]["battery_kwh"],
                    "battery_kw": pot["sizing"]["battery_kw"],
                    "cost_saved_inr_per_year": round(pot["cost_saved_inr_per_year"]),
                    "tco2e_avoided_per_year": round(pot["tco2e_avoided_per_year"], 1),
                    "peak_reduction_pct": round(pot["peak_reduction_pct"], 1),
                    "share_of_scope2_avoided": round(pot["tco2e_avoided_per_year"] / s["s2"], 3) if s["s2"] else 0.0,
                }
                totals["avoided"] += pot["tco2e_avoided_per_year"]
                totals["saved"] += pot["cost_saved_inr_per_year"]
            totals["tco2e"] += total
            totals["scope1"] += s["s1"]
            totals["scope2"] += s["s2"]
        clusters.append(row)

    clusters.sort(key=lambda r: r.get("total_tco2e", -1), reverse=True)
    return {
        "period_months": months,
        "min_cell": MIN_CELL,
        "assumptions": {"solar_share": solar_share, "battery_share": battery_share},
        "totals": {
            "factories": totals["factories"], "tco2e": round(totals["tco2e"], 1),
            "scope1_tco2e": round(totals["scope1"], 1), "scope2_tco2e": round(totals["scope2"], 1),
            "microgrid_tco2e_avoided_per_year": round(totals["avoided"], 1),
            "microgrid_cost_saved_inr_per_year": round(totals["saved"]),
        },
        "clusters": clusters,
        "notes": [
            "Emissions are computed from synthetic factory records and cited emission factors (CEA v19.0, IPCC 2006).",
            "Microgrid potential is a modelled estimate: optimised dispatch of one shared PV + battery plant per cluster.",
            "Each cluster is treated as one meter. Sharing solar and storage across separately metered plants needs virtual net metering, which depends on state regulation.",
            f"Clusters with fewer than {MIN_CELL} factories are shown without numbers (k-anonymity).",
        ],
    }
