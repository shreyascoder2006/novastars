# Demo guide

A five-minute walk through the prototype for judges.

| Time | Open | Do | Say |
|---|---|---|---|
| 0:00 | `/` | Scroll slowly | One factory, one day. Power is cheapest at noon now, and most still work to night-shift habits |
| 0:45 | `/floor` | **Open the digital twin**, choose **Owner** | The whole plant. One machine carries a warning tag |
| 1:15 | `/twins/cnc-04` | Click CNC-04, try X-ray | The failing part lights up, with evidence |
| 1:45 | `/autopilot` | **Run the day**, then answer the question | The plant saves power by itself, but asks before a repair |
| 2:45 | `/autopilot` | Scroll down | The sun model was tested on real satellite data it had never seen. We show where it does worse |
| 3:15 | `/blackout` | **Cut the power** | The battery carries what matters |
| 3:45 | `/sunscan` | Correct a label, export | People correct the AI, and it becomes training data |
| 4:15 | `/city` | **Fly to** Morbi | The same idea for a whole cluster |

## Likely questions

**Is this real data?** Sunlight, emission factors and two bearing recordings are real. Factories, machines and prices are examples, and labelled so.

**Does Autopilot control machines?** Not yet. It shows what it would do. The next step is a relay or PLC connection with a pilot factory.

**How much does it save?** In our replay, 25% off the example plant's daily power cost over 101 days of real sunlight. Most comes from moving jobs; a real factory will differ.

**Which model is best?** See [MODELS.md](MODELS.md), including the neural network we rejected because a simple rule beat it.

**Why would a small factory use it?** It needs one bill to start. Sensors come later.

## Before you start

Open each page once so it is built, check the internet for maps, and use a laptop with hardware acceleration on.
