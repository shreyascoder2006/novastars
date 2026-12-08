"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react";
import { useKarkhana, type InspectMode } from "@/lib/store";
import { startDemo } from "@/lib/demo/script";

type Item = { id: string; group: string; label: string; hint?: string; keywords?: string; run: () => void };

export const openPalette = () => window.dispatchEvent(new Event("karkhana:palette"));

/** Ctrl/Cmd+K: jump to any workspace or run a plant action from the keyboard. */
export function CommandPalette() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const items: Item[] = useMemo(() => {
    const go = (href: string) => () => router.push(href);
    const st = () => useKarkhana.getState();
    const mode = (m: InspectMode) => () => {
      st().setMode(m);
      router.push("/inspect");
    };
    return [
      { id: "film", group: "Story", label: "Watch the plant story", hint: "autopilot", keywords: "demo film tour movie autoplay", run: () => startDemo() },
      { id: "home", group: "Go to", label: "Noonshift home", hint: "/", run: go("/") },
      // City
      { id: "wave", group: "City", label: "Noon Wave", hint: "/wave", keywords: "cluster coordination peak shift 3d factories together", run: go("/wave") },
      { id: "city", group: "City", label: "City emissions map", hint: "/city", keywords: "smart city cluster district map sizing", run: go("/city") },
      { id: "regulator", group: "City", label: "Regulator dashboard", hint: "/regulator", keywords: "gpcb policy compliance district", run: go("/regulator") },
      { id: "exchange", group: "City", label: "CO₂ exchange", hint: "/co2-exchange", keywords: "co2 capture utilisation symbiosis deal provider", run: go("/co2-exchange") },
      { id: "portfolio", group: "City", label: "Lender portfolio", hint: "/portfolio", keywords: "bank finance green loan", run: go("/portfolio") },
      { id: "consent", group: "City", label: "Data consent", hint: "/consent", keywords: "privacy share k-anonymity", run: go("/consent") },
      // Grid
      { id: "today", group: "Grid", label: "Today", hint: "/today", keywords: "now cheap power price advice hindi gujarati voice whatsapp", run: go("/today") },
      { id: "xray", group: "Grid", label: "Bill X-ray", hint: "/xray", keywords: "bill penalty demand power factor hidden charges", run: go("/xray") },
      { id: "autopilot", group: "Grid", label: "Autopilot", hint: "/autopilot", keywords: "automation automatic ai agent model forecast idle sleep", run: go("/autopilot") },
      { id: "blackout", group: "Grid", label: "Blackout", hint: "/blackout", keywords: "power cut outage backup battery diesel generator 3d", run: go("/blackout") },
      { id: "noon", group: "Grid", label: "Noon Dial", hint: "/noon", keywords: "shift load jobs tariff schedule solar hours rebate forecast", run: go("/noon") },
      { id: "bill", group: "Grid", label: "Bill to plan", hint: "/bill", keywords: "electricity bill photo ocr payback solar battery", run: go("/bill") },
      { id: "sunscan", group: "Grid", label: "SunScan solar inspection", hint: "/sunscan", keywords: "panel dust crack annotate label dataset coco yolo vision", run: go("/sunscan") },
      { id: "grid", group: "Grid", label: "Microgrid optimiser", hint: "/grid", keywords: "battery solar pv dispatch lp tariff peak demand charge", run: go("/grid") },
      { id: "energy", group: "Grid", label: "Plant energy", hint: "/energy", keywords: "sankey kwh idle demand guard", run: go("/energy") },
      { id: "growth", group: "Grid", label: "Growth Lab: rooftop solar", hint: "/growth", keywords: "solar roof pvgis map", run: go("/growth") },
      // Carbon
      { id: "ledger", group: "Carbon", label: "Cluster carbon ledger", hint: "/ledger", keywords: "scope 1 scope 2 fuel emissions csv", run: go("/ledger") },
      { id: "hotspots", group: "Carbon", label: "Factory hotspots", hint: "/hotspots", keywords: "induscope factory emissions breakdown", run: go("/hotspots") },
      { id: "simulate", group: "Carbon", label: "Decarbonisation simulator", hint: "/simulate", keywords: "what if fuel switch measures", run: go("/simulate") },
      { id: "plan", group: "Carbon", label: "Reduction plan", hint: "/plan", keywords: "macc roadmap measures payback", run: go("/plan") },
      { id: "carbon", group: "Carbon", label: "CO₂ per part", hint: "/carbon", keywords: "co2 cbam emissions export part", run: go("/carbon") },
      // Plant
      { id: "floor", group: "Plant", label: "Factory floor", hint: "/floor", keywords: "3d shop machines", run: go("/floor") },
      { id: "live", group: "Plant", label: "Live console", hint: "/live", keywords: "oscilloscope telemetry api ingest stream", run: go("/live") },
      { id: "inspect", group: "Plant", label: "Inspect CNC-04", hint: "/inspect", keywords: "twin ball screw spindle", run: go("/inspect") },
      { id: "signals", group: "Plant", label: "Signal workbench", hint: "/signals", keywords: "fft envelope spectrum cwru phone", run: go("/signals") },
      { id: "diagnosis", group: "Plant", label: "Diagnosis", hint: "/diagnosis", keywords: "hypothesis evidence agents prognosis", run: go("/diagnosis") },
      { id: "maintenance", group: "Plant", label: "Repair decision", hint: "/maintenance", keywords: "cost work order approve suppliers", run: go("/maintenance") },
      { id: "flow", group: "Plant", label: "Line flow simulator", hint: "/flow", keywords: "bottleneck throughput des", run: go("/flow") },
      { id: "oee", group: "Plant", label: "OEE", hint: "/oee", keywords: "availability performance quality losses", run: go("/oee") },
      { id: "vision", group: "Plant", label: "Visual inspection", hint: "/vision", keywords: "defect camera", run: go("/vision") },
      { id: "andon", group: "Plant", label: "Andon screen", hint: "/andon", keywords: "tv kiosk big screen", run: go("/andon") },
      { id: "owner", group: "Plant", label: "Owner phone", hint: "/owner", keywords: "approve mobile hindi", run: go("/owner") },
      // Platform
      { id: "intake", group: "Platform", label: "Factory intake", hint: "/intake", keywords: "bills upload onboarding questionnaire", run: go("/intake") },
      { id: "carbon-api", group: "Platform", label: "Carbon API", hint: "/carbon-api", keywords: "developer public endpoint json", run: go("/carbon-api") },
      { id: "developers", group: "Platform", label: "Plant API", hint: "/developers", keywords: "openapi devices ingest", run: go("/developers") },
      { id: "record", group: "Platform", label: "Machine health record", hint: "/record", keywords: "lender finance fingerprint verify", run: go("/record") },
      { id: "story", group: "Platform", label: "Before and after", hint: "/story", keywords: "impact roi month savings", run: go("/story") },
      { id: "learn", group: "Platform", label: "Learn: sensors, terms and maths", hint: "/learn", keywords: "glossary meaning explain formula sensor accelerometer clamp thermocouple bpfo oee", run: go("/learn") },
      { id: "validation", group: "Platform", label: "Validation and accuracy", hint: "/validation", keywords: "accuracy test cwru proof trust", run: go("/validation") },
      { id: "deploy", group: "Platform", label: "Deployment planner", hint: "/deploy", keywords: "rollout pilot payback data runbook", run: go("/deploy") },
      { id: "onboard", group: "Platform", label: "Add a machine", hint: "/onboard", keywords: "ocr nameplate", run: go("/onboard") },
      { id: "data", group: "Platform", label: "Import data", hint: "/data", keywords: "csv json", run: go("/data") },
      { id: "sc-n", group: "Scenario", label: "Set CNC-04 to normal", keywords: "healthy", run: () => st().setScenario("normal") },
      { id: "sc-d", group: "Scenario", label: "Set CNC-04 to degraded", keywords: "fault worn", run: () => st().setScenario("degraded") },
      { id: "m-cut", group: "Inspect view", label: "Cutaway", run: mode("cutaway") },
      { id: "m-exp", group: "Inspect view", label: "Exploded", run: mode("exploded") },
      { id: "m-th", group: "Inspect view", label: "Thermal", run: mode("thermal") },
      { id: "m-mo", group: "Inspect view", label: "Motion", run: mode("motion") },
      { id: "m-se", group: "Inspect view", label: "Sensors", run: mode("sensors") },
      {
        id: "reset",
        group: "Plant",
        label: "Reset the demo",
        hint: "clears work orders on every device",
        run: () => {
          if (confirm("Reset the demo? Work orders and approvals will be cleared on every connected device.")) st().reset();
        },
      },
    ];
  }, [router]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((x) => `${x.group} ${x.label} ${x.hint ?? ""} ${x.keywords ?? ""}`.toLowerCase().includes(t));
  }, [items, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("karkhana:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("karkhana:palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => input.current?.focus(), 10);
    return () => window.clearTimeout(id);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQ("");
    setI(0);
  };
  const runAt = (k: number) => {
    const it = shown[k];
    if (!it) return;
    close();
    it.run();
  };

  let lastGroup = "";
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-start justify-center bg-[#030807]/70 px-4 pt-[12vh] backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.12 }} onMouseDown={close}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="ns-card w-full max-w-[620px] overflow-hidden rounded-2xl bg-[#0b1311]/95 shadow-[0_40px_120px_-30px_rgb(62_230_176/0.35)]"
            initial={reduce ? false : { y: -8, scale: 0.99 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ duration: 0.14 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--rule)] px-4">
              <MagnifyingGlass size={16} className="text-fg-faint" />
              <input
                ref={input}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setI(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setI((v) => Math.min(shown.length - 1, v + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setI((v) => Math.max(0, v - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    runAt(i);
                  } else if (e.key === "Escape") close();
                }}
                placeholder="Jump to city, grid, carbon or plant…"
                aria-label="Search commands"
                aria-controls="palette-list"
                aria-activedescendant={shown[i] ? `pal-${shown[i].id}` : undefined}
                className="h-12 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-faint"
              />
              <kbd className="font-mono text-[10px] text-fg-faint">ESC</kbd>
            </div>
            <ul id="palette-list" ref={list} role="listbox" className="max-h-[52vh] overflow-y-auto py-1">
              {shown.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-fg-faint">Nothing matches.</li>}
              {shown.map((x, k) => {
                const head = x.group !== lastGroup;
                lastGroup = x.group;
                return (
                  <li key={x.id} role="presentation">
                    {head && <div className="px-4 pb-1 pt-3 font-mono text-[10px] uppercase text-fg-faint">{x.group}</div>}
                    <div
                      id={`pal-${x.id}`}
                      role="option"
                      aria-selected={k === i}
                      onMouseMove={() => setI(k)}
                      onClick={() => runAt(k)}
                      className={clsx("mx-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2", k === i ? "bg-aurora/12 text-fg ring-1 ring-aurora/30" : "text-fg")}
                    >
                      <span className="text-[14px]">{x.label}</span>
                      <span className={clsx("flex items-center gap-2 font-mono text-[10.5px]", k === i ? "text-aurora" : "text-fg-faint")}>
                        {x.hint}
                        {k === i && <ArrowRight size={12} />}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
