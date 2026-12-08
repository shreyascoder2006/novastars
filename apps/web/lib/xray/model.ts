/** One month's bill and the rates behind it. Every number is editable: rates differ by company and category. */
export type Bill = { kwh: number; contract: number; demand: number; pf: number; peak: number };
export type Rates = { energy: number; demand: number; excess: number; floor: number; pfPaise: number; pfTarget: number; peak: number };
export type Fix = "stagger" | "capacitor" | "shift" | "resize";

export const RATES: Rates = { energy: 7, demand: 150, excess: 350, floor: 85, pfPaise: 3, pfTarget: 90, peak: 0.45 };
export const EXAMPLES: { id: string; label: string; bill: Bill }[] = [
  { id: "over", label: "Busy plant", bill: { kwh: 18000, contract: 100, demand: 118, pf: 86, peak: 38 } },
  { id: "unused", label: "Half-empty plant", bill: { kwh: 14000, contract: 200, demand: 95, pf: 88, peak: 30 } },
];

/** The bill after the chosen fixes. Better power factor lowers kVA because the kW stays the same. */
export function applyFixes(b: Bill, on: Fix[]): Bill {
  const n = { ...b };
  if (on.includes("capacitor") && b.pf < 98) { n.demand = (n.demand * b.pf) / 98; n.pf = 98; }
  if (on.includes("stagger")) n.demand *= 0.85;
  if (on.includes("shift")) n.peak *= 0.5;
  if (on.includes("resize")) n.contract = Math.max(6, Math.ceil(n.demand * 1.05));
  return n;
}

export function price(b: Bill, r: Rates) {
  const excess = Math.max(0, b.demand - b.contract);
  const inside = Math.min(b.demand, b.contract);
  const billed = Math.max(inside, b.contract * (r.floor / 100), 6);
  const unused = Math.max(0, billed - Math.max(6, inside));
  const pfGap = Math.max(0, r.pfTarget - b.pf);
  const lines = {
    energy: b.kwh * r.energy,
    demand: (billed - unused) * r.demand,
    unused: unused * r.demand,
    excess: excess * r.excess,
    pf: (b.kwh * pfGap * r.pfPaise) / 100,
    peak: (b.kwh * b.peak * r.peak) / 100,
  };
  const hidden = lines.unused + lines.excess + lines.pf + lines.peak;
  return { ...lines, hidden, total: lines.energy + lines.demand + hidden, excessKva: excess, unusedKva: unused, billed, pfGap };
}
