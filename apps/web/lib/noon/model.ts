/* Noon Dial: what a day of power costs, and where to put the jobs that can move. Half-hour steps. */

export const STEPS = 48;
export const CITIES = [
  { id: "ahmedabad", name: "Ahmedabad", lat: 23.03, lon: 72.58 },
  { id: "morbi", name: "Morbi", lat: 22.82, lon: 70.83 },
  { id: "rajkot", name: "Rajkot", lat: 22.3, lon: 70.8 },
  { id: "surat", name: "Surat", lat: 21.17, lon: 72.83 },
  { id: "vapi", name: "Vapi", lat: 20.37, lon: 72.9 },
] as const;

export type Job = { id: string; name: string; kw: number; hours: number; start: number; color: string };

/** Starts are half-hour steps. These are the habits the old night discount taught. */
export const HABIT: Job[] = [
  { id: "furnace", name: "Heat-treat furnace", kw: 48, hours: 3, start: 44, color: "#3987e5" },
  { id: "chiller", name: "Chilled-water tank", kw: 26, hours: 4, start: 2, color: "#c98500" },
  { id: "oven", name: "Curing oven", kw: 30, hours: 2.5, start: 37, color: "#d55181" },
  { id: "forklift", name: "Forklift charging", kw: 14, hours: 4, start: 40, color: "#9085e9" },
];

export type Category = "HT" | "LT";
export const TARIFF: Record<Category, { rebate: number; from: number; to: number }> = {
  HT: { rebate: 0.3, from: 11, to: 15 },
  LT: { rebate: 0.6, from: 11, to: 17 },
};
export const isPeak = (h: number) => (h >= 6 && h < 8) || (h >= 17 && h < 23);
export const isSolarHour = (h: number, c: Category) => h >= TARIFF[c].from && h < TARIFF[c].to;

export function priceAt(h: number, c: Category, base = 7.5, peak = 0.45) {
  return base + (isPeak(h) ? peak : 0) - (isSolarHour(h, c) ? TARIFF[c].rebate : 0);
}

// the same illustrative hourly shape as the microgrid optimiser, around the CEA annual mean
const CI = [...Array(6).fill(1.03), ...Array(3).fill(1), ...Array(7).fill(0.88), 1, 1, ...Array(4).fill(1.14), 1.06, 1.06] as number[];
const CI_MEAN = CI.reduce((a, b) => a + b, 0) / 24;
export const carbonAt = (h: number) => (0.727 * CI[Math.floor(h) % 24]) / CI_MEAN;

export const clearSky = () => Array.from({ length: 24 }, (_, h) => (h > 6 && h < 18 ? Math.round(820 * Math.sin(((h - 6) / 12) * Math.PI) ** 1.2) : 0));

/** Hourly sunlight (W/m2) to half-hourly kW. */
export function solarKw(ghi: number[], kwp: number) {
  return Array.from({ length: STEPS }, (_, i) => {
    const t = i / 2;
    const a = ghi[Math.floor(t)] ?? 0;
    const b = ghi[Math.min(23, Math.floor(t) + 1)] ?? 0;
    return ((a + (b - a) * (t % 1)) / 1000) * kwp * 0.8;
  });
}

export const baseLoad = (i: number) => (i >= 16 && i < 40 ? 34 : 9);
export const DEMAND_PER_KW_DAY = 350 / 0.95 / 26;
export const EXPORT = 2.5;

export function loadOf(jobs: Job[]) {
  const l = Array.from({ length: STEPS }, (_, i) => baseLoad(i));
  for (const j of jobs) for (let k = 0; k < j.hours * 2; k++) l[(j.start + k) % STEPS] += j.kw;
  return l;
}

export function score(jobs: Job[], pv: number[], c: Category, peakCharge: number) {
  return scoreLoad(loadOf(jobs), pv, c, peakCharge);
}

/** Price a day of half-hourly load (kW). `upTo` prices only the first part of the day. */
export function scoreLoad(load: number[], pv: number[], c: Category, peakCharge: number, upTo = STEPS) {
  let cost = 0;
  let kg = 0;
  let peak = 0;
  let used = 0;
  let total = 0;
  for (let i = 0; i < upTo; i++) {
    const grid = Math.max(0, load[i] - pv[i]);
    const spill = Math.max(0, pv[i] - load[i]);
    cost += (grid * priceAt(i / 2, c, 7.5, peakCharge) - spill * EXPORT) / 2;
    kg += (grid * carbonAt(i / 2)) / 2;
    peak = Math.max(peak, grid);
    used += (pv[i] - spill) / 2;
    total += pv[i] / 2;
  }
  return { cost: cost + peak * DEMAND_PER_KW_DAY, kg, peak, sunUsed: total ? used / total : 0 };
}

/** Coordinate descent from several starts: move one job at a time to its cheapest slot until nothing improves. */
export function autoShift(jobs: Job[], pv: number[], c: Category, peakCharge: number): Job[] {
  let best = jobs;
  let bestCost = score(jobs, pv, c, peakCharge).cost;
  for (let s = 0; s < 12; s++) {
    let cur = s ? jobs.map((j, k) => ({ ...j, start: (j.start + s * (5 + k * 7)) % STEPS })) : jobs;
    let cost = score(cur, pv, c, peakCharge).cost;
    for (let moved = true, guard = 0; moved && guard < 20; guard++) {
      moved = false;
      for (let k = 0; k < cur.length; k++)
        for (let t = 0; t < STEPS; t++) {
          const tryIt = cur.map((j, n) => (n === k ? { ...j, start: t } : j));
          const v = score(tryIt, pv, c, peakCharge).cost;
          if (v < cost - 0.01) {
            cur = tryIt;
            cost = v;
            moved = true;
          }
        }
    }
    if (cost < bestCost - 0.01) {
      best = cur;
      bestCost = cost;
    }
  }
  return best;
}

export const clock = (step: number) => {
  const s = ((Math.round(step) % STEPS) + STEPS) % STEPS;
  return `${String(Math.floor(s / 2)).padStart(2, "0")}:${s % 2 ? "30" : "00"}`;
};
