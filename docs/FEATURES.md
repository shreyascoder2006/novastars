# Features, and why each one exists

Each feature starts from a problem a small factory already has.

## Digital twin of the factory

| | |
|---|---|
| Page | `/floor`, then `/twins/[machine]` |
| Problem | Owners cannot see what their machines are doing, and software tables do not help a technician |
| What it does | Shows the whole plant in 3D: six machines with live status. Click one to fly into its twin, with x-ray, exploded and thermal views |
| Why 3D | A red bearing on a real-looking machine needs no training to understand, in any language |

This is where everyone lands after choosing a role: **Owner** (spends money), **Supervisor** (runs the floor) or **Mistri** (fixes machines). Roles exist because a technician should not approve spending and an owner should not wade through checklists.

## Energy

### Autopilot (`/autopilot`)
* **Problem:** advice is easy to ignore. Nobody has time to check the weather and reschedule a furnace every morning.
* **What it does:** runs a factory day by itself. It moves jobs to the sun, sleeps idle machines, pauses work when clouds threaten a new peak, and flags failing machines.
* **Why "Ask me first":** people do not trust automation that cannot be stopped. Approve each step, or press **Take over**. Repairs always ask, and so does Autopilot when the weather is unclear.
* **Limit:** it shows what it would do. It is not wired to real switches.

### Today (`/today`)
* **Problem:** a dashboard does not help someone with five seconds and a phone.
* **What it does:** says whether power is cheap now and what to do, in English, Hindi or Gujarati, by text or voice.

### Noon Dial (`/noon`)
* **Problem:** in April 2026 Gujarat replaced its HT night concession with a rebate from 11:00 to 15:00. Night-shift habits now cost money.
* **What it does:** drag jobs around a 24-hour clock and watch the bill change, with a live sunlight forecast.

### Noon Wave (`/wave`)
* **Problem:** if every factory moves to noon at once, they build a new peak.
* **What it does:** shows a cluster taking turns in the sun.

### Bill X-ray (`/xray`)
* **Problem:** penalties for excess demand and poor power factor hide in plain sight on the bill.
* **What it does:** drag a scanner across a bill to reveal each avoidable charge and price its fix.

### Bill to plan (`/bill`)
* **Problem:** sizing solar usually means waiting for a consultant.
* **What it does:** reads one bill in the browser and compares five solar and battery systems.

### Blackout (`/blackout`)
* **Problem:** ordinary rooftop solar switches off in a power cut, which surprises owners.
* **What it does:** cut the power in 3D and see how long the battery carries what you choose to keep on.

### SunScan (`/sunscan`)
* **Problem:** dusty or cracked panels lose power quietly.
* **What it does:** finds the faults, prices the loss, and turns corrections into training data (COCO, YOLO, Pascal VOC).

### Microgrid optimiser (`/grid`)
* **Problem:** "charge when cheap" rules miss money when solar, battery, tariff and demand charge all interact.
* **What it does:** plans a day in 96 steps and scores itself against three simpler controllers on the same inputs.

### Plant energy (`/energy`) and solar planner (`/growth`)
* **Problem:** one meter hides everything behind it.
* **What they do:** show where the example plant's 923 kWh a day goes (12% does no work), and lay panels on real building footprints.

## Carbon

| Page | Problem | What it does |
|---|---|---|
| `/ledger` | Buyers and BRSR ask for numbers nobody has | Monthly Scope 1 and 2, traced to each fuel and factor |
| `/hotspots` | Which machine is the problem? | Ranks processes against their benchmark on a 3D twin |
| `/simulate`, `/plan` | A target is not a plan | Costs each action and phases it over 30 days, 90 days and a year |
| `/report/[factoryId]` | Reporting takes days | Drafts a BRSR-shaped report |
| `/carbon` | Buyers ask per product | CO₂ per machined part |

## City

| Page | Problem | What it does |
|---|---|---|
| `/city` | Planners cannot see clusters | Nine Gujarat clusters on satellite terrain, with one shared microgrid sized for each |
| `/regulator` | Where should effort go first? | Ranks clusters by avoidable emissions |
| `/co2-exchange` | Captured CO₂ needs a buyer | Screens nearby users. Nothing is binding |
| `/portfolio`, `/consent` | Consultants and privacy | All clients in one list, and a record of who agreed to share |

**Why a privacy floor:** a cluster with fewer than three factories shows no numbers, so no single factory can be worked out.

## Plant

| Page | Problem | What it does |
|---|---|---|
| `/diagnosis` | "Something sounds wrong" | Ten steps from signal to verdict, with evidence |
| `/signals`, `/live` | Experts want the raw signal | Spectrum, envelope and waterfall, including from a phone's sensor |
| `/maintenance` | Repair now or wait? | Prices a planned repair against a breakdown |
| `/vision` | Defects reach customers | Learns good parts, flags the rest |
| `/oee`, `/flow` | Where is the bottleneck? | OEE from a current clamp; a line model |
| `/jobs`, `/alerts`, `/andon` | Work gets lost | Work orders, alerts and a shop-floor TV board |
| `/onboard` | Typing in machine details is tedious | Reads a nameplate photo |

## Across the app

| Feature | Why |
|---|---|
| Ctrl/Cmd K | There are many pages; nobody should hunt |
| "What is real here" panels | Feature pages separate measured from simulated |
| Phone menu | Owners check phones, not laptops |
| Story mode | The plant story plays by itself |

### The machines in the carbon twin

Across 120 synthetic factories there are 15 machine types, drawn with six 3D models:

| 3D model | Machine types | Sectors |
|---|---|---|
| Kiln | Roller kiln, induction furnace, reactor heating | Ceramics, engineering, chemicals |
| Spray dryer | Spray dryer, stenter, sand drying | Ceramics, textiles, engineering |
| Boiler | Steam boiler, thermic fluid heater | Chemicals, textiles |
| Compressor house | Compressor house | All four |
| Effluent plant | Effluent treatment, slag yard | All four |
| Process line | Glazing, dyeing, distillation, heat treatment | All four |
