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
