import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { christmasConfig, type QuestDiscoveryConfig } from '../config/christmasConfig';
import { getWalkableHeight } from './terrainMath';
import { useGameStore } from '../state/useGameStore';

function QuestBeacon({
  quest,
  collected,
}: {
  quest: QuestDiscoveryConfig;
  collected: boolean;
}) {
  const beamRef = useRef<THREE.Mesh>(null);
  const y = getWalkableHeight(quest.position[0], quest.position[2]);

  useFrame((state) => {
    if (beamRef.current) {
      beamRef.current.rotation.y = state.clock.elapsedTime * 1.2;
    }
  });

  if (collected || quest.type === 'gift') return null;

  const colors: Record<QuestDiscoveryConfig['type'], string> = {
    letter: '#ffd573',
    key: '#6beeff',
    ornament: '#ff7aa8',
    clue: '#8effa4',
    message: '#b99cff',
    gift: '#ffe885',
  };
  const col = colors[quest.type];

  return (
    <group position={[quest.position[0], y, quest.position[2]]}>
      {/* Vertical Guiding Light Pillar */}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[0.12, 0.35, 12, 12, 1, true]} />
        <meshBasicMaterial color={col} transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      <Float speed={2.5} floatIntensity={0.45}>
        <mesh ref={beamRef} position={[0, 1.35, 0]}>
          {quest.type === 'letter' || quest.type === 'message' ? (
            <boxGeometry args={[0.62, 0.44, 0.1]} />
          ) : quest.type === 'key' ? (
            <torusGeometry args={[0.32, 0.08, 10, 20]} />
          ) : (
            <octahedronGeometry args={[0.42, 0]} />
          )}
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={2.1}
            metalness={0.5}
            roughness={0.2}
          />
        </mesh>
      </Float>

      <pointLight position={[0, 1.5, 0]} color={col} intensity={3.2} distance={12} decay={1.6} />
    </group>
  );
}

export function QuestCollectibles() {
  const collectedQuestIds = useGameStore((s) => s.collectedQuestIds);

  return (
    <group>
      {christmasConfig.quests.map((q) => (
        <QuestBeacon
          key={q.id}
          quest={q}
          collected={collectedQuestIds.includes(q.id)}
        />
      ))}
    </group>
  );
}
