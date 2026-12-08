import { STEPS, carbonAt, isPeak, priceAt, solarKw, type Category } from "./model";

/* Noon Wave: what happens when a whole cluster moves its flexible work. Half-hour steps, kW. */

export type Mode = "habit" | "rush" | "wave";
export type WaveFactory = { id: string; name: string; sector: string | null; daily_kwh: number };
export type Plan = { starts: number[]; load: number[][]; solar: number[][]; grid: number[]; total: Totals };
export type Totals = { cost: number; kg: number; peak: number; peakAt: number; evening: number; sunUsed: number };

const BLOCK = 8; // a flexible job runs four hours
const REST = 0.18; // share of fixed energy that runs round the clock

const habitStart = (i: number) => 34 + ((i * 5) % 7); // 17:00 to 20:00
const RUSH_START = 22; // 11:00
const DAY = [16, 26]; // coordinated jobs start 08:00 to 13:00, so all end by 17:00

/** Fixed load: a round-the-clock base plus a two-shift day, the same template as the optimiser. */
function fixedLoad(kwh: number) {
  const shape = Array.from({ length: STEPS }, (_, i) => (i >= 12 && i < 44 ? 1 : 0));
  const on = shape.reduce<number>((a, b) => a + b, 0);
  return shape.map((s) => (kwh * REST) / 24 + (s * kwh * (1 - REST)) / (on / 2));
}

export function buildPlan(fs: WaveFactory[], ghi: number[], mode: Mode, flex: number, sunShare: number, cat: Category): Plan {
  const fixed = fs.map((f) => fixedLoad(f.daily_kwh * (1 - flex)));
  const kw = fs.map((f) => (f.daily_kwh * flex) / (BLOCK / 2));
  // panels sized so a 5 kWh per kWp day covers `sunShare` of the factory's energy
  const sun = fs.map((f) => solarKw(ghi, (f.daily_kwh * sunShare) / 5));
  const at = (f: number, i: number, start: number) => fixed[f][i] + ((i - start + STEPS) % STEPS < BLOCK ? kw[f] : 0);
  const net = (f: number, i: number, start: number) => Math.max(0, at(f, i, start) - sun[f][i]);

  let starts = fs.map((_, i) => (mode === "rush" ? RUSH_START : habitStart(i)));
  if (mode === "wave") {
    const price = Array.from({ length: STEPS }, (_, i) => priceAt(i / 2, cat));
    const grid = Array.from({ length: STEPS }, (_, i) => fs.reduce((a, _f, f) => a + net(f, i, starts[f]), 0));
    const mean = grid.reduce((a, b) => a + b, 0) / STEPS || 1;
    const order = fs.map((_, i) => i).sort((a, b) => kw[b] - kw[a]); // biggest first
    for (let pass = 0; pass < 4; pass++)
      for (const f of order) {
        for (let i = 0; i < STEPS; i++) grid[i] -= net(f, i, starts[f]);
        let best = DAY[0];
        let low = Infinity;
        for (let s = DAY[0]; s <= DAY[1]; s++) {
          let c = 0;
          for (let i = 0; i < STEPS; i++) {
            const n = net(f, i, s);
            // rupees, plus a crowding penalty that grows with the cluster's own demand
            c += n * price[i] + (2 * (grid[i] + n) ** 2) / mean;
          }
          if (c < low - 1e-6) {
            low = c;
            best = s;
          }
        }
        starts = starts.map((v, k) => (k === f ? best : v));
        for (let i = 0; i < STEPS; i++) grid[i] += net(f, i, best);
      }
  }

  const load = fs.map((_, f) => Array.from({ length: STEPS }, (_, i) => at(f, i, starts[f])));
  const solar = fs.map((_, f) => load[f].map((l, i) => Math.min(l, sun[f][i])));
  const grid = Array.from({ length: STEPS }, (_, i) => fs.reduce((a, _f, f) => a + load[f][i] - solar[f][i], 0));
  let cost = 0;
  let kg = 0;
  let evening = 0;
  grid.forEach((g, i) => {
    cost += (g * priceAt(i / 2, cat)) / 2;
    kg += (g * carbonAt(i / 2)) / 2;
    if (isPeak(i / 2) && i >= 34) evening = Math.max(evening, g);
  });
  const made = sun.flat().reduce((a, b) => a + b, 0);
  const peak = Math.max(...grid);
  return { starts, load, solar, grid, total: { cost, kg, peak, peakAt: grid.indexOf(peak), evening, sunUsed: made ? solar.flat().reduce((a, b) => a + b, 0) / made : 0 } };
}
