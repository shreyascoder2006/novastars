"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import clsx from "clsx";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, Command, LightningSlash, Play } from "@phosphor-icons/react";
import { hero, heroStage } from "./HeroScene";
import { EnterButton, PersonaSection } from "./Personas";
import { NoonSection } from "./NoonSection";
import { Bento } from "./Bento";
import { startDemo } from "@/lib/demo/script";
import { AttractPrompt } from "./AttractPrompt";
import { TourPicker } from "./TourPicker";

const HeroScene = dynamic(() => import("./HeroScene").then((m) => m.HeroScene), { ssr: false, loading: () => null });

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

/* Figures are quoted from the sources named beside them (research plan sources S8, S12, S18). */
const STATEMENT =
  "Three in four Indian factories have fewer than five paid workers. Together, small firms ship 48.6% of the country's exports. Only about one in seven uses any AI. Noonshift is built for the rest: the power they pay for, the machines they own, the rupees and carbon they can save.";
const SOURCES = ["Swarajya, India's productivity problem lies in its smallest factories", "PIB MSME factsheet, 2026", "Analytics India Magazine, MSME AI adoption"];

/* Pictures of the running product, not mock-ups. */
const SHOWCASE = [
  { href: "/blackout", img: "/landing/blackout.jpg", name: "Blackout", line: "Cut the power. See what stays on." },
  { href: "/today", img: "/landing/today.jpg", name: "Today", line: "Is power cheap right now?" },
  { href: "/wave", img: "/landing/wave.jpg", name: "Noon Wave", line: "A whole cluster moves with the sun." },
  { href: "/xray", img: "/landing/xray.jpg", name: "Bill X-ray", line: "Find what your bill hides." },
  { href: "/sunscan", img: "/landing/sunscan.jpg", name: "SunScan", line: "Spot the dust on your solar roof." },
  { href: "/city", img: "/landing/city.jpg", name: "City map", line: "Every cluster, seen from above." },
];

const CAPTIONS = [
  { at: [0.15, 0.27], title: "Morning. Make a plan.", body: "Noonshift reads the sun forecast and finds the cheapest hours for your heavy machines." },
  { at: [0.29, 0.45], title: "Noon. Power is at its cheapest.", body: "Since April 2026, Gujarat's HT tariff rewards factories for running from 11:00 to 15:00." },
  { at: [0.48, 0.68], title: "Afternoon. A machine starts to fail.", body: "Noonshift hears the worn bearing early, while the repair is still small." },
  { at: [0.86, 1.01], title: "Night. The grid fails. You don't.", body: "Solar and battery keep the work that matters running." },
];
const STILLS = ["dawn", "inside", "machine", "night"];
const stillAt = (p: number) => (p < 0.22 ? 0 : p < 0.46 ? 1 : p < 0.74 ? 2 : 3);

const wideQuery = "(min-width: 768px)";
const watchWide = (cb: () => void) => {
  const m = window.matchMedia(wideQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function Landing() {
  const reduce = !!useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(() => heroStage(0));
  const [still, setStill] = useState(0);
  const clock = useRef<HTMLSpanElement>(null);
  // phones cross-fade real stills of the same shot, which stays smooth on any handset
  const wideScreen = useSyncExternalStore(watchWide, () => window.matchMedia(wideQuery).matches, () => false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let lenis: Lenis | null = null;
    const tick = (t: number) => lenis?.raf(t * 1000);
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ motion: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 768px)" }, (c) => {
        const { motion, wide } = c.conditions as { motion: boolean; wide: boolean };

        /* ---- hero: pinned, scrubbed ---- */
        let last = -1;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: "#hero",
            start: "top top",
            end: motion ? "+=480%" : "+=1",
            pin: motion,
            scrub: motion ? 0.7 : false,
            onUpdate: (self) => {
              hero.p = self.progress;
              const s = heroStage(self.progress);
              const key = Math.round(s.severity * 10) + (s.near ? 20 : 0) + (s.power === "grid" ? 0 : s.power === "dark" ? 40 : 80);
              if (key !== last) {
                last = key;
                setStage(s);
              }
              setStill(stillAt(self.progress));
            },
          },
        });
        if (motion) {
          tl.to("#hero-copy", { autoAlpha: 0, y: -60, duration: 0.08, ease: "none" }, 0.04);
          tl.fromTo("#hero-clock", { opacity: 0 }, { opacity: 1, duration: 0.04, ease: "none" }, 0.12);
          CAPTIONS.forEach((cap, i) => {
            tl.fromTo(`#cap-${i}`, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.03, ease: "none" }, cap.at[0]);
            if (i < CAPTIONS.length - 1) tl.to(`#cap-${i}`, { autoAlpha: 0, y: -30, duration: 0.02, ease: "none" }, cap.at[1] - 0.02);
          });
          tl.fromTo("#hero-progress", { scaleX: 0 }, { scaleX: 1, ease: "none", duration: 1 }, 0);
        }

        /* ---- statement: words scrub from dim to lit ---- */
        if (motion) {
          gsap.fromTo(".st-word", { opacity: 0.12 }, { opacity: 1, stagger: 0.04, ease: "none", scrollTrigger: { trigger: "#statement", start: "top top", end: "+=140%", pin: true, scrub: 0.5 } });
        }

        /* ---- twins: pinned horizontal track ---- */
        const track = el.querySelector<HTMLElement>("#twin-track");
        if (motion && wide && track) {
          const dist = () => track.scrollWidth - window.innerWidth + 48;
          const h = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: "#twins", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } });
          gsap.utils.toArray<HTMLElement>(".twin-img").forEach((img) => {
            gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: img, containerAnimation: h, start: "left right", end: "right left", scrub: true } });
          });
        }

        /* ---- reveals ---- */
        gsap.utils.toArray<HTMLElement>(".reveal").forEach((r) => {
          gsap.fromTo(r, { opacity: motion ? 0 : 1, y: motion ? 28 : 0 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: r, start: "top 88%" } });
        });
      });
    }, el);
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, [reduce]);

  const words = STATEMENT.split(" ");

  return (
    <div ref={root} className="landing landing-plate relative w-full max-w-full overflow-x-clip bg-[#0b0d0e]">
      <Nav />

      {/* ================= HERO (pinned) ================= */}
      <div>{/* GSAP re-parents a pinned section, so it gets a parent React never reorders */}
      <section id="hero" className="relative h-[100dvh] w-full overflow-hidden" aria-label="Noonshift">
        <div className="absolute inset-0 bg-[#1b2a44]">
          {STILLS.map((n, k) => (wideScreen && k > 0 ? null : <Image key={n} src={wideScreen ? `/landing/${n}.jpg` : `/landing/${n}-tall.jpg`} alt="" fill preload={k === 0} sizes="100vw" className="object-cover transition-[opacity,scale] duration-[1200ms]" style={{ opacity: wideScreen || still === k ? 1 : 0, scale: still === k ? 1.04 : 1 }} />))}
          {wideScreen ? <div className="absolute inset-0"><HeroScene stage={stage} reduce={reduce} clockRef={clock} /></div> : null}
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[70%] bg-gradient-to-b from-[#071226]/70 via-[#071226]/25 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-black/80 to-transparent" />

        <div id="hero-copy" className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-5 pt-[15vh] text-center md:pt-[16vh]">
          <h1 className="font-headline text-[clamp(2.6rem,6vw,6rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-white [text-shadow:0_2px_40px_rgba(4,12,28,.55)]">
            Know what your factory wastes.
          </h1>
          <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-white [text-shadow:0_1px_16px_rgba(4,12,28,.8)] md:text-[21px]">
            Cheaper power, less carbon and fewer breakdowns for India&apos;s small factories.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <EnterButton className="group inline-flex h-14 items-center gap-3 rounded-full bg-white pl-7 pr-2.5 text-[16.5px] font-semibold text-ink transition-transform duration-300 hover:scale-[1.03]">
              Enter the plant
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white transition-transform duration-500 group-hover:translate-x-0.5"><ArrowRight size={16} weight="bold" /></span>
            </EnterButton>
            <button type="button" onClick={() => startDemo()} className="inline-flex h-14 items-center gap-2.5 rounded-full bg-black/35 px-6 text-[16px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/55">
              <Play size={15} weight="fill" /> Watch it work
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-10 md:px-12 md:pb-14">
          <div className="relative mx-auto flex h-[190px] max-w-[1400px] items-end justify-between">
            {CAPTIONS.map((c, i) => (
              <div key={c.title} id={`cap-${i}`} className="invisible absolute bottom-0 left-0 max-w-[640px] opacity-0">
                <h2 className="font-headline text-[clamp(2rem,4vw,3.6rem)] font-semibold leading-[1] tracking-[-0.035em] text-white [text-shadow:0_2px_24px_rgba(0,0,0,.6)]">{c.title}</h2>
                <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-white [text-shadow:0_1px_12px_rgba(0,0,0,.8)]">{c.body}</p>
                {i === CAPTIONS.length - 1 ? <Link href="/blackout" className="pointer-events-auto mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15.5px] font-semibold text-ink"><LightningSlash size={18} weight="fill" /> Try a power cut</Link> : null}
              </div>
            ))}
            <span id="hero-clock" aria-hidden className="ml-auto hidden font-headline text-[64px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-white opacity-0 [text-shadow:0_2px_24px_rgba(0,0,0,.6)] md:block"><span ref={clock}>07:00</span></span>
          </div>
          <div className="mx-auto mt-7 h-[3px] max-w-[1400px] overflow-hidden rounded-full bg-white/25">
            <div id="hero-progress" className="h-full origin-left scale-x-0 rounded-full bg-[#ffc86b]" />
          </div>
        </div>
      </section>
      </div>

      <PersonaSection />

      {/* ================= STATEMENT (pinned scrub) ================= */}
      <div>{/* GSAP re-parents a pinned section, so it gets a parent React never reorders */}
      <section id="statement" className="relative flex min-h-[100dvh] items-center px-5 md:px-12" aria-label="Why this matters">
        <Image src="/landing/inside.jpg" alt="" fill sizes="100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#0b0d0e] via-[#0b0d0e]/80 to-[#0b0d0e]" />
        <div className="relative mx-auto w-full max-w-6xl">
          <p className="font-headline text-[clamp(1.9rem,4.2vw,4rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-fg">
            {words.map((w, i) => (
              <span key={i} className="st-word">
                {w}{" "}
              </span>
            ))}
          </p>
          <ol className="mt-10 flex flex-col gap-1.5 text-[13px] text-fg-dim md:flex-row md:gap-8">
            {SOURCES.map((s, i) => (
              <li key={s}>
                [{i + 1}] {s}
              </li>
            ))}
          </ol>
        </div>
      </section>
      </div>

      {/* ================= TWINS (pinned horizontal) ================= */}
      <div>
      <section id="twins" className="relative flex min-h-[100dvh] flex-col justify-center overflow-hidden py-16 md:py-0" aria-label="Features">
        <h2 className="mx-auto mb-8 w-full max-w-[1400px] px-5 font-headline text-[clamp(2.4rem,5vw,4.8rem)] font-semibold leading-none tracking-[-0.04em] text-fg md:mb-10 md:px-12">See it, then use it.</h2>
        <div id="twin-track" className="flex w-full flex-col gap-5 px-5 md:w-max md:flex-row md:px-12">
          {SHOWCASE.map((t) => (
            <Link key={t.href} href={t.href} className="group relative block h-[56vw] min-h-[260px] w-full overflow-hidden rounded-[30px] bg-[#111415] md:h-[64vh] md:w-[62vw] lg:w-[56vw]">
              <Image src={t.img} alt={`${t.name} in Noonshift`} fill sizes="(min-width: 1024px) 56vw, 92vw" className="twin-img object-cover" />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-6 md:p-9">
                <span>
                  <span className="block font-headline text-[clamp(2rem,3.6vw,3.6rem)] font-semibold leading-none tracking-[-0.035em] text-white">{t.name}</span>
                  <span className="mt-2 block text-[16px] text-white md:text-[19px]">{t.line}</span>
                </span>
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:rotate-45"><ArrowUpRight size={21} weight="bold" /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      </div>

      <NoonSection />

      <TourPicker />

      {/* ================= BENTO ================= */}
      <section className="relative px-4 py-20 md:px-8 md:py-28" aria-labelledby="bento-h">
        <div className="mx-auto max-w-[1400px]">
          <div className="reveal mb-10 grid grid-cols-1 items-end gap-6 md:grid-cols-[1.2fr_1fr]">
            <h2 id="bento-h" className="font-headline text-[clamp(2rem,4.4vw,4.2rem)] font-semibold leading-[1.0] tracking-[-0.035em] text-fg">
              Not screenshots. Instruments.
            </h2>
            <p className="max-w-[46ch] text-[15.5px] leading-relaxed text-fg-dim">Every tile below is running the product&apos;s own code: the DSP engine, the line model, the solar geometry and the plant server.</p>
          </div>
          <Bento />
        </div>
      </section>

      {/* ================= ACTION ================= */}
      <section className="relative overflow-hidden border-t border-white/[0.07] px-5 pb-10 pt-24 md:px-12 md:pt-32" aria-labelledby="cta-h">
        <Image src="/landing/night.jpg" alt="" fill sizes="100vw" className="object-cover object-[50%_30%]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#0b0d0e] via-[#0b0d0e]/35 via-35% to-[#0b0d0e] to-80%" />
        <div className="relative mx-auto max-w-[1400px]">
          <h2 id="cta-h" className="reveal font-headline text-[clamp(2.6rem,7.5vw,7.5rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-fg">
            Cut what&apos;s wasted.
            <br />
            <span>Then build what&apos;s next.</span>
          </h2>
          <div className="reveal mt-10 flex flex-wrap gap-3">
            <EnterButton className="group inline-flex h-14 items-center gap-2 rounded-full bg-paper pl-7 pr-2 text-[16px] font-semibold text-ink transition-transform duration-300 hover:scale-[1.03]">
              Enter the plant
              <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-paper">
                <ArrowRight size={17} weight="bold" />
              </span>
            </EnterButton>
            <Link href="/grid" className="inline-flex h-14 items-center rounded-full border border-white/15 px-7 text-[16px] font-medium text-fg hover:bg-white/[0.06]">
              Plan clean power
            </Link>
          </div>

          <footer className="mt-[34vh] grid grid-cols-2 gap-10 border-t border-white/[0.07] pt-10 text-[14px] md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div className="col-span-2 md:col-span-1">
              <div className="font-display text-[22px] font-bold uppercase tracking-[0.16em] text-fg">Noonshift</div>
              <p className="mt-3 max-w-[36ch] leading-relaxed text-fg-faint">Clean power for India&apos;s industrial clusters. The factories, demo plant and prices are synthetic and labelled as such. Plant tools built on our own Karkhana AI.</p>
            </div>
            <FooterCol title="Plan" links={[["/noon", "Noon Dial"], ["/wave", "Noon Wave"], ["/today", "Today"], ["/xray", "Bill X-ray"], ["/autopilot", "Autopilot"], ["/blackout", "Blackout"], ["/bill", "Bill to plan"], ["/sunscan", "SunScan"], ["/grid", "Microgrid optimiser"], ["/growth", "Solar roof planner"], ["/energy", "Plant energy"]]} />
            <FooterCol title="Reduce" links={[["/ledger", "Carbon ledger"], ["/hotspots", "Emission hotspots"], ["/simulate", "What-if simulator"], ["/plan", "Action plan"]]} />
            <FooterCol title="Maintain" links={[["/twins/cnc-04", "Digital twins"], ["/diagnosis", "Diagnosis"], ["/maintenance", "Repair decision"], ["/owner", "Owner phone"]]} />
          </footer>
          <p className="mt-10 flex items-center gap-2 font-mono text-[10.5px] uppercase text-fg-faint">
            <Command size={12} /> K opens the command palette inside the plant
          </p>
        </div>
      </section>
      <AttractPrompt />
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-fg-faint">{title}</div>
      <ul className="mt-4 flex flex-col gap-2.5">
        {links.map(([h, l]) => (
          <li key={h}>
            <Link href={h} className="text-fg-dim transition-colors hover:text-fg">
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Nav() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 30);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav aria-label="Main" className={clsx("glass pointer-events-auto flex items-center gap-1 rounded-full py-1.5 pl-5 pr-1.5 transition-shadow duration-500", solid && "shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]")}>
        <Link href="/" className="mr-3 font-display text-[17px] font-bold uppercase tracking-[0.18em] text-fg" aria-label="Noonshift, home">
          Noonshift
        </Link>
        {[
          ["/today", "Today"],
          ["/blackout", "Blackout"],
          ["/city", "City map"],
          ["/ledger", "Carbon"],
        ].map(([h, l]) => (
          <Link key={h} href={h} className="hidden rounded-full px-3.5 py-2 text-[13.5px] text-fg-dim transition-colors hover:bg-white/[0.06] hover:text-fg sm:inline-block">
            {l}
          </Link>
        ))}
        <EnterButton className="ml-2 inline-flex h-10 items-center rounded-full bg-paper px-5 text-[14px] font-semibold text-ink">
          Enter the plant
        </EnterButton>
      </nav>
    </header>
  );
}
