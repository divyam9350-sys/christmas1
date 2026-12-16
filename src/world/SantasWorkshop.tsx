import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getWoodTexture } from '../graphics/proceduralTextures';
import { WORKSHOP_CENTER, getTerrainHeight } from './terrainMath';
import { useGameStore } from '../state/useGameStore';

function AnimatedElf({
  position,
  coatColor,
  phase,
}: {
  position: [number, number, number];
  coatColor: string;
  phase: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phase;
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.abs(Math.sin(t * 3.2)) * 0.08;
      groupRef.current.rotation.y = Math.sin(t * 1.1) * 0.25;
    }
    if (armRef.current) {
      armRef.current.rotation.x = -0.6 + Math.sin(t * 6.4) * 0.45;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Legs */}
      <mesh position={[-0.14, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.56, 8]} />
        <meshStandardMaterial color="#2a2d36" />
      </mesh>
      <mesh position={[0.14, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.56, 8]} />
        <meshStandardMaterial color="#2a2d36" />
      </mesh>
      {/* Coat */}
      <mesh position={[0, 0.82, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 0.65, 10]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color="#f5cbb0" roughness={0.65} />
      </mesh>
      {/* Pointed Elf Hat */}
      <mesh position={[0, 1.66, 0]} rotation={[0.12, 0, 0]}>
        <coneGeometry args={[0.22, 0.52, 10]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      {/* Working Arm with Toy Hammer */}
      <mesh ref={armRef} position={[0.28, 0.96, 0.12]}>
        <boxGeometry args={[0.1, 0.42, 0.1]} />
        <meshStandardMaterial color={coatColor} />
      </mesh>
    </group>
  );
}

function AnimatedReindeer({
  position,
  rotationY,
  rudolph = false,
  phase,
}: {
  position: [number, number, number];
  rotationY: number;
  rudolph?: boolean;
  phase: number;
}) {
  const headRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime + phase;
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.4) * 0.14;
      headRef.current.rotation.y = Math.cos(t * 0.8) * 0.12;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Torso */}
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.38, 0.95, 8, 12]} />
        <meshStandardMaterial color="#7b5234" roughness={0.85} />
      </mesh>
      {/* Four Legs */}
      {[
        [-0.2, 0.45, 0.45],
        [0.2, 0.45, 0.45],
        [-0.2, 0.45, -0.45],
        [0.2, 0.45, -0.45],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.06, 0.05, 0.9, 8]} />
          <meshStandardMaterial color="#593a24" roughness={0.88} />
        </mesh>
      ))}
      {/* Neck & Head */}
      <group ref={headRef} position={[0, 1.35, 0.62]}>
        <mesh position={[0, 0.25, 0.1]} rotation={[-0.35, 0, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.22, 0.58, 10]} />
          <meshStandardMaterial color="#7b5234" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.52, 0.34]} castShadow>
          <boxGeometry args={[0.28, 0.26, 0.46]} />
          <meshStandardMaterial color="#875c3c" roughness={0.85} />
        </mesh>
        {/* Nose */}
        <mesh position={[0, 0.5, 0.59]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          {rudolph ? (
            <meshStandardMaterial color="#ff2a2a" emissive="#ff1744" emissiveIntensity={3.0} />
          ) : (
            <meshStandardMaterial color="#2b1b12" roughness={0.5} />
          )}
        </mesh>
        {/* Antlers */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.14, 0.78, 0.2]} rotation={[0, 0, -side * 0.35]}>
            <mesh>
              <cylinderGeometry args={[0.025, 0.035, 0.52, 6]} />
              <meshStandardMaterial color="#d4bc94" roughness={0.7} />
            </mesh>
            <mesh position={[side * 0.1, 0.12, 0.05]} rotation={[0.4, 0, -side * 0.6]}>
              <cylinderGeometry args={[0.018, 0.022, 0.28, 6]} />
              <meshStandardMaterial color="#d4bc94" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function SantasWorkshop() {
  const woodTex = useMemo(() => getWoodTexture('#5c331e', 3, 2), []);
  const workshopDoorOpen = useGameStore((s) => s.workshopDoorOpen);

  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const gear1Ref = useRef<THREE.Mesh>(null);
  const gear2Ref = useRef<THREE.Mesh>(null);
  const globeRef = useRef<THREE.Mesh>(null);
  const beltGiftsRef = useRef<THREE.Group>(null);

  const baseY = getTerrainHeight(WORKSHOP_CENTER[0], WORKSHOP_CENTER[1]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const targetOpen = workshopDoorOpen ? 1.35 : 0;
    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(leftDoorRef.current.rotation.y, -targetOpen, delta * 4);
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(rightDoorRef.current.rotation.y, targetOpen, delta * 4);
    }
    if (gear1Ref.current) gear1Ref.current.rotation.z = t * 1.4;
    if (gear2Ref.current) gear2Ref.current.rotation.z = -t * 1.9;
    if (globeRef.current) globeRef.current.rotation.y = t * 0.55;

    if (beltGiftsRef.current) {
      beltGiftsRef.current.children.forEach((gift, i) => {
        const progress = ((t * 0.35 + i * 0.25) % 1);
        gift.position.x = -3.4 + progress * 6.8;
      });
    }
  });

  return (
    <group>
      {/* Main Workshop Building at WORKSHOP_CENTER */}
      <group position={[WORKSHOP_CENTER[0], baseY, WORKSHOP_CENTER[1]]}>
        {/* Warm Timber Floor */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[14.5, 0.2, 14]} />
          <meshStandardMaterial map={woodTex} roughness={0.78} />
        </mesh>

        {/* Back, East, and Partial West Walls (Front South-West Open Entrance) */}
        <mesh position={[0, 3.2, -6.8]} castShadow receiveShadow>
          <boxGeometry args={[14.5, 6.4, 0.6]} />
          <meshStandardMaterial color="#8f2428" roughness={0.78} />
        </mesh>
        <mesh position={[7.0, 3.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 6.4, 14]} />
          <meshStandardMaterial color="#8f2428" roughness={0.78} />
        </mesh>
        <mesh position={[-7.0, 3.2, -2.5]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 6.4, 9]} />
          <meshStandardMaterial color="#8f2428" roughness={0.78} />
        </mesh>
        {/* Front Entrance Wall Segments */}
        <mesh position={[-4.5, 3.2, 6.8]} castShadow>
          <boxGeometry args={[5.0, 6.4, 0.6]} />
          <meshStandardMaterial color="#8f2428" roughness={0.78} />
        </mesh>
        <mesh position={[4.5, 3.2, 6.8]} castShadow>
          <boxGeometry args={[5.0, 6.4, 0.6]} />
          <meshStandardMaterial color="#8f2428" roughness={0.78} />
        </mesh>
        <mesh position={[0, 5.4, 6.8]} castShadow>
          <boxGeometry args={[4.4, 2.0, 0.6]} />
          <meshStandardMaterial color="#8f2428" roughness={0.78} />
        </mesh>

        {/* Snowy Pitched Roof */}
        <mesh position={[0, 8.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[11.2, 4.6, 4]} />
          <meshStandardMaterial color="#1f4d3a" roughness={0.78} />
        </mesh>
        <mesh position={[0, 8.45, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[10.8, 4.1, 4]} />
          <meshStandardMaterial color="#edf6ff" roughness={0.68} />
        </mesh>

        {/* Animated Double Workshop Doors */}
        <mesh ref={leftDoorRef} position={[-1.05, 2.2, 6.8]}>
          <boxGeometry args={[2.0, 4.3, 0.18]} />
          <meshStandardMaterial map={woodTex} roughness={0.7} />
        </mesh>
        <mesh ref={rightDoorRef} position={[1.05, 2.2, 6.8]}>
          <boxGeometry args={[2.0, 4.3, 0.18]} />
          <meshStandardMaterial map={woodTex} roughness={0.7} />
        </mesh>

        {/* Warm Interior Workshop Lighting */}
        <pointLight position={[0, 4.8, 0]} color="#ffd089" intensity={7} distance={22} decay={1.4} />

        {/* WORKING TOY-MAKING MACHINE & ROTATING GEARS */}
        <group position={[-3.2, 0.2, -3.5]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <boxGeometry args={[3.2, 2.8, 2.2]} />
            <meshStandardMaterial color="#3c4c5c" metalness={0.55} roughness={0.4} />
          </mesh>
          <mesh ref={gear1Ref} position={[-0.6, 2.2, 1.18]}>
            <torusGeometry args={[0.58, 0.12, 8, 14]} />
            <meshStandardMaterial color="#f5b942" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh ref={gear2Ref} position={[0.6, 1.5, 1.18]}>
            <torusGeometry args={[0.42, 0.1, 8, 12]} />
            <meshStandardMaterial color="#ffca5c" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Glowing Magic Toy Core */}
          <mesh position={[0, 3.0, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.9, 14]} />
            <meshStandardMaterial color="#7cf3ff" emissive="#2ae1ff" emissiveIntensity={2.0} />
          </mesh>
        </group>

        {/* MOVING CONVEYOR BELT WITH PRESENTS */}
        <group position={[0.2, 0.2, -0.5]}>
          <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
            <boxGeometry args={[7.4, 0.28, 1.3]} />
            <meshStandardMaterial color="#272c36" roughness={0.65} />
          </mesh>
          <group ref={beltGiftsRef} position={[0, 1.25, 0]}>
            {['#d32f2f', '#1976d2', '#388e3c', '#fbc02d'].map((col, idx) => (
              <mesh key={idx} position={[0, 0, 0]} castShadow>
                <boxGeometry args={[0.55, 0.52, 0.55]} />
                <meshStandardMaterial color={col} roughness={0.45} />
              </mesh>
            ))}
          </group>
        </group>

        {/* CHRISTMAS CONTROL ROOM DESK & HOLOGRAPHIC NORTH POLE GLOBE */}
        <group position={[3.8, 0.2, -3.4]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[2.6, 1.2, 1.6]} />
            <meshStandardMaterial map={woodTex} roughness={0.6} />
          </mesh>
          <mesh ref={globeRef} position={[0, 2.1, 0]}>
            <sphereGeometry args={[0.72, 20, 20]} />
            <meshStandardMaterial
              color="#47d9ff"
              emissive="#12b6ff"
              emissiveIntensity={1.6}
              wireframe
            />
          </mesh>
          <mesh position={[0, 2.1, 0]} rotation={[0.4, 0, 0]}>
            <torusGeometry args={[0.98, 0.03, 8, 32]} />
            <meshStandardMaterial color="#ffd56b" emissive="#ffb74d" emissiveIntensity={1.5} />
          </mesh>
        </group>

        {/* ANIMATED WORKSHOP ELVES */}
        <AnimatedElf position={[-1.4, 0.2, 0.8]} coatColor="#1f7a3e" phase={0} />
        <AnimatedElf position={[1.8, 0.2, 0.9]} coatColor="#b8232c" phase={1.7} />
        <AnimatedElf position={[3.2, 0.2, -1.8]} coatColor="#1b6b5c" phase={3.1} />
      </group>

      {/* SANTA'S SLEIGH & REINDEER OUTSIDE WORKSHOP */}
      <group position={[38, getTerrainHeight(38, 33), 33]} rotation={[0, -0.5, 0]}>
        {/* Ornate Sleigh Runners */}
        {[-0.95, 0.95].map((x, i) => (
          <mesh key={i} position={[x, 0.22, 0]} castShadow>
            <boxGeometry args={[0.12, 0.14, 4.2]} />
            <meshStandardMaterial color="#f5c542" metalness={0.85} roughness={0.2} />
          </mesh>
        ))}
        {/* Sleigh Crimson Body */}
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[2.0, 1.1, 3.2]} />
          <meshStandardMaterial color="#a11624" roughness={0.45} metalness={0.2} />
        </mesh>
        {/* Sleigh Backrest */}
        <mesh position={[0, 1.55, -1.45]} rotation={[-0.2, 0, 0]} castShadow>
          <boxGeometry args={[2.05, 1.0, 0.22]} />
          <meshStandardMaterial color="#c7952a" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Gift Sack & Presents */}
        <mesh position={[0, 1.55, -0.4]} castShadow>
          <sphereGeometry args={[0.78, 14, 14]} />
          <meshStandardMaterial color="#7b4b2a" roughness={0.9} />
        </mesh>
        <pointLight position={[0, 2.2, 0]} color="#ffd57a" intensity={2.4} distance={14} />

        {/* Animated Reindeer Team Harnessed Ahead */}
        <AnimatedReindeer position={[-0.85, 0, 4.1]} rotationY={0} phase={0} />
        <AnimatedReindeer position={[0.85, 0, 4.1]} rotationY={0} phase={1.1} />
        <AnimatedReindeer position={[0, 0, 6.4]} rotationY={0} rudolph phase={2.2} />
      </group>
    </group>
  );
}
