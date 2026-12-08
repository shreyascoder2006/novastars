<div align="center">

# Noonshift

**Clean power for India's industrial clusters.**

Plan solar, battery and grid power for a factory or a whole cluster, keep the carbon account that goes with it, and watch the machines that use the power. One app, from the district map down to a single bearing.

`Sustainability & CleanTech` · `Smart cities` · `Microgrid optimisation` · `Carbon tracking`

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react) ![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?logo=fastapi) ![Python 3.12](https://img.shields.io/badge/Python-3.12-3776ab?logo=python&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-R3F-000?logo=threedotjs) ![HiGHS LP](https://img.shields.io/badge/optimiser-HiGHS%20LP-3ee6b0)

<img src="docs/screenshots/01-landing.jpg" alt="Noonshift landing page: a 3D night city of factories with solar roofs, battery packs and power lines, under the headline Clean power for India's industrial clusters" width="100%" />

</div>

---

## Contents

1. [The problem](#the-problem)
2. [What Noonshift does](#what-noonshift-does)
3. [Prototype screenshots](#prototype-screenshots)
4. [Features in depth](#features-in-depth)
5. [The microgrid optimiser](#the-microgrid-optimiser)
6. [AI and ML](#ai-and-ml)
7. [Architecture](#architecture)
8. [Tech stack](#tech-stack)
9. [API reference](#api-reference)
10. [What is real and what is modelled](#what-is-real-and-what-is-modelled)
11. [Run it locally](#run-it-locally)
12. [Tests and CI](#tests-and-ci)
13. [Project structure](#project-structure)
14. [Design system](#design-system)
15. [Roadmap](#roadmap)
16. [Where it came from](#where-it-came-from)

---

## The problem

India's small and medium factories sit in dense industrial clusters: ceramics in Morbi, chemicals in Vapi and Ankleshwar, textiles in Surat, engineering in Rajkot. Each cluster has the same three blind spots.

| Blind spot | What it costs |
|---|---|
| **Power is bought, not planned.** Factories pay peak tariffs and demand charges, and nobody has sized solar or a battery for their actual load. | Bills that grow quietly, and a grid mix that is still mostly coal. |
| **Carbon is invisible.** Nobody knows which process, fuel or month drives the footprint, or what a reduction would cost. | BRSR disclosure, buyer audits and carbon-credit schemes all ask for numbers the factory does not have. |
| **Machines fail without warning,** and waste power while they run: idle machines, leaking compressed air. | Breakdowns, scrap and wasted kilowatt-hours that no meter points to. |

A city planner or regulator sees the same gap one level up. There is no view of where a cluster's emissions sit, how much of it is electricity, or what one shared solar and battery plant per cluster would change.

## What Noonshift does

**Why "Noonshift":** in April 2026 Gujarat replaced its HT night-time concession with a rebate for power used [between 11:00 and 15:00](https://gercin.org/wp-content/uploads/2026/03/English-Press-Note-.pdf). Cheap power moved to noon. Noonshift helps a factory move with it.

| Start here | What it does |
|---|---|
| **Today** (`/today`) | Says in plain English, Hindi or Gujarati whether power is cheap now and what to do, by text or voice |
| **Bill X-ray** (`/xray`) | Reveals avoidable charges in a bill (excess demand, power factor, peak hours) and prices each fix |
| **Blackout** (`/blackout`) | A 3D power cut: choose what stays on and see how long solar and battery carry it |
| **Noon Dial** (`/noon`) | Moves flexible jobs around a 24-hour clock to the cheapest, sunniest hours, with a live sunlight forecast |
| **Noon Wave** (`/wave`) | Coordinates a whole cluster in 3D: factories take turns in the sun, so shifting does not just build a new peak |
| **Bill to plan** (`/bill`) | Reads one electricity bill in the browser and compares five solar and battery systems with the optimiser |
| **SunScan** (`/sunscan`) | Computer vision for solar panels: find faults, correct the labels, price the loss, export COCO, YOLO or Pascal VOC |

Noonshift works at four scales in one interface, with one navigation, one design system and one API.

| Scale | Question it answers | Main pages |
|---|---|---|
| **City** | Where is the carbon, and what would a shared microgrid per cluster do? | `/wave`, `/city`, `/regulator`, `/co2-exchange`, `/portfolio`, `/consent` |
| **Grid** | How should this plant use solar, battery and grid, minute by minute? | `/today`, `/noon`, `/xray`, `/blackout`, `/bill`, `/sunscan`, `/grid`, `/energy`, `/growth` |
| **Carbon** | Which fuel, process and month drives the footprint, and what is the cheapest way down? | `/ledger`, `/hotspots`, `/simulate`, `/plan`, `/carbon` |
| **Plant** | Which machine is failing or wasting power, and what should we do about it? | `/floor`, `/twins/cnc-04`, `/live`, `/diagnosis`, `/maintenance`, `/signals`, `/oee`, `/flow`, `/jobs`, `/machines`, `/alerts`, `/inspect`, `/vision`, `/andon` |
| **Platform** | Onboarding, data, developer API, reports, settings | `/intake`, `/deploy`, `/onboard`, `/data`, `/developers`, `/carbon-api`, `/owner`, `/record`, `/validation`, `/story`, `/learn`, `/settings`, `/report/[factoryId]` |

The flow it supports is simple: **cut the waste first, then cut the carbon in the cheapest kilowatt-hours.**

1. **Measure the plant.** The demo plant has nine metered consumers; 12% of its day does no work (idle machines, leaking air).
2. **Optimise the microgrid.** Solar first, battery for the peak, grid when it is cheap and clean.
3. **Account for carbon.** Every tonne per fuel, per month, against a cited emission factor.
4. **Plan the city.** Roll it up per cluster and size one shared plant per district.

Press **Ctrl+K** anywhere to jump to any page.

---

## Prototype screenshots

All screenshots below are from the running prototype (local build, 1440×900 desktop and 390×844 mobile). Factory data is synthetic and labelled as such in the app. To regenerate them, start the app and run `node scripts/capture-screenshots.cjs`.

### Landing

| Hero with the live 3D city | Four scales, one platform |
|---|---|
| <img src="docs/screenshots/01-landing.jpg" alt="Landing hero with a 3D city of factories, solar roofs and power lines" /> | <img src="docs/screenshots/02-landing-scales.jpg" alt="Landing section: City, Grid, Carbon and Plant cards with links" /> |
| **How the energy flows** | **Mobile** |
| <img src="docs/screenshots/03-landing-flow.jpg" alt="Four steps: measure the plant, optimise the microgrid, account for carbon, plan the city" /> | <img src="docs/screenshots/20-mobile-landing.jpg" alt="Landing page on a phone" width="300" /> |

### City: clusters as districts

<img src="docs/screenshots/04-city.jpg" alt="City view: emissions, Scope 2 share, microgrid potential and bill savings, with a map of Gujarat clusters and sliders to size a shared plant per cluster" width="100%" />

| Regulator rollup | CO₂ exchange |
|---|---|
| <img src="docs/screenshots/13-regulator.jpg" alt="Regulator rollup: clusters ranked by avoidable CO2e on a bubble map, with a slider to scale the result across Gujarat" /> | <img src="docs/screenshots/14-co2-exchange.jpg" alt="CO2 exchange: suppliers of captured CO2, an offtake network on a map and an exchange proposal" /> |

### Grid: the microgrid optimiser

| Plant, equipment and headline results | One day, 96 decisions |
|---|---|
| <img src="docs/screenshots/05-grid.jpg" alt="Microgrid optimiser: load source, solar and battery sliders, savings per day, CO2e avoided, peak demand and optimiser versus rule-based" /> | <img src="docs/screenshots/06-grid-dispatch.jpg" alt="Dispatch chart for one day in 15-minute steps: solar, battery discharge, grid import and plant load, battery state of charge, and a scorecard of four controllers" /> |

<img src="docs/screenshots/18-energy.jpg" alt="Plant energy: a Sankey of 923 kWh a day from grid to production, utilities and building, with idle running and compressed-air leaks highlighted and priced" width="100%" />

### Carbon: ledger, hotspots and action plan

| Scope 1 and 2 ledger | Costed action plan |
|---|---|
| <img src="docs/screenshots/07-ledger.jpg" alt="Carbon ledger: total, Scope 1, Scope 2 and intensity, a month-by-month stacked bar chart and emissions by fuel with factors" /> | <img src="docs/screenshots/12-action-plan.jpg" alt="Costed action plan in 30-day, 90-day and 6 to 12 month phases with capex, saving, CO2 cut and payback per action" /> |

**Hotspots with a 3D factory twin.** Each factory is drawn as a schematic twin whose machines are coloured by how far they run from their sector benchmark (red hotspot, amber elevated, green on benchmark). Click a machine to see its diagnosis.

| Ceramics (Morbi) | Chemicals (Vapi) |
|---|---|
| <img src="docs/screenshots/08-hotspots-ceramics.jpg" alt="Ceramics factory twin: roller kiln, spray dryer, compressor house, effluent treatment plant and glazing line" /> | <img src="docs/screenshots/09-hotspots-chemicals.jpg" alt="Chemicals factory twin: steam boiler, reactor heating, distillation column, effluent treatment plant and compressor house" /> |
| **Textiles (Surat)** | **Engineering (Rajkot)** |
| <img src="docs/screenshots/10-hotspots-textiles.jpg" alt="Textiles factory twin: thermic fluid heater, stenter, dyeing line, effluent treatment plant and compressor house" /> | <img src="docs/screenshots/11-hotspots-engineering.jpg" alt="Engineering factory twin: induction furnace, heat treatment, compressor house, effluent and slag yard and sand drying" /> |

### Plant: the shop floor

<img src="docs/screenshots/15-plant-floor.jpg" alt="3D plant floor with six machines, labels and status, and one machine carrying an inspection tag" width="100%" />

| Digital twin with failure replay | Explainable diagnosis |
|---|---|
| <img src="docs/screenshots/16-digital-twin.jpg" alt="CNC-04 digital twin with exterior, x-ray, exploded and thermal views, failure scenarios and live engine channels" /> | <img src="docs/screenshots/17-diagnosis.jpg" alt="Ten-step diagnosis pipeline for a spindle bearing, a time-to-alarm chart and the scripted agents' investigation log" /> |

### One interface

<img src="docs/screenshots/19-command-palette.jpg" alt="Command palette open over the city page, filtered to carbon pages" width="100%" />

---

## Features in depth

### City

* **City map** (`/city`). Nine Gujarat industrial clusters drawn as districts on a Leaflet map. Circle area is total emissions; colour runs from coral (mostly fuel) to blue (mostly electricity). Two sliders size one shared solar and battery plant for every cluster at once, and each cluster card shows emissions, Scope 2 share, CO₂e avoided and bill savings.
* **Privacy floor.** A cluster with fewer than three factories is shown without numbers (k-anonymity), in the map, the API and the regulator view.
* **Regulator rollup** (`/regulator`). Where avoidable emissions concentrate, by cluster and sector, with a slider that scales the 120-factory result to 500 – 10,000 factories across Gujarat.
* **CO₂ exchange** (`/co2-exchange`). A screening marketplace for captured process CO₂: suppliers, nearby users within 90 km drawn as an offtake network, and a proposal with flow, distance and estimated value. Marked as screening only; no deal is binding.
* **Consultant portfolio** (`/portfolio`) and **consent ledger** (`/consent`). Every client factory through the same diagnostic engine, sortable by avoidable CO₂e or deviation, and a record of which factories agreed to share their data.

### Grid

* **Microgrid optimiser** (`/grid`). Pick the demo plant or any seeded factory, size solar, battery energy and battery power, set the demand charge and a price on carbon, and choose the day. The optimiser plans the day in 96 fifteen-minute steps and is scored against three simpler controllers on identical inputs (see [the optimiser](#the-microgrid-optimiser)).
* **Plant energy** (`/energy`). A flowing Sankey of where the demo plant's 923 kWh a day goes, with idle running and compressed-air leaks priced in rupees a year, and a demand guard that shows how staggered restarts flatten the 15-minute peak.
* **Rooftop solar planner** (`/growth`). Sizes an array on the real roof using PVGIS yield.

### Carbon

* **Carbon ledger** (`/ledger`). Monthly Scope 1 and Scope 2 for any factory, traced to each fuel and its cited emission factor, with intensity per tonne of output and a CSV export. It also shows how much of the footprint a site microgrid can reach and how much it cannot.
* **Hotspots** (`/hotspots`). For each factory: annual CO₂e, energy, waste, circularity, hotspot count and a screening carbon-credit value. The process breakdown ranks machines by share of emissions, and the **3D factory twin** draws them.
* **Simulator** (`/simulate`) and **action plan** (`/plan`). Choose interventions, see the cost, saving, CO₂ cut and payback, and get a phased plan (30-day quick wins, 90-day upgrades, 6 – 12 month capital projects) with owner, prerequisite and confidence for each action. Export as Markdown or print to PDF.
* **BRSR report** (`/report/[factoryId]`). A decarbonisation report shaped for Business Responsibility and Sustainability Reporting.
* **CO₂ per part** (`/carbon`). Carbon per machined part on the demo plant.

#### The machines in the factory twin

Every factory twin is built from its own process list. Across the 120 factories there are **15 machine types, drawn with 6 3D models**:

| 3D model | Machine types it draws | Sectors |
|---|---|---|
| Kiln | Roller Kiln, Induction Furnace, Reactor Heating | Ceramics, Engineering, Chemicals |
| Spray dryer | Spray Dryer, Stenter (Drying), Sand Drying | Ceramics, Textiles, Engineering |
| Boiler | Steam Boiler, Thermic Fluid Heater / Boiler | Chemicals, Textiles |
| Compressor house | Compressor House | All four |
| Effluent plant | Effluent Treatment Plant, Effluent / Slag Yard | All four |
| Process line | Glazing Line, Dyeing Line, Distillation Column, Heat Treatment | Ceramics, Textiles, Chemicals, Engineering |

Each machine glows by severity and shows its share of emissions. The twin is labelled as a sector-typical schematic, not CAD.

### Plant

* **3D plant floor** (`/floor`). Six machines (four CNC machining centres, a lathe and a screw compressor) with live status, a heat map, a fly-through and click-to-fly into any machine.
* **Digital twins** (`/twins/[machine]`). Four detailed twins (CNC-04, LATHE-05, COMP-06 and the PV-ROOF array) with exterior, x-ray, exploded and thermal views. Thirteen failure scenarios replay from first symptom to repair, and the evidence lights up the exact component.
* **Signal processing** (`/signals`, `/live`). FFT, Hilbert envelope, band-pass filtering, STFT, kurtosis, crest factor and bearing defect frequencies, in TypeScript, in the browser and on the server. Works on simulated data, real CWRU bearing recordings, imported files or a phone's accelerometer.
* **Explainable diagnosis** (`/diagnosis`). A ten-step pipeline (validate, operating state, features, baseline, score, hypotheses, evidence, risk, recommendation, feedback). Evidence strength is a score, never a fake probability. A time-to-alarm band is compared with the planned repair window.
* **Repair economics** (`/maintenance`). Planned repair against breakdown, in rupees, with sensitivity.
* **OEE, flow, jobs, alerts and andon** (`/oee`, `/flow`, `/jobs`, `/alerts`, `/andon`). OEE from a current clamp, a line model that finds the bottleneck, work orders, alerts and a shop-floor TV board.
* **Visual inspection and nameplate OCR** (`/vision`, `/onboard`). Tesseract.js reads a machine nameplate photo to onboard it; classical vision screens parts.
* **Personas.** Owner, Supervisor and Mistri (technician), each with its own permissions. The demo PINs are shown in the persona bar; production PINs come from environment variables.

### Across the app

* **Command palette** (Ctrl+K) to every page, grouped by Story, City, Grid, Carbon, Plant and Platform.
* **Assistants.** *Ask* on the plant pages answers on the device, or through Claude when `ANTHROPIC_API_KEY` is set. *Ask JARVIS* on the cluster pages calls the API's explainer (below).
* **Agent feed.** Scripted agents (signal analyst, diagnostic, machine specialist, energy, solar, risk, planner) narrate live engine values with links to the evidence. No language model is called and no number is invented.
* **Story mode.** A self-running demo that walks the plant chapters.
* **Languages.** The cluster pages switch between English, Gujarati and Hindi.

---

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

---

## AI and ML

| Component | What it does | Where |
|---|---|---|
| **Hotspot and root-cause engine** | Ranks processes by deviation from the sector benchmark and explains the likely cause with rules | `backend/app/intelligence/` |
| **Benchmark predictor** (LightGBM) | Predicts a process's expected intensity from its profile instead of one fixed number per sector. Reported against two validation regimes (random k-fold and leave-one-cluster-out) | `ml/benchmark_model.py` |
| **Anomaly detection** | A robust z-score rule in production. A PyTorch autoencoder was built and evaluated, did not beat the rule, and is kept out of production | `intelligence/anomaly.py`, `ml/anomaly_model.py` |
| **Symbiosis matcher** (MiniLM + FAISS) | Matches one factory's waste to another's accepted inputs within 60 km. Run `python -m ml.symbiosis_model` to fill the matches table (it needs the extra packages in `ml/requirements.txt`) | `ml/symbiosis_model.py` |
| **Explainer** (JARVIS) | A tool-calling agent on a local Ollama model (`llama3.1:8b`) that answers questions by running the real optimiser and engines. Without Ollama it falls back to the same computation with templated wording | `ml/explainer.py` |
| **Plant diagnosis** | Real DSP plus rule-weighted hypotheses, validated against published CWRU bearing data; an accuracy check runs in CI | `apps/web/lib/engine/` |
| **Plant assistant** | Answers on the device; uses Claude when `ANTHROPIC_API_KEY` is set | `apps/web/app/api/ask/` |

---

## Architecture

```mermaid
flowchart LR
    subgraph web["Noonshift web app, Next.js 16, port 3100"]
        pages["City, Grid and Carbon pages<br/>nova/ and induscope/"]
        plant["Plant workspaces<br/>components/ and lib/engine"]
        handlers["Route handlers at /api/*<br/>plant store, ingest, alerts,<br/>work orders, records, assistant"]
        proxy["Rewrite of /core/*"]
    end

    subgraph api["FastAPI, port 8811"]
        routers["routers/<br/>city, carbon, factories,<br/>clusters, consent, BRSR, explainer"]
        micro["microgrid/<br/>LP dispatch, cluster sizing"]
        engine["engine/ and intelligence/<br/>Scope 1/2, hotspots,<br/>root cause, simulator"]
        db[("SQLite or Postgres<br/>120 synthetic factories")]
        ml["ml/<br/>benchmark, symbiosis, explainer"]
    end

    browser(["Browser"]) --> pages
    browser --> plant
    pages --> proxy
    plant --> handlers
    proxy -->|same origin| routers
    routers --> micro
    routers --> engine
    engine --> db
    routers --> ml
    handlers -.->|optional| pg[("Postgres<br/>DATABASE_URL")]
    handlers -.->|optional| claude["Claude API"]
    ml -.->|optional| ollama["Ollama"]
```

* The browser never calls the API cross-origin: `next.config.ts` rewrites `/core/*` to `${API_ORIGIN}/api/*` (default `http://127.0.0.1:8811`).
* The plant workspaces run on their own; the city, grid, carbon and cluster pages need the API.
* Pages that depend on the browser (WebGL, Leaflet, localStorage) render on the client. Path-aware chrome sits inside `Suspense` so dynamic routes can stream.
* The 3D landing scene pauses its render loop when scrolled out of view and caps its quality tier, so it holds about 60 fps on an integrated GPU.

More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Tech stack

| Layer | Tools |
|---|---|
| Web app | Next.js 16 (app router, Turbopack), React 19, TypeScript, Tailwind CSS 4 |
| 3D and motion | Three.js through React Three Fiber, drei and postprocessing; motion; GSAP; Lenis |
| Charts and maps | Recharts, custom SVG charts, Leaflet with react-leaflet |
| State | Zustand |
| Vision | Tesseract.js (OCR) |
| API | FastAPI, Pydantic, SQLAlchemy, Alembic, SQLite (default) or Postgres |
| Optimisation | SciPy `linprog` with HiGHS |
| ML | LightGBM, scikit-learn, pandas; PyTorch, sentence-transformers and FAISS for retraining |
| Tests | pytest, Node test runner, Playwright, ESLint, `tsc` |
| CI | GitHub Actions (API job and web job) |

---

## API reference

Interactive docs run at `http://127.0.0.1:8811/docs` when the API is up. From the web app, call the same paths under `/core/` instead of `/api/`.

| Area | Endpoints |
|---|---|
| **Microgrid** | `POST /api/microgrid/simulate` · `GET /api/microgrid/source` · `GET /api/microgrid/defaults` |
| **City** | `GET /api/city/overview` · `GET /api/scale-projection` |
| **Carbon** | `GET /api/carbon/factories/{id}/ledger` · `GET /api/emission-factors` |
| **Factories** | `GET /api/factories` · `GET /api/factories/summary` · `GET /api/factories/{id}` · `POST /api/factories` · `POST /api/factories/{id}/recompute` · `POST /api/factories/{id}/activity` |
| **Factory analysis** | `GET /api/factories/{id}/emissions` · `.../equipment` · `.../anomalies` · `.../benchmark` · `.../recommendations` · `.../diagnosis/{anomaly_id}` · `.../symbiosis-matches` · `.../brsr-report` |
| **Clusters** | `GET /api/clusters` · `GET /api/clusters/{id}/factories` · `GET /api/symbiosis/network` |
| **Explainer** | `POST /api/factories/ask` · `POST /api/factories/ask/stream` · `POST /api/factories/{id}/ask` |
| **Consent** | `GET /api/consent-ledger` · `PATCH /api/factories/{id}/consent` |
| **Business** | `GET /api/organizations` · `POST /api/organizations` · `PATCH /api/organizations/{id}/tier` · `POST /api/organizations/{id}/api-keys` · `PATCH /api/factories/{id}/organization` · `GET /api/usage` · `POST /api/usage/track` · `GET /api/vendors` · `GET /api/interventions` |
| **Public API** | `GET /api/public/v1/factories/{id}` |
| **ML** | `GET /api/ml/status` |

Example:

```bash
curl -X POST http://127.0.0.1:8811/api/microgrid/simulate \
  -H "Content-Type: application/json" \
  -d '{"source": {"type": "demo_plant"}, "solar_kwp": 55, "battery_kwh": 111, "battery_kw": 37}'
```

Use `{"type": "factory", "factory_id": "morbi-ceramics-01"}` for a seeded factory. Optional fields set the month, cloud factor, round-trip efficiency, battery wear, carbon price, demand charge, export rate and tariff blocks. The response (`hours`, `inputs`, `scenarios`, `deltas`, `source`, `indicative_annual`, `provenance`) carries the 96-step series and metrics for each controller, the deltas against grid only, an indicative annual figure and the sources behind every input. The full schema is in `/docs`.

---

## What is real and what is modelled

| Part | Status |
|---|---|
| Factories (120 in 9 clusters), demo plant, loads | **Synthetic**, and labelled so in the app. Cluster names and locations are real GIDC clusters. A seeded factory's daily energy comes from its records; the within-day shape is a two-shift template |
| Emission factors | **Cited:** CEA CO₂ Baseline Database v19.0 (0.727 kgCO₂/kWh) and IPCC 2006 |
| Sector benchmarks | Textiles from BEE PAT Cycle 1; ceramics, chemicals and engineering are documented estimates (medium confidence) |
| Solar output in the optimiser | Clear-sky model on a tilted plane, times performance ratio and a cloud factor. **Not PVGIS.** The rooftop planner on `/growth` does use PVGIS |
| Grid carbon intensity | Annual mean from CEA v19.0. The hourly shape around it is illustrative |
| Tariff and demand charge | Editable demo values, not a tariff order |
| Dispatch | Calculated exactly (HiGHS); power balance is checked on every run and covered by tests |
| Annual figures | One day per season times 300 working days. Indicative |
| Carbon-credit values, CO₂ exchange | Screening estimates only |
| Plant machines | Simulated, plus real CWRU bearing recordings where the page says so |

Details and caveats are in [docs/PROVENANCE.md](docs/PROVENANCE.md) and [services/api/data-pipeline/SYNTHETIC_DATA_DISCLOSURE.md](services/api/data-pipeline/SYNTHETIC_DATA_DISCLOSURE.md).

---

## Run it locally

You need **Python 3.12+** and **Node 20+**.

```bash
git clone https://github.com/shreyascoder2006/novastars.git
cd novastars
make setup     # Python and Node dependencies
make seed      # create the database and load 120 synthetic factories
make dev       # API on :8811 and Noonshift on http://localhost:3100
```

On Windows without `make`, the same tasks run through Node:

```powershell
node scripts/noonshift.mjs setup
node scripts/noonshift.mjs seed
node scripts/noonshift.mjs dev          # both
node scripts/noonshift.mjs dev api      # or one: api, web
```

Set `PYTHON` to use a particular interpreter (`$env:PYTHON = "C:\path\to\python.exe"`). A virtual environment is recommended.

| Port | Service |
|---|---|
| 3100 | Noonshift web app |
| 8811 | FastAPI (docs at `/docs`) |

### Configuration

Everything is optional for a local demo. Copy `apps/web/.env.example` to `apps/web/.env.local` to set:

| Variable | Effect |
|---|---|
| `API_ORIGIN` | Where `/core/*` is proxied (default `http://127.0.0.1:8811`) |
| `DATABASE_URL` | Postgres for the plant state; without it the plant state lives in server memory and resets on restart |
| `ANTHROPIC_API_KEY` | Lets the plant assistant use Claude; it answers on the device without it |
| `SESSION_SECRET`, `OWNER_PIN`, `SUPERVISOR_PIN`, `MISTRI_PIN` | Production sign-in |
| `WHATSAPP_*` | WhatsApp alerts and repair approvals |

The API uses SQLite at `services/api/backend/induscope.db` by default. For the JARVIS explainer, run Ollama locally with `llama3.1:8b`; without it the explainer still answers through its deterministic fallback.

---

## Tests and CI

```bash
make test        # needs `make seed` first
```

| Check | What it covers |
|---|---|
| `pytest services/api/tests` (26 tests) | Tariff wrap-around, carbon-intensity mean, solar plausibility, demo plant energy, power balance for every controller, battery limits, optimiser ≤ rule-based cost, carbon-price behaviour, determinism; API shapes, validation, the k-anonymity rule, and that cluster totals equal the sum of factory ledgers |
| `npm run test:engine` | Plant signal-processing self-checks |
| `npm run eval` | Diagnosis accuracy must not regress |
| `npm run test:api` | Route handlers: pipeline, security, end to end |
| `npm run typecheck`, `npm run lint`, `npm run build` | Types, lint and a production build (45 pages) |

GitHub Actions runs two jobs on every push and pull request: **api** (seed and pytest) and **web** (typecheck, lint, engine checks, accuracy, route tests and build). See [.github/workflows/ci.yml](.github/workflows/ci.yml).

---

## Project structure

```
apps/web/                  The Noonshift app (Next.js 16)
  app/                     every route; app/(cluster)/ holds the cluster and carbon workspaces
  app/api/                 the app's own route handlers (plant store, ingest, alerts, assistant)
  components/              app shell, landing page, 3D kit and the plant workspaces
  induscope/               cluster pages, stores, 3D factory twin and assistant (ported from Vite)
  nova/                    the optimiser, ledger and city views and their charts
  lib/                     plant engines (DSP, diagnosis), store, server pipeline
  tests/                   route handler and Playwright tests
services/api/
  backend/app/
    microgrid/             LP dispatch, profiles, plant loads, cluster sizing
    routers/               microgrid, city, carbon, factories, clusters, consent, explainer
    engine/                Scope 1/2 maths, benchmarks, intensity, units
    intelligence/          anomalies, hotspots, root cause, recommender, simulator
    db/                    SQLAlchemy models, seed loader (Alembic migrations alongside)
  ml/                      benchmark model, anomaly autoencoder, symbiosis matcher, explainer
  data-pipeline/           cited factors, synthetic generator, disclosures
  tests/                   microgrid engine and API tests
scripts/noonshift.mjs       cross-platform setup, seed and dev launcher
scripts/capture-screenshots.cjs   regenerates docs/screenshots from the running app
docs/                      architecture, provenance, roadmap, screenshots
```

---

## Design system

"Night grid": a dark graphite base with one colour per kind of energy, used the same way on every page.

| Token | Colour | Means |
|---|---|---|
| Aurora | `#3ee6b0` → `#22c7d8` | Clean energy, primary actions |
| Solar | `#f5b942` | Solar generation, money |
| Battery | `#5ab8ff` | Storage, Scope 2 |
| Grid | `#9b8cff` | Grid import |
| Carbon | `#ff7a5c` | Emissions, Scope 1, hotspots |

The tokens live in `apps/web/app/globals.css`. The plant pages and the cluster pages kept their own class names, which were remapped to the same palette, so the whole app shares one look.

---

## Roadmap

Not built yet:

* Feed live machine readings into `/grid` as an observed load, and use PVGIS yield in the optimiser.
* One plant record and one sign-in across the plant and cluster pages; authentication on the API.
* Real tariff orders, hourly grid intensity, multi-day optimisation, backup reserve and net-metering rules.
* Scope 3 starter (materials and transport).
* Peer-to-peer and virtual net metering across plants, to make the cluster microgrid legally real.
* A pilot with real meters (through existing meters and a Modbus gateway).
* A lighter factory-list endpoint (the cluster pages load about 1 MB on first visit).

The full list is in [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Where it came from

Noonshift joins two earlier projects into one product and adds the energy layer between them.

| Source | What Noonshift takes |
|---|---|
| **Karkhana AI** | The Next.js app shell and the plant workspaces: 3D floor, digital twins, signal processing, diagnosis, repair economics, OEE, energy, rooftop solar, the assistant and story mode. The demo plant's loads also feed the optimiser |
| **Induscope** ([shreyascoder2006/gandhinagar_hackout](https://github.com/shreyascoder2006/gandhinagar_hackout)) | The cluster and carbon workspaces (hotspots with the 3D factory twin, simulator, action plan, regulator, portfolio, CO₂ exchange, consent, intake, BRSR report, public carbon API) and the FastAPI backend with its data, maths and ML |
| **New in Noonshift** | The microgrid optimiser, cluster microgrid sizing, the city map, the carbon ledger, the 3D landing page, the "Night grid" design system and the unified navigation |

How the merge was done is in [apps/web/NOONSHIFT.md](apps/web/NOONSHIFT.md).
