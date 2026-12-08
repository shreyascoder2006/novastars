"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { KitCanvas } from "@/components/three/kit/KitCanvas";
import { lossColor } from "./loss-color";

const COLS = 6;
const PW = 1.5;
const PH = 0.95;
export const ROWS = 4;

const pos = (i: number): [number, number, number] => [((i % COLS) - (COLS - 1) / 2) * (PW + 0.12), 0, (Math.floor(i / COLS) - (ROWS - 1) / 2) * (PH + 0.3)];


/** The scanned roof: every module wears its own photo, and the drone hovers over the one selected. */
export function RoofScene({ images, loss, selected, onSelect, scanning }: { images: HTMLCanvasElement[]; loss: number[]; selected: number; onSelect: (i: number) => void; scanning: boolean }) {
  return (
    <KitCanvas background="#0d1817" bloom={0.7} maxTier="medium" envIntensity={0.7} hdri="sky" camera={{ position: [5.2, 7, 10.4], fov: 36, near: 0.1, far: 80 }} ariaLabel="3D solar roof. Use the panel list below to select a module.">
      <fog attach="fog" args={["#0d1817", 11, 30]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 9, 4]} intensity={2.2} color="#ffe2b0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <group position={[0, -0.6, 0]}>
        <mesh receiveShadow position={[0, -0.65, 0]}>
          <boxGeometry args={[11.4, 1, 7]} />
          <meshStandardMaterial color="#18211f" roughness={0.85} metalness={0.2} />
        </mesh>
        {Array.from({ length: 38 }, (_, i) => (
          <mesh key={i} position={[-5.6 + i * 0.303, -0.13, 0]}>
            <boxGeometry args={[0.07, 0.05, 7]} />
            <meshStandardMaterial color="#212c29" roughness={0.7} metalness={0.3} />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.15, 0]} receiveShadow>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#0c1514" roughness={1} />
        </mesh>
        {images.map((img, i) => (
          <Module key={i} img={img} at={pos(i)} loss={loss[i] ?? 0} on={i === selected} onClick={() => onSelect(i)} />
        ))}
        <Drone target={pos(selected)} scanning={scanning} />
      </group>
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.35} maxPolarAngle={1.25} target={[0, -0.4, 0]} autoRotate autoRotateSpeed={0.25} />
    </KitCanvas>
  );
}

function Module({ img, at, loss, on, onClick }: { img: HTMLCanvasElement; at: [number, number, number]; loss: number; on: boolean; onClick: () => void }) {
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [img]);
  useEffect(() => () => tex.dispose(), [tex]);
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, on ? 0.5 : 0.2, 6, dt);
  });
  return (
    <group position={at}>
      <group ref={ref} rotation={[0.22, 0, 0]} onClick={(e) => { e.stopPropagation(); onClick(); }} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
        <mesh castShadow>
          <boxGeometry args={[PW, 0.05, PH]} />
          <meshStandardMaterial color="#8b979c" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[PW - 0.03, PH - 0.03]} />
          <meshStandardMaterial map={tex} roughness={0.32} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.03, PH / 2 + 0.05]}>
          <boxGeometry args={[PW, 0.03, 0.045]} />
          <meshStandardMaterial color="#000" emissive={lossColor(loss)} emissiveIntensity={on ? 2.6 : 1.2} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Drone({ target, scanning }: { target: [number, number, number]; scanning: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const cone = useRef<THREE.MeshBasicMaterial>(null);
  const rotors = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.position.x = THREE.MathUtils.damp(g.position.x, target[0], 3.2, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, target[2], 3.2, dt);
    g.position.y = 2.1 + Math.sin(t * 2.1) * 0.06;
    g.rotation.z = THREE.MathUtils.clamp((g.position.x - target[0]) * 0.12, -0.3, 0.3);
    rotors.current?.children.forEach((c) => (c.rotation.y += dt * 40));
    if (cone.current) cone.current.opacity = (scanning ? 0.2 : 0.09) + Math.sin(t * 6) * 0.025;
  });
  return (
    <group ref={ref} position={[0, 2.1, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.34, 0.11, 0.24]} />
        <meshStandardMaterial color="#dfe8e4" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, -0.09, 0.04]}>
        <sphereGeometry args={[0.06, 16, 12]} />
        <meshStandardMaterial color="#000" emissive="#3ee6b0" emissiveIntensity={3} toneMapped={false} />
      </mesh>
      {[0.785, -0.785].map((a) => (
        <mesh key={a} rotation={[0, a, 0]}>
          <boxGeometry args={[0.8, 0.03, 0.04]} />
          <meshStandardMaterial color="#59645f" />
        </mesh>
      ))}
      <group ref={rotors}>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x * 0.28, 0.06, z * 0.28]}>
            <boxGeometry args={[0.34, 0.008, 0.03]} />
            <meshStandardMaterial color="#b8c4be" transparent opacity={0.6} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, -0.95, 0]}>
        <coneGeometry args={[0.82, 1.7, 4, 1, true]} />
        <meshBasicMaterial ref={cone} color="#3ee6b0" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}
