import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import {
  ARRIVAL_FLIGHT_DURATION,
  evaluateReunionDirector,
  reunionRuntime,
} from '../game/reunionDirector';
import { useGameStore, type RomanticShotId } from '../state/useGameStore';
import { getWalkableHeight } from './terrainMath';
import { ReindeerCharacter } from './ReindeerCharacter';
import { SantaCharacter, type SantaActionMode } from './SantaCharacter';

export const PALACE_SANTA_BASE: [number, number, number] = [0, 2.8, -149];
export const PALACE_GIFT_POS: [number, number, number] = [2.4, 3.25, -151];
export const ARRIVAL_DURATION = ARRIVAL_FLIGHT_DURATION;
export const RUDOLPH_PARK_POS: [number, number] = [-4.4, -152.5];
export const DASHER_PARK_POS: [number, number] = [4.6, -152.5];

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
        const rad = 2.05 + (i % 2) * 0.48;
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
 * During `cinema-reunion`, automatically plays the full romantic movie sequence
 * (`arrival -> dance w/ twirl -> dip -> kiss -> embrace -> wish-reveal`) off a single clock.
 */
export function GrandPalaceFinale() {
  const phase = useGameStore((s) => s.phase);
  const activeShot = useGameStore((s) => s.activeShot);
  const playerPosition = useGameStore((s) => s.playerPosition);
  const reindeerPets = useGameStore((s) => s.reindeerPets);

  const santaGroupRef = useRef<THREE.Group>(null);
  const sleighGroupRef = useRef<THREE.Group>(null);
  const rudolphGroupRef = useRef<THREE.Group>(null);
  const dasherGroupRef = useRef<THREE.Group>(null);
  const spotLightRef = useRef<THREE.PointLight>(null);

  const lastReportRef = useRef(-1);
  const lastShotRef = useRef<RomanticShotId>('arrival');
  const finishTriggeredRef = useRef(false);
  const lastPetCountRef = useRef(reindeerPets);
  const petJoyTimerRef = useRef(0);
  const [arrivedLanded, setArrivedLanded] = useState(false);
  const [reindeerJoyful, setReindeerJoyful] = useState(false);

  const baseY = getWalkableHeight(PALACE_SANTA_BASE[0], PALACE_SANTA_BASE[2]);
  const r1Y = getWalkableHeight(RUDOLPH_PARK_POS[0], RUDOLPH_PARK_POS[1]);
  const r2Y = getWalkableHeight(DASHER_PARK_POS[0], DASHER_PARK_POS[1]);

  useEffect(() => {
    if (phase === 'cinema-reunion') {
      reunionRuntime.elapsed = 0;
      lastReportRef.current = -1;
      lastShotRef.current = 'arrival';
      finishTriggeredRef.current = false;
      setArrivedLanded(false);
    } else {
      reunionRuntime.elapsed = 0;
      finishTriggeredRef.current = false;
    }
  }, [phase]);

  useEffect(() => {
    if (reindeerPets > lastPetCountRef.current) {
      lastPetCountRef.current = reindeerPets;
      petJoyTimerRef.current = 2.4;
      setReindeerJoyful(true);
    }
  }, [reindeerPets]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const store = useGameStore.getState();

    // Update playful reindeer petting hop timer
    if (petJoyTimerRef.current > 0) {
      petJoyTimerRef.current = Math.max(0, petJoyTimerRef.current - dt);
      if (petJoyTimerRef.current === 0 && reindeerJoyful) {
        setReindeerJoyful(false);
      }
    }

    if (phase === 'cinema-reunion') {
      reunionRuntime.elapsed += dt;
      const frame = evaluateReunionDirector(reunionRuntime.elapsed, baseY, PALACE_SANTA_BASE[2]);

      if (frame.arrivedLanded !== arrivedLanded) {
        setArrivedLanded(frame.arrivedLanded);
      }

      if (
        reunionRuntime.elapsed - lastReportRef.current >= 0.12 ||
        frame.shot !== lastShotRef.current ||
        frame.finished
      ) {
        lastReportRef.current = reunionRuntime.elapsed;
        lastShotRef.current = frame.shot;
        store.setReunionState(
          reunionRuntime.elapsed,
          frame.shot,
          frame.chapterLabel,
          frame.progress,
          frame.dialogueIndex,
        );
      }

      if (frame.finished && !finishTriggeredRef.current) {
        finishTriggeredRef.current = true;
        store.openWishReveal();
      }

      if (frame.isFlying && sleighGroupRef.current && santaGroupRef.current && rudolphGroupRef.current && dasherGroupRef.current) {
        const p = Math.min(1, reunionRuntime.elapsed / ARRIVAL_FLIGHT_DURATION);
        const ease = 1 - Math.pow(1 - p, 3);
        const sx = THREE.MathUtils.lerp(18, 0, ease);
        const sz = THREE.MathUtils.lerp(PALACE_SANTA_BASE[2] - 35, PALACE_SANTA_BASE[2] - 1.5, ease);
        const sy = baseY + Math.pow(1 - p, 2.2) * 20.5 + Math.sin(p * Math.PI) * 1.6;
        const yaw = THREE.MathUtils.lerp(-0.42, 0, ease);
        const pitch = Math.sin(p * Math.PI) * -0.18;

        sleighGroupRef.current.position.set(sx, sy, sz);
        sleighGroupRef.current.rotation.set(pitch, yaw, 0);

        santaGroupRef.current.position.set(frame.santaPos.x, frame.santaPos.y, frame.santaPos.z);
        santaGroupRef.current.rotation.set(pitch, frame.santaYaw, 0);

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

      // Park sleigh & reindeer neatly beside the palace once landed
      if (sleighGroupRef.current) {
        sleighGroupRef.current.position.set(6.2, baseY, -153.2);
        sleighGroupRef.current.rotation.set(0, -0.45, 0);
      }
      if (rudolphGroupRef.current) {
        rudolphGroupRef.current.position.set(RUDOLPH_PARK_POS[0], r1Y, RUDOLPH_PARK_POS[1]);
        rudolphGroupRef.current.rotation.y = 0.28;
      }
      if (dasherGroupRef.current) {
        dasherGroupRef.current.position.set(DASHER_PARK_POS[0], r2Y, DASHER_PARK_POS[1]);
        dasherGroupRef.current.rotation.y = -0.35;
      }

      // Apply exact director position & heading for Santa
      if (santaGroupRef.current) {
        santaGroupRef.current.position.set(frame.santaPos.x, frame.santaPos.y, frame.santaPos.z);
        santaGroupRef.current.rotation.set(0, frame.santaYaw, 0);
      }

      if (spotLightRef.current) {
        const pulse = 1.6 + Math.sin(t * 2.8) * 0.35;
        spotLightRef.current.intensity =
          frame.shot === 'kiss' ? pulse * 1.45 : frame.shot === 'dance' || frame.shot === 'dip' ? pulse * 1.15 : 0.7;
      }
      return;
    }

    // Exploration / Wish Reveal parked state
    const hop = petJoyTimerRef.current > 0 ? Math.abs(Math.sin(t * 8.5)) * 0.24 * Math.min(1, petJoyTimerRef.current) : 0;

    if (sleighGroupRef.current) {
      sleighGroupRef.current.position.set(6.2, baseY, -153.2);
      sleighGroupRef.current.rotation.set(0, -0.45, 0);
    }
    if (rudolphGroupRef.current) {
      rudolphGroupRef.current.position.set(RUDOLPH_PARK_POS[0], r1Y + hop, RUDOLPH_PARK_POS[1]);
      rudolphGroupRef.current.rotation.y = 0.28;
    }
    if (dasherGroupRef.current) {
      dasherGroupRef.current.position.set(DASHER_PARK_POS[0], r2Y + hop * 0.8, DASHER_PARK_POS[1]);
      dasherGroupRef.current.rotation.y = -0.35;
    }
    if (santaGroupRef.current) {
      santaGroupRef.current.position.set(PALACE_SANTA_BASE[0], baseY, PALACE_SANTA_BASE[2]);
      santaGroupRef.current.rotation.set(0, 0, 0);
    }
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

      {/* Pre-warmed Sleigh */}
      <group ref={sleighGroupRef} position={[6.2, baseY, -153.2]} rotation={[0, -0.45, 0]}>
        <FestiveSleighMesh />
        {isFlyingIn && (
          <Sparkles count={36} scale={[4.5, 2.5, 5.5]} position={[0, 0.5, 0]} size={3.6} speed={0.8} color="#ffd98a" />
        )}
      </group>

      {/* Interactive Reindeer team (Rudolph & Dasher can be petted in exploration!) */}
      <group ref={rudolphGroupRef} position={[RUDOLPH_PARK_POS[0], r1Y, RUDOLPH_PARK_POS[1]]} rotation={[0, 0.28, 0]}>
        <ReindeerCharacter
          position={[0, 0, 0]}
          rotationY={0}
          animation={isFlyingIn || reindeerJoyful ? 'trot' : 'idle'}
          rudolph
          phase={0.3}
          speed={isFlyingIn ? 1.5 : reindeerJoyful ? 1.2 : 1}
        />
        {reindeerJoyful && (
          <Sparkles count={18} scale={[1.8, 1.5, 1.8]} position={[0, 1.2, 0]} size={3.2} speed={0.9} color="#ff8fb3" />
        )}
      </group>
      <group ref={dasherGroupRef} position={[DASHER_PARK_POS[0], r2Y, DASHER_PARK_POS[1]]} rotation={[0, -0.35, 0]}>
        <ReindeerCharacter
          position={[0, 0, 0]}
          rotationY={0}
          animation={isFlyingIn || reindeerJoyful ? 'trot' : 'graze'}
          phase={1.8}
          speed={isFlyingIn ? 1.5 : reindeerJoyful ? 1.15 : 1}
        />
        {reindeerJoyful && (
          <Sparkles count={18} scale={[1.8, 1.5, 1.8]} position={[0, 1.2, 0]} size={3.2} speed={0.9} color="#ffd98c" />
        )}
      </group>

      {/* Romantic Golden Mistletoe, Warm Rose-Gold Spotlight & Heart Ring */}
      {showRomanceVisuals && (
        <>
          <pointLight
            ref={spotLightRef}
            position={[0, baseY + 3.2, PALACE_SANTA_BASE[2] + 0.8]}
            color={activeShot === 'kiss' ? '#ff9cbd' : '#ffd59a'}
            intensity={1.6}
            distance={10}
            decay={2}
          />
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
              count={36}
              scale={[2.6, 1.9, 2.6]}
              position={[0, -0.95, 0]}
              size={3.6}
              speed={0.55}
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
