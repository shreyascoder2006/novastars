"use client";

/* eslint-disable react-hooks/immutability -- instance matrices and shader uniforms are GPU-side objects. */

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Dust } from "@/components/three/kit/parts";
import type { StageRef } from "./BlackoutScene";

/** Everything round the plant that makes it a place: trees, street lamps, a lorry, light shafts. */

const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const isDay = (h: number) => Math.max(0, Math.sin(((((h % 24) + 24) % 24) - 6) / 12 * Math.PI));

function Trees() {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 26; i++) out.push([-52 + i * 5.4 + rnd(i, 1) * 2, -11.2 + rnd(i, 2) * 1.6, 0.75 + rnd(i, 3) * 0.6]);
    for (let i = 0; i < 12; i++) out.push([-13 - rnd(i, 4) * 6, -4 + i * 4 + rnd(i, 5) * 2, 0.7 + rnd(i, 6) * 0.7]);
    for (let i = 0; i < 9; i++) out.push([40 + rnd(i, 7) * 16, -8 + i * 2.1, 0.7 + rnd(i, 8) * 0.6]);
    return out.filter(([x, z]) => !(x > -4 && x < 31 && z > -9));
  }, []);
  const blob = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.16 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 8 - v.y * 4) + 0.07 * Math.sin(v.y * 17 + v.x * 13);
      p.setXYZ(i, v.x * n, v.y * n * 0.86, v.z * n);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    spots.forEach(([x, z, s], i) => {
      o.rotation.set(0, 0, 0);
      o.position.set(x, 1.5 * s, z);
      o.scale.set(s, s, s);
      o.updateMatrix();
      trunks.current?.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4 + i;
        const r = k === 0 ? 0 : 1.15 * s;
        o.position.set(x + Math.cos(a) * r, (3.6 + (k === 0 ? 1 : rnd(i, k) * 0.9)) * s, z + Math.sin(a) * r);
        o.rotation.set(rnd(i, k) * 3, a, 0);
        o.scale.setScalar((1.15 + rnd(k, i) * 0.5) * s);
        o.updateMatrix();
        leaves.current?.setMatrixAt(i * 5 + k, o.matrix);
        leaves.current?.setColorAt(i * 5 + k, c.setHSL(0.27 + rnd(i, k) * 0.05, 0.42, 0.13 + rnd(k, i + 3) * 0.07));
      }
    });
    for (const m of [trunks.current, leaves.current]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
  }, [spots]);
  return (
    <>
      <instancedMesh ref={trunks} args={[undefined, undefined, spots.length]} castShadow><cylinderGeometry args={[0.16, 0.26, 3.2, 8]} /><meshStandardMaterial color="#4a3826" roughness={1} /></instancedMesh>
      <instancedMesh ref={leaves} args={[blob, undefined, spots.length * 5]} castShadow receiveShadow><meshStandardMaterial roughness={0.95} /></instancedMesh>
    </>
  );
}

function StreetLamps({ stage }: { stage: StageRef }) {
  const heads = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b2f31", emissive: "#ffd08a", emissiveIntensity: 0 }), []);
  useFrame((_, dt) => {
    const s = stage.current;
    if (s) heads.emissiveIntensity = THREE.MathUtils.damp(heads.emissiveIntensity, s.grid ? Math.max(0, 1 - isDay(s.hour) * 4) * 7 : 0, s.grid ? 3 : 20, dt);
  });
  const xs = Array.from({ length: 11 }, (_, i) => -60 + i * 15);
  return (
    <>
      {xs.map((x) => (
        <group key={x} position={[x, 0, -14]}>
          <mesh position={[0, 3.4, 0]}><cylinderGeometry args={[0.06, 0.1, 6.8, 8]} /><meshStandardMaterial color="#596165" metalness={0.7} roughness={0.5} /></mesh>
          <mesh position={[0, 6.75, -0.8]} rotation={[0.1, 0, 0]}><boxGeometry args={[0.08, 0.06, 1.7]} /><meshStandardMaterial color="#596165" metalness={0.7} roughness={0.5} /></mesh>
          <mesh position={[0, 6.7, -1.6]} material={heads}><boxGeometry args={[0.28, 0.08, 0.7]} /></mesh>
        </group>
      ))}
    </>
  );
}

function Lorry({ color = "#c4581e" }: { color?: string }) {
  const paint = <meshPhysicalMaterial color={color} roughness={0.4} clearcoat={0.6} />;
  return (
    <group>
      <mesh position={[2.6, 1.55, 0]} castShadow><boxGeometry args={[1.7, 2.1, 2.2]} />{paint}</mesh>
      <mesh position={[3.46, 1.95, 0]}><planeGeometry args={[0.01, 0.01]} /></mesh>
      <mesh position={[3.46, 1.95, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.9, 0.8]} /><meshPhysicalMaterial color="#0d1418" roughness={0.06} clearcoat={1} /></mesh>
      <mesh position={[-0.9, 1.95, 0]} castShadow receiveShadow><boxGeometry args={[5, 2.1, 2.3]} /><meshStandardMaterial color="#3d5a52" roughness={0.85} /></mesh>
      {[-2.6, -1.4, -0.2, 1].map((x) => <mesh key={x} position={[x, 1.95, 0]}><boxGeometry args={[0.1, 2.14, 2.36]} /><meshStandardMaterial color="#2f4740" /></mesh>)}
      <mesh position={[0.2, 0.8, 0]}><boxGeometry args={[6.8, 0.25, 1.4]} /><meshStandardMaterial color="#1a1c1e" /></mesh>
      {[2.5, -1.4, -2.6].flatMap((x) => [-1, 1].map((z) => <mesh key={`${x}${z}`} position={[x, 0.52, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.52, 0.52, 0.34, 20]} /><meshStandardMaterial color="#141516" roughness={0.9} /></mesh>))}
      {[-0.75, 0.75].map((z) => <mesh key={z} position={[3.48, 1, z]}><boxGeometry args={[0.04, 0.22, 0.34]} /><meshBasicMaterial color={[3, 2.7, 2]} toneMapped={false} /></mesh>)}
    </group>
  );
}

function Traffic({ calm }: { calm: boolean }) {
  const a = useRef<THREE.Group>(null);
  const b = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = calm ? 4 : clock.elapsedTime;
    a.current?.position.set(((t * 7) % 190) - 85, 0, -15.6);
    b.current?.position.set(105 - ((t * 6 + 60) % 190), 0, -18.6);
  });
  return (
    <>
      <group ref={a}><Lorry color="#b8461c" /></group>
      <group ref={b} rotation={[0, Math.PI, 0]}><Lorry color="#205a8c" /></group>
      <group position={[-9, 0, 13]} rotation={[0, 0.2, 0]}><Lorry color="#c98a1c" /></group>
    </>
  );
}

function Shafts({ stage }: { stage: StageRef }) {
  const mat = useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 64; c.height = 256;
    const g = c.getContext("2d")!;
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, "rgba(255,255,255,1)"); v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = "destination-in";
    const h = g.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(0.5, "rgba(0,0,0,1)"); h.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: "#ffe9c2", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  }, []);
  useFrame(() => { if (mat) mat.opacity = isDay(stage.current?.hour ?? 12) * 0.07; });
  if (!mat) return null;
  return <>{[3, 10, 17].flatMap((x) => [0, 1].map((k) => <mesh key={`${x}${k}`} material={mat} position={[x + 1.2, 3.6, 4.6]} rotation={[0.28, k * 1.2, 0.22]}><planeGeometry args={[3, 7.4]} /></mesh>))}</>;
}

const YARD: [number, number, number] = [26, 5, 16];
const MID: [number, number, number] = [11, 2.8, 7];
export function Surroundings({ stage, calm }: { stage: StageRef; calm: boolean }) {
  return (
    <>
      <Trees />
      <StreetLamps stage={stage} />
      <Traffic calm={calm} />
      <Shafts stage={stage} />
      <Dust count={500} box={YARD} center={MID} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[11, -0.02, -17]}><planeGeometry args={[230, 0.18]} /><meshStandardMaterial color="#b7a46a" roughness={0.9} /></mesh>
    </>
  );
}
