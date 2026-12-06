# How this app was built

This directory is the whole NovaStar web app. It began as the Karkhana AI app from <https://github.com/vizsh/KarKhana-Build2036> (commit `7e431d4`, tracked files only). The Induscope pages from <https://github.com/shreyascoder2006/gandhinagar_hackout> and the new NovaStar views were then moved into it, and everything was given one navigation and one design system. `README.md` and `docs/context/` are Karkhana's own documents and describe the plant workspaces.

## Left out of the Karkhana copy

Large media the app does not need: `docs/deck`, `docs/film-pitch`, `docs/media`, `docs/dossier` and `docs/context/screenshots` (about 64 MB). The upstream repository has them. Its `.github/workflows` moved to the repository root as the `web` job in `.github/workflows/ci.yml`. The old Karkhana landing page (`Landing`, `Bento`, `HeroScene`, `AttractPrompt`, `TourPicker`) was replaced by `components/landing/NovaLanding.tsx`.

## Changed in the Karkhana code

| Area | Change |
|---|---|
| Brand | "Karkhana AI" became NovaStar in titles, copy, the assistant prompt, signed-record issuer and the OpenAPI title. The store hook keeps its name (`useKarkhana`) |
| Design | `app/globals.css` rewritten as the "Night grid" palette; the old token names were remapped and hard-coded colours in components were mapped to the new palette |
| Shell | `TopRail` regrouped into City, Grid, Carbon, Plant and Platform; `CommandPalette` lists every page; path-aware chrome in `app/layout.tsx` sits inside `Suspense` |
| Demo film | Chapter one opens on `/inspect` instead of the old scrolling landing page |
| 3D | `KitCanvas` accepts `maxTier` so decorative scenes stay light on integrated GPUs |
| Ports | `dev` and `start` use 3100 (also `playwright.config.ts`, `shots/`, `scripts/device-sim.ts`) |
| Lint | `eslint.config.mjs` reports three React Compiler rules as warnings for `induscope/**` only |

## Added

| Path | What |
|---|---|
| `induscope/` | Induscope's pages, components, stores and libraries, moved from Vite. `router.tsx` maps its `react-router` calls onto Next routes; `lib/api.ts` calls `/core/*`; its colours point at the shared palette |
| `app/(cluster)/` | The Induscope routes: `/hotspots`, `/simulate`, `/plan`, `/regulator`, `/portfolio`, `/intake`, `/co2-exchange`, `/report/[factoryId]`, `/consent`, `/carbon-api` |
| `nova/` | `/grid`, `/ledger` and `/city`, with their charts and panels |
| `components/landing/` | `NovaLanding` and the `CityScene` 3D hero |
| `next.config.ts` | Rewrites `/core/*` to the FastAPI service (`API_ORIGIN`, default `http://127.0.0.1:8811`) |

## Running it

```bash
npm ci
npm run dev        # http://localhost:3100
```

The plant pages work on their own. The city, grid, carbon and cluster pages need the API: from the repository root, `make dev` or `node scripts/novastar.mjs dev` starts both. `DATABASE_URL` enables the durable Postgres store for the plant state (see `.env.example`); without it the plant state lives in server memory and resets on restart.
