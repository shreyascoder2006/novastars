"use client";

/* eslint-disable react-hooks/immutability -- lights, materials and the camera rig are driven per frame by design. */

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CameraControls, RoundedBox, Stars } from "@react-three/drei";
import * as THREE from "three";
import { KitCanvas } from "@/components/three/kit/KitCanvas";
import { StatusHalo } from "@/components/three/kit/parts";
import { pvCellTexture } from "@/components/three/kit/textures";
import { Factory, SHED } from "@/components/three/plant/Factory";
import { VMC } from "@/components/three/VMC";
import { Lathe } from "@/components/three/models/Lathe";
import { Compressor } from "@/components/three/models/Compressor";
import { Surroundings } from "./Surroundings";
import type { LoadId } from "@/lib/blackout/model";

/** Written by the page, read every frame. `soc` and `sun` are 0..1; flows are on or off. */
export type Stage = { hour: number; soc: number; sun: boolean; grid: boolean; battery: boolean; lit: LoadId[] };
export type StageRef = RefObject<Stage>;
export type Shot = "wide" | "close" | "battery" | "hero";

/** Where the camera stands, then what it looks at. */
const SHOTS: Record<Shot, [number, number, number, number, number, number]> = {
  wide: [39, 13.5, 34, 14.5, -0.6, 6],
  close: [34, 9, 32, 13, 0.6, 5],
  hero: [41, 7.4, 36, 1.5, 3.6, 2],
  battery: [47, 9.5, 33, 17, -0.4, 7],
};

export function BlackoutScene({ stage, lit, shot, calm, onToggle, paused }: { stage: StageRef; lit: LoadId[]; shot: Shot; calm: boolean; onToggle: (id: LoadId) => void; paused?: boolean }) {
  return (
    <KitCanvas className="film-grade" frameloop={paused ? "never" : "always"} hdri="sky" background="#0a0f18" bloom={0.8} envIntensity={0.4} aoRadius={1.2} maxTier="medium" camera={{ position: [44, 20, 40], fov: 34, near: 0.2, far: 260 }} ariaLabel="3D factory during a power cut">
      <Plant stage={stage} lit={lit} calm={calm} onToggle={onToggle} />
      <Camera shot={shot} calm={calm} />
    </KitCanvas>
  );
}

function Camera({ shot, calm }: { shot: Shot; calm: boolean }) {
  const cc = useRef<CameraControls>(null);
  const aspect = useThree((s) => Math.round((s.size.width / s.size.height) * 10) / 10);
  useEffect(() => {
    const [x, y, z, a, b, c] = SHOTS[shot];
    // narrow screens need more distance to fit the same building
    const k = shot === "hero" ? 1 : aspect < 1 ? 1.75 : aspect < 1.5 ? 1.2 : 1;
    const id = window.setTimeout(() => void cc.current?.setLookAt(a + (x - a) * k, b + (y - b) * k, c + (z - c) * k, a, b, c, !calm), 30);
    return () => window.clearTimeout(id);
  }, [shot, aspect, calm]);
  useFrame(({ clock }, dt) => {
    if (shot === "hero" && !calm) cc.current?.rotate(Math.cos(clock.elapsedTime * 0.16) * dt * 0.012, 0, false);
  });
  if (shot === "hero") return <CameraControls ref={cc} enabled={false} smoothTime={2.2} maxDistance={90} />;
  return <CameraControls ref={cc} makeDefault smoothTime={1.3} draggingSmoothTime={0.15} minDistance={8} maxDistance={90} maxPolarAngle={Math.PI / 2.1} mouseButtons-wheel={0} touches-one={0} />;
}

function Sky({ stage }: { stage: StageRef }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, t: { value: 0 } },
        vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: `varying vec3 p; uniform vec3 top; uniform vec3 low; uniform vec3 cloud; uniform float t;
          float h(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); }
          float n(vec2 v){ vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
          float fbm(vec2 v){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(v); v=mat2(1.6,1.2,-1.2,1.6)*v; a*=.5; } return s; }
          void main(){
            vec3 d = normalize(p);
            vec3 col = mix(low, top, pow(clamp(d.y*1.5+.08,0.,1.),.55));
            vec2 q = d.xz/(max(d.y,0.)+.16)*1.3 + vec2(t*.006,0.);
            float c = smoothstep(.5,.78, fbm(q)) * smoothstep(.015,.16,d.y);
            float lit = clamp(fbm(q+.12)*1.5,.45,1.15);
            gl_FragColor = vec4(mix(col, cloud*lit, c*.8),1.);
          }`,
      }),
    [],
  );
  const c = useMemo(() => ({ night: new THREE.Color("#071631"), day: new THREE.Color("#0a56c8").multiplyScalar(1.7), nightLow: new THREE.Color("#27456f"), dayLow: new THREE.Color("#a9d4ff").multiplyScalar(1.9), dusk: new THREE.Color("#ff6a1e").multiplyScalar(1.5), duskTop: new THREE.Color("#24264f"), cloudNight: new THREE.Color("#101a2b"), cloudDay: new THREE.Color("#ffffff").multiplyScalar(2.4), cloudDusk: new THREE.Color("#ff8a5c").multiplyScalar(1.3) }), []);
  useFrame(({ scene, clock }) => {
    const { up, low } = light(stage.current?.hour ?? 12);
    mat.uniforms.t.value = clock.elapsedTime;
    mat.uniforms.cloud.value.copy(c.cloudNight).lerp(c.cloudDay, up).lerp(c.cloudDusk, low * 0.8);
    mat.uniforms.top.value.copy(c.night).lerp(c.day, up).lerp(c.duskTop, low * 0.6);
    mat.uniforms.low.value.copy(c.nightLow).lerp(c.dayLow, up).lerp(c.dusk, low * 0.75);
    scene.fog?.color.copy(mat.uniforms.low.value).multiplyScalar(0.8);
  });
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[130, 32, 20]} />
    </mesh>
  );
}

function SunDisc({ stage }: { stage: StageRef }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const { a } = light(stage.current?.hour ?? 12);
    m.current?.position.set(-52 - Math.cos(a) * 34, 3 + Math.sin(a) * 27, -84);
    if (m.current) m.current.visible = Math.sin(a) > -0.05;
  });
  return (
    <mesh ref={m}>
      <sphereGeometry args={[3.4, 32, 24]} />
      <meshBasicMaterial color={[5, 3.6, 1.9]} toneMapped={false} fog={false} />
    </mesh>
  );
}

/** How high the sun is (0..1) and how close it is to the horizon (0..1). */
function light(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const s = Math.sin(((h - 6) / 12) * Math.PI);
  return { up: Math.min(1, Math.max(0, s) * 1.5), low: Math.max(0, 1 - Math.abs(s) * (s < 0 ? 4.5 : 2.4)), a: ((h - 6) / 12) * Math.PI };
}

const WARM = new THREE.Color("#ff9a52");
const WHITE = new THREE.Color("#fff3df");
const MOON = new THREE.Color("#7f9fd8");

export function Plant({ stage, lit, calm, onToggle, machine }: { stage: StageRef; lit: LoadId[]; calm: boolean; onToggle: (id: LoadId) => void; /** replaces the nearest CNC machine */ machine?: ReactNode }) {
  const mood = useRef({ lamps: 1, day: 1 });
  const key = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const lamps = useRef<THREE.Group>(null);
  const stars = useRef<THREE.Group>(null);
  const on = (id: LoadId) => lit.includes(id);
  useFrame(({ scene }, dt) => {
    const s = stage.current;
    if (!s) return;
    const { up, low, a } = light(s.hour);
    const lampsOn = s.lit.includes("lights") ? 1 : 0;
    mood.current.lamps = lampsOn;
    mood.current.day = up;
    scene.environmentIntensity = 0.08 + up * 0.46;
    if (key.current) {
      const day = up > 0.02;
      key.current.position.set(11 + (day ? -Math.cos(a) * 34 : 18), day ? 8 + Math.sin(a) * 28 : 26, 22);
      key.current.intensity = day ? 0.9 + up * 3.4 : 0.8;
      key.current.color.copy(day ? WHITE : MOON);
      if (day) key.current.color.lerp(WARM, low);
    }
    if (hemi.current) hemi.current.intensity = 0.24 + up * 0.42;
    if (stars.current) stars.current.visible = up < 0.35;
    lamps.current?.children.forEach((l, i) => {
      const p = l as THREE.PointLight;
      // each lamp strikes a beat after the last one
      p.intensity = THREE.MathUtils.damp(p.intensity, lampsOn * (90 - up * 84), lampsOn ? 5 - i * 0.5 : 16, dt);
    });
  });
  return (
    <>
      <fog attach="fog" args={["#0d1520", 55, 135]} />
      <Sky stage={stage} />
      <SunDisc stage={stage} />
      <group ref={stars}><Stars radius={90} depth={20} count={1600} factor={3.5} saturation={0} fade speed={0.4} /></group>
      <directionalLight ref={key} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-camera-far={90} shadow-bias={-0.0004} shadow-normalBias={0.03} target-position={[11, 0, 7]} />
      <hemisphereLight ref={hemi} args={["#b9cfe6", "#2a2620", 0.3]} />
      <group ref={lamps}>{[[2, 3], [9, 3], [16, 3], [2, 11], [9, 11], [18, 11]].map(([x, z]) => <pointLight key={`${x}${z}`} position={[x, 4.9, z]} color="#ffe2b4" intensity={0} distance={16} decay={1.9} />)}</group>
      <Factory animate={!calm} mood={mood} />
      <RoofSolar />
      <Town stage={stage} />
      <Surroundings stage={stage} calm={calm} />
      <Load at={[4, 4]} on={on("cnc")} pick={() => onToggle("cnc")}>{machine ?? <VMC detail="low" running={on("cnc")} status={on("cnc") ? "ok" : "idle"} />}</Load>
      <Load at={[10, 4]} on={on("cnc")} pick={() => onToggle("cnc")}><VMC detail="low" running={on("cnc")} status={on("cnc") ? "ok" : "idle"} /></Load>
      <Load at={[10, 10]} turn on={on("cnc")} pick={() => onToggle("cnc")}><Lathe detail="low" running={on("cnc")} status={on("cnc") ? "ok" : "idle"} speed={2000} /></Load>
      <Load at={[20, 11]} on={on("air")} pick={() => onToggle("air")}><Compressor detail="low" running={on("air")} status={on("air") ? "ok" : "idle"} /></Load>
      <Load at={[16, 4]} on={on("furnace")} glow="#ff6a1a" pick={() => onToggle("furnace")}><Furnace on={on("furnace")} /></Load>
      <Load at={[4, 10.4]} turn on={on("chiller")} glow="#5ab8ff" pick={() => onToggle("chiller")}><Chiller on={on("chiller")} calm={calm} /></Load>
      <Battery stage={stage} />
      <Pylon />
      <Flow stage={stage} pick={(s) => s.grid} color={[0.4, 1.4, 4]} pts={[[-13, 9.5, -8], [-8, 7.4, -4], [-3, 6.2, -1.5], [-2.5, 2, 2]]} />
      <Flow stage={stage} pick={(s) => s.battery} color={[0.3, 3.4, 1.7]} pts={[[28.3, 0.5, 11], [27.2, 0.12, 11], [26.2, 0.12, 11], [25.2, 0.3, 11]]} />
      <Flow stage={stage} pick={(s) => s.sun} color={[4, 2.3, 0.4]} pts={[[25.1, 7.2, 5], [25.2, 6.4, 9], [27.2, 4.4, 10.6], [29.4, 3.3, 11]]} />
    </>
  );
}

function Load({ at, on, glow = "#bfe6ff", turn, pick, children }: { at: [number, number]; on: boolean; glow?: string; turn?: boolean; pick: () => void; children: ReactNode }) {
  const l = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => {
    if (l.current) l.current.intensity = THREE.MathUtils.damp(l.current.intensity, on ? 8 : 0, on ? 4 : 18, dt);
  });
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, turn ? Math.PI : 0, 0]} onClick={(e) => { if (e.delta < 5) { e.stopPropagation(); pick(); } }} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
      <StatusHalo state={on ? "ok" : "idle"} w={4} d={3.6} />
      <pointLight ref={l} position={[0, 2.6, 2]} color={glow} intensity={0} distance={6} />
      {children}
    </group>
  );
}

function Furnace({ on }: { on: boolean }) {
  const heat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }, dt) => {
    if (heat.current) heat.current.emissiveIntensity = THREE.MathUtils.damp(heat.current.emissiveIntensity, on ? 2.6 + Math.sin(clock.elapsedTime * 5) * 0.35 : 0.08, on ? 1.6 : 1.1, dt);
  });
  return (
    <group>
      <RoundedBox args={[2.4, 2.3, 2]} radius={0.07} position={[0, 1.4, 0]} castShadow receiveShadow><meshPhysicalMaterial color="#3f5a66" roughness={0.45} metalness={0.3} clearcoat={0.4} /></RoundedBox>
      {[-0.9, 0.9].flatMap((x) => [-0.7, 0.7].map((z) => <mesh key={`${x}${z}`} position={[x, 0.14, z]}><boxGeometry args={[0.22, 0.28, 0.22]} /><meshStandardMaterial color="#1c1f21" /></mesh>))}
      <RoundedBox args={[1.6, 1.4, 0.14]} radius={0.05} position={[-0.15, 1.45, 1.05]} castShadow><meshStandardMaterial color="#23282b" roughness={0.7} metalness={0.5} /></RoundedBox>
      <mesh position={[-0.15, 1.5, 1.13]}><planeGeometry args={[0.9, 0.5]} /><meshStandardMaterial ref={heat} color="#3a1206" emissive="#ff5a10" emissiveIntensity={0} /></mesh>
      <mesh position={[-0.15, 0.95, 1.16]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.9, 12]} /><meshStandardMaterial color="#c9ced0" metalness={1} roughness={0.3} /></mesh>
      <mesh position={[0.6, 3.5, -0.4]} castShadow><cylinderGeometry args={[0.18, 0.22, 2, 20]} /><meshStandardMaterial color="#9aa3a6" metalness={0.8} roughness={0.35} /></mesh>
      <mesh position={[0.9, 1.6, 1.03]}><boxGeometry args={[0.3, 0.5, 0.06]} /><meshStandardMaterial color="#d9d6cc" /></mesh>
    </group>
  );
}

function Chiller({ on, calm }: { on: boolean; calm: boolean }) {
  const a = useRef<THREE.Group>(null);
  const v = useRef(0);
  useFrame((_, dt) => {
    v.current = THREE.MathUtils.damp(v.current, on && !calm ? 11 : 0, 1.2, dt);
    a.current?.children.forEach((f) => (f.rotation.y += v.current * dt));
  });
  return (
    <group>
      <RoundedBox args={[3, 1.7, 1.5]} radius={0.06} position={[0, 1, 0]} castShadow receiveShadow><meshPhysicalMaterial color="#cdd4d4" roughness={0.45} clearcoat={0.4} /></RoundedBox>
      {Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[0, 0.4 + i * 0.09, 0.765]}><boxGeometry args={[2.6, 0.025, 0.03]} /><meshStandardMaterial color="#5f6a6e" metalness={0.6} roughness={0.4} /></mesh>)}
      {[-0.75, 0.75].map((x) => <mesh key={x} position={[x, 1.92, 0]} castShadow><cylinderGeometry args={[0.6, 0.64, 0.16, 32, 1, true]} /><meshStandardMaterial color="#3b4448" side={THREE.DoubleSide} /></mesh>)}
      <group ref={a}>{[-0.75, 0.75].map((x) => <group key={x} position={[x, 1.95, 0]}>{[0, 1, 2, 3].map((k) => <mesh key={k} rotation={[0.3, (k * Math.PI) / 2, 0]}><boxGeometry args={[1.05, 0.02, 0.16]} /><meshStandardMaterial color="#1d2427" /></mesh>)}</group>)}</group>
      {[-0.35, 0.35].map((z) => <mesh key={z} position={[1.75, 0.9, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 0.6, 16]} /><meshStandardMaterial color="#2f6fb0" roughness={0.4} /></mesh>)}
    </group>
  );
}

/** The neighbours: sheds whose windows depend on the grid alone. */
function Town({ stage }: { stage: StageRef }) {
  const walls = useRef<THREE.InstancedMesh>(null);
  const roofs = useRef<THREE.InstancedMesh>(null);
  const panes = useRef<THREE.InstancedMesh>(null);
  const tanks = useRef<THREE.InstancedMesh>(null);
  const sheds = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; d: number }[] = [];
    let k = 0;
    for (let x = -84; x <= 108; x += 17)
      for (let z = -92; z <= 60; z += 16) {
        k += 1;
        const px = x + ((k * 37) % 7) - 3;
        const pz = z + ((k * 53) % 5) - 2;
        // keep the plant and the camera's view of it clear
        if (px > -24 && pz > -19) continue;
        out.push({ x: px, z: pz, w: 8 + ((k * 13) % 6), h: 3.4 + ((k * 29) % 5) * 0.8, d: 8 + ((k * 7) % 5) });
      }
    return out;
  }, []);
  const roofGeo = useMemo(() => {
    // a low gable
    const shape = new THREE.Shape([new THREE.Vector2(-0.53, 0), new THREE.Vector2(0.53, 0), new THREE.Vector2(0, 1)]);
    return new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  }, []);
  const glow = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1b2024", emissive: "#ffc56e", emissiveIntensity: 0, roughness: 0.2 }), []);
  useEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const tones = ["#7d8785", "#8a7c6d", "#6b7680", "#937f74", "#5f6f6a"];
    sheds.forEach((s, i) => {
      o.position.set(s.x, s.h / 2, s.z);
      o.scale.set(s.w, s.h, s.d);
      o.updateMatrix();
      walls.current?.setMatrixAt(i, o.matrix);
      walls.current?.setColorAt(i, c.set(tones[i % 5]));
      o.position.y = s.h;
      o.scale.set(s.w, 1.3, s.d * 1.04);
      o.updateMatrix();
      roofs.current?.setMatrixAt(i, o.matrix);
      o.position.set(s.x + s.w * 0.3, s.h + 0.9, s.z + s.d * 0.3);
      o.scale.setScalar(i % 2 ? 1 : 0.001);
      o.updateMatrix();
      tanks.current?.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 4; k++) {
        o.position.set(s.x + (k - 1.5) * s.w * 0.22, s.h * 0.58, s.z + s.d / 2 + 0.02);
        o.scale.set(s.w * 0.14, (i * 3 + k) % 5 === 0 ? 0.001 : 0.75, 1);
        o.updateMatrix();
        panes.current?.setMatrixAt(i * 4 + k, o.matrix);
      }
    });
    for (const m of [walls.current, roofs.current, panes.current, tanks.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [sheds]);
  useFrame((_, dt) => {
    const s = stage.current;
    if (s) glow.emissiveIntensity = THREE.MathUtils.damp(glow.emissiveIntensity, s.grid ? (1 - light(s.hour).up) * 2.2 : 0, s.grid ? 3 : 14, dt);
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[11, -0.06, 0]}><circleGeometry args={[128, 64]} /><meshStandardMaterial color="#39382f" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[11, -0.03, -17]}><planeGeometry args={[230, 6]} /><meshStandardMaterial color="#202224" roughness={0.9} /></mesh>
      <instancedMesh ref={walls} args={[undefined, undefined, sheds.length]}><boxGeometry /><meshStandardMaterial roughness={0.9} /></instancedMesh>
      <instancedMesh ref={roofs} args={[roofGeo, undefined, sheds.length]}><meshStandardMaterial color="#59636a" metalness={0.4} roughness={0.55} /></instancedMesh>
      <instancedMesh ref={tanks} args={[undefined, undefined, sheds.length]}><cylinderGeometry args={[0.8, 0.8, 1.5, 16]} /><meshStandardMaterial color="#17191b" roughness={0.6} /></instancedMesh>
      <instancedMesh ref={panes} args={[undefined, glow, sheds.length * 4]}><planeGeometry /></instancedMesh>
    </>
  );
}

function RoofSolar() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => pvCellTexture(), []);
  const geo = useMemo(() => new THREE.BoxGeometry(1.1, 0.05, 1.95), []);
  const slope = Math.atan2(SHED.ridge - SHED.eave, SHED.ridgeZ - SHED.z0);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let n = 0;
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 22; c++) {
        const f = (r + 0.6) / 4.4;
        o.position.set(-1.6 + c * 1.18, SHED.eave + (SHED.ridge - SHED.eave) * f + 0.42, SHED.z0 + (SHED.ridgeZ - SHED.z0) * f);
        o.rotation.set(-slope, 0, 0);
        o.updateMatrix();
        m.setMatrixAt(n++, o.matrix);
      }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [slope]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, 88]} castShadow>
      <meshPhysicalMaterial map={tex} roughness={0.18} metalness={0.1} clearcoat={1} clearcoatRoughness={0.08} envMapIntensity={1.6} />
    </instancedMesh>
  );
}

/** A battery container whose ten bars show how much charge is left. */
function Battery({ stage }: { stage: StageRef }) {
  const bars = useRef<THREE.Group>(null);
  const tint = useMemo(() => ({ ok: new THREE.Color("#1fd89a"), low: new THREE.Color("#ff4a24") }), []);
  useFrame(({ clock }) => {
    const s = stage.current;
    if (!s) return;
    bars.current?.children.forEach((b, i) => {
      const m = (b as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const k = THREE.MathUtils.clamp(s.soc * 10 - i, 0, 1);
      m.emissive.copy(s.soc < 0.22 ? tint.low : tint.ok);
      m.emissiveIntensity = 0.04 + k * (s.battery ? 2 + Math.sin(clock.elapsedTime * 3 - i * 0.5) * 0.5 : 1.3);
    });
  });
  return (
    <group position={[29.5, 0, 11]}>
      <mesh position={[0, 0.1, 0]} receiveShadow><boxGeometry args={[3.2, 0.2, 7.4]} /><meshStandardMaterial color="#6c6c67" roughness={0.95} /></mesh>
      <RoundedBox args={[2.5, 2.7, 6.6]} radius={0.06} position={[0, 1.6, 0]} castShadow receiveShadow><meshPhysicalMaterial color="#d8dcda" roughness={0.4} clearcoat={0.35} /></RoundedBox>
      {Array.from({ length: 22 }, (_, i) => <mesh key={i} position={[1.26, 1.6, -3.1 + i * 0.295]}><boxGeometry args={[0.05, 2.4, 0.09]} /><meshStandardMaterial color="#bfc5c3" roughness={0.5} /></mesh>)}
      <mesh position={[0, 1.65, 3.31]}><planeGeometry args={[1.5, 2.1]} /><meshStandardMaterial color="#14191a" roughness={0.4} /></mesh>
      <group ref={bars}>{Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[0, 0.78 + i * 0.19, 3.33]}><boxGeometry args={[1.15, 0.12, 0.03]} /><meshStandardMaterial color="#07110e" /></mesh>)}</group>
      {[-2, 0, 2].map((z) => <mesh key={z} position={[0, 3.08, z]} castShadow><boxGeometry args={[1.5, 0.28, 1.3]} /><meshStandardMaterial color="#8d9695" metalness={0.5} roughness={0.5} /></mesh>)}
    </group>
  );
}

function Pylon() {
  const steel = <meshStandardMaterial color="#7d878b" metalness={0.8} roughness={0.45} />;
  return (
    <group position={[-13, 0, -8]}>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x * 0.6, 5.5, z * 0.6]} rotation={[z * 0.1, 0, -x * -0.1]} castShadow><boxGeometry args={[0.12, 11.2, 0.12]} />{steel}</mesh>)}
      {[1.5, 3.5, 5.5, 7.5].map((y, i) => { const w = 2.3 - i * 0.42; return <group key={y} position={[0, y, 0]}><mesh><boxGeometry args={[w, 0.07, 0.07]} />{steel}</mesh><mesh rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[w, 0.07, 0.07]} />{steel}</mesh><mesh rotation={[0, 0, 0.7]} position={[0, 0.9, 0]}><boxGeometry args={[w * 1.2, 0.05, 0.05]} />{steel}</mesh></group>; })}
      {[8.4, 9.8].map((y) => <mesh key={y} position={[0, y, 0]} castShadow><boxGeometry args={[5, 0.14, 0.14]} />{steel}</mesh>)}
    </group>
  );
}

function Flow({ stage, pick, color, pts }: { stage: StageRef; pick: (s: Stage) => boolean; color: [number, number, number]; pts: [number, number, number][] }) {
  const g = useRef<THREE.Group>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.15), [pts[0][0]]); // eslint-disable-line react-hooks/exhaustive-deps
  const wire = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.035, 6), [curve]);
  useFrame(({ clock }) => {
    const s = stage.current;
    if (!g.current || !s) return;
    g.current.visible = pick(s);
    g.current.children.forEach((d, i) => curve.getPoint((clock.elapsedTime * 0.28 + i / 9) % 1, d.position));
  });
  return (
    <>
      <mesh geometry={wire}><meshStandardMaterial color="#14191b" roughness={0.7} /></mesh>
      <group ref={g}>{Array.from({ length: 9 }, (_, i) => <mesh key={i}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>)}</group>
    </>
  );
}
