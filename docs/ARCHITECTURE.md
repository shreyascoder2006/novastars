# Architecture

```
Browser ──► Noonshift (apps/web, :3100, Next.js 16)
              │  /api/*    the app's own route handlers (plant store, ingest, alerts, work orders, records, assistant)
              │  /core/*   rewritten to the FastAPI /api/* (next.config.ts), so no CORS
              ▼
            FastAPI (services/api/backend, :8811)
              ├─ routers/microgrid.py   simulate, source, defaults
              ├─ routers/city.py        cluster overview, k-anonymity
              ├─ routers/carbon.py      factory ledger
              ├─ routers/* (Induscope)  factories, clusters, onboarding, consent, BRSR, explainer
              ├─ microgrid/             profiles, plant, dispatch, service, cluster, sources
              ├─ engine/, intelligence/ Scope 1/2 maths, root cause, simulator (Induscope)
              └─ db/                    SQLAlchemy models, Alembic, seed loader (SQLite or Postgres)
            ml/ and data-pipeline/      imported by the Induscope routers
```

## The microgrid engine (`services/api/backend/app/microgrid/`)

| Module | Job |
|---|---|
| `profiles.py` | 96 fifteen-minute steps. Solar per kWp (NOAA sun position, Kasten-Young air mass, Meinel clear-sky irradiance, tilted plane), tariff blocks, carbon-intensity vector whose mean is the CEA annual factor |
| `plant.py` | Load profiles: the Karkhana demo plant (nine consumers, energy matches its model exactly) and a template shape for any seeded factory; annual electricity from the database |
| `dispatch.py` | Four controllers and one scorer. The optimiser is a linear programme (scipy HiGHS) with grid import, export, charge, discharge, solar used, state of charge and one peak variable |
| `service.py` | Runs all four controllers on one input set, verifies power balance, returns series, metrics and deltas |
| `sources.py` | Resolves a load source and suggests equipment sizing |
| `cluster.py` | Averages the optimiser over four seasonal days and scales to the working year |

### The optimisation problem

For each 15-minute step `t`, with `Δt = 0.25 h`:

* minimise `Σ (price_t + λ·ci_t)·g_t·Δt − export_rate·Σ e_t·Δt + wear·Σ d_t·Δt + demand_rate/30/pf · P`
* subject to `u_t + g_t + d_t = load_t + c_t + e_t` (power balance), `0 ≤ u_t ≤ solar_t`, `e_t ≤ u_t`, `g_t ≤ P`
* battery: `soc_t = soc_{t-1} + η·c_t·Δt − d_t·Δt/η`, SoC bounds, power limits, and end-of-day SoC at least the starting SoC

`g` is grid import, `u` solar used, `c`/`d` battery charge and discharge, `P` the day's maximum grid demand, `λ` the shadow price of carbon (a weight, never counted as cash) and `ci` the grid carbon intensity.

### Fair comparison

The rule-based controller can end the day with a less charged battery than it started with, which is borrowed energy. `score()` charges that shortfall at the day's cheapest tariff, so no controller wins by draining the battery. A test checks the cost-only optimum is never worse than the rule-based result.

## Data flow for a request

1. `POST /api/microgrid/simulate` with a source and equipment sizes.
2. `build_source` returns a load vector (demo plant or database-derived).
3. `run` builds solar, tariff and carbon vectors, runs the four controllers, checks the balance residual, scores them identically.
4. The response carries series for charts, metrics per controller, deltas, an indicative annual figure and the provenance list.

## The web app (`apps/web`)

One Next.js 16 app router project (Tailwind 4, React 19, React Three Fiber, Zustand, motion). It started as the Karkhana AI app; the Induscope pages and the new Noonshift views were moved into it.

| Folder | What it holds |
|---|---|
| `app/` | Every route. The root layout carries the top rail, command palette, assistant, agent feed and demo autopilot |
| `app/(cluster)/` | The Induscope routes. A route group whose layout loads the 120-factory store once and renders a context bar (factory, role, language, usage meter) |
| `components/` | Shell (`TopRail`, `CommandPalette`, `NovaMark`), the landing page (`NovaLanding`, `CityScene`) and the plant workspaces |
| `induscope/` | Induscope's pages, components and stores, ported from Vite. `router.tsx` is a small shim that maps its `react-router` calls (`Link`, `useNavigate`, `useParams`) onto Next routes, so the pages kept their code. `lib/api.ts` calls `/core/*` |
| `nova/` | The optimiser, ledger and city views, their charts (`DispatchChart`, `ScopeBars`, Leaflet `CityMap`) and shared panels |
| `lib/` | Plant engines, store, server pipeline, assistant (from Karkhana) |

### Design system

"Night grid": a dark graphite base with aurora green (`#3ee6b0`) for clean energy, solar amber, battery blue, grid violet and carbon coral. The tokens live in `app/globals.css`. Karkhana's token names (`graphite`, `brass`, `signal`, `fg`) were kept and remapped, and Induscope's `--color-*` variables point at the same palette, so both sets of pages share one look without rewriting their markup.

### Rendering

Pages whose output depends on the browser (WebGL, Leaflet, localStorage, simulation run on the client) render inside `ClientOnly` or through `next/dynamic` with `ssr: false`. The `(cluster)` pages set `instant = false` because they render from the client-side factory store. Path-aware chrome in the root layout sits inside `Suspense` so dynamic routes can stream. The landing scene pauses its render loop when scrolled out of view and caps its quality tier for integrated GPUs.

### Ports

| Port | Service | Env override |
|---|---|---|
| 8811 | API | `API_ORIGIN` in the web app |
| 3100 | Noonshift | — |

## Tests

`services/api/tests/test_microgrid.py` covers tariff wrap-around, the carbon-intensity mean, solar plausibility, the demo plant's energy, power balance for every controller, battery limits, optimiser ≤ rule-based cost, carbon price behaviour and determinism. `test_api.py` covers endpoint shapes, validation, the k-anonymity rule and that cluster totals equal the sum of factory ledgers.
