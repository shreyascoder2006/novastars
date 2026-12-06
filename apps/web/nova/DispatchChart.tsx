"use client";

import { useMemo, useState } from "react";
import type { Series } from "./api";
import { clock } from "./format";

type Props = { load: number[]; series: Series; price: number[]; batteryKwh: number };

const W = 960;
const X0 = 46;
const X1 = W - 12;
const PW = X1 - X0;
const TOP = 16;
const PH = 250;
const SOC_TOP = PH + TOP + 44;
const SOC_H = 58;
const H = SOC_TOP + SOC_H + 26;

const LAYERS = [
  { key: "pv", label: "Solar to site", color: "#f5b942" },
  { key: "dis", label: "Battery discharge", color: "#5ab8ff" },
  { key: "grid", label: "Grid import", color: "#9b8cff" },
] as const;

/** One day at 15-minute resolution: what supplies the plant, against its load, with the battery's charge below. */
export function DispatchChart({ load, series, price, batteryKwh }: Props) {
  const n = load.length;
  const step = PW / n;
  const [hover, setHover] = useState<number | null>(null);

  const { yMax, bands, cum } = useMemo(() => {
    let m = 1;
    const cum: number[][] = [[], [], []];
    for (let i = 0; i < n; i++) {
      const a = series.pv_used_kw[i];
      const b = a + series.discharge_kw[i];
      const c = b + series.grid_kw[i];
      cum[0].push(a);
      cum[1].push(b);
      cum[2].push(c);
      m = Math.max(m, c, load[i]);
    }
    const lo = Math.min(...price);
    const hi = Math.max(...price);
    const bands: { from: number; to: number; kind: "peak" | "off" }[] = [];
    let cur: { from: number; kind: "peak" | "off" | null } = { from: 0, kind: null };
    for (let i = 0; i <= n; i++) {
      const kind = i === n || hi === lo ? null : price[i] === hi ? "peak" : price[i] === lo ? "off" : null;
      if (kind !== cur.kind) {
        if (cur.kind) bands.push({ from: cur.from, to: i, kind: cur.kind });
        cur = { from: i, kind };
      }
    }
    return { yMax: Math.ceil((m * 1.1) / 10) * 10, bands, cum };
  }, [load, series, price, n]);

  const y = (v: number) => TOP + PH - (v / yMax) * PH;
  const xi = (i: number) => X0 + i * step;

  // Step-shaped band between a lower and an upper cumulative series.
  const band = (lower: number[] | null, upper: number[]) => {
    let d = "";
    for (let i = 0; i < n; i++) d += `${i === 0 ? "M" : "L"}${xi(i)},${y(upper[i])} L${xi(i + 1)},${y(upper[i])} `;
    for (let i = n - 1; i >= 0; i--) {
      const v = lower ? lower[i] : 0;
      d += `L${xi(i + 1)},${y(v)} L${xi(i)},${y(v)} `;
    }
    return d + "Z";
  };

  const loadPath = load.map((v, i) => `${i === 0 ? "M" : "L"}${xi(i)},${y(v)} L${xi(i + 1)},${y(v)}`).join(" ");
  const socMax = Math.max(batteryKwh, 1);
  const socY = (v: number) => SOC_TOP + SOC_H - (v / socMax) * SOC_H;
  const socLine = series.soc_kwh.map((v, i) => `${i === 0 ? "M" : "L"}${xi(i + 0.5)},${socY(v)}`).join(" ");
  const socArea = `${socLine} L${xi(n - 0.5)},${SOC_TOP + SOC_H} L${xi(0.5)},${SOC_TOP + SOC_H} Z`;

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const i = Math.floor((x - X0) / step);
    setHover(i >= 0 && i < n ? i : null);
  };

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(yMax * f));
  const i = hover;
  const net = i === null ? 0 : series.discharge_kw[i] - series.charge_kw[i];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Day dispatch: solar, battery and grid supply against load, with battery state of charge" onMouseMove={onMove} onMouseLeave={() => setHover(null)} className="select-none">
        <defs>
          {LAYERS.map((l) => (
            <linearGradient key={l.key} id={`g-${l.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={l.color} stopOpacity={0.95} />
              <stop offset="100%" stopColor={l.color} stopOpacity={0.55} />
            </linearGradient>
          ))}
          <linearGradient id="g-soc" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#3ee6b0" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#3ee6b0" stopOpacity={0.02} />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {bands.map((b, k) => (
          <g key={k}>
            <rect x={xi(b.from)} y={TOP} width={(b.to - b.from) * step} height={PH} fill={b.kind === "peak" ? "rgb(255 122 92 / 0.07)" : "rgb(90 184 255 / 0.05)"} />
            <text x={xi(b.from) + 6} y={TOP + 12} fontSize={10} fill={b.kind === "peak" ? "#ff9b80" : "#8fc9ff"} opacity={0.75} className="font-mono">
              {b.kind === "peak" ? "PEAK TARIFF" : "OFF-PEAK"}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={X0} x2={X1} y1={y(t)} y2={y(t)} stroke="rgb(230 239 235 / 0.07)" strokeWidth={1} />
            <text x={X0 - 8} y={y(t) + 4} textAnchor="end" fontSize={10.5} fill="#6f807a" className="font-mono">{t}</text>
          </g>
        ))}
        <text x={X0 - 8} y={TOP - 4} textAnchor="end" fontSize={10} fill="#6f807a" className="font-mono">kW</text>

        <path d={band(null, cum[0])} fill="url(#g-pv)" />
        <path d={band(cum[0], cum[1])} fill="url(#g-dis)" />
        <path d={band(cum[1], cum[2])} fill="url(#g-grid)" />
        <path d={loadPath} fill="none" stroke="#f3fbf7" strokeWidth={1.8} strokeDasharray="5 4" filter="url(#glow)" />

        {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((hr) => (
          <text key={hr} x={X0 + (hr / 24) * PW} y={TOP + PH + 18} textAnchor="middle" fontSize={10.5} fill="#6f807a" className="font-mono">
            {String(hr).padStart(2, "0")}:00
          </text>
        ))}

        <text x={X0} y={SOC_TOP - 8} fontSize={10.5} fill="#9db0a9" className="font-mono">BATTERY STATE OF CHARGE · max {Math.round(socMax)} kWh</text>
        <rect x={X0} y={SOC_TOP} width={PW} height={SOC_H} fill="rgb(255 255 255 / 0.025)" rx={8} />
        {batteryKwh > 0 ? (
          <>
            <path d={socArea} fill="url(#g-soc)" />
            <path d={socLine} fill="none" stroke="#3ee6b0" strokeWidth={2} filter="url(#glow)" />
          </>
        ) : (
          <text x={X0 + PW / 2} y={SOC_TOP + SOC_H / 2 + 4} textAnchor="middle" fontSize={11} fill="#6f807a">No battery</text>
        )}

        {i !== null ? (
          <g pointerEvents="none">
            <line x1={xi(i + 0.5)} x2={xi(i + 0.5)} y1={TOP} y2={SOC_TOP + SOC_H} stroke="#e6efeb" strokeOpacity={0.35} strokeWidth={1} />
            <circle cx={xi(i + 0.5)} cy={y(load[i])} r={4} fill="#f3fbf7" />
            {batteryKwh > 0 ? <circle cx={xi(i + 0.5)} cy={socY(series.soc_kwh[i])} r={3.5} fill="#3ee6b0" /> : null}
          </g>
        ) : null}
      </svg>

      <div className="pointer-events-none absolute right-2 top-2 min-w-[210px] rounded-[12px] border border-white/10 bg-[#0a100e]/90 px-3 py-2 font-mono text-[11.5px] leading-[1.6] text-fg-dim shadow-xl backdrop-blur" aria-live="off">
        {i === null ? (
          <span>Hover the day for 15-minute detail</span>
        ) : (
          <>
            <div className="text-fg">{clock(i * 0.25)} · ₹{price[i].toFixed(2)}/kWh</div>
            <div>load <span className="text-fg">{load[i].toFixed(1)} kW</span></div>
            <div><span className="text-solar">●</span> solar {series.pv_used_kw[i].toFixed(1)} kW</div>
            <div><span className="text-battery">●</span> battery {net >= 0 ? "+" : ""}{net.toFixed(1)} kW</div>
            <div><span className="text-gridline">●</span> grid {series.grid_kw[i].toFixed(1)} kW</div>
          </>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-fg-dim">
        {LAYERS.map((l) => (
          <span key={l.key} className="inline-flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: l.color }} /> {l.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <i className="w-4 border-t-2 border-dashed border-white/80" /> Plant load
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-[3px] bg-aurora" /> Battery charge
        </span>
      </div>
    </div>
  );
}
