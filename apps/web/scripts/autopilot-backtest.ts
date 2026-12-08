import { writeFileSync } from "node:fs";
import checks from "../lib/autopilot/sun-check.json";
import days from "../lib/autopilot/test-days.json";
import { HABIT } from "../lib/noon/model";
import { planFrom, runDay, type Day, type Skill } from "../lib/autopilot/day";
import { predictRaw } from "../lib/autopilot/sun";

/* Replays every unseen test day under its real sunlight and prices each kind of plan. */
for (const c of checks) {
  const got = predictRaw(c.x.map((v) => v ?? NaN));
  if (got.some((v, i) => Math.abs(v - c.k[i]) > 1e-3)) throw new Error(`browser model differs from Python: ${got} vs ${c.k}`);
}
const on = (...s: Skill[]) => ({ jobs: s.includes("jobs"), idle: s.includes("idle"), peak: s.includes("peak"), care: false });
const cases: Record<string, (d: Day) => ReturnType<typeof runDay>> = {
  usual: (d) => runDay(d, { on: on(), no: [] }, HABIT),
  fixedNoon: (d) => runDay(d, { on: on("jobs"), no: [] }, planFrom((days as Day[])[0].p50)),
  weather: (d) => runDay(d, { on: on("jobs"), no: [] }, planFrom(d.weather)),
  model: (d) => runDay(d, { on: on("jobs"), no: [] }),
  perfect: (d) => runDay(d, { on: on("jobs"), no: [] }, planFrom(d.sun)),
  modelIdle: (d) => runDay(d, { on: on("jobs", "idle"), no: [] }),
  all: (d) => runDay(d, { on: on("jobs", "idle", "peak"), no: [] }),
};
const out: Record<string, { cost: number; kg: number }> = {};
for (const [k, f] of Object.entries(cases)) {
  const r = (days as Day[]).map(f);
  out[k] = { cost: r.reduce((a, x) => a + x.cost, 0) / r.length, kg: r.reduce((a, x) => a + x.kg, 0) / r.length };
}
const result = { days: days.length, from: days[0].date, to: days[days.length - 1].date, ...out };
writeFileSync(new URL("../lib/autopilot/backtest.json", import.meta.url), JSON.stringify(result, null, 1) + "\n");
console.log(result);
