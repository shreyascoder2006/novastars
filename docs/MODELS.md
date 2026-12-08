# Models

Every model in Noonshift: what it does, how it was trained, how well it performed, and which approach won. Each score says what it was measured on, because most of our plant data is simulated.

## Scoreboard

| Model | Job | Result | Measured on | In use? |
|---|---|---|---|---|
| [Sun forecaster](#1-sun-forecaster) | Predict tomorrow's sunlight for Autopilot | **16% less error** than the weather forecast (77 vs 91 W/m²) | **Real** satellite data, 122 later days | Yes |
| [Bearing diagnosis](#2-bearing-diagnosis) | Spot a worn bearing or axis backlash | **99.4%** correct, falling to **86.7%** in the hardest test | Simulated machine, 180 runs per test | Yes |
| [Bearing diagnosis, real recordings](#2-bearing-diagnosis) | Separate a healthy bearing from a faulty one | Fault signal **39 to 50×** the noise, against **1.7 to 2.8×** when healthy | **Real** CWRU recordings, one of each | Yes |
| [Part inspection](#3-part-inspection) | Flag defective machined parts | **7 of 7** right (6 defects flagged, 1 good part passed) | Rendered images | Yes |
| [SunScan](#4-sunscan) | Find dust and damage on solar panels | **85% precision, 96% recall** | 60 drawn panels | Yes |
| [Emissions benchmark](#5-emissions-benchmark) | Say how much carbon a process should emit | R² **0.977**, 38.3% better than a flat benchmark | Synthetic factories, 8-fold | Yes |
| [Anomaly rule (z-score)](#6-energy-anomalies-a-rule-that-beat-a-neural-network) | Spot odd months of energy use | Precision **0.553**, recall **0.913** | 26 planted anomalies | Yes |
| [Anomaly autoencoder](#6-energy-anomalies-a-rule-that-beat-a-neural-network) | The same job | Far too many false alarms | The same 26 | **No, rejected** |
| [Idle-sleep timer](#7-idle-sleep-timer) | Decide when an idle machine should sleep | Idle cost down **18 to 54%** | Simulated stops, 12 unseen shifts | Yes |
| [Waste matcher](#8-waste-matcher) | Match one factory's waste to another's need | 140 matches; accuracy not measured | Synthetic factories | Optional |

**What did best:** the bearing diagnosis has the highest score, but on simulated data. The sun forecaster has the strongest evidence, because it was tested on real measurements from later dates.

---

## 1. Sun forecaster

**Why it exists.** Autopilot plans tomorrow's jobs around the sun. The public weather forecast reads low over Gujarat, so the plan starts from a wrong number.

| | |
|---|---|
| Algorithm | LightGBM quantile regression. Three models: low (10%), middle (50%) and high (90%) |
| Trees | 160 per model, 15 leaves, learning rate 0.04 |
| Inputs (13) | Hour, sun height, forecast sunlight, cloud (total, low, high), temperature, humidity, rain, the day's forecast level and spread, and how the forecast did two days earlier |
| Predicts | The share of clear-sky sunlight that reaches the ground |
| Truth | EUMETSAT satellite sunlight, through Open-Meteo |
| Places | Ahmedabad, Morbi, Rajkot, Surat, Vapi |
| Training | 2 Aug 2025 to 31 Jul 2026, 16,146 hours |
| Test | 1 Aug to 30 Nov 2026, 6,361 hours, 122 days |
| Runs in | TypeScript in the web app. The trees are exported to JSON and checked against Python to 0.001 |

### Results

Average miss in W/m². Lower is better.

| Method | Error |
|---|---|
| Weather forecast alone | 91 |
| Same as yesterday | 84 |
| **Our model** | **77** |
| Weather forecast × one fixed number | 76 |

| Month (2026) | Weather forecast | Our model |
|---|---|---|
| August (monsoon) | **155** | 177 |
| September | 112 | **98** |
| October | 57 | **19** |
| November | 40 | **14** |

The likely range held the true value 83.6% of the time; the target was 80%.

### What this means

* In clear months it removes about two thirds of the forecast's error.
* In the monsoon it is worse than the plain forecast. It has seen only one monsoon.
* Overall, scaling the forecast by one fixed number does about as well. We keep the model because it also gives a likely range, which the fixed number does not. When that range is wide, **Autopilot asks before it acts**.

### How we got here

The first version trained only to mid-June, so it had seen little monsoon, and its sun geometry was half an hour out. It scored 78 and lost to simple scaling at 74. We fixed both, choosing the design by leave-one-month-out checks inside the training year. The test months had been looked at once by then. The half-hour fix also changed which hours are scored, so the two versions' numbers are not exactly comparable.

### Does it save money?

We replayed the example plant over 101 unseen days of real sunlight in Ahmedabad.

| Plan | Cost a day | CO₂ a day |
|---|---|---|
| Usual day | ₹5,299 | 466 kg |
| One fixed sun plan, every day | ₹4,134 | 340 kg |
| Plan from the weather forecast | ₹4,111 | 342 kg |
| **Plan from our model** | **₹4,103** | **336 kg** |
| Plan with perfect knowledge of the sun | ₹4,032 | 337 kg |
| Our model + idle sleep | ₹4,000 | 327 kg |
| **Full Autopilot (+ peak hold)** | **₹3,978** | **328 kg** |

Full Autopilot costs **25% less** and emits **30% less CO₂** than the usual day. Most of that comes from moving the jobs at all; the better forecast adds about ₹8 a day. The plant, its machine stops and the prices are examples. The idle saving leaves out the short wait while machines wake.

### Retrain it

```bash
cd services/api/ml
python train_sun.py --fetch      # refresh the data (needs internet)
python train_sun.py              # train, test, export
cd ../../../apps/web
npx tsx scripts/autopilot-backtest.ts
```

Code: [`train_sun.py`](../services/api/ml/train_sun.py), [`sun.ts`](../apps/web/lib/autopilot/sun.ts), [`day.ts`](../apps/web/lib/autopilot/day.ts).

---

## 2. Bearing diagnosis

**Why it exists.** A failed spindle bearing stops a small factory for days. Vibration shows the wear weeks before anyone can hear it.

**How it works.** Signal processing plus weighted evidence, not a neural network: FFT, band-pass filter, Hilbert envelope, kurtosis, and the bearing's own defect frequencies. Every verdict lists the evidence for and against it, so a technician can argue with it.

| Test | Correct | False alarms | Faults missed |
|---|---|---|---|
| Same conditions as the baseline | **179 of 180 (99.4%)** | 1 of 60 | 0 of 120 |
| Feed speed varied ±20% | **176 of 180 (97.8%)** | 4 of 60 | 0 of 120 |
| Healthy machine's backlash also drifts | **156 of 180 (86.7%)** | 24 of 60 | 0 of 120 |

* It caught simulated wear from a level of 0.10 (where 1.0 is fully worn) in 20 of 20 runs, and from 0.05 in none.
* It never missed a fault in these tests. Its weakness is false alarms: 24 of 60 healthy machines in the hardest test.
* On real [CWRU](https://engineering.case.edu/bearingdatacenter) recordings the fault frequency stands 39 to 50 times above the noise on the faulty bearing and 1.7 to 2.8 times on the healthy one. The alarm level is 6. That is one recording of each, so it shows the method works rather than how often.

**Why not deep learning?** A small factory has no library of its own failures to train on. A bearing's geometry predicts its fault frequencies with no training data.

Rerun: `npm run eval` in `apps/web`. CI fails if accuracy drops. Code: [`lib/engine/`](../apps/web/lib/engine).

---

## 3. Part inspection

**Why it exists.** Photos of defects are rare; photos of good parts are easy. So the model learns only what *good* looks like.

| | |
|---|---|
| Algorithm | PaDiM-style anomaly detection: one Gaussian for each of 6,400 patches |
| Features | Brightness, local mean, contrast, edges and curvature |
| Training | 16 good parts, in the browser |
| Output | Pass, review or reject, with a heat map |

| Part | Defect | Verdict |
|---|---|---|
| 0411 | None | Pass |
| 0412 | Scratch | Reject |
| 0413 | Pitting | Reject |
| 0414 | Burr | Reject |
| 0415 | Crack | Reject |
| 0416 | Rust | Review |
| 0417 | Chatter marks | Reject |

Seven rendered images are a demonstration, not an accuracy figure. A real line would need its own photos and probably a pretrained CNN's features.

Based on [PaDiM (Defard et al., 2020)](https://arxiv.org/abs/2011.08785). Code: [`vision-model.ts`](../apps/web/lib/vision-model.ts).

---

## 4. SunScan

**Why it exists.** Dust and damage quietly cut solar output. SunScan finds them, lets a person correct the labels, and exports a dataset a vision team can train on.

| | |
|---|---|
| Algorithm | Robust colour outliers and connected components. No training |
| Classes | Include dust, droppings, cracks and burn marks |
| Result | **85% precision, 96% recall**, mean IoU 0.86, on 60 drawn panels it had not been shown |
| Export | COCO, YOLO, Pascal VOC |

Expect less on real photos. The point is the loop: detect, correct, check the reviewer against hidden answers, export. Rerun with **Detector check** on `/sunscan`. Code: [`lib/sunscan/engine.ts`](../apps/web/lib/sunscan/engine.ts).

---

## 5. Emissions benchmark

**Why it exists.** "Your kiln emits 116 kg a tonne" means little without knowing what is normal for that size and fuel.

LightGBM predicts the expected kg CO₂e per tonne from sector, process, output and fuel mix.

| Check | Error (kg/t) | R² | Against a flat benchmark |
|---|---|---|---|
| Factories in clusters it knows (8-fold) | 8.29 | 0.977 | **38.3% better** |
| A cluster it has never seen | 11.69 | 0.959 | **12.9% better** |

Use it for known clusters and fall back to the flat benchmark for new ones. Output tonnage carries 82% of the importance, and the factories are synthetic, so the model is partly learning our generator's rules. Code: [`benchmark_model.py`](../services/api/ml/benchmark_model.py).

---

## 6. Energy anomalies: a rule that beat a neural network

We built a PyTorch autoencoder to replace a simple statistical rule. The rule won.

| Approach | Precision | Recall | Decision |
|---|---|---|---|
| **Robust z-score rule** | **0.553** | **0.913** | Kept |
| Autoencoder, per-machine threshold (best recall) | 0.010 | 0.615 | Rejected |
| Autoencoder, 90th-percentile threshold | 0.017 | 0.462 | Rejected |

At its best recall the autoencoder raised 1,580 false alarms to find 16 real ones. The rule's own weakness is that nearly half its alerts are false, so it suggests rather than decides. Details: [`ml/LIMITATIONS.md`](../services/api/ml/LIMITATIONS.md).

---

## 7. Idle-sleep timer

**Why it exists.** Machines burn power while waiting, but waking them costs energy and time. Sleep too soon and you lose.

It tries every timer from 1 to 60 minutes, plus never, on 24 shifts, keeps the cheapest, and checks it on 12 new shifts.

| Machine | Sleeps after | Idle cost a shift | Saved | With perfect foresight |
|---|---|---|---|---|
| CNC-04 | 7 min | ₹74 → ₹40 | 46% | ₹26 |
| LATHE-05 | 7 min | ₹35 → ₹28 | 18% | ₹20 |
| COMP-06 | 1 min | ₹92 → ₹42 | 54% | ₹30 |

The stops are simulated, so this shows the method, not a real saving. The idea follows research on [energy-efficient control of machine tools](https://re.public.polimi.it/retrieve/e0c31c0f-6223-4599-e053-1705fe0aef77/Energy-Efficient%20Control%20Strategies%20for%20Machine%20Tools%20With%20Stochastic%20Arrivals_11311-981997_Frigerio%20%281%29.pdf). Code: [`idle.ts`](../apps/web/lib/autopilot/idle.ts).

---

## 8. Waste matcher

MiniLM sentence embeddings and FAISS search match one factory's waste to another's inputs, weighted 50% meaning, 25% quantity, 25% distance. A recorded run found 140 matches. Nobody has checked them by hand, so there is no accuracy figure. It needs extra packages; without them the matches list is empty. Code: [`symbiosis_model.py`](../services/api/ml/symbiosis_model.py).

---

## Not machine learning

| Part | What it is |
|---|---|
| Microgrid optimiser | Linear programming (HiGHS): an exact solution of the model, not a prediction |
| Job scheduler in Autopilot and Noon Dial | Coordinate descent: move one job at a time until nothing improves |
| Agent feed | Scripted messages that quote live engine values. No language model |
| JARVIS | A local `llama3.1:8b` through Ollama if it is running, otherwise templated answers from the same tools |
| Ask | Answers on the device, or through Claude when a key is set |
| Nameplate reader | Tesseract.js, a pretrained OCR engine |

## What we chose not to use

| Idea | Why not |
|---|---|
| Reinforcement learning for scheduling | Slower to train and harder to explain. A [study of battery control](https://arxiv.org/html/2407.15313v1) found forecast-based control more robust to changing demand |
| Deep networks for vision | Need real labelled photos, which we do not have yet |
| A language model making decisions | Every rupee figure should be traceable to a formula |
