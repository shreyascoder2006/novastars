<div align="center">

# Noonshift

### Know what your factory wastes.

**Cheaper power, less carbon and fewer breakdowns for India's small factories.**

`Sustainability & CleanTech`

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react) ![Three.js](https://img.shields.io/badge/Three.js-3D-000?logo=threedotjs) ![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi) ![LightGBM](https://img.shields.io/badge/ML-LightGBM-3ee6b0) ![HiGHS](https://img.shields.io/badge/optimiser-HiGHS-f5b942)

<img src="docs/screenshots/landing.jpg" alt="Noonshift landing page: a small factory at sunrise" width="100%" />

[Quick start](#13-quick-start) · [Features](#5-features-in-detail) · [Models](#6-models-and-results) · [Architecture](#8-architecture) · [Demo guide](docs/DEMO_GUIDE.md) · [All docs](docs/README.md)

</div>

---

## Contents

1. [Overview](#1-overview)
2. [The problem](#2-the-problem)
3. [The solution](#3-the-solution)
4. [Who it is for](#4-who-it-is-for)
5. [Features in detail](#5-features-in-detail)
   - [Landing page and roles](#51-landing-page-and-roles)
   - [Digital twin](#52-digital-twin)
   - [Autopilot](#53-autopilot)
   - [Power planning](#54-power-planning)
   - [Computer vision](#55-computer-vision)
   - [Machine health](#56-machine-health)
   - [Carbon](#57-carbon)
   - [City and cluster](#58-city-and-cluster)
   - [Across the app](#59-across-the-app)
6. [Models and results](#6-models-and-results)
7. [How the numbers are calculated](#7-how-the-numbers-are-calculated)
8. [Architecture](#8-architecture)
9. [Tech stack](#9-tech-stack)
10. [Data](#10-data)
11. [API](#11-api)
12. [Security and privacy](#12-security-and-privacy)
13. [Quick start](#13-quick-start)
14. [Testing](#14-testing)
15. [Project structure](#15-project-structure)
16. [Design](#16-design)
17. [Limits](#17-limits)
18. [Roadmap](#18-roadmap)
19. [Questions and answers](#19-questions-and-answers)
20. [Glossary](#20-glossary)
21. [Documentation](#21-documentation)
22. [Credits](#22-credits)

---

## 1. Overview

Noonshift is a web app that helps a small factory use less power, pay less for it, and stop machines before they break. It works at four scales, from a single bearing to a whole industrial district.

| Scale | Question it answers | Start at |
|---|---|---|
| **Machine** | What is failing, and why? | `/twins/cnc-04` |
| **Factory** | What should run, and when? | `/floor`, `/autopilot` |
| **Carbon** | Where do our emissions come from? | `/ledger` |
| **City** | What could a whole cluster do together? | `/city` |

**What makes it different**

- **It shows instead of tells.** The factory appears in 3D, so a technician, an owner and a planner can look at the same thing and agree.
- **It can act, but it asks.** Autopilot plans the day by itself. A person can approve each step or take over at any time.
- **It shows its evidence.** A fault lists the signals behind it. A saving lists the formula behind it.
- **It says what is not real.** Feature pages separate what was measured from what was simulated.
- **It is easy to start.** The demo needs no paid keys and no sensors.

**The headline result.** We replayed our example factory over 101 days of real Gujarat sunlight:

| | Usual day | With Autopilot | Change |
|---|---|---|---|
| Power cost | ₹5,299 | ₹3,978 | **25% less** |
| CO₂ | 466 kg | 328 kg | **30% less** |

The sunlight is real; the factory and prices are examples. [Section 6](#6-models-and-results) explains where the saving comes from.

---

## 2. The problem

India's small factories sit in dense clusters: ceramics in Morbi, chemicals in Vapi and Ankleshwar, textiles in Surat, engineering in Rajkot. They share three blind spots.

### Power is bought, not planned

An industrial bill is more than units multiplied by a rate. It can also include:

- a **demand charge** on the highest draw of the month, however briefly it lasted;
- a **penalty** for going over the contracted demand;
- a **power factor charge** when motors draw current inefficiently;
- **peak-hour charges** in the morning and evening.

Starting a furnace and a compressor together can raise the whole month's demand charge. Few small factories have anyone whose job is to notice.

### Carbon is invisible

Large buyers and BRSR disclosures increasingly ask suppliers for emissions data. Most small factories do not know which fuel, process or month causes theirs, or what cutting it would cost.

### Machines fail without warning

A worn bearing gives off a faint vibration long before it seizes. Without anyone listening, the first sign is a stopped line. In our worked example, a planned repair costs ₹24,000 and the same breakdown ₹1,53,900. Meanwhile idle machines and leaking air lines burn power all day.

### Why now

In April 2026 Gujarat replaced its HT night-time concession with a rebate for power used [between 11:00 and 15:00](https://gercin.org/wp-content/uploads/2026/03/English-Press-Note-.pdf).

**Cheap power moved to noon.** Factories that learned to run heavy work at night are now following an out-of-date habit. The name Noonshift comes from this change.

[More on the problem →](docs/PROBLEM.md)

---

## 3. The solution

```mermaid
flowchart LR
    A["See<br/>digital twin"] --> B["Shift<br/>work into the sun"] --> C["Store<br/>battery for evenings<br/>and power cuts"] --> D["Account<br/>every tonne"] --> E["Share<br/>across the cluster"]
```

| Step | What happens | Why in this order |
|---|---|---|
| **1. See** | The factory appears as a digital twin with each machine's status | You cannot fix what you cannot see |
| **2. Shift** | Flexible jobs move to cheap, sunny hours | It needs no new equipment |
| **3. Store** | A battery covers the evening peak and power cuts | It is easier to size once the load is in the right place |
| **4. Account** | Every tonne of carbon is traced to a fuel | The waste is already gone, so the number is honest |
| **5. Share** | Neighbouring factories take turns and share a plant | It avoids everyone creating one new peak |

In short: **cut the waste first, then cut the carbon in the cheapest units.**

---

## 4. Who it is for

| Person | Their day | What Noonshift gives them |
|---|---|---|
| **Owner** | Decides where money goes, often from a phone | One sentence on whether power is cheap, and repairs to approve |
| **Supervisor** | Keeps the floor running | The whole plant on one screen, and a plan for the day |
| **Mistri** (technician) | Fixes machines, often in Hindi or Gujarati | The exact part to check, and the job steps |
| **Energy consultant** | Advises many factories | Every client in one ranked list |
| **Regulator or planner** | Looks after a district | Emissions by cluster, without exposing any one factory |

### What each role may do

| Action | Owner | Supervisor | Mistri |
|---|:---:|:---:|:---:|
| See the plant screens | ✅ | ✅ | ✅ |
| Acknowledge alerts | ✅ | ✅ | ✅ |
| Start and complete jobs | ✅ | ✅ | ✅ |
| Assign jobs and set priority | ✅ | ✅ | — |
| Add machines and sensor keys | ✅ | ✅ | — |
| Adjust spares, view the audit log | ✅ | ✅ | — |
| Approve repairs (spend money) | ✅ | — | — |
| Plant settings and team accounts | ✅ | — | — |

---

## 5. Features in detail

Every picture below is from the running app.

### 5.1 Landing page and roles

The landing page is one continuous camera shot through a factory's day. Scrolling moves time forward: sunrise, noon when power is cheapest, an afternoon when a machine starts to fail, and a night when the grid goes down.

| Noon: power is cheapest | Night: the grid fails |
|---|---|
| <img src="docs/screenshots/landing-noon.jpg" alt="Noon: power is cheapest" width="100%" /> | <img src="docs/screenshots/landing-night.jpg" alt="Night: the grid fails" width="100%" /> |

Then you choose who you are, and step into the digital twin of the whole factory.

<img src="docs/screenshots/personas.jpg" alt="Choose a role: owner, supervisor or mistri" width="100%" />

Phones show pictures instead of live 3D here, to save battery and data.

### 5.2 Digital twin

**Pages:** `/floor`, `/twins/[machine]`

**The problem.** A table of readings means nothing to the person holding the spanner.

<img src="docs/screenshots/plant-floor.jpg" alt="The whole factory in 3D with machine status tags" width="100%" />

**What you see.** The whole shed in 3D with six machines: four CNC machining centres, a lathe and an air compressor. Each shows its status, and a machine that needs attention carries a tag. Click one to fly to it.

**Inside a machine.** Four assets have detailed twins, each with four views:

| View | Shows |
|---|---|
| Exterior | The machine as it stands |
| X-ray | The parts inside |
| Exploded | Parts pulled apart |
| Thermal | Where heat builds up |

**Thirteen failures** can be replayed from first symptom to repair, with the failing part lit up:

| Asset | Failures |
|---|---|
| **CNC-04** | Front bearing spall · ball-screw nut wear · spindle chiller failure · coolant pump wear |
| **LATHE-05** | Chuck imbalance · insert wear · clamp pressure loss |
| **COMP-06** (compressor) | Air leaks · oil cooler fouling · motor bearing |
| **PV-ROOF** (solar array) | Dust soiling · bypass-diode failure · inverter overheating |

| Inside CNC-04 | Why it is failing |
|---|---|
| <img src="docs/screenshots/digital-twin.jpg" alt="Inside CNC-04" width="100%" /> | <img src="docs/screenshots/diagnosis.jpg" alt="Why it is failing" width="100%" /> |

### 5.3 Autopilot

**Page:** `/autopilot`

**The problem.** Advice is easy to ignore. Nobody has time to check the weather and reschedule a furnace every morning.

<img src="docs/screenshots/autopilot.jpg" alt="Autopilot running a day and asking before a repair" width="100%" />

**What it does.** Press **Run the day** and the factory lives through 24 hours in under a minute, making its own decisions:

| Skill | What it does | How it decides |
|---|---|---|
| **Chase the sun** | Moves the furnace, chiller, oven and forklift charging | Predicts the day's sunlight, then tests start times until none is cheaper |
| **Sleep idle machines** | Turns off machines left waiting | Learns from past stops how long each should wait |
| **Hold the peak** | Pauses the chiller or charging when clouds arrive | Compares real sunlight with the plan, and protects the demand charge |
| **Catch breakdowns** | Warns about a failing machine | Always asks; it never books a repair alone |

**Who is in control**

- **Do it for me** lets it act. **Ask me first** makes it ask before every step.
- It asks on unclear days even in "Do it for me", because its forecast is less certain.
- **Take over** pauses everything at once.
- If you say no, the day is recalculated without that step.

**Days you can run:** a cloudy, a sunny and a monsoon day, each with real satellite sunlight the model never trained on, and **Tomorrow** from the live forecast.

<img src="docs/screenshots/autopilot-results.jpg" alt="What Autopilot expected, what happened, and what it saved" width="100%" />

**Limit.** Autopilot shows what it would do. It is not yet wired to real switches.

### 5.4 Power planning

#### Today (`/today`)

**The problem.** A dashboard does not help someone with five seconds and a phone.

**What it does.** One sentence says whether power is cheap now and what to do about it, in **English, Hindi or Gujarati**, read or spoken. Below it are three things to do today, each with its value in rupees. The scene behind it follows the time of day.

| Today | Blackout |
|---|---|
| <img src="docs/screenshots/today.jpg" alt="Today" width="100%" /> | <img src="docs/screenshots/blackout.jpg" alt="Blackout" width="100%" /> |

#### Blackout (`/blackout`)

**The problem.** Ordinary rooftop solar switches off in a power cut, even in full sun. Many owners learn this at the worst moment.

**What it does.** Choose what to keep running, then press **Cut the power**. The lights go out, the battery takes over and the clock runs. Change the battery, the solar, the start time or the length of the cut. It warns you if you ask for too much at once, and ends with what the same work would have cost on diesel.

#### Bill X-ray (`/xray`)

**The problem.** Avoidable charges hide behind unfamiliar words.

**What it does.** Drag a scanner across a bill to reveal them. On the example bill of about ₹1.5 lakh a month, it finds **₹11,538** of extra charges:

| Hidden charge | Amount | Fix |
|---|---|---|
| Going over contracted demand | ₹6,300 | Start big machines in turns |
| Low power factor | ₹2,160 | Fit a capacitor panel |
| Work in peak hours | ₹3,078 | Move work out of costly hours |

A second example shows the opposite mistake: paying for contracted demand you never use. Every rate can be edited.

| Bill X-ray | Noon Dial |
|---|---|
| <img src="docs/screenshots/bill-xray.jpg" alt="Bill X-ray" width="100%" /> | <img src="docs/screenshots/noon-dial.jpg" alt="Noon Dial" width="100%" /> |

#### Noon Dial (`/noon`)

**The problem.** A tariff table does not tell you when to start the oven.

**What it does.** A 24-hour clock shows cheap and costly hours, with the day's sunlight at its centre. Drag jobs around the ring and watch cost, carbon and peak demand change, or let it place them for you. It covers five Gujarat towns with a live forecast.

#### Noon Wave (`/wave`)

**The problem.** If every factory rushes to noon, they build a new peak together.

**What it does.** Shows a cluster in 3D under three behaviours:

| Mode | What happens |
|---|---|
| Old habit | Heavy jobs run in the evening |
| Everyone rushes | All jobs start at 11:00, and demand spikes |
| **Noon Wave** | Factories take turns from 08:00, biggest first, so demand stays level |

<img src="docs/screenshots/noon-wave.jpg" alt="A cluster taking turns in the sun" width="100%" />

#### Microgrid optimiser (`/grid`)

**The problem.** A simple rule such as "charge when power is cheap" misses money, because solar, battery wear, tariff and demand charge all affect each other.

**What it does.** Plans a day in **96 fifteen-minute steps** and scores four controllers on identical inputs: grid only, solar only, a rule-based battery, and the optimiser. You can set the solar, battery, month, demand charge and a price on carbon.

| One day, 96 decisions | Where the energy goes |
|---|---|
| <img src="docs/screenshots/grid-dispatch.jpg" alt="One day, 96 decisions" width="100%" /> | <img src="docs/screenshots/energy.jpg" alt="Where the energy goes" width="100%" /> |

#### Plant energy (`/energy`)

Shows where the example plant's **923 kWh a day** goes. About **12% does no useful work**: 47 kWh on machines left idle and 60 kWh on leaking compressed air. A demand guard shows how restarting machines in turns flattens the peak.

#### Bill to plan (`/bill`)

Reads one bill photo in the browser, then compares five solar and battery systems by cost, saving, carbon and payback.

#### Solar roof planner (`/growth`)

Lays panels on real building outlines, estimates the yield with PVGIS, and calculates payback.

<img src="docs/screenshots/solar-planner.jpg" alt="Solar panels planned on real roofs" width="100%" />

### 5.5 Computer vision

#### SunScan (`/sunscan`)

**The problem.** Dust, droppings, cracks and burn marks quietly cut solar output.

**What it does.** SunScan is a full labelling loop, not only a detector:

```mermaid
flowchart LR
    A["Photo"] --> B["Detector draws boxes"] --> C["Person corrects them"] --> D["Hidden check photos<br/>score the person"] --> E["Export dataset"] --> F["Train a better model"]
```

1. **Detect** four kinds of fault: dust film, bird dropping, crack and burn mark.
2. **Correct.** Move, resize, relabel, add or delete boxes.
3. **Check the checker.** Some photos have known answers, so the reviewer gets a score too.
4. **Price it.** Each fault becomes lost power and a fix: clean or repair.
5. **Export** to **COCO, YOLO or Pascal VOC**, ready for training.

Your photo stays in the browser.

| SunScan: solar panels | Part inspection |
|---|---|
| <img src="docs/screenshots/sunscan.jpg" alt="SunScan: solar panels" width="100%" /> | <img src="docs/screenshots/vision.jpg" alt="Part inspection" width="100%" /> |

#### Part inspection (`/vision`)

**The problem.** Photos of defects are rare, so a normal classifier has little to learn from.

**What it does.** Learns what a *good* part looks like from 16 good examples, in the browser, then flags anything different with a heat map. It recognises that something is wrong without having seen that defect before.

### 5.6 Machine health

#### Diagnosis (`/diagnosis`)

Turns a vibration signal into a decision in ten steps:

| Step | What it does |
|---|---|
| 1. Validate | Is the signal good enough to trust? |
| 2. Operating state | Is the machine running, and at what load? |
| 3. Features | Measure the vibration |
| 4. Baseline | Compare with this machine when healthy |
| 5. Score | How unusual is it? |
| 6. Hypotheses | What could cause this? |
| 7. Evidence | What supports each cause, and what argues against it? |
| 8. Risk | What happens if we wait? |
| 9. Recommendation | What to do, and when |
| 10. Feedback | What the technician actually found |

Evidence strength is shown as a score, never as a made-up probability.

#### Repair decision (`/maintenance`)

Puts repairing now against waiting, in rupees. With the example values:

| | Planned repair | Breakdown |
|---|---|---|
| Parts | ₹18,000 | ₹24,300 |
| Labour | ₹6,000 | ₹9,600 |
| Lost production | ₹0 | ₹75,000 |
| Other damage | — | ₹25,000 |
| Late delivery | — | ₹20,000 |
| **Total** | **₹24,000** | **₹1,53,900** |

The planned repair is done outside production hours, so it loses no output. Every value can be changed.

#### The rest of the toolbox

| Page | What it does |
|---|---|
| `/signals` | Spectrum, envelope and waterfall charts. Accepts files, real recordings or a phone's motion sensor |
| `/live` | An oscilloscope for incoming sensor data |
| `/oee` | Availability, speed and quality, worked out from a current clamp |
| `/flow` | Finds the bottleneck and the cost of a stoppage |
| `/jobs` | Work orders, spares and reliability |
| `/alerts` | Warnings raised by the server |
| `/andon` | A big-screen board for the shop floor |
| `/machines` | Machines, sensors and access keys |
| `/onboard` | Reads a nameplate photo to add a machine |
| `/inspect` | A bench for looking at parts closely |
| `/record` | A signed machine history, for lenders or buyers |
| `/validation` | How accurate the engines are, including their mistakes |

<img src="docs/screenshots/validation.jpg" alt="Accuracy results, including false alarms" width="100%" />

### 5.7 Carbon

| Page | The question | What it does |
|---|---|---|
| **Ledger** `/ledger` | How much, and from what? | Monthly Scope 1 and 2, traced to each fuel and its published factor. Exports CSV |
| **Hotspots** `/hotspots` | Which process is the problem? | Compares each process with its benchmark on a 3D twin |
| **Simulator** `/simulate` | What if we changed something? | Combines actions and shows the tonnes fall |
| **Action plan** `/plan` | What do we do first? | Costs each action over 30 days, 90 days and a year |
| **Report** `/report/[factoryId]` | What do we send the buyer? | A BRSR-shaped report |
| **Product carbon** `/carbon` | How much per part? | CO₂ for one machined part |

| Carbon ledger | Costed action plan |
|---|---|
| <img src="docs/screenshots/ledger.jpg" alt="Carbon ledger" width="100%" /> | <img src="docs/screenshots/action-plan.jpg" alt="Costed action plan" width="100%" /> |

<img src="docs/screenshots/hotspots.jpg" alt="Emission hotspots on a 3D factory twin" width="100%" />

### 5.8 City and cluster

| Page | What it does |
|---|---|
| **City map** `/city` | Nine Gujarat clusters on satellite terrain. Size one shared solar and battery plant for each |
| **Regulator view** `/regulator` | Ranks clusters by emissions that could be avoided |
| **CO₂ exchange** `/co2-exchange` | Screens nearby users for captured CO₂. Nothing is binding |
| **Portfolio** `/portfolio` | A consultant's factories in one list |
| **Consent** `/consent` | Which factories agreed to share their data |

| City map | Regulator view |
|---|---|
| <img src="docs/screenshots/city.jpg" alt="City map" width="100%" /> | <img src="docs/screenshots/regulator.jpg" alt="Regulator view" width="100%" /> |

<img src="docs/screenshots/co2-exchange.jpg" alt="CO2 exchange: suppliers and nearby users on a satellite map" width="100%" />

### 5.9 Across the app

| Feature | Why it is there |
|---|---|
| **Ctrl K** or **Cmd K** | Jump to any page |
| **What is real here** | Separates measured from simulated |
| **Phone menu** | The main pages, one thumb away |
| **Agent feed** | Short messages quoting live engine values. Scripted, with no language model |
| **Ask** | Answers questions about the plant. Works without a key |
| **Story mode** | The plant story plays by itself, for demos |
| **Learn** `/learn` | Explains the sensors, terms and maths |

<p align="center">
<img src="docs/screenshots/phone-landing.jpg" alt="Landing page on a phone" width="30%" /> <img src="docs/screenshots/phone-today.jpg" alt="Today on a phone" width="30%" /> <img src="docs/screenshots/phone-autopilot.jpg" alt="Autopilot on a phone" width="30%" />
</p>

[Every feature and why it exists →](docs/FEATURES.md)

---

## 6. Models and results

Each score says what it was tested on. A high score on simulated data is weaker evidence than a modest score on real data.

| Model | Job | Result | Tested on |
|---|---|---|---|
| **Sun forecaster** (LightGBM) | Predict tomorrow's sunlight | **16% less error** than the weather forecast | **Real** satellite data, 122 later days |
| **Bearing diagnosis** | Find worn bearings | **99.4%** correct; **86.7%** in the hardest test | Simulated machine |
| **Part inspection** (PaDiM-style) | Find defects | **7 of 7** right | Rendered images |
| **SunScan** | Find solar panel faults | **85%** precision, **96%** recall | Drawn panels |
| **Emissions benchmark** (LightGBM) | Expected carbon of a process | R² **0.977** | Synthetic factories |
| **Anomaly rule** | Spot odd energy months | Precision **0.553**, recall **0.913** | Planted anomalies |
| **Idle timer** | When to sleep a machine | Idle cost down **18–54%** | Simulated stops |

### Sun forecaster

**Data.** A year of forecasts and satellite measurements for five Gujarat towns: 16,146 hours for training, and the following four months (6,361 hours) for testing.

**Method.** Three LightGBM models predict a low, a middle and a high value, so Autopilot knows how sure it is.

| Method | Average error (W/m²) |
|---|---|
| Weather forecast alone | 91 |
| Same as yesterday | 84 |
| **Our model** | **77** |
| Weather forecast × one fixed number | 76 |

| Month | Weather forecast | Our model | Better |
|---|---|---|---|
| August (monsoon) | 155 | 177 | Forecast |
| September | 112 | 98 | **Ours** |
| October | 57 | 19 | **Ours** |
| November | 40 | 14 | **Ours** |

**What we learned**

- It is excellent in clear months and worse in the monsoon, because it has seen only one.
- Multiplying the forecast by a fixed number does about as well overall. We keep the model because it also gives a likely range, which held the true value 83.6% of the time against a target of 80%.
- Our first version lost to that fixed number. We fixed two faults, and the [model notes](docs/MODELS.md#how-we-got-here) explain what changed.

### Where Autopilot's saving comes from

| Plan | Cost a day |
|---|---|
| Usual day | ₹5,299 |
| One fixed sun plan, repeated daily | ₹4,134 |
| Plan from our model | ₹4,103 |
| + idle machines asleep | ₹4,000 |
| **+ peak held (full Autopilot)** | **₹3,978** |

Most of the saving comes from moving jobs at all, which any factory can start tomorrow with no AI. The model and automation add the rest.

### Bearing diagnosis

| Test | Correct | False alarms | Faults missed |
|---|---|---|---|
| Normal conditions | 179 of 180 | 1 of 60 | 0 of 120 |
| Feed speed varied ±20% | 176 of 180 | 4 of 60 | 0 of 120 |
| Healthy machine also drifts | 156 of 180 | 24 of 60 | 0 of 120 |

It missed no faults in these tests; its weakness is false alarms. On real CWRU recordings, the fault signal stands 39 to 50 times above the noise on a damaged bearing and 1.7 to 2.8 times on a healthy one. That is one recording of each.

### The neural network we rejected

We built a PyTorch autoencoder to find unusual energy months. At its best recall it raised **1,580 false alarms** to find 16 real problems. A simple statistical rule did far better, so the rule stayed.

[Every model, its settings and its limits →](docs/MODELS.md)

---

## 7. How the numbers are calculated

### The microgrid optimiser

For each 15-minute step, the optimiser finds the lowest-cost mix of grid, solar and battery.

**Minimise**

```
Σ (price + λ · carbon) · grid · Δt          power bought, plus a weight on carbon
  − export_rate · Σ export · Δt             power sold
  + wear · Σ discharge · Δt                 battery wear
  + demand_rate / 30 / power_factor · peak  one day's share of the demand charge
```

**Subject to**

```
solar_used + grid + discharge = load + charge + export      power in = power out
0 ≤ solar_used ≤ solar available
export ≤ solar_used
grid ≤ peak
battery stays within its energy and power limits
battery ends the day at least as full as it began
```

**Default settings**

| Setting | Value | Setting | Value |
|---|---|---|---|
| Battery round trip | 90% | Battery wear | ₹2 per kWh |
| Solar performance ratio | 0.80 | Cloud factor | 0.85 |
| Export rate | ₹2.50 per kWh | Demand charge | ₹350 per kVA a month |
| Power factor | 0.95 | Grid carbon | 0.727 kg per kWh |

**Keeping it fair.** A simple controller could look cheap by ending the day with an empty battery. The score charges for that missing energy, so no controller wins by borrowing from tomorrow.

### Moving jobs

Autopilot and Noon Dial split the day into 48 half-hours and price it as: grid power at the hour's rate, minus exported solar, plus a share of the demand charge. They move one job at a time to its cheapest slot until nothing improves, and repeat from 12 starting points to avoid a poor answer.

### Putting machines to sleep

Waking a machine costs energy and time, so sleeping too soon loses money. For each machine, every timer from 1 to 60 minutes (and never) is tried on 24 shifts. The cheapest is kept, then checked on 12 shifts it has not seen.

### Finding a bearing fault

A damaged bearing clicks each time a ball passes the flaw. The click rate follows from the bearing's shape:

```
BPFO = (balls / 2) × shaft speed × (1 − ball diameter / pitch diameter × cos(contact angle))
```

The engine filters the signal, extracts its envelope, and looks for a peak at that rate. No training data is needed, which suits a factory that has never recorded a failure.

### Carbon

```
emissions = Σ (fuel used × emission factor)
```

| Fuel | kg CO₂e | Source |
|---|---|---|
| Grid electricity | 0.727 per kWh | CEA CO₂ Baseline v19.0 |
| Natural gas | 2.04 per SCM | IPCC 2006 |
| Coal | 1,700 per tonne | IPCC 2006, Indian heat value |
| Petroleum coke | 3,200 per tonne | IPCC 2006 |
| Furnace oil | 3.11 per litre | IPCC 2006 |
| Diesel | 2.68 per litre | IPCC 2006 |
| LPG | 2.98 per kg | IPCC 2006 |
| Biomass | 40 per tonne | Processing and transport only; medium confidence |

Electricity is **Scope 2**. Fuel burned on site is **Scope 1**. Scope 3 is not covered yet.

---

## 8. Architecture

Noonshift is one web app and one Python API.

```mermaid
flowchart TB
    user(["Browser"]) --> ui
    subgraph web["Web app: Next.js 16, port 3100"]
        ui["Pages, 3D, maps"] --> engines["Browser engines<br/>vibration, vision, scheduling"]
        ui --> routes["Route handlers<br/>sun model, devices, work orders"]
        ui --> proxy["Proxy /core/*"]
    end
    subgraph api["Python API: FastAPI, port 8811"]
        routers["Routers"] --> lp["Microgrid optimiser<br/>HiGHS"]
        routers --> carbon["Carbon engine"] --> db[("Database<br/>120 synthetic factories")]
        routers --> ml["ML models"]
    end
    proxy --> routers
    routes --> meteo["Open-Meteo<br/>weather and satellite"]
    routes -.->|optional| pg[("Postgres")]
    routes -.->|optional| claude["Claude API"]
```

| Decision | Reason |
|---|---|
| Two services | Optimisation and training belong in Python; the interface belongs in TypeScript |
| A proxy between them | The browser talks to one address, so there are no cross-origin problems |
| Engines in the browser | Photos stay on the device, and results are instant |
| Trained models exported to JSON | The web app predicts without Python running |
| Optional services stay optional | The demo works with no keys |

### How Autopilot decides

```mermaid
flowchart LR
    subgraph train["Training (offline)"]
        hist["A year of forecasts<br/>and satellite sunlight"] --> lgb["LightGBM"] --> json["sun-model.json"]
    end
    subgraph live["Running"]
        fc["Tomorrow's forecast"] --> sun["Corrected sun<br/>low, middle, high"]
        json --> sun
        sun --> plan["Move jobs"]
        stops["Machine stops"] --> sleep["Sleep idle machines"]
        sky["Clouds"] --> hold["Hold the peak"]
        plan --> act{"Sure, and allowed?"}
        sleep --> act
        hold --> act
        fault["Bearing warning"] --> ask
        act -->|yes| doit["Act and log it"]
        act -->|no| ask["Ask the person"]
    end
```

### How a planning request flows

```mermaid
sequenceDiagram
    participant P as Page
    participant N as Next.js
    participant F as FastAPI
    participant O as Optimiser
    P->>N: POST /core/microgrid/simulate
    N->>F: POST /api/microgrid/simulate
    F->>O: load, solar, tariff, carbon
    O->>O: run four controllers
    O->>O: check power in = power out
    O-->>F: series, costs, sources
    F-->>P: JSON, drawn as charts
```

If a plan breaks the power balance, the API raises an error rather than return it.

### How sensor data flows

```mermaid
flowchart LR
    s["Sensor"] -->|device key| i["Ingest API"] --> c["Check and limit rate"] --> d["Signal processing"] --> b["Compare with baseline"] --> a{"Unusual?"}
    a -->|yes| al["Alert and work order"]
    a -->|no| st["Store"]
```

[More detail →](docs/ARCHITECTURE.md)

---

## 9. Tech stack

Three rules guided the choices: run on an ordinary laptop, work without paid keys, and keep every number traceable.

| Layer | Tool | Why we chose it |
|---|---|---|
| **Web** | Next.js 16 | Pages and server routes in one project |
| | React 19 | The 3D, map and motion libraries we need support it |
| | TypeScript | Catches mixed-up units before they reach the screen |
| | Tailwind CSS 4 | Keeps many pages looking like one product |
| | Zustand | Simple shared state |
| **3D** | Three.js, React Three Fiber, drei | 3D scenes as ordinary components |
| | GSAP, Lenis, motion | Smooth scrolling and transitions |
| **Maps** | MapLibre GL, Leaflet | Open source, no key |
| **API** | FastAPI, Pydantic | Checks inputs and writes its own docs |
| | SQLAlchemy, Alembic | The same code on SQLite and Postgres |
| **Optimiser** | SciPy with HiGHS | Exact, fast and free |
| **ML** | LightGBM | Strong on small tables, trains in seconds |
| | TypeScript engines | Run in the browser |
| | Tesseract.js | Reads bills and nameplates in the browser |
| **Tests** | Playwright, pytest, Node test runner | Check the screen, the physics and the API |
| **CI** | GitHub Actions | Runs on every push |

**What we chose not to use**

| Option | Why not |
|---|---|
| Google Maps | Needs a billing account |
| Reinforcement learning | Harder to explain. A [battery study](https://arxiv.org/html/2407.15313v1) found forecast-based control more robust |
| Deep networks for vision | Need real labelled photos we do not have yet |
| A language model for decisions | Every rupee should trace to a formula |

[Every tool and its alternatives →](docs/TECH_STACK.md)

---

## 10. Data

### What is real

| Data | Source | Used for |
|---|---|---|
| Satellite sunlight | EUMETSAT, through Open-Meteo | Training and testing the sun model |
| Weather forecasts | Open-Meteo | Today, Noon Dial, Noon Wave, Autopilot |
| Emission factors | CEA v19.0, IPCC 2006 | Carbon |
| Bearing recordings | Case Western Reserve University | Checking diagnosis |
| Solar yield | PVGIS | Solar planner |
| Building outlines | OpenStreetMap | Solar planner |
| Imagery and terrain | Sentinel-2 by EOX, Mapterhorn | Maps |

### What is simulated or an example

| Data | Why |
|---|---|
| 120 factories in nine clusters | Real factory records are private. The cluster locations are real |
| The demo plant and its machine readings | We have no sensors in a factory yet |
| Tariffs and prices | They differ by connection, so they are editable |
| Autopilot's switching | It is not wired to real equipment |

### The nine clusters

| Cluster | District | Known for |
|---|---|---|
| Morbi | Morbi | Ceramics |
| Vapi | Valsad | Chemicals, dyes |
| Ankleshwar | Bharuch | Chemicals, pharma |
| Surat | Surat | Textiles |
| Rajkot | Rajkot | Engineering, foundry |
| Jamnagar | Jamnagar | Brass parts, petrochemicals |
| Vatva | Ahmedabad | Chemicals, textiles |
| Dahej | Bharuch | Chemicals, petrochemicals |
| Alang | Bhavnagar | Ship recycling, metal recovery |

### The demo plant

| Consumer | Rated power | Consumer | Rated power |
|---|---|---|---|
| CNC-01 | 15 kW | COMP-06 (air compressor) | 22 kW |
| CNC-02 | 15 kW | Coolant pumps | 4 kW |
| CNC-03 | 20 kW | Lighting | 6 kW |
| CNC-04 | 15 kW | Fans and office AC | 8 kW |
| LATHE-05 | 11 kW | | |

### What the database holds

| Group | Records |
|---|---|
| Places | Clusters, factories, equipment |
| Measurements | Energy, waste and emission records, emission factors |
| Findings | Anomalies, recommendations, explanations |
| Sharing | Waste streams, accepted inputs, matches |
| Actions | Interventions, vendor contacts |
| Business | Organisations, API keys, usage |

[Sources and limits →](docs/PROVENANCE.md)

---

## 11. API

When the app is running, interactive docs are at `http://127.0.0.1:8811/docs`.

| Area | Example | Returns |
|---|---|---|
| Microgrid | `POST /api/microgrid/simulate` | A planned day for four controllers |
| City | `GET /api/city/overview` | Emissions by cluster |
| Carbon | `GET /api/carbon/factories/{id}/ledger` | Monthly Scope 1 and 2 |
| Factories | `GET /api/factories/{id}/recommendations` | Suggested actions |
| Autopilot | `GET /api/autopilot` (port 3100) | Tomorrow's corrected sunlight |
| Sensors | `POST /api/v1/ingest` (port 3100) | Accepts device readings |

**Plan a day**

```bash
curl -X POST http://127.0.0.1:8811/api/microgrid/simulate \
  -H "Content-Type: application/json" \
  -d '{"source": {"type": "demo_plant"}, "solar_kwp": 55, "battery_kwh": 111, "battery_kw": 37}'
```

**Get tomorrow's sun**

```bash
curl http://localhost:3100/api/autopilot
```

[Every endpoint →](docs/API.md)

---

## 12. Security and privacy

| Area | How it works |
|---|---|
| **Roles** | The plant server checks the role on protected actions, so a browser cannot promote itself |
| **Sessions** | Signed, HTTP-only cookies that last 12 hours |
| **Sensors** | Each device has its own key and can only write to its own machine |
| **Limits** | 30 requests a minute per device |
| **Audit log** | Each entry is chained to the one before, so tampering shows |
| **Machine records** | Digitally signed |
| **Photos** | SunScan, inspection and bill reading run in the browser |
| **Cluster privacy** | A cluster with fewer than three factories shows no numbers |

**Not ready for production:** the Python API has no sign-in yet, and the demo uses public PINs. Do not expose either to the internet as they are.

---

## 13. Quick start

### You need

- Python 3.12 or newer
- Node 20 or newer
- A browser with hardware acceleration, for smooth 3D

### Install and run

```bash
git clone https://github.com/shreyascoder2006/novastars.git
cd novastars
make setup     # install everything
make seed      # create the example factories
make dev       # start the app
```

Open **http://localhost:3100**, press **Open the digital twin** and choose a role.

### On Windows

```powershell
node scripts/noonshift.mjs setup
node scripts/noonshift.mjs seed
node scripts/noonshift.mjs dev
```

### Demo sign-in

The landing page signs you in. If you are asked for a PIN:

| Role | PIN |
|---|---|
| Owner | 1200 |
| Supervisor | 1111 |
| Mistri | 2222 |

### Optional settings

Copy `apps/web/.env.example` to `apps/web/.env.local`.

| Setting | What it does |
|---|---|
| `API_ORIGIN` | Where the Python API is |
| `DATABASE_URL` | Saves plant data in Postgres; without it, data resets on restart |
| `ANTHROPIC_API_KEY` | Lets the assistant use Claude |
| `SESSION_SECRET`, `OWNER_PIN`, `SUPERVISOR_PIN`, `MISTRI_PIN` | Real sign-in |
| `WHATSAPP_*` | WhatsApp alerts and approvals |

### If something goes wrong

| Problem | Fix |
|---|---|
| City, grid or carbon pages are empty | Start the API with `make dev` |
| "No database found" | Run `make seed` |
| Port already in use | Another copy is running |
| 3D is slow | Turn on hardware acceleration |
| A page is slow the first time | The development server builds each page once |
| Maps are blank | They need internet |

[Full setup guide →](docs/SETUP.md)

---

## 14. Testing

| Command | Where | Checks |
|---|---|---|
| `make test` | root | The main checks |
| `npx playwright test` | `apps/web` | The app in a real browser |
| `npm run test:api` | `apps/web` | Sensor data and security |
| `npm run eval` | `apps/web` | Diagnosis accuracy has not dropped |
| `npm run typecheck` and `npm run lint` | `apps/web` | Code quality |

| Suite | Tests | Covers |
|---|---|---|
| Browser | 36 | Roles, digital twin, Autopilot, Blackout, phone menu and more |
| Python | 28 | Optimiser physics, API rules, privacy |
| App API | 9 | Sensor pipeline, security, end to end |

**What the optimiser tests prove**

- Power in equals power out at every step.
- The battery stays within its limits.
- The optimiser never costs more than the simple rule.
- Cluster totals equal the sum of their factories.
- Small clusters reveal no numbers.

GitHub Actions runs the Python tests, type checks, accuracy checks, app API tests and a production build on every push. Browser tests run locally.

[More on testing →](docs/TESTING.md)

---

## 15. Project structure

```
novastars/
├── apps/web/                     the web app
│   ├── app/                      pages and route handlers
│   │   ├── (cluster)/            cluster and carbon pages
│   │   └── api/                  sun model, sensors, work orders
│   ├── components/
│   │   ├── landing/              landing page and role choice
│   │   ├── autopilot/            Autopilot
│   │   ├── blackout/             Blackout and the 3D plant
│   │   ├── floor/, twins/        digital twins
│   │   ├── three/                shared 3D models
│   │   └── ...                   one folder per feature
│   ├── cluster/                  cluster pages, stores, 3D factory twin
│   ├── nova/                     grid, ledger and city views; UI kit
│   ├── lib/
│   │   ├── autopilot/            sun model, day planner, idle timer
│   │   ├── engine/               vibration analysis and diagnosis
│   │   ├── noon/                 tariffs and job scheduling
│   │   ├── sunscan/              solar panel detector
│   │   ├── twins/                machine failure scenarios
│   │   └── server/               plant store, security, sensor pipeline
│   ├── scripts/                  accuracy checks, backtest, sensor simulator
│   └── tests/                    browser and API tests
├── services/api/                 the Python API
│   ├── backend/app/
│   │   ├── microgrid/            the optimiser
│   │   ├── engine/               carbon maths
│   │   ├── intelligence/         anomalies, causes, recommendations
│   │   ├── routers/              endpoints
│   │   └── db/                   database
│   ├── ml/                       model training and results
│   ├── data-pipeline/            emission factors, example factories
│   └── tests/
├── docs/                         guides and screenshots
└── scripts/                      setup and screenshot tools
```

---

## 16. Design

1. **One idea per screen.** A number, what it means, one thing to do.
2. **Plain words.** "Power is costly now", not "peak tariff window active".
3. **Show the real thing.** A factory, not a diagram of one.
4. **Say what is simulated.**
5. **Ask before acting.**

Each kind of energy has one colour across the app:

| Colour | Means |
|---|---|
| 🟢 Aurora `#3ee6b0` | Clean energy, main actions |
| 🟡 Solar `#f5b942` | Sun, money |
| 🔵 Battery `#5ab8ff` | Storage |
| 🟣 Grid `#9b8cff` | Grid power |
| 🟠 Carbon `#ff7a5c` | Emissions, warnings |

Colour is always paired with a label or icon. [More on design →](docs/DESIGN.md)

---

## 17. Limits

We would rather say these than have you find them.

| Limit | Effect |
|---|---|
| Autopilot is not connected to machines | It shows decisions; it does not carry them out |
| The factories are synthetic | Savings show the method, not a promise |
| The sun model has seen one monsoon | It is worse than the plain forecast in August |
| Vision was tested on drawn and rendered images | Expect lower accuracy on real photos |
| Diagnosis gives false alarms when a healthy machine drifts | A person should confirm before a repair |
| Tariffs are examples | Enter your own before deciding anything |
| The optimiser plans one day at a time | It does not look at tomorrow's weather |
| Scope 3 is not counted | The carbon total is incomplete |
| Hindi and Gujarati text needs a native check | Some wording may be awkward |
| Sharing power between separate meters needs approval | The cluster microgrid is a planning tool for now |

---

## 18. Roadmap

| Stage | Work | Why |
|---|---|---|
| **Pilot** | Connect one factory's meter and a few switches | Turns simulated savings into measured ones |
| | Enter real tariff orders | Accurate rupees |
| | Native check of Hindi and Gujarati | Trust |
| **Learn** | Retrain the sun model after a second monsoon | Fix its weakest season |
| | Train vision on real photos | Real accuracy |
| | Learn idle timers from real machines | Real savings |
| **Scale** | Sign-in for the Python API | Safe to host |
| | Plan several days at once | Better battery use |
| | Add Scope 3 | A complete carbon account |
| | Shared metering across factories | Make the cluster microgrid possible |

[Full roadmap →](docs/ROADMAP.md)

---

## 19. Questions and answers

**Is the data real?**
The sunlight, emission factors, bearing recordings and maps are real. The factories, machines and prices are examples, and labelled so.

**Will my factory save 25%?**
Not necessarily. That is our example plant. Your saving depends on how much work can move, your tariff and your solar.

**Do I need solar panels?**
No. Moving work out of peak hours, fixing power factor and sleeping idle machines help without them.

**Do I need sensors?**
Not to start. A bill is enough for the power tools. Machine health needs a vibration sensor; a phone can give a first look.

**What if Autopilot is wrong?**
You can approve each step, say no, or take over. It asks when it is unsure, and always before a repair.

**Why not use AI for everything?**
We use whatever works best. A simple rule beat our neural network, so we kept the rule.

**Does it work offline?**
Mostly. Maps and live forecasts need internet, and some pages fall back to labelled examples.

**Why Gujarat?**
It has dense industrial clusters, strong sun, and a tariff change that makes noon power cheaper. Other states would need their own tariffs and training data.

---

## 20. Glossary

| Term | Meaning |
|---|---|
| **kW / kWh** | How fast power is used / how much was used. One "unit" on a bill is 1 kWh |
| **kVA** | The power the grid must supply, including what inefficient motors waste |
| **kWp** | A solar array's peak output |
| **Demand charge** | A monthly fee based on your highest draw |
| **Contracted demand** | The highest draw you agreed with the supplier |
| **Power factor** | How efficiently you use the current you draw. 1 is perfect |
| **HT / LT** | High-tension / low-tension connections, for larger and smaller users |
| **Microgrid** | Solar, battery and grid managed together |
| **Digital twin** | A live virtual copy of a machine or factory |
| **Scope 1 / 2 / 3** | Emissions from fuel you burn / power you buy / everything else |
| **BRSR** | India's Business Responsibility and Sustainability Report |
| **CO₂e** | All greenhouse gases, expressed as carbon dioxide |
| **OEE** | Overall equipment effectiveness: availability × speed × quality |
| **Spall** | A chip in a bearing surface |
| **Envelope** | A way to reveal faint clicks hidden in vibration |
| **Precision** | Of the alarms raised, how many were right |
| **Recall** | Of the real problems, how many were found |
| **R²** | How much of the variation a model explains. 1 is perfect |
| **W/m²** | Sunlight strength. Bright noon is about 1,000 |
| **COCO, YOLO, Pascal VOC** | Standard formats for labelled images |

---

## 21. Documentation

| Guide | What it covers |
|---|---|
| [Problem](docs/PROBLEM.md) | What is wrong, why now, who it helps |
| [Features](docs/FEATURES.md) | Every feature and why it exists |
| [Models](docs/MODELS.md) | Every model, its accuracy, and which won |
| [Tech stack](docs/TECH_STACK.md) | Every tool and why |
| [Architecture](docs/ARCHITECTURE.md) | How the parts fit together |
| [API](docs/API.md) | Endpoints |
| [Setup](docs/SETUP.md) | Running it and fixing problems |
| [Testing](docs/TESTING.md) | What is tested |
| [Design](docs/DESIGN.md) | Look, language and accessibility |
| [Data sources](docs/PROVENANCE.md) | What is real and what is not |
| [Roadmap](docs/ROADMAP.md) | What comes next |
| [Demo guide](docs/DEMO_GUIDE.md) | A five-minute walk for judges |

---

## 22. Credits

| | |
|---|---|
| Weather and sunlight | [Open-Meteo](https://open-meteo.com), EUMETSAT |
| Satellite imagery | [Sentinel-2 cloudless](https://s2maps.eu) by EOX (modified Copernicus data 2016, 2017), CC BY 4.0 |
| Terrain | [Mapterhorn](https://mapterhorn.com) |
| Roads and buildings | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, through [OpenFreeMap](https://openfreemap.org) |
| Solar yield | PVGIS, European Commission |
| Bearing data | [Case Western Reserve University](https://engineering.case.edu/bearingdatacenter) |
| Emission factors | Central Electricity Authority of India, IPCC |
| Inspection method | [PaDiM](https://arxiv.org/abs/2011.08785) (Defard et al., 2020) |

<div align="center">

**Noonshift** · Cheap power moved to noon. Move with it.

</div>
