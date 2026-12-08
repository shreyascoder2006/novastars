"use client";

import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { motion } from "motion/react";
import { WarningCircle } from "@phosphor-icons/react";
import type { Provenance } from "./api";

/* Noonshift UI kit: the premium layer used by the grid, ledger and city workspaces and the landing page. */

export type Tone = "aurora" | "solar" | "battery" | "carbon" | "grid" | "plain";

export const TONE_TEXT: Record<Tone, string> = {
  aurora: "text-aurora",
  solar: "text-solar",
  battery: "text-battery",
  carbon: "text-carbon",
  grid: "text-gridline",
  plain: "text-fg",
};

const TONE_CHIP: Record<Tone, string> = {
  aurora: "bg-aurora/10 text-aurora ring-aurora/25",
  solar: "bg-solar/10 text-solar ring-solar/25",
  battery: "bg-battery/10 text-battery ring-battery/25",
  carbon: "bg-carbon/10 text-carbon ring-carbon/25",
  grid: "bg-gridline/10 text-gridline ring-gridline/25",
  plain: "bg-white/[0.05] text-fg-dim ring-white/10",
};

export function PageHero({ kicker, title, accent, lede, children }: { kicker: string; title: ReactNode; accent?: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden px-5 pb-6 pt-9 md:px-8 md:pt-12">
      <div aria-hidden className="ns-grid pointer-events-none absolute inset-0" />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="ns-kicker flex items-center gap-2">
            <span className="ns-pulse h-1.5 w-1.5 rounded-full bg-aurora" /> {kicker}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease: [0.2, 0, 0, 1] }}
            className="mt-3 text-[clamp(30px,4.4vw,52px)] font-semibold leading-[1.02] tracking-[-0.035em] text-fg"
          >
            {title} {accent ? <span className="text-grad-aurora">{accent}</span> : null}
          </motion.h1>
          {lede ? (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.15 }} className="mt-4 max-w-2xl text-[15px] leading-relaxed text-fg-dim">
              {lede}
            </motion.p>
          ) : null}
        </div>
        {children ? <div className="relative">{children}</div> : null}
      </div>
    </header>
  );
}

export function Kpi({ icon, label, value, note, tone = "plain", delay = 0 }: { icon?: ReactNode; label: string; value: ReactNode; note?: ReactNode; tone?: Tone; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: [0.2, 0, 0, 1] }}
      className="ns-card ns-card-hover p-4 md:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12.5px] text-fg-dim">{label}</span>
        {icon ? <span className={clsx("grid h-8 w-8 place-items-center rounded-[10px] ring-1", TONE_CHIP[tone])}>{icon}</span> : null}
      </div>
      <div className={clsx("mt-3 text-[clamp(24px,2.6vw,32px)] font-semibold leading-none tracking-[-0.03em] tabular-nums", TONE_TEXT[tone])}>{value}</div>
      {note ? <div className="mt-2 text-[12px] leading-snug text-fg-faint">{note}</div> : null}
    </motion.div>
  );
}

export function Panel({ kicker, title, sub, right, children, className, style }: { kicker?: string; title?: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <section className={clsx("ns-card p-5 md:p-6", className)} style={style}>
      {title || right ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {kicker ? <div className="ns-kicker mb-1.5">{kicker}</div> : null}
            {title ? <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-fg">{title}</h2> : null}
            {sub ? <p className="mt-1 text-[13px] leading-relaxed text-fg-dim">{sub}</p> : null}
          </div>
          {right}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string; title?: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full border border-white/10 bg-black/25 p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            title={o.title}
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={clsx("relative h-8 rounded-full px-3.5 text-[12.5px] font-medium transition-colors", on ? "text-ink" : "text-fg-dim hover:text-fg")}
          >
            {on ? <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-full bg-gradient-to-r from-[#7ff2cc] to-aurora" transition={{ type: "spring", stiffness: 420, damping: 34 }} /> : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, format, hint }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string; hint?: string }) {
  const id = `s-${label.replace(/\W+/g, "-").toLowerCase()}`;
  const p = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="mb-4">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] text-fg-dim">{label}</label>
        <output htmlFor={id} className="font-mono text-[13px] font-semibold tabular-nums text-fg">{format ? format(value) : value}</output>
      </div>
      <input id={id} type="range" className="machined mt-1" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ ["--p" as string]: `${p}%` }} />
      {hint ? <p className="text-[11.5px] leading-snug text-fg-faint">{hint}</p> : null}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="mb-3 flex cursor-pointer items-center gap-3 text-[13px] text-fg-dim">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={clsx("relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors", checked ? "bg-aurora" : "bg-white/[0.12]")}
      >
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }} className={clsx("absolute top-[3px] h-4 w-4 rounded-full bg-white shadow", checked ? "right-[3px]" : "left-[3px]")} />
      </button>
      <span>{label}</span>
    </label>
  );
}

export const selectCls =
  "w-full cursor-pointer rounded-[12px] border border-white/10 bg-black/30 px-3 py-2.5 text-[13.5px] text-fg outline-none transition-colors hover:border-white/20 focus:border-aurora/60";

const KIND_STYLE: Record<Provenance["kind"], string> = {
  observed: "border-aurora/50 text-aurora",
  calculated: "border-battery/50 text-battery",
  simulated: "border-solar/50 text-solar",
  inferred: "border-gridline/50 text-gridline",
};

export function KindBadge({ kind }: { kind: Provenance["kind"] }) {
  return <span className={clsx("inline-flex h-5 items-center rounded-full border px-2 font-mono text-[10px] uppercase tracking-[0.1em]", KIND_STYLE[kind])}>{kind}</span>;
}

export function ProvenanceList({ items }: { items: Provenance[] }) {
  return (
    <ul className="grid gap-2.5 md:grid-cols-2">
      {items.map((p) => (
        <li key={p.input} className="flex items-start gap-3 rounded-[12px] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
          <KindBadge kind={p.kind} />
          <span className="text-[12.5px] leading-snug text-fg-dim">
            <strong className="font-medium text-fg">{p.input}.</strong> {p.basis}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ErrorNote({ message }: { message: string }) {
  const offline = /fetch|ECONNREFUSED|50[0-4]|Failed/i.test(message);
  return (
    <div role="alert" className="flex items-start gap-3 rounded-[14px] border border-carbon/40 bg-carbon/10 px-4 py-3 text-[13.5px] text-fg">
      <WarningCircle size={18} className="mt-0.5 shrink-0 text-carbon" />
      <div>
        {message}
        {offline ? <div className="mt-1 font-mono text-[12px] text-fg-dim">The carbon and microgrid service may be down. Start it with: npm run dev:api</div> : null}
      </div>
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-10 font-mono text-[12px] uppercase tracking-[0.14em] text-fg-faint">
      <span className="ns-pulse h-2 w-2 rounded-full bg-aurora" /> {label}
    </div>
  );
}

/** A data table styled for dark panels. */
export function DataTable({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full border-collapse text-[13px] tabular-nums">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className={clsx("border-b border-white/[0.07] px-3 py-2 font-mono text-[10.5px] font-normal uppercase tracking-[0.1em] text-fg-faint", i === 0 ? "text-left" : "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-b [&_td]:border-white/[0.05] [&_td]:px-3 [&_td]:py-2.5 [&_td]:text-right [&_td:first-child]:text-left [&_tr:last-child_td]:border-0">{children}</tbody>
      </table>
    </div>
  );
}
