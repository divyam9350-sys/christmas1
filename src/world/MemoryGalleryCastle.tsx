import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { MemoryRecord } from '../data/contentTypes';
import { getStoneTexture, getWoodTexture } from '../graphics/proceduralTextures';
import { useGameStore } from '../state/useGameStore';
import { MEMORY_CASTLE_CENTER, getTerrainHeight } from './terrainMath';
import { WorldModel } from './WorldModel';

function createWallPlaceholderTexture(index: number, title?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 192);
    grad.addColorStop(0, '#142244');
    grad.addColorStop(1, '#44162c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = 'rgba(255, 218, 136, 0.7)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 172);

    ctx.fillStyle = '#ffe5a3';
    ctx.font = 'bold 28px serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', 128, 86);

    ctx.fillStyle = 'rgba(255, 240, 210, 0.92)';
    ctx.font = '600 14px sans-serif';
    ctx.fillText(title ? title.slice(0, 24) : `Photo Frame ${index + 1}`, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface WallFrameSlot {
  index: number;
  position: [number, number, number];
  rotationY: number;
}

// 12 museum-style wall slots inside the Memory Castle interior (-94.. -76, -100.. -81)
export const CASTLE_WALL_SLOTS: WallFrameSlot[] = [
  // Left wall (facing +X)
  { index: 0, position: [-94.1, 2.7, -85.0], rotationY: Math.PI / 2 },
  { index: 1, position: [-94.1, 2.7, -89.2], rotationY: Math.PI / 2 },
  { index: 2, position: [-94.1, 2.7, -93.4], rotationY: Math.PI / 2 },
  { index: 3, position: [-94.1, 2.7, -97.4], rotationY: Math.PI / 2 },
  // Back wall (facing +Z)
  { index: 4, position: [-91.0, 2.7, -99.5], rotationY: 0 },
  { index: 5, position: [-87.0, 2.7, -99.5], rotationY: 0 },
  { index: 6, position: [-83.0, 2.7, -99.5], rotationY: 0 },
  { index: 7, position: [-79.0, 2.7, -99.5], rotationY: 0 },
  // Right wall (facing -X)
  { index: 8, position: [-75.9, 2.7, -97.4], rotationY: -Math.PI / 2 },
  { index: 9, position: [-75.9, 2.7, -93.4], rotationY: -Math.PI / 2 },
  { index: 10, position: [-75.9, 2.7, -89.2], rotationY: -Math.PI / 2 },
  { index: 11, position: [-75.9, 2.7, -85.0], rotationY: -Math.PI / 2 },
];

function WallMemoryFrame({
  slot,
  memory,
  floorY,
  onSelect,
}: {
  slot: WallFrameSlot;
  memory?: MemoryRecord;
  floorY: number;
  onSelect: () => void;
}) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const fallbackTex = useMemo(
    () => createWallPlaceholderTexture(slot.index, memory?.title),
    [slot.index, memory?.title],
  );

  useEffect(() => {
    const url = memory?.imageUrl?.trim();
    if (!url) {
      setTexture(null);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTexture(loaded);
      },
      undefined,
      () => {
        if (!cancelled) setTexture(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [memory?.imageUrl]);

  const activeMap = texture ?? fallbackTex;

  return (
    <group
      position={[slot.position[0], floorY + slot.position[1], slot.position[2]]}
      rotation={[0, slot.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Ornate Gilded Wall Frame */}
      <mesh castShadow>
        <boxGeometry args={[2.55, 1.9, 0.14]} />
        <meshStandardMaterial
          color="#d9a84e"
          metalness={0.72}
          roughness={0.28}
          emissive="#ffb84d"
          emissiveIntensity={0.18}
        />
      </mesh>
      {/* Velvet Matting */}
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[2.32, 1.68, 0.04]} />
        <meshStandardMaterial color="#3c1121" roughness={0.85} />
      </mesh>
      {/* Photo Surface */}
      <mesh position={[0, 0, 0.095]}>
        <planeGeometry args={[2.12, 1.48]} />
        <meshBasicMaterial map={activeMap} />
      </mesh>
      {/* Warm Brass Gallery Light Bar Above Frame */}
      <mesh position={[0, 1.06, 0.24]}>
        <boxGeometry args={[0.9, 0.08, 0.12]} />
        <meshStandardMaterial color="#ffe5a0" emissive="#ffc95e" emissiveIntensity={2.1} />
      </mesh>
    </group>
  );
}

/**
 * Enterable Memory Gallery Castle at (-85, -90) replacing outdoor photo stands.
 * Walk straight through the wide open South archway (-85, -80) to explore her framed photos on the walls.
 */
export function MemoryGalleryCastle() {
  const stoneTex = useMemo(() => getStoneTexture(5), []);
  const woodTex = useMemo(() => getWoodTexture('#55321e', 2, 3), []);

  const memories = useGameStore((s) => s.memories);
  const openGallery = useGameStore((s) => s.openGallery);

  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);

  const floorY = getTerrainHeight(MEMORY_CASTLE_CENTER[0], MEMORY_CASTLE_CENTER[1]);
  const wallH = 7.4;

  // Automatically swing open double castle doors when Priiiii approaches or is inside
  useFrame((_, delta) => {
    const [px, , pz] = useGameStore.getState().playerPosition;
    const distToGate = Math.hypot(px - -85, pz - -80.4);
    const inside = px >= -95.4 && px <= -74.6 && pz >= -100.8 && pz <= -79.5;
    const shouldOpen = distToGate < 9.5 || inside;
    const targetRot = shouldOpen ? 1.45 : 0;

    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        leftDoorRef.current.rotation.y,
        -targetRot,
        Math.min(1, delta * 4.2),
      );
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        rightDoorRef.current.rotation.y,
        targetRot,
        Math.min(1, delta * 4.2),
      );
    }
  });

  const frameCount = Math.max(8, Math.min(12, memories.length || 12));

  return (
    <group name="MemoryGalleryCastle">
      {/* Castle Interior Polished Stone Floor & Crimson Royal Runner */}
      <mesh position={[-85, floorY + 0.03, -90.5]} receiveShadow>
        <boxGeometry args={[20.8, 0.08, 21.0]} />
        <meshStandardMaterial map={stoneTex} color="#4e586e" roughness={0.62} />
      </mesh>
      <mesh position={[-85, floorY + 0.075, -89.5]} receiveShadow>
        <boxGeometry args={[4.2, 0.02, 18.8]} />
        <meshStandardMaterial color="#8f182d" roughness={0.86} />
      </mesh>

      {/* Vaulted Castle Roof Ceiling (open slightly high so interior feels grand) */}
      <mesh position={[-85, floorY + wallH + 0.35, -90.5]} castShadow>
        <boxGeometry args={[22.2, 0.7, 22.4]} />
        <meshStandardMaterial color="#27324b" roughness={0.78} />
      </mesh>

      {/* Warm Interior Chandelier Glow (1 pointLight lighting all wall photos cleanly) */}
      <group position={[-85, floorY + 5.8, -90.5]}>
        <mesh>
          <torusGeometry args={[1.6, 0.08, 10, 28]} />
          <meshStandardMaterial color="#f5cd73" metalness={0.82} roughness={0.2} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.6, 0.24, Math.sin(a) * 1.6]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color="#fff0ba" emissive="#ffc45c" emissiveIntensity={2.8} />
            </mesh>
          );
        })}
        <pointLight color="#ffd28a" intensity={4.8} distance={26} decay={1.4} />
      </group>

      {/* Exterior & Interior Stone Walls matching STATIC_BOX_COLLIDERS */}
      {/* Back Wall (-100.5) */}
      <mesh position={[-85, floorY + wallH / 2, -100.5]} castShadow receiveShadow>
        <boxGeometry args={[21.6, wallH, 1.4]} />
        <meshStandardMaterial map={stoneTex} color="#8c97ab" roughness={0.82} />
      </mesh>
      {/* Left Wall (-95.1) */}
      <mesh position={[-95.1, floorY + wallH / 2, -90.5]} castShadow receiveShadow>
        <boxGeometry args={[1.4, wallH, 21.4]} />
        <meshStandardMaterial map={stoneTex} color="#8c97ab" roughness={0.82} />
      </mesh>
      {/* Right Wall (-74.9) */}
      <mesh position={[-74.9, floorY + wallH / 2, -90.5]} castShadow receiveShadow>
        <boxGeometry args={[1.4, wallH, 21.4]} />
        <meshStandardMaterial map={stoneTex} color="#8c97ab" roughness={0.82} />
      </mesh>
      {/* Front-Left Wall (-95.8..-87.4, z=-80.5) */}
      <mesh position={[-91.6, floorY + wallH / 2, -80.5]} castShadow receiveShadow>
        <boxGeometry args={[8.4, wallH, 1.4]} />
        <meshStandardMaterial map={stoneTex} color="#8c97ab" roughness={0.82} />
      </mesh>
      {/* Front-Right Wall (-82.6..-74.2, z=-80.5) */}
      <mesh position={[-78.4, floorY + wallH / 2, -80.5]} castShadow receiveShadow>
        <boxGeometry args={[8.4, wallH, 1.4]} />
        <meshStandardMaterial map={stoneTex} color="#8c97ab" roughness={0.82} />
      </mesh>
      {/* Arch Header Lintel above 4.8m Entrance Doorway */}
      <mesh position={[-85, floorY + 6.1, -80.5]} castShadow>
        <boxGeometry args={[5.4, 2.6, 1.5]} />
        <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.8} />
      </mesh>

      {/* Swinging Double Castle Doors at (-85, -80.5) */}
      <group position={[-87.3, floorY, -80.5]} ref={leftDoorRef}>
        <mesh position={[1.1, 2.4, 0]} castShadow>
          <boxGeometry args={[2.2, 4.8, 0.22]} />
          <meshStandardMaterial map={woodTex} roughness={0.75} />
        </mesh>
      </group>
      <group position={[-82.7, floorY, -80.5]} ref={rightDoorRef}>
        <mesh position={[-1.1, 2.4, 0]} castShadow>
          <boxGeometry args={[2.2, 4.8, 0.22]} />
          <meshStandardMaterial map={woodTex} roughness={0.75} />
        </mesh>
      </group>

      {/* 4 Royal Corner Turrets with Snow-Dusted Conical Roofs */}
      {[
        [-95.2, -100.6],
        [-74.8, -100.6],
        [-95.2, -80.4],
        [-74.8, -80.4],
      ].map(([tx, tz], idx) => (
        <group key={idx} position={[tx, floorY, tz]}>
          <mesh position={[0, 4.8, 0]} castShadow>
            <cylinderGeometry args={[1.65, 1.9, 9.6, 12]} />
            <meshStandardMaterial map={stoneTex} color="#98a3b8" roughness={0.82} />
          </mesh>
          <mesh position={[0, 11.4, 0]} castShadow>
            <coneGeometry args={[2.15, 4.0, 12]} />
            <meshStandardMaterial color="#1d3c6e" roughness={0.55} />
          </mesh>
          <mesh position={[0, 11.8, 0]}>
            <coneGeometry args={[1.75, 3.2, 12]} />
            <meshStandardMaterial color="#ecf5ff" roughness={0.7} />
          </mesh>
          <mesh position={[0, 13.6, 0]}>
            <sphereGeometry args={[0.28, 10, 10]} />
            <meshStandardMaterial color="#ffd56b" emissive="#ffb838" emissiveIntensity={2.0} />
          </mesh>
        </group>
      ))}

      {/* Entrance Torch Lanterns */}
      {[-87.8, -82.2].map((lx, i) => (
        <mesh key={i} position={[lx, floorY + 3.4, -79.4]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial color="#ffe8a3" emissive="#ffc04d" emissiveIntensity={2.8} />
        </mesh>
      ))}

      {/* Cozy Interior Fireplace & Holiday Props */}
      <WorldModel
        src="/world/props/christmas-fireplace.glb"
        position={[-85, floorY + 0.08, -98.8]}
        targetHeight={1.85}
      />
      <WorldModel
        src="/world/props/advent-candle-wreath.glb"
        position={[-85, floorY + 5.1, -79.6]}
        rotation={[Math.PI / 2, 0, 0]}
        targetFootprint={1.5}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Mid/SM_RockingChair_Realistic_Mid.glb"
        position={[-81.8, floorY + 0.06, -96.5]}
        rotation={[0, -0.7, 0]}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Mid/SM_Campfire_Assembled_Realistic_Mid.glb"
        position={[-85, floorY + 0.04, -71.5]}
        scale={0.95}
      />

      {/* Framed Photos Hanging on Castle Interior Walls */}
      {CASTLE_WALL_SLOTS.slice(0, frameCount).map((slot) => (
        <WallMemoryFrame
          key={slot.index}
          slot={slot}
          memory={memories[slot.index]}
          floorY={floorY}
          onSelect={() => openGallery(slot.index)}
        />
      ))}

      <Sparkles
        count={30}
        scale={[16, 4, 16]}
        position={[-85, floorY + 2.8, -90]}
        size={2.4}
        speed={0.25}
        color="#ffe29a"
      />
    </group>
  );
}
