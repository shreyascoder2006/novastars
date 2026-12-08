"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowRight, ArrowsHorizontal, CaretDown, Check, Lightning, ListNumbers, Resize, SunHorizon } from "@phosphor-icons/react";
import { EXAMPLES, RATES, applyFixes, price, type Bill, type Fix, type Rates } from "@/lib/xray/model";
import { inr, num } from "@/nova/format";
import { PageHero, Panel, ProvenanceList, Segmented, Slider } from "@/nova/ui";

const FIXES: { id: Fix; icon: typeof Check; t: string; d: string }[] = [
  { id: "capacitor", icon: Lightning, t: "Fit a capacitor panel", d: "Lifts power factor to 0.98" },
  { id: "stagger", icon: ListNumbers, t: "Start big machines in turns", d: "Lowers your highest demand by 15%" },
  { id: "shift", icon: SunHorizon, t: "Move work out of costly hours", d: "Halves the units used at peak" },
  { id: "resize", icon: Resize, t: "Right-size your contract", d: "Sets it 5% above what you use" },
];

function Rupees({ value }: { value: number }) {
  const v = useMotionValue(value);
  const still = useReducedMotion();
  const text = useTransform(v, (n) => inr(n, false));
  useEffect(() => {
    const a = animate(v, value, { duration: still ? 0 : 0.7, ease: [0.2, 0, 0, 1] });
    return () => a.stop();
  }, [v, value, still]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

export function BillXray() {
  const [eg, setEg] = useState("over");
  const [bill, setBill] = useState<Bill>(EXAMPLES[0].bill);
  const [rates, setRates] = useState<Rates>(RATES);
  const [on, setOn] = useState<Fix[]>([]);
  const still = useReducedMotion();
  const [cut, setCut] = useState(still ? 60 : 0);
  const touched = useRef(false);

  // one slow scan on arrival shows what the handle does
  useEffect(() => {
    if (still) return;
    const a = animate(0, [0, 100, 58], { duration: 3.2, times: [0, 0.6, 1], ease: "easeInOut", delay: 0.6, onUpdate: (v) => !touched.current && setCut(v) });
    return () => a.stop();
  }, [still]);

  const was = useMemo(() => price(bill, rates), [bill, rates]);
  const now = useMemo(() => price(applyFixes(bill, on), rates), [bill, rates, on]);
  const saved = was.total - now.total;
  const worth = (f: Fix) => {
    const without = on.filter((x) => x !== f);
    return price(applyFixes(bill, without), rates).total - price(applyFixes(bill, [...without, f]), rates).total;
  };
  const set = (k: keyof Bill) => (v: number) => { setEg(""); setBill((b) => ({ ...b, [k]: v })); };
  const rate = (k: keyof Rates) => (v: number) => setRates((r) => ({ ...r, [k]: v }));
  const fixed = applyFixes(bill, on);

  const rows = [
    { code: "ENERGY CHARGES", qty: `${num(bill.kwh)} kWh`, v: now.energy, plain: "The power you used", bad: false },
    { code: "BILLED DEMAND", qty: `${num(now.billed)} kVA`, v: now.demand + now.unused, plain: now.unused > 1 ? `${inr(now.unused, false)} is for ${num(now.unusedKva)} kVA you never used` : "Your share of the grid's capacity", bad: now.unused > 1 },
    { code: "EXCESS DEMAND CHG", qty: `${num(now.excessKva)} kVA`, v: now.excess, plain: now.excess > 1 ? `You went ${num(now.excessKva)} kVA over your limit` : "No fine for going over", bad: now.excess > 1 },
    { code: "P.F. ADJUSTMENT", qty: `${(fixed.pf / 100).toFixed(2)}`, v: now.pf, plain: now.pf > 1 ? "Your machines draw power inefficiently" : "No power factor fine", bad: now.pf > 1 },
    { code: "T.O.U. CHARGE", qty: `${num(fixed.peak)}%`, v: now.peak, plain: now.peak > 1 ? `${num(fixed.peak)}% of work ran in costly hours` : "Nothing at peak hours", bad: now.peak > 1 },
  ];

  return (
    <main className="pb-28">
      <PageHero kicker="Bill X-ray" title="Your bill is hiding" accent="costs you can cut." lede="Electricity bills bury penalties under codes nobody explains. Drag the scanner to read yours in plain words." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-5 md:px-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,1fr)]">
        <section aria-label="Your bill" className="ns-card relative overflow-hidden bg-[radial-gradient(circle_at_40%_30%,#15302f,#0a1211_70%)] px-3 py-8 md:p-10">
          <div className="relative mx-auto max-w-[540px] touch-pan-y select-none drop-shadow-[0_30px_40px_rgba(0,0,0,.55)] md:-rotate-1">
            <Receipt rows={rows} total={now.total} />
            <div aria-hidden className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }}>
              <Receipt xray rows={rows} total={now.total} hidden={now.hidden} />
            </div>
            <div aria-hidden className="pointer-events-none absolute -inset-y-4 w-[3px] -translate-x-1/2 bg-[#7df9ff] shadow-[0_0_24px_5px_#22d3ee]" style={{ left: `${cut}%` }}>
              <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#7df9ff] text-ink"><ArrowsHorizontal size={22} weight="bold" /></span>
            </div>
            <input type="range" min={0} max={100} value={Math.round(cut)} aria-label="X-ray scanner" onPointerDown={() => (touched.current = true)} onChange={(e) => { touched.current = true; setCut(Number(e.target.value)); }} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
          </div>
          <ul className="sr-only">{rows.map((r) => <li key={r.code}>{r.code}: {inr(r.v, false)}. {r.plain}</li>)}</ul>
        </section>

        <section aria-label="Fix it" className="flex flex-col">
          <p className="text-[15px] text-fg-dim">{saved > 1 ? "Your bill after these fixes" : "Extra charges in this bill"}</p>
          <p className={clsx("mt-1 text-[clamp(46px,6vw,76px)] font-semibold leading-none tracking-[-0.04em] transition-colors", saved > 1 ? "text-aurora" : "text-carbon")} data-testid="xray-headline"><Rupees value={saved > 1 ? now.total : was.hidden} /></p>
          <p className="mt-3 min-h-[1.5em] text-[16px] text-fg" aria-live="polite" data-testid="xray-note">{saved > 1 ? `You keep ${inr(saved, false)} a month, or ${inr(saved * 12, false)} a year.` : `Part of a ${inr(was.total, false)} monthly bill.`}</p>
          <ul className="mt-7 grid gap-3">
            {FIXES.map((f) => {
              const active = on.includes(f.id);
              const v = worth(f.id);
              return (
                <li key={f.id}>
                  <button type="button" role="switch" aria-checked={active} onClick={() => setOn((x) => (active ? x.filter((k) => k !== f.id) : [...x, f.id]))} className={clsx("flex w-full items-center gap-4 rounded-[20px] p-4 text-left ring-1 transition-colors", active ? "bg-aurora/15 ring-aurora/50" : "bg-graphite-3 ring-white/[0.07] hover:ring-white/25")}>
                    <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-full transition-colors", active ? "bg-aurora text-ink" : "bg-white/[0.07] text-fg")}>{active ? <Check size={22} weight="bold" /> : <f.icon size={22} />}</span>
                    <span className="min-w-0 flex-1"><span className="block text-[16.5px] font-semibold text-fg">{f.t}</span><span className="block text-[13.5px] text-fg-dim">{f.d}</span></span>
                    <span className={clsx("shrink-0 text-right text-[15px] font-semibold tabular-nums", v > 1 ? "text-aurora" : v < -1 ? "text-carbon" : "text-fg-dim")}>{v > 1 ? `−${inr(v, false)}` : v < -1 ? `+${inr(-v, false)}` : "No change"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[12.5px] text-fg-dim">Monthly, before the cost of making the fix.</p>
          <Link href="/noon" className="mt-5 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-paper px-6 text-[15px] font-semibold text-ink">Plan cheaper hours <ArrowRight size={17} /></Link>
        </section>
      </div>

      <div className="mt-6 grid gap-5 px-5 md:px-8">
        <Panel title="Use your own bill" sub="Start from an example, then match the numbers printed on yours." right={<Segmented label="Example" value={eg} onChange={(id) => { setEg(id); setBill(EXAMPLES.find((e) => e.id === id)!.bill); setOn([]); }} options={EXAMPLES.map((e) => ({ value: e.id, label: e.label }))} />}>
          <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
            <Slider label="Units used in the month" value={bill.kwh} min={1000} max={80000} step={500} onChange={set("kwh")} format={(v) => `${num(v)} kWh`} />
            <Slider label="Contract demand" value={bill.contract} min={10} max={500} step={5} onChange={set("contract")} format={(v) => `${v} kVA`} />
            <Slider label="Highest demand recorded" value={bill.demand} min={6} max={500} step={1} onChange={set("demand")} format={(v) => `${v} kVA`} />
            <Slider label="Power factor" value={bill.pf} min={70} max={100} step={1} onChange={set("pf")} format={(v) => (v / 100).toFixed(2)} />
            <Slider label="Units used in peak hours" value={bill.peak} min={0} max={100} step={1} onChange={set("peak")} format={(v) => `${v}%`} />
          </div>
          <details className="group mt-3 border-t border-white/[0.07] pt-4">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-[14px] font-medium text-fg">Rates on your bill <CaretDown size={14} className="transition-transform group-open:rotate-180" /></summary>
            <div className="mt-4 grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              <Slider label="Energy and fuel" value={rates.energy} min={3} max={12} step={0.1} onChange={rate("energy")} format={(v) => `₹${v.toFixed(2)}/kWh`} />
              <Slider label="Demand charge" value={rates.demand} min={0} max={600} step={5} onChange={rate("demand")} format={(v) => `₹${v}/kVA`} />
              <Slider label="Excess demand charge" value={rates.excess} min={0} max={900} step={5} onChange={rate("excess")} format={(v) => `₹${v}/kVA`} />
              <Slider label="Minimum billed demand" value={rates.floor} min={0} max={100} step={5} onChange={rate("floor")} format={(v) => `${v}% of contract`} />
              <Slider label="Power factor fine" value={rates.pfPaise} min={0} max={10} step={0.5} onChange={rate("pfPaise")} format={(v) => `${v} paise per 1%`} />
              <Slider label="Peak hour extra" value={rates.peak} min={0} max={2} step={0.05} onChange={rate("peak")} format={(v) => `₹${v.toFixed(2)}/kWh`} />
            </div>
          </details>
        </Panel>
        <Panel title="What is real here">
          <ProvenanceList items={[
            { input: "The bill", kind: "simulated", basis: "An example until you enter your own numbers. Duty, taxes and rebates are left out." },
            { input: "The rates", kind: "inferred", basis: "Example values in the style of Gujarat schedules. They differ by company and category, so check them against your bill." },
            { input: "The savings", kind: "calculated", basis: "The bill is priced again with each fix. How much a fix moves demand or peak use is an assumption; have an electrician confirm it." },
          ]} />
        </Panel>
      </div>
    </main>
  );
}

const TORN = `polygon(0 0,100% 0,${Array.from({ length: 41 }, (_, i) => `${100 - i * 2.5}% ${i % 2 ? "calc(100% - 9px)" : "100%"}`).join(",")})`;
type Row = { code: string; qty: string; v: number; plain: string; bad: boolean };
function Receipt({ rows, total, hidden = 0, xray = false }: { rows: Row[]; total: number; hidden?: number; xray?: boolean }) {
  return (
    <div style={{ clipPath: TORN }} className={clsx("relative h-full px-5 pb-10 pt-8 md:px-9", xray ? "bg-[#03171f] bg-[linear-gradient(#22d3ee12_1px,transparent_1px),linear-gradient(90deg,#22d3ee12_1px,transparent_1px)] bg-[size:22px_22px]" : "paper-sheet")}>
      <div className={clsx("flex items-start justify-between border-b-2 border-dashed pb-5", xray ? "border-[#7df9ff]/40 text-[#b5f8ff]" : "border-black/30 text-[#2a2925]")}>
        <div><p className="text-[19px] font-bold">{xray ? "What it really says" : "ELECTRICITY BILL"}</p><p className="mt-1 font-mono text-[12px] opacity-75">{xray ? "In plain words" : "EXAMPLE · 1 MONTH"}</p></div>
        <Lightning size={34} weight={xray ? "duotone" : "fill"} />
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.code} className={clsx("flex h-[84px] items-center justify-between gap-4 border-b", xray ? "border-[#7df9ff]/15" : "border-black/10")}>
            {xray ? (
              <span className={clsx("max-w-[66%] text-[15px] font-medium leading-snug md:text-[16.5px]", r.bad ? "text-[#ff9b80]" : "text-[#b5f8ff]")}>{r.bad ? <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#ff5a36] shadow-[0_0_14px_3px_#ff5a36]" /> : null}{r.plain}</span>
            ) : (
              <span className="font-mono text-[13px] text-[#4b4942]">{r.code}<span className="block text-[12px] text-[#6d6a60]">{r.qty}</span></span>
            )}
            <span className={clsx("font-mono text-[17px] font-semibold tabular-nums", xray ? (r.bad ? "text-[#ff9b80] [text-shadow:0_0_16px_#ff5a36]" : "text-[#b5f8ff]") : "text-[#2a2925]")}>{inr(r.v, false)}</span>
          </li>
        ))}
      </ul>
      <div className={clsx("flex h-[92px] items-end justify-between", xray ? "text-[#ff9b80]" : "text-[#2a2925]")}>
        <span className="pb-1 text-[16px] font-semibold">{xray ? "Of this, extra charges" : "TOTAL PAYABLE"}</span>
        <span className="font-mono text-[clamp(24px,6vw,34px)] font-bold tabular-nums">{inr(xray ? hidden : total, false)}</span>
      </div>
    </div>
  );
}
