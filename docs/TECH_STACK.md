# Tech stack, and why we chose it

Three rules guided the choices: it must run on an ordinary laptop, it must work without paid keys, and every number must be traceable.

## Web app

| Tool | Used for | Why this one | Considered instead |
|---|---|---|---|
| **Next.js 16** | Pages and the app's own API | Pages, server routes and the proxy to Python in one project | Vite with a separate server: two things to deploy |
| **React 19** | Interface | The 3D, motion and map libraries we need all support it | Svelte: a smaller 3D ecosystem |
| **TypeScript** | All web code | Units and shapes matter when most values are kW, kWh or ₹ | JavaScript: errors surface late |
| **Tailwind CSS 4** | Styling | Shared colour tokens keep many pages looking like one product | CSS modules: slower to keep consistent |
| **Zustand** | Shared state | Tiny, and works outside components | Redux: more ceremony than we need |
| **Phosphor Icons** | Icons | Filled and outline versions of the same icon show on and off | — |

## 3D and motion

| Tool | Used for | Why |
|---|---|---|
| **Three.js + React Three Fiber** | Factory, twins, landing | 3D scenes as React components, sharing state with the page |
| **drei, postprocessing** | Cameras, bloom, shading | Ready-made pieces that make scenes look real |
| **GSAP ScrollTrigger + Lenis** | Landing scroll | Ties the camera to the scroll smoothly |
| **motion** | Interface transitions | Simple, and works with the reduced-motion setting |

Phones get still pictures on the landing page instead of live 3D, to save battery and data.

## Maps

| Tool | Used for | Why |
|---|---|---|
| **MapLibre GL** | City map, solar planner | Open source, 3D terrain, no key |
| **Leaflet** | Simpler cluster maps | Light |
| **Sentinel-2 cloudless (EOX), Mapterhorn, OpenFreeMap** | Imagery, terrain, roads and buildings | Open data, no key. Check each provider's terms before production use |

We did not use Google Maps: it needs a billing account.

## API and optimisation

| Tool | Used for | Why this one | Considered instead |
|---|---|---|---|
| **FastAPI** | Grid, carbon and city API | Checks inputs and writes its own docs. Python is where the optimisation and ML libraries are | Node: weaker numerical libraries |
| **SciPy + HiGHS** | Microgrid planning | Exact, free and fast. The problem is linear, so it needs nothing heavier | Gurobi (paid); reinforcement learning (hard to explain) |
| **SQLAlchemy + Alembic** | Database | The same code runs on SQLite and Postgres | Raw SQL |
| **SQLite / Postgres** | Storage | SQLite needs no setup for a demo; Postgres is there for real use | — |

## Machine learning

| Tool | Used for | Why |
|---|---|---|
| **LightGBM** | Sun forecaster, emissions benchmark | Strong on small tables, trains in seconds, and exports to JSON so it runs in TypeScript |
| **scikit-learn, pandas** | Data and checks | Standard |
| **Plain TypeScript** | Vibration, inspection, SunScan | Runs in the browser, so photos stay on the device |
| **Tesseract.js** | Nameplates and bills | OCR in the browser |
| **PyTorch, MiniLM, FAISS** | Experiments, waste matching | Optional |

Scores are in [MODELS.md](MODELS.md).

## Outside data

| Source | Used for | If it is down |
|---|---|---|
| Open-Meteo | Sunlight forecast, satellite history | Noon pages use a labelled clear-sky day; Autopilot hides "Tomorrow" |
| PVGIS, OpenStreetMap | Solar planner | A saved sample |
| CEA, IPCC | Emission factors | Stored in the project |
| CWRU | Real bearing recordings | Stored in the project |

## Quality

| Tool | Why |
|---|---|
| **Playwright** | Tests what a person sees, 3D included |
| **pytest** | Checks the optimiser obeys physics, such as power in = power out |
| **ESLint, `tsc`** | Catch mistakes early |
| **GitHub Actions** | Runs API tests, type checks, accuracy checks and the build on every push |
