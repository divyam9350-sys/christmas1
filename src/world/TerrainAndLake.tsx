import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Clone, useGLTF } from '@react-three/drei';
import {
  getIceTextures,
  getSnowTextures,
  getStoneTexture,
  getWoodTexture,
} from '../graphics/proceduralTextures';
import {
  CASTLE_CENTER,
  CAVE_CENTER,
  ICE_LEVEL,
  LAKE_CENTER,
  SUMMIT_CENTER,
  WORKSHOP_CENTER,
  distToSegment2D,
  getPathFactor,
  getTerrainHeight,
} from './terrainMath';

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  phase: number;
  variant: 0 | 1;
}

export function TerrainAndLake() {
  const snowTex = useMemo(() => getSnowTextures(26), []);
  const iceTex = useMemo(() => getIceTextures(5), []);
  const woodTex = useMemo(() => getWoodTexture('#5c3924', 2, 4), []);
  const stoneTex = useMemo(() => getStoneTexture(3), []);
  const spruceLarge = useGLTF('/world/north-atlantic/GLB/Low/SM_Spruce_L_Realistic_Low.glb');
  const spruceMedium = useGLTF('/world/north-atlantic/GLB/Low/SM_Spruce_M_Realistic_Low.glb');

  // Build heightfield terrain geometry with vertex coloring for snow, cobblestone trails, and granite ridges
  const terrainGeo = useMemo(() => {
    const size = 224;
    const segs = 160;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const snowCol = new THREE.Color('#ebf4ff');
    const pathCol = new THREE.Color('#b6a999');
    const rockCol = new THREE.Color('#5a677d');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);
      const path = getPathFactor(x, z);

      tmp.copy(snowCol);
      // Exposed alpine rock on steep cliffs / high ridges
      const slopeRock = THREE.MathUtils.smoothstep(0.76 - ny, 0.0, 0.25);
      const altRock = THREE.MathUtils.smoothstep(y, 15, 32) * 0.55;
      tmp.lerp(rockCol, Math.min(0.92, slopeRock + altRock));

      // Warm cleared cobblestone snow path
      if (path > 0.02 && y > ICE_LEVEL) {
        tmp.lerp(pathCol, path * 0.72);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  // Pine tree placements outside roads, buildings, lake, and summit plateau
  const pineTrees = useMemo<TreePlacement[]>(() => {
    const list: TreePlacement[] = [];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let attempt = 0; attempt < 900 && list.length < 185; attempt++) {
      const angle = rand() * Math.PI * 2;
      const radius = 21 + rand() * 64;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      if (getPathFactor(x, z) > 0.16) continue;
      if (Math.hypot(x - LAKE_CENTER[0], z - LAKE_CENTER[1]) < 18.5) continue;
      if (Math.hypot(x - CASTLE_CENTER[0], z - CASTLE_CENTER[1]) < 17) continue;
      if (Math.hypot(x - CAVE_CENTER[0], z - CAVE_CENTER[1]) < 13.5) continue;
      if (Math.hypot(x - WORKSHOP_CENTER[0], z - WORKSHOP_CENTER[1]) < 18) continue;
      if (Math.hypot(x - 41, z - 41) < 12) continue;
      if (Math.hypot(x - SUMMIT_CENTER[0], z - SUMMIT_CENTER[1]) < 14) continue;
      // Keep the realistic North Atlantic cabin clearing unobstructed.
      if (Math.hypot(x + 68, z + 28) < 15) continue;
      // Avoid bridge corridor
      if (distToSegment2D(x, z, -14, 22, -25, 32).dist < 5) continue;

      const y = getTerrainHeight(x, z);
      if (y < 0 || y > 17) continue;

      list.push({
        x,
        y,
        z,
        scale: 0.78 + rand() * 0.78,
        rotY: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
        variant: rand() > 0.42 ? 0 : 1,
      });
    }
    return list;
  }, []);

  const treesGroupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!treesGroupRef.current) return;
    const t = state.clock.elapsedTime;
    const children = treesGroupRef.current.children;
    for (let i = 0; i < children.length; i++) {
      const phase = pineTrees[i]?.phase ?? 0;
      children[i].rotation.z = Math.sin(t * 0.9 + phase) * 0.018;
      children[i].rotation.x = Math.cos(t * 0.7 + phase) * 0.012;
    }
  });

  // Arched bridge plank positions from (-14, 22) to (-25, 32)
  const bridgePlanks = useMemo(() => {
    const planks: Array<{ pos: [number, number, number]; rotY: number; rotX: number }> = [];
    const ax = -14;
    const az = 22;
    const bx = -25;
    const bz = 32;
    const yaw = Math.atan2(bx - ax, bz - az);
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const y = 0.25 + Math.sin(t * Math.PI) * 1.45;
      const slope = Math.cos(t * Math.PI) * 0.28;
      planks.push({ pos: [x, y, z], rotY: yaw, rotX: -slope });
    }
    return planks;
  }, []);

  return (
    <group>
      {/* Main Displaced Snowy Terrain with Ice-Crystal Sheen */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshPhysicalMaterial
          map={snowTex.map}
          normalMap={snowTex.normalMap}
          normalScale={new THREE.Vector2(0.65, 0.65)}
          roughnessMap={snowTex.roughnessMap}
          roughness={0.68}
          metalness={0.04}
          clearcoat={0.22}
          clearcoatRoughness={0.38}
          sheen={0.55}
          sheenRoughness={0.6}
          sheenColor="#c9e4ff"
          vertexColors
        />
      </mesh>

      {/* Frozen Starlight Lake */}
      <mesh position={[LAKE_CENTER[0], ICE_LEVEL, LAKE_CENTER[1]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[17.5, 48]} />
        <meshPhysicalMaterial
          map={iceTex.map}
          normalMap={iceTex.normalMap}
          normalScale={new THREE.Vector2(0.35, 0.35)}
          roughness={0.14}
          metalness={0.08}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
          reflectivity={0.9}
          color="#a8dcff"
        />
      </mesh>

      {/* Subtle Frozen Lake Rim Glow */}
      <pointLight position={[LAKE_CENTER[0], 2.2, LAKE_CENTER[1]]} color="#7fd8ff" intensity={2.5} distance={26} />

      {/* Arched Wooden & Stone Bridge */}
      <group>
        {bridgePlanks.map((p, idx) => (
          <group key={idx} position={p.pos} rotation={[0, p.rotY, 0]}>
            <mesh rotation={[p.rotX, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.3, 0.22, 0.85]} />
              <meshStandardMaterial map={woodTex} roughness={0.82} />
            </mesh>
            {/* Bridge side posts */}
            {idx % 3 === 0 && (
              <>
                <mesh position={[-1.55, 0.65, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.11, 1.3, 8]} />
                  <meshStandardMaterial map={woodTex} roughness={0.85} />
                </mesh>
                <mesh position={[1.55, 0.65, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.11, 1.3, 8]} />
                  <meshStandardMaterial map={woodTex} roughness={0.85} />
                </mesh>
                {(idx === 0 || idx === 9 || idx === 18) && (
                  <>
                    <mesh position={[-1.55, 1.42, 0]}>
                      <sphereGeometry args={[0.16, 12, 12]} />
                      <meshStandardMaterial color="#ffd580" emissive="#ffb74d" emissiveIntensity={2.2} />
                    </mesh>
                    <mesh position={[1.55, 1.42, 0]}>
                      <sphereGeometry args={[0.16, 12, 12]} />
                      <meshStandardMaterial color="#ffd580" emissive="#ffb74d" emissiveIntensity={2.2} />
                    </mesh>
                  </>
                )}
              </>
            )}
          </group>
        ))}
        {/* Bridge stone abutments */}
        <mesh position={[-13.8, 0.1, 21.8]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.2, 2.2]} />
          <meshStandardMaterial map={stoneTex} roughness={0.9} />
        </mesh>
        <mesh position={[-25.2, 0.1, 32.2]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.2, 2.2]} />
          <meshStandardMaterial map={stoneTex} roughness={0.9} />
        </mesh>
      </group>

      {/* Snow-Laden Pine Forest */}
      <group ref={treesGroupRef}>
        {pineTrees.map((tree, idx) => (
          <group
            key={idx}
            position={[tree.x, tree.y, tree.z]}
            rotation={[0, tree.rotY, 0]}
            scale={tree.scale}
          >
            <Clone object={tree.variant === 0 ? spruceLarge.scene : spruceMedium.scene} />
          </group>
        ))}
      </group>
    </group>
  );
}
