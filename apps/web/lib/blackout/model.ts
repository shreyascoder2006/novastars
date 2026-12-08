import { clearSky, solarKw } from "@/lib/noon/model";

export const LOADS = [
  { id: "lights", name: "Lights and office", kw: 4 },
  { id: "cnc", name: "CNC machines", kw: 22 },
  { id: "air", name: "Air compressor", kw: 15 },
  { id: "chiller", name: "Chiller", kw: 26 },
  { id: "furnace", name: "Furnace", kw: 48 },
] as const;
export type LoadId = (typeof LOADS)[number]["id"];
export type Setup = { battery: number; solar: number; islands: boolean; start: number; hours: number; diesel: number };
export type Sim = { t: number; soc: number; served: number; dead: boolean; why: "" | "overload" | "empty" };

const SKY = solarKw(clearSky(), 1);
export const sunKw = (hour: number, kwp: number) => {
  const x = (((hour % 24) + 24) % 24) * 2;
  const i = Math.floor(x);
  return (SKY[i] + (SKY[(i + 1) % 48] - SKY[i]) * (x - i)) * kwp;
};
export const needKw = (on: LoadId[]) => LOADS.reduce((a, l) => a + (on.includes(l.id) ? l.kw : 0), 0);
/** The battery inverter is sized to empty the battery in two hours. */
export const powerLimit = (s: Setup) => s.battery / 2;
export const fresh = (s: Setup): Sim => ({ t: 0, soc: s.battery, served: 0, dead: false, why: "" });

/** One step of the power cut. Solar only helps when the inverter can run without the grid. */
export function tick(sim: Sim, dt: number, on: LoadId[], s: Setup): Sim {
  const need = needKw(on);
  const sun = s.islands ? sunKw(s.start + sim.t, s.solar) : 0;
  const net = need - sun;
  const over = net > powerLimit(s) + 1e-6;
  let dead = sim.dead;
  let why = sim.why;
  if (over) { dead = true; why = "overload"; }
  else if (sim.soc <= 0.01) { dead = true; why = "empty"; }
  else if (!sim.dead || sim.why === "overload" || sim.soc > s.battery * 0.05) { dead = false; why = ""; }
  const flow = dead ? -sun : net;
  const soc = flow > 0 ? sim.soc - (flow * dt) / 0.95 : sim.soc + Math.min(-flow, powerLimit(s)) * dt * 0.95;
  return { t: sim.t + dt, soc: Math.min(s.battery, Math.max(0, soc)), served: sim.served + (dead ? 0 : need * dt), dead, why };
}

/** How long this set of loads would run from here, in hours. */
export function lasts(from: Sim, on: LoadId[], s: Setup) {
  let x = from;
  while (x.t < s.hours) {
    const n = tick(x, 0.025, on, s);
    if (n.dead) return { hours: x.t - from.t, why: n.why };
    x = n;
  }
  return { hours: s.hours - from.t, why: "" as const };
}
