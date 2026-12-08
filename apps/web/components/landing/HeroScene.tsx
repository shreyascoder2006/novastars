"use client";

/* eslint-disable react-hooks/immutability -- the camera, stage and scratch vectors are mutated inside useFrame by design. */

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { KitCanvas } from "@/components/three/kit/KitCanvas";
import { VMC } from "@/components/three/VMC";
import { Plant, type Stage, type StageRef } from "@/components/blackout/BlackoutScene";
import { LOADS, type LoadId } from "@/lib/blackout/model";

/** Scroll progress of the pinned hero (0..1), written by GSAP, read every frame. */
export const hero = { p: 0, px: 0, py: 0 };

/** One continuous shot through a day: dawn over the cluster, noon inside, the machine, a power cut at dusk. */
type Key = { at: number; pos: [number, number, number]; look: [number, number, number]; hour: number };
const KEYS: Key[] = [
  { at: 0, pos: [45, 7.5, 38], look: [7, 9.6, 0], hour: 6.75 },
  { at: 0.18, pos: [36, 8.5, 31], look: [9, 3.5, 4], hour: 9.5 },
  { at: 0.3, pos: [22.5, 3.6, 7.4], look: [8, 2, 6], hour: 12.3 },
  { at: 0.4, pos: [13.5, 2.5, 7.3], look: [4.6, 1.6, 4.2], hour: 12.8 },
  { at: 0.52, pos: [6.9, 1.95, 7.1], look: [4.15, 1.35, 4], hour: 13.4 },
  { at: 0.6, pos: [5.3, 1.5, 5.8], look: [4, 1.22, 4], hour: 14 },
  { at: 0.67, pos: [7.2, 2.2, 7.1], look: [4.1, 1.4, 4.4], hour: 15 },
  { at: 0.73, pos: [17, 3.2, 7.4], look: [5, 2, 6], hour: 16.5 },
  { at: 0.8, pos: [33, 7, 21], look: [11, 3, 5], hour: 18.1 },
  { at: 0.9, pos: [41, 8.5, 31], look: [11, 3.2, 5], hour: 18.9 },
  { at: 1, pos: [44, 10, 35], look: [10, 3.6, 4], hour: 19.6 },
];
export const CUT = 0.85;
export const BACK = 0.9;
const ease = (t: number) => t * t * (3 - 2 * t);
const keyAt = (p: number) => {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].at) i++;
  return { i, f: Math.max(0, Math.min(1, (p - KEYS[i].at) / (KEYS[i + 1].at - KEYS[i].at))) };
};
export const heroHour = (p: number) => {
  const { i, f } = keyAt(p);
  return KEYS[i].hour + (KEYS[i + 1].hour - KEYS[i].hour) * f;
};

export type HeroStage = { near: boolean; severity: number; power: "grid" | "dark" | "battery" };
export function heroStage(p: number): HeroStage {
  return { near: p > 0.46 && p < 0.69, severity: p > 0.48 && p < 0.72 ? Math.max(0, Math.min(0.95, (p - 0.5) / 0.08)) : 0, power: p < CUT ? "grid" : p < BACK ? "dark" : "battery" };
}

function Rig({ stage, reduce }: { stage: StageRef; reduce: boolean }) {
  const { camera, size } = useThree();
  const v = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3(), cur: new THREE.Vector3(...KEYS[0].look), a: new THREE.Vector3(), b: new THREE.Vector3() });
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = size.width < size.height ? 46 : 34;
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  useFrame((state, dt) => {
    const { pos, look, cur, a, b } = v.current;
    const p = Math.max(0, Math.min(1, hero.p));
    const { i, f } = keyAt(p);
    const e = ease(f);
    pos.copy(a.set(...KEYS[i].pos)).lerp(b.set(...KEYS[i + 1].pos), e);
    look.copy(a.set(...KEYS[i].look)).lerp(b.set(...KEYS[i + 1].look), e);
    if (stage.current) {
      const s = heroStage(p);
      stage.current.hour = heroHour(p);
      stage.current.grid = s.power === "grid";
      stage.current.battery = s.power === "battery";
      stage.current.sun = stage.current.hour > 7 && stage.current.hour < 17.5;
      stage.current.soc = s.power === "battery" ? 0.86 : 0.95;
      stage.current.lit = LIT[s.power];
    }
    if (!reduce) {
      const t = state.clock.elapsedTime;
      const far = Math.min(1, pos.distanceTo(look) / 30);
      pos.x += (Math.sin(t * 0.11) * 0.8 + hero.px * 2.2) * far;
      pos.y += (Math.sin(t * 0.15) * 0.25 - hero.py * 0.9) * far;
    }
    const k = reduce ? 1 : 1 - Math.exp(-dt * 4);
    camera.position.lerp(pos, k);
    cur.lerp(look, k);
    camera.lookAt(cur);
  });
  return null;
}

const LIT: Record<HeroStage["power"], LoadId[]> = { grid: LOADS.map((l) => l.id), dark: [], battery: ["lights", "cnc", "air"] };
const none = () => {};

/** Reports the first drawn frames so the page can fade from the still picture to the live scene. */
function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => { if (++n.current === 40) onReady(); });
  return null;
}

export function HeroScene({ stage: look, reduce, clockRef }: { stage: HeroStage; reduce: boolean; clockRef: RefObject<HTMLElement | null> }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(true);
  const [ready, setReady] = useState(false);
  const stage = useRef<Stage>({ hour: KEYS[0].hour, soc: 0.95, sun: true, grid: true, battery: false, lit: LIT.grid });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      hero.px = e.clientX / window.innerWidth - 0.5;
      hero.py = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onMove);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    if (box.current) io.observe(box.current);
    const id = setInterval(() => {
      const h = heroHour(hero.p);
      if (clockRef.current) clockRef.current.textContent = `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
    }, 60);
    return () => { window.removeEventListener("pointermove", onMove); io.disconnect(); clearInterval(id); };
  }, [clockRef]);
  const faults = useMemo(() => (look.severity > 0.02 ? [{ componentId: "cnc-04-brg-front", severity: look.severity }] : []), [look.severity]);
  const thermal = useMemo(() => ({ "cnc-04-brg-front": 38 + look.severity * 30 }), [look.severity]);
  const on = look.power !== "dark";
  return (
    <div ref={box} className="h-full w-full transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }}>
      <KitCanvas className="film-grade" hdri="sky" frameloop={seen ? "always" : "never"} background="#1b2a44" bloom={0.75} envIntensity={0.4} aoRadius={1.2} maxTier="medium" camera={{ position: KEYS[0].pos, fov: 34, near: 0.1, far: 260 }} ariaLabel="A small factory through one day, from sunrise to a power cut at night">
        <Plant stage={stage} lit={LIT[look.power]} calm={reduce} onToggle={none} machine={<VMC detail="hero" mode={look.near ? "cutaway" : "exterior"} thermal={thermal} faults={faults} vibration={look.severity} status={!on ? "idle" : look.severity > 0.75 ? "attention" : "ok"} running={on} rpm={6000} />} />
        <Rig stage={stage} reduce={reduce} />
        <Ready onReady={() => setReady(true)} />
      </KitCanvas>
    </div>
  );
}
