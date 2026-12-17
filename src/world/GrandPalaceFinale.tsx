import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { getWalkableHeight } from './terrainMath';
import { ReindeerCharacter } from './ReindeerCharacter';
import { SantaCharacter, type SantaActionMode } from './SantaCharacter';

export const PALACE_SANTA_BASE: [number, number, number] = [0, 2.8, -149];
export const PALACE_GIFT_POS: [number, number, number] = [2.4, 3.25, -151];
export const ARRIVAL_DURATION = 4.2;

function FestiveSleighMesh() {
  return (
    <group name="FestiveSleigh">
      {/* Curved Golden Runners */}
      {[-0.78, 0.78].map((rx, idx) => (
        <group key={idx} position={[rx, 0.1, 0]}>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 2.65]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.24, 1.32]} rotation={[0.55, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 0.65]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.85} roughness={0.22} />
          </mesh>
          {[-0.75, 0.65].map((pz, sIdx) => (
            <mesh key={sIdx} position={[0, 0.22, pz]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 0.42, 8]} />
              <meshStandardMaterial color="#e0ae4e" metalness={0.8} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Crimson Lacquered Sleigh Hull */}
      <mesh position={[0, 0.62, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.62, 2.2]} />
        <meshPhysicalMaterial color="#a61326" roughness={0.28} clearcoat={0.75} clearcoatRoughness={0.18} />
      </mesh>
      {/* High Backrest */}
      <mesh position={[0, 1.15, -1.02]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.58, 0.78, 0.22]} />
        <meshPhysicalMaterial color="#8f1020" roughness={0.3} clearcoat={0.7} />
      </mesh>
      {/* Gold Trim Rails */}
      <mesh position={[0, 0.94, 0]} castShadow>
        <boxGeometry args={[1.64, 0.08, 2.26]} />
        <meshStandardMaterial color="#ffd578" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Velvet Bench Cushion */}
      <mesh position={[0, 0.76, -0.15]}>
        <boxGeometry args={[1.38, 0.2, 1.05]} />
        <meshStandardMaterial color="#4f0d1b" roughness={0.85} />
      </mesh>
      {/* Gift Sack in Back of Sleigh */}
      <mesh position={[-0.32, 1.12, -0.68]} castShadow>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshStandardMaterial color="#59351e" roughness={0.88} />
      </mesh>
      <mesh position={[0.35, 1.05, -0.72]} rotation={[0.1, 0.3, 0]} castShadow>
        <boxGeometry args={[0.38, 0.34, 0.38]} />
        <meshStandardMaterial color="#20784e" roughness={0.4} />
      </mesh>
      {/* Front Sleigh Lantern */}
      <mesh position={[0, 1.02, 1.12]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color="#ffe9a6" emissive="#ffc44d" emissiveIntensity={3.2} />
      </mesh>
    </group>
  );
}

function PalaceHeartRing({ baseY }: { baseY: number }) {
  const ringRef = useRef<THREE.Group>(null);
  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.11);
    s.bezierCurveTo(0.15, -0.02, 0.17, 0.13, 0.08, 0.16);
    s.bezierCurveTo(0.02, 0.17, 0, 0.12, 0, 0.1);
    s.bezierCurveTo(0, 0.12, -0.02, 0.17, -0.08, 0.16);
    s.bezierCurveTo(-0.17, 0.13, -0.15, -0.02, 0, -0.11);
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
  }, []);

  useFrame((state) => {
    if (!ringRef.current) return;
    const t = state.clock.elapsedTime;
    ringRef.current.rotation.y = t * 0.42;
    ringRef.current.children.forEach((child, i) => {
      child.position.y = Math.sin(t * 2.1 + i * 0.65) * 0.28;
      child.rotation.y = t * 0.9 + i;
    });
  });

  return (
    <group ref={ringRef} position={[0, baseY + 1.85, PALACE_SANTA_BASE[2]]}>
      {Array.from({ length: 14 }).map((_, i) => {
        const ang = (i / 14) * Math.PI * 2;
        const rad = 1.95 + (i % 2) * 0.45;
        return (
          <group key={i} position={[Math.cos(ang) * rad, 0, Math.sin(ang) * rad]}>
            <mesh geometry={heartGeo} scale={i % 2 === 0 ? 1.05 : 0.8}>
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ff6996' : '#ffd57e'}
                emissive={i % 2 === 0 ? '#ff3f7b' : '#ffb84d'}
                emissiveIntensity={1.65}
                roughness={0.2}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const FIREWORK_ORIGINS: Array<{ x: number; z: number; color: string; offset: number }> = [
  { x: -12, z: -168, color: '#ff6e9c', offset: 0.0 },
  { x: 11, z: -170, color: '#ffd978', offset: 0.65 },
  { x: -4, z: -175, color: '#78e2ff', offset: 1.3 },
  { x: 15, z: -164, color: '#ff9068', offset: 1.95 },
  { x: -16, z: -163, color: '#d29bff', offset: 2.55 },
];

const FIREWORK_DIRS = Array.from({ length: 14 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return new THREE.Vector3(
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  );
});

function PalaceFireworks({ baseY }: { baseY: number }) {
  const shellRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    FIREWORK_ORIGINS.forEach((fw, sIdx) => {
      const grp = shellRefs.current[sIdx];
      if (!grp) return;
      const cyc = (t * 0.42 + fw.offset) % 1;
      if (cyc < 0.34) {
        const climb = cyc / 0.34;
        grp.position.set(fw.x, baseY + 3 + climb * 16, fw.z);
        grp.children.forEach((m, idx) => {
          m.position.set(0, idx === 0 ? 0 : -0.25, 0);
          m.scale.setScalar(idx === 0 ? 0.55 : 0.01);
        });
      } else {
        const burst = (cyc - 0.34) / 0.66;
        const rad = burst * 6.4;
        const drop = burst * burst * 2.2;
        const sc = Math.max(0.01, (1 - burst) * 0.95);
        grp.position.set(fw.x, baseY + 19 - drop, fw.z);
        grp.children.forEach((m, idx) => {
          const dir = FIREWORK_DIRS[idx % FIREWORK_DIRS.length];
          m.position.set(dir.x * rad, dir.y * rad, dir.z * rad);
          m.scale.setScalar(sc);
        });
      }
    });
  });

  return (
    <group name="PalaceFireworks">
      {FIREWORK_ORIGINS.map((fw, sIdx) => (
        <group
          key={sIdx}
          ref={(el) => {
            shellRefs.current[sIdx] = el;
          }}
        >
          {FIREWORK_DIRS.map((_, idx) => (
            <mesh key={idx}>
              <sphereGeometry args={[0.24, 6, 6]} />
              <meshStandardMaterial
                color={fw.color}
                emissive={fw.color}
                emissiveIntensity={2.8}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * Persistently mounted Santa Divyam, Festive Sleigh & Reindeer team at the Grand Palace.
 * During `cinema-reunion` (`activeShot === 'arrival'`), Santa rides the sleigh down from the night sky
 * with galloping reindeer at 60 FPS, then steps onto the palace terrace for the Kiss, Waltz, Dip, and Embrace.
 */
export function GrandPalaceFinale() {
  const phase = useGameStore((s) => s.phase);
  const activeShot = useGameStore((s) => s.activeShot);
  const playerPosition = useGameStore((s) => s.playerPosition);

  const santaGroupRef = useRef<THREE.Group>(null);
  const sleighGroupRef = useRef<THREE.Group>(null);
  const rudolphGroupRef = useRef<THREE.Group>(null);
  const dasherGroupRef = useRef<THREE.Group>(null);

  const arrivalTimerRef = useRef(0);
  const lastReportRef = useRef(0);
  const [arrivedLanded, setArrivedLanded] = useState(false);

  const baseY = getWalkableHeight(PALACE_SANTA_BASE[0], PALACE_SANTA_BASE[2]);
  const r1Y = getWalkableHeight(-4.4, -152.5);
  const r2Y = getWalkableHeight(4.6, -152.5);

  useEffect(() => {
    if (phase === 'cinema-reunion' && activeShot === 'arrival') {
      arrivalTimerRef.current = 0;
      lastReportRef.current = 0;
      setArrivedLanded(false);
    }
  }, [phase, activeShot]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    const isArrivalFlight = phase === 'cinema-reunion' && activeShot === 'arrival';

    if (isArrivalFlight) {
      arrivalTimerRef.current = Math.min(ARRIVAL_DURATION + 1, arrivalTimerRef.current + dt);
      const elapsed = arrivalTimerRef.current;
      const p = Math.min(1, elapsed / ARRIVAL_DURATION);
      const landed = p >= 1;

      if (landed !== arrivedLanded) {
        setArrivedLanded(landed);
      }
      if (elapsed - lastReportRef.current > 0.12 || landed) {
        lastReportRef.current = elapsed;
        useGameStore.getState().setArrivalElapsed(Math.min(ARRIVAL_DURATION, elapsed));
      }

      if (!landed && sleighGroupRef.current && santaGroupRef.current && rudolphGroupRef.current && dasherGroupRef.current) {
        // Smooth cubic ease-out sky swoop from [18, baseY+20, -184] -> [0, baseY, -150.5]
        const ease = 1 - Math.pow(1 - p, 3);
        const sx = THREE.MathUtils.lerp(18, 0, ease);
        const sz = THREE.MathUtils.lerp(-184, -150.5, ease);
        const sy = baseY + Math.pow(1 - p, 2.2) * 20.5 + Math.sin(p * Math.PI) * 1.6;
        const yaw = THREE.MathUtils.lerp(-0.42, 0, ease);
        const pitch = Math.sin(p * Math.PI) * -0.18;

        sleighGroupRef.current.position.set(sx, sy, sz);
        sleighGroupRef.current.rotation.set(pitch, yaw, 0);

        // Santa seated inside the sleigh during sky descent
        santaGroupRef.current.position.set(sx, sy + 0.42, sz - 0.15);
        santaGroupRef.current.rotation.set(pitch, yaw, 0);

        // Harness Rudolph & Dasher 3.1m ahead of sleigh nose
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);
        const teamDist = 3.2;

        rudolphGroupRef.current.position.set(
          sx + fwdX * teamDist - rightX * 0.72,
          sy + 0.35,
          sz + fwdZ * teamDist - rightZ * 0.72,
        );
        rudolphGroupRef.current.rotation.y = yaw;

        dasherGroupRef.current.position.set(
          sx + fwdX * teamDist + rightX * 0.72,
          sy + 0.35,
          sz + fwdZ * teamDist + rightZ * 0.72,
        );
        dasherGroupRef.current.rotation.y = yaw;
        return;
      }
    }

    // Sleigh parked cleanly beside the Palace Forecourt once landed or during exploration
    if (sleighGroupRef.current) {
      sleighGroupRef.current.position.set(6.2, baseY, -153.2);
      sleighGroupRef.current.rotation.set(0, -0.45, 0);
    }
    if (rudolphGroupRef.current) {
      rudolphGroupRef.current.position.set(-4.4, r1Y, -152.5);
      rudolphGroupRef.current.rotation.y = 0.28;
    }
    if (dasherGroupRef.current) {
      dasherGroupRef.current.position.set(4.6, r2Y, -152.5);
      dasherGroupRef.current.rotation.y = -0.35;
    }

    if (!santaGroupRef.current) return;
    santaGroupRef.current.rotation.set(0, 0, 0);

    if (phase === 'cinema-reunion') {
      if (activeShot === 'dance') {
        const spin = t * 1.05;
        const radius = 0.36;
        santaGroupRef.current.position.set(
          Math.sin(spin) * radius,
          baseY,
          PALACE_SANTA_BASE[2] + Math.cos(spin) * radius,
        );
        santaGroupRef.current.rotation.y = spin + Math.PI;
        return;
      }
      if (activeShot === 'dip') {
        santaGroupRef.current.position.set(0, baseY, PALACE_SANTA_BASE[2] + 0.14);
        santaGroupRef.current.rotation.y = Math.PI;
        return;
      }
      if (activeShot === 'kiss') {
        // Matched 0.38m face-to-face spacing (+0.19m for Santa, -0.19m for Priiiii)
        santaGroupRef.current.position.set(0, baseY, PALACE_SANTA_BASE[2] + 0.19);
        santaGroupRef.current.rotation.y = Math.PI;
        return;
      }
      if (activeShot === 'embrace') {
        santaGroupRef.current.position.set(-0.24, baseY, PALACE_SANTA_BASE[2]);
        santaGroupRef.current.rotation.y = -0.08;
        return;
      }
    }

    // Default / Arrival-Landed / Wish Reveal stance facing Priiiii (+Z)
    santaGroupRef.current.position.set(PALACE_SANTA_BASE[0], baseY, PALACE_SANTA_BASE[2]);
    santaGroupRef.current.rotation.y = 0;
  });

  const distToPlayer = Math.hypot(
    playerPosition[0] - PALACE_SANTA_BASE[0],
    playerPosition[2] - PALACE_SANTA_BASE[2],
  );

  const isFlyingIn = phase === 'cinema-reunion' && activeShot === 'arrival' && !arrivedLanded;

  const santaMode: SantaActionMode = (() => {
    if (phase === 'cinema-reunion') {
      if (activeShot === 'arrival') return arrivedLanded ? 'carrying-gift' : 'sleigh-ride';
      if (activeShot === 'dance') return 'dance';
      if (activeShot === 'dip') return 'dip';
      if (activeShot === 'kiss') return 'kiss';
      if (activeShot === 'embrace') return 'embrace';
    }
    if (phase === 'wish-reveal') return 'wave';
    if (distToPlayer < 16) return 'wave';
    return 'idle';
  })();

  const showGiftInHands = phase === 'cinema-reunion' && activeShot === 'arrival' && arrivedLanded;
  const showRomanceVisuals =
    phase === 'cinema-reunion' &&
    (activeShot === 'kiss' || activeShot === 'dance' || activeShot === 'dip' || activeShot === 'embrace');
  const showFireworks = phase === 'cinema-reunion' || phase === 'wish-reveal';

  return (
    <group name="GrandPalaceFinale">
      <group ref={santaGroupRef} position={[PALACE_SANTA_BASE[0], baseY, PALACE_SANTA_BASE[2]]}>
        <SantaCharacter
          mode={santaMode}
          showNameplate={phase !== 'title'}
          showGiftInHands={showGiftInHands}
        />
      </group>

      {/* Pre-warmed Sleigh (flies during arrival, parks beside Palace otherwise) */}
      <group ref={sleighGroupRef} position={[6.2, baseY, -153.2]} rotation={[0, -0.45, 0]}>
        <FestiveSleighMesh />
        {isFlyingIn && (
          <Sparkles count={36} scale={[4.5, 2.5, 5.5]} position={[0, 0.5, 0]} size={3.6} speed={0.8} color="#ffd98a" />
        )}
      </group>

      {/* Persistently mounted Reindeer team (gallop during arrival, stand beside Palace otherwise) */}
      <group ref={rudolphGroupRef} position={[-4.4, r1Y, -152.5]} rotation={[0, 0.28, 0]}>
        <ReindeerCharacter
          position={[0, 0, 0]}
          rotationY={0}
          animation={isFlyingIn ? 'trot' : 'idle'}
          rudolph
          phase={0.3}
          speed={isFlyingIn ? 1.5 : 1}
        />
      </group>
      <group ref={dasherGroupRef} position={[4.6, r2Y, -152.5]} rotation={[0, -0.35, 0]}>
        <ReindeerCharacter
          position={[0, 0, 0]}
          rotationY={0}
          animation={isFlyingIn ? 'trot' : 'graze'}
          phase={1.8}
          speed={isFlyingIn ? 1.5 : 1}
        />
      </group>

      {/* Romantic Golden Mistletoe, Heart Ring & Rose-Gold Sparkles during Reunion */}
      {showRomanceVisuals && (
        <>
          <group position={[0, baseY + 2.45, PALACE_SANTA_BASE[2]]}>
            <mesh>
              <sphereGeometry args={[0.14, 10, 10]} />
              <meshStandardMaterial color="#2e7d32" roughness={0.6} />
            </mesh>
            <mesh position={[0.08, -0.05, 0.06]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#ff4769" emissive="#ff3b6b" emissiveIntensity={1.6} />
            </mesh>
            <Sparkles
              count={32}
              scale={[2.4, 1.8, 2.4]}
              position={[0, -0.95, 0]}
              size={3.4}
              speed={0.5}
              color={activeShot === 'kiss' || activeShot === 'dip' ? '#ff8fb3' : '#ffd98c'}
            />
          </group>
          <PalaceHeartRing baseY={baseY} />
        </>
      )}

      {showFireworks && <PalaceFireworks baseY={baseY} />}
    </group>
  );
}
