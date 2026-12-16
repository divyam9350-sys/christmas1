import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getStoneTexture } from '../graphics/proceduralTextures';
import { createPortalVortexMaterial } from '../graphics/shaders';
import { CASTLE_CENTER, getTerrainHeight } from './terrainMath';
import { useGameStore } from '../state/useGameStore';

export function ChristmasCastle() {
  const stoneTex = useMemo(() => getStoneTexture(4), []);
  const portalMat = useMemo(() => createPortalVortexMaterial('#78e7ff'), []);
  const castleGateOpen = useGameStore((s) => s.castleGateOpen);

  const leftGateRef = useRef<THREE.Mesh>(null);
  const rightGateRef = useRef<THREE.Mesh>(null);
  const castleY = getTerrainHeight(CASTLE_CENTER[0], CASTLE_CENTER[1]);

  useFrame((state, delta) => {
    portalMat.uniforms.uTime.value = state.clock.elapsedTime;
    const targetRot = castleGateOpen ? 1.25 : 0;
    if (leftGateRef.current) {
      leftGateRef.current.rotation.y = THREE.MathUtils.lerp(leftGateRef.current.rotation.y, -targetRot, delta * 3.5);
    }
    if (rightGateRef.current) {
      rightGateRef.current.rotation.y = THREE.MathUtils.lerp(rightGateRef.current.rotation.y, targetRot, delta * 3.5);
    }
  });

  return (
    <group position={[CASTLE_CENTER[0], castleY, CASTLE_CENTER[1]]}>
      {/* Castle Stone Courtyard Floor */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[12.5, 13.5, 0.25, 24]} />
        <meshStandardMaterial map={stoneTex} color="#8a96ab" roughness={0.85} />
      </mesh>

      {/* Four Corner Castle Towers */}
      {[
        [-8, -8, 12],
        [8, -8, 12],
        [-7.5, 6.5, 9.5],
        [7.5, 6.5, 9.5],
      ].map(([tx, tz, h], idx) => (
        <group key={idx} position={[tx, 0, tz]}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.1, 2.35, h, 14]} />
            <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
          </mesh>
          {/* Conical Roof Spire */}
          <mesh position={[0, h + 2.2, 0]} castShadow>
            <coneGeometry args={[2.55, 4.6, 14]} />
            <meshStandardMaterial color="#1d3c6e" roughness={0.55} />
          </mesh>
          {/* Snow Rim on Spire */}
          <mesh position={[0, h + 2.5, 0]}>
            <coneGeometry args={[2.2, 3.8, 14]} />
            <meshStandardMaterial color="#edf6ff" roughness={0.7} />
          </mesh>
          {/* Golden Spire Finial */}
          <mesh position={[0, h + 4.7, 0]}>
            <sphereGeometry args={[0.3, 10, 10]} />
            <meshStandardMaterial color="#ffd56b" emissive="#ffb838" emissiveIntensity={1.6} metalness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Back & Side Battlement Walls */}
      <mesh position={[0, 3.5, -8.5]} castShadow receiveShadow>
        <boxGeometry args={[16, 7, 1.8]} />
        <meshStandardMaterial map={stoneTex} color="#8b96ab" roughness={0.85} />
      </mesh>
      <mesh position={[-8.2, 3.2, -0.8]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 6.4, 14.5]} />
        <meshStandardMaterial map={stoneTex} color="#8b96ab" roughness={0.85} />
      </mesh>
      <mesh position={[8.2, 3.2, -0.8]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 6.4, 14.5]} />
        <meshStandardMaterial map={stoneTex} color="#8b96ab" roughness={0.85} />
      </mesh>

      {/* Grand Front Gatehouse Arch (facing South-West toward Village) */}
      <group position={[0, 0, 6.8]}>
        <mesh position={[-4.5, 3.2, 0]} castShadow>
          <boxGeometry args={[5.5, 6.4, 1.5]} />
          <meshStandardMaterial map={stoneTex} color="#8b96ab" roughness={0.85} />
        </mesh>
        <mesh position={[4.5, 3.2, 0]} castShadow>
          <boxGeometry args={[5.5, 6.4, 1.5]} />
          <meshStandardMaterial map={stoneTex} color="#8b96ab" roughness={0.85} />
        </mesh>
        <mesh position={[0, 5.8, 0]} castShadow>
          <boxGeometry args={[5.2, 1.8, 1.6]} />
          <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
        </mesh>
        {/* Torch Sconces */}
        {[-2.4, 2.4].map((x, i) => (
          <group key={i} position={[x, 3.4, 0.9]}>
            <mesh>
              <sphereGeometry args={[0.24, 10, 10]} />
              <meshStandardMaterial color="#ffd885" emissive="#ff9f38" emissiveIntensity={2.6} />
            </mesh>
            <pointLight color="#ffae4a" intensity={2.2} distance={14} decay={1.6} />
          </group>
        ))}

        {/* Swinging Castle Doors */}
        <mesh ref={leftGateRef} position={[-1.7, 2.2, 0]}>
          <boxGeometry args={[1.7, 4.4, 0.2]} />
          <meshStandardMaterial color="#4e301f" roughness={0.78} />
        </mesh>
        <mesh ref={rightGateRef} position={[1.7, 2.2, 0]}>
          <boxGeometry args={[1.7, 4.4, 0.2]} />
          <meshStandardMaterial color="#4e301f" roughness={0.78} />
        </mesh>
      </group>

      {/* MEMORY UNIVERSE PORTAL IN CASTLE COURTYARD */}
      <group position={[0, 0.2, -3.5]}>
        {/* Ornate Golden Portal Ring */}
        <mesh position={[0, 2.9, 0]}>
          <torusGeometry args={[2.5, 0.24, 16, 48]} />
          <meshStandardMaterial
            color="#ffd370"
            emissive="#ffb83b"
            emissiveIntensity={0.85}
            metalness={0.8}
            roughness={0.22}
          />
        </mesh>
        {/* Swirling Portal Energy Vortex */}
        <mesh position={[0, 2.9, 0]} material={portalMat}>
          <circleGeometry args={[2.38, 48]} />
        </mesh>
        <pointLight position={[0, 2.9, 1.2]} color="#7ce7ff" intensity={6} distance={20} decay={1.5} />
      </group>
    </group>
  );
}
