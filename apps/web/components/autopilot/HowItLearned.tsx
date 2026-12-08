"use client";

import { useState } from "react";
import backtest from "@/lib/autopilot/backtest.json";
import metrics from "@/lib/autopilot/sun-metrics.json";
import type { Day } from "@/lib/autopilot/day";
import { MACHINES, TEST_SHIFTS, TRAIN_SHIFTS, learn } from "@/lib/autopilot/idle";
import { inr } from "@/nova/format";
import { Panel, ProvenanceList } from "@/nova/ui";

const nice = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" });
const LEARNED = MACHINES.map((m) => ({ ...m, ...learn(m) }));
const W = 720;
const H = 250;
const x = (h: number) => 44 + ((h - 6) / 13) * (W - 60);
const y = (v: number) => H - 28 - (v / 1100) * (H - 44);
const path = (a: number[]) => a.slice(6, 20).map((v, i) => `${i ? "L" : "M"}${x(i + 6).toFixed(1)},${y(v).toFixed(1)}`).join("");

export function HowItLearned({ day, tomorrow }: { day: Day; tomorrow: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const band = `${path(day.p90)}${day.p10.slice(6, 20).map((v, i) => [i + 6, v]).reverse().map(([h, v]) => `L${x(h).toFixed(1)},${y(v).toFixed(1)}`).join("")}Z`;
  const bars = [
    { name: "Usual day", v: backtest.usual.cost },
    { name: "Jobs moved to the sun", v: backtest.model.cost },
    { name: "And idle machines asleep", v: backtest.modelIdle.cost },
    { name: "And the peak held", v: backtest.all.cost },
  ];
  return (
    <div className="grid gap-5 px-5 pt-6 md:px-8 lg:grid-cols-2">
      <Panel title={tomorrow ? "Tomorrow's sun in Ahmedabad" : `What it expected on ${nice(day.date)}`} sub={tomorrow ? "Today's weather forecast, corrected by the trained model." : "The model never saw this day while it was learning."}>
        <div className="mb-2 flex flex-wrap gap-5 text-[13.5px] text-fg-dim">
          <span className="flex items-center gap-2"><i className="h-[3px] w-5 rounded bg-[#3987e5]" /> Expected</span>
          <span className="flex items-center gap-2"><i className="h-3 w-5 rounded-sm bg-[#3987e5]/30" /> Likely range</span>
          {tomorrow ? null : <span className="flex items-center gap-2"><i className="h-[3px] w-5 rounded bg-[#c98500]" /> What happened</span>}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Expected and measured sunlight by hour" onPointerLeave={() => setAt(null)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(6, Math.min(19, Math.round((((e.clientX - r.left) / r.width) * W - 44) / (W - 60) * 13 + 6)))); }}>
          {[0, 500, 1000].map((v) => <g key={v}><line x1={44} x2={W - 16} y1={y(v)} y2={y(v)} stroke="#ffffff1a" /><text x={36} y={y(v) + 4} textAnchor="end" fontSize={13} fill="currentColor" className="text-fg-dim">{v}</text></g>)}
          {[6, 9, 12, 15, 18].map((h) => <text key={h} x={x(h)} y={H - 6} textAnchor="middle" fontSize={13} fill="currentColor" className="text-fg-dim">{h}:00</text>)}
          <path d={band} fill="#3987e5" opacity={0.28} />
          <path d={path(day.p50)} fill="none" stroke="#3987e5" strokeWidth={2} />
          {tomorrow ? null : <path d={path(day.sun)} fill="none" stroke="#c98500" strokeWidth={2} />}
          {at !== null ? <line x1={x(at)} x2={x(at)} y1={12} y2={H - 28} stroke="#ffffff55" /> : null}
          {at !== null ? <circle cx={x(at)} cy={y(day.p50[at])} r={4.5} fill="#3987e5" /> : null}
          {at !== null && !tomorrow ? <circle cx={x(at)} cy={y(day.sun[at])} r={4.5} fill="#c98500" /> : null}
        </svg>
        <p className="min-h-6 text-[13.5px] text-fg-dim tabular-nums">{at !== null ? `${at}:00: expected ${day.p50[at]} W/m²${tomorrow ? "" : `, measured ${day.sun[at]} W/m²`}` : "Sunlight in watts per square metre"}</p>
      </Panel>

      <Panel title={`${inr(backtest.usual.cost - backtest.all.cost, false)} a day saved, on average`} sub={`The example plant's power cost, replayed over ${backtest.days} real days of sunlight.`}>
        <ul className="grid gap-4">
          {bars.map((b, i) => (
            <li key={b.name} title={`${b.name}: ${inr(b.v, false)} a day`}>
              <div className="mb-1.5 flex justify-between text-[14.5px] text-fg"><span>{b.name}</span><span className="tabular-nums">{inr(b.v, false)}</span></div>
              <div className="h-3 rounded-r-[4px] bg-white/[0.06]"><div className={i ? "h-full rounded-r-[4px] bg-[#3987e5]" : "h-full rounded-r-[4px] bg-white/40"} style={{ width: `${(b.v / backtest.usual.cost) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13.5px] leading-relaxed text-fg-dim">Most of this comes from moving jobs at all. One fixed plan, repeated every day, already reaches {inr(backtest.fixedNoon.cost, false)}. Knowing the weather perfectly would reach {inr(backtest.perfect.cost, false)} before the last two steps.</p>
      </Panel>

      <Panel title="How good is the sun model?" sub={`Average miss over ${metrics.test_days} unseen days in five towns. Lower is better.`}>
        <table className="w-full text-[14.5px] tabular-nums">
          <tbody>
            {[["Weather forecast alone", metrics.mae_weather], ["Same as yesterday", metrics.mae_yesterday], ["Our trained model", metrics.mae_model], ["Forecast, simply scaled up", metrics.mae_scaled]].map(([n, v]) => <tr key={n} className="border-b border-white/[0.07]"><td className={n === "Our trained model" ? "py-2.5 font-semibold text-fg" : "py-2.5 text-fg-dim"}>{n}</td><td className="py-2.5 text-right text-fg">{Math.round(Number(v))} W/m²</td></tr>)}
          </tbody>
        </table>
        <p className="mt-3 text-[13.5px] leading-relaxed text-fg-dim">In November it misses by {Math.round(metrics.by_month["2026-11"].model)}, against {Math.round(metrics.by_month["2026-11"].weather)} for the forecast. In August&rsquo;s monsoon it does worse: {Math.round(metrics.by_month["2026-08"].model)} against {Math.round(metrics.by_month["2026-08"].weather)}. It has only seen one monsoon, so on unclear days Autopilot asks you first.</p>
      </Panel>

      <Panel title="When should a machine sleep?" sub={`Learned from ${TRAIN_SHIFTS} shifts, checked on ${TEST_SHIFTS} new ones.`}>
        <table className="w-full text-[14.5px] tabular-nums">
          <thead><tr className="text-left text-[13px] text-fg-dim"><th className="pb-2 font-normal">Machine</th><th className="pb-2 font-normal">Sleeps after</th><th className="pb-2 text-right font-normal">Idle cost a shift</th></tr></thead>
          <tbody>{LEARNED.map((m) => <tr key={m.id} className="border-t border-white/[0.07] text-fg"><td className="py-2.5">{m.name}</td><td>{Number.isFinite(m.timer) ? `${m.timer} min` : "Never"}</td><td className="text-right">{inr(m.never, false)} → {inr(m.learned, false)}</td></tr>)}</tbody>
        </table>
      </Panel>

      <Panel title="What is real here" className="lg:col-span-2">
        <ProvenanceList items={[
          { input: "Sunlight", kind: "observed", basis: "Satellite measurements and past weather forecasts for five Gujarat towns, from Open-Meteo and EUMETSAT. Tomorrow uses the live forecast." },
          { input: "Sun model", kind: "calculated", basis: `A LightGBM model trained on ${metrics.train_hours.toLocaleString("en-IN")} hours up to July 2026 and tested on August to November. An earlier version was tested on the same months, then fixed.` },
          { input: "The factory and its stops", kind: "simulated", basis: "An example plant. Machine stops are generated, so the sleep timers show the method, not a real saving." },
          { input: "Control", kind: "simulated", basis: "Autopilot shows what it would do. It is not wired to real switches, and the CNC-04 warning is a demo." },
          { input: "Prices", kind: "inferred", basis: "Example Gujarat tariff values. The bill saving leaves out the short wait while a machine wakes." },
        ]} />
      </Panel>
    </div>
  );
}
