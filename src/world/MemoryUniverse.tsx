import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import { christmasConfig, type MemoryItemConfig } from '../config/christmasConfig';
import { createMemoryPlaceholderTexture } from '../graphics/proceduralTextures';
import { createPortalVortexMaterial } from '../graphics/shaders';
import { useGameStore } from '../state/useGameStore';
import { getMemoryFrameLayout, type MemoryFrameNode } from './memoryLayout';

function MemoryPhotoFrame({
  node,
  viewed,
  onSelect,
}: {
  node: MemoryFrameNode;
  viewed: boolean;
  onSelect: (m: MemoryItemConfig) => void;
}) {
  const placeholderTex = useMemo(() => createMemoryPlaceholderTexture(node.memory), [node.memory]);
  const [photoTex, setPhotoTex] = useState<THREE.Texture>(placeholderTex);
  const frameRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!node.memory.photoUrl) {
      setPhotoTex(placeholderTex);
      return;
    }
    const loader = new THREE.TextureLoader();
    let cancelled = false;
    loader.load(
      node.memory.photoUrl,
      (tex) => {
        if (!cancelled) {
          tex.colorSpace = THREE.SRGBColorSpace;
          setPhotoTex(tex);
        }
      },
      undefined,
      () => {
        if (!cancelled) setPhotoTex(placeholderTex);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [node.memory.photoUrl, placeholderTex]);

  return (
    <Float speed={1.5} rotationIntensity={0.04} floatIntensity={0.35}>
      <group
        ref={frameRef}
        position={node.position}
        rotation={[0, node.rotationY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.memory);
        }}
      >
        {/* Ornate Golden Illuminated Frame */}
        <mesh castShadow>
          <boxGeometry args={[3.9, 2.95, 0.16]} />
          <meshStandardMaterial
            color={viewed ? '#ffe49e' : '#d6a449'}
            emissive={node.accentColor}
            emissiveIntensity={viewed ? 0.5 : 0.25}
            metalness={0.78}
            roughness={0.22}
          />
        </mesh>
        {/* Photograph Canvas */}
        <mesh position={[0, 0, 0.095]}>
          <planeGeometry args={[3.5, 2.55]} />
          <meshStandardMaterial
            map={photoTex}
            emissive="#ffffff"
            emissiveMap={photoTex}
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
        {/* Back glow plate */}
        <mesh position={[0, 0, -0.095]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.5, 2.55]} />
          <meshStandardMaterial map={photoTex} emissive="#ffffff" emissiveMap={photoTex} emissiveIntensity={0.25} />
        </mesh>
        <pointLight position={[0, 0, 1.4]} color={node.accentColor} intensity={2.2} distance={10} decay={1.6} />
      </group>
    </Float>
  );
}

export function MemoryUniverse() {
  const viewedMemoryIds = useGameStore((s) => s.viewedMemoryIds);
  const openMemory = useGameStore((s) => s.openMemory);
  const phase = useGameStore((s) => s.phase);
  const portalMat = useMemo(() => createPortalVortexMaterial('#ffd57a'), []);

  const frames = useMemo(() => getMemoryFrameLayout(), []);

  useFrame((state) => {
    portalMat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      {/* Celestial Reflective Sapphire Sanctuary Floor */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <cylinderGeometry args={[37, 38, 0.2, 64]} />
        <meshPhysicalMaterial
          color="#101833"
          roughness={0.18}
          metalness={0.35}
          clearcoat={0.9}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Golden Constellation Rings */}
      {[8, 17, 27, 35].map((r, i) => (
        <mesh key={i} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.08, r + 0.08, 72]} />
          <meshBasicMaterial color="#ffd57d" transparent opacity={0.45} />
        </mesh>
      ))}

      {/* Central Starlight Fountain Pedestal */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[1.4, 2.0, 1.4, 16]} />
          <meshStandardMaterial color="#1d2b4f" metalness={0.4} roughness={0.3} />
        </mesh>
        <Float speed={2} floatIntensity={0.4}>
          <mesh position={[0, 2.4, 0]}>
            <octahedronGeometry args={[0.85, 0]} />
            <meshStandardMaterial color="#ffe49e" emissive="#ffc757" emissiveIntensity={2.2} />
          </mesh>
        </Float>
        <pointLight position={[0, 3.2, 0]} color="#ffd580" intensity={5} distance={26} />
      </group>

      {/* Return Portal back to Christmas Castle */}
      <group position={[0, 0.1, 14]}>
        <mesh position={[0, 2.6, 0]}>
          <torusGeometry args={[2.1, 0.18, 16, 42]} />
          <meshStandardMaterial color="#ffd57a" emissive="#ffb83b" emissiveIntensity={0.9} metalness={0.8} />
        </mesh>
        <mesh position={[0, 2.6, 0]} material={portalMat}>
          <circleGeometry args={[1.98, 42]} />
        </mesh>
        <pointLight position={[0, 2.6, 1.0]} color="#ffcf70" intensity={4.5} distance={16} />
        {phase === 'playing' && (
          <Html position={[0, 4.6, 0]} center zIndexRange={[5, 0]}>
            <div className="pill-badge" style={{ fontSize: 11, padding: '4px 10px' }}>
              Return to Christmas Castle
            </div>
          </Html>
        )}
      </group>

      {/* 6 Category Pavilions & Crystal Pillars */}
      {christmasConfig.memoryCategories.map((cat) => (
        <group key={cat.id} position={[cat.portalPosition[0], 0, cat.portalPosition[2]]}>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[6.2, 6.5, 0.15, 24]} />
            <meshStandardMaterial color="#192547" metalness={0.3} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.9, 6.2, 32]} />
            <meshBasicMaterial color={cat.accentColor} transparent opacity={0.7} />
          </mesh>
          {phase === 'playing' && (
            <Html position={[0, 4.6, 0]} center zIndexRange={[5, 0]}>
              <div className="pill-badge" style={{ fontSize: 11, padding: '4px 10px' }}>
                {cat.title}
              </div>
            </Html>
          )}
        </group>
      ))}

      {/* Interactive Floating Memory Frames */}
      {frames.map((node) => (
        <MemoryPhotoFrame
          key={node.memory.id}
          node={node}
          viewed={viewedMemoryIds.includes(node.memory.id)}
          onSelect={openMemory}
        />
      ))}
    </group>
  );
}
