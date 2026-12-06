"use client";

/* eslint-disable react-hooks/immutability -- camera, refs and scratch vectors are mutated inside useFrame by design. */

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Grid, Line } from "@react-three/drei";
import * as THREE from "three";
import type { Line2 } from "three-stdlib";
import { KitCanvas } from "@/components/three/kit/KitCanvas";

/* An illustrative night-time industrial microgrid: three factory districts, a solar field, wind,
   and a battery hub, with energy flowing between them. It is a picture of the idea, not data. */

const AURORA = "#3ee6b0";
const SOLAR = "#f5b942";
const SKY = "#5ab8ff";

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Block = { x: number; z: number; w: number; d: number; h: number; chimney: boolean; pv: boolean };

function district(cx: number, cz: number, n: number, seed: number): Block[] {
  const r = rng(seed);
  const out: Block[] = [];
  const cols = Math.ceil(Math.sqrt(n));
  for (let i = 0; i < n; i++) {
    const gx = i % cols;
    const gz = Math.floor(i / cols);
    out.push({
      x: cx + (gx - (cols - 1) / 2) * 2.7 + (r() - 0.5) * 0.5,
      z: cz + (gz - (cols - 1) / 2) * 2.5 + (r() - 0.5) * 0.5,
      w: 1.5 + r() * 0.9,
      d: 1.2 + r() * 0.7,
      h: 0.55 + r() * 0.7,
      chimney: r() > 0.62,
      pv: r() > 0.25,
    });
  }
  return out;
}

const DISTRICTS = [
  { c: [-8.5, -3.5] as const, blocks: district(-8.5, -3.5, 9, 7) },
  { c: [7.5, -5.5] as const, blocks: district(7.5, -5.5, 6, 21) },
  { c: [4.5, 6.5] as const, blocks: district(4.5, 6.5, 8, 43) },
];

const HUB = new THREE.Vector3(-0.8, 0, 1.2);
const FIELD = { x: -9, z: 7, rows: 6, per: 9 };
const WIND = [
  [13.5, 4] as const,
  [15.5, 0.5] as const,
  [12.5, 8.5] as const,
];

function FactoryBlock({ b }: { b: Block }) {
  return (
    <group position={[b.x, 0, b.z]}>
      <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.w, b.h, b.d]} />
        <meshStandardMaterial color="#17211f" roughness={0.75} metalness={0.25} envMapIntensity={0.6} />
      </mesh>
      {/* lit window strip on the front face */}
      <mesh position={[0, b.h * 0.45, b.d / 2 + 0.005]}>
        <planeGeometry args={[b.w * 0.82, 0.07]} />
        <meshStandardMaterial color={SOLAR} emissive={SOLAR} emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      {b.pv ? (
        <mesh position={[0, b.h + 0.05, 0]} rotation={[-0.32, 0, 0]} castShadow>
          <boxGeometry args={[b.w * 0.86, 0.03, b.d * 0.8]} />
          <meshStandardMaterial color="#0d2742" roughness={0.25} metalness={0.7} emissive="#1d4f86" emissiveIntensity={0.35} envMapIntensity={1.2} />
        </mesh>
      ) : null}
      {b.chimney ? (
        <group position={[b.w * 0.32, b.h, -b.d * 0.25]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.9, 12]} />
            <meshStandardMaterial color="#202b29" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.91, 0]}>
            <torusGeometry args={[0.095, 0.018, 8, 20]} />
            <meshStandardMaterial color="#ff7a5c" emissive="#ff7a5c" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}

function SolarField() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = FIELD.rows * FIELD.per;
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, 0)), []);
  const setRef = (mesh: THREE.InstancedMesh | null) => {
    ref.current = mesh;
    if (!mesh) return;
    let k = 0;
    for (let r = 0; r < FIELD.rows; r++)
      for (let c = 0; c < FIELD.per; c++) {
        m.compose(new THREE.Vector3(FIELD.x + (c - FIELD.per / 2) * 0.95, 0.32, FIELD.z + (r - FIELD.rows / 2) * 1.05), q, new THREE.Vector3(1, 1, 1));
        mesh.setMatrixAt(k++, m);
      }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return (
    <instancedMesh ref={setRef} args={[undefined, undefined, count]} castShadow receiveShadow>
      <boxGeometry args={[0.86, 0.035, 0.7]} />
      <meshStandardMaterial color="#0c2440" roughness={0.18} metalness={0.8} emissive="#2a6cb0" emissiveIntensity={0.3} envMapIntensity={1.4} />
    </instancedMesh>
  );
}

function Turbine({ x, z, phase }: { x: number; z: number; phase: number }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.z -= dt * 0.9;
  });
  return (
    <group position={[x, 0, z]} rotation={[0, -0.6 + phase, 0]}>
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.11, 4.2, 12]} />
        <meshStandardMaterial color="#cfdcd6" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[0, 4.22, 0.08]}>
        <boxGeometry args={[0.16, 0.16, 0.42]} />
        <meshStandardMaterial color="#e6efeb" roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.3, -0.1]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshStandardMaterial color="#ff5a47" emissive="#ff5a47" emissiveIntensity={4} toneMapped={false} />
      </mesh>
      <group ref={rotor} position={[0, 4.22, 0.32]} rotation={[0, 0, phase * 3]}>
        {[0, 1, 2].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI * 2) / 3]} position={[0, 0, 0]}>
            <boxGeometry args={[0.07, 1.6, 0.02]} />
            <meshStandardMaterial color="#e6efeb" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function BatteryHub() {
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (glow.current) glow.current.emissiveIntensity = 2.2 + Math.sin(clock.elapsedTime * 2.2) * 0.8;
  });
  return (
    <group position={HUB}>
      {[-1.05, 0, 1.05].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.84, 2.1]} />
            <meshStandardMaterial color="#dfe9e4" roughness={0.5} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.86, 0]}>
            <boxGeometry args={[0.92, 0.035, 2.12]} />
            <meshStandardMaterial ref={x === 0 ? glow : undefined} color={AURORA} emissive={AURORA} emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
          <mesh position={[0.455, 0.42, 0]}>
            <planeGeometry args={[0.02, 0.5]} />
            <meshStandardMaterial color={AURORA} emissive={AURORA} emissiveIntensity={2} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 2.2, 0]} intensity={14} distance={9} color={AURORA} />
    </group>
  );
}

/** A glowing dashed cable along a curve, with packets of energy travelling along it. */
function Flow({ from, to, color, lift = 1.4, speed = 0.18, packets = 3 }: { from: THREE.Vector3; to: THREE.Vector3; color: string; lift?: number; speed?: number; packets?: number }) {
  const curve = useMemo(() => {
    const mid = from.clone().lerp(to, 0.5);
    mid.y = lift;
    return new THREE.CatmullRomCurve3([from.clone().setY(0.25), mid, to.clone().setY(0.25)]);
  }, [from, to, lift]);
  const points = useMemo(() => curve.getPoints(60), [curve]);
  const line = useRef<Line2>(null);
  const balls = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }, dt) => {
    if (line.current) line.current.material.dashOffset -= dt * 0.9;
    const t = clock.elapsedTime * speed;
    balls.current.forEach((b, k) => {
      if (!b) return;
      b.position.copy(curve.getPointAt((t + k / packets) % 1));
    });
  });
  return (
    <group>
      <Line ref={line} points={points} color={color} lineWidth={1.6} dashed dashSize={0.35} gapSize={0.25} transparent opacity={0.75} />
      {Array.from({ length: packets }, (_, k) => (
        <mesh key={k} ref={(m) => { balls.current[k] = m; }}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={5} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Rig({ reduce }: { reduce: boolean }) {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(0, 0.6, 0), []);
  const pointer = useRef({ x: 0, y: 0 });
  useFrame((state, dt) => {
    pointer.current.x += (state.pointer.x - pointer.current.x) * Math.min(1, dt * 2);
    pointer.current.y += (state.pointer.y - pointer.current.y) * Math.min(1, dt * 2);
    const t = reduce ? 0.6 : state.clock.elapsedTime * 0.045 + 0.6;
    const r = size.width < 700 ? 30 : 24.5;
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(Math.sin(t) * r + pointer.current.x * 1.5, 11.5 + pointer.current.y * 1.2, Math.cos(t) * r);
    cam.lookAt(look);
  });
  return null;
}

/** `active` pauses the render loop while the hero is off-screen, so the page below stays smooth. */
export function CityScene({ reduce = false, active = true }: { reduce?: boolean; active?: boolean }) {
  const hubTargets = useMemo(() => DISTRICTS.map((d) => new THREE.Vector3(d.c[0], 0, d.c[1])), []);
  const fieldPos = useMemo(() => new THREE.Vector3(FIELD.x, 0, FIELD.z), []);
  const windPos = useMemo(() => new THREE.Vector3(WIND[0][0], 0, WIND[0][1]), []);
  return (
    <KitCanvas maxTier="medium" frameloop={active ? "always" : "never"} hdri="sky" envIntensity={0.18} background="#050a09" bloom={1.15} aoRadius={0.8} camera={{ position: [0, 11.5, 24.5], fov: 34, near: 0.1, far: 140 }} ariaLabel="An illustrated industrial microgrid at night: factory districts, a solar field, wind turbines and a battery hub linked by flowing energy">
      <fog attach="fog" args={["#050a09", 22, 52]} />
      <hemisphereLight args={["#9fc7d8", "#050a09", 0.35]} />
      <directionalLight position={[-12, 18, 8]} intensity={1.1} color="#b9d6ff" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[60, 96]} />
        <meshStandardMaterial color="#08100e" roughness={0.95} metalness={0} />
      </mesh>
      <Grid position={[0, 0.01, 0]} args={[80, 80]} cellSize={1} cellThickness={0.5} cellColor="#12302a" sectionSize={5} sectionThickness={0.9} sectionColor="#1d5c4c" fadeDistance={46} fadeStrength={1.6} infiniteGrid />

      {DISTRICTS.flatMap((d) => d.blocks).map((b, i) => (
        <FactoryBlock key={i} b={b} />
      ))}
      <SolarField />
      {WIND.map(([x, z], i) => (
        <Turbine key={i} x={x} z={z} phase={i * 0.7} />
      ))}
      <BatteryHub />

      <Flow from={fieldPos} to={HUB} color={SOLAR} lift={2.2} speed={0.16} />
      <Flow from={windPos} to={HUB} color={SKY} lift={2.6} speed={0.13} />
      {hubTargets.map((t, i) => (
        <Flow key={i} from={HUB} to={t} color={AURORA} lift={1.6 + i * 0.3} speed={0.2 + i * 0.03} />
      ))}
      <Rig reduce={reduce} />
    </KitCanvas>
  );
}
