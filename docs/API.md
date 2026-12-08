# API reference

There are two APIs. The **Python API** (port 8811) does the grid, carbon and city maths. The **app API** (port 3100) serves the plant pages.

## Python API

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

## App API

| Area | Endpoints |
|---|---|
| Autopilot | `GET /api/autopilot`: tomorrow's sun over Ahmedabad, corrected by the trained model |
| Sunlight | `GET /api/sunforecast?city=ahmedabad`: three days, hourly |
| Solar planner | `/api/pvgis`, `/api/buildings`, `/api/geocode` |
| Assistant | `/api/ask` |
| Sign-in and sync | `/api/session`, `/api/sync` |
| Device data | `/api/v1/ingest`, `/api/v1/stream`, `/api/telemetry` (demo) |
| Plant | `/api/v1/plant`, `/machines`, `/machines/{id}`, `/machines/{id}/readings`, `/machines/{id}/baseline` |
| Work | `/api/v1/alerts`, `/workorders`, `/parts`, `/reliability`, `/metrics` |
| Trust | `/api/v1/records`, `/records/verify`, `/audit`, `/audit/verify`, `/users`, `/devices` |
| WhatsApp | `/api/whatsapp/notify`, `/api/whatsapp/webhook` |
| Health | `/api/health` |

`GET /api/autopilot` returns hourly arrays in W/m²:

```json
{ "date": "2026-12-09", "weather": [], "sun": [], "p10": [], "p50": [], "p90": [] }
```

`weather` is the raw forecast, `p50` (also `sun`) the corrected one, and `p10` to `p90` the likely range. It returns 503 when the forecast cannot be reached. The full app specification is at `/openapi.json`.

## Security

The Python API has **no sign-in yet**, so do not expose it to the internet. The app API checks roles on the server.
