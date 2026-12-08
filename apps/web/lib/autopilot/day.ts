import { HABIT, STEPS, autoShift, clock, loadOf, baseLoad, scoreLoad, solarKw, type Job } from "../noon/model";
import { MACHINES, TRAIN_SHIFTS, learn, shift } from "./idle";

/* One factory day, with and without Autopilot. Pure functions, so a replay always tells the same story. */

export type Day = { date: string; sun: number[]; p10: number[]; p50: number[]; p90: number[]; weather: number[] };
export type Skill = "jobs" | "idle" | "peak" | "care";
export type Act = { id: string; skill: Skill; at: number; title: string; why: string; unsure?: boolean; machine?: string };
export type Choice = { on: Record<Skill, boolean>; no: string[] };

export const KWP = 100;
const CAT = "HT" as const;
const PEAK_CHARGE = 0.45;
const PAUSABLE = ["chiller", "forklift"];
const SHORT: Record<string, string> = { furnace: "furnace", chiller: "chiller", oven: "curing oven", forklift: "forklift charging" };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** When the likely range is wide against the expected sun, Autopilot asks before it moves a job. */
export const unsure = (d: Day) => sum(d.p90.map((v, i) => v - d.p10[i])) > 0.5 * sum(d.p50);
export const planFrom = (sun: number[]) => autoShift(HABIT, solarKw(sun, KWP), CAT, PEAK_CHARGE);
const timers = Object.fromEntries(MACHINES.map((m) => [m.id, learn(m).timer]));

const stepsOf = (j: Job) => Array.from({ length: j.hours * 2 }, (_, k) => (j.start + k) % STEPS);
const overlap = (i: number, a: number, b: number) => Math.max(0, Math.min(b, (i + 1) / 2) - Math.max(a, i / 2));

export function runDay(d: Day, c: Choice, plan: Job[] = planFrom(d.p50)) {
  const pv = solarKw(d.sun, KWP);
  const guess = solarKw(d.p50, KWP);
  const ok = (s: Skill, id: string) => c.on[s] && !c.no.includes(id);
  const acts: Act[] = [];
  const doubt = unsure(d);

  const jobs = HABIT.map((old) => {
    const to = plan.find((j) => j.id === old.id) ?? old;
    const id = `job-${old.id}`;
    if (!c.on.jobs || to.start === old.start) return old;
    acts.push({ id, skill: "jobs", at: Math.min(old.start, to.start), title: `${cap(SHORT[old.id])} moved to ${clock(to.start)}`, why: `It usually starts at ${clock(old.start)}. This time is cheaper.`, unsure: doubt });
    return ok("jobs", id) ? to : old;
  });

  const slept: Record<string, [number, number][]> = {};
  const save = new Array<number>(STEPS).fill(0);
  if (c.on.idle) {
    // only the simulated shifts that the timers were not learned on
    const seed = TRAIN_SHIFTS + 1 + (Number(d.date.replace(/-/g, "")) % 97);
    for (const m of MACHINES) {
      for (const s of shift(m, seed)) {
        const from = s.start + timers[m.id] / 60;
        const to = s.start + s.mins / 60;
        if (to - from < 0.25) continue;
        const id = `idle-${m.id}-${s.start.toFixed(2)}`;
        acts.push({ id, skill: "idle", at: from * 2, machine: m.id, title: `${m.name} put to sleep`, why: `It was on but not working. It slept ${Math.round((to - from) * 60)} minutes.` });
        if (!ok("idle", id)) continue;
        (slept[m.id] ??= []).push([from, to]);
        for (let i = 0; i < STEPS; i++) save[i] += overlap(i, from, to) * 2 * m.idleKw;
        save[Math.min(STEPS - 1, Math.floor(to * 2))] -= m.wakeKwh * 2;
      }
    }
  }

  const when: Record<string, Set<number>> = Object.fromEntries(jobs.map((j) => [j.id, new Set(stepsOf(j))]));
  const kw = Object.fromEntries(jobs.map((j) => [j.id, j.kw]));
  const at = (i: number) => baseLoad(i) - save[i] + jobs.reduce((a, j) => a + (when[j.id].has(i) ? j.kw : 0), 0);

  // hold the peak that the morning plan expected, even when clouds come over
  const planned = loadOf(jobs);
  const limit = Math.max(...planned.map((l, i) => Math.max(0, l - guess[i]))) + 2;
  if (c.on.peak) {
    const last: Record<string, number> = {};
    for (let i = 0; i < STEPS; i++)
      for (const id of PAUSABLE) {
        if (!when[id].has(i) || at(i) - pv[i] <= limit) continue;
        let spot = -1;
        for (let k = i + 1; k < STEPS; k++) {
          if (when[id].has(k) || at(k) - guess[k] + kw[id] > limit) continue;
          if (spot < 0 || at(k) - guess[k] < at(spot) - guess[spot]) spot = k;
        }
        if (spot < 0) continue;
        const name = `peak-${id}`;
        if (last[id] === undefined) acts.push({ id: name, skill: "peak", at: i, title: `${cap(SHORT[id])} paused`, why: "Clouds came over. This stops a new peak on your bill." });
        last[id] = i;
        if (!ok("peak", name)) continue;
        when[id].delete(i);
        when[id].add(spot);
      }
  }
  if (c.on.care) acts.push({ id: "care", skill: "care", at: 19, title: "CNC-04 needs a repair slot", why: "Its bearing sounds worn." });

  const load = Array.from({ length: STEPS }, (_, i) => at(i));
  const usual = loadOf(HABIT);
  return {
    acts: acts.sort((a, b) => a.at - b.at),
    load,
    usual,
    pv,
    running: (id: string, t: number) => when[id]?.has(Math.floor(t) % STEPS) ?? false,
    asleep: (id: string, t: number) => (slept[id] ?? []).some(([a, b]) => t / 2 >= a && t / 2 < b),
    /** Rupees and carbon kept so far, against the usual day under the same sun. */
    saved: (t: number) => {
      const n = Math.min(STEPS, Math.floor(t));
      const a = scoreLoad(usual, pv, CAT, PEAK_CHARGE, n);
      const b = scoreLoad(load, pv, CAT, PEAK_CHARGE, n);
      return { rupees: a.cost - b.cost, kg: a.kg - b.kg };
    },
    cost: scoreLoad(load, pv, CAT, PEAK_CHARGE).cost,
    kg: scoreLoad(load, pv, CAT, PEAK_CHARGE).kg,
  };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
