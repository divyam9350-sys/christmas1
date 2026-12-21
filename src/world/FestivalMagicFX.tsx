import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { GOLDEN_BELLS } from '../config/christmasConfig';
import { useGameStore } from '../state/useGameStore';
import { getWalkableHeight } from './terrainMath';

export interface FireworkCrateSpec {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  z: number;
}

export const FIREWORK_CRATES: FireworkCrateSpec[] = [
  {
    id: 'crate-gate',
    label: 'Launch Festival Fireworks',
    sublabel: 'Snowfall Gate Ridge',
    x: 5.8,
    z: 108,
  },
  {
    id: 'crate-town',
    label: 'Launch Town Square Fireworks',
    sublabel: 'Christmas Town Square',
    x: 8.5,
    z: 6,
  },
  {
    id: 'crate-carnival',
    label: 'Launch Pier Sky Rockets',
    sublabel: 'Starlight Ice Carnival',
    x: 84,
    z: 28,
  },
];

interface ActiveBurst {
  id: number;
  x: number;
  y: number;
  z: number;
  age: number;
  colors: [string, string];
}

const BURST_DIRS = Array.from({ length: 18 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return new THREE.Vector3(
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  );
});

const PALETTES: Array<[string, string]> = [
  ['#ffd978', '#ff6e9c'],
  ['#78e2ff', '#ffe9a6'],
  ['#7efcb8', '#ffd56a'],
  ['#ff9068', '#d29bff'],
];

const MAX_ACTIVE_BURSTS = 4;

function FireworkCrateProp({ spec }: { spec: FireworkCrateSpec }) {
  const y = useMemo(() => getWalkableHeight(spec.x, spec.z), [spec.x, spec.z]);
  const tipRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!tipRef.current) return;
    const mat = tipRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 1.6 + Math.sin(state.clock.elapsedTime * 3.5 + spec.x) * 0.7;
  });

  return (
    <group position={[spec.x, y, spec.z]} name={`FireworkCrate_${spec.id}`}>
      {/* Festive wooden launch crate */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.68, 0.72]} />
        <meshStandardMaterial color="#6b341e" roughness={0.78} />
      </mesh>
      {/* Gold corner straps */}
      <mesh position={[0, 0.66, 0]}>
        <boxGeometry args={[0.96, 0.08, 0.76]} />
        <meshStandardMaterial color="#f5cd73" metalness={0.82} roughness={0.25} />
      </mesh>
      {/* Trio of angled rockets ready to fire */}
      {[-0.24, 0, 0.24].map((rx, idx) => (
        <group
          key={idx}
          position={[rx, 0.88, idx === 1 ? -0.05 : 0.08]}
          rotation={[idx === 1 ? 0 : 0.08, 0, rx * -0.35]}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.56, 8]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#c62828' : '#1e7d53'} roughness={0.35} />
          </mesh>
          <mesh ref={idx === 1 ? tipRef : undefined} position={[0, 0.38, 0]}>
            <coneGeometry args={[0.1, 0.24, 8]} />
            <meshStandardMaterial
              color="#ffe599"
              emissive="#ffaa44"
              emissiveIntensity={1.8}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}
      <Sparkles count={10} scale={[1.3, 1.4, 1.3]} position={[0, 1.0, 0]} size={2.2} speed={0.45} color="#ffd57e" />
    </group>
  );
}

/**
 * Interactive firework launcher crates, live sky firework bursts (from crates & Golden Bells),
 * and Priiiii's Aurora Blessing golden-emerald sparkle aura.
 */
export function FestivalMagicFX() {
  const fireworkBurst = useGameStore((s) => s.fireworkBurst);
  const collectedCount = useGameStore((s) => s.collectedBells.length);
  const playerPosition = useGameStore((s) => s.playerPosition);
  const phase = useGameStore((s) => s.phase);

  const hasAuroraBlessing = collectedCount >= GOLDEN_BELLS.length;

  const lastSeqRef = useRef(0);
  const burstsRef = useRef<ActiveBurst[]>([]);
  const slotRefs = useRef<Array<THREE.Group | null>>([]);
  const auraRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Group>(null);
  const lastPlayerPosRef = useRef(new THREE.Vector3(playerPosition[0], playerPosition[1], playerPosition[2]));
  const trailAgesRef = useRef<number[]>(Array.from({ length: 12 }, (_, i) => i * 0.08));
  const trailPosRef = useRef<THREE.Vector3[]>(Array.from({ length: 12 }, () => new THREE.Vector3(0, -100, 0)));
  const trailSpawnIdxRef = useRef(0);
  const trailSpawnTimerRef = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const store = useGameStore.getState();

    // Enqueue newly triggered sky firework
    if (fireworkBurst && fireworkBurst.seq > lastSeqRef.current) {
      lastSeqRef.current = fireworkBurst.seq;
      const palette = PALETTES[fireworkBurst.seq % PALETTES.length];
      burstsRef.current.push({
        id: fireworkBurst.seq,
        x: fireworkBurst.x,
        y: fireworkBurst.y,
        z: fireworkBurst.z,
        age: 0,
        colors: palette,
      });
      if (burstsRef.current.length > MAX_ACTIVE_BURSTS) {
        burstsRef.current.shift();
      }
    }

    // Update active sky bursts (rocket climb -> multi-ring starburst)
    burstsRef.current = burstsRef.current.filter((b) => b.age < 2.8);
    for (let sIdx = 0; sIdx < MAX_ACTIVE_BURSTS; sIdx++) {
      const grp = slotRefs.current[sIdx];
      if (!grp) continue;
      const b = burstsRef.current[sIdx];
      if (!b) {
        grp.visible = false;
        continue;
      }
      b.age += dt;
      grp.visible = true;

      if (b.age < 0.72) {
        // Climbing sparkling rocket streak
        const p = b.age / 0.72;
        const ease = 1 - Math.pow(1 - p, 2);
        const ry = b.y + 1.0 + ease * 17.5;
        grp.position.set(b.x, ry, b.z);
        grp.children.forEach((child, idx) => {
          const mesh = child as THREE.Mesh;
          if (idx === 0) {
            mesh.position.set(0, 0, 0);
            mesh.scale.setScalar(0.65);
          } else if (idx <= 3) {
            mesh.position.set(0, -idx * 0.45, 0);
            mesh.scale.setScalar(0.35 - idx * 0.08);
          } else {
            mesh.scale.setScalar(0.001);
          }
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.color.set(b.colors[0]);
          mat.emissive.set(b.colors[0]);
          mat.emissiveIntensity = 3.2;
        });
      } else {
        // Blossoming spherical starburst + soft gravity droop
        const bp = Math.min(1, (b.age - 0.72) / 2.08);
        const rad = Math.pow(bp, 0.72) * 8.2;
        const droop = bp * bp * 3.4;
        const sc = Math.max(0.001, (1 - bp) * 1.15);
        grp.position.set(b.x, b.y + 18.5 - droop, b.z);
        grp.children.forEach((child, idx) => {
          const mesh = child as THREE.Mesh;
          const dir = BURST_DIRS[idx % BURST_DIRS.length];
          const ringScale = idx % 3 === 0 ? 0.62 : 1.0;
          mesh.position.set(dir.x * rad * ringScale, dir.y * rad * ringScale, dir.z * rad * ringScale);
          mesh.scale.setScalar(sc * (idx % 3 === 0 ? 0.8 : 1.0));
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const col = idx % 2 === 0 ? b.colors[0] : b.colors[1];
          mat.color.set(col);
          mat.emissive.set(col);
          mat.emissiveIntensity = Math.max(0.2, (1 - bp) * 3.4);
        });
      }
    }

    // Update player sparkle trail (when moving fast or permanently with Aurora Blessing)
    const [px, py, pz] = store.playerPosition;
    const moveDist = Math.hypot(px - lastPlayerPosRef.current.x, pz - lastPlayerPosRef.current.z);
    lastPlayerPosRef.current.set(px, py, pz);

    if (auraRef.current) {
      auraRef.current.visible = phase === 'playing' && hasAuroraBlessing;
      auraRef.current.position.set(px, py + 0.35, pz);
      auraRef.current.rotation.y = state.clock.elapsedTime * 1.4;
    }

    const shouldEmit = phase === 'playing' && (hasAuroraBlessing ? moveDist > 0.02 : moveDist > 0.08);
    trailSpawnTimerRef.current += dt;
    if (shouldEmit && trailSpawnTimerRef.current > (hasAuroraBlessing ? 0.065 : 0.11)) {
      trailSpawnTimerRef.current = 0;
      const idx = trailSpawnIdxRef.current % 12;
      trailSpawnIdxRef.current++;
      trailAgesRef.current[idx] = 0;
      trailPosRef.current[idx].set(
        px + (Math.random() - 0.5) * 0.4,
        py + 0.18 + Math.random() * 0.55,
        pz + (Math.random() - 0.5) * 0.4,
      );
    }

    if (trailRef.current) {
      trailRef.current.children.forEach((child, idx) => {
        trailAgesRef.current[idx] += dt;
        const life = trailAgesRef.current[idx];
        if (life > 0.95) {
          child.visible = false;
          return;
        }
        child.visible = true;
        const p = life / 0.95;
        child.position.set(
          trailPosRef.current[idx].x,
          trailPosRef.current[idx].y + p * 0.65,
          trailPosRef.current[idx].z,
        );
        child.scale.setScalar(Math.max(0.01, (1 - p) * (hasAuroraBlessing ? 1.15 : 0.72)));
      });
    }
  });

  return (
    <group name="FestivalMagicFX">
      {FIREWORK_CRATES.map((spec) => (
        <FireworkCrateProp key={spec.id} spec={spec} />
      ))}

      {/* Pooled live sky firework starburst groups */}
      {Array.from({ length: MAX_ACTIVE_BURSTS }).map((_, sIdx) => (
        <group
          key={sIdx}
          visible={false}
          ref={(el) => {
            slotRefs.current[sIdx] = el;
          }}
        >
          {BURST_DIRS.map((_, idx) => (
            <mesh key={idx}>
              <sphereGeometry args={[0.28, 6, 6]} />
              <meshStandardMaterial color="#ffd978" emissive="#ffd978" emissiveIntensity={3.0} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Aurora Blessing halo around Priiiii once all 6 Golden Bells are found */}
      <group ref={auraRef} visible={false}>
        <Sparkles count={22} scale={[1.6, 1.8, 1.6]} size={3.2} speed={0.7} color="#7efcb8" />
        <Sparkles count={14} scale={[1.2, 1.5, 1.2]} size={2.8} speed={0.9} color="#ffd978" />
      </group>

      {/* Lightweight sparkle footsteps trail */}
      <group ref={trailRef}>
        {Array.from({ length: 12 }).map((_, idx) => (
          <mesh key={idx} visible={false}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#ffd978' : '#7efcb8'}
              emissive={idx % 2 === 0 ? '#ffb84d' : '#40f0a0'}
              emissiveIntensity={2.2}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
