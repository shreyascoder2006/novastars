"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowCounterClockwise, CloudSun, Hand, Moon, Pause, Play, Sun, Wrench } from "@phosphor-icons/react";
import tests from "@/lib/autopilot/test-days.json";
import { planFrom, runDay, type Act, type Day, type Skill } from "@/lib/autopilot/day";
import type { LoadId } from "@/lib/blackout/model";
import { clock } from "@/lib/noon/model";
import { inr } from "@/nova/format";
import { Segmented } from "@/nova/ui";
import { BlackoutScene, type Stage } from "@/components/blackout/BlackoutScene";
import { HowItLearned } from "./HowItLearned";

const DAYS = [
  { value: "2026-10-07", label: "Cloudy" },
  { value: "2026-11-20", label: "Sunny" },
  { value: "2026-08-14", label: "Monsoon" },
  { value: "tomorrow", label: "Tomorrow" },
] as const;
type Pick = (typeof DAYS)[number]["value"];
type Mode = "do" | "ask";

const SKILLS: { id: Skill; name: string; line: string; icon: typeof Sun }[] = [
  { id: "jobs", name: "Chase the sun", line: "Moves jobs to cheap hours", icon: Sun },
  { id: "idle", name: "Sleep idle machines", line: "Nothing runs for nothing", icon: Moon },
  { id: "peak", name: "Hold the peak", line: "Reacts when clouds come", icon: CloudSun },
  { id: "care", name: "Catch breakdowns", line: "Always asks you first", icon: Wrench },
];
const ICON = Object.fromEntries(SKILLS.map((s) => [s.id, s.icon])) as Record<Skill, typeof Sun>;
const known = (d: string) => (tests as Day[]).find((x) => x.date === d) ?? (tests as Day[])[0];

export function PlantAutopilot() {
  const calm = useReducedMotion() ?? false;
  const [pick, setPick] = useState<Pick>("2026-10-07");
  const [live, setLive] = useState<Day | null>(null);
  const [offline, setOffline] = useState(false);
  const [on, setOn] = useState<Record<Skill, boolean>>({ jobs: true, idle: true, peak: true, care: true });
  const [mode, setMode] = useState<Mode>("do");
  const [no, setNo] = useState<string[]>([]);
  const [yes, setYes] = useState<string[]>([]);
  const [t, setT] = useState(24);
  const [state, setState] = useState<"ready" | "play" | "pause">("ready");
  const stage = useRef<Stage>({ hour: 12, soc: 0.8, sun: true, grid: true, battery: false, lit: [] });

  useEffect(() => {
    const gone = new AbortController();
    fetch("/api/autopilot", { signal: gone.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("offline"))))
      .then(setLive)
      .catch(() => { if (!gone.signal.aborted) setOffline(true); });
    return () => gone.abort();
  }, []);

  const day = pick === "tomorrow" && live ? live : known(pick);
  const plan = useMemo(() => planFrom(day.p50), [day]);
  const run = useMemo(() => runDay(day, { on, no }, plan), [day, on, no, plan]);
  const asks = (a: Act) => a.skill === "care" || mode === "ask" || Boolean(a.unsure);
  const decided = (a: Act) => yes.includes(a.id) || no.includes(a.id);
  const going = state !== "ready";
  const done = going && t >= 48;
  const waiting = going && !done ? run.acts.find((a) => a.at <= t && asks(a) && !decided(a)) : undefined;
  const moving = state === "play" && !done && !waiting;
  const log = going ? run.acts.filter((a) => a.at <= t && (!asks(a) || decided(a))).reverse() : [];

  useEffect(() => {
    if (!moving) return;
    const id = setInterval(() => setT((x) => Math.min(48, x + 0.11)), 90);
    return () => clearInterval(id);
  }, [moving]);

  const shift = t >= 16 && t < 40;
  const key = (["lights", shift && !run.asleep("cnc", t) && "cnc", shift && !run.asleep("air", t) && "air", run.running("chiller", Math.min(t, 47.9)) && "chiller", run.running("furnace", Math.min(t, 47.9)) && "furnace"].filter(Boolean) as LoadId[]).join();
  const lit = useMemo(() => key.split(",") as LoadId[], [key]);
  useEffect(() => {
    const hour = Math.min(t, 47.9) / 2;
    stage.current = { hour, soc: 0.8, sun: run.pv[Math.floor(hour * 2)] > 1, grid: true, battery: false, lit };
  }, [t, lit, run]);

  const reset = () => { setState("ready"); setT(24); setYes([]); setNo([]); };
  const start = () => { setYes([]); setNo([]); setT(0); setState("play"); };
  const choose = (v: Pick) => { setPick(v); reset(); };
  const answer = (a: Act, ok: boolean) => (ok ? setYes((x) => [...x, a.id]) : setNo((x) => [...x, a.id]));
  const total = run.saved(48);

  return (
    <main className="pb-24">
      <section className="relative flex min-h-[760px] flex-col overflow-hidden bg-[#0a0f18] md:h-[calc(100dvh-56px)]" aria-label="Autopilot replay">
        <div className="relative h-[50vh] md:absolute md:inset-0 md:h-auto [&_canvas]:!touch-pan-y">
          <BlackoutScene stage={stage} lit={lit} shot="wide" calm={calm} onToggle={() => {}} />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-black/75 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-72 bg-gradient-to-t from-black/85 to-transparent md:block" />

        <div className="pointer-events-none absolute inset-x-0 top-0 p-5 md:p-8">
          {going && !done ? (
            <>
              <h1 className="text-[clamp(44px,6vw,84px)] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">{clock(Math.floor(t))}</h1>
              <p className="mt-3 text-[18px] text-white">On track to save <strong className="tabular-nums" data-testid="autopilot-saved">{inr(Math.max(0, total.rupees), false)}</strong> today</p>
            </>
          ) : (
            <>
              <h1 className="max-w-[12ch] text-[clamp(34px,4.6vw,64px)] font-semibold leading-[1.02] tracking-[-0.035em] text-white" data-testid="autopilot-head">{done ? `${inr(Math.max(0, total.rupees), false)} saved in a day.` : "Your factory, on autopilot."}</h1>
              {done ? <p className="mt-3 max-w-[36ch] text-[17px] text-white">And {Math.max(0, Math.round(total.kg))} kg less carbon. Same jobs, same machines.</p> : null}
            </>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-4 top-[26vh] z-10 flex flex-col gap-2 md:inset-x-auto md:right-8 md:top-8 md:w-[340px]" aria-live="polite">
          <AnimatePresence initial={false} mode="popLayout">
            {waiting ? (
              <motion.div key={`ask-${waiting.id}`} layout initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="group" aria-label="Autopilot asks" className="pointer-events-auto rounded-[22px] bg-white p-5 text-ink shadow-2xl">
                <p className="text-[18px] font-semibold leading-snug">{waiting.title}</p>
                <p className="mt-1 text-[14.5px] leading-snug text-ink/75">{waiting.unsure && mode === "do" ? "The sky is hard to read today, so I am asking." : waiting.why}</p>
                <div className="mt-4 flex gap-2">
                  <button type="button" onClick={() => answer(waiting, true)} className="h-12 flex-1 rounded-full bg-ink text-[15px] font-semibold text-white">Yes, do it</button>
                  <button type="button" onClick={() => answer(waiting, false)} className="h-12 flex-1 rounded-full text-[15px] font-semibold ring-1 ring-ink/25">No</button>
                </div>
              </motion.div>
            ) : null}
            {log.slice(0, waiting ? 1 : 3).map((a) => {
              const I = no.includes(a.id) ? Hand : ICON[a.skill];
              return (
                <motion.div key={a.id} layout initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} data-testid="autopilot-act" className="flex items-start gap-3 rounded-[18px] bg-black/60 p-4 text-white ring-1 ring-white/12 backdrop-blur-md max-md:[&:nth-of-type(n+2)]:hidden">
                  <I size={22} weight="fill" className="mt-0.5 shrink-0 text-aurora" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold leading-snug">{no.includes(a.id) ? "You said no" : a.title}</p>
                    <p className="text-[13.5px] leading-snug text-white/85">{no.includes(a.id) ? a.title : a.why}</p>
                    {a.skill === "care" && yes.includes(a.id) ? <Link href="/maintenance" className="pointer-events-auto mt-1 inline-block text-[14px] font-semibold text-aurora underline underline-offset-4">Plan the repair</Link> : null}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="relative z-10 mt-auto p-4 md:p-8">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Segmented label="Day" options={DAYS.filter((d) => d.value !== "tomorrow" || !offline).map((d) => ({ ...d }))} value={pick} onChange={choose} />
            <Segmented label="Control" options={[{ value: "do", label: "Do it for me" }, { value: "ask", label: "Ask me first" }]} value={mode} onChange={setMode} />
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
            <div role="group" aria-label="What Autopilot may do" className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-4">
              {SKILLS.map((s) => (
                <button key={s.id} type="button" aria-pressed={on[s.id]} onClick={() => setOn((x) => ({ ...x, [s.id]: !x[s.id] }))} className={clsx("flex min-h-[72px] items-center gap-3 rounded-[18px] px-4 py-3 text-left ring-1 backdrop-blur-md transition-colors", on[s.id] ? "bg-aurora text-ink ring-aurora" : "bg-black/60 text-white ring-white/15 hover:ring-white/40")}>
                  <s.icon size={25} weight={on[s.id] ? "fill" : "regular"} className="shrink-0" />
                  <span className="min-w-0 text-[14px] font-semibold leading-tight">{s.name}<span className="mt-0.5 block text-[13px] font-normal">{s.line}</span></span>
                </button>
              ))}
            </div>
            {state === "ready" || done ? (
              <button type="button" onClick={start} disabled={pick === "tomorrow" && !live} className="inline-flex min-h-[72px] max-lg:order-first items-center justify-center gap-3 rounded-[18px] bg-white px-9 text-[18px] font-semibold text-ink transition-transform hover:scale-[1.02] disabled:opacity-60">{done ? <ArrowCounterClockwise size={23} weight="bold" /> : <Play size={23} weight="fill" />} {done ? "Play again" : "Run the day"}</button>
            ) : (
              <button type="button" onClick={() => setState(state === "play" ? "pause" : "play")} className="inline-flex min-h-[72px] max-lg:order-first items-center justify-center gap-3 rounded-[18px] bg-white px-9 text-[18px] font-semibold text-ink">{state === "play" ? <Pause size={23} weight="fill" /> : <Play size={23} weight="fill" />} {state === "play" ? "Take over" : "Carry on"}</button>
            )}
          </div>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/15" aria-hidden><div className="h-full bg-solar" style={{ width: `${going ? (t / 48) * 100 : 0}%` }} /></div>
        </div>
      </section>
      <HowItLearned day={day} tomorrow={pick === "tomorrow" && Boolean(live)} />
    </main>
  );
}
