import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Clone, useGLTF } from "@react-three/drei";
import * as THREE from "three";

/**
 * Operation Christmas — Winter Kingdom
 * Optional standalone environment reference. The existing game already has a playable
 * world with quest coordinates and interactions. Do NOT mount this whole scene alongside
 * that world without first reconciling coordinates and gameplay. Integrate selected assets
 * into the existing world components. All model paths are relative to /public.
 */

const A = {
  pineL: "/world/north-atlantic/GLB/Low/SM_Pine_L_Realistic_Low.glb",
  pineM: "/world/north-atlantic/GLB/Low/SM_Pine_M_Realistic_Low.glb",
  spruceL: "/world/north-atlantic/GLB/Low/SM_Spruce_L_Realistic_Low.glb",
  spruceM: "/world/north-atlantic/GLB/Low/SM_Spruce_M_Realistic_Low.glb",
  spruceS: "/world/north-atlantic/GLB/Low/SM_Spruce_S_Realistic_Low.glb",
  oakL: "/world/north-atlantic/GLB/Low/SM_Oak_L_Realistic_Low.glb",
  tuckamoreL: "/world/north-atlantic/GLB/Low/SM_Tuckamore_L_Realistic_Low.glb",
  cabin: "/world/north-atlantic/GLB/Low/SM_Cabin_Assembled_Realistic_Low.glb",
  leanTo: "/world/north-atlantic/GLB/Low/SM_LeanTo_Assembled_Realistic_Low.glb",
  pond: "/world/north-atlantic/GLB/Low/SM_FrozenPond_Realistic_Low.glb",
  campfire: "/world/north-atlantic/GLB/Low/SM_Campfire_Assembled_Realistic_Low.glb",
  fireplace: "/world/north-atlantic/GLB/Low/SM_Fireplace_Assembled_Realistic_Low.glb",
  snowFlat: "/world/north-atlantic/GLB/Low/SM_SnowTile_Flat_Realistic_Low.glb",
  snowPath: "/world/north-atlantic/GLB/Low/SM_SnowTile_Path_Realistic_Low.glb",
  snowRoll: "/world/north-atlantic/GLB/Low/SM_SnowTile_Rolling_Realistic_Low.glb",
  palace: "/world/buildings/winter-palace.glb",
  cabinExtra: "/world/buildings/historic-timber-log-cabin.glb",
  shop: "/world/buildings/ice-cream-shop.glb",
  christmasFireplace: "/world/props/christmas-fireplace.glb",
  wreath: "/world/props/advent-candle-wreath.glb",
  bells: "/world/props/christmas-bell-pair.glb",
  snowman: "/world/props/melting-snowman.glb",
  treeBranch: "/world/vegetation/christmas-tree-branch.glb",
};

function Model({ src, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }: {
  src: string; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number | [number, number, number];
}) {
  const { scene } = useGLTF(src);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={cloned} position={position} rotation={rotation} scale={scale} />;
}

function makeTreePlacements() {
  // Deterministic placement keeps the forest layout stable between reloads.
  let seed = 240517;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const out: { p: [number, number, number]; r: number; s: number; type: string }[] = [];
  let tries = 0;
  while (out.length < 54 && tries++ < 2000) {
    const x = (rand() - 0.5) * 330;
    const z = (rand() - 0.5) * 350 - 10;
    // Keep the town square, frozen lake, palace forecourt and main route open.
    const inTown = Math.hypot(x, z) < 34;
    const inLake = Math.hypot(x - 88, z - 48) < 27;
    const inPalace = Math.hypot(x, z + 165) < 34;
    const onRoad = Math.abs(x - (z > 0 ? 0 : -0.25 * (z + 110))) < 9;
    if (inTown || inLake || inPalace || onRoad) continue;
    const types = [A.pineL, A.pineM, A.spruceL, A.spruceM, A.spruceS, A.oakL, A.tuckamoreL];
    out.push({ p: [x, 0, z], r: rand() * Math.PI * 2, s: 0.72 + rand() * 0.5, type: types[Math.floor(rand() * types.length)] });
  }
  return out;
}
const TREE_PLACEMENTS = makeTreePlacements();

function SnowGround() {
  const geometry = useMemo(() => {
    const size = 390, segments = 100;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const edge = Math.max(Math.abs(x), Math.abs(y)) / (size * 0.5);
      const hills = Math.sin(x * 0.027) * 0.22 + Math.cos(y * 0.021) * 0.18 + Math.sin((x + y) * 0.012) * 0.28;
      const rim = Math.pow(Math.max(0, edge - 0.55), 2) * 42;
      pos.setZ(i, hills + rim);
    }
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);
  return <mesh geometry={geometry} receiveShadow>
    <meshStandardMaterial color="#dce8f2" roughness={0.94} metalness={0.02} />
  </mesh>;
}

function DistantMountains() {
  const peaks = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2;
    const radius = 205 + (i % 3) * 9;
    const h = 42 + ((i * 17) % 37);
    const r = 22 + ((i * 11) % 17);
    return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius - 8, h, r, rot: angle * 0.3 };
  }), []);
  return <group>
    {peaks.map((p, i) => <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.rot, 0]}>
      <mesh position={[0, p.h / 2 - 3, 0]} castShadow>
        <coneGeometry args={[p.r, p.h, 7]} />
        <meshStandardMaterial color={i % 3 === 0 ? "#71899e" : "#879cad"} roughness={1} />
      </mesh>
      <mesh position={[0, p.h * 0.77, 0]}>
        <coneGeometry args={[p.r * 0.43, p.h * 0.46, 7]} />
        <meshStandardMaterial color="#edf5fb" roughness={0.98} />
      </mesh>
    </group>)}
  </group>;
}

function Snowfall() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 210;
      arr[i * 3 + 1] = Math.random() * 42 + 3;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 220;
    }
    return arr;
  }, []);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const p = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, p.getY(i) - delta * (2.2 + (i % 5) * 0.35));
      p.setX(i, p.getX(i) + Math.sin(i * 0.17) * delta * 0.18);
      if (p.getY(i) < 0) p.setY(i, 42);
    }
    p.needsUpdate = true;
  });
  return <points ref={ref}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <pointsMaterial color="#ffffff" size={0.11} transparent opacity={0.78} sizeAttenuation depthWrite={false} />
  </points>;
}

function SnowPath() {
  const tiles = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let z = 125; z >= -165; z -= 4) {
      let x = z > 20 ? 0 : z > -70 ? -((20 - z) * 0.2) : 0;
      pts.push([x, 0.16, z]);
    }
    return pts;
  }, []);
  return <group>{tiles.map((p, i) => <Model key={i} src={A.snowPath} position={p} rotation={[0, 0, 0]} />)}</group>;
}

function Forest() {
  return <group>
    {TREE_PLACEMENTS.map((t, i) => <Model key={i} src={t.type} position={t.p} rotation={[0, t.r, 0]} scale={t.s} />)}
  </group>;
}


function ChristmasTree() {
  const ornaments = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const t = i / 34;
    const angle = t * Math.PI * 11;
    const radius = 5.2 * (1 - t);
    const y = 2.2 + t * 13.5;
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius, color: ["#c83e45", "#e6bd62", "#5b9d9a", "#f4e8d0"][i % 4] };
  }), []);
  return <group position={[0, 0, 2]}>
    <mesh position={[0, 7.6, 0]} castShadow>
      <cylinderGeometry args={[0.65, 0.95, 3.2, 10]} />
      <meshStandardMaterial color="#5b3825" roughness={1} />
    </mesh>
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 3.1 + i * 3.05, 0]} castShadow>
      <coneGeometry args={[6.0 - i * 1.28, 5.1, 12]} />
      <meshStandardMaterial color="#123c32" roughness={0.92} />
    </mesh>)}
    {ornaments.map((o, i) => <mesh key={i} position={[o.x, o.y, o.z]}>
      <sphereGeometry args={[0.23, 8, 8]} />
      <meshStandardMaterial color={o.color} metalness={0.35} roughness={0.28} emissive={o.color} emissiveIntensity={0.12} />
    </mesh>)}
    <mesh position={[0, 17.1, 0]}>
      <octahedronGeometry args={[0.9, 0]} />
      <meshStandardMaterial color="#f5d98b" emissive="#ffcb61" emissiveIntensity={1.2} metalness={0.45} />
    </mesh>
    <pointLight position={[0, 10, 0]} color="#ffd99a" intensity={22} distance={32} />
  </group>;
}

function FestiveLighting() {
  const lights: [number, number, number, string][] = [
    [-12, 4, 8, "#ffc77e"], [12, 4, 8, "#ffd69a"], [-23, 3, -10, "#ffbd75"],
    [25, 3, -18, "#ffd28a"], [-80, 3, -70, "#ffb96f"], [-84, 3, -88, "#ffcb87"],
    [0, 9, -150, "#f3d6ff"], [0, 12, -166, "#ffe1a3"], [88, 4, 48, "#b9e7ff"]
  ];
  return <group>
    {lights.map(([x, y, z, color], i) => <pointLight key={i} position={[x, y, z]} color={color} intensity={i === 7 ? 18 : 8} distance={i === 7 ? 65 : 24} decay={2} />)}
    <mesh position={[125, 92, -185]}>
      <sphereGeometry args={[8, 20, 20]} />
      <meshBasicMaterial color="#f4f0df" />
    </mesh>
  </group>;
}

function WinterLandmarks() {
  return <group>
    {/* Christmas Town */}
    <Model src={A.shop} position={[15, 0, 2]} rotation={[0, -0.35, 0]} scale={3.2} />
    <Model src={A.cabin} position={[-19, 0, -8]} rotation={[0, 0.75, 0]} scale={1.15} />
    <Model src={A.cabinExtra} position={[27, 0, -19]} rotation={[0, -1.0, 0]} scale={3.2} />
    <Model src={A.wreath} position={[5, 1.8, 10]} scale={1.8} />
    <Model src={A.bells} position={[-5, 2.8, 12]} scale={1.4} />
    <Model src={A.snowman} position={[24, 0, 13]} scale={1.7} />
    <Model src={A.treeBranch} position={[-24, 0, 16]} scale={2.4} />

    {/* Frozen lake */}
    <Model src={A.pond} position={[88, 0.05, 48]} scale={3.8} />
    <Model src={A.snowRoll} position={[88, 0, 48]} scale={1} />

    {/* Warm cabin clearing */}
    <Model src={A.cabin} position={[-82, 0, -88]} rotation={[0, 0.3, 0]} scale={1.3} />
    <Model src={A.leanTo} position={[-67, 0, -96]} rotation={[0, -0.6, 0]} scale={1.1} />
    <Model src={A.campfire} position={[-77, 0, -72]} scale={1.1} />
    <Model src={A.fireplace} position={[-82, 0, -88]} scale={1.0} />

    {/* Final palace approach */}
    <Model src={A.palace} position={[0, 1.5, -165]} rotation={[0, Math.PI, 0]} scale={18} />
    <Model src={A.snowman} position={[-17, 0, -139]} scale={1.5} />
    <Model src={A.wreath} position={[17, 1.5, -139]} scale={1.5} />
  </group>;
}

export function ChristmasWorld() {
  return <>
    <color attach="background" args={["#b8cddd"]} />
    <fog attach="fog" args={["#c8d9e8", 95, 310]} />
    <group name="OperationChristmasWinterKingdom">
    <ambientLight intensity={0.72} />
    <hemisphereLight args={["#dcecff", "#75869a", 0.8]} />
    <directionalLight position={[-65, 100, 35]} intensity={2.15} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <SnowGround />
    <DistantMountains />
    <FestiveLighting />
    <ChristmasTree />
    <Suspense fallback={null}>
      <SnowPath />
      <Forest />
      <WinterLandmarks />
    </Suspense>
    <Snowfall />
    </group>
  </>;
}

export function ChristmasWorldCanvas() {
  return <Canvas shadows camera={{ position: [0, 12, 34], fov: 55 }} dpr={[1, 1.35]}>
    <ChristmasWorld />
  </Canvas>;
}

// Models load on demand through useGLTF. Avoid preloading the entire asset library on low-memory devices.
