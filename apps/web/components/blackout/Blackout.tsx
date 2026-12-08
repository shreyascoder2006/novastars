"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowCounterClockwise, BatteryHigh, Desktop, Fan, Fire, GearSix, Lightning, LightningSlash, SlidersHorizontal, SpeakerHigh, SpeakerSlash, Sun, Wind, X } from "@phosphor-icons/react";
import { LOADS, fresh, lasts, needKw, powerLimit, sunKw, tick, type LoadId, type Setup, type Sim } from "@/lib/blackout/model";
import { clock as clockText, inr } from "@/nova/format";
import { Panel, ProvenanceList, Slider, Toggle } from "@/nova/ui";
import { BlackoutScene, type Shot, type Stage } from "./BlackoutScene";

type Phase = "grid" | "dark" | "backup" | "back";
const ICON = { lights: Desktop, cnc: GearSix, air: Wind, chiller: Fan, furnace: Fire } as const;
const ALL = LOADS.map((l) => l.id) as LoadId[];
const span = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : `${Math.floor(h)} h${Math.round((h % 1) * 60) ? ` ${Math.round((h % 1) * 60)} min` : ""}`);

/** A short power-down or power-up hum, made in the browser. */
function hum(ctx: AudioContext, up: boolean) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(up ? 30 : 110, t);
  o.frequency.exponentialRampToValueAtTime(up ? 100 : 22, t + 1.3);
  g.gain.setValueAtTime(up ? 0.001 : 0.12, t);
  g.gain.exponentialRampToValueAtTime(up ? 0.07 : 0.001, t + (up ? 0.9 : 1.3));
  g.gain.exponentialRampToValueAtTime(0.0005, t + 1.8);
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 320;
  o.connect(f).connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 1.9);
}

export function Blackout() {
  const calm = useReducedMotion() ?? false;
  const [setup, setSetup] = useState<Setup>({ battery: 120, solar: 60, islands: true, start: 16.5, hours: 4, diesel: 28.5 });
  const [on, setOn] = useState<LoadId[]>(["lights", "cnc", "air"]);
  const [phase, setPhase] = useState<Phase>("grid");
  const [sim, setSim] = useState<Sim>(() => fresh({ battery: 120, solar: 60, islands: true, start: 16.5, hours: 4, diesel: 28.5 }));
  const [panel, setPanel] = useState(false);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const stage = useRef<Stage>({ hour: 16.5, soc: 1, sun: true, grid: true, battery: false, lit: ALL });

  const hour = setup.start + (phase === "grid" ? 0 : sim.t);
  const running = phase === "grid" || phase === "back" || (phase === "backup" && !sim.dead);
  const lit = useMemo<LoadId[]>(() => (!running ? [] : phase === "backup" ? on : ALL), [running, phase, on]);
  const solarNow = sunKw(hour, setup.solar);

  useEffect(() => {
    stage.current = { hour, soc: sim.soc / setup.battery, sun: solarNow > 1 && (phase === "grid" || phase === "back" || (phase === "backup" && setup.islands)), grid: phase === "grid" || phase === "back", battery: phase === "backup" && !sim.dead, lit };
  }, [hour, sim, setup, phase, lit, solarNow]);

  const play = (up: boolean) => { if (sound && audio.current) hum(audio.current, up); };
  useEffect(() => () => void audio.current?.close(), []);

  useEffect(() => {
    if (phase !== "dark") return;
    const id = setTimeout(() => setPhase("backup"), calm ? 400 : 2400);
    return () => clearTimeout(id);
  }, [phase, calm]);

  useEffect(() => {
    if (phase !== "backup") return;
    const id = setInterval(() => setSim((s) => (s.t >= setup.hours ? s : tick(s, Math.min(0.02, setup.hours - s.t), on, setup))), 100);
    return () => clearInterval(id);
  }, [phase, on, setup]);
  const over = phase === "backup" && sim.t >= setup.hours - 1e-6;
  if (over) setPhase("back");

  const cut = () => { setSim(fresh(setup)); setPanel(false); setPhase("dark"); play(false); };
  const reset = () => { setPhase("grid"); setSim(fresh(setup)); };
  const change = (p: Partial<Setup>) => { const n = { ...setup, ...p }; setSetup(n); setSim(fresh(n)); setPhase("grid"); };
  const toggle = (id: LoadId) => setOn((x) => (x.includes(id) ? x.filter((k) => k !== id) : [...x, id]));

  const plan = useMemo(() => lasts(phase === "backup" ? sim : fresh(setup), on, setup), [phase, sim, on, setup]);
  const need = needKw(on);
  const soc = Math.round((sim.soc / setup.battery) * 100);
  const all = plan.hours >= (phase === "backup" ? setup.hours - sim.t : setup.hours) - 0.03;
  const promise = need === 0 ? "Choose what to keep running" : plan.why === "overload" && plan.hours < 0.03 ? `Too much at once: ${Math.round(need)} kW` : all ? `Lasts the whole ${span(setup.hours)} cut` : `Lasts ${span(plan.hours)}`;
  const shot: Shot = phase === "dark" ? "close" : phase === "backup" ? "battery" : "wide";
  const head = phase === "grid" ? "When the grid goes down, what stays up?" : phase === "dark" ? "The power is gone." : phase === "backup" ? (sim.dead ? (sim.why === "overload" ? "Too much at once." : "The battery is empty.") : "You are still running.") : sim.served > 0 ? "The grid is back." : "The grid is back. Work had stopped.";

  return (
    <main className="pb-24">
      <section className="relative flex min-h-[720px] flex-col overflow-hidden bg-[#0a0f18] md:h-[calc(100dvh-56px)]" aria-label="Blackout simulator">
        <div className="relative h-[56vh] md:absolute md:inset-0 md:h-auto [&_canvas]:!touch-pan-y">
          <BlackoutScene stage={stage} lit={lit} shot={shot} calm={calm} onToggle={toggle} />
        </div>
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-black" initial={false} animate={{ opacity: phase === "dark" ? 0.5 : 0 }} transition={{ duration: phase === "dark" ? 0.08 : 1.2 }} />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-black/75 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-72 bg-gradient-to-t from-black/85 to-transparent md:block" />

        <div className="pointer-events-none absolute inset-x-0 top-0 p-5 md:p-8">
          <AnimatePresence mode="wait">
            <motion.h1 key={head} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} aria-live="polite" data-testid="blackout-head" className="max-w-[15ch] pr-12 text-[clamp(30px,4.2vw,58px)] md:pr-0 font-semibold leading-[1.02] tracking-[-0.035em] text-white">{head}</motion.h1>
          </AnimatePresence>
          {phase === "backup" || phase === "dark" ? <p className="mt-3 text-[16px] tabular-nums text-white">{clockText(hour % 24)} · {span(sim.t)} into the cut</p> : null}
          {phase === "back" ? <p className="mt-3 max-w-[42ch] text-[17px] text-white" data-testid="blackout-result">You kept {Math.round(sim.served)} kWh of work going. A diesel generator would have cost about {inr(sim.served * setup.diesel, false)}.</p> : null}
        </div>

        <div className="absolute right-4 top-4 flex gap-2 md:right-8 md:top-8">
          <button type="button" aria-pressed={sound} aria-label="Sound" onClick={() => { audio.current ??= new AudioContext(); setSound(!sound); }} className="hidden h-12 w-12 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/80 sm:grid">{sound ? <SpeakerHigh size={20} /> : <SpeakerSlash size={20} />}</button>
          <button type="button" aria-expanded={panel} aria-label="Plant settings" onClick={() => setPanel(!panel)} className="grid h-12 w-12 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/80">{panel ? <X size={20} /> : <SlidersHorizontal size={20} />}</button>
        </div>
        <AnimatePresence>
          {panel ? (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="absolute right-4 top-20 z-20 w-[min(350px,calc(100%-32px))] rounded-[22px] bg-[#0d1514]/95 p-6 ring-1 ring-white/12 backdrop-blur-xl md:right-8 md:top-24">
              <Slider label="Battery" value={setup.battery} min={20} max={400} step={10} onChange={(battery) => change({ battery })} format={(v) => `${v} kWh`} />
              <Slider label="Solar" value={setup.solar} min={0} max={200} step={5} onChange={(solar) => change({ solar })} format={(v) => `${v} kWp`} />
              <Slider label="Power cut starts" value={setup.start} min={0} max={23} step={0.5} onChange={(start) => change({ start })} format={clockText} />
              <Slider label="Power cut lasts" value={setup.hours} min={1} max={8} step={0.5} onChange={(hours) => change({ hours })} format={span} />
              <Slider label="Diesel power" value={setup.diesel} min={15} max={45} step={0.5} onChange={(diesel) => change({ diesel })} format={(v) => `₹${v.toFixed(2)}/kWh`} />
              <Toggle checked={setup.islands} onChange={(islands) => change({ islands })} label="Hybrid inverter keeps solar on" />
              <p className="text-[12.5px] leading-relaxed text-fg-dim">Ordinary rooftop solar switches off in a power cut, even in full sun.</p>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="relative z-10 mt-auto p-4 md:p-8">
          <p className="mb-2 text-[17px] font-semibold text-white">Keep these on in a power cut</p>
          <div className="mb-4 flex flex-wrap items-center gap-x-7 gap-y-2 text-[15px] text-white">
            <span className="flex items-center gap-2"><BatteryHigh size={21} className={soc < 22 ? "text-carbon" : "text-aurora"} /><strong className="tabular-nums">{soc}%</strong> battery</span>
            <span className="flex items-center gap-2"><Sun size={21} className="text-solar" /><strong className="tabular-nums">{Math.round(phase === "grid" || phase === "back" || setup.islands ? solarNow : 0)} kW</strong> solar</span>
            <span className="font-semibold" data-testid="blackout-promise">{phase === "back" ? "" : promise}</span>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
            <div role="group" aria-label="Keep running in a power cut" className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-5">
              {LOADS.map((l) => {
                const I = ICON[l.id];
                const keep = on.includes(l.id);
                return (
                  <button key={l.id} type="button" aria-pressed={keep} onClick={() => toggle(l.id)} className={clsx("flex min-h-[68px] items-center gap-3 rounded-[18px] px-4 py-3 text-left ring-1 backdrop-blur-md transition-colors", keep ? "bg-aurora text-ink ring-aurora" : "bg-black/60 text-white ring-white/15 hover:ring-white/40")}>
                    <I size={25} weight={keep ? "fill" : "regular"} className="shrink-0" />
                    <span className="min-w-0 text-[14px] font-semibold leading-tight">{l.name}<span className="mt-0.5 block text-[13px] font-normal tabular-nums">{l.kw} kW</span></span>
                  </button>
                );
              })}
            </div>
            {phase === "grid" ? (
              <button type="button" onClick={cut} className="inline-flex min-h-[68px] items-center justify-center gap-3 rounded-[18px] bg-carbon px-9 text-[18px] font-semibold text-ink transition-transform hover:scale-[1.02]"><LightningSlash size={25} weight="fill" /> Cut the power</button>
            ) : phase === "back" ? (
              <button type="button" onClick={reset} className="inline-flex min-h-[68px] items-center justify-center gap-3 rounded-[18px] bg-white px-9 text-[18px] font-semibold text-ink"><ArrowCounterClockwise size={23} weight="bold" /> Try again</button>
            ) : (
              <button type="button" onClick={() => { setPhase("back"); play(true); }} className="inline-flex min-h-[68px] items-center justify-center gap-3 rounded-[18px] bg-white px-9 text-[18px] font-semibold text-ink"><Lightning size={24} weight="fill" /> Bring it back</button>
            )}
          </div>
        </div>
      </section>
      <div className="px-5 pt-6 md:px-8">
        <Panel title="What is real here">
          <ProvenanceList items={[
            { input: "The factory", kind: "simulated", basis: "An example plant with typical machine sizes. Time runs about 700 times faster than real life." },
            { input: "Battery and solar", kind: "calculated", basis: `A clear-sky day, a battery that starts full, 95% efficiency each way and up to ${Math.round(powerLimit(setup))} kW of output. Motor starting surges are not modelled.` },
            { input: "Diesel price", kind: "inferred", basis: "₹28.50 a unit is a vendor estimate for Ahmedabad. Change it in plant settings. Recharging the battery is not subtracted." },
          ]} />
        </Panel>
      </div>
    </main>
  );
}
