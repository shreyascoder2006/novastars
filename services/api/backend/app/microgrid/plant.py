"""Site load profiles for the microgrid optimizer.

Two sources:

1. `demo_plant` - the Karkhana AI demo plant: nine consumers with stated rated power, load
   factor and run/idle hours (ported from Karkhana's lib/energy.ts). Daily energy is
   reproduced exactly; the within-day shape is a two-shift pattern (06:00-22:00) with a
   lunch dip, and the compressor's air-leak load runs in the off-hours. Synthetic.
2. `factory_load` - a factory from the Induscope database. Its annual grid electricity
   (kWh, from seeded synthetic energy records) is spread over working days and shaped with
   the same two-shift template. The SHAPE is a template; only the daily energy is data.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import models as db
from .profiles import DT_H, STEPS, step_hours

WORKING_DAYS_PER_YEAR = 300
SHIFT_START_H, SHIFT_END_H = 6.0, 22.0


@dataclass(frozen=True)
class Consumer:
    id: str
    name: str
    group: str  # Production | Utilities | Building
    rated_kw: float
    run_hours: float
    run_load: float
    idle_hours: float
    idle_load: float
    off_hour_load_kw: float = 0.0
    off_hours: float = 0.0


# Ported 1:1 from Karkhana AI lib/energy.ts. All values are stated assumptions (synthetic).
CONSUMERS: tuple[Consumer, ...] = (
    Consumer("cnc-01", "CNC-01", "Production", 15, 13, 0.42, 3, 0.18),
    Consumer("cnc-02", "CNC-02", "Production", 15, 12.5, 0.42, 3.5, 0.18),
    Consumer("cnc-03", "CNC-03", "Production", 20, 14, 0.45, 2, 0.18),
    Consumer("cnc-04", "CNC-04", "Production", 15, 12, 0.46, 4, 0.20),
    Consumer("lathe-05", "LATHE-05", "Production", 11, 9, 0.40, 6, 0.16),
    Consumer("comp-06", "COMP-06", "Utilities", 22, 16, 0.62, 0, 0.0, off_hour_load_kw=7.5, off_hours=8),
    Consumer("pump", "Coolant pumps", "Utilities", 4, 16, 0.70, 0, 0.0),
    Consumer("lights", "Lighting", "Building", 6, 16, 1.00, 0, 0.0),
    Consumer("hvac", "Fans and office AC", "Building", 8, 10, 0.60, 0, 0.0),
)

# Karkhana's stated savings assumptions for the two operational fixes
LEAK_REDUCTION = 0.70  # share of off-hour compressor load removed by fixing leaks
IDLE_REDUCTION = 0.50  # share of idle energy removed by auto power-down


def _shift_mask(hours: np.ndarray) -> np.ndarray:
    return (hours >= SHIFT_START_H) & (hours < SHIFT_END_H)


RESTART_SURGE = 1.30  # warm-up + compressor refill in the first 15 minutes after a restart


def _production_shape(hours: np.ndarray) -> np.ndarray:
    """Relative production intensity across the shift. Breaks dip; the first 15 minutes after
    the shift start and after each break surge, because every machine warms up while the
    compressor refills the receiver. This is the restart peak Karkhana's demand guard targets;
    the surge size is a stated assumption."""
    shape = np.where(_shift_mask(hours), 1.0, 0.0)
    breaks = ((10.0, 10, 0.75), (12.5, 30, 0.55), (14.0, 15, 0.75), (18.0, 10, 0.75), (20.5, 30, 0.55))
    for start, minutes, depth in breaks:
        shape = np.where((hours >= start) & (hours < start + minutes / 60), shape * depth, shape)
    restarts = [SHIFT_START_H] + [start + minutes / 60 for start, minutes, _ in breaks]
    for t0 in restarts:
        shape = np.where((hours >= t0) & (hours < t0 + 0.25), RESTART_SURGE, shape)
    return shape


def _scaled_to_energy(raw_kw: np.ndarray, daily_kwh: float) -> np.ndarray:
    total = float(raw_kw.sum() * DT_H)
    return raw_kw * (daily_kwh / total) if total > 0 else raw_kw


def demo_plant_breakdown(efficiency_fixes: bool = False) -> dict:
    """Daily kWh of the demo plant split into productive, idle and off-hour (leak) energy."""
    productive = idle = off = 0.0
    for c in CONSUMERS:
        productive += c.rated_kw * c.run_load * c.run_hours
        i = c.rated_kw * c.idle_load * c.idle_hours
        o = c.off_hour_load_kw * c.off_hours
        if efficiency_fixes:
            i *= 1 - IDLE_REDUCTION
            o *= 1 - LEAK_REDUCTION
        idle += i
        off += o
    total = productive + idle + off
    return {
        "productive_kwh": productive, "idle_kwh": idle, "off_hour_kwh": off, "total_kwh": total,
        "no_work_share": (idle + off) / total if total else 0.0,
    }


def demo_plant_load(efficiency_fixes: bool = False) -> np.ndarray:
    """kW at each 15-minute step. Energy per consumer matches the Karkhana model exactly."""
    hours = step_hours()
    in_shift = _shift_mask(hours)
    prod_shape = _production_shape(hours)
    load = np.zeros(STEPS)
    for c in CONSUMERS:
        idle_kwh = c.rated_kw * c.idle_load * c.idle_hours
        off_kwh = c.off_hour_load_kw * c.off_hours
        if efficiency_fixes:
            idle_kwh *= 1 - IDLE_REDUCTION
            off_kwh *= 1 - LEAK_REDUCTION
        productive_kwh = c.rated_kw * c.run_load * c.run_hours
        if c.id == "hvac":
            window = (hours >= 9.0) & (hours < 19.0)  # office hours only
            raw = np.where(window, 1.0, 0.0)
        elif c.group == "Production":
            raw = prod_shape.copy()
        else:
            raw = np.where(in_shift, 1.0, 0.0)
        load += _scaled_to_energy(raw, productive_kwh + idle_kwh)
        if off_kwh > 0:
            # leaks run whenever the plant is off shift
            load += _scaled_to_energy(np.where(in_shift, 0.0, 1.0), off_kwh)
    return load


def template_load(daily_kwh: float, base_load_share: float = 0.18) -> np.ndarray:
    """Two-shift shape for a plant known only by its daily energy. `base_load_share` of the
    daily energy is spread evenly across 24 h (lighting, compressors idling, cooling); the
    rest follows the shift pattern."""
    hours = step_hours()
    base = np.full(STEPS, 1.0)
    shifted = _production_shape(hours)
    return _scaled_to_energy(base, daily_kwh * base_load_share) + _scaled_to_energy(shifted, daily_kwh * (1 - base_load_share))


def annual_electricity_kwh(session: Session, factory_id: str) -> float | None:
    """Annualised grid electricity (kWh) from the factory's seeded energy records."""
    rows = session.execute(
        select(db.EnergyRecord.month, func.sum(db.EnergyRecord.quantity))
        .join(db.Equipment, db.EnergyRecord.equipment_id == db.Equipment.id)
        .where(db.Equipment.factory_id == factory_id, db.EnergyRecord.fuel_key == "grid_electricity")
        .group_by(db.EnergyRecord.month)
    ).all()
    if not rows:
        return None
    total = sum(float(q) for _, q in rows)
    return total / len(rows) * 12.0  # annualise from however many months exist


def cluster_annual_electricity_kwh(session: Session) -> dict[str, dict]:
    """{cluster_id: {"kwh": annual kWh, "factories": n, "with_data": n}} in one pass."""
    per_factory: dict[str, float] = {}
    months: dict[str, set[str]] = {}
    rows = session.execute(
        select(db.Equipment.factory_id, db.EnergyRecord.month, func.sum(db.EnergyRecord.quantity))
        .join(db.Equipment, db.EnergyRecord.equipment_id == db.Equipment.id)
        .where(db.EnergyRecord.fuel_key == "grid_electricity")
        .group_by(db.Equipment.factory_id, db.EnergyRecord.month)
    ).all()
    for fid, month, qty in rows:
        per_factory[fid] = per_factory.get(fid, 0.0) + float(qty)
        months.setdefault(fid, set()).add(month)
    out: dict[str, dict] = {}
    for f in session.scalars(select(db.Factory)).all():
        slot = out.setdefault(f.cluster_id, {"kwh": 0.0, "factories": 0, "with_data": 0})
        slot["factories"] += 1
        if f.id in per_factory:
            slot["with_data"] += 1
            slot["kwh"] += per_factory[f.id] / len(months[f.id]) * 12.0
    return out


def daily_kwh_from_annual(annual_kwh: float) -> float:
    return annual_kwh / WORKING_DAYS_PER_YEAR
