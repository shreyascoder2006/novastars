"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowRight, Buildings, CurrencyInr, Leaf, Lightning, LockKey, SolarPanel } from "@phosphor-icons/react";
import { api, cityOverview, type CityOverview, type ClusterRow } from "../api";
import { inr, num, pct } from "../format";
import { DataTable, ErrorNote, Kpi, Loading, PageHero, Panel, Slider } from "../ui";

const CityMap = dynamic(() => import("../CityMap"), {
  ssr: false,
  loading: () => <div className="grid h-[600px] place-items-center rounded-[16px] bg-black/20 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-faint">Loading the map</div>,
});

type Fac = { id: string; name: string; sector: string };

export function CityView() {
  const [solarShare, setSolarShare] = useState(0.3);
  const [battShare, setBattShare] = useState(0.12);
  const [data, setData] = useState<CityOverview | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [facs, setFacs] = useState<Fac[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setBusy(true);
      cityOverview(solarShare, battShare)
        .then((d) => {
          setData(d);
          setErr(null);
          setSel((s) => s ?? d.clusters.find((c) => !c.suppressed)?.id ?? null);
        })
        .catch((e) => setErr(String(e.message ?? e)))
        .finally(() => setBusy(false));
    }, 280);
    return () => clearTimeout(t);
  }, [solarShare, battShare]);

  useEffect(() => {
    if (!sel) return;
    let live = true;
    api<Fac[]>(`/api/clusters/${encodeURIComponent(sel)}/factories`)
      .then((f) => live && setFacs(f))
      .catch(() => live && setFacs([]));
    return () => {
      live = false;
    };
  }, [sel]);

  const cluster: ClusterRow | undefined = data?.clusters.find((c) => c.id === sel);
  const share = data && data.totals.tco2e ? data.totals.scope2_tco2e / data.totals.tco2e : 0;

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero
        kicker="Smart city · Gujarat industrial clusters"
        title="Clusters as districts,"
        accent="each with a shared microgrid."
        lede="Where the carbon is, how much of it is electricity, and what one shared solar and battery plant per cluster could do about it. Clusters with too few factories are shown without numbers."
      />

      <div className="space-y-5 px-5 md:px-8">
        {err ? <ErrorNote message={err} /> : null}
        {!data && !err ? <Loading label="Optimising nine clusters" /> : null}

        {data ? (
          <div className={clsx("space-y-5 transition-opacity", busy && "opacity-70")}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi tone="plain" icon={<Buildings size={16} weight="bold" />} label={`Emissions, ${data.period_months} months`} value={`${num(data.totals.tco2e)} t`} note={`${data.totals.factories} factories in ${data.clusters.length} clusters`} />
              <Kpi tone="battery" icon={<Lightning size={16} weight="bold" />} label="Scope 2 share" value={pct(share)} note="the part electricity measures can reach" delay={0.05} />
              <Kpi tone="aurora" icon={<Leaf size={16} weight="bold" />} label="Microgrid potential" value={`${num(data.totals.microgrid_tco2e_avoided_per_year)} t/yr`} note="CO₂e avoided, modelled" delay={0.1} />
              <Kpi tone="solar" icon={<CurrencyInr size={16} weight="bold" />} label="Bill saving potential" value={inr(data.totals.microgrid_cost_saved_inr_per_year)} note="per year, indicative" delay={0.15} />
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)]">
              <Panel
                kicker="Map"
                title="Where the carbon is"
                sub="Circle area is total emissions. Colour runs from coral (mostly fuel) to blue (mostly electricity). Dashed circles are withheld."
                className="overflow-hidden"
              >
                <CityMap clusters={data.clusters} selected={sel} onSelect={setSel} />
              </Panel>

              <div className="space-y-5">
                <Panel kicker="Shared plant sizing" title="Size every cluster at once">
                  <Slider label="Solar share of electricity" value={solarShare} min={0} max={0.8} step={0.05} onChange={setSolarShare} format={(v) => pct(v)} />
                  <Slider label="Battery, share of daily use" value={battShare} min={0} max={0.5} step={0.02} onChange={setBattShare} format={(v) => pct(v)} />
                </Panel>

                {cluster && !cluster.suppressed ? (
                  <Panel kicker={`${cluster.district} district`} title={cluster.name} sub={`${cluster.dominant_sectors} · ${cluster.factory_count} factories`}>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Mini label="Emissions" value={`${num(cluster.total_tco2e ?? 0)} t`} note={`Scope 2 ${pct(cluster.scope2_share ?? 0)}`} />
                      <Mini label="Electricity" value={`${num(cluster.electricity_mwh ?? 0)} MWh`} note="per year" />
                      {cluster.microgrid ? (
                        <>
                          <Mini label="Shared plant" value={`${num(cluster.microgrid.solar_kwp)} kWp`} note={`${num(cluster.microgrid.battery_kwh)} kWh · ${num(cluster.microgrid.battery_kw)} kW`} icon={<SolarPanel size={13} className="text-solar" />} />
                          <Mini label="Avoided" value={`${num(cluster.microgrid.tco2e_avoided_per_year, 1)} t/yr`} note={`${pct(cluster.microgrid.share_of_scope2_avoided)} of Scope 2 · peak −${num(cluster.microgrid.peak_reduction_pct)}%`} tone="text-aurora" />
                        </>
                      ) : null}
                    </div>
                    <div className="mt-4">
                      <div className="ns-kicker mb-2">Factories</div>
                      <ul className="max-h-[188px] space-y-1 overflow-auto pr-1">
                        {facs.slice(0, 40).map((f) => (
                          <li key={f.id} className="flex items-center justify-between gap-2 rounded-[10px] px-2 py-1.5 text-[13px] hover:bg-white/[0.04]">
                            <span className="truncate text-fg">{f.name}</span>
                            <span className="flex shrink-0 gap-2 font-mono text-[11px]">
                              <Link className="text-fg-dim hover:text-aurora" href={`/ledger?factory=${encodeURIComponent(f.id)}`}>ledger</Link>
                              <Link className="text-fg-dim hover:text-aurora" href={`/grid?factory=${encodeURIComponent(f.id)}`}>optimise</Link>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Panel>
                ) : cluster ? (
                  <Panel kicker="Privacy floor" title={cluster.name}>
                    <div className="flex items-start gap-3 text-[13px] text-fg-dim">
                      <LockKey size={18} className="mt-0.5 shrink-0 text-solar" />
                      Fewer than {data.min_cell} factories, so numbers are withheld to protect individual plants.
                    </div>
                  </Panel>
                ) : null}
              </div>
            </div>

            <Panel
              kicker="All clusters"
              title="District table"
              right={
                <Link href="/regulator" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[13px] text-fg hover:bg-white/[0.06]">
                  Regulator rollup <ArrowRight size={14} />
                </Link>
              }
            >
              <DataTable head={["Cluster", "Factories", "tCO₂e", "Scope 2", "MWh/yr", "Avoided t/yr", "Saved / yr"]}>
                {data.clusters.map((c) => (
                  <tr key={c.id} onClick={() => setSel(c.id)} className={clsx("cursor-pointer transition-colors hover:bg-white/[0.03]", c.id === sel && "bg-aurora/[0.06]")}>
                    <td className="text-fg">{c.name}</td>
                    <td className="text-fg-dim">{c.factory_count}</td>
                    <td className="text-fg">{c.suppressed ? <span className="text-fg-faint">withheld</span> : num(c.total_tco2e ?? 0)}</td>
                    <td className="text-fg-dim">{c.suppressed ? "" : pct(c.scope2_share ?? 0)}</td>
                    <td className="text-fg-dim">{c.suppressed ? "" : num(c.electricity_mwh ?? 0)}</td>
                    <td className="text-aurora">{c.microgrid ? num(c.microgrid.tco2e_avoided_per_year, 1) : ""}</td>
                    <td className="text-fg-dim">{c.microgrid ? inr(c.microgrid.cost_saved_inr_per_year) : ""}</td>
                  </tr>
                ))}
              </DataTable>
              <ul className="mt-4 grid gap-2 text-[12.5px] leading-relaxed text-fg-faint md:grid-cols-2">
                {data.notes.map((n) => (
                  <li key={n} className="rounded-[10px] bg-white/[0.02] px-3 py-2">{n}</li>
                ))}
              </ul>
            </Panel>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Mini({ label, value, note, tone, icon }: { label: string; value: string; note?: string; tone?: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-[12px] bg-white/[0.03] px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11.5px] text-fg-faint">{icon}{label}</div>
      <div className={clsx("mt-0.5 text-[18px] font-semibold tabular-nums", tone ?? "text-fg")}>{value}</div>
      {note ? <div className="text-[11.5px] text-fg-faint">{note}</div> : null}
    </div>
  );
}
