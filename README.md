<div align="center">

# Noonshift

### Know what your factory wastes.

**Cheaper power, less carbon and fewer breakdowns for India's small factories.**

`Sustainability & CleanTech`

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react) ![Three.js](https://img.shields.io/badge/Three.js-3D-000?logo=threedotjs) ![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi) ![LightGBM](https://img.shields.io/badge/ML-LightGBM-3ee6b0) ![HiGHS](https://img.shields.io/badge/optimiser-HiGHS-f5b942)

<img src="docs/screenshots/landing.jpg" alt="Noonshift landing page: a small factory at sunrise" width="100%" />

[Quick start](#quick-start) · [Features](docs/FEATURES.md) · [Models](docs/MODELS.md) · [Architecture](docs/ARCHITECTURE.md) · [Demo guide](docs/DEMO_GUIDE.md) · [All docs](docs/README.md)

</div>

---

## Contents

[The problem](#the-problem) · [The solution](#the-solution) · [Prototype tour](#prototype-tour) · [Features](#features) · [Models](#models) · [Architecture](#architecture) · [Tech stack](#tech-stack) · [Quick start](#quick-start) · [Testing](#testing) · [What is real](#what-is-real) · [Structure](#project-structure) · [Roadmap](#roadmap) · [Documentation](#documentation)

---

## The problem

India's small factories sit in dense clusters and share three blind spots.

| Blind spot | What it costs |
|---|---|
| **Power is bought, not planned** | Higher bills, and more coal power than needed |
| **Carbon is invisible** | Buyers ask for numbers the factory does not have |
| **Machines fail without warning** | Breakdowns, scrap and wasted power |

And the rules just changed. In April 2026 Gujarat replaced its HT night concession with a rebate for power used [between 11:00 and 15:00](https://gercin.org/wp-content/uploads/2026/03/English-Press-Note-.pdf). **Cheap power moved to noon.** Noonshift helps factories move with it.

[More on the problem →](docs/PROBLEM.md)

## The solution

```mermaid
flowchart LR
    A["See<br/>digital twin"] --> B["Shift<br/>work into the sun"] --> C["Store<br/>battery for evenings<br/>and power cuts"] --> D["Account<br/>every tonne"] --> E["Share<br/>across the cluster"]
```

In a replay of our example plant over **101 days of real sunlight**, Autopilot:

| | Usual day | With Autopilot | Change |
|---|---|---|---|
| Power cost | ₹5,299 | ₹3,978 | **25% less** |
| CO₂ | 466 kg | 328 kg | **30% less** |

The sunlight is real; the plant and prices are examples. [How we measured it →](docs/MODELS.md#does-it-save-money)

---

## Prototype tour

Every picture is from the running app.

### 1. Arrive and choose who you are

| Noon: power is cheapest | Night: the grid fails |
|---|---|
| <img src="docs/screenshots/landing-noon.jpg" alt="Inside the factory at noon" width="100%" /> | <img src="docs/screenshots/landing-night.jpg" alt="The factory lit at night" width="100%" /> |

<img src="docs/screenshots/personas.jpg" alt="Choose a role: owner, supervisor or mistri" width="100%" />

### 2. Step into the digital twin

<img src="docs/screenshots/plant-floor.jpg" alt="The whole factory in 3D with machine status tags" width="100%" />

| Inside one machine | Why it is failing |
|---|---|
| <img src="docs/screenshots/digital-twin.jpg" alt="Digital twin of CNC-04" width="100%" /> | <img src="docs/screenshots/diagnosis.jpg" alt="Diagnosis with evidence" width="100%" /> |

### 3. Let it run itself

<img src="docs/screenshots/autopilot.jpg" alt="Autopilot running a day and asking before a repair" width="100%" />

### 4. Plan your power

| Today | Blackout |
|---|---|
| <img src="docs/screenshots/today.jpg" alt="Today: power is costly now" width="100%" /> | <img src="docs/screenshots/blackout.jpg" alt="Blackout simulator in 3D" width="100%" /> |

| Bill X-ray | Noon Dial |
|---|---|
| <img src="docs/screenshots/bill-xray.jpg" alt="Bill X-ray finding hidden charges" width="100%" /> | <img src="docs/screenshots/noon-dial.jpg" alt="Noon Dial" width="100%" /> |

| Microgrid optimiser | Plant energy |
|---|---|
| <img src="docs/screenshots/grid-dispatch.jpg" alt="One day planned in 96 steps" width="100%" /> | <img src="docs/screenshots/energy.jpg" alt="Where the energy goes" width="100%" /> |

### 5. See with AI

| SunScan: solar panels | Part inspection |
|---|---|
| <img src="docs/screenshots/sunscan.jpg" alt="SunScan finding faults on panels" width="100%" /> | <img src="docs/screenshots/vision.jpg" alt="A scratch found on a machined part" width="100%" /> |

### 6. Count the carbon, plan the city

| City map | Regulator view |
|---|---|
| <img src="docs/screenshots/city.jpg" alt="Gujarat clusters on satellite terrain" width="100%" /> | <img src="docs/screenshots/regulator.jpg" alt="Clusters ranked by avoidable emissions" width="100%" /> |

| Carbon ledger | Action plan |
|---|---|
| <img src="docs/screenshots/ledger.jpg" alt="Scope 1 and 2 by month" width="100%" /> | <img src="docs/screenshots/action-plan.jpg" alt="Costed action plan" width="100%" /> |

| Noon Wave | Solar planner |
|---|---|
| <img src="docs/screenshots/noon-wave.jpg" alt="A cluster taking turns in the sun" width="100%" /> | <img src="docs/screenshots/solar-planner.jpg" alt="Solar panels planned on real roofs" width="100%" /> |

### 7. On a phone

<p align="center">
<img src="docs/screenshots/phone-landing.jpg" alt="Landing page on a phone" width="30%" /> <img src="docs/screenshots/phone-today.jpg" alt="Today on a phone" width="30%" /> <img src="docs/screenshots/phone-autopilot.jpg" alt="Autopilot on a phone" width="30%" />
</p>

---

## Features

| Feature | Page | What it does |
|---|---|---|
| **Digital twin** | `/floor` | The whole factory in 3D. Click a machine to go inside |
| **Autopilot** | `/autopilot` | Runs the plant's day: moves jobs, sleeps idle machines, holds the peak |
| **Today** | `/today` | Is power cheap now? In English, Hindi or Gujarati |
| **Noon Dial** | `/noon` | Drag jobs to the cheapest hours |
| **Noon Wave** | `/wave` | A cluster takes turns, so nobody builds a new peak |
| **Bill X-ray** | `/xray` | Finds avoidable charges and prices the fix |
| **Bill to plan** | `/bill` | One bill to a solar and battery plan |
| **Blackout** | `/blackout` | What stays on in a power cut, in 3D |
| **SunScan** | `/sunscan` | Finds panel faults; exports COCO, YOLO, Pascal VOC |
| **Microgrid optimiser** | `/grid` | The cheapest mix of solar, battery and grid |
| **Diagnosis** | `/diagnosis` | Finds failing bearings and shows the evidence |
| **Inspection** | `/vision` | Learns good parts, flags bad ones |
| **Carbon ledger** | `/ledger` | Every tonne traced to a fuel |
| **City map** | `/city` | Nine clusters and their shared microgrids |

Press **Ctrl K** (or **Cmd K**) to jump anywhere. [Every feature and why it exists →](docs/FEATURES.md)

## Models

| Model | Result | Tested on |
|---|---|---|
| **Sun forecaster** (LightGBM) | 16% less error than the weather forecast | Real satellite data, 122 later days |
| **Bearing diagnosis** | 99.4% correct; 86.7% in the hardest test | Simulated machine |
| **Emissions benchmark** (LightGBM) | R² 0.977 | Synthetic factories |
| **SunScan** | 85% precision, 96% recall | Drawn panels |
| **Part inspection** (PaDiM-style) | 7 of 7 right | Rendered images |
| **Anomaly rule** | Recall 0.913, precision 0.553. Beat our neural network, which we rejected | Planted anomalies |

The sun forecaster is worse than the plain forecast in the monsoon, so Autopilot asks first on unclear days. [Full results and limits →](docs/MODELS.md)

## Architecture

```mermaid
flowchart TB
    user(["Browser"]) --> ui
    subgraph web["Web app: Next.js 16"]
        ui["Pages, 3D, maps"] --> engines["Browser engines<br/>vibration, vision, scheduling"]
        ui --> routes["Route handlers<br/>sun model, devices, work orders"]
        ui --> proxy["Proxy"]
    end
    subgraph api["Python API: FastAPI"]
        routers["Routers"] --> lp["Microgrid optimiser<br/>HiGHS"]
        routers --> carbon["Carbon engine"] --> db[("Database<br/>120 synthetic factories")]
        routers --> ml["ML models"]
    end
    proxy --> routers
    routes --> meteo["Open-Meteo<br/>weather and satellite"]
```

[Diagrams for Autopilot, diagnosis and the optimiser →](docs/ARCHITECTURE.md)

## Tech stack

| Layer | Tools | Why |
|---|---|---|
| Web | Next.js 16, React 19, TypeScript, Tailwind 4 | One project for pages and server routes |
| 3D | Three.js, React Three Fiber, GSAP, Lenis | A factory anyone understands at a glance |
| Maps | MapLibre, Leaflet, Sentinel-2 imagery | Real terrain with no key |
| API | FastAPI, SQLAlchemy | Python has the best optimisation and ML tools |
| Optimiser | SciPy HiGHS | Exact, fast and free |
| ML | LightGBM, plus engines in TypeScript | Trains in seconds, runs in the browser |
| Tests | Playwright, pytest, GitHub Actions | Checks what people see, and the physics |

[Every tool and what we considered instead →](docs/TECH_STACK.md)

## Quick start

You need **Python 3.12+** and **Node 20+**.

```bash
git clone https://github.com/shreyascoder2006/novastars.git
cd novastars
make setup     # install everything
make seed      # create the example factories
make dev       # start the app
```

Open **http://localhost:3100**, press **Open the digital twin** and choose a role.

On Windows, use `node scripts/noonshift.mjs setup`, then `seed`, then `dev`. [Settings and troubleshooting →](docs/SETUP.md) · [API →](docs/API.md)

## Testing

```bash
make test                               # main checks
cd apps/web && npx playwright test      # the app in a real browser
```

[What is tested →](docs/TESTING.md)

## What is real

| Real | Simulated or example |
|---|---|
| Satellite sunlight and weather forecasts | The 120 factories and the demo plant |
| Emission factors (CEA, IPCC) | Machine readings and stops |
| Two CWRU bearing recordings | Prices and tariffs |
| Map imagery, terrain and buildings | Autopilot's control: it is not wired to real switches |

[Sources and limits →](docs/PROVENANCE.md)

## Project structure

```
apps/web/               the web app
  app/                  pages and route handlers
  components/           landing, 3D scenes, plant pages
  cluster/              cluster and carbon pages
  nova/                 grid, ledger and city views; UI kit
  lib/                  engines: vibration, Autopilot, SunScan
services/api/           the Python API
  backend/app/          routers, optimiser, carbon engine
  ml/                   training scripts and results
  data-pipeline/        emission factors, example factories
docs/                   documentation and screenshots
scripts/                setup and screenshot tools
```

## Roadmap

1. Connect Autopilot to real switches in one pilot factory.
2. Retrain the sun model after a second monsoon.
3. Train the vision models on real photos.
4. Use real meters and tariff orders.
5. Add sign-in to the Python API.

[Full roadmap →](docs/ROADMAP.md)

## Documentation

| | |
|---|---|
| [Problem](docs/PROBLEM.md) | [Features](docs/FEATURES.md) |
| [Models](docs/MODELS.md) | [Tech stack](docs/TECH_STACK.md) |
| [Architecture](docs/ARCHITECTURE.md) | [API](docs/API.md) |
| [Setup](docs/SETUP.md) | [Testing](docs/TESTING.md) |
| [Design](docs/DESIGN.md) | [Data sources](docs/PROVENANCE.md) |
| [Roadmap](docs/ROADMAP.md) | [Demo guide](docs/DEMO_GUIDE.md) |
