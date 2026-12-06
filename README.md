# NovaStar

**Clean power for India's industrial clusters.**

Theme: Sustainability and CleanTech (smart cities, microgrid optimisation, carbon tracking).

NovaStar plans solar, battery and grid power for a factory or a whole industrial cluster, scores the plan in rupees, kilowatts and tonnes of CO₂e, keeps the Scope 1 and Scope 2 ledger that goes with it, and watches the machines that use the power. It is one web app with one navigation, one design system and one API, built from two earlier projects:

| From | What NovaStar takes |
|---|---|
| **Karkhana AI** ([KarKhana-Build2036](https://github.com/vizsh/KarKhana-Build2036)) | The Next.js app shell, the plant workspaces (3D floor, digital twins, signal processing, diagnosis, repair economics, OEE, energy, rooftop solar), the assistant and the demo film. The demo plant's loads are also ported into the optimiser |
| **Induscope** ([gandhinagar_hackout](https://github.com/shreyascoder2006/gandhinagar_hackout)) | The cluster and carbon workspaces (hotspots with a 3D factory twin, what-if simulator, action plan, regulator rollup, lender portfolio, CO₂ exchange, consent ledger, intake, BRSR report, public carbon API) and its FastAPI backend: 120 synthetic factories in 9 clusters, Scope 1/2 maths with cited factors, the k-anonymity rule and the ML layer |
| **New in NovaStar** | The dispatch optimiser, cluster microgrid sizing, the city map, the carbon ledger, the "Night grid" design system, the 3D landing page and the unified navigation |

## Four scales, one interface

| Section | Pages |
|---|---|
| **City** | `/city` clusters on a map with a shared microgrid sized for each, `/regulator`, `/co2-exchange`, `/portfolio`, `/consent` |
| **Grid** | `/grid` microgrid optimiser, `/energy` plant energy and demand guard, `/growth` rooftop solar planner |
| **Carbon** | `/ledger` Scope 1/2 ledger, `/hotspots`, `/simulate`, `/plan`, `/carbon` CO₂ per part |
| **Plant** | `/floor`, `/twins/cnc-04`, `/live`, `/diagnosis`, `/maintenance`, `/signals`, `/oee`, `/flow`, `/jobs`, `/machines`, `/alerts`, `/inspect`, `/vision`, `/andon` |
| **Platform** | `/intake`, `/onboard`, `/data`, `/developers`, `/carbon-api`, `/owner`, `/record`, `/validation`, `/story`, `/learn`, `/settings` |

Press **Ctrl+K** anywhere to jump to any page.

* **Microgrid optimiser** (`/grid`): choose the demo plant or a seeded factory, size solar and battery, set a price on carbon. An exact linear programme plans the day in 96 fifteen-minute steps and is compared with grid-only, solar-only and rule-based-battery controllers on identical inputs. It minimises energy cost, the maximum-demand charge, battery wear and a shadow price on grid carbon.
* **Carbon ledger** (`/ledger`): monthly Scope 1 and Scope 2 for a factory, traced to fuels and emission factors, with how much a site microgrid removes and how much it cannot.
* **City view** (`/city`): clusters as city districts on a map. Emissions, Scope 2 share and the potential of one shared solar and battery plant per cluster. Clusters with fewer than three factories are shown without numbers.

## Run it

Needs Python 3.12 or newer and Node 20 or newer.

```bash
make setup     # Python and Node dependencies
make seed      # create the database, load 120 synthetic factories
make dev       # API on 8811 and NovaStar on http://localhost:3100
make test      # API tests (run `make seed` first), then the plant engine, accuracy and route tests
```

On Windows without `make`, the same tasks run through Node:

```powershell
node scripts/novastar.mjs setup
node scripts/novastar.mjs seed
node scripts/novastar.mjs dev          # both
node scripts/novastar.mjs dev api      # or one: api, web
```

Set `PYTHON` to use a particular interpreter (`$env:PYTHON = "C:\path\to\python.exe"`). The web app proxies `/core/*` to the API's `/api/*` (`API_ORIGIN`, default `http://127.0.0.1:8811`), so the browser never calls the API cross-origin. The plant workspaces run without the API; the city, grid, carbon and cluster pages need it.

## What is real and what is modelled

| Part | Status |
|---|---|
| Factories, demo plant, loads | Synthetic. Daily energy of a seeded factory comes from its records; the within-day shape is a two-shift template |
| Emission factors | Cited: CEA CO₂ Baseline Database v19.0 (0.727 kgCO₂/kWh) and IPCC 2006 |
| Solar output in the optimiser | Clear-sky model on a tilted plane, times performance ratio and a cloud factor. **Not PVGIS.** The rooftop planner on `/growth` does use PVGIS |
| Grid carbon intensity | Annual mean from CEA v19.0. The hourly shape around it is illustrative |
| Tariff and demand charge | Editable demo values, not a tariff order |
| Dispatch | Calculated exactly (HiGHS); power balance is checked on every run and covered by tests |
| Annual figures | One day per season times 300 working days. Indicative |
| Plant machines | Simulated, plus real bearing recordings (CWRU) where the page says so |

Details and caveats are in [docs/PROVENANCE.md](docs/PROVENANCE.md). Architecture is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). What is not built yet is in [docs/ROADMAP.md](docs/ROADMAP.md).

## Layout

```
apps/web/              The NovaStar app, Next.js 16 (see apps/web/NOVASTAR.md)
  app/                 every route; app/(cluster)/ holds the Induscope workspaces
  components/          app shell, landing page, plant workspaces (from Karkhana)
  induscope/           Induscope pages, stores and components, ported from Vite
  nova/                the optimiser, ledger and city views and their charts (new)
services/api/
  backend/app/         FastAPI: engine, intelligence, routers, db   (from Induscope)
    microgrid/         dispatch optimiser, profiles, plant loads    (new)
    routers/           microgrid.py, city.py, carbon.py             (new)
  ml/                  benchmark model, symbiosis matcher, explainer (from Induscope)
  data-pipeline/       sourced factors and the synthetic generator   (from Induscope)
  tests/               microgrid engine and API tests                (new)
scripts/novastar.mjs   cross-platform setup, seed and dev launcher
docs/
```
