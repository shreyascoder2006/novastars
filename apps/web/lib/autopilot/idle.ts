/* Learns when to put an idle machine to sleep. The stops are simulated; the learning is real and runs here. */

export type Machine = { id: string; name: string; idleKw: number; wakeKwh: number; wakeMin: number; median: number; longShare: number };
export const MACHINES: Machine[] = [
  { id: "cnc", name: "CNC-04", idleKw: 3.2, wakeKwh: 0.2, wakeMin: 0.6, median: 38, longShare: 0.4 },
  { id: "lathe", name: "LATHE-05", idleKw: 1.8, wakeKwh: 0.12, wakeMin: 0.5, median: 30, longShare: 0.35 },
  { id: "air", name: "COMP-06", idleKw: 5.5, wakeKwh: 0.3, wakeMin: 0.2, median: 24, longShare: 0.3 },
];
const RUPEES_KWH = 7.5;
const RUPEES_WAIT_MIN = 5;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Stop = { start: number; mins: number };
/** One simulated shift, 08:00 to 20:00: mostly short stops to load a part, some long waits. `start` is in hours. */
export function shift(m: Machine, seed: number): Stop[] {
  const r = rng(seed * 7919 + m.idleKw * 1000);
  const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const out: Stop[] = [];
  let t = 8;
  for (;;) {
    t += (25 + r() * 55) / 60;
    const mins = r() < m.longShare ? m.median * Math.exp(normal() * 0.5) : 4 * Math.exp(normal() * 0.5);
    if (t + mins / 60 > 20) return out;
    out.push({ start: t, mins });
    t += mins / 60;
  }
}

/** Rupees one stop costs when the machine sleeps after `timer` minutes. Waking costs energy and a short wait. */
export const stopCost = (m: Machine, mins: number, timer: number) =>
  (m.idleKw * Math.min(mins, timer) * RUPEES_KWH) / 60 + (mins > timer ? m.wakeKwh * RUPEES_KWH + m.wakeMin * RUPEES_WAIT_MIN : 0);

export const TRAIN_SHIFTS = 24;
export const TEST_SHIFTS = 12;
const TIMERS = [...Array.from({ length: 60 }, (_, i) => i + 1), Infinity];
const total = (m: Machine, stops: Stop[], timer: number) => stops.reduce((a, s) => a + stopCost(m, s.mins, timer), 0);

/** Try every timer on the first 24 shifts and keep the cheapest, then score it on 12 shifts it has not seen. */
export function learn(m: Machine) {
  const many = (from: number, n: number) => Array.from({ length: n }, (_, i) => shift(m, from + i)).flat();
  const train = many(1, TRAIN_SHIFTS);
  const test = many(1 + TRAIN_SHIFTS, TEST_SHIFTS);
  const timer = TIMERS.reduce((b, t) => (total(m, train, t) < total(m, train, b) ? t : b), Infinity);
  const perShift = (x: number) => x / TEST_SHIFTS;
  return {
    timer,
    never: perShift(total(m, test, Infinity)),
    learned: perShift(total(m, test, timer)),
    best: perShift(test.reduce((a, s) => a + Math.min(stopCost(m, s.mins, 0), stopCost(m, s.mins, Infinity)), 0)),
  };
}
