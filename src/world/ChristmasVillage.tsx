import { useMemo } from 'react';
import * as THREE from 'three';
import { getStoneTexture, getWoodTexture } from '../graphics/proceduralTextures';
import { CAVE_CENTER, getTerrainHeight } from './terrainMath';
import { ChristmasTree } from './ChristmasTree';

interface CottageProps {
  position: [number, number, number];
  rotationY?: number;
  wallColor?: string;
  roofColor?: string;
  scale?: number;
}

function CozyCottage({
  position,
  rotationY = 0,
  wallColor = '#e6d7c3',
  roofColor = '#7c2424',
  scale = 1,
}: CottageProps) {
  const woodTex = useMemo(() => getWoodTexture('#543420', 2, 2), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Stone Foundation */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.7, 5.6]} />
        <meshStandardMaterial color="#676e7a" roughness={0.9} />
      </mesh>
      {/* Main Timber/Plaster Walls */}
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.0, 3.0, 5.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>
      {/* Corner Timber Beams */}
      {[
        [-2.95, -2.55],
        [2.95, -2.55],
        [-2.95, 2.55],
        [2.95, 2.55],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 2.2, bz]} castShadow>
          <boxGeometry args={[0.28, 3.1, 0.28]} />
          <meshStandardMaterial map={woodTex} roughness={0.85} />
        </mesh>
      ))}
      {/* Steep Alpine Pitched Roof */}
      <mesh position={[0, 4.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[4.95, 2.8, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} />
      </mesh>
      {/* Snow Cap on Roof */}
      <mesh position={[0, 4.92, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.75, 2.55, 4]} />
        <meshStandardMaterial color="#edf6ff" roughness={0.65} />
      </mesh>
      {/* Chimney */}
      <mesh position={[1.7, 5.1, -1.2]} castShadow>
        <boxGeometry args={[0.75, 2.2, 0.75]} />
        <meshStandardMaterial color="#7a4c45" roughness={0.9} />
      </mesh>
      {/* Front Wooden Door */}
      <mesh position={[0, 1.4, 2.63]}>
        <boxGeometry args={[1.15, 2.1, 0.12]} />
        <meshStandardMaterial map={woodTex} roughness={0.75} />
      </mesh>
      {/* Festive Wreath on Door */}
      <mesh position={[0, 1.78, 2.72]}>
        <torusGeometry args={[0.28, 0.08, 8, 18]} />
        <meshStandardMaterial color="#1f6336" roughness={0.7} />
      </mesh>
      {/* Glowing Warm Windows */}
      {[
        [-1.7, 2.1, 2.63, 0],
        [1.7, 2.1, 2.63, 0],
        [-3.03, 2.1, 0, Math.PI / 2],
        [3.03, 2.1, 0, Math.PI / 2],
      ].map(([wx, wy, wz, ry], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[0, ry, 0]}>
          <planeGeometry args={[1.05, 1.1]} />
          <meshStandardMaterial
            color="#ffdf9e"
            emissive="#ffae42"
            emissiveIntensity={1.65}
            roughness={0.2}
          />
        </mesh>
      ))}
      {/* Warm Porch Lantern */}
      <mesh position={[0.9, 2.3, 2.95]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color="#ffe599" emissive="#ffb74d" emissiveIntensity={2.5} />
      </mesh>
      <pointLight position={[0, 2.4, 3.8]} color="#ffbd66" intensity={2.2} distance={13} decay={1.7} />
    </group>
  );
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.13, 3.8, 10]} />
        <meshStandardMaterial color="#232933" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 3.95, 0]}>
        <sphereGeometry args={[0.25, 14, 14]} />
        <meshStandardMaterial color="#ffe8a3" emissive="#ffc45c" emissiveIntensity={3.1} />
      </mesh>
      {/* Volumetric Light Cone */}
      <mesh position={[0, 2.1, 0]}>
        <coneGeometry args={[1.65, 3.7, 18, 1, true]} />
        <meshBasicMaterial
          color="#ffd17a"
          transparent
          opacity={0.075}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[0, 4.24, 0]}>
        <coneGeometry args={[0.34, 0.25, 8]} />
        <meshStandardMaterial color="#20252e" metalness={0.7} roughness={0.35} />
      </mesh>
      <pointLight position={[0, 3.85, 0]} color="#ffc973" intensity={2.3} distance={15} decay={1.6} />
    </group>
  );
}

function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <sphereGeometry args={[0.58, 16, 16]} />
        <meshStandardMaterial color="#f2f7ff" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.42, 16, 16]} />
        <meshStandardMaterial color="#f2f7ff" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.9, 0]} castShadow>
        <sphereGeometry args={[0.29, 16, 16]} />
        <meshStandardMaterial color="#f2f7ff" roughness={0.65} />
      </mesh>
      {/* Carrot nose */}
      <mesh position={[0, 1.9, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.05, 0.24, 8]} />
        <meshStandardMaterial color="#f57c00" roughness={0.6} />
      </mesh>
      {/* Scarf */}
      <mesh position={[0, 1.63, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.07, 8, 16]} />
        <meshStandardMaterial color="#c62828" roughness={0.7} />
      </mesh>
      {/* Top Hat */}
      <mesh position={[0, 2.18, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.05, 14]} />
        <meshStandardMaterial color="#1d1f24" roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.38, 0]}>
        <cylinderGeometry args={[0.21, 0.23, 0.4, 14]} />
        <meshStandardMaterial color="#1d1f24" roughness={0.5} />
      </mesh>
    </group>
  );
}

export function ChristmasVillage() {
  const stoneTex = useMemo(() => getStoneTexture(3), []);
  const caveY = getTerrainHeight(CAVE_CENTER[0], CAVE_CENTER[1]);

  const lampposts: Array<[number, number, number]> = useMemo(() => {
    const coords: Array<[number, number]> = [
      [-6, 8],
      [6, 8],
      [-7, -7],
      [7, -7],
      [-14, -10],
      [-28, -21],
      [15, -12],
      [29, -24],
      [16, 8],
      [32, 16],
      [-10, 16],
      [0, 28],
      [-7, 41],
      [7, 51],
      [-3, 61],
    ];
    return coords.map(([x, z]) => [x, getTerrainHeight(x, z), z]);
  }, []);

  return (
    <group>
      {/* Giant Village Square Christmas Tree */}
      <ChristmasTree position={[0, getTerrainHeight(0, 0), 0]} scale={1.15} lightIntensity={7} />

      {/* Village Cottages & Festive Bakery */}
      <CozyCottage position={[-14.5, getTerrainHeight(-14.5, -10.5), -10.5]} rotationY={0.65} wallColor="#efe2cf" roofColor="#8b2626" />
      <CozyCottage position={[14.5, getTerrainHeight(14.5, -10.5), -10.5]} rotationY={-0.65} wallColor="#dfd3c3" roofColor="#20523c" />
      <CozyCottage position={[-15.5, getTerrainHeight(-15.5, 7.5), 7.5]} rotationY={2.2} wallColor="#eadbc8" roofColor="#73242e" />
      <CozyCottage position={[15.5, getTerrainHeight(15.5, 8.5), 8.5]} rotationY={-2.1} wallColor="#e4d8ca" roofColor="#244769" />
      <CozyCottage position={[0, getTerrainHeight(0, -16), -16]} rotationY={0} wallColor="#f3e5d0" roofColor="#9e2a2b" scale={1.12} />

      {/* Friendly Snowmen */}
      <Snowman position={[-6.5, getTerrainHeight(-6.5, 4.5), 4.5]} />
      <Snowman position={[7.2, getTerrainHeight(7.2, -3.5), -3.5]} />

      {/* Illuminated Street Lampposts along Village & Summit Trail */}
      {lampposts.map((pos, idx) => (
        <StreetLamp key={idx} position={pos} />
      ))}

      {/* HIDDEN CRYSTAL ICE CAVE (-46, y, -34) */}
      <group position={[CAVE_CENTER[0], caveY, CAVE_CENTER[1]]} rotation={[0, 0.72, 0]}>
        {/* Cave Rock Archway */}
        {[
          [-4.2, 2.2, 0, 1.8, 4.8, 2.8],
          [4.2, 2.2, 0, 1.8, 4.8, 2.8],
          [0, 4.9, -0.6, 5.2, 2.2, 3.6],
          [-2.8, 2.6, -3.5, 2.8, 5.2, 3.2],
          [2.8, 2.6, -3.5, 2.8, 5.2, 3.2],
          [0, 2.8, -5.2, 5.6, 5.6, 2.2],
        ].map(([x, y, z, sx, sy, sz], i) => (
          <mesh key={i} position={[x, y, z]} scale={[sx, sy, sz]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial map={stoneTex} color="#7693b8" roughness={0.75} metalness={0.12} />
          </mesh>
        ))}
        {/* Glowing Sapphire & Cyan Ice Crystals */}
        {[
          [-2.4, 1.1, -1.5, 0.25, 1.4],
          [2.2, 1.2, -1.8, -0.22, 1.6],
          [-1.2, 1.5, -3.3, 0.12, 1.9],
          [1.4, 1.4, -3.2, -0.15, 1.7],
          [0, 1.8, -3.8, 0.05, 2.2],
        ].map(([x, y, z, rz, h], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0.1, i * 0.8, rz]}>
            <octahedronGeometry args={[0.55 * h * 0.65, 0]} />
            <meshStandardMaterial
              color="#7cf3ff"
              emissive="#1ad1ff"
              emissiveIntensity={1.9}
              roughness={0.12}
              metalness={0.25}
              transparent
              opacity={0.9}
            />
          </mesh>
        ))}
        <pointLight position={[0, 2.6, -2.2]} color="#4de8ff" intensity={5.5} distance={20} decay={1.6} />
      </group>
    </group>
  );
}
