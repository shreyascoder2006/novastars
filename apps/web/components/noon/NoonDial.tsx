"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { animate } from "motion/react";
import { ArrowCounterClockwise, ArrowRight, Check, Copy, MagicWand } from "@phosphor-icons/react";
import { CITIES, HABIT, STEPS, TARIFF, autoShift, clearSky, clock, isPeak, isSolarHour, score, solarKw, type Category, type Job } from "@/lib/noon/model";
import { inr, num } from "@/nova/format";
import { PageHero, Panel, ProvenanceList, Segmented, Slider, selectCls } from "@/nova/ui";

type Forecast = { live: boolean; days: { date: string; ghi: number[]; cloud: number | null }[] };

const C = 360;
/** Noon is at the top and the day runs clockwise. */
const ang = (step: number) => ((step - 24) / STEPS) * Math.PI * 2 - Math.PI / 2;
const xy = (step: number, r: number): [number, number] => [C + Math.cos(ang(step)) * r, C + Math.sin(ang(step)) * r];
const arc = (a: number, b: number, r: number) => {
  const [x0, y0] = xy(a, r);
  const [x1, y1] = xy(b, r);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${b - a > STEPS / 2 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};
const RING = [262, 230, 198, 166];

export function NoonDial() {
  const [city, setCity] = useState<string>("ahmedabad");
  const [day, setDay] = useState<"0" | "1" | "2">("1");
  const [cat, setCat] = useState<Category>("HT");
  const [kwp, setKwp] = useState(100);
  const [peakC, setPeakC] = useState(0.45);
  const [jobs, setJobs] = useState<Job[]>(HABIT);
  const [fc, setFc] = useState<(Forecast & { city: string }) | null>(null);
  const [copied, setCopied] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; grab: number } | null>(null);
  const run = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(`/api/sunforecast?city=${city}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("forecast"))))
      .then((d: Forecast) => setFc({ ...d, city }))
      .catch((e) => e.name !== "AbortError" && setFc({ city, live: false, days: [0, 1, 2].map(() => ({ date: "", ghi: clearSky(), cloud: null })) }));
    return () => ctl.abort();
  }, [city]);
  useEffect(() => () => run.current?.stop(), []);

  const today = fc?.days[Number(day)];
  const pv = useMemo(() => solarKw(today?.ghi ?? clearSky(), kwp), [today, kwp]);
  const snapped = jobs.map((j) => ({ ...j, start: ((Math.round(j.start) % STEPS) + STEPS) % STEPS }));
  const was = score(HABIT, pv, cat, peakC);
  const now = score(snapped, pv, cat, peakC);
  const saved = was.cost - now.cost;

  const glide = (to: Job[]) => {
    run.current?.stop();
    const from = snapped;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    run.current = animate(0, 1, {
      duration: still ? 0 : 1.5,
      ease: [0.3, 0, 0.1, 1],
      onUpdate: (t) =>
        setJobs(to.map((j, k) => {
          let d = (j.start - from[k].start + STEPS) % STEPS;
          if (d > STEPS / 2) d -= STEPS;
          return { ...j, start: from[k].start + d * t };
        })),
      onComplete: () => setJobs(to),
    });
  };

  const stepAt = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    return (((a + Math.PI / 2) / (Math.PI * 2)) * STEPS + 24 + STEPS * 2) % STEPS;
  };
  const grab = (e: React.PointerEvent, j: Job) => {
    run.current?.stop();
    svg.current!.setPointerCapture(e.pointerId);
    drag.current = { id: j.id, grab: stepAt(e) - j.start };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const s = Math.round(stepAt(e) - d.grab + STEPS * 2) % STEPS;
    setJobs((xs) => xs.map((j) => (j.id === d.id ? { ...j, start: s } : j)));
  };
  const nudge = (e: React.KeyboardEvent, j: Job) => {
    const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!k) return;
    e.preventDefault();
    run.current?.stop();
    setJobs(snapped.map((x) => (x.id === j.id ? { ...x, start: (x.start + k + STEPS) % STEPS } : x)));
  };
  const copy = async () => {
    const t = `Noonshift plan${today?.date ? `, ${today.date}` : ""}\n${snapped.map((j) => `${j.name}: ${clock(j.start)} to ${clock(j.start + j.hours * 2)}`).join("\n")}\nSaves about ${inr(Math.max(0, saved), false)} and ${num(Math.max(0, was.kg - now.kg))} kg CO2 against the usual routine.`;
    try {
      await navigator.clipboard.writeText(t);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const sunMax = Math.max(20, ...pv);
  const petals = pv.map((v, i) => xy(i + 0.5, 140 + (v / sunMax) * 148));
  const sun = `M${petals.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z M${C - 140} ${C}a140 140 0 1 0 280 0a140 140 0 1 0 -280 0Z`;
  const t = TARIFF[cat];

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero kicker="Noon Dial · load shifting" title="Cheap power moved to noon." accent="Move your work there too." lede="Gujarat used to reward factories for running at night. Since April 2026 its HT tariff rewards 11:00 to 15:00 instead. Drag each job around the clock, or let Noonshift place them." />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-5 md:px-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,1fr)]">
        <section className="ns-card flex flex-col justify-center p-3 md:p-6" aria-label="Noon Dial">
          <svg ref={svg} viewBox="0 0 720 720" className="mx-auto block w-full max-w-[820px] touch-pan-y select-none" onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
            <defs>
              <radialGradient id="nd-sun" gradientUnits="userSpaceOnUse" cx={C} cy={C} r={292}>
                <stop offset="0.45" stopColor="#f5b942" stopOpacity="0.06" />
                <stop offset="1" stopColor="#f5b942" stopOpacity="0.6" />
              </radialGradient>
              <radialGradient id="nd-core"><stop offset="0" stopColor="#17231f" /><stop offset="1" stopColor="#0a100e" /></radialGradient>
            </defs>
            <path d={sun} fill="url(#nd-sun)" fillRule="evenodd" style={{ transition: "d .6s" }} />
            {Array.from({ length: STEPS }, (_, i) => {
              const h = i / 2;
              return <path key={i} d={arc(i + 0.08, i + 0.92, 304)} fill="none" strokeWidth={13} stroke={isSolarHour(h, cat) ? "#3ee6b0" : isPeak(h) ? "#ff7a5c" : "#34423e"} />;
            })}
            {RING.map((r) => <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="rgba(230,239,235,.07)" />)}
            {Array.from({ length: 12 }, (_, i) => i * 4).map((s) => {
              const [x, y] = xy(s, 334);
              return <text key={s} x={x} y={y + 5} textAnchor="middle" fontSize={s === 24 ? 20 : 15} fontWeight={s === 24 ? 700 : 400} fill={s === 24 ? "#f5b942" : "#9db0a9"}>{s === 24 ? "Noon" : clock(s).slice(0, 2)}</text>;
            })}
            <circle cx={C} cy={C} r={138} fill="url(#nd-core)" stroke="rgba(230,239,235,.1)" />
            <text x={C} y={C - 44} textAnchor="middle" fontSize={15} fill="#9db0a9">{saved > 0.5 ? "You save" : saved < -0.5 ? "Costs extra" : "Cost of this day"}</text>
            <text x={C} y={C + 12} textAnchor="middle" fontSize={50} fontWeight={650} letterSpacing={-2} fill={saved > 0.5 ? "#3ee6b0" : saved < -0.5 ? "#ff7a5c" : "#e6efeb"} data-testid="dial-value">{inr(Math.abs(saved) > 0.5 ? Math.abs(saved) : now.cost, false)}</text>
            <text x={C} y={C + 42} textAnchor="middle" fontSize={15} fill="#9db0a9">{Math.abs(saved) > 0.5 ? "a day, against the old habit" : "running the usual routine"}</text>
            <text x={C} y={C + 74} textAnchor="middle" fontSize={15} fill="#e6efeb">{Math.round(now.sunUsed * 100)}% of your sun used</text>
            {jobs.map((j, k) => {
              const end = j.start + j.hours * 2;
              const [hx, hy] = xy(j.start, RING[k]);
              const s = snapped[k].start;
              return (
                <g key={j.id} role="slider" tabIndex={0} aria-label={`${j.name} start time`} aria-valuemin={0} aria-valuemax={STEPS - 1} aria-valuenow={s} aria-valuetext={`${clock(s)} to ${clock(s + j.hours * 2)}`} onKeyDown={(e) => nudge(e, j)} onPointerDown={(e) => grab(e, snapped[k])} className="cursor-grab touch-none outline-none active:cursor-grabbing [&:focus-visible>.halo]:opacity-60">
                  <path className="halo opacity-0" d={arc(j.start, end, RING[k])} fill="none" stroke="#fff" strokeWidth={31} strokeLinecap="round" />
                  <path d={arc(j.start, end, RING[k])} fill="none" stroke={j.color} strokeWidth={24} strokeLinecap="round" />
                  <circle cx={hx} cy={hy} r={9} fill="#fff" />
                  <text x={hx} y={hy + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill="#08100e" pointerEvents="none">{k + 1}</text>
                </g>
              );
            })}
          </svg>
          <div className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[12.5px] text-fg-dim">
            {[["#3ee6b0", `Solar rebate, −₹${t.rebate.toFixed(2)}`], ["#ff7a5c", `Peak, +₹${peakC.toFixed(2)}`], ["#34423e", "Normal rate"], ["#f5b942", "Your solar output"]].map(([c, l]) => (
              <span key={l} className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>
            ))}
          </div>
        </section>

        <div className="space-y-5">
          <Panel title="Jobs that can move" sub="Drag on the dial, or focus a job and use the arrow keys.">
            <ul className="space-y-1">
              {snapped.map((j, k) => (
                <li key={j.id} className="flex items-center gap-3 py-1.5 text-[14px]">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: j.color }}>{k + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{j.name} <span className="text-fg-faint">{j.kw} kW</span></span>
                  <span className="font-mono text-[13px] tabular-nums text-fg-dim">{clock(j.start)}–{clock(j.start + j.hours * 2)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => glide(autoShift(snapped, pv, cat, peakC))} className="inline-flex h-11 items-center gap-2 rounded-full bg-aurora px-5 text-[14px] font-semibold text-ink"><MagicWand size={17} weight="bold" /> Shift it for me</button>
              <button type="button" onClick={() => glide(HABIT)} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[14px] text-fg hover:bg-white/5"><ArrowCounterClockwise size={16} /> Old habit</button>
              <button type="button" onClick={copy} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[14px] text-fg hover:bg-white/5">{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy for the floor"}</button>
            </div>
          </Panel>

          <Panel title="Old habit against this plan">
            {([["Cost a day", was.cost, now.cost, (v: number) => inr(v, false)], ["Carbon a day", was.kg, now.kg, (v: number) => `${num(v)} kg`], ["Highest grid demand", was.peak, now.peak, (v: number) => `${num(v)} kW`]] as const).map(([l, a, b, f]) => {
              const m = Math.max(a, b, 1);
              return (
                <div key={l} className="mb-4 last:mb-0">
                  <div className="mb-1.5 flex justify-between text-[13px]"><span className="text-fg-dim">{l}</span><span className="tabular-nums text-fg"><span className="text-fg-faint">{f(a)} → </span>{f(b)}</span></div>
                  <div className="space-y-[3px]" aria-hidden>
                    <div className="h-1.5 rounded-full bg-white/20" style={{ width: `${(a / m) * 100}%` }} />
                    <div className="h-1.5 rounded-full bg-aurora" style={{ width: `${(b / m) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </Panel>

          <Panel title="Your plant">
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <select aria-label="City" className={selectCls} value={city} onChange={(e) => setCity(e.target.value)}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <Segmented label="Tariff" value={cat} onChange={setCat} options={[{ value: "HT", label: "HT supply" }, { value: "LT", label: "LT supply" }]} />
            </div>
            <div className="mb-4"><Segmented label="Day" value={day} onChange={setDay} options={[{ value: "0", label: "Today" }, { value: "1", label: "Tomorrow" }, { value: "2", label: "Day after" }]} /></div>
            <p role="status" className={clsx("mb-4 text-[13px]", fc && fc.city === city && !fc.live ? "text-solar" : "text-fg-dim")}>
              {!fc || fc.city !== city ? "Getting the forecast…" : fc.live ? `Live forecast: ${today?.cloud}% daytime cloud, about ${num(pv.reduce((a, b) => a + b, 0) / 2)} kWh from your roof.` : "Live forecast unavailable, so this uses a clear-sky estimate."}
            </p>
            <Slider label="Solar on the roof" value={kwp} min={0} max={250} step={5} onChange={setKwp} format={(v) => `${v} kWp`} />
            <Slider label="Peak-hour charge" value={peakC} min={0} max={2} step={0.05} onChange={setPeakC} format={(v) => `₹${v.toFixed(2)}`} />
          </Panel>
        </div>

        <Link href="/wave" className="group flex items-center justify-between gap-4 rounded-[20px] border border-white/10 px-6 py-5 hover:border-aurora/50 xl:col-span-2">
          <span className="text-[17px] font-semibold text-fg">What if every factory did this at once? <span className="font-normal text-fg-dim">See the Noon Wave.</span></span>
          <ArrowRight size={20} className="shrink-0 text-aurora transition-transform group-hover:translate-x-1" />
        </Link>

        <Panel title="What is real here" className="xl:col-span-2">
          <ProvenanceList items={[
            { input: "Solar-hour rebate", kind: "observed", basis: "Gujarat regulator (GERC), from 1 April 2026: ₹0.30 for HT, 11:00 to 15:00; ₹0.60 for listed LT categories, 11:00 to 17:00. Check your own category." },
            { input: "Sunlight", kind: "inferred", basis: "Hourly forecast from Open-Meteo.com (CC BY 4.0), times roof size and 80% system efficiency." },
            { input: "Peak charge and base rate", kind: "simulated", basis: "₹0.45 is reported for one utility (UGVCL), and the hours for Torrent areas. The ₹7.50 base rate and ₹350 demand charge are demo values." },
            { input: "Jobs and placement", kind: "calculated", basis: "Example jobs. Placement searches for the lowest bill, including the demand charge, so it avoids stacking everything at once. It ignores operator shifts." },
          ]} />
        </Panel>
      </div>
    </div>
  );
}
