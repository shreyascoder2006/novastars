import model from "./sun-model.json";

/* Runs the trained LightGBM forecaster (services/api/ml/train_sun.py) without Python. */

type Node = number | [number, number, number, Node, Node];
const walk = (n: Node, x: number[]): number =>
  typeof n === "number" ? n : walk((Number.isNaN(x[n[0]]) ? n[2] === 1 : x[n[0]] <= n[1]) ? n[3] : n[4], x);
const trees = model.trees as unknown as Record<string, Node[]>;

/** Low, middle and high guess for the share of clear-sky sunlight, before the safety margin. */
export function predictRaw(x: number[]) {
  return ["0.1", "0.5", "0.9"].map((q) => Math.min(1.3, Math.max(0, trees[q].reduce<number>((a, t) => a + walk(t, x), 0)))).sort((a, b) => a - b);
}

export function elevation(doy: number, hour: number, lat: number, lon: number) {
  const b = (2 * Math.PI * (doy - 81)) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const solar = hour + (4 * (lon - 82.5) + eot) / 60;
  const dec = ((23.45 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + doy)) / 365);
  const la = (lat * Math.PI) / 180;
  return Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(((15 * (solar - 12)) * Math.PI) / 180);
}
export const clearSkyAt = (s: number) => (s > 0.02 ? 1098 * s * Math.exp(-0.057 / s) : 0);

export type Hours = { ghi: number[]; cloud: number[]; low: number[]; high: number[]; temp: number[]; rh: number[]; rain: number[] };

/** Correct one day of weather forecast. `past` is the satellite and forecast from two days before, when known. */
export function forecastSun(date: string, lat: number, lon: number, f: Hours, past: { k: number; bias: number } = { k: NaN, bias: NaN }) {
  const doy = Math.floor((Date.parse(date) - Date.parse(`${date.slice(0, 4)}-01-01`)) / 864e5) + 1;
  const el = Array.from({ length: 24 }, (_, h) => elevation(doy, h, lat, lon));
  const cs = el.map(clearSkyAt);
  const day = cs.map((_, h) => h).filter((h) => cs[h] > 20 && h >= 6 && h <= 19);
  const k = (h: number) => Math.min(1.5, Math.max(0, f.ghi[h] / cs[h]));
  const mean = day.reduce((a, h) => a + k(h), 0) / day.length;
  const spread = Math.sqrt(day.reduce((a, h) => a + (k(h) - mean) ** 2, 0) / (day.length - 1));
  const total = day.reduce((a, h) => a + f.ghi[h], 0) / day.reduce((a, h) => a + cs[h], 0);
  const out = { p10: new Array<number>(24).fill(0), p50: new Array<number>(24).fill(0), p90: new Array<number>(24).fill(0) };
  for (const h of day) {
    const [a, b, c] = predictRaw([h, el[h], k(h), f.cloud[h], f.low[h], f.high[h], f.temp[h], f.rh[h], f.rain[h], total, spread, past.k, past.bias]);
    out.p10[h] = Math.round(Math.max(0, a - model.widen) * cs[h]);
    out.p50[h] = Math.round(b * cs[h]);
    out.p90[h] = Math.round((c + model.widen) * cs[h]);
  }
  return out;
}
