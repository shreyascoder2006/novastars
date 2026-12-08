"use client";

import { useEffect, useRef, useState } from "react";
import { EnterButton } from "./Personas";
import { ArrowRight } from "@phosphor-icons/react";

const pt = (h: number, r: number): [number, number] => {
  const a = ((h - 12) / 24) * Math.PI * 2 - Math.PI / 2;
  return [300 + Math.cos(a) * r, 300 + Math.sin(a) * r];
};
const arc = (a: number, b: number, r: number) => {
  const [x0, y0] = pt(a, r);
  const [x1, y1] = pt(b, r);
  return `M${x0} ${y0}A${r} ${r} 0 ${b - a > 12 ? 1 : 0} 1 ${x1} ${y1}`;
};

/** The story in one picture: the work swings from midnight up to noon when the section comes into view. */
export function NoonSection() {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} className="relative overflow-hidden bg-[linear-gradient(180deg,#0b0d0e,#0c2c52_38%,#174f7d_62%,#0b0d0e)] px-5 py-28 md:px-12 md:py-40" aria-labelledby="noon-h">
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <svg viewBox="0 0 600 600" className="mx-auto overflow-visible w-full max-w-[600px]" role="img" aria-label="A 24 hour clock. Factory work moves from midnight to the cheaper hours around noon.">
          <defs><radialGradient id="ns-sun"><stop stopColor="#ffd98a" stopOpacity="0.9" /><stop offset="1" stopColor="#f5b942" stopOpacity="0" /></radialGradient></defs>
          <circle cx={300} cy={96} r={on ? 190 : 90} fill="url(#ns-sun)" opacity={on ? 0.75 : 0.2} style={{ transition: "all 1.6s cubic-bezier(.3,0,.1,1)" }} />
          {Array.from({ length: 24 }, (_, h) => <path key={h} d={arc(h + 0.07, h + 0.93, 262)} fill="none" strokeWidth={16} stroke={h >= 11 && h < 15 ? "#3ee6b0" : "#ffffff2e"} />)}
          <text x={300} y={18} textAnchor="middle" fontSize={22} fontWeight={700} fill="#f5b942">Noon</text>
          <text x={300} y={596} textAnchor="middle" fontSize={18} fill="#dbe9f5">Midnight</text>
          {[["#3987e5", 22, 25, 13.5, 222], ["#c98500", 23.2, 26.2, 12.3, 184], ["#d55181", 22.6, 25, 13.2, 146]].map(([c, a, b, turn, r], i) => (
            <g key={i} style={{ transformOrigin: "300px 300px", transform: `rotate(${on ? Number(turn) * 15 : 0}deg)`, transition: `transform ${1.5 + i * 0.25}s cubic-bezier(.3,0,.1,1) ${i * 0.12}s` }}>
              <path d={arc(Number(a), Number(b), Number(r))} fill="none" stroke={String(c)} strokeWidth={24} strokeLinecap="round" />
            </g>
          ))}
          <text x={300} y={290} textAnchor="middle" fontSize={19} fill="#dbe9f5">Gujarat HT tariff pays</text>
          <text x={300} y={338} textAnchor="middle" fontSize={42} fontWeight={650} fill="#e6efeb">30 paise</text>
          <text x={300} y={368} textAnchor="middle" fontSize={19} fill="#dbe9f5">a unit, 11:00 to 15:00</text>
        </svg>
        <div>
          <h2 id="noon-h" className="reveal font-headline text-[clamp(2.4rem,5vw,4.8rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-fg">The cheapest hour moved. Has your factory?</h2>
          <p className="reveal mt-6 max-w-[48ch] text-[17px] leading-relaxed text-[#dbe9f5]">For years, running at night earned a discount. In April 2026 Gujarat replaced it with one at noon, when the sun is out.</p>
          <EnterButton className="group mt-9 inline-flex h-14 items-center gap-3 rounded-full bg-[#f5b942] px-7 text-[16.5px] font-semibold text-ink">See it on the digital twin <ArrowRight size={19} weight="bold" className="transition-transform group-hover:translate-x-1" /></EnterButton>
        </div>
      </div>
    </section>
  );
}
