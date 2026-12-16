import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { SUMMIT_CENTER, getTerrainHeight } from './terrainMath';
import { ChristmasTree } from './ChristmasTree';
import { useGameStore } from '../state/useGameStore';
import { SantaCharacter, type SantaActionMode } from './SantaCharacter';

export const SANTA_POSITION: [number, number, number] = [0, 11.5, 74.5];
export const GIFT_POSITION: [number, number, number] = [1.8, 12.2, 74.2];

function SummitSantaController() {
  const santaRef = useRef<THREE.Group>(null);
  const playerPosition = useGameStore((s) => s.playerPosition);
  const phase = useGameStore((s) => s.phase);
  const activeRomanticScene = useGameStore((s) => s.activeRomanticScene);

  const isInSleigh =
    phase === 'sky-arrival' || (phase === 'romantic-scene' && activeRomanticScene === 'sleigh-ride');

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    if (!santaRef.current || isInSleigh) return;

    if (phase === 'romantic-scene' && activeRomanticScene) {
      if (activeRomanticScene === 'dance') {
        const radius = 0.42;
        const spin = t * 1.1;
        santaRef.current.position.set(
          SANTA_POSITION[0] + Math.sin(spin) * radius,
          SANTA_POSITION[1],
          73.2 + Math.cos(spin) * radius,
        );
        santaRef.current.rotation.y = spin + Math.PI;
      } else if (activeRomanticScene === 'kiss') {
        santaRef.current.position.set(0, SANTA_POSITION[1], 73.25);
        santaRef.current.rotation.y = Math.PI;
      } else if (activeRomanticScene === 'embrace') {
        santaRef.current.position.set(-0.24, SANTA_POSITION[1], 73.0);
        santaRef.current.rotation.y = Math.PI + 0.15;
      }
      return;
    }

    santaRef.current.position.set(SANTA_POSITION[0], SANTA_POSITION[1], SANTA_POSITION[2]);
    const dx = playerPosition[0] - SANTA_POSITION[0];
    const dz = playerPosition[2] - SANTA_POSITION[2];
    const dist = Math.hypot(dx, dz);

    if (dist < 24 || phase === 'santa-dialogue' || phase === 'wish-reveal') {
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - santaRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      santaRef.current.rotation.y += diff * Math.min(1, dt * 4);
    }
  });

  if (isInSleigh) return null;

  const distToPlayer = Math.hypot(
    playerPosition[0] - SANTA_POSITION[0],
    playerPosition[2] - SANTA_POSITION[2],
  );

  let mode: SantaActionMode = 'idle';
  if (phase === 'romantic-scene' && activeRomanticScene) {
    mode = activeRomanticScene;
  } else if (phase === 'santa-dialogue') {
    mode = 'carrying-gift';
  } else if (distToPlayer < 16) {
    mode = 'wave';
  }

  return (
    <group ref={santaRef} position={SANTA_POSITION} rotation={[0, Math.PI, 0]}>
      <SantaCharacter
        mode={mode}
        showNameplate
        showGiftInHands={phase === 'santa-dialogue'}
      />
      <pointLight position={[0, 2.3, 1.5]} color="#ffd580" intensity={3.8} distance={14} />
    </group>
  );
}

export function MountainSummit() {
  const summitY = getTerrainHeight(SUMMIT_CENTER[0], SUMMIT_CENTER[1]);
  const wishOpened = useGameStore((s) => s.wishOpened);
  const phase = useGameStore((s) => s.phase);
  const activeRomanticScene = useGameStore((s) => s.activeRomanticScene);

  return (
    <group>
      {/* Stone Sanctuary Ring on Mountain Peak */}
      <group position={[SUMMIT_CENTER[0], summitY, SUMMIT_CENTER[1]]}>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[11.5, 12.4, 0.22, 42]} />
          <meshStandardMaterial color="#c9d9ee" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[10.8, 11.4, 48]} />
          <meshStandardMaterial color="#ffd570" emissive="#ffb84d" emissiveIntensity={0.85} />
        </mesh>

        {/* Sanctuary Perimeter Lantern Pillars */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2 + 0.35;
          if (Math.sin(a) < -0.75) return null;
          const lx = Math.cos(a) * 10.6;
          const lz = Math.sin(a) * 10.6;
          return (
            <group key={i} position={[lx, 0, lz]}>
              <mesh position={[0, 1.1, 0]} castShadow>
                <cylinderGeometry args={[0.15, 0.22, 2.2, 8]} />
                <meshStandardMaterial color="#596478" roughness={0.85} />
              </mesh>
              <mesh position={[0, 2.4, 0]}>
                <sphereGeometry args={[0.24, 10, 10]} />
                <meshStandardMaterial color="#ffe7a6" emissive="#ffc04d" emissiveIntensity={2.8} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Towering Summit Christmas Tree */}
      <ChristmasTree position={[0, summitY, 80]} scale={1.55} lightIntensity={10} />

      {/* Santa Divyam */}
      <SummitSantaController />

      {/* Glowing Mistletoe & Romantic Sparkles during Kiss / Dance / Embrace */}
      {phase === 'romantic-scene' && activeRomanticScene !== 'sleigh-ride' && (
        <group position={[0, 14.3, 72.9]}>
          <Float speed={2} floatIntensity={0.18}>
            <mesh>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial color="#2f7d47" roughness={0.6} />
            </mesh>
            <mesh position={[-0.08, -0.1, 0.05]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffe9b5" emissiveIntensity={1.5} />
            </mesh>
            <mesh position={[0.08, -0.1, 0.05]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffe9b5" emissiveIntensity={1.5} />
            </mesh>
          </Float>
          <Sparkles count={75} scale={[4.5, 3.2, 4.5]} position={[0, -1.5, 0]} size={4.2} speed={0.4} color="#ff9ebc" />
        </group>
      )}

      {/* Magical Floating Christmas Wish Present */}
      {phase !== 'sky-arrival' && phase !== 'romantic-scene' && (
        <Float speed={2.2} floatIntensity={0.35}>
          <group position={GIFT_POSITION}>
            <mesh castShadow>
              <boxGeometry args={[0.85, 0.72, 0.85]} />
              <meshPhysicalMaterial
                color={wishOpened ? '#fff2cc' : '#b71c1c'}
                emissive="#ffca45"
                emissiveIntensity={wishOpened ? 1.5 : 0.45}
                roughness={0.32}
                clearcoat={0.55}
              />
            </mesh>
            <mesh>
              <boxGeometry args={[0.9, 0.76, 0.14]} />
              <meshStandardMaterial color="#ffd54f" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.14, 0.76, 0.9]} />
              <meshStandardMaterial color="#ffd54f" metalness={0.85} roughness={0.2} />
            </mesh>
            <pointLight position={[0, 0.6, 0]} color="#ffd56b" intensity={3.5} distance={10} />
          </group>
        </Float>
      )}
    </group>
  );
}
