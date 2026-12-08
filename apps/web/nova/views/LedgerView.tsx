"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, DownloadSimple, Factory, Fire, Lightning, SolarPanel, Target } from "@phosphor-icons/react";
import { factories, ledger, type FactoryLite, type Ledger } from "../api";
import { inr, num, pct } from "../format";
import { ScopeBars } from "../ScopeBars";
import { DataTable, ErrorNote, Kpi, Loading, PageHero, Panel, selectCls } from "../ui";

function toCsv(l: Ledger): string {
  const lines = ["month,scope1_tco2e,scope2_tco2e", ...l.monthly.map((m) => `${m.month},${m.scope1_tco2e},${m.scope2_tco2e}`)];
  lines.push("", "fuel,scope,tco2e,emission_factor,source", ...l.fuels.map((f) => `${f.fuel},${f.scope},${f.tco2e},${f.emission_factor},"${f.source.replace(/"/g, "'")}"`));
  return lines.join("\n");
}

export function LedgerView() {
  const [list, setList] = useState<FactoryLite[]>([]);
  const [id, setId] = useState("");
  const [data, setData] = useState<Ledger | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    factories()
      .then((f) => {
        setList(f);
        const want = new URLSearchParams(window.location.search).get("factory");
        setId(want && f.some((x) => x.id === want) ? want : (f[0]?.id ?? ""));
      })
      .catch((e) => setErr(String(e.message ?? e)));
  }, []);

  useEffect(() => {
    if (!id) return;
    let live = true;
    ledger(id)
      .then((d) => {
        if (!live) return;
        setData(d);
        setErr(null);
      })
      .catch((e) => live && setErr(String(e.message ?? e)));
    return () => {
      live = false;
    };
  }, [id]);

  const download = () => {
    if (!data) return;
    const url = URL.createObjectURL(new Blob([toCsv(data)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `noonshift-ledger-${data.factory.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const current = data && data.factory.id === id ? data : null;
  const fuelMax = current ? Math.max(1, ...current.fuels.map((f) => f.tco2e)) : 1;

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero
        kicker="Carbon ledger · Scope 1 and 2"
        title="Every tonne,"
        accent="traced to the fuel."
        lede="Quantity times a cited emission factor, month by month. The ledger also shows how much of the footprint a site microgrid can reach, and how much it cannot."
      >
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="fac" className="sr-only">Factory</label>
          <select id="fac" value={id} onChange={(e) => setId(e.target.value)} className={`${selectCls} min-w-[260px] max-w-[340px]`}>
            {list.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={download} disabled={!current} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[13px] text-fg transition-colors hover:bg-white/[0.06] disabled:opacity-40">
            <DownloadSimple size={15} /> CSV
          </button>
        </div>
      </PageHero>

      <div className="space-y-5 px-5 md:px-8">
        {err ? <ErrorNote message={err} /> : null}
        {!current && !err ? <Loading label="Reading the ledger" /> : null}

        {current ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi tone="plain" icon={<Factory size={16} weight="bold" />} label={`Total, ${current.period_months} months`} value={`${num(current.totals.total_tco2e)} t`} note="CO₂e, Scope 1 + 2" />
              <Kpi tone="carbon" icon={<Fire size={16} weight="bold" />} label="Scope 1" value={`${num(current.totals.scope1_tco2e)} t`} note="fuels burned on site" delay={0.05} />
              <Kpi tone="battery" icon={<Lightning size={16} weight="bold" />} label="Scope 2" value={`${num(current.totals.scope2_tco2e)} t`} note={`${pct(current.totals.scope2_share)} of the total`} delay={0.1} />
              <Kpi tone="solar" icon={<Target size={16} weight="bold" />} label="Intensity" value={current.totals.kgco2e_per_tonne_output ? `${num(current.totals.kgco2e_per_tonne_output)} kg` : "n/a"} note="CO₂e per tonne of output" delay={0.15} />
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              <Panel kicker="Timeline" title="Month by month">
                <ScopeBars monthly={current.monthly} />
              </Panel>
              <Panel kicker="Sources" title="By fuel" sub="Hover a row for the factor's source. Factors are per canonical unit (kWh, SCM, tonne, litre).">
                <DataTable head={["Fuel", "Scope", "tCO₂e", "Factor"]}>
                  {current.fuels.map((f) => (
                    <tr key={f.fuel} title={f.source}>
                      <td className="text-fg">
                        <div className="capitalize">{f.fuel.replace(/_/g, " ")}</div>
                        <div className="mt-1 h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-white/[0.06]">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${(f.tco2e / fuelMax) * 100}%` }} transition={{ duration: 0.8 }} className={f.scope === 2 ? "h-full bg-battery" : "h-full bg-carbon"} />
                        </div>
                      </td>
                      <td className="text-fg-dim">{f.scope}</td>
                      <td className="text-fg">{num(f.tco2e, 1)}</td>
                      <td className="font-mono text-[12px] text-fg-dim">{f.emission_factor}</td>
                    </tr>
                  ))}
                </DataTable>
              </Panel>
            </div>

            {current.microgrid ? (
              <Panel
                kicker="Supply-side lever"
                title="What a site microgrid changes"
                right={
                  <Link href={`/grid?factory=${encodeURIComponent(current.factory.id)}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-[13px] font-medium text-ink transition-colors hover:bg-white">
                    Open in the optimiser <ArrowRight size={14} />
                  </Link>
                }
              >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Kpi tone="solar" icon={<SolarPanel size={16} weight="bold" />} label="Equipment" value={`${num(current.microgrid.sizing.solar_kwp)} kWp`} note={`${num(current.microgrid.sizing.battery_kwh)} kWh battery`} />
                  <Kpi tone="aurora" label="Scope 2 avoided" value={`${num(current.microgrid.tco2e_avoided_per_year, 1)} t/yr`} />
                  <Kpi tone="battery" label="Scope 2 after" value={`${num(current.microgrid.scope2_after_tco2e_per_year, 1)} t/yr`} />
                  <Kpi tone="plain" label="Cost saved" value={inr(current.microgrid.cost_saved_inr_per_year)} note="per year, indicative" />
                </div>
                <p className="mt-4 max-w-4xl text-[13px] leading-relaxed text-fg-dim">
                  {current.totals.scope2_share < 0.25
                    ? `Scope 2 is only ${pct(current.totals.scope2_share)} of this plant's footprint, so solar and storage reach a small part of it. The larger lever is the fuel in Scope 1: heat recovery, fuel switching or electrifying thermal loads. `
                    : "Scope 2 is a large share here, so decarbonising electricity is a meaningful lever. "}
                  {current.microgrid.basis}.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href="/hotspots" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[13px] text-fg hover:bg-white/[0.06]">
                    Find the Scope 1 hotspots <ArrowRight size={14} />
                  </Link>
                  <Link href="/plan" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[13px] text-fg hover:bg-white/[0.06]">
                    Costed action plan <ArrowRight size={14} />
                  </Link>
                </div>
              </Panel>
            ) : null}

            <Panel kicker="Method" title="How these numbers are made">
              <ul className="grid gap-2 text-[13px] leading-relaxed text-fg-dim md:grid-cols-3">
                <li className="rounded-[12px] bg-white/[0.02] px-3 py-2.5">
                  {current.factory.data_source === "synthetic" ? "This factory's records are synthetic." : "This factory's records are self-reported."} Emission factors are cited: CEA v19.0 for the grid, IPCC 2006 for fuels.
                </li>
                <li className="rounded-[12px] bg-white/[0.02] px-3 py-2.5">{current.method}</li>
                <li className="rounded-[12px] bg-white/[0.02] px-3 py-2.5">The microgrid figure is modelled from a seasonal sample of days, not metered.</li>
              </ul>
            </Panel>
          </>
        ) : null}
      </div>
    </div>
  );
}
