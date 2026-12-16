import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { SantaCharacter } from './SantaCharacter';
import { FemaleCharacter } from '../player/FemaleCharacter';
import { soundEngine } from '../audio/SoundEngine';

function GallopingReindeer({
  position,
  rudolph = false,
  phase = 0,
}: {
  position: [number, number, number];
  rudolph?: boolean;
  phase?: number;
}) {
  const flRef = useRef<THREE.Mesh>(null);
  const frRef = useRef<THREE.Mesh>(null);
  const blRef = useRef<THREE.Mesh>(null);
  const brRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime * 7.5 + phase;
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t) * 0.14;
      groupRef.current.rotation.x = Math.cos(t) * 0.08;
    }
    if (flRef.current) flRef.current.rotation.x = Math.sin(t) * 0.7;
    if (frRef.current) frRef.current.rotation.x = Math.sin(t + 0.4) * 0.7;
    if (blRef.current) blRef.current.rotation.x = -Math.sin(t) * 0.7;
    if (brRef.current) brRef.current.rotation.x = -Math.sin(t + 0.4) * 0.7;
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.26, 0.65, 8, 12]} />
        <meshStandardMaterial color="#7d5233" roughness={0.82} />
      </mesh>
      <mesh ref={flRef} position={[-0.14, 0.35, 0.3]}>
        <cylinderGeometry args={[0.045, 0.035, 0.65, 8]} />
        <meshStandardMaterial color="#593a24" />
      </mesh>
      <mesh ref={frRef} position={[0.14, 0.35, 0.3]}>
        <cylinderGeometry args={[0.045, 0.035, 0.65, 8]} />
        <meshStandardMaterial color="#593a24" />
      </mesh>
      <mesh ref={blRef} position={[-0.14, 0.35, -0.3]}>
        <cylinderGeometry args={[0.045, 0.035, 0.65, 8]} />
        <meshStandardMaterial color="#593a24" />
      </mesh>
      <mesh ref={brRef} position={[0.14, 0.35, -0.3]}>
        <cylinderGeometry args={[0.045, 0.035, 0.65, 8]} />
        <meshStandardMaterial color="#593a24" />
      </mesh>
      {/* Neck & Head */}
      <mesh position={[0, 1.05, 0.42]} rotation={[-0.4, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 0.42, 10]} />
        <meshStandardMaterial color="#7d5233" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.24, 0.6]}>
        <boxGeometry args={[0.2, 0.18, 0.32]} />
        <meshStandardMaterial color="#8b5e3c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.23, 0.78]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        {rudolph ? (
          <meshStandardMaterial color="#ff2a2a" emissive="#ff1744" emissiveIntensity={3.5} />
        ) : (
          <meshStandardMaterial color="#211610" />
        )}
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.1, 1.44, 0.5]} rotation={[0, 0, -side * 0.35]}>
          <cylinderGeometry args={[0.02, 0.028, 0.38, 6]} />
          <meshStandardMaterial color="#dcc49b" />
        </mesh>
      ))}
    </group>
  );
}

export const SLEIGH_ARRIVAL_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-48, 48, 10),
  new THREE.Vector3(-22, 34, 34),
  new THREE.Vector3(18, 25, 58),
  new THREE.Vector3(14, 16, 76),
  new THREE.Vector3(-5.8, 11.7, 75.2),
]);

export const SLEIGH_RIDE_CURVE = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(-6, 13, 75),
    new THREE.Vector3(-34, 24, 42),
    new THREE.Vector3(-24, 28, -14),
    new THREE.Vector3(28, 26, -24),
    new THREE.Vector3(38, 22, 26),
    new THREE.Vector3(14, 17, 68),
  ],
  true,
);

export const activeSleighWorldPos = new THREE.Vector3();
export const activeSleighWorldQuat = new THREE.Quaternion();

export function FlyingSleighCutscene() {
  const phase = useGameStore((s) => s.phase);
  const activeRomanticScene = useGameStore((s) => s.activeRomanticScene);
  const skyArrivalDone = useGameStore((s) => s.skyArrivalDone);

  const sleighRef = useRef<THREE.Group>(null);
  const arrivalProgressRef = useRef(0);
  const rideProgressRef = useRef(0);
  const arrivalStartedRef = useRef(false);

  const dummyTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    if (phase === 'sky-arrival') {
      if (!arrivalStartedRef.current) {
        arrivalStartedRef.current = true;
        arrivalProgressRef.current = 0;
        soundEngine.playGiftFanfare();
      }
      arrivalProgressRef.current = Math.min(1, arrivalProgressRef.current + dt / 7.5);
      const t = arrivalProgressRef.current;
      // Smooth ease-out landing
      const eased = 1 - Math.pow(1 - t, 2.2);

      const pos = SLEIGH_ARRIVAL_CURVE.getPointAt(eased);
      const look = SLEIGH_ARRIVAL_CURVE.getPointAt(Math.min(1, eased + 0.02));
      if (sleighRef.current) {
        sleighRef.current.position.copy(pos);
        sleighRef.current.lookAt(look);
        activeSleighWorldPos.copy(pos);
        activeSleighWorldQuat.copy(sleighRef.current.quaternion);
      }
      useGameStore.getState().setSkyArrivalProgress(t);
      if (t >= 1) {
        arrivalStartedRef.current = false;
        useGameStore.getState().finishSkyArrivalCutscene();
      }
      return;
    }

    arrivalStartedRef.current = false;

    if (phase === 'romantic-scene' && activeRomanticScene === 'sleigh-ride') {
      rideProgressRef.current = (rideProgressRef.current + dt * 0.055) % 1;
      const pos = SLEIGH_RIDE_CURVE.getPointAt(rideProgressRef.current);
      const look = SLEIGH_RIDE_CURVE.getPointAt((rideProgressRef.current + 0.015) % 1);
      if (sleighRef.current) {
        sleighRef.current.position.copy(pos);
        dummyTarget.copy(look);
        sleighRef.current.lookAt(dummyTarget);
        activeSleighWorldPos.copy(pos);
        activeSleighWorldQuat.copy(sleighRef.current.quaternion);
      }
    }
  });

  const isArrival = phase === 'sky-arrival';
  const isSleighRide = phase === 'romantic-scene' && activeRomanticScene === 'sleigh-ride';

  // Parked sleigh at summit once arrival cutscene is completed
  if (!isArrival && !isSleighRide) {
    if (!skyArrivalDone) return null;
    return (
      <group position={[-6.2, 11.6, 75.5]} rotation={[0, 1.15, 0]}>
        <SleighHull />
      </group>
    );
  }

  return (
    <group ref={sleighRef}>
      <SleighHull />
      <Sparkles count={80} scale={[6, 3, 9]} size={4.5} speed={0.5} color="#ffe48a" />

      {/* Reindeer Team Pulling Sleigh */}
      <GallopingReindeer position={[-0.7, 0.2, 3.6]} phase={0} />
      <GallopingReindeer position={[0.7, 0.2, 3.6]} phase={1.4} />
      <GallopingReindeer position={[-0.7, 0.3, 5.8]} phase={2.1} />
      <GallopingReindeer position={[0.7, 0.3, 5.8]} rudolph phase={0.7} />

      {/* Santa Divyam Seated in Sleigh Carrying Her Gift */}
      <group position={[isSleighRide ? -0.35 : 0, 0.72, -0.3]} scale={0.82}>
        <SantaCharacter mode="sleigh-ride" showNameplate showGiftInHands={isArrival} />
      </group>

      {/* Priiiii Riding Beside Divyam During Sleigh Ride */}
      {isSleighRide && (
        <group position={[0.38, 0.72, -0.25]} scale={0.86}>
          <FemaleCharacter
            speedRatio={0}
            isGrounded
            turnLean={0}
            emote="none"
            romanticScene="sleigh-ride"
            showNameplate
          />
        </group>
      )}
    </group>
  );
}

function SleighHull() {
  return (
    <group>
      {[-0.95, 0.95].map((x, i) => (
        <mesh key={i} position={[x, 0.16, 0]} castShadow>
          <boxGeometry args={[0.12, 0.14, 4.2]} />
          <meshStandardMaterial color="#ffd55c" metalness={0.88} roughness={0.18} />
        </mesh>
      ))}
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[2.0, 1.05, 3.1]} />
        <meshPhysicalMaterial color="#a61324" roughness={0.35} clearcoat={0.65} sheen={0.6} />
      </mesh>
      <mesh position={[0, 1.48, -1.42]} rotation={[-0.2, 0, 0]} castShadow>
        <boxGeometry args={[2.05, 0.95, 0.2]} />
        <meshStandardMaterial color="#e0af3e" metalness={0.82} roughness={0.24} />
      </mesh>
      <mesh position={[0, 1.35, -0.9]} castShadow>
        <sphereGeometry args={[0.62, 14, 14]} />
        <meshStandardMaterial color="#7b4b2a" roughness={0.88} />
      </mesh>
      <pointLight position={[0, 2.2, 0]} color="#ffe18c" intensity={4.5} distance={18} />
    </group>
  );
}
