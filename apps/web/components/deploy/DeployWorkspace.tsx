"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import clsx from "clsx";
import { decide, DEFAULT_DECISION } from "@/lib/engine/decision";

/* Rollout, roles and targets for a software-only pilot: Noonshift reads data a plant already has. */

const SOURCES = [
  { item: "Electricity bill", spec: "Tariff, contract demand and monthly units. Enough for the first plan.", href: "/intake" },
  { item: "Meter or SCADA export", spec: "15-minute load as CSV. Replaces the modelled load curve.", href: "/data" },
  { item: "Roof address", spec: "The roof outline from OpenStreetMap and solar yield from PVGIS.", href: "/growth" },
  { item: "Fuel purchases", spec: "Tonnes or SCM by month, for the Scope 1 ledger.", href: "/intake" },
  { item: "Existing condition logger", spec: "Optional. Posts vibration and current to the plant API.", href: "/developers" },
];

const ROLLOUT: [string, number, number, string][] = [
  ["Collect bills and meter exports", 0, 3, "bg-battery"],
  ["Check and import the data", 2, 6, "bg-white/25"],
  ["Deploy software, create accounts", 3, 4, "bg-solar"],
  ["Connect the first machine or meter", 6, 7, "bg-battery"],
  ["Pilot: baselines, tune thresholds", 7, 14, "bg-aurora"],
  ["Connect the rest of the plant", 14, 17, "bg-battery"],
  ["Baselines across jobs and shifts", 15, 24, "bg-aurora"],
  ["WhatsApp approvals live", 17, 18, "bg-solar"],
  ["Train owner, supervisor, mistris", 17, 20, "bg-solar"],
  ["First monthly review", 28, 30, "bg-carbon"],
];

const RACI = [
  ["Approve or defer a repair", "Decides", "Recommends", "–", "Prices it"],
  ["Create device keys, add machines", "Can", "Does", "–", "Audits"],
  ["Inspect a flagged machine", "–", "Assigns", "Does checklist", "Suggests check"],
  ["Complete a job, log parts", "–", "Verifies", "Does", "Resets baseline"],
  ["Acknowledge alerts", "Can", "Does", "Can", "Removes duplicates"],
  ["Monthly review", "Leads", "Prepares", "–", "OEE, kWh, MTBF"],
];

const RUNBOOK = [
  ["Data feed stops", "Check the logger or gateway. Readings sent late are accepted with their own timestamps."],
  ["INSPECT that feels wrong", "Open the evidence. If only kurtosis moved, check for a tool or job change, and re-learn after a deliberate process change."],
  ["ATTENTION or STOP", "Follow the suggested check, approve on WhatsApp and plan the window."],
  ["After a bearing change", "Complete the job. Baselines reset and the machine learns its new normal."],
  ["Demand warning", "Delay a non-urgent start or stagger the compressor."],
  ["Lost device", "Revoke its key in Machines & devices and create a new one."],
];

const TARGETS = [
  ["False alerts, no defect found", "< 1 per machine per month", "Alerts and completed checklists"],
  ["Alert to owner decision", "< 4 working hours", "Audit chain timestamps"],
  ["Machines reporting live", "≥ 95% of planned hours", "Device health"],
  ["Idle energy", "−20% after auto-off rules", "Daily kWh by state"],
  ["OEE visibility", "Every shift, every machine", "Daily rollups"],
];

const OPTIONS = ["Run to failure", "Consultant visits", "Threshold IoT kit", "Enterprise CMMS", "Noonshift"];
const COMPARE = [
  ["Upfront, 6 machines", "₹0", "₹0", "₹30k–1 L", "₹10 L+", "₹0 pilot"],
  ["Running cost a month", "Breakdowns", "₹10–25k a visit", "₹1–3k", "₹50k+", "₹0–5.7k"],
  ["Monitoring", "None", "Monthly snapshot", "Continuous", "Continuous", "As often as data arrives"],
  ["Finds early bearing damage", "No", "If on the day", "Rarely", "Yes", "Yes, at BPFO"],
  ["Names the component", "After failure", "Yes, expert", "No", "Yes, expert", "Yes, with evidence"],
  ["Prices planning against waiting", "No", "No", "No", "Rarely", "Yes, editable"],
  ["Hindi and WhatsApp approval", "–", "–", "Rarely", "Rarely", "Yes"],
  ["Energy, demand and carbon", "No", "No", "Sometimes", "Add-on", "Built in"],
  ["Time to first value", "–", "Weeks", "Days", "Months", "Same day, from a bill"],
];

const LIMITS = [
  "Plans are only as good as the data. A bill gives a modelled load curve; a meter export gives the real one.",
  "Validated on the public CWRU bearing data and simulation. A pilot shop's own failures come next.",
  "Backlash drift can cause a false INSPECT. Confirm with a reversal test before spending.",
  "Evidence strength is a score. Turning it into a probability needs labelled failures from many shops.",
];

const rs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="ns-card min-w-0 p-5 md:p-7">
      <h2 className="text-[21px] font-semibold tracking-[-0.025em] text-fg">{title}</h2>
      {note && <p className="mt-1 max-w-[70ch] text-[13.5px] text-fg-dim">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Table({ head, rows, lastStrong }: { head: string[]; rows: string[][]; lastStrong?: boolean }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={head[0]}>
      <table className="w-full min-w-[620px] text-left text-[13.5px]">
        <thead>
          <tr className="border-b border-white/10">
            {head.map((h, i) => (
              <th key={h} scope="col" className={clsx("py-2 pr-4 font-medium", lastStrong && i === head.length - 1 ? "text-aurora" : "text-fg-faint")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-white/[0.05] last:border-0">
              {r.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-2.5 pr-4 font-normal text-fg">{c}</th>
                ) : (
                  <td key={i} className={clsx("py-2.5 pr-4", lastStrong && i === r.length - 1 ? "font-medium text-aurora" : "text-fg-dim")}>{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DeployWorkspace() {
  const d = useMemo(() => decide(DEFAULT_DECISION), []);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-8 md:px-8">
      <header className="max-w-[760px]">
        <div className="ns-kicker">Deployment planner</div>
        <h1 className="mt-2 text-[clamp(30px,4vw,52px)] font-semibold leading-[1.02] tracking-[-0.04em] text-fg">
          From an electricity bill to a live plan <span className="text-grad-aurora">in 30 days.</span>
        </h1>
        <p className="mt-4 text-[15.5px] leading-relaxed text-fg-dim">No hardware to buy. What data to bring, who does what, and how the owner will know the pilot worked.</p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Section title="What to bring" note="Start with a bill. Each extra source replaces an estimate with your own data.">
          <ul className="divide-y divide-white/[0.06]">
            {SOURCES.map((k) => (
              <li key={k.item}>
                <Link href={k.href} className="group flex items-baseline justify-between gap-4 py-3">
                  <span>
                    <span className="text-[15px] text-fg">{k.item}</span>
                    <span className="block text-[13px] text-fg-dim">{k.spec}</span>
                  </span>
                  <span className="shrink-0 text-[13px] text-aurora group-hover:underline">Open</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="What one avoided breakdown is worth">
          <div className="text-[clamp(38px,5vw,58px)] font-semibold leading-none tracking-[-0.04em] tabular-nums text-aurora">{rs(d.difference)}</div>
          <p className="mt-3 text-[14px] leading-relaxed text-fg-dim">
            A planned repair costs {rs(d.planned.total)}. The same fault left to break costs {rs(d.breakdown.total)}.
          </p>
          <p className="mt-6 border-t border-white/10 pt-5 text-[14px] text-fg-dim">Plan the repair when the chance of failure is above</p>
          <div className="mt-1 text-[30px] font-semibold tabular-nums text-solar">{((d.planned.total / d.breakdown.total) * 100).toFixed(1)}%</div>
          <p className="mt-4 text-[12px] text-fg-faint">Uses the demo repair costs from the Repair decision page.</p>
        </Section>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4">
        <Section title="30-day rollout" note="One pilot machine first, then the rest once the thresholds and the approval flow are proven.">
          <ol className="space-y-2">
            {ROLLOUT.map(([name, a, b, tone]) => (
              <li key={name} className="grid items-center gap-x-4 gap-y-1 md:grid-cols-[250px_1fr_80px]">
                <span className="text-[13.5px] text-fg">{name}</span>
                <span aria-hidden className="relative h-4 rounded-full bg-white/[0.04]">
                  <span className={clsx("absolute inset-y-0 rounded-full", tone)} style={{ left: `${(a / 30) * 100}%`, width: `${((b - a) / 30) * 100}%` }} />
                </span>
                <span className="font-mono text-[11.5px] text-fg-faint">Day {a}–{b}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Pilot targets" note="Agreed with the owner before day 1. These are goals, not results.">
          <Table head={["Metric", "Target by day 30", "Measured from"]} rows={TARGETS} />
        </Section>

        <Section title="How it compares" note="Categories, not vendors. Costs are typical Indian ranges for a six-machine shop and show order of magnitude only.">
          <Table head={["What matters", ...OPTIONS]} rows={COMPARE} lastStrong />
        </Section>

        <Section title="Who does what">
          <Table head={["Task", "Owner", "Supervisor", "Mistri", "System"]} rows={RACI} />
        </Section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
          <Section title="Runbook">
            <dl className="space-y-4">
              {RUNBOOK.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[14.5px] font-medium text-fg">{k}</dt>
                  <dd className="mt-0.5 text-[13.5px] leading-relaxed text-fg-dim">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title="Known limits">
            <ul className="space-y-3 text-[13.5px] leading-relaxed text-fg-dim">
              {LIMITS.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
