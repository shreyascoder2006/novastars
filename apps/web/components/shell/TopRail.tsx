"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowCounterClockwise,
  ArrowsLeftRight,
  Bank,
  BellRinging,
  Briefcase,
  CaretDown,
  ChartBar,
  ChatCircleText,
  ClockAfternoon,
  Drone,
  Receipt,
  Code,
  Command,
  Cpu,
  Crosshair,
  Cube,
  DeviceMobile,
  Eye,
  Factory,
  FilmStrip,
  Fire,
  FlowArrow,
  Gauge,
  GearSix,
  GraduationCap,
  Handshake,
  Leaf,
  Lightning,
  LightningSlash,
  Scan,
  List,
  ListChecks,
  MapTrifold,
  Package,
  Plug,
  Plus,
  Pulse,
  Robot,
  Seal,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Sun,
  Table,
  Television,
  Toolbox,
  UploadSimple,
  Waveform,
  Waves,
  Wrench,
  X,
} from "@phosphor-icons/react";
import { openPalette } from "./CommandPalette";
import { startDemo } from "@/lib/demo/script";
import { usePlantStore } from "@/lib/store";
import { useFeed } from "@/lib/agents/feed";
import { SyncBadge } from "./SyncBadge";
import { RoleChip, AlertBell } from "./RoleGate";
import { openAsk } from "@/components/assistant/AskPanel";
import { NovaMark } from "./NovaMark";

type Item = { href: string; label: string; desc: string; icon: typeof Cube; match?: string };
type Group = { label: string; blurb: string; items: Item[] };

export const GROUPS: Group[] = [
  {
    label: "City",
    blurb: "Industrial clusters as smart-city districts",
    items: [
      { href: "/wave", label: "Noon Wave", desc: "A whole cluster shifts to the sun, in 3D", icon: Waves },
      { href: "/city", label: "City view", desc: "Clusters, emissions and shared microgrids on the map", icon: MapTrifold },
      { href: "/regulator", label: "Regulator rollup", desc: "State and cluster totals with a privacy floor", icon: Bank },
      { href: "/co2-exchange", label: "CO₂ exchange", desc: "Match capturable CO₂ to nearby buyers", icon: ArrowsLeftRight },
      { href: "/portfolio", label: "Portfolio", desc: "Every factory a consultant advises", icon: Briefcase },
      { href: "/consent", label: "Consent ledger", desc: "Who shares data, who stays anonymised", icon: Handshake },
    ],
  },
  {
    label: "Grid",
    blurb: "Microgrid optimisation for plants and clusters",
    items: [
      { href: "/autopilot", label: "Autopilot", desc: "Let the plant save power by itself", icon: Robot },
      { href: "/noon", label: "Noon Dial", desc: "Move jobs to the cheapest, sunniest hours", icon: ClockAfternoon },
      { href: "/xray", label: "Bill X-ray", desc: "See the avoidable charges in your bill", icon: Scan },
      { href: "/blackout", label: "Blackout", desc: "Test a power cut on your plant, in 3D", icon: LightningSlash },
      { href: "/bill", label: "Bill to plan", desc: "One bill photo to a solar and battery plan", icon: Receipt },
      { href: "/sunscan", label: "SunScan", desc: "Find dust and damage on solar panels", icon: Drone },
      { href: "/grid", label: "Microgrid optimiser", desc: "Solar, battery and grid dispatched by linear programme", icon: Lightning },
      { href: "/energy", label: "Plant energy", desc: "Where every kWh goes, and the demand guard", icon: Plug },
      { href: "/growth", label: "Solar roof planner", desc: "Real roofs, PVGIS yield, payback", icon: Sun },
    ],
  },
  {
    label: "Carbon",
    blurb: "Carbon tracking from the fuel to the product",
    items: [
      { href: "/ledger", label: "Scope 1 and 2 ledger", desc: "Every tonne traced to a fuel and a cited factor", icon: Leaf },
      { href: "/hotspots", label: "Emission hotspots", desc: "Process twin, root causes and fixes", icon: Fire },
      { href: "/simulate", label: "What-if simulator", desc: "Stack interventions, watch tonnes fall", icon: SlidersHorizontal },
      { href: "/plan", label: "Action plan", desc: "Costed 30, 90 and 365-day roadmap", icon: ListChecks },
      { href: "/carbon", label: "Product carbon", desc: "CO₂e per part for export buyers", icon: Package },
    ],
  },
  {
    label: "Plant",
    blurb: "Machine health and operations on the shop floor",
    items: [
      { href: "/floor", label: "Factory floor", desc: "The shed in 3D, live status", icon: Factory },
      { href: "/twins/cnc-04", label: "Digital twins", desc: "4 machines, 13 failure scenarios", icon: Cube, match: "/twins" },
      { href: "/live", label: "Live console", desc: "Oscilloscope and device ingest", icon: Pulse },
      { href: "/diagnosis", label: "Diagnosis", desc: "Evidence, hypotheses, walkthrough", icon: Stethoscope },
      { href: "/maintenance", label: "Repair decision", desc: "Planned versus breakdown, in rupees", icon: Wrench },
      { href: "/signals", label: "Signal workbench", desc: "FFT, envelope, CWRU, phone", icon: Waveform },
      { href: "/oee", label: "OEE", desc: "Availability, speed and quality", icon: Gauge },
      { href: "/flow", label: "Line flow", desc: "Bottlenecks and lost output", icon: FlowArrow },
      { href: "/jobs", label: "Jobs", desc: "Work orders, spares, reliability", icon: Toolbox },
      { href: "/machines", label: "Machines & devices", desc: "Sensors, keys, baselines", icon: Cpu },
      { href: "/alerts", label: "Alerts", desc: "Raised by the server pipeline", icon: BellRinging },
      { href: "/inspect", label: "Inspection bench", desc: "Parts and ball-screw lab", icon: Crosshair },
      { href: "/vision", label: "Visual inspection", desc: "Screen parts for defects", icon: Eye },
      { href: "/andon", label: "Andon screen", desc: "Big-screen board for the floor", icon: Television },
    ],
  },
  {
    label: "Platform",
    blurb: "Onboarding, data, integrations and proof",
    items: [
      { href: "/intake", label: "Factory intake", desc: "Add a factory and its equipment", icon: UploadSimple },
      { href: "/deploy", label: "Deployment planner", desc: "What data to bring, 30-day rollout", icon: Package },
      { href: "/onboard", label: "Add a machine", desc: "Nameplate OCR", icon: Plus },
      { href: "/data", label: "Import data", desc: "CSV and JSON workbench", icon: Table },
      { href: "/developers", label: "Plant API", desc: "Device ingest and machine endpoints", icon: Code },
      { href: "/carbon-api", label: "Carbon API", desc: "Keys for ERP and accounting tools", icon: ChartBar },
      { href: "/owner", label: "Owner phone", desc: "Approve in Hindi or English", icon: DeviceMobile },
      { href: "/record", label: "Health record", desc: "Tamper-evident history for lenders", icon: Seal },
      { href: "/validation", label: "Validation", desc: "How accurate the engines are", icon: ShieldCheck },
      { href: "/story", label: "Before and after", desc: "One month with and without", icon: FilmStrip },
      { href: "/learn", label: "Learn", desc: "Sensors, terms and the maths", icon: GraduationCap },
      { href: "/settings", label: "Settings", desc: "Plant, people, audit chain", icon: GearSix },
    ],
  },
];

const isActive = (path: string, it: Item) => {
  const base = it.match ?? it.href;
  return path === base || path.startsWith(`${base}/`);
};

const PHONE: Item[] = [
  { href: "/today", label: "Today", desc: "", icon: Sun },
  { href: "/noon", label: "Dial", desc: "", icon: ClockAfternoon },
  { href: "/xray", label: "Bill", desc: "", icon: Receipt },
  { href: "/blackout", label: "Blackout", desc: "", icon: LightningSlash },
];

/** Hidden on the landing page and the full-screen surfaces, which carry their own chrome. */
const BARE = (path: string) => path === "/" || path.startsWith("/owner") || path.startsWith("/andon");

const noSubscribe = () => () => {};

export function TopRail() {
  const path = usePathname();
  const scenario = usePlantStore((s) => s.scenario);
  const setScenario = usePlantStore((s) => s.setScenario);
  const reset = usePlantStore((s) => s.reset);
  const feedOpen = useFeed((s) => s.open);
  const unseen = useFeed((s) => s.unseen);
  const setFeed = useFeed((s) => s.setOpen);
  const [menu, setMenu] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const bar = useRef<HTMLElement>(null);
  const plantPage = GROUPS[3].items.some((it) => isActive(path, it)) || path.startsWith("/energy") || path.startsWith("/story");

  useEffect(() => {
    if (!menu) return;
    const off = (e: MouseEvent) => {
      if (bar.current && !bar.current.contains(e.target as Node)) setMenu(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    window.addEventListener("mousedown", off);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", off);
      window.removeEventListener("keydown", esc);
    };
  }, [menu]);

  if (BARE(path)) return null;

  return (
    <header ref={bar} className="relative z-[80] flex h-14 shrink-0 items-center gap-3 border-b border-white/[0.07] bg-[#08100d]/90 pl-4 pr-3 backdrop-blur-xl md:pl-5">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-px bg-gradient-to-r from-transparent via-aurora/40 to-transparent" />
      <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Noonshift, home">
        <NovaMark size={22} />
        <span className="text-[16px] font-semibold tracking-[-0.02em] text-fg">
          Noon<span className="text-grad-aurora">shift</span>
        </span>
      </Link>
      <span aria-hidden className="hidden h-5 w-px shrink-0 bg-white/10 md:block" />

      <nav aria-label="Workspaces" className="hidden items-center gap-0.5 md:flex">
        <Link href="/today" aria-current={path === "/today" ? "page" : undefined} className={clsx("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium transition-colors", path === "/today" ? "bg-solar text-ink" : "text-solar hover:bg-solar/10")}>
          <Sun size={15} weight="fill" /> Today
        </Link>
        {GROUPS.map((g) => {
          const active = g.items.some((it) => isActive(path, it));
          const open = menu === g.label;
          const wide = g.items.length > 6;
          return (
            <div key={g.label} className="relative">
              <button
                type="button"
                aria-expanded={open}
                aria-haspopup="menu"
                onClick={() => setMenu(open ? null : g.label)}
                onMouseEnter={() => menu && setMenu(g.label)}
                className={clsx(
                  "relative inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13.5px] transition-colors",
                  active ? "bg-aurora/[0.1] text-fg" : "text-fg-dim hover:bg-white/[0.05] hover:text-fg",
                )}
              >
                {active ? <span className="h-1.5 w-1.5 rounded-full bg-aurora" aria-hidden /> : null}
                {g.label}
                <CaretDown size={11} className={clsx("transition-transform", open && "rotate-180")} />
              </button>
              <AnimatePresence>
                {open && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className={clsx("surface-pop absolute left-0 top-[calc(100%+10px)] rounded-[18px] p-2", wide ? "w-[600px]" : "w-[340px]")}
                  >
                    <div className="px-3 pb-2 pt-1.5">
                      <div className="ns-kicker">{g.label}</div>
                      <div className="mt-0.5 text-[12px] text-fg-faint">{g.blurb}</div>
                    </div>
                    <div className={clsx("grid gap-0.5", wide && "grid-cols-2")}>
                      {g.items.map((it) => (
                        <Link
                          key={it.href}
                          role="menuitem"
                          href={it.href}
                          onClick={() => setMenu(null)}
                          aria-current={isActive(path, it) ? "page" : undefined}
                          className={clsx("flex items-start gap-3 rounded-[12px] px-3 py-2.5 transition-colors hover:bg-white/[0.05]", isActive(path, it) && "bg-aurora/[0.08]")}
                        >
                          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[9px] bg-aurora/10 text-aurora ring-1 ring-aurora/20">
                            <it.icon size={15} aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13.5px] font-medium text-fg">{it.label}</span>
                            <span className="block text-[12px] leading-snug text-fg-faint">{it.desc}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-0 md:gap-1.5">
        <span className="hidden min-[1400px]:inline-flex"><SyncBadge tone="dark" /></span>
        <button type="button" onClick={() => openAsk()} className="inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] text-fg-dim hover:bg-white/[0.06] hover:text-fg md:px-3" aria-label="Ask your plant">
          <ChatCircleText size={16} /> <span className="hidden lg:inline">Ask</span>
        </button>
        <AlertBell />
        <RoleChip />
        {plantPage ? (
          <div role="group" aria-label="Demo condition" className="hidden items-center rounded-full border border-white/10 p-0.5 sm:flex">
            {(["normal", "degraded"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScenario(s)}
                aria-pressed={scenario === s}
                className={clsx("h-7 rounded-full px-3 text-[12px] capitalize transition-colors", scenario === s ? (s === "degraded" ? "bg-carbon text-ink" : "bg-paper text-ink") : "text-fg-dim hover:text-fg")}
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}
        <button type="button" onClick={() => startDemo()} className="hidden h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-fg-dim hover:bg-white/[0.06] hover:text-fg xl:inline-flex" aria-label="Watch the plant story">
          <FilmStrip size={16} /> Story
        </button>
        <button
          type="button"
          onClick={() => setFeed(!feedOpen)}
          aria-pressed={feedOpen}
          className={clsx("relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors", feedOpen ? "bg-paper text-ink" : "text-fg-dim hover:bg-white/[0.06] hover:text-fg")}
          aria-label="Agent activity"
        >
          <Robot size={16} />
          <span className="hidden lg:inline">Agents</span>
          {unseen > 0 && !feedOpen && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-carbon px-1 font-mono text-[9.5px] text-ink">{unseen}</span>}
        </button>
        <button type="button" onClick={openPalette} className="hidden h-9 items-center gap-1 rounded-full px-2.5 font-mono text-[11px] text-fg-dim hover:bg-white/[0.06] hover:text-fg md:inline-flex" title="Command palette (Ctrl K)" aria-label="Open the command palette">
          <Command size={13} weight="bold" />K
        </button>
        <button
          type="button"
          onClick={() => {
            if (confirm("Reset the plant demo? Work orders and approvals will be cleared on every connected device.")) reset();
          }}
          className="hidden h-9 w-9 place-items-center rounded-full text-fg-dim hover:bg-white/[0.06] hover:text-fg md:grid"
          title="Reset plant demo"
          aria-label="Reset plant demo"
        >
          <ArrowCounterClockwise size={17} />
        </button>
        <button type="button" onClick={() => setSheet(true)} className="grid h-9 w-9 place-items-center rounded-full text-fg md:hidden" aria-label="Open the menu">
          <List size={19} />
        </button>
      </div>

      {!mounted
        ? null
        : createPortal(
            <>
              {path === "/signin" ? null : (
                <nav aria-label="Main" className="phone-bar fixed inset-x-0 bottom-0 z-[85] grid grid-cols-5 border-t border-white/10 bg-[#08100d]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
                  {PHONE.map((it) => {
                    const here = isActive(path, it) && !sheet;
                    return (
                      <Link key={it.href} href={it.href} onClick={() => setSheet(false)} aria-current={here ? "page" : undefined} className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-[12px]", here ? "font-semibold text-aurora" : "text-fg-dim")}>
                        <it.icon size={23} weight={here ? "fill" : "regular"} /> {it.label}
                      </Link>
                    );
                  })}
                  <button type="button" onClick={() => setSheet(!sheet)} aria-expanded={sheet} className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-[12px]", sheet ? "font-semibold text-aurora" : "text-fg-dim")}>
                    <List size={23} /> More
                  </button>
                </nav>
              )}
      <AnimatePresence>
        {sheet && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[84] overflow-y-auto bg-[#07100d] p-5 pb-28 md:hidden">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[17px] font-semibold text-fg">
                <NovaMark size={20} /> Noonshift
              </span>
              <button type="button" onClick={() => setSheet(false)} className="grid h-9 w-9 place-items-center rounded-full text-fg" aria-label="Close the menu">
                <X size={19} />
              </button>
            </div>
            <Link href="/today" onClick={() => setSheet(false)} className="mt-6 flex items-center gap-3 rounded-[16px] bg-solar px-4 py-3.5 text-[17px] font-semibold text-ink">
              <Sun size={20} weight="fill" /> Today
            </Link>
            {GROUPS.map((g) => (
              <div key={g.label} className="mt-6">
                <div className="ns-kicker">{g.label}</div>
                <ul className="mt-2">
                  {g.items.map((it) => (
                    <li key={it.href}>
                      <Link href={it.href} onClick={() => setSheet(false)} className="flex items-center gap-3 border-b border-white/[0.06] py-3 text-[16px] text-fg">
                        <it.icon size={18} className="text-aurora" /> {it.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
            </>,
            document.body,
          )}
    </header>
  );
}
