"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { motion } from "motion/react";
import { ArrowRight, Receipt, Scan, UploadSimple } from "@phosphor-icons/react";
import { simulate } from "@/nova/api";
import { inr, num } from "@/nova/format";
import { ErrorNote, PageHero, Panel, ProvenanceList, Slider } from "@/nova/ui";

type Bill = { units: number; rate: number; demand: number };
type Option = { key: string; label: string; kwp: number; kwh: number; saved: number; tonnes: number; capex: number; years: number };

const numIn = (s: string) => Number(s.replace(/,/g, ""));
/** The last number on the first line that mentions any of the words. */
function field(text: string, re: RegExp): number | null {
  for (const line of text.split("\n")) {
    if (!re.test(line)) continue;
    const m = line.match(/\d[\d,]*\.?\d*/g);
    if (m) return numIn(m[m.length - 1]);
  }
  return null;
}
export function readBill(text: string): Partial<Bill> {
  const out: Partial<Bill> = {};
  const units = field(text, /units? consumed|consumption|total units|\bkwh\b/i);
  const rate = field(text, /energy (rate|charge).*(unit|kwh)|rate per unit/i);
  const demand = field(text, /demand (rate|charge)/i);
  if (units && units >= 100 && units < 5e6) out.units = units;
  if (rate && rate >= 1 && rate <= 30) out.rate = rate;
  if (demand && demand >= 20 && demand <= 2000) out.demand = demand;
  return out;
}

function sampleBill(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 1060;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbfaf5";
  g.fillRect(0, 0, 900, 1060);
  g.fillStyle = "#17332b";
  g.fillRect(0, 0, 900, 120);
  g.fillStyle = "#fff";
  g.font = "700 40px Arial";
  g.fillText("SAMPLE ELECTRICITY BILL", 50, 75);
  g.fillStyle = "#222";
  g.font = "30px Arial";
  const rows = [["Consumer", "Example Engineering Works"], ["Billing month", "November"], ["Category", "LTMD"], ["Units consumed", "18,640"], ["Energy charge per unit", "7.50"], ["Demand charge per kVA", "350"], ["Amount payable", "1,63,400"]];
  rows.forEach(([a, b], i) => {
    const y = 210 + i * 104;
    g.textAlign = "left";
    g.fillText(a, 50, y);
    g.textAlign = "right";
    g.font = "700 32px Arial";
    g.fillText(b, 850, y);
    g.font = "30px Arial";
    g.fillStyle = "#d8d5c8";
    g.fillRect(50, y + 32, 800, 2);
    g.fillStyle = "#222";
  });
  g.textAlign = "left";
  g.font = "24px Arial";
  g.fillStyle = "#777";
  g.fillText("Made-up bill for demonstration", 50, 1010);
  return c;
}

const SHAPES = [
  { key: "s", label: "Small solar", sun: 0.5, bat: 0 },
  { key: "m", label: "Medium solar", sun: 1, bat: 0 },
  { key: "l", label: "Large solar", sun: 1.8, bat: 0 },
  { key: "mb", label: "Medium + battery", sun: 1, bat: 0.6 },
  { key: "lb", label: "Large + battery", sun: 1.8, bat: 1 },
];

export function BillPlan() {
  const [img, setImg] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "reading" | "read" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [found, setFound] = useState<(keyof Bill)[]>([]);
  const [bill, setBill] = useState<Bill>({ units: 18640, rate: 7.5, demand: 350 });
  const [pvCost, setPvCost] = useState(45000);
  const [batCost, setBatCost] = useState(20000);
  const [raw, setRaw] = useState<{ key: string; label: string; kwp: number; kwh: number; saved: number; tonnes: number }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const read = async (src: Blob | HTMLCanvasElement) => {
    setImg(src instanceof Blob ? URL.createObjectURL(src) : src.toDataURL("image/png"));
    setState("reading");
    setProgress(0);
    setFound([]);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, { logger: (m: { status: string; progress: number }) => m.status === "recognizing text" && setProgress(m.progress) });
      const { data } = await worker.recognize(src);
      await worker.terminate();
      const got = readBill(data.text);
      setFound(Object.keys(got) as (keyof Bill)[]);
      setBill((b) => ({ ...b, ...got }));
      setState(Object.keys(got).length ? "read" : "failed");
    } catch {
      setState("failed");
    }
  };

  useEffect(() => {
    if (!(bill.units >= 100) || !(bill.rate >= 1) || !(bill.demand >= 0)) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      const daily = bill.units / 25;
      const baseKwp = Math.max(1, (0.3 * daily) / 5);
      const baseKwh = 0.12 * daily;
      try {
        const out = await Promise.all(
          SHAPES.map(async (s) => {
            const kwp = Math.round(baseKwp * s.sun);
            const kwh = Math.round(baseKwh * s.bat);
            const seasons = await Promise.all(
              [1, 4, 7, 10].map((month) =>
                simulate({ source: { type: "custom", daily_kwh: daily }, solar_kwp: kwp, battery_kwh: kwh, battery_kw: kwh / 3, month, carbon_shadow_inr_per_kg: 0.9, demand_inr_per_kva_month: bill.demand, grid_charging: true, tariff: [{ start_h: 0, end_h: 24, price: bill.rate }] }, ctl.signal),
              ),
            );
            const avg = (f: (r: (typeof seasons)[number]) => number) => seasons.reduce((a, r) => a + f(r), 0) / seasons.length;
            return { key: s.key, label: s.label, kwp, kwh, saved: avg((r) => r.indicative_annual.cost_saved_inr), tonnes: avg((r) => r.indicative_annual.tco2e_avoided) };
          }),
        );
        setRaw(out);
        setErr(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setErr(String((e as Error).message));
      } finally {
        if (!ctl.signal.aborted) setBusy(false);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [bill]);

  const options: Option[] = (raw ?? []).map((o) => {
    const capex = o.kwp * pvCost + o.kwh * batCost;
    return { ...o, capex, years: o.saved > 0 ? capex / o.saved : Infinity };
  });
  // best by ten-year gain, so a tiny quick-payback system does not always win
  const gain = (o: Option) => o.saved * 10 - o.capex;
  const best = options.length ? options.reduce((a, b) => (gain(b) > gain(a) ? b : a)) : null;
  const sel = options.find((o) => o.key === pick) ?? best;
  const maxGain = Math.max(1, ...options.map((o) => Math.abs(gain(o))));

  const input = (k: keyof Bill, label: string, unit: string) => (
    <label className="block">
      <span className="flex justify-between text-[13px] text-fg-dim">{label}{found.includes(k) ? <span className="text-aurora">read from bill</span> : null}</span>
      <span className="mt-1.5 flex items-center rounded-[12px] border border-white/10 bg-black/30 px-3 focus-within:border-aurora/60">
        <input type="number" min={0} value={Number.isFinite(bill[k]) ? bill[k] : ""} onChange={(e) => setBill((b) => ({ ...b, [k]: e.target.value === "" ? NaN : Number(e.target.value) }))} className="h-11 w-full min-w-0 bg-transparent text-[16px] tabular-nums text-fg outline-none" />
        <span className="shrink-0 text-[12.5px] text-fg-faint">{unit}</span>
      </span>
    </label>
  );

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero kicker="Bill to plan" title="Show us one bill." accent="Get a clean power plan." lede="Photograph your electricity bill. Noonshift reads it in your browser, tests five solar and battery systems on your usage, and shows which one pays back." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-5 md:px-8 xl:grid-cols-[400px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Your bill">
            <div className={clsx("relative mx-auto mb-4 grid aspect-[900/1060] max-h-[380px] w-full place-items-center overflow-hidden rounded-[14px]", img ? "bg-black/40" : "border border-dashed border-white/20")}>
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="The bill being read" className="h-full w-full object-contain" />
              ) : (
                <div className="px-8 text-center text-fg-dim"><Receipt size={44} className="mx-auto mb-3 text-solar" /><p className="text-[14px]">A clear, flat photo works best.</p></div>
              )}
              {state === "reading" ? <motion.div aria-hidden className="absolute inset-x-0 h-20 border-b-2 border-aurora bg-gradient-to-b from-transparent to-aurora/25" initial={{ top: "-20%" }} animate={{ top: "100%" }} transition={{ duration: 1.7, repeat: Infinity, ease: "linear" }} /> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={file} type="file" accept="image/*" className="sr-only" aria-label="Upload a bill photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ""; }} />
              <button type="button" disabled={state === "reading"} onClick={() => file.current?.click()} className="inline-flex h-11 items-center gap-2 rounded-full bg-aurora px-5 text-[14px] font-semibold text-ink disabled:opacity-50"><UploadSimple size={17} weight="bold" /> Add a bill</button>
              <button type="button" disabled={state === "reading"} onClick={() => void read(sampleBill())} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[14px] text-fg hover:bg-white/5 disabled:opacity-50"><Scan size={17} /> Try a sample</button>
            </div>
            <p role="status" className="mt-3 text-[13px] leading-relaxed text-fg-dim">
              {state === "reading" ? `Reading… ${Math.round(progress * 100)}%` : state === "read" ? `Found ${found.length} of 3 numbers. Check them below.` : state === "failed" ? "Could not read the numbers. Type them in below instead." : "The photo stays on your device."}
            </p>
            <div className="mt-5 space-y-4">
              {input("units", "Units used in the month", "kWh")}
              {input("rate", "Energy charge", "₹ a unit")}
              {input("demand", "Demand charge", "₹ a kVA")}
            </div>
          </Panel>
          <Panel title="Equipment prices" sub="Put in your own quotes.">
            <Slider label="Solar" value={pvCost} min={30000} max={80000} step={1000} onChange={setPvCost} format={(v) => `${inr(v)} a kWp`} />
            <Slider label="Battery" value={batCost} min={8000} max={40000} step={500} onChange={setBatCost} format={(v) => `${inr(v)} a kWh`} />
          </Panel>
        </div>

        <div className="min-w-0 space-y-5" aria-busy={busy}>
          {err ? <ErrorNote message={err} /> : null}
          {sel ? (
            <>
              <section className={clsx("ns-card overflow-hidden p-6 transition-opacity md:p-9", busy && "opacity-60")}>
                <div aria-hidden className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(245,185,66,.5),transparent_68%)]" />
                <p className="relative text-[15px] text-fg-dim">{sel.key === best?.key ? "Our pick" : "You picked"}: {num(sel.kwp)} kWp of solar{sel.kwh ? ` and a ${num(sel.kwh)} kWh battery` : ", no battery"}</p>
                <motion.p key={sel.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative mt-3 text-[clamp(44px,7vw,92px)] font-semibold leading-none tracking-[-0.045em] text-grad-solar" data-testid="bill-saving">{inr(sel.saved)}</motion.p>
                <p className="relative mt-2 text-[17px] text-fg">estimated saving, every year</p>
                <dl className="relative mt-8 grid gap-6 sm:grid-cols-3">
                  {[["Pays back in", Number.isFinite(sel.years) ? `${sel.years.toFixed(1)} years` : "never"], ["You invest", inr(sel.capex)], ["Carbon avoided", `${num(sel.tonnes)} t a year`]].map(([l, v]) => (
                    <div key={l}><dt className="text-[13px] text-fg-dim">{l}</dt><dd className="mt-1 text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-fg">{v}</dd></div>
                  ))}
                </dl>
              </section>

              <Panel title="Five systems, tested on your usage" sub="Bars show what you are ahead by after ten years, before finance and upkeep.">
                <div className="space-y-2">
                  {options.map((o) => {
                    const g = gain(o);
                    return (
                      <button key={o.key} type="button" aria-pressed={o.key === sel.key} onClick={() => setPick(o.key)} className={clsx("block w-full rounded-[14px] border px-4 py-3 text-left transition-colors", o.key === sel.key ? "border-aurora/45 bg-aurora/[0.06]" : "border-white/[0.07] hover:border-white/20")}>
                        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <span className="text-[14.5px] font-medium text-fg">{o.label} <span className="font-normal text-fg-faint">{o.kwp} kWp{o.kwh ? `, ${o.kwh} kWh` : ""}</span></span>
                          <span className="text-[13px] tabular-nums text-fg-dim">{Number.isFinite(o.years) ? `${o.years.toFixed(1)} yr payback · ` : ""}<strong className="font-semibold text-fg">{inr(g)}</strong></span>
                        </span>
                        <span className="mt-2.5 block h-2 rounded-r-[4px]" style={{ width: `${Math.max(1, (Math.abs(g) / maxGain) * 100)}%`, background: g < 0 ? "#ff7a5c" : o.key === best?.key ? "#3ee6b0" : "rgba(230,239,235,.28)" }} />
                      </button>
                    );
                  })}
                </div>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-medium text-aurora">
                  <Link href="/noon" className="inline-flex items-center gap-2 hover:underline">Save more by shifting jobs <ArrowRight size={14} /></Link>
                  <Link href="/growth" className="inline-flex items-center gap-2 hover:underline">See if it fits your roof <ArrowRight size={14} /></Link>
                </div>
              </Panel>
            </>
          ) : !err ? <div className="ns-card h-80 animate-pulse" aria-label="Testing systems" /> : null}
          <Panel title="What is real here">
            <ProvenanceList items={[
              { input: "Your usage", kind: "observed", basis: "Read from your bill, or the sample until you add one. Spread over 25 working days." },
              { input: "Savings", kind: "calculated", basis: "Noonshift's day-ahead optimiser, run on one day in each of four seasons for every system, times 300 working days." },
              { input: "Daily pattern", kind: "simulated", basis: "A two-shift template, because a bill does not say when power was used." },
              { input: "Prices", kind: "simulated", basis: "Starting values for equipment. No subsidy, loan, tax or maintenance included." },
            ]} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
