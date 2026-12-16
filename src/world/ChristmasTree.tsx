import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ChristmasTreeProps {
  position: [number, number, number];
  scale?: number;
  lightIntensity?: number;
}

export function ChristmasTree({ position, scale = 1, lightIntensity = 5 }: ChristmasTreeProps) {
  const starRef = useRef<THREE.Group>(null);
  const lightsRef = useRef<THREE.Group>(null);

  const ornaments = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; color: string; isLight: boolean; phase: number }> = [];
    const palette = ['#ff4252', '#ffd15c', '#5ce1ff', '#ff7ae2', '#8bff85', '#ffffff'];
    const tiers = [
      { y: 2.2, r: 3.1, count: 18 },
      { y: 3.9, r: 2.5, count: 15 },
      { y: 5.5, r: 1.9, count: 12 },
      { y: 7.0, r: 1.35, count: 9 },
      { y: 8.3, r: 0.8, count: 6 },
    ];
    let idx = 0;
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const a = (i / tier.count) * Math.PI * 2 + tier.y * 0.4;
        const yOff = (i % 2 === 0 ? 0.18 : -0.18);
        items.push({
          pos: [Math.cos(a) * tier.r, tier.y + yOff, Math.sin(a) * tier.r],
          color: palette[idx % palette.length],
          isLight: i % 2 === 0,
          phase: idx * 0.7,
        });
        idx++;
      }
    }
    return items;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (starRef.current) {
      starRef.current.rotation.y = t * 0.8;
      starRef.current.scale.setScalar(1 + Math.sin(t * 2.5) * 0.08);
    }
    if (lightsRef.current) {
      lightsRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.emissiveIntensity !== undefined && ornaments[i]?.isLight) {
          mat.emissiveIntensity = 1.4 + Math.sin(t * 3.0 + ornaments[i].phase) * 0.9;
        }
      });
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.65, 2.4, 12]} />
        <meshStandardMaterial color="#422618" roughness={0.92} />
      </mesh>

      {/* Lush 5-Tier Evergreen Foliage */}
      {[
        { y: 2.6, r: 3.4, h: 3.2 },
        { y: 4.3, r: 2.75, h: 2.9 },
        { y: 5.9, r: 2.1, h: 2.5 },
        { y: 7.3, r: 1.5, h: 2.1 },
        { y: 8.5, r: 0.95, h: 1.6 },
      ].map((tier, idx) => (
        <group key={idx}>
          <mesh position={[0, tier.y, 0]} castShadow receiveShadow>
            <coneGeometry args={[tier.r, tier.h, 16]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#113a28' : '#164631'} roughness={0.84} />
          </mesh>
          {/* Snow dusting collar */}
          <mesh position={[0, tier.y + tier.h * 0.16, 0]}>
            <coneGeometry args={[tier.r * 0.72, tier.h * 0.45, 16]} />
            <meshStandardMaterial color="#e8f3ff" roughness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Ornaments & Twinkling Fairy Lights */}
      <group ref={lightsRef}>
        {ornaments.map((o, i) => (
          <mesh key={i} position={o.pos}>
            <sphereGeometry args={[o.isLight ? 0.1 : 0.16, 12, 12]} />
            {o.isLight ? (
              <meshStandardMaterial
                color={o.color}
                emissive={o.color}
                emissiveIntensity={2.0}
                roughness={0.2}
              />
            ) : (
              <meshStandardMaterial
                color={o.color}
                metalness={0.75}
                roughness={0.18}
                emissive={o.color}
                emissiveIntensity={0.25}
              />
            )}
          </mesh>
        ))}
      </group>

      {/* Glowing Golden Star Topper */}
      <group ref={starRef} position={[0, 9.7, 0]}>
        <mesh>
          <octahedronGeometry args={[0.58, 0]} />
          <meshStandardMaterial
            color="#ffe580"
            emissive="#ffca45"
            emissiveIntensity={2.8}
            metalness={0.4}
            roughness={0.2}
          />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial
            color="#fff6c9"
            emissive="#ffe28a"
            emissiveIntensity={2.4}
          />
        </mesh>
      </group>

      {/* Warm Tree Illumination */}
      <pointLight position={[0, 5.5, 0]} color="#ffd584" intensity={lightIntensity} distance={28} decay={1.5} />
      <pointLight position={[0, 9.9, 0]} color="#ffe99c" intensity={lightIntensity * 0.7} distance={20} decay={1.5} />

      {/* Festive Gift Boxes Under the Tree */}
      {[
        { pos: [1.8, 0.35, 1.3], size: [0.8, 0.7, 0.8], box: '#c62828', ribbon: '#ffd54f' },
        { pos: [-1.9, 0.3, 1.1], size: [0.9, 0.6, 0.7], box: '#1565c0', ribbon: '#ffffff' },
        { pos: [1.1, 0.4, -1.7], size: [0.75, 0.8, 0.75], box: '#2e7d32', ribbon: '#ffca28' },
        { pos: [-1.4, 0.28, -1.5], size: [0.7, 0.56, 0.9], box: '#7b1fa2', ribbon: '#ffd54f' },
      ].map((g, i) => (
        <group key={i} position={g.pos as [number, number, number]} rotation={[0, i * 0.6, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={g.size as [number, number, number]} />
            <meshStandardMaterial color={g.box} roughness={0.45} />
          </mesh>
          <mesh>
            <boxGeometry args={[g.size[0] + 0.04, g.size[1] + 0.04, 0.12]} />
            <meshStandardMaterial color={g.ribbon} metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.12, g.size[1] + 0.04, g.size[2] + 0.04]} />
            <meshStandardMaterial color={g.ribbon} metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
