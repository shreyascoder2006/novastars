"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
    <section ref={ref} className="relative overflow-hidden px-5 py-24 md:px-12 md:py-32" aria-labelledby="noon-h">
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <svg viewBox="0 0 600 600" className="mx-auto overflow-visible w-full max-w-[600px]" role="img" aria-label="A 24 hour clock. Factory work moves from midnight to the cheaper hours around noon.">
          <defs><radialGradient id="ns-sun"><stop stopColor="#ffd98a" stopOpacity="0.9" /><stop offset="1" stopColor="#f5b942" stopOpacity="0" /></radialGradient></defs>
          <circle cx={300} cy={96} r={on ? 190 : 90} fill="url(#ns-sun)" opacity={on ? 0.75 : 0.2} style={{ transition: "all 1.6s cubic-bezier(.3,0,.1,1)" }} />
          {Array.from({ length: 24 }, (_, h) => <path key={h} d={arc(h + 0.07, h + 0.93, 262)} fill="none" strokeWidth={16} stroke={h >= 11 && h < 15 ? "#3ee6b0" : "#2c3735"} />)}
          <text x={300} y={18} textAnchor="middle" fontSize={22} fontWeight={700} fill="#f5b942">Noon</text>
          <text x={300} y={596} textAnchor="middle" fontSize={18} fill="#9db0a9">Midnight</text>
          {[["#3987e5", 22, 25, 13.5, 222], ["#c98500", 23.2, 26.2, 12.3, 184], ["#d55181", 22.6, 25, 13.2, 146]].map(([c, a, b, turn, r], i) => (
            <g key={i} style={{ transformOrigin: "300px 300px", transform: `rotate(${on ? Number(turn) * 15 : 0}deg)`, transition: `transform ${1.5 + i * 0.25}s cubic-bezier(.3,0,.1,1) ${i * 0.12}s` }}>
              <path d={arc(Number(a), Number(b), Number(r))} fill="none" stroke={String(c)} strokeWidth={24} strokeLinecap="round" />
            </g>
          ))}
          <text x={300} y={290} textAnchor="middle" fontSize={19} fill="#9db0a9">Gujarat HT tariff pays</text>
          <text x={300} y={338} textAnchor="middle" fontSize={42} fontWeight={650} fill="#e6efeb">30 paise</text>
          <text x={300} y={368} textAnchor="middle" fontSize={19} fill="#9db0a9">a unit, 11:00 to 15:00</text>
        </svg>
        <div>
          <h2 id="noon-h" className="reveal font-headline text-[clamp(2.4rem,5vw,4.8rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-fg">The cheapest hour moved. Has your factory?</h2>
          <p className="reveal mt-6 max-w-[48ch] text-[17px] leading-relaxed text-fg-dim">For years, running at night earned a discount. In April 2026 Gujarat replaced it with one at noon, when the sun is out.</p>
          <ul className="mt-10 border-t border-white/10">
            {[["/noon", "Noon Dial", "Drag your jobs around the clock to where power is cheap"], ["/wave", "Noon Wave", "Watch a whole cluster ride the sun and flatten its peak"], ["/blackout", "Blackout", "Cut the power and see what your plant keeps running"], ["/xray", "Bill X-ray", "Find the avoidable charges hidden in your bill"], ["/bill", "Bill to plan", "Turn one electricity bill into a solar and battery plan"], ["/sunscan", "SunScan", "Find the dust and damage draining your solar roof"]].map(([h, t, d]) => (
              <li key={h} className="border-b border-white/10">
                <Link href={h} className="group flex items-center justify-between gap-6 py-5">
                  <span><span className="block text-[21px] font-semibold tracking-[-0.015em] text-fg">{t}</span><span className="mt-1 block text-[15px] text-fg-dim">{d}</span></span>
                  <ArrowRight size={22} className="shrink-0 text-fg-faint transition-transform duration-300 group-hover:translate-x-1.5 group-hover:text-[#f5b942]" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
