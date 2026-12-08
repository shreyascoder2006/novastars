"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, Moon, Pause, Play, Sun, WarningCircle, Waves } from "@phosphor-icons/react";
import { cityOverview, clusterWave, type ClusterRow, type WaveData } from "@/nova/api";
import { CITIES, STEPS, TARIFF, clearSky, clock as hhmm, type Category } from "@/lib/noon/model";
import { buildPlan, type Mode } from "@/lib/noon/wave";
import { inr, num } from "@/nova/format";
import { ErrorNote, PageHero, Panel, ProvenanceList, Segmented, Slider, selectCls } from "@/nova/ui";

const WaveScene = dynamic(() => import("./WaveScene").then((m) => m.WaveScene), { ssr: false });

const MODES: { key: Mode; label: string; blurb: string; icon: typeof Sun }[] = [
  { key: "habit", label: "Old habit", blurb: "Heavy jobs start in the evening", icon: Moon },
  { key: "rush", label: "Everyone rushes", blurb: "All of them jump to 11:00 at once", icon: WarningCircle },
  { key: "wave", label: "Noon Wave", blurb: "Noonshift gives each a turn in the sun", icon: Waves },
];

export function NoonWave() {
  const [clusters, setClusters] = useState<ClusterRow[]>([]);
  const [id, setId] = useState("morbi");
  const [data, setData] = useState<WaveData | null>(null);
  const [sky, setSky] = useState<{ city: string; live: boolean; ghi: number[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("habit");
  const [view, setView] = useState<"cluster" | "ridge">("cluster");
  const [flex, setFlex] = useState(0.25);
  const [sun, setSun] = useState(0.2);
  const [cat, setCat] = useState<Category>("HT");
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState(37);
  const [playing, setPlaying] = useState(false);
  const clock = useRef({ t: 37, playing: false });

  useEffect(() => {
    cityOverview().then((o) => setClusters(o.clusters.filter((c) => !c.suppressed))).catch((e) => setErr(String(e.message ?? e)));
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clock.current.playing = true;
      setPlaying(true); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, []);
  useEffect(() => {
    let live = true;
    clusterWave(id).then((d) => { if (live) { setData(d); setErr(null); } }).catch((e) => live && setErr(String(e.message ?? e)));
    return () => { live = false; };
  }, [id]);

  // sunlight from the nearest listed city
  const near = data ? CITIES.reduce((a, c) => (Math.hypot(c.lat - data.cluster.lat, c.lon - data.cluster.lon) < Math.hypot(a.lat - data.cluster.lat, a.lon - data.cluster.lon) ? c : a)) : null;
  const nearId = near?.id;
  useEffect(() => {
    if (!nearId) return;
    let live = true;
    fetch(`/api/sunforecast?city=${nearId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("forecast"))))
      .then((d) => live && setSky({ city: nearId, live: d.live, ghi: d.days[1].ghi }))
      .catch(() => live && setSky({ city: nearId, live: false, ghi: clearSky() }));
    return () => { live = false; };
  }, [nearId]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let label = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      clock.current.t = (clock.current.t + dt * 2.6) % STEPS;
      if (now - label > 90) {
        label = now;
        setShown(clock.current.t);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const seek = (t: number) => {
    clock.current = { t, playing: false };
    setPlaying(false);
    setShown(t);
  };

  const plans = useMemo(() => {
    if (!data) return null;
    const ghi = sky && sky.city === nearId ? sky.ghi : clearSky();
    const p = (m: Mode) => buildPlan(data.factories, ghi, m, flex, sun, cat);
    return { habit: p("habit"), rush: p("rush"), wave: p("wave") };
  }, [data, sky, nearId, flex, sun, cat]);

  const plan = plans?.[mode];
  const base = plans?.habit.total;
  const i = Math.floor(shown) % STEPS;
  const who = data?.factories.findIndex((f) => f.id === picked) ?? -1;
  const cut = plan && base ? 1 - plan.total.peak / base.peak : 0;

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero kicker="Noon Wave · cluster coordination" title="One factory shifts." accent="A whole cluster makes a wave." lede="If every factory jumps to the cheap hours at once, they just build a new peak. Noonshift gives each one a turn, so the cluster rides the sun together." />

      <div className="space-y-5 px-5 md:px-8">
        {err ? <ErrorNote message={err} /> : null}
        <div role="group" aria-label="What the cluster does" className="grid gap-3 sm:grid-cols-3">
          {MODES.map(({ key, label, blurb, icon: Icon }) => {
            const on = mode === key;
            return (
              <button key={key} type="button" aria-pressed={on} onClick={() => setMode(key)} className={clsx("flex items-center gap-4 rounded-[18px] border px-5 py-4 text-left transition-colors", on ? "border-aurora/60 bg-aurora/[0.09]" : "border-white/10 hover:border-white/25")}>
                <Icon size={26} weight={on ? "fill" : "regular"} className={on ? "text-aurora" : "text-fg-faint"} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-fg">{label}</span>
                  <span className="block text-[13px] text-fg-dim">{blurb}</span>
                </span>
              </button>
            );
          })}
        </div>

        <section className="ns-card overflow-hidden" aria-label="The cluster through one day">
          <div className="relative h-[440px] bg-[#070c0c] md:h-[580px]">
            {plan && data ? <WaveScene view={view} factories={data.factories} plan={plan} clock={clock} picked={picked} onPick={setPicked} /> : <div className="grid h-full place-items-center text-[13px] text-fg-faint">{err ? "" : "Loading the cluster"}</div>}
            <div className="pointer-events-none absolute left-5 top-5 md:left-7 md:top-6">
              <div className="text-[clamp(38px,5vw,64px)] font-semibold leading-none tracking-[-0.04em] tabular-nums text-fg" data-testid="wave-clock">{hhmm(i)}</div>
              {plan ? <div className="mt-2 text-[14px] text-fg-dim"><strong className="font-semibold tabular-nums text-fg">{num(plan.grid[i])} kW</strong> from the grid</div> : null}
            </div>
            <div className="absolute right-4 top-4 md:right-6 md:top-6"><Segmented label="View" value={view} onChange={setView} options={[{ value: "cluster", label: "Cluster" }, { value: "ridge", label: "Wave" }]} /></div>
            <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-x-5 gap-y-1 rounded-[14px] bg-black/55 px-4 py-2 text-[12.5px] text-fg-dim backdrop-blur">
              {(view === "cluster" ? [["#f5b942", "From its own solar"], ["#5ab8ff", "From the grid"]] : [["#ff6a4a", "Peak-price hours"], ["#3ee6b0", "Solar-rebate hours"], ["#5ab8ff", "Other hours"]]).map(([c, l]) => (
                <span key={l} className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />{l}</span>
              ))}
              {view === "ridge" ? <span>Left to right is the day. Each row is a factory.</span> : null}
            </div>
            {plan && data && who >= 0 && view === "cluster" ? (
              <div className="absolute bottom-4 right-4 max-w-[260px] rounded-[16px] border border-white/10 bg-black/70 p-4 backdrop-blur" role="status">
                <div className="text-[14.5px] font-semibold text-fg">{data.factories[who].name}</div>
                <div className="mt-1 text-[13px] leading-relaxed text-fg-dim">Heavy job {hhmm(plan.starts[who])} to {hhmm(plan.starts[who] + 8)}. Now using {num(plan.load[who][i])} kW, {num(plan.solar[who][i])} from solar.</div>
              </div>
            ) : null}
          </div>
          {plan && plans ? <DayChart grid={plan.grid} habit={plans.habit.grid} t={shown} cat={cat} onSeek={seek} playing={playing} onPlay={() => setPlaying((v) => !v)} /> : null}
        </section>

        {plan && base && plans && data ? (
          <section className="ns-card grid gap-8 p-6 md:grid-cols-[1.2fr_2fr] md:items-center md:p-9" aria-live="polite">
            <div>
              <p className="text-[15px] text-fg-dim">Highest demand on the grid</p>
              <p className={clsx("mt-2 text-[clamp(48px,6.5vw,88px)] font-semibold leading-none tracking-[-0.045em] tabular-nums", mode === "wave" ? "text-grad-aurora" : "text-fg")} data-testid="wave-peak">{mode === "habit" ? `${num(plan.total.peak / 1000, 1)} MW` : `${cut < 0 ? "+" : "−"}${Math.abs(Math.round(cut * 100))}%`}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-fg-dim">
                {mode === "habit" ? `at ${hhmm(plan.total.peakAt)}, when the sun is gone and power is dearest.` : mode === "rush" ? `The peak moved to ${hhmm(plan.total.peakAt)} instead of shrinking as far as it could.` : `from ${num(base.peak / 1000, 1)} to ${num(plan.total.peak / 1000, 1)} MW, with the same work done.`}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[430px] text-[14px] tabular-nums">
                <thead><tr className="text-left text-[13px] text-fg-dim"><th className="pb-3 font-normal">Per day</th>{MODES.map((m) => <th key={m.key} className={clsx("pb-3 text-right font-normal", m.key === mode && "font-semibold text-fg")}>{m.label}</th>)}</tr></thead>
                <tbody>
                  {([["Highest demand", (x: typeof base) => `${num(x.peak)} kW`], ["Evening demand", (x: typeof base) => `${num(x.evening)} kW`], ["Energy cost", (x: typeof base) => inr(x.cost)], ["Carbon", (x: typeof base) => `${num(x.kg / 1000, 1)} t`]] as const).map(([l, f]) => (
                    <tr key={l} className="border-t border-white/[0.08]"><th scope="row" className="py-3 text-left font-normal text-fg-dim">{l}</th>{MODES.map((m) => <td key={m.key} className={clsx("py-3 pl-4 text-right", m.key === mode ? "font-semibold text-fg" : "text-fg-faint")}>{f(plans[m.key].total)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          <Panel title="Change the cluster">
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <select aria-label="Cluster" className={selectCls} value={id} onChange={(e) => { setId(e.target.value); setPicked(null); }}>
                {(clusters.length ? clusters : [{ id: "morbi", name: "Morbi", factory_count: 18 }]).map((c) => <option key={c.id} value={c.id}>{c.name}, {c.factory_count} factories</option>)}
              </select>
              <Segmented label="Tariff" value={cat} onChange={setCat} options={[{ value: "HT", label: "HT supply" }, { value: "LT", label: "LT supply" }]} />
            </div>
            <Slider label="Work that can move" value={flex} min={0.05} max={0.5} step={0.05} onChange={setFlex} format={(v) => `${Math.round(v * 100)}% of energy`} />
            <Slider label="Energy from rooftop solar" value={sun} min={0} max={0.5} step={0.05} onChange={setSun} format={(v) => `${Math.round(v * 100)}%`} />
            <Link href="/noon" className="inline-flex items-center gap-2 text-[14px] font-medium text-aurora hover:underline">Plan a single factory <ArrowRight size={14} /></Link>
          </Panel>
          <Panel title="What is real here">
            <ProvenanceList items={[
              { input: "Factories", kind: "simulated", basis: `Synthetic, with made-up positions.${data?.omitted ? ` ${data.omitted} not shown because they do not share data.` : ""} Any that do not share are anonymised.` },
              { input: "Sunlight", kind: "inferred", basis: sky && sky.city === nearId && !sky.live ? "Clear-sky estimate: the live forecast is unavailable." : `Tomorrow's forecast for ${near?.name ?? "the nearest city"}, from Open-Meteo.com (CC BY 4.0).` },
              { input: "Prices", kind: "observed", basis: "GERC solar-hour rebates from April 2026, over an example ₹7.50 rate. The ₹0.45 peak charge is reported for one utility. Demand charges are left out." },
              { input: "Noon Wave", kind: "calculated", basis: "Places each factory's four-hour job between 08:00 and 17:00, weighing price against crowding. The share of work that can move is your assumption." },
            ]} />
          </Panel>
        </div>
      </div>
    </div>
  );
}

const CW = 1200;
const CH = 190;
function DayChart({ grid, habit, t, cat, onSeek, playing, onPlay }: { grid: number[]; habit: number[]; t: number; cat: Category; onSeek: (t: number) => void; playing: boolean; onPlay: () => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const max = Math.max(...grid, ...habit) * 1.08;
  const x = (k: number) => (k / STEPS) * CW;
  const y = (v: number) => 8 + (1 - v / max) * (CH - 16);
  const path = (a: number[]) => [...a, a[0]].map((v, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const seek = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    onSeek(Math.max(0, Math.min(STEPS - 1, ((e.clientX - r.left) / r.width) * STEPS)));
  };
  const k = Math.min(STEPS - 1, Math.floor(t));
  return (
    <div className="border-t border-white/[0.07] px-4 pb-4 pt-3 md:px-6">
      <div className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-fg-dim">
        <button type="button" onClick={onPlay} aria-label={playing ? "Pause the day" : "Play the day"} className="grid h-10 w-10 place-items-center rounded-full bg-paper text-ink">{playing ? <Pause size={17} weight="fill" /> : <Play size={17} weight="fill" />}</button>
        <span className="inline-flex items-center gap-2"><span className="h-[3px] w-5 rounded bg-aurora" />Grid demand</span>
        <span className="inline-flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-[#9db0a9]" />Old habit</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded-[3px] bg-solar/20" />Solar rebate</span>
      </div>
      <svg ref={svg} viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none" className="block h-[120px] w-full cursor-ew-resize touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-aurora md:h-[150px]" role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={0} aria-valuemax={STEPS - 1} aria-valuenow={k} aria-valuetext={`${hhmm(k)}, ${num(grid[k])} kilowatts`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seek(e); }} onPointerMove={(e) => e.buttons && seek(e)} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); onSeek((k + d + STEPS) % STEPS); } }}>
        <rect x={x(TARIFF[cat].from * 2)} width={x(TARIFF[cat].to * 2) - x(TARIFF[cat].from * 2)} y={0} height={CH} fill="#f5b942" opacity={0.12} />
        <path d={`${path(grid)}L${CW} ${CH}L0 ${CH}Z`} fill="#3ee6b0" opacity={0.14} />
        <path d={path(habit)} fill="none" stroke="#9db0a9" strokeWidth={2} strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
        <path d={path(grid)} fill="none" stroke="#3ee6b0" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        <line x1={x(t)} x2={x(t)} y1={0} y2={CH} stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1.5 flex justify-between text-[11.5px] tabular-nums text-fg-faint" aria-hidden>{["00:00", "06:00", "12:00", "18:00", "24:00"].map((l) => <span key={l}>{l}</span>)}</div>
    </div>
  );
}
