"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Buildings,
  ChartLineUp,
  Cube,
  Factory,
  Fire,
  Leaf,
  Lightning,
  MapTrifold,
  Play,
  ShieldCheck,
  SolarPanel,
  Stethoscope,
} from "@phosphor-icons/react";
import { NovaMark } from "@/components/shell/NovaMark";
import { startDemo } from "@/lib/demo/script";
import { AttractPrompt } from "./AttractPrompt";
import { PlantStory } from "./PlantStory";
import { cityOverview, type CityOverview } from "@/nova/api";
import { inr, num } from "@/nova/format";

const CityScene = dynamic(() => import("./CityScene").then((m) => m.CityScene), { ssr: false, loading: () => null });

function useCountUp(target: number | null, ms = 1600) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (target === null) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.8, delay, ease: [0.2, 0, 0, 1] }} className={className}>
      {children}
    </motion.div>
  );
}

function TopBar() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={clsx("fixed inset-x-0 top-0 z-[70] transition-colors duration-500", solid ? "border-b border-white/[0.06] bg-[#050a09]/80 backdrop-blur-xl" : "bg-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="NovaStar, home">
          <NovaMark size={26} />
          <span className="text-[18px] font-semibold tracking-[-0.02em] text-fg">
            Nova<span className="text-grad-aurora">Star</span>
          </span>
        </Link>
        <nav aria-label="Sections" className="ml-4 hidden items-center gap-1 text-[13.5px] text-fg-dim md:flex">
          {[
            ["City", "/city"],
            ["Grid", "/grid"],
            ["Carbon", "/ledger"],
            ["Plant", "/floor"],
          ].map(([l, h]) => (
            <Link key={h} href={h} className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/[0.06] hover:text-fg">
              {l}
            </Link>
          ))}
        </nav>
        <Link href="/city" className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-[13px] font-medium text-ink transition-colors hover:bg-white">
          Open NovaStar <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </div>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note: string; tone: string }) {
  return (
    <div className="min-w-0 px-4 py-3 md:px-6">
      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-faint">{label}</div>
      <div className={clsx("mt-1 text-[clamp(22px,2.6vw,34px)] font-semibold tracking-[-0.03em] tabular-nums", tone)}>{value}</div>
      <div className="text-[11.5px] text-fg-faint">{note}</div>
    </div>
  );
}

function Hero({ data, offline }: { data: CityOverview | null; offline: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const heroVisible = useInView(ref, { margin: "0px 0px -15% 0px" });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const t = useCountUp(data ? data.totals.tco2e : null);
  const av = useCountUp(data ? data.totals.microgrid_tco2e_avoided_per_year : null);
  const sv = useCountUp(data ? data.totals.microgrid_cost_saved_inr_per_year : null);
  const share = data && data.totals.tco2e ? data.totals.scope2_tco2e / data.totals.tco2e : 0;

  return (
    <section ref={ref} className="relative flex min-h-[100svh] flex-col overflow-hidden">
      <div className="absolute inset-0">
        <CityScene reduce={reduce} active={heroVisible} />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(80rem_40rem_at_15%_30%,rgb(5_10_9/0.85),transparent_60%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[70%] bg-gradient-to-r from-[#050a09]/75 via-[#050a09]/35 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#0b1110] to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#050a09] to-transparent" />

      <motion.div style={{ y, opacity: fade }} className="relative mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center px-5 pb-10 pt-28 md:px-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="inline-flex w-fit items-center gap-2 rounded-full border border-aurora/25 bg-aurora/[0.07] px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-aurora backdrop-blur">
          <span className="ns-pulse h-1.5 w-1.5 rounded-full bg-aurora" /> Sustainability &amp; CleanTech
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.1, ease: [0.2, 0, 0, 1] }}
          className="mt-6 max-w-[15ch] text-[clamp(42px,7.2vw,96px)] font-semibold leading-[0.95] tracking-[-0.045em] text-fg"
        >
          Clean power for India&apos;s <span className="text-grad-aurora">industrial clusters.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.35 }} className="mt-6 max-w-[56ch] text-[clamp(15px,1.4vw,18px)] leading-relaxed text-fg-dim">
          NovaStar plans solar, storage and grid power for factories and whole clusters, keeps the Scope 1 and 2 account that goes with it, and watches
          the machines that use the power. Smart-city scale, down to a single bearing.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5 }} className="mt-8 flex flex-wrap gap-3">
          <Link href="/city" className="group inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-[#b8f7e2] to-aurora px-6 text-[14.5px] font-semibold text-ink shadow-[0_10px_40px_-10px_rgb(62_230_176/0.7)] transition-transform hover:-translate-y-0.5">
            Explore the city <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link href="/grid" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 text-[14.5px] font-medium text-fg backdrop-blur transition-colors hover:bg-white/[0.08]">
            <Lightning size={16} weight="fill" className="text-solar" /> Run the optimiser
          </Link>
          <button type="button" onClick={() => startDemo()} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 text-[14.5px] font-medium text-fg backdrop-blur transition-colors hover:bg-white/[0.08]">
            <Play size={14} weight="fill" /> Watch it work
          </button>
        </motion.div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.7 }} className="relative px-5 pb-6 md:px-8">
        <div className="glass mx-auto grid max-w-[1320px] grid-cols-2 divide-white/[0.07] overflow-hidden rounded-[20px] md:grid-cols-4 md:divide-x">
          {data ? (
            <>
              <Stat label="Emissions tracked" value={`${num(t)} t`} note={`${data.totals.factories} factories · ${data.period_months} months`} tone="text-fg" />
              <Stat label="Electricity share" value={`${Math.round(share * 100)}%`} note="Scope 2, reachable by microgrids" tone="text-battery" />
              <Stat label="Microgrid potential" value={`${num(av)} t/yr`} note="CO₂e avoided, modelled" tone="text-aurora" />
              <Stat label="Bill savings" value={inr(sv)} note="per year, indicative" tone="text-solar" />
            </>
          ) : (
            <div className="col-span-full px-6 py-4 font-mono text-[12px] text-fg-faint">
              {offline ? "Live totals need the carbon service: npm run dev:api" : "Reading the cluster totals…"}
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}

const SCALES = [
  { k: "01", title: "City", icon: MapTrifold, href: "/city", tone: "text-battery", ring: "ring-battery/25 bg-battery/10", body: "Nine Gujarat clusters as smart-city districts. Emissions on the map, a shared microgrid sized for each, a regulator view with a privacy floor.", more: [["Regulator rollup", "/regulator"], ["CO₂ exchange", "/co2-exchange"]] },
  { k: "02", title: "Grid", icon: Lightning, href: "/grid", tone: "text-solar", ring: "ring-solar/25 bg-solar/10", body: "An exact linear programme dispatches solar, battery and grid in 96 fifteen-minute steps, for cost, demand peaks and carbon at once.", more: [["Plant energy", "/energy"], ["Solar roof planner", "/growth"]] },
  { k: "03", title: "Carbon", icon: Leaf, href: "/ledger", tone: "text-aurora", ring: "ring-aurora/25 bg-aurora/10", body: "Scope 1 and 2 traced to the fuel with cited factors. Hotspots, a what-if simulator and a costed action plan to bring them down.", more: [["Emission hotspots", "/hotspots"], ["Action plan", "/plan"]] },
  { k: "04", title: "Plant", icon: Factory, href: "/floor", tone: "text-carbon", ring: "ring-carbon/25 bg-carbon/10", body: "The shop floor in 3D. Machines that listen to themselves, diagnose a failing bearing with evidence and price the repair before it breaks.", more: [["Digital twins", "/twins/cnc-04"], ["Diagnosis", "/diagnosis"]] },
];

const FLOW = [
  { icon: Factory, title: "Measure the plant", body: "Nine metered consumers. 12% of the day does no work: idle machines, leaking air." },
  { icon: SolarPanel, title: "Optimise the microgrid", body: "Solar first, battery for the peak, grid when it is cheap and clean." },
  { icon: ChartLineUp, title: "Account for carbon", body: "Every tonne per fuel, per month, against a cited factor." },
  { icon: Buildings, title: "Plan the city", body: "Roll it up per cluster and size one shared plant per district." },
];

const MODULES = [
  "Microgrid optimiser", "City view", "Scope 1 & 2 ledger", "Emission hotspots", "What-if simulator", "Costed action plan", "CO₂ exchange", "Regulator rollup",
  "BRSR report", "Consent ledger", "Solar roof planner", "Plant energy", "Demand guard", "Digital twins", "Diagnosis", "Repair decision", "OEE", "Line flow",
  "Visual inspection", "Signal workbench", "Health record", "Andon screen", "Carbon API", "Plant API", "Deployment planner",
];

export function NovaLanding() {
  const [data, setData] = useState<CityOverview | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    cityOverview()
      .then(setData)
      .catch(() => setOffline(true));
  }, []);

  return (
    <main className="landing bg-[#0b1110]">
      <TopBar />
      <AttractPrompt />
      <Hero data={data} offline={offline} />

      {/* Scales */}
      <section className="ns-aurora relative mx-auto max-w-[1320px] px-5 py-24 md:px-8 md:py-32">
        <Reveal>
          <div className="ns-kicker">One platform, four scales</div>
          <h2 className="mt-3 max-w-[22ch] text-[clamp(30px,4.4vw,56px)] font-semibold leading-[1.02] tracking-[-0.04em] text-fg">
            From the district map <span className="text-grad-solar">to a single bearing.</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {SCALES.map((s, i) => (
            <Reveal key={s.k} delay={i * 0.06}>
              <div className="ns-card ns-card-hover group h-full p-6 md:p-7">
                <div className="flex items-start justify-between">
                  <span className={clsx("grid h-11 w-11 place-items-center rounded-[14px] ring-1", s.ring, s.tone)}>
                    <s.icon size={22} weight="duotone" />
                  </span>
                  <span className="font-mono text-[11px] text-fg-faint">{s.k}</span>
                </div>
                <h3 className="mt-6 text-[26px] font-semibold tracking-[-0.03em] text-fg">{s.title}</h3>
                <p className="mt-2 max-w-[48ch] text-[14.5px] leading-relaxed text-fg-dim">{s.body}</p>
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <Link href={s.href} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-[13px] font-medium text-ink transition-colors hover:bg-white">
                    Open {s.title.toLowerCase()} <ArrowUpRight size={14} weight="bold" />
                  </Link>
                  {s.more.map(([l, h]) => (
                    <Link key={h} href={h} className="inline-flex h-9 items-center rounded-full border border-white/12 px-3.5 text-[12.5px] text-fg-dim transition-colors hover:border-white/25 hover:text-fg">
                      {l}
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Flow */}
      <section className="relative border-y border-white/[0.05] bg-[#08100d] py-24 md:py-28">
        <div className="mx-auto max-w-[1320px] px-5 md:px-8">
          <Reveal>
            <div className="ns-kicker">How the energy flows</div>
            <h2 className="mt-3 max-w-[24ch] text-[clamp(28px,3.8vw,48px)] font-semibold leading-[1.04] tracking-[-0.035em] text-fg">
              Cut the waste first. <span className="text-grad-aurora">Then cut the carbon in the cheapest kilowatt-hours.</span>
            </h2>
          </Reveal>
          <div className="relative mt-14 grid gap-4 md:grid-cols-4">
            <svg aria-hidden className="pointer-events-none absolute left-0 right-0 top-[34px] hidden h-2 w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 2">
              <line x1="4" x2="96" y1="1" y2="1" stroke="#3ee6b0" strokeOpacity="0.5" strokeWidth="0.3" className="ns-flow" vectorEffect="non-scaling-stroke" />
            </svg>
            {FLOW.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.1}>
                <div className="relative">
                  <div className="relative z-10 grid h-[68px] w-[68px] place-items-center rounded-[20px] border border-aurora/25 bg-[#0b1714] text-aurora shadow-[0_0_40px_-10px_rgb(62_230_176/0.6)]">
                    <f.icon size={28} weight="duotone" />
                  </div>
                  <div className="mt-5 font-mono text-[11px] text-fg-faint">Step {i + 1}</div>
                  <h3 className="mt-1 text-[19px] font-semibold tracking-[-0.02em] text-fg">{f.title}</h3>
                  <p className="mt-2 max-w-[30ch] text-[14px] leading-relaxed text-fg-dim">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PlantStory />

      {/* Modules marquee */}
      <section className="py-20">
        <Reveal className="mx-auto max-w-[1320px] px-5 md:px-8">
          <div className="ns-kicker">Everything inside</div>
          <h2 className="mt-3 text-[clamp(26px,3.2vw,40px)] font-semibold tracking-[-0.035em] text-fg">25 workspaces in one interface.</h2>
        </Reveal>
        <div className="mt-10 space-y-3">
          {[0, 1].map((row) => (
            <div key={row} className="marquee-row">
              <div className={clsx("marquee-track gap-3", row === 1 && "marquee-reverse")}>
                {[0, 1].flatMap(() => [...MODULES.slice(row * 7), ...MODULES.slice(0, row * 7)]).map((m, i) => (
                  <span key={`${m}-${i}`} className="mx-1.5 inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.025] px-5 text-[14px] text-fg-dim">
                    <span className={clsx("h-1.5 w-1.5 rounded-full", ["bg-aurora", "bg-solar", "bg-battery", "bg-carbon"][i % 4])} /> {m}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Honest + built from */}
      <section className="mx-auto grid max-w-[1320px] gap-4 px-5 pb-24 md:grid-cols-[1.1fr_1fr] md:px-8">
        <Reveal>
          <div className="ns-card h-full p-7">
            <div className="flex items-center gap-2 text-aurora">
              <ShieldCheck size={20} weight="duotone" />
              <span className="ns-kicker !text-aurora">Honest by design</span>
            </div>
            <h3 className="mt-4 text-[24px] font-semibold tracking-[-0.03em] text-fg">Every number says where it came from.</h3>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                ["observed", "border-aurora/50 text-aurora"],
                ["calculated", "border-battery/50 text-battery"],
                ["simulated", "border-solar/50 text-solar"],
                ["inferred", "border-gridline/50 text-gridline"],
              ].map(([k, c]) => (
                <span key={k} className={clsx("rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em]", c)}>
                  {k}
                </span>
              ))}
            </div>
            <ul className="mt-5 space-y-2 text-[14px] leading-relaxed text-fg-dim">
              <li>Factories and the demo plant are synthetic. Emission factors are cited: CEA v19.0 and IPCC 2006.</li>
              <li>The hub&apos;s solar is a clear-sky model; the roof planner uses PVGIS. Tariffs are editable demo values.</li>
              <li>Clusters with fewer than three factories are shown without numbers.</li>
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="ns-card h-full p-7">
            <div className="ns-kicker">Built from</div>
            <div className="mt-5 space-y-4">
              {[
                { icon: Stethoscope, t: "Karkhana AI engine", b: "Plant energy, DSP diagnosis, 3D twins, repair economics.", c: "text-carbon" },
                { icon: Fire, t: "Induscope carbon model", b: "120 factories, Scope 1/2 maths, hotspots, action plans, CO₂ exchange.", c: "text-solar" },
                { icon: BatteryCharging, t: "NovaStar optimiser", b: "Dispatch LP, cluster microgrid sizing, the city view and this interface.", c: "text-aurora" },
              ].map((x) => (
                <div key={x.t} className="flex gap-4">
                  <span className={clsx("grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-white/[0.04] ring-1 ring-white/10", x.c)}>
                    <x.icon size={19} weight="duotone" />
                  </span>
                  <div>
                    <div className="text-[15px] font-medium text-fg">{x.t}</div>
                    <div className="text-[13.5px] text-fg-dim">{x.b}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-white/[0.05]">
        <div aria-hidden className="ns-grid absolute inset-0" />
        <div aria-hidden className="absolute left-1/2 top-0 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-aurora/10 blur-[120px]" />
        <Reveal className="relative mx-auto max-w-[900px] px-5 py-28 text-center">
          <NovaMark size={54} className="mx-auto" />
          <h2 className="mt-6 text-[clamp(32px,5vw,64px)] font-semibold leading-[1] tracking-[-0.045em] text-fg">
            See your cluster&apos;s <span className="text-grad-aurora">cleanest kilowatt-hour.</span>
          </h2>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/city" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-[#b8f7e2] to-aurora px-6 text-[14.5px] font-semibold text-ink">
              Open the city view <ArrowRight size={16} weight="bold" />
            </Link>
            <Link href="/twins/cnc-04" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 px-6 text-[14.5px] text-fg hover:bg-white/[0.06]">
              <Cube size={16} /> Walk a digital twin
            </Link>
          </div>
        </Reveal>
        <footer className="relative mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 border-t border-white/[0.05] px-5 py-6 text-[12px] text-fg-faint md:px-8">
          <span className="flex items-center gap-2">
            <NovaMark size={16} /> NovaStar · carbon-aware microgrids for industrial clusters
          </span>
          <span className="font-mono">Synthetic demo data · cited emission factors</span>
        </footer>
      </section>
    </main>
  );
}
