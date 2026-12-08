"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Drop, Microphone, PaperPlaneRight, Power, SpeakerHigh, SunHorizon, WhatsappLogo } from "@phosphor-icons/react";
import { energyModel } from "@/lib/energy";
import { HABIT, STEPS, autoShift, clearSky, clock, score, solarKw } from "@/lib/noon/model";
import { istHour, lightAt, nextChange, understand, type Lang } from "@/lib/noon/now";
import { inr } from "@/nova/format";
import { LOCALE, WORDS } from "./words";

// the live 3D plant on larger screens; phones keep the light drawn sky
const TodayPlant = dynamic(() => import("./TodayPlant"), { ssr: false });

type Rec = { lang: string; start: () => void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null };

const LIGHT = { cheap: "#3ee6b0", normal: "#f5b942", peak: "#ff7a5c" } as const;

/** Sky colours by hour, blended: [hour, top, bottom]. */
const SKY: [number, string, string][] = [[0, "#050b1a", "#0c1a2e"], [5, "#0d1830", "#3a2d4a"], [6.5, "#2c4a78", "#e08a5c"], [9, "#2f78b0", "#9cc9d8"], [12.5, "#1e7cc0", "#a8dcee"], [16, "#2f72a8", "#d9c08c"], [18.3, "#2e3462", "#e5734a"], [20, "#0b1430", "#2a2348"], [24, "#050b1a", "#0c1a2e"]];
const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
function sky(h: number) {
  const k = Math.max(0, SKY.findIndex(([x]) => x > h) - 1);
  const [h0, a0, b0] = SKY[k];
  const [h1, a1, b1] = SKY[Math.min(SKY.length - 1, k + 1)];
  const t = (h - h0) / (h1 - h0 || 1);
  return [mix(a0, a1, t), mix(b0, b1, t)];
}

export function Today() {
  const [lang, setLang] = useState<Lang>(() => (typeof window === "undefined" ? "en" : ((localStorage.getItem("ns-lang") as Lang | null) ?? "en")));
  const [hour, setHour] = useState(istHour);
  const [ghi, setGhi] = useState<number[] | null>(null);
  const [live, setLive] = useState(true);
  const [done, setDone] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState("");
  const [hearing, setHearing] = useState(false);
  const [wide] = useState(() => typeof window !== "undefined" && window.innerWidth >= 900);
  const w = WORDS[lang] ?? WORDS.en;

  useEffect(() => {
    const id = setInterval(() => setHour(istHour()), 20000);
    fetch("/api/sunforecast?city=ahmedabad")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("forecast"))))
      .then((d) => { setGhi(d.days[0].ghi); setLive(d.live); })
      .catch(() => { setGhi(clearSky()); setLive(false); });
    return () => { clearInterval(id); window.speechSynthesis?.cancel(); };
  }, []);

  const pick = (l: Lang) => {
    setLang(l);
    setAnswer("");
    try { localStorage.setItem("ns-lang", l); } catch {}
  };

  const plan = useMemo(() => {
    const pv = solarKw(ghi ?? clearSky(), 100);
    const jobs = autoShift(HABIT, pv, "HT", 0.45);
    return { jobs, saved: score(HABIT, pv, "HT", 0.45).cost - score(jobs, pv, "HT", 0.45).cost, pv };
  }, [ghi]);
  const opp = useMemo(() => energyModel({ tariff: 7.5, solarKWhDay: 0, days: 300 }).opportunities, []);
  const worth = (id: string) => (opp.find((o) => o.id === id)?.kWhDay ?? 0) * 7.5;

  const lead = plan.jobs[0];
  const leadWas = HABIT[0];
  const tasks = [
    { id: "shift", icon: SunHorizon, t: w.shift.t(w.jobs.furnace, clock(lead.start)), d: w.shift.d(clock(leadWas.start)), v: plan.saved, href: "/noon" },
    { id: "leak", icon: Drop, t: w.leak.t, d: w.leak.d, v: worth("leak"), href: "/energy" },
    { id: "idle", icon: Power, t: w.idle.t, d: w.idle.d, v: worth("idle"), href: "/energy" },
  ];
  const all = tasks.reduce((a, t) => a + t.v, 0);
  const got = tasks.filter((t) => done.includes(t.id)).reduce((a, t) => a + t.v, 0);

  const band = nextChange(hour, "HT");
  const [top, bottom] = sky(hour);
  const day = (hour - 6) / 12;
  const up = day > 0 && day < 1;
  const sx = up ? 8 + day * 84 : hour > 18 ? ((hour - 18) / 12) * 84 + 8 : ((hour + 6) / 12) * 84 + 8;
  const sy = up ? 62 - Math.sin(day * Math.PI) * 48 : 18;

  const say = (text: string) => {
    const s = window.speechSynthesis;
    if (!s) return setAnswer(`${text} ${w.noVoice}`);
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LOCALE[lang];
    const v = s.getVoices().find((x) => x.lang.replace("_", "-").startsWith(lang));
    if (v) u.voice = v;
    s.speak(u);
  };
  const reply = (text: string, aloud: boolean) => {
    if (!text.trim()) return;
    const it = understand(text);
    let a = w.unknown;
    if (it.kind === "job") {
      const j = plan.jobs.find((x) => x.id === it.id)!;
      a = w.jobAnswer(w.jobs[j.id], clock(j.start), clock(j.start + j.hours * 2));
    } else if (it.kind === "now") a = `${w.nowAnswer(w.light[band.light], band.until)} ${w.advice[band.light](band.cheapFrom)}`;
    else if (it.kind === "save") a = w.saveAnswer(inr(all, false));
    setAnswer(a.charAt(0).toUpperCase() + a.slice(1));
    if (aloud) say(a);
  };
  const listen = () => {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const SR = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!SR) return setAnswer(w.noMic);
    const r = new SR();
    r.lang = LOCALE[lang];
    r.onresult = (e) => { const t = e.results[0][0].transcript; setQ(t); reply(t, true); };
    r.onerror = () => { setHearing(false); setAnswer(w.noMic); };
    r.onend = () => setHearing(false);
    setHearing(true);
    r.start();
  };
  const message = `Noonshift\n${w.light[band.light]}, ${w.until(band.until)}.\n\n${tasks.map((t, i) => `${i + 1}. ${t.t} (${w.a(inr(t.v, false))})`).join("\n")}`;

  return (
    <div lang={lang} className={clsx("min-h-full bg-graphite pb-28", lang !== "en" && "[font-family:var(--font-mukta),'Noto_Sans_Gujarati','Gujarati_Sangam_MN',sans-serif]")}>
      <section className="relative overflow-hidden" style={{ background: `linear-gradient(180deg, ${top}, ${bottom})`, transition: "background 2s" }} aria-label={w.light[band.light]}>
        {wide ? <TodayPlant hour={hour} /> : null}
        {!up && !wide ? <Stars /> : null}
        {wide ? null : <motion.div aria-hidden className="absolute rounded-full" style={{ width: 110, height: 110, marginLeft: -55, marginTop: -55, background: up ? "radial-gradient(circle,#fffbe6 32%,#ffd98a 52%,transparent 72%)" : "radial-gradient(circle at 38% 36%,#f2f5ff 30%,#c4d0ea 56%,transparent 60%)", filter: up ? "drop-shadow(0 0 50px #ffd98a)" : "drop-shadow(0 0 22px #8fa8d8)" }} initial={{ left: "0%", top: "80%", opacity: 0 }} animate={{ left: `${sx}%`, top: `${sy}%`, opacity: up ? 1 : 0.85 }} transition={{ duration: 1.8, ease: [0.2, 0, 0, 1] }} />}
        {wide ? null : <Skyline />}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0b1110] via-black/20 via-45% to-transparent" />
        <div className="relative mx-auto flex min-h-[500px] max-w-[1180px] flex-col justify-between px-5 pb-12 pt-6 md:min-h-[min(680px,calc(100dvh-130px))] md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[18px] font-medium text-white [text-shadow:0_1px_8px_rgba(0,0,0,.5)]">{w.hello(hour)}</p>
            <div role="group" aria-label="Language" className="flex rounded-full bg-black/45 p-1 backdrop-blur">
              {([["en", "English"], ["hi", "हिंदी"], ["gu", "ગુજરાતી"]] as const).map(([k, l]) => (
                <button key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => pick(k)} className={clsx("h-10 rounded-full px-4 text-[14px] transition-colors", lang === k ? "bg-white text-ink" : "text-white hover:bg-white/15")}>{l}</button>
              ))}
            </div>
          </div>
          <div>
            <h1 className="max-w-[14ch] text-[clamp(44px,7.6vw,92px)] font-semibold leading-[1] tracking-[-0.04em] text-white [text-shadow:0_2px_30px_rgba(0,0,0,.55)]" data-testid="today-light">{w.light[band.light]}</h1>
            <p className="mt-4 text-[clamp(18px,2vw,23px)] text-white">
              <span className="mr-2 inline-block h-3.5 w-3.5 rounded-full" style={{ background: LIGHT[band.light], boxShadow: `0 0 20px ${LIGHT[band.light]}` }} /> {w.until(band.until)}. {w.advice[band.light](band.cheapFrom)}
            </p>
            <div className="mt-8">
              <div className="relative flex h-5 gap-[2px]" aria-hidden>
                {Array.from({ length: STEPS }, (_, i) => <span key={i} className="flex-1 rounded-[3px]" style={{ background: LIGHT[lightAt(i, "HT")], opacity: i < Math.floor(hour * 2) ? 0.3 : 0.95 }} />)}
                <span className="absolute -inset-y-1.5 w-[4px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_#000]" style={{ left: `${(hour / 24) * 100}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[12.5px] tabular-nums text-white/80" aria-hidden>{["0", "6", "12", "18", "24"].map((h) => <span key={h}>{h}:00</span>)}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1180px] px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5 pb-6 pt-8">
          <h2 className="text-[30px] font-semibold tracking-[-0.025em] text-fg">{w.todo}</h2>
          <p className="text-right text-[15px] text-fg-dim" aria-live="polite">
            {got > 0 ? <>{w.earned} <motion.strong key={got} initial={{ scale: 1.5, color: "#fff" }} animate={{ scale: 1, color: "#3ee6b0" }} className="inline-block px-1 text-[26px] font-semibold tabular-nums">{inr(got, false)}</motion.strong></> : <><strong className="text-[26px] font-semibold tabular-nums text-solar">{inr(all, false)}</strong> {w.total}</>}
          </p>
        </div>
        <ul className="grid gap-4 md:grid-cols-3">
          {tasks.map((t, i) => {
            const ok = done.includes(t.id);
            return (
              <motion.li key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i, duration: 0.5 }} className={clsx("flex flex-col rounded-[24px] p-6 transition-colors duration-500", ok ? "bg-aurora/15" : "bg-graphite-3")}>
                <div className="flex items-start justify-between">
                  <t.icon size={32} weight="duotone" className={ok ? "text-aurora" : "text-solar"} />
                  <span className="text-[16px] font-semibold tabular-nums text-fg">{w.a(inr(t.v, false))}</span>
                </div>
                <h3 className="mt-6 text-[23px] font-semibold leading-tight tracking-[-0.02em] text-fg">{t.t.charAt(0).toUpperCase() + t.t.slice(1)}</h3>
                <p className="mb-6 mt-2 flex-1 text-[15px] leading-relaxed text-fg-dim">{t.d}</p>
                <div className="flex items-center gap-2">
                  <button type="button" aria-pressed={ok} onClick={() => setDone((x) => (ok ? x.filter((k) => k !== t.id) : [...x, t.id]))} className={clsx("inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-colors", ok ? "bg-transparent text-aurora ring-1 ring-aurora/50" : "bg-aurora text-ink")}>
                    <Check size={18} weight="bold" /> {ok ? `${w.done} · ${w.undo}` : w.didIt}
                  </button>
                  <Link href={t.href} aria-label={t.t} className="grid h-12 w-12 place-items-center rounded-full text-fg-dim ring-1 ring-white/15 hover:text-fg"><ArrowRight size={18} /></Link>
                </div>
              </motion.li>
            );
          })}
        </ul>

        <section className="mt-10 rounded-[24px] bg-graphite-2 p-6 ring-1 ring-white/[0.07] md:p-8" aria-label={w.ask}>
          <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-fg">{w.ask}</h2>
          <form className="mt-4 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); reply(q, false); }}>
            <button type="button" onClick={listen} aria-label={hearing ? w.listening : w.speak} className={clsx("grid h-14 w-14 shrink-0 place-items-center rounded-full", hearing ? "animate-pulse bg-carbon text-ink" : "bg-solar text-ink")}><Microphone size={24} weight="fill" /></button>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={hearing ? w.listening : w.askHint} aria-label={w.ask} className="h-14 min-w-0 flex-1 rounded-full bg-black/35 px-6 text-[16px] text-fg outline-none ring-1 ring-white/10 placeholder:text-fg-dim focus:ring-aurora/60" />
            <button type="submit" aria-label={w.send} className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/10 text-fg hover:bg-white/15"><PaperPlaneRight size={21} /></button>
          </form>
          <AnimatePresence mode="wait">
            {answer ? <motion.p key={answer} role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-[clamp(20px,2.4vw,28px)] font-medium leading-snug tracking-[-0.015em] text-fg">{answer}</motion.p> : null}
          </AnimatePresence>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px] text-fg ring-1 ring-white/15 hover:bg-white/5"><WhatsappLogo size={20} /> {w.share}</a>
          <button type="button" onClick={() => say(`${w.light[band.light]}, ${w.until(band.until)}. ${tasks.map((t) => t.t).join(". ")}.`)} className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px] text-fg ring-1 ring-white/15 hover:bg-white/5"><SpeakerHigh size={20} /> {w.listen}</button>
        </div>
        <p lang="en" className="mt-8 max-w-[90ch] text-[12.5px] leading-relaxed text-fg-dim">
          Example plant, so savings are estimates. Price bands follow Gujarat&apos;s HT tariff from April 2026; check yours. {ghi === null ? "Checking the forecast." : live ? "Sunlight forecast by Open-Meteo.com (CC BY 4.0)." : "Live forecast unavailable, using a clear-sky estimate."} Voice questions use your browser&apos;s speech service.
        </p>
      </div>
    </div>
  );
}

function Stars() {
  return <div aria-hidden className="absolute inset-0">{Array.from({ length: 70 }, (_, i) => <span key={i} className="absolute rounded-full bg-white" style={{ left: `${(i * 61.8) % 100}%`, top: `${(i * 37.3) % 70}%`, width: 1 + (i % 3), height: 1 + (i % 3), opacity: 0.25 + ((i * 7) % 10) / 16 }} />)}</div>;
}
function Skyline() {
  return (
    <svg aria-hidden viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[42%] w-full">
      <path fill="#0b1513" opacity="0.55" d="M0 220V130h70V84h22v46h70l46-34v34l46-34v34l46-34v34h130V70h18v60h120l60-30 60 30h90V96h26v34h150l44-32v32l44-32v32l44-32v32h110V64h20v66h170v90z" />
      <path fill="#0b1110" d="M0 220v-52h120l38-30v30l38-30v30l38-30v30h120V96h24v72h170v-28h90v28h110l40-30v30l40-30v30l40-30v30h160v-58h22v58h130v-24h100v24h200v52z" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} fill="#1d4b86" opacity="0.9" d={`M${500 + i * 10} 138l8-9h1l-8 9z`} />)}
    </svg>
  );
}
