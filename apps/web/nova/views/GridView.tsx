"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { motion } from "motion/react";
import { BatteryCharging, CurrencyInr, Leaf, Lightning, SunDim, TrendDown } from "@phosphor-icons/react";
import { factories, simulate, sourceInfo, type FactoryLite, type ScenarioKey, type SimResult, type SourceInfo } from "../api";
import { inr, MONTHS, num } from "../format";
import { DispatchChart } from "../DispatchChart";
import { DataTable, ErrorNote, Kpi, Loading, PageHero, Panel, ProvenanceList, Segmented, selectCls, Slider, Toggle } from "../ui";

const SCENARIOS: { key: ScenarioKey; label: string; blurb: string }[] = [
  { key: "grid_only", label: "Grid only", blurb: "No solar, no battery" },
  { key: "solar_only", label: "Solar only", blurb: "Solar first, surplus exported" },
  { key: "naive_battery", label: "Rule-based", blurb: "Charge from surplus, discharge on deficit" },
  { key: "optimized", label: "Optimised", blurb: "Linear programme over the whole day" },
];

export function GridView() {
  const initialFactory = useSearchParams().get("factory") ?? "";
  const kwpParam = Number(useSearchParams().get("kwp")) || null;
  const [kind, setKind] = useState<"demo_plant" | "factory">(initialFactory ? "factory" : "demo_plant");
  const [factoryId, setFactoryId] = useState(initialFactory);
  const [fixes, setFixes] = useState(false);
  const [list, setList] = useState<FactoryLite[]>([]);
  const [info, setInfo] = useState<SourceInfo | null>(null);
  const [solar, setSolar] = useState(60);
  const [battKwh, setBattKwh] = useState(120);
  const [battKw, setBattKw] = useState(40);
  const [month, setMonth] = useState(4);
  const [carbon, setCarbon] = useState(0.9);
  const [demand, setDemand] = useState(350);
  const [gridCharging, setGridCharging] = useState(true);
  const [res, setRes] = useState<SimResult | null>(null);
  const [view, setView] = useState<ScenarioKey>("optimized");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sizedFor = useRef<string>("");
  const sizedOnce = useRef(false);

  useEffect(() => {
    factories().then(setList).catch((e) => setErr(String(e.message ?? e)));
  }, []);

  useEffect(() => {
    if (kind === "factory" && !factoryId) return;
    let live = true;
    sourceInfo(kind, factoryId || undefined, fixes)
      .then((s) => {
        if (!live) return;
        setInfo(s);
        const key = `${kind}:${factoryId}`;
        if (sizedFor.current !== key) {
          sizedFor.current = key;
          setSolar(sizedOnce.current || !kwpParam ? s.suggested.solar_kwp : kwpParam);
          sizedOnce.current = true;
          setBattKwh(s.suggested.battery_kwh);
          setBattKw(s.suggested.battery_kw);
        }
      })
      .catch((e) => live && setErr(String(e.message ?? e)));
    return () => {
      live = false;
    };
  }, [kind, factoryId, fixes, kwpParam]);

  useEffect(() => {
    if (!info) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setBusy(true);
      simulate(
        {
          source: { type: kind, factory_id: factoryId || undefined, efficiency_fixes: fixes },
          solar_kwp: solar,
          battery_kwh: battKwh,
          battery_kw: battKw,
          month,
          carbon_shadow_inr_per_kg: carbon,
          demand_inr_per_kva_month: demand,
          grid_charging: gridCharging,
        },
        ctl.signal,
      )
        .then((r) => {
          setRes(r);
          setErr(null);
        })
        .catch((e) => {
          if (e.name !== "AbortError") setErr(String(e.message ?? e));
        })
        .finally(() => setBusy(false));
    }, 220);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [info, kind, factoryId, fixes, solar, battKwh, battKw, month, carbon, demand, gridCharging]);

  const solarMax = useMemo(() => Math.max(100, Math.round(((info?.suggested.solar_kwp ?? 60) * 4) / 10) * 10), [info]);
  const battMax = useMemo(() => Math.max(200, Math.round(((info?.suggested.battery_kwh ?? 120) * 4) / 10) * 10), [info]);
  const battKwMax = useMemo(() => Math.max(80, Math.round(((info?.suggested.battery_kw ?? 40) * 4) / 10) * 10), [info]);

  const shown = res?.scenarios[view];
  const costs = res ? SCENARIOS.map((s) => res.scenarios[s.key].metrics.total_cost_inr) : [];
  const bestCost = costs.length ? Math.min(...costs) : 0;
  const maxCost = costs.length ? Math.max(...costs) : 1;
  const bestKg = res ? Math.min(...SCENARIOS.map((s) => res.scenarios[s.key].metrics.kg_co2e)) : 0;

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero
        kicker="Microgrid optimiser"
        title="Solar, storage and grid,"
        accent="dispatched for cost and carbon."
        lede="Pick a plant, size the equipment and put a price on carbon. An exact linear programme plans the day in 15-minute steps and is scored against simpler controllers on identical inputs."
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 font-mono text-[11px] text-fg-dim">
          <span className={clsx("h-1.5 w-1.5 rounded-full", busy ? "bg-solar ns-pulse" : "bg-aurora")} />
          {busy ? "solving" : res ? "optimal · HiGHS" : "waiting"}
        </div>
      </PageHero>

      <div className="grid gap-5 px-5 md:px-8 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start" aria-label="Inputs">
          <Panel kicker="01 · Plant">
            <label htmlFor="src" className="sr-only">Load source</label>
            <select
              id="src"
              className={selectCls}
              value={kind === "demo_plant" ? "demo" : factoryId || ""}
              onChange={(e) => {
                if (e.target.value === "demo") {
                  setKind("demo_plant");
                  setFactoryId("");
                } else {
                  setKind("factory");
                  setFactoryId(e.target.value);
                }
              }}
            >
              <option value="demo">Demo plant · nine metered consumers</option>
              <option value="" disabled>
                Seeded factories
              </option>
              {list.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            {info ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-[12px] bg-white/[0.03] px-3 py-2">
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-faint">Daily use</div>
                  <div className="text-[17px] font-semibold tabular-nums text-fg">{num(info.daily_kwh)} kWh</div>
                </div>
                <div className="rounded-[12px] bg-white/[0.03] px-3 py-2">
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-faint">Peak</div>
                  <div className="text-[17px] font-semibold tabular-nums text-fg">{num(info.peak_kw)} kW</div>
                </div>
              </div>
            ) : null}
            {info?.notes[0] ? <p className="mt-2 text-[12px] leading-snug text-fg-faint">{info.notes[0]}</p> : null}
            {kind === "demo_plant" ? (
              <div className="mt-3">
                <Toggle checked={fixes} onChange={setFixes} label="Fix compressor leaks and idle running first" />
              </div>
            ) : null}
          </Panel>

          <Panel kicker="02 · Equipment">
            <Slider label="Solar array" value={solar} min={0} max={solarMax} step={5} onChange={setSolar} format={(v) => `${num(v)} kWp`} hint={info?.kind === "demo_plant" ? "The demo roof fits about 13 kWp; more needs a carport or ground mount." : undefined} />
            <Slider label="Battery energy" value={battKwh} min={0} max={battMax} step={10} onChange={setBattKwh} format={(v) => `${num(v)} kWh`} />
            <Slider label="Battery power" value={battKw} min={0} max={battKwMax} step={5} onChange={setBattKw} format={(v) => `${num(v)} kW`} />
            <Toggle checked={gridCharging} onChange={setGridCharging} label="Allow charging from the grid" />
          </Panel>

          <Panel kicker="03 · Objective">
            <Slider label="Price on carbon" value={carbon} min={0} max={10} step={0.1} onChange={setCarbon} format={(v) => `₹${v.toFixed(1)}/kg`} hint="A weight in the optimiser, not cash. ₹0.9/kg is about ₹900 a tonne, the indicative CCTS price." />
            <Slider label="Demand charge" value={demand} min={0} max={800} step={10} onChange={setDemand} format={(v) => `₹${num(v)}/kVA`} hint="Per month, on the highest 15-minute grid demand. Demo value." />
            <label htmlFor="month" className="text-[13px] text-fg-dim">Day modelled</label>
            <select id="month" className={clsx(selectCls, "mt-1")} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  A day in {m}
                </option>
              ))}
            </select>
          </Panel>
        </aside>

        <section aria-live="polite" className="min-w-0 space-y-5">
          {err ? <ErrorNote message={err} /> : null}
          {!res && !err ? <Loading label="Solving the day" /> : null}
          {res && shown ? (
            <div className={clsx("space-y-5 transition-opacity", busy && "opacity-70")}>
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                <Kpi tone="aurora" icon={<CurrencyInr size={16} weight="bold" />} label="Saved per day" value={inr(res.deltas.cost_saved_per_day_inr, false)} note={`vs grid only · ${inr(res.indicative_annual.cost_saved_inr)} a year`} />
                <Kpi tone="solar" icon={<Leaf size={16} weight="bold" />} label="CO₂e avoided per day" value={`${num(res.deltas.kg_co2e_avoided_per_day)} kg`} note={`${num(res.indicative_annual.tco2e_avoided, 1)} t a year, indicative`} delay={0.05} />
                <Kpi tone="battery" icon={<TrendDown size={16} weight="bold" />} label="Peak grid demand" value={`${num(res.scenarios.optimized.metrics.peak_grid_kw)} kW`} note={`${num(res.deltas.peak_reduction_pct)}% below grid only`} delay={0.1} />
                <Kpi tone="grid" icon={<Lightning size={16} weight="bold" />} label="Optimiser vs rule-based" value={inr(res.deltas.optimizer_vs_naive_cost_inr, false)} note="per day, same equipment" delay={0.15} />
              </div>

              <Panel
                kicker="Dispatch"
                title="One day, 96 decisions"
                sub={`${res.source.name}. Solar yields ${res.solar_yield_kwh_per_kwp_day.toFixed(1)} kWh per kWp on this day.`}
                right={<Segmented label="Controller" value={view} onChange={setView} options={SCENARIOS.map((s) => ({ value: s.key, label: s.label, title: s.blurb }))} />}
              >
                <DispatchChart load={res.inputs.load_kw} series={shown.series} price={res.inputs.price_inr_per_kwh} batteryKwh={battKwh} />
              </Panel>

              <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <Panel kicker="Scorecard" title="Four controllers, one day" sub="Same load, same prices, same battery. Cash cost includes the demand charge, battery wear and export income.">
                  <div className="space-y-2.5">
                    {SCENARIOS.map((s, k) => {
                      const m = res.scenarios[s.key].metrics;
                      const w = maxCost > 0 ? (m.total_cost_inr / maxCost) * 100 : 0;
                      const best = m.total_cost_inr === bestCost;
                      return (
                        <button key={s.key} type="button" onClick={() => setView(s.key)} className={clsx("group block w-full rounded-[14px] border px-3.5 py-2.5 text-left transition-colors", view === s.key ? "border-aurora/40 bg-aurora/[0.06]" : "border-white/[0.06] hover:border-white/15")}>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[13.5px] font-medium text-fg">
                              {s.label}
                              {best ? <span className="ml-2 rounded-full bg-aurora/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-aurora">lowest cost</span> : null}
                            </span>
                            <span className="font-mono text-[13px] tabular-nums text-fg">{inr(m.total_cost_inr, false)}</span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ duration: 0.8, delay: k * 0.06, ease: [0.2, 0, 0, 1] }} className={clsx("h-full rounded-full", best ? "bg-gradient-to-r from-[#7ff2cc] to-aurora" : "bg-white/25")} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Panel>

                <Panel kicker="Detail" title="By the numbers">
                  <DataTable head={["Controller", "Grid kWh", "Peak kW", "kg CO₂e", "Solar kWh"]}>
                    {SCENARIOS.map((s) => {
                      const m = res.scenarios[s.key].metrics;
                      return (
                        <tr key={s.key} className={clsx(s.key === view && "bg-white/[0.03]")}>
                          <td className="text-fg">{s.label}</td>
                          <td className="text-fg-dim">{num(m.grid_kwh)}</td>
                          <td className="text-fg-dim">{num(m.peak_grid_kw, 1)}</td>
                          <td className={m.kg_co2e === bestKg ? "font-semibold text-aurora" : "text-fg-dim"}>{num(m.kg_co2e)}</td>
                          <td className="text-fg-dim">{num(m.solar_to_site_kwh)}</td>
                        </tr>
                      );
                    })}
                  </DataTable>
                  <p className="mt-3 text-[12px] leading-relaxed text-fg-faint">
                    A rule-based battery can cost more than none: it adds wear and does nothing about the demand peak. Energy a battery ends the day short of is charged at the cheapest tariff, so no controller wins by draining it.
                  </p>
                </Panel>
              </div>

              {res.source.breakdown ? (
                <Panel kicker="Demand side first" title="Where the plant's energy goes" sub="From the plant's metered consumers. Fixing leaks and idle running shrinks the system the microgrid has to serve.">
                  <EnergyStack b={res.source.breakdown} />
                  <p className="mt-3 text-[12.5px] text-fg-faint">
                    See the full flow on the{" "}
                    <Link href="/energy" className="text-aurora underline-offset-4 hover:underline">
                      plant energy
                    </Link>{" "}
                    page.
                  </p>
                </Panel>
              ) : null}

              <Panel kicker="Provenance" title="What is modelled and what is not">
                <ProvenanceList items={res.provenance} />
              </Panel>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function EnergyStack({ b }: { b: NonNullable<SimResult["source"]["breakdown"]> }) {
  const parts = [
    { label: "Productive work", v: b.productive_kwh, color: "#3ee6b0", icon: <SunDim size={14} /> },
    { label: "Idle running", v: b.idle_kwh, color: "#f5b942", icon: <BatteryCharging size={14} /> },
    { label: "Leaks off shift", v: b.off_hour_kwh, color: "#ff7a5c", icon: <Lightning size={14} /> },
  ];
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full">
        {parts.map((p, k) => (
          <motion.div key={p.label} initial={{ width: 0 }} animate={{ width: `${(p.v / b.total_kwh) * 100}%` }} transition={{ duration: 0.9, delay: k * 0.08 }} style={{ background: p.color }} title={`${p.label}: ${num(p.v)} kWh`} />
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {parts.map((p) => (
          <div key={p.label} className="rounded-[12px] bg-white/[0.03] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[12px] text-fg-dim">
              <i className="h-2 w-2 rounded-full" style={{ background: p.color }} /> {p.label}
            </div>
            <div className="mt-1 text-[20px] font-semibold tabular-nums text-fg">{num(p.v)} kWh</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] text-fg-dim">
        <span className="font-semibold text-carbon">{(b.no_work_share * 100).toFixed(1)}%</span> of the day&apos;s {num(b.total_kwh)} kWh does no work.
      </p>
    </div>
  );
}
