"""Time-series inputs for the microgrid optimizer: solar, tariff, grid carbon intensity.

Everything here is a MODEL, not a measurement. Each function states what it assumes so the
API can pass the label through to the UI:

* solar: clear-sky irradiance (Meinel/Kasten-Young air mass) on a south-facing tilted plane,
  times a performance ratio and a cloud factor. It is NOT PVGIS or a satellite series.
  The sun-position maths is the NOAA general solar position algorithm, ported from the
  Karkhana AI solar planner (lib/solar.ts).
* tariff: time-of-day blocks entered by the user. Defaults are demo values, not a tariff order.
* carbon intensity: the annual mean is the CEA CO2 Baseline Database v19.0 figure
  (0.727 kgCO2/kWh); the hourly SHAPE around that mean is illustrative, because no sourced
  hourly series for the Gujarat grid is bundled here.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np

DT_H = 0.25  # 15-minute steps: the billing basis for maximum demand
STEPS = int(round(24 / DT_H))  # 96

CEA_V19_GRID_KG_PER_KWH = 0.727

# mid-month day of year (non-leap)
_MID_MONTH_DOY = [15, 46, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344]

_RAD = math.pi / 180.0


def step_hours() -> np.ndarray:
    """Local (IST) clock hour at the middle of each step."""
    return (np.arange(STEPS) + 0.5) * DT_H


def sun_position(day_of_year: int, hour_utc: float, lat: float, lon: float) -> tuple[float, float]:
    """(azimuth deg from north clockwise, altitude deg). NOAA general solar position algorithm."""
    g = (2 * math.pi / 365) * (day_of_year - 1 + (hour_utc - 12) / 24)
    eqtime = 229.18 * (
        0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g)
        - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g)
    )
    decl = (
        0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g)
        - 0.006758 * math.cos(2 * g) + 0.000907 * math.sin(2 * g)
        - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g)
    )
    tst = hour_utc * 60 + eqtime + 4 * lon  # true solar time, minutes
    ha = (tst / 4 - 180) * _RAD
    phi = lat * _RAD
    sin_alt = math.sin(phi) * math.sin(decl) + math.cos(phi) * math.cos(decl) * math.cos(ha)
    alt = math.asin(max(-1.0, min(1.0, sin_alt)))
    # azimuth measured from south, positive towards the west, then shifted to "from north"
    az_south = math.atan2(math.sin(ha), math.cos(ha) * math.sin(phi) - math.tan(decl) * math.cos(phi))
    az = (az_south / _RAD + 180.0) % 360.0
    return az, alt / _RAD


def solar_profile_per_kwp(
    month: int,
    lat: float,
    lon: float,
    tilt_deg: float | None = None,
    performance_ratio: float = 0.80,
    cloud_factor: float = 0.85,
    albedo: float = 0.2,
) -> np.ndarray:
    """AC output of 1 kWp (kW) at each 15-minute step of a representative day in `month` (1-12)."""
    doy = _MID_MONTH_DOY[(month - 1) % 12]
    tilt = math.radians(lat * 0.9 if tilt_deg is None else tilt_deg)
    out = np.zeros(STEPS)
    for i, h in enumerate(step_hours()):
        az, alt = sun_position(doy, h - 5.5, lat, lon)  # IST = UTC + 5:30
        if alt <= 0.5:
            continue
        alt_r = alt * _RAD
        # Kasten-Young air mass, then a Meinel clear-sky direct normal irradiance
        am = 1.0 / (math.sin(alt_r) + 0.50572 * (alt + 6.07995) ** -1.6364)
        dni = 1353.0 * 0.7 ** (am ** 0.678)
        dhi = 0.1 * dni
        ghi = dni * math.sin(alt_r) + dhi
        # panel faces due south (azimuth 180)
        cos_inc = (
            math.sin(alt_r) * math.cos(tilt)
            + math.cos(alt_r) * math.cos((az - 180.0) * _RAD) * math.sin(tilt)
        )
        beam = dni * max(0.0, cos_inc)
        sky = dhi * (1 + math.cos(tilt)) / 2
        ground = albedo * ghi * (1 - math.cos(tilt)) / 2
        poa = beam + sky + ground
        out[i] = max(0.0, poa / 1000.0 * performance_ratio * cloud_factor)
    return out


@dataclass(frozen=True)
class TariffBlock:
    start_h: float
    end_h: float
    price: float  # INR/kWh


DEFAULT_TARIFF = (
    TariffBlock(22.0, 6.0, 6.5),   # off-peak (wraps past midnight)
    TariffBlock(6.0, 18.0, 7.5),   # normal
    TariffBlock(18.0, 22.0, 8.5),  # evening peak
)


def tariff_vector(blocks: tuple[TariffBlock, ...] | list[TariffBlock] = DEFAULT_TARIFF) -> np.ndarray:
    """INR/kWh at each step. Later blocks override earlier ones where they overlap."""
    hours = step_hours()
    price = np.full(STEPS, float(blocks[0].price))
    for b in blocks:
        if b.start_h <= b.end_h:
            mask = (hours >= b.start_h) & (hours < b.end_h)
        else:  # wraps past midnight
            mask = (hours >= b.start_h) | (hours < b.end_h)
        price[mask] = b.price
    return price


# Illustrative multipliers by clock hour: a midday dip when solar is on the margin, an evening
# peak when thermal plant is. Normalised so the daily mean is exactly 1.
_CI_SHAPE_BY_HOUR = np.array(
    [1.03] * 6      # 00-06
    + [1.00] * 3    # 06-09
    + [0.88] * 7    # 09-16
    + [1.00] * 2    # 16-18
    + [1.14] * 4    # 18-22
    + [1.06] * 2,   # 22-24
    dtype=float,
)


def carbon_intensity_vector(annual_mean_kg_per_kwh: float = CEA_V19_GRID_KG_PER_KWH, shape_strength: float = 1.0) -> np.ndarray:
    """kgCO2/kWh at each step. `shape_strength` 0 gives a flat series at the annual mean."""
    shape = 1.0 + shape_strength * (_CI_SHAPE_BY_HOUR - 1.0)
    shape = shape / shape.mean()
    per_hour = annual_mean_kg_per_kwh * shape
    return np.repeat(per_hour, int(round(1 / DT_H)))
