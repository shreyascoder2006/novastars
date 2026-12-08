"""Train the Autopilot sun forecaster.

Question: at this hour tomorrow, how much sun will really reach the roof?
Inputs:  the weather forecast issued about a day earlier (Open-Meteo previous-runs API), sun geometry,
         and how the forecast did two days before (the latest full day known when planning).
Truth:   sunlight measured from the EUMETSAT IODC satellite product (via Open-Meteo).
Split:   by date. Train on 2 Aug 2025 - 31 Jul 2026 (one whole year, so every season once), test from 1 Aug 2026.
         The model design and the band width were chosen by leave-one-month-out checks inside the training year.

History: a first version was trained only to 15 Jun 2026, with sun geometry half an hour out. It was tested on the
August-November period and lost to simply scaling the forecast (78 against 74 W/m2). Both problems were then fixed
without using the test months, but the test period had been looked at once by then.

    python train_sun.py --fetch   # refresh data/sun_gujarat.csv.gz (needs internet)
    python train_sun.py           # train, test, write apps/web/lib/autopilot/*.json
"""
import json, sys, time, urllib.request
from pathlib import Path
import lightgbm as lgb
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
DATA = HERE / "data" / "sun_gujarat.csv.gz"
OUT = HERE.parents[2] / "apps" / "web" / "lib" / "autopilot"
CITIES = {"ahmedabad": (23.03, 72.58), "morbi": (22.82, 70.83), "rajkot": (22.3, 70.8), "surat": (21.17, 72.83), "vapi": (20.37, 72.9)}
START, END = "2025-08-02", "2026-11-30"
TEST = "2026-08-01"
FC = ["shortwave_radiation", "cloud_cover", "cloud_cover_low", "cloud_cover_high", "temperature_2m", "relative_humidity_2m", "precipitation"]
FEATURES = ["hour", "elev", "fc_k", "cloud", "low", "high", "temp", "rh", "rain", "fc_day_k", "fc_spread", "past_k", "past_bias"]


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                return json.load(r)["hourly"]
        except Exception as e:  # noqa: BLE001
            print("retry", e); time.sleep(8 * (i + 1))
    raise SystemExit("could not fetch " + url)


def fetch():
    rows = []
    for city, (lat, lon) in CITIES.items():
        parts = []
        for a in pd.date_range(START, END, freq="60D"):
            b = min(a + pd.Timedelta(days=59), pd.Timestamp(END))
            q = f"latitude={lat}&longitude={lon}&start_date={a:%Y-%m-%d}&end_date={b:%Y-%m-%d}&timezone=Asia%2FKolkata"
            f = get(f"https://previous-runs-api.open-meteo.com/v1/forecast?{q}&hourly=" + ",".join(v + "_previous_day1" for v in FC))
            s = get(f"https://satellite-api.open-meteo.com/v1/archive?{q}&hourly=shortwave_radiation&models=eumetsat_lsa_saf_iodc")
            f, s = pd.DataFrame(f), pd.DataFrame(s).rename(columns={"shortwave_radiation": "actual"})
            parts.append(f.merge(s, on="time"))
        d = pd.concat(parts); d.insert(0, "city", city); rows.append(d); print(city, len(d), d.actual.isna().mean())
    d = pd.concat(rows)
    d.columns = [c.replace("_previous_day1", "") for c in d.columns]
    d = d[d.time.str[11:13].astype(int).between(6, 19)]
    DATA.parent.mkdir(exist_ok=True)
    d.to_csv(DATA, index=False, compression={"method": "gzip", "mtime": 0})


def elevation(doy, hour, lat, lon):
    """Sine of the sun's height at `hour`, Indian time.

    Open-Meteo hours are UTC hours; India is 5 h 30 min ahead, so the hour mean labelled 13:00 is centred on 13:00.
    Checked on clear months: this alignment gives the best match to both the satellite and the forecast.
    """
    b = 2 * np.pi * (doy - 81) / 364
    eot = 9.87 * np.sin(2 * b) - 7.53 * np.cos(b) - 1.5 * np.sin(b)
    solar = hour + (4 * (lon - 82.5) + eot) / 60
    dec = np.radians(23.45) * np.sin(2 * np.pi * (284 + doy) / 365)
    la = np.radians(lat)
    return np.sin(la) * np.sin(dec) + np.cos(la) * np.cos(dec) * np.cos(np.radians(15 * (solar - 12)))


def clear(s):
    """Haurwitz clear-sky sunlight, W/m2."""
    s = np.maximum(s, 0.0)
    return np.where(s > 0.02, 1098 * s * np.exp(-0.057 / np.maximum(s, 0.02)), 0.0)


def prepare():
    d = pd.read_csv(DATA)
    t = pd.to_datetime(d.time)
    d["date"], d["hour"] = t.dt.strftime("%Y-%m-%d"), t.dt.hour
    lat, lon = d.city.map(lambda c: CITIES[c][0]), d.city.map(lambda c: CITIES[c][1])
    d["elev"] = elevation(t.dt.dayofyear, d.hour, lat, lon)
    d["cs"] = clear(d.elev)
    d = d.rename(columns={"shortwave_radiation": "fc", "cloud_cover": "cloud", "cloud_cover_low": "low", "cloud_cover_high": "high", "temperature_2m": "temp", "relative_humidity_2m": "rh", "precipitation": "rain"})
    d = d[d.fc.notna()].copy()
    d["fc_k"] = np.where(d.cs > 20, d.fc / d.cs.clip(lower=20), 0.0).clip(0, 1.5)
    k = d[d.cs > 20]
    ok = k[k.actual.notna()]
    day = k.groupby(["city", "date"]).agg(fs=("fc", "sum"), cs=("cs", "sum"), fc_spread=("fc_k", "std")).reset_index()
    a = ok.groupby(["city", "date"]).agg(a=("actual", "sum"), f=("fc", "sum"), c=("cs", "sum"), n=("cs", "size")).reset_index()
    a = a[a.n >= 8]
    a["date"] = (pd.to_datetime(a.date) + pd.Timedelta(days=2)).dt.strftime("%Y-%m-%d")
    a["past_k"], a["past_bias"] = a.a / a.c, (a.a - a.f) / a.c
    day["fc_day_k"] = day.fs / day.cs
    d = d.merge(day[["city", "date", "fc_day_k", "fc_spread"]], on=["city", "date"], how="left")
    return d.merge(a[["city", "date", "past_k", "past_bias"]], on=["city", "date"], how="left")


def tree(n):
    if "leaf_value" in n:
        return round(n["leaf_value"], 6)
    return [FEATURES.index(n["_f"]) if "_f" in n else n["split_feature"], n["threshold"], int(n["default_left"]), tree(n["left_child"]), tree(n["right_child"])]


def fit(x):
    base = dict(objective="quantile", learning_rate=0.04, num_leaves=15, min_data_in_leaf=80, feature_fraction=0.8, lambda_l2=5, seed=7, deterministic=True, force_row_wise=True, verbose=-1)
    return {q: lgb.train({**base, "alpha": q}, lgb.Dataset(x[FEATURES], x.y, weight=x.cs), 160) for q in (0.1, 0.5, 0.9)}


def predict(models, x):
    return np.sort(np.column_stack([models[q].predict(x[FEATURES]) for q in models]), axis=1).clip(0, 1.3)


def main():
    d = prepare()
    d = d[(d.cs > 20)]
    lab = d[d.actual.notna()].copy()
    lab["y"] = (lab.actual / lab.cs).clip(0, 1.5)
    tr, te = lab[lab.date < TEST], lab[lab.date >= TEST].copy()
    models = fit(tr)
    pred = lambda x: predict(models, x)  # noqa: E731
    # conformal step: widen the band until it holds 80% of months the model was not shown
    gaps = []
    for month in sorted(tr.date.str[:7].unique()):
        v = tr[tr.date.str[:7] == month]
        lo, hi = ((pd.Timestamp(v.date.min()) - pd.Timedelta(days=3)), (pd.Timestamp(v.date.max()) + pd.Timedelta(days=3)))
        pc = predict(fit(tr[(tr.date < f"{lo:%Y-%m-%d}") | (tr.date > f"{hi:%Y-%m-%d}")]), v)
        gaps.append(np.maximum(pc[:, 0] - v.y.values, v.y.values - pc[:, 2]))
    widen = max(0.0, float(np.quantile(np.concatenate(gaps), 0.8)))
    p = pred(te)
    te["m10"], te["m50"], te["m90"] = np.maximum(0, p[:, 0] - widen) * te.cs, p[:, 1] * te.cs, (p[:, 2] + widen) * te.cs
    prev = lab[["city", "date", "hour", "y"]].copy()
    prev["date"] = (pd.to_datetime(prev.date) + pd.Timedelta(days=1)).dt.strftime("%Y-%m-%d")
    te = te.merge(prev.rename(columns={"y": "yk"}), on=["city", "date", "hour"], how="left")
    both = te[te.yk.notna()]
    err = lambda x, c: float((x[c] - x.actual).abs().mean())  # noqa: E731
    both = both.assign(pers=both.yk * both.cs)
    inside = (both.actual >= both.m10) & (both.actual <= both.m90)
    m = dict(train_from=tr.date.min(), train_to=tr.date.max(), train_hours=len(tr), test_from=both.date.min(), test_to=both.date.max(), test_hours=len(both), test_days=int(both.date.nunique()),
             mae_yesterday=err(both, "pers"), mae_weather=err(both, "fc"), mae_model=err(both, "m50"), coverage=float(inside.mean()), band_width=float((both.m90 - both.m10).mean()), widen=widen,
             bias_weather=float((both.fc - both.actual).mean()), bias_model=float((both.m50 - both.actual).mean()),
             by_city={c: dict(weather=err(g, "fc"), model=err(g, "m50")) for c, g in both.groupby("city")},
             by_month={c: dict(weather=err(g, "fc"), model=err(g, "m50")) for c, g in both.groupby(both.date.str[:7])},
             importance={f: round(float(v), 3) for f, v in sorted(zip(FEATURES, models[0.5].feature_importance("gain") / models[0.5].feature_importance("gain").sum()), key=lambda z: -z[1])})
    # honest check: would trusting the satellite's average offset alone do as well?
    ratio = tr.actual.sum() / tr.fc.sum()
    m["mae_scaled"] = float((both.fc * ratio - both.actual).abs().mean())
    print(json.dumps(m, indent=1))
    if "--dry" in sys.argv:
        return
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sun-metrics.json").write_text(json.dumps(m, indent=1) + "\n")
    trees = {str(q): [tree(t["tree_structure"]) for t in models[q].dump_model()["tree_info"]] for q in models}
    (OUT / "sun-model.json").write_text(json.dumps(dict(features=FEATURES, widen=widen, trees=trees), separators=(",", ":")))
    check = te.iloc[:: max(1, len(te) // 12)].head(12)
    (OUT / "sun-check.json").write_text(json.dumps([dict(x=[None if pd.isna(v) else float(v) for v in r[FEATURES]], k=[float(v) for v in pred(check.loc[[i]])[0]]) for i, r in check.iterrows()]))
    days = []
    for date, g in te[te.city == "ahmedabad"].groupby("date"):
        g = g.set_index("hour")
        if len(g) < 10 or g.actual.isna().any() or g.index.min() > 8:
            continue
        col = lambda c: [int(round(float(g[c].get(h, 0)))) for h in range(24)]  # noqa: E731
        days.append(dict(date=date, sun=col("actual"), weather=col("fc"), p10=col("m10"), p50=col("m50"), p90=col("m90")))
    (OUT / "test-days.json").write_text(json.dumps(days, separators=(",", ":")))
    print(len(days), "test days;", sum(f.stat().st_size for f in OUT.glob("*.json")) // 1024, "KB")


if __name__ == "__main__":
    fetch() if "--fetch" in sys.argv else main()
