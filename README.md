<div align="center">

# NovaStar

**Clean power for India's industrial clusters.**

Plan solar, battery and grid power for a factory or a whole cluster, keep the carbon account that goes with it, and watch the machines that use the power. One app, from the district map down to a single bearing.

`Sustainability & CleanTech` · `Smart cities` · `Microgrid optimisation` · `Carbon tracking`

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react) ![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?logo=fastapi) ![Python 3.12](https://img.shields.io/badge/Python-3.12-3776ab?logo=python&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-R3F-000?logo=threedotjs) ![HiGHS LP](https://img.shields.io/badge/optimiser-HiGHS%20LP-3ee6b0)

<img src="docs/screenshots/01-landing.jpg" alt="NovaStar landing page: a 3D night city of factories with solar roofs, battery packs and power lines, under the headline Clean power for India's industrial clusters" width="100%" />

</div>

---

## Contents

1. [The problem](#the-problem)
2. [What NovaStar does](#what-novastar-does)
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

## What NovaStar does

NovaStar works at four scales in one interface, with one navigation, one design system and one API.

| Scale | Question it answers | Main pages |
|---|---|---|
| **City** | Where is the carbon, and what would a shared microgrid per cluster do? | `/city`, `/regulator`, `/co2-exchange`, `/portfolio`, `/consent` |
| **Grid** | How should this plant use solar, battery and grid, minute by minute? | `/grid`, `/energy`, `/growth` |
| **Carbon** | Which fuel, process and month drives the footprint, and what is the cheapest way down? | `/ledger`, `/hotspots`, `/simulate`, `/plan`, `/carbon` |
| **Plant** | Which machine is failing or wasting power, and what should we do about it? | `/floor`, `/twins/cnc-04`, `/live`, `/diagnosis`, `/maintenance`, `/signals`, `/oee`, `/flow`, `/jobs`, `/machines`, `/alerts`, `/inspect`, `/vision`, `/andon` |
| **Platform** | Onboarding, data, developer API, reports, settings | `/intake`, `/onboard`, `/data`, `/developers`, `/carbon-api`, `/owner`, `/record`, `/validation`, `/story`, `/learn`, `/settings`, `/report/[factoryId]` |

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
