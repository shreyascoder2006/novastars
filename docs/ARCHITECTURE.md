# Architecture

Noonshift is one web app and one Python API.

## The whole system

```mermaid
flowchart TB
    user(["Owner, supervisor, technician, planner"]) --> web

    subgraph web["Web app: Next.js 16, port 3100"]
        ui["Pages and 3D<br/>React, Three.js, MapLibre"]
        engines["Engines in the browser<br/>vibration, vision, scheduling"]
        routes["Route handlers /api/*<br/>sun model, devices, work orders"]
        proxy["Proxy /core/*"]
    end

    subgraph api["Python API: FastAPI, port 8811"]
        routers["Routers<br/>city, carbon, factories"]
        lp["Microgrid optimiser<br/>HiGHS"]
        rules["Carbon engine<br/>hotspots, root cause, simulator"]
        ml["ML models"]
        db[("SQLite or Postgres")]
    end

    ui --> engines
    ui --> routes
    ui --> proxy --> routers
    routers --> lp
    routers --> rules --> db
    routers --> ml
    routes --> meteo["Open-Meteo"]
    ui --> tiles["Open map tiles"]
    routes -.->|optional| pg[("Postgres")]
    routes -.->|optional| claude["Claude API"]
    ml -.->|optional| ollama["Ollama"]
```

**Why two services?** Optimisation and training belong in Python; the interface belongs in TypeScript. The browser only talks to the web app, which forwards `/core/*`, so there are no cross-origin problems. Most plant pages work even when the Python API is off.

## How Autopilot works

```mermaid
flowchart LR
    subgraph train["Training (offline)"]
        hist["A year of forecasts<br/>and satellite sunlight"] --> lgb["LightGBM<br/>three quantiles"] --> json["sun-model.json"]
    end
    subgraph live["Running"]
        fc["Tomorrow's forecast"] --> sun["Corrected sun<br/>low, middle, high"]
        json --> sun
        sun --> plan["Move jobs"]
        stops["Machine stops"] --> sleep["Sleep idle machines"]
        sky["Clouds"] --> hold["Hold the peak"]
        plan --> act{"Sure, and allowed?"}
        sleep --> act
        hold --> act
        fault["Bearing warning"] --> ask
        act -->|yes| doit["Act and log it"]
        act -->|no| ask["Ask the person"]
    end
```

The replay is made of pure functions, so the same day always tells the same story. "Act" is simulated; nothing is wired to a real switch.

## How a fault is found

```mermaid
flowchart LR
    s["Vibration"] --> q["Check quality"] --> f["FFT and envelope"] --> b["Compare with this<br/>machine's baseline"] --> h["Weigh hypotheses"] --> e["Show evidence"] --> r["Price repair<br/>against breakdown"] --> w["Work order"]
```

## The microgrid optimiser

The engine lives in `services/api/backend/app/microgrid/`. For each 15-minute step `t` (Δt = 0.25 h) it solves a linear programme with scipy's HiGHS solver.

**Minimise**

```
Σ (price_t + λ·ci_t) · g_t · Δt   −   export_rate · Σ e_t · Δt   +   wear · Σ d_t · Δt   +   demand_rate / 30 / pf · P
```

**Subject to**

```
u_t + g_t + d_t = load_t + c_t + e_t          power balance
0 ≤ u_t ≤ solar_t,   e_t ≤ u_t,   g_t ≤ P     solar, export, peak
soc_t = soc_(t−1) + η·c_t·Δt − d_t·Δt/η       battery, with SoC and power limits
soc_end ≥ soc_start                           no borrowing from tomorrow
```

`g` is grid import, `u` solar used, `e` export, `c`/`d` battery charge and discharge, `P` the day's maximum grid demand, `ci` the grid carbon intensity and `λ` a shadow price on carbon (a weight in the objective, never counted as cash).

| Module | Job |
|---|---|
| `profiles.py` | Solar per kWp (NOAA sun position, Kasten-Young air mass, Meinel clear-sky irradiance on a tilted plane), tariff blocks and a carbon-intensity vector whose mean is the CEA annual factor |
| `plant.py` | Load profiles: the demo plant (nine consumers) and a two-shift template for any seeded factory, scaled to its recorded energy |
| `dispatch.py` | Four controllers (grid only, solar only, rule-based battery, optimised) and one scorer |
| `service.py` | Runs all four on one input set, checks the power-balance residual, returns series, metrics and deltas |
| `cluster.py` | Averages the optimiser over four seasonal days and scales to the working year for the city view |
| `sources.py` | Resolves a load source and suggests equipment sizing |

**Fair comparison.** The rule-based controller could end the day with a flatter battery than it started with, which is borrowed energy. The scorer charges any shortfall at the day's cheapest tariff, so no controller wins by draining the battery. A test checks that the cost-only optimum is never worse than the rule-based result.

## A planning request, step by step

```mermaid
sequenceDiagram
    participant P as Page
    participant N as Next.js
    participant F as FastAPI
    participant O as Optimiser
    P->>N: POST /core/microgrid/simulate
    N->>F: POST /api/microgrid/simulate
    F->>O: load, solar, tariff, carbon
    O->>O: run four controllers
    O->>O: check the power balance
    O-->>F: series, costs, sources
    F-->>P: JSON, drawn as charts
```

## Where things are

| Folder | Holds |
|---|---|
| `apps/web/app/` | Every page and route handler |
| `apps/web/components/` | Landing page, 3D scenes, plant pages |
| `apps/web/cluster/` | Cluster and carbon pages, with their stores |
| `apps/web/nova/` | Optimiser, ledger and city views; shared UI kit |
| `apps/web/lib/` | Engines: vibration, Autopilot, SunScan, scheduling, server store |
| `services/api/backend/app/` | FastAPI: routers, optimiser, carbon engine, database |
| `services/api/ml/` | Training scripts and results |
| `services/api/data-pipeline/` | Emission factors and the synthetic factory generator |

## Keeping 3D fast

Scenes lower their quality on weaker graphics chips. The landing scene stops drawing when it is off screen and is replaced by pictures on phones. Pages that need WebGL or the browser's storage load on the client.
