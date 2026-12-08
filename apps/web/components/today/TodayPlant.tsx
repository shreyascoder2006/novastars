"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { BlackoutScene, type Stage } from "@/components/blackout/BlackoutScene";
import { LOADS, type LoadId } from "@/lib/blackout/model";

const ALL = LOADS.map((l) => l.id) as LoadId[];
const none = () => {};

/** The plant at this hour of the day, as a backdrop. Pauses once it has scrolled away. */
export default function TodayPlant({ hour }: { hour: number }) {
  const calm = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(true);
  const stage = useRef<Stage>({ hour, soc: 0.9, sun: false, grid: true, battery: false, lit: ALL });
  useEffect(() => {
    stage.current.hour = hour;
    stage.current.sun = hour > 6.5 && hour < 17.5;
  }, [hour]);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-0">
      <BlackoutScene stage={stage} lit={ALL} shot="hero" calm={calm} onToggle={none} paused={!seen} />
    </div>
  );
}
