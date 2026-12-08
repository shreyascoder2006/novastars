"use client";

import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { KitCanvas } from "@/components/three/kit/KitCanvas";
import { STEPS, isPeak, isSolarHour } from "@/lib/noon/model";
import type { Plan, WaveFactory } from "@/lib/noon/wave";

// deeper than the legend swatches: the filmic tone map lightens them back
const SUN = "#ff9500";
const GRID = "#0a6cff";

export type Clock = RefObject<{ t: number; playing: boolean }>;

/** Factories on a sunflower spiral round the substation: even spacing for any count. */
const spot = (i: number): [number, number] => {
  const r = 1.75 + Math.sqrt(i) * 1.12;
  const a = i * 2.39996;
  return [Math.cos(a) * r * 1.18, Math.sin(a) * r];
};
const sample = (row: number[], t: number) => {
  const i = Math.floor(t) % STEPS;
  return row[i] + (row[(i + 1) % STEPS] - row[i]) * (t % 1);
};

export function WaveScene({ view, factories, plan, clock, picked, onPick }: { view: "cluster" | "ridge"; factories: WaveFactory[]; plan: Plan; clock: Clock; picked: string | null; onPick: (id: string | null) => void }) {
  return (
    <KitCanvas key={view} background="#070c0c" bloom={0.9} maxTier="medium" envIntensity={0.35} camera={view === "cluster" ? { position: [8.6, 8.4, 14.4], fov: 36, near: 0.1, far: 90 } : { position: [-7.2, 7.4, 13.6], fov: 34, near: 0.1, far: 90 }} ariaLabel={view === "cluster" ? "3D model of the factory cluster. Towers show each factory's power through the day." : "3D surface of power use by hour and factory."}>
      {view === "cluster" ? <Cluster factories={factories} plan={plan} clock={clock} picked={picked} onPick={onPick} /> : <Ridge plan={plan} clock={clock} />}
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.4} maxPolarAngle={1.35} target={[0, 0.8, 0]} />
    </KitCanvas>
  );
}

function Cluster({ factories, plan, clock, picked, onPick }: { factories: WaveFactory[]; plan: Plan; clock: Clock; picked: string | null; onPick: (id: string | null) => void }) {
  const sun = useRef<THREE.Group>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.AmbientLight>(null);
  const big = useMemo(() => Math.max(1, ...plan.load.flat()), [plan]);
  const kwh = useMemo(() => Math.max(1, ...factories.map((f) => f.daily_kwh)), [factories]);
  const tint = useMemo(() => ({ night: new THREE.Color("#050a14"), day: new THREE.Color("#1b4a5c"), dusk: new THREE.Color("#4a2a22"), c: new THREE.Color() }), []);
  useFrame(({ scene }) => {
    const h = (clock.current?.t ?? 0) / 2;
    const a = ((h - 6) / 12) * Math.PI;
    const up = Math.max(0, Math.sin(a));
    const low = Math.max(0, 1 - Math.abs(Math.sin(a)) * 3.2) * (h > 4.5 && h < 19.5 ? 1 : 0);
    tint.c.copy(tint.night).lerp(tint.day, up).lerp(tint.dusk, low * 0.8);
    if (scene.background instanceof THREE.Color) scene.background.copy(tint.c);
    scene.fog?.color.copy(tint.c);
    sun.current?.position.set(-Math.cos(a) * 12, Math.sin(a) * 8.5, -7);
    if (key.current) {
      key.current.position.set(-Math.cos(a) * 12, Math.max(1.5, Math.sin(a) * 10), -2);
      key.current.intensity = 0.3 + up * 1.7;
      key.current.color.set("#8fb4ff").lerp(new THREE.Color("#ffd796"), Math.min(1, up * 2.5));
    }
    if (fill.current) fill.current.intensity = 0.3 + up * 0.5;
  });
  return (
    <>
      <fog attach="fog" args={["#070c0c", 17, 36]} />
      <ambientLight ref={fill} intensity={0.3} />
      <directionalLight ref={key} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
      <group ref={sun}>
        <mesh>
          <sphereGeometry args={[0.55, 32, 24]} />
          <meshBasicMaterial color={[3, 1.9, 0.7]} toneMapped={false} fog={false} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={() => onPick(null)}>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#0a1a1a" roughness={1} />
      </mesh>
      {[3.2, 5.2, 7.2].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={[1.18, 1, 1]}>
          <ringGeometry args={[r, r + 0.02, 96]} />
          <meshBasicMaterial color="#1d2e2a" />
        </mesh>
      ))}
      <Substation />
      {factories.map((f, i) => (
        <Unit key={f.id} at={spot(i)} size={0.55 + 0.45 * Math.sqrt(f.daily_kwh / kwh)} load={plan.load[i]} solar={plan.solar[i]} big={big} clock={clock} on={picked === f.id} onPick={() => onPick(picked === f.id ? null : f.id)} />
      ))}
    </>
  );
}

function Substation() {
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[0.95, 1, 0.16, 6]} />
        <meshStandardMaterial color="#22302c" roughness={0.7} />
      </mesh>
      {[-0.4, 0.4].map((x) => (
        <group key={x} position={[x, 0.16, 0]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.14, 1.8, 4]} />
            <meshStandardMaterial color="#8b9993" metalness={0.7} roughness={0.4} />
          </mesh>
          {[1.25, 1.6].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.05, 0.04, 0.8]} />
              <meshStandardMaterial color="#8b9993" metalness={0.7} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Unit({ at, size, load, solar, big, clock, on, onPick }: { at: [number, number]; size: number; load: number[]; solar: number[]; big: number; clock: Clock; on: boolean; onPick: () => void }) {
  const sunBar = useRef<THREE.Mesh>(null);
  const gridBar = useRef<THREE.Mesh>(null);
  const dots = useRef<THREE.Group>(null);
  const h = useRef({ s: 0, g: 0, phase: 0 });
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 1.7, 0), new THREE.Vector3(at[0] * 0.5, 2.3, at[1] * 0.5), new THREE.Vector3(at[0], 0.75 * size, at[1])), [at[0], at[1], size]); // eslint-disable-line react-hooks/exhaustive-deps
  const pts = useMemo(() => curve.getPoints(24), [curve]);
  const w = 1.05 * size;
  const roofY = 0.62 * size;
  useFrame((_, dt) => {
    const t = clock.current?.t ?? 0;
    const s = sample(solar, t);
    const g = Math.max(0, sample(load, t) - s);
    const m = h.current;
    m.s = THREE.MathUtils.damp(m.s, (s / big) * 3.6, 7, dt);
    m.g = THREE.MathUtils.damp(m.g, (g / big) * 3.6, 7, dt);
    if (sunBar.current) {
      sunBar.current.scale.y = Math.max(0.001, m.s);
      sunBar.current.position.y = roofY + m.s / 2;
    }
    if (gridBar.current) {
      gridBar.current.scale.y = Math.max(0.001, m.g);
      gridBar.current.position.y = roofY + m.s + 0.03 + m.g / 2;
    }
    m.phase = (m.phase + Math.min(dt, 0.1) * (0.1 + (g / big) * 0.8)) % 1;
    dots.current?.children.forEach((d, k) => {
      curve.getPoint((m.phase + k / 3) % 1, d.position);
      d.scale.setScalar(0.4 + (g / big) * 1.5);
      d.visible = g > big * 0.02;
    });
  });
  return (
    <>
      <Line points={pts} color="#2d5570" lineWidth={1} transparent opacity={0.7} />
      <group ref={dots}>
        {[0, 1, 2].map((k) => (
          <mesh key={k}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshBasicMaterial color={[0.25, 1.1, 3.2]} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group position={[at[0], 0, at[1]]} onClick={(e) => { e.stopPropagation(); onPick(); }} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
        <mesh position={[0, roofY / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, roofY, w * 0.8]} />
          <meshStandardMaterial color={on ? "#d8e6df" : "#4b5a55"} roughness={0.75} />
        </mesh>
        {[-1, 0, 1].map((k) => (
          <mesh key={k} position={[(k * w) / 3, roofY + 0.03, 0]} rotation={[0, 0, 0.14]} castShadow>
            <boxGeometry args={[w / 3.5, 0.03, w * 0.72]} />
            <meshStandardMaterial color="#17305c" metalness={0.5} roughness={0.25} />
          </mesh>
        ))}
        {[-0.28, 0, 0.28].map((x) => (
          <mesh key={x} position={[x * w, roofY * 0.45, w * 0.401]}>
            <planeGeometry args={[w * 0.16, roofY * 0.28]} />
            <meshBasicMaterial color="#ffc978" />
          </mesh>
        ))}
        <mesh ref={sunBar}>
          <cylinderGeometry args={[w * 0.13, w * 0.13, 1, 24]} />
          <meshStandardMaterial color={SUN} emissive={SUN} emissiveIntensity={0.55} roughness={0.35} transparent opacity={0.92} />
        </mesh>
        <mesh ref={gridBar}>
          <cylinderGeometry args={[w * 0.13, w * 0.13, 1, 24]} />
          <meshStandardMaterial color={GRID} emissive={GRID} emissiveIntensity={0.55} roughness={0.35} transparent opacity={0.92} />
        </mesh>
        {on ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[w * 0.85, w * 0.92, 40]} />
            <meshBasicMaterial color="#3ee6b0" />
          </mesh>
        ) : null}
      </group>
    </>
  );
}

/** The day as a landscape: hours run left to right, factories front to back, height is grid power. */
function Ridge({ plan, clock }: { plan: Plan; clock: Clock }) {
  const n = plan.load.length;
  const ROWS = 64;
  const X = 11;
  const Z = 6.4;
  const mesh = useRef<THREE.Mesh<THREE.PlaneGeometry>>(null);
  const bar = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(X, Z, STEPS - 1, ROWS - 1).rotateX(-Math.PI / 2);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(STEPS * ROWS * 3), 3));
    return g;
  }, []);
  const target = useMemo(() => {
    const cell = plan.load.map((l, f) => l.map((v, i) => v - plan.solar[f][i]));
    const max = Math.max(1, ...plan.load.flat());
    const out = new Float32Array(STEPS * ROWS);
    for (let r = 0; r < ROWS; r++) {
      const f = (r / (ROWS - 1)) * (n - 1);
      const a = Math.floor(f);
      const b = Math.min(n - 1, a + 1);
      const k = f - a;
      const s = k * k * (3 - 2 * k);
      for (let i = 0; i < STEPS; i++) out[r * STEPS + i] = ((cell[a][i] * (1 - s) + cell[b][i] * s) / max) * 4.4;
    }
    return out;
  }, [plan, n]);
  const cols = useMemo(() => ({ low: new THREE.Color("#0f3a3a"), sun: new THREE.Color("#00d48c"), peak: new THREE.Color("#ff3414"), plain: new THREE.Color("#1478ff"), c: new THREE.Color() }), []);
  const settled = useRef<Float32Array | null>(null);
  useFrame((_, dt) => {
    if (bar.current) bar.current.position.x = ((clock.current?.t ?? 0) / (STEPS - 1) - 0.5) * X;
    const g = mesh.current?.geometry;
    if (!g || settled.current === target) return;
    const p = g.attributes.position as THREE.BufferAttribute;
    const c = g.attributes.color as THREE.BufferAttribute;
    let left = 0;
    for (let k = 0; k < target.length; k++) {
      const y = THREE.MathUtils.damp(p.getY(k), target[k], 2.6, dt);
      left = Math.max(left, Math.abs(y - target[k]));
      p.setY(k, y);
      const hr = (k % STEPS) / 2;
      cols.c.copy(cols.low).lerp(isPeak(hr) ? cols.peak : isSolarHour(hr, "HT") ? cols.sun : cols.plain, Math.min(1, y / 3));
      c.setXYZ(k, cols.c.r, cols.c.g, cols.c.b);
    }
    p.needsUpdate = true;
    c.needsUpdate = true;
    g.computeVertexNormals();
    if (left < 0.004) settled.current = target;
  });
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[-6, 9, 5]} intensity={2.4} color="#ffe6bd" />
      <mesh ref={mesh} geometry={geo} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <planeGeometry args={[X + 0.5, Z + 0.5]} />
        <meshStandardMaterial color="#0c1514" />
      </mesh>
      <mesh ref={bar} position={[0, 2, 0]}>
        <boxGeometry args={[0.03, 4.2, Z]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.05} depthWrite={false} />
      </mesh>
    </>
  );
}
