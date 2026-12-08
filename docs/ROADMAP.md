# Roadmap

Noonshift is one web app (city, grid, carbon and plant workspaces) and one API. Everything below is not built.

## Joining the data

The pages share one interface, but the plant workspaces and the cluster workspaces still keep separate data.

| Item | Why |
|---|---|
| Feed the plant's live machine readings into `/grid` as an observed load | Replaces the template load shape with measurements |
| Use the rooftop planner's PVGIS yield on `/grid` | Replaces the clear-sky model with a sourced series |
| Show a factory's hotspots and root causes beside its dispatch result | One screen per factory |
| One plant record for both (today the plant workspaces keep their own store; the cluster pages use the API database) | Removes the duplicate demo factories |
| Single sign-on and one role model | The plant pages have PIN personas, the cluster pages a browser-stored role toggle, and the API has no authentication |
| Refactor the cluster pages for the React Compiler rules | ESLint reports them as warnings (`eslint.config.mjs`) |
| A lighter factory list endpoint for the cluster pages | They load all 120 factories with full detail (about 1 MB) on first visit |

## Automation

| Item | Why |
|---|---|
| Connect Autopilot to a relay or PLC in one pilot factory | Today it only shows what it would do |
| Retrain the sun model after a second monsoon | It does worse than the plain forecast in August |
| Learn sleep timers from real current clamps | The stops are simulated |
| Train SunScan and part inspection on real labelled photos | Both were built on drawn or rendered images |

## Microgrid and carbon

| Item | Why |
|---|---|
| Real tariff orders and hourly grid intensity | Replaces demo values and the illustrative shape |
| Multi-day and seasonal optimisation | Removes the one-day-times-300 shortcut |
| Reserve and outage mode | Battery held back for backup |
| Time-of-day export and net metering rules | Value solar export correctly |
| Scope 3 starter (materials, transport) | Completes the ledger |
| Load forecasting from meter data | Replaces templates with measured shapes |
| Peer-to-peer and virtual net metering across plants | Makes the cluster microgrid legally real |

## City scale

* Municipal API with anonymised aggregates
* Feeder-level and demand-response views
* Real boundary layers for the map once a licensed source is chosen

## Platform

* Real authentication and roles (see above)
* Restrict CORS and rate-limit server-side
* Run the Playwright smoke tests (`apps/web/tests`) in CI and extend them to the city, grid and cluster pages
* A pilot with real meters (through existing meters and a Modbus gateway) to turn simulated inputs into observed ones
* Deployment recipe for the web app and the API together (`apps/web/vercel.json` covers the web app only; the API still needs one)
