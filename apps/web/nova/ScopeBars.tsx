"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { num } from "./format";

type Row = { month: string; scope1_tco2e: number; scope2_tco2e: number };

/** Monthly Scope 1 and Scope 2, stacked, with a hover readout. */
export function ScopeBars({ monthly }: { monthly: Row[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...monthly.map((m) => m.scope1_tco2e + m.scope2_tco2e));
  const H = 200;
  const shown = hover === null ? null : monthly[hover];
  return (
    <div>
      <div className="mb-2 flex min-h-[20px] flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11.5px] text-fg-dim">
        {shown ? (
          <>
            <span className="text-fg">{shown.month}</span>
            <span><span className="text-carbon">●</span> Scope 1 {num(shown.scope1_tco2e, 1)} t</span>
            <span><span className="text-battery">●</span> Scope 2 {num(shown.scope2_tco2e, 1)} t</span>
          </>
        ) : (
          <>
            <span><span className="text-carbon">●</span> Scope 1 · fuels burned on site</span>
            <span><span className="text-battery">●</span> Scope 2 · grid electricity</span>
          </>
        )}
      </div>
      <div className="flex items-end gap-[3px]" style={{ height: H }} onMouseLeave={() => setHover(null)}>
        {monthly.map((m, i) => {
          const h1 = (m.scope1_tco2e / max) * H;
          const h2 = (m.scope2_tco2e / max) * H;
          return (
            <div key={m.month} className="group flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)}>
              <motion.div initial={{ height: 0 }} animate={{ height: h2 }} transition={{ duration: 0.7, delay: i * 0.015 }} className="rounded-t-[4px] bg-gradient-to-t from-[#2f6fa8] to-battery opacity-90 group-hover:opacity-100" />
              <motion.div initial={{ height: 0 }} animate={{ height: h1 }} transition={{ duration: 0.7, delay: i * 0.015 }} className="bg-gradient-to-t from-[#b4482f] to-carbon opacity-85 group-hover:opacity-100" />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-fg-faint">
        <span>{monthly[0]?.month}</span>
        <span>{monthly[monthly.length - 1]?.month}</span>
      </div>
    </div>
  );
}
