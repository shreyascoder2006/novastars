# Testing

| Command | Where | Checks |
|---|---|---|
| `make test` | root | The main checks |
| `npx playwright test` | `apps/web` | The app in a real browser: roles, optimiser, Autopilot, Blackout, phone menu |
| `python -m pytest services/api/tests` | root | Optimiser physics and API rules. Needs `make seed` first |
| `npm run test:api` | `apps/web` | Device data, security and an end-to-end run |
| `npm run test:engine` | `apps/web` | Signal processing against known tones |
| `npm run eval` | `apps/web` | Diagnosis accuracy must not drop |
| `npm run typecheck`, `npm run lint`, `npm run build` | `apps/web` | Types, style, production build |
| `npx tsx scripts/autopilot-backtest.ts` | `apps/web` | Browser model matches Python; replays the unseen days |

## What the optimiser tests prove

* Power in equals power out at every step, for every controller.
* The battery stays inside its limits and does not borrow from tomorrow.
* The optimiser never costs more than the simple rule.
* Cluster totals equal the sum of their factories.
* Clusters with fewer than three factories reveal no numbers.

## Automatic checks

GitHub Actions runs the API tests, type check, lint, engine checks, accuracy check, route tests and build on every push. The browser tests run locally; they need a graphics card to be quick.
