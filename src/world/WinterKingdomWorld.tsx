import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSnowTextures, getWoodTexture } from '../graphics/proceduralTextures';
import {
  ICE_LEVEL,
  PALACE_CENTER,
  TOWN_CENTER,
  getPathFactor,
  getTerrainHeight,
} from './terrainMath';
import { ChristmasTree } from './ChristmasTree';
import { WorldModel } from './WorldModel';
import { MemoryGalleryCastle } from './MemoryGalleryCastle';
import { StarlightIceCarnival } from './StarlightIceCarnival';
import { HolidayCutouts } from './HolidayCutouts';
import { WinterKingdomEntrance } from './WinterKingdomEntrance';
import { WinterLandscapeExpansion } from './WinterLandscapeExpansion';
import { WinterKingdomRoads } from './WinterKingdomRoads';

function TrailLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        targetHeight={4.0}
        castShadow={false}
        receiveShadow
      />
      <mesh position={[0, 3.48, 0]}>
        <sphereGeometry args={[0.19, 10, 10]} />
        <meshStandardMaterial color="#fff1c4" emissive="#ffc45c" emissiveIntensity={3.0} />
      </mesh>
    </group>
  );
}

export function WinterKingdomWorld() {
  const snowTex = useMemo(() => getSnowTextures(34), []);
  const woodTex = useMemo(() => getWoodTexture('#5c3924', 2, 4), []);

  const giftRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (giftRef.current) {
      const t = state.clock.elapsedTime;
      giftRef.current.position.y = 2.8 + 0.45 + Math.sin(t * 2.2) * 0.08;
      giftRef.current.rotation.y = t * 0.65;
    }
  });

  // Full 340 x 360 Winter Kingdom Heightfield covering z in [-198, +162]
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(340, 360, 140, 140);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 18;
      pos.setZ(i, z);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const snowCol = new THREE.Color('#ebf4ff');
    // Subtle cool packed frost-stone underbed beneath the real 3D cobblestone & slab GLB roads
    const pathCol = new THREE.Color('#9ea9be');
    const rockCol = new THREE.Color('#5a677d');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);
      const path = getPathFactor(x, z);

      tmp.copy(snowCol);
      const slopeRock = THREE.MathUtils.smoothstep(0.76 - ny, 0.0, 0.25);
      const altRock = THREE.MathUtils.smoothstep(y, 12, 28) * 0.55;
      tmp.lerp(rockCol, Math.min(0.92, slopeRock + altRock));

      if (path > 0.02 && y > ICE_LEVEL) {
        if (z > 55) {
          tmp.lerp(new THREE.Color('#c2d0e6'), path * 0.52);
        } else {
          tmp.lerp(pathCol, path * 0.45);
        }
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  const trailLamps = useMemo<Array<[number, number, number]>>(() => {
    const coords: Array<[number, number]> = [
      [-5.5, 36],
      [5.5, 36],
      [-9, 8],
      [9, 8],
      [-26, 2],
      [-56, -15],
      [-60, -52],
      [-28, -94],
      [-5.5, -124],
      [5.5, -124],
      [-8, -144],
      [8, -144],
    ];
    return coords.map(([x, z]) => [x, getTerrainHeight(x, z), z]);
  }, []);

  const townTreeY = getTerrainHeight(TOWN_CENTER[0], TOWN_CENTER[1]);
  const palaceBaseY = getTerrainHeight(PALACE_CENTER[0], PALACE_CENTER[1] - 4);
  const palaceTreeY = getTerrainHeight(-12, -150);

  return (
    <group name="WinterKingdomWorld">
      {/* Main Displaced Snowy Terrain (lightweight standard PBR + normal map for fast full-screen shading) */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          map={snowTex.map}
          normalMap={snowTex.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={snowTex.roughnessMap}
          roughness={0.68}
          metalness={0.05}
          vertexColors
        />
      </mesh>

      {/* Real 3D Downloaded Cobblestone, Stone Path, Snowbank & Wall Network */}
      <WinterKingdomRoads />

      {/* Trail Lanterns */}
      {trailLamps.map((pos, i) => (
        <TrailLamp key={i} position={pos} />
      ))}

      {/* 1. SNOWFALL MOUNTAIN GATE [0, 62..125] — Matched to Uploaded Intro Video Final Frame */}
      <WinterKingdomEntrance />

      {/* 1B. FULL-SCALE DOWNLOADED MOUNTAIN TERRAINS, CASTLES, WATERFALLS, CLIFFS & EXTRA SHOPS */}
      <WinterLandscapeExpansion />

      {/* 2. CHRISTMAS TOWN [0, 0] */}
      <group name="ChristmasTown">
        <ChristmasTree position={[0, townTreeY, 0]} scale={1.15} lightIntensity={6} />

        <WorldModel
          src="/world/downloaded/christmas-lights-shop.glb"
          position={[15, getTerrainHeight(15, 2), 2]}
          rotation={[0, -Math.PI / 2, 0]}
          targetFootprint={7.6}
        />
        <WorldModel
          src="/world/downloaded/santas-workshop.glb"
          position={[-16, getTerrainHeight(-16, -6), -6]}
          rotation={[0, 0.72, 0]}
          targetFootprint={7.6}
        />
        <WorldModel
          src="/world/downloaded/alpine-chalet.glb"
          position={[16, getTerrainHeight(16, -12), -12]}
          rotation={[0, -0.65, 0]}
          targetFootprint={7.4}
        />
        <WorldModel
          src="/world/downloaded/alpine-chalet.glb"
          position={[-15, getTerrainHeight(-15, 11), 11]}
          rotation={[0, 2.25, 0]}
          targetFootprint={7.2}
        />
        {/* Extra festive village market stalls along the outer town square */}
        <WorldModel
          src="/world/downloaded/hot-cocoa-stand.glb"
          position={[9.8, getTerrainHeight(9.8, 10.6), 10.6]}
          rotation={[0, -2.3, 0]}
          targetHeight={4.9}
        />
        <WorldModel
          src="/world/downloaded/ornament-shop.glb"
          position={[-10.2, getTerrainHeight(-10.2, -14.2), -14.2]}
          rotation={[0, 0.6, 0]}
          targetHeight={5.6}
        />
        <WorldModel
          src="/world/downloaded/candy-shop.glb"
          position={[8.2, getTerrainHeight(8.2, -15.5), -15.5]}
          rotation={[0, -0.45, 0]}
          targetHeight={5.5}
        />
        <WorldModel
          src="/world/downloaded/christmas-market-stall.glb"
          position={[-19.5, getTerrainHeight(-19.5, 1.8), 1.8]}
          rotation={[0, Math.PI / 2, 0]}
          targetHeight={4.6}
        />

        <WorldModel
          src="/world/props/christmas-fireplace.glb"
          position={[6, getTerrainHeight(6, 6), 6]}
          rotation={[0, -2.2, 0]}
          targetHeight={2.1}
          castShadow={false}
        />
        <WorldModel
          src="/world/props/melting-snowman.glb"
          position={[-6.5, getTerrainHeight(-6.5, 5), 5]}
          rotation={[0, 0.5, 0]}
          targetHeight={2.1}
          castShadow={false}
        />
        <WorldModel
          src="/world/props/advent-candle-wreath.glb"
          position={[2.8, getTerrainHeight(2.8, 3.2), 3.2]}
          targetFootprint={1.25}
          castShadow={false}
        />
        <WorldModel
          src="/world/props/christmas-bell-pair.glb"
          position={[-2.8, getTerrainHeight(-2.8, 3.0) + 0.15, 3.0]}
          targetHeight={1.15}
          castShadow={false}
        />
        <WorldModel
          src="/world/props/christmas-fruitcake.glb"
          position={[5.2, getTerrainHeight(5.2, -5.5) + 0.6, -5.5]}
          targetFootprint={0.9}
          castShadow={false}
        />
        <WorldModel
          src="/world/north-atlantic/GLB/Mid/SM_RockingChair_Realistic_Mid.glb"
          position={[7.8, getTerrainHeight(7.8, 5.2), 5.2]}
          rotation={[0, -1.2, 0]}
          scale={1.05}
          castShadow={false}
        />
        {/* Wooden Town Note Post */}
        <group position={[-4.8, getTerrainHeight(-4.8, 9.2), 9.2]} rotation={[0, 0.35, 0]}>
          <mesh position={[0, 0.75, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 1.5, 8]} />
            <meshStandardMaterial map={woodTex} roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.45, 0]} castShadow>
            <boxGeometry args={[1.35, 0.85, 0.1]} />
            <meshStandardMaterial map={woodTex} roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.45, 0.06]}>
            <planeGeometry args={[1.15, 0.68]} />
            <meshStandardMaterial color="#fff3d6" emissive="#ffd27a" emissiveIntensity={0.45} />
          </mesh>
        </group>
      </group>

      {/* 3. STARLIGHT ICE CARNIVAL [88, 48] */}
      <StarlightIceCarnival />

      {/* 4. ENTERABLE MEMORY GALLERY CASTLE [-85, -90] */}
      <MemoryGalleryCastle />

      {/* 5. HOLIDAY PHOTO CUTOUTS & COLLECTIBLE GOLDEN BELLS */}
      <HolidayCutouts />

      {/* 6. GRAND CHRISTMAS PALACE [0, -165] */}
      <group name="GrandChristmasPalace">
        <WorldModel
          src="/world/buildings/winter-palace.glb"
          position={[0, palaceBaseY, -169]}
          rotation={[0, 0, 0]}
          targetFootprint={28}
        />
        <ChristmasTree position={[-12, palaceTreeY, -150]} scale={0.88} lightIntensity={4.5} />
        <WorldModel
          src="/world/downloaded/reindeer-stable.glb"
          position={[14.5, getTerrainHeight(14.5, -153.5), -153.5]}
          rotation={[0, -0.65, 0]}
          targetFootprint={8.2}
        />

        <WorldModel
          src="/world/props/christmas-tree-star-topper.glb"
          position={[0, 2.8 + 10.6, -159]}
          targetHeight={1.6}
        />
        <WorldModel
          src="/world/props/advent-candle-wreath.glb"
          position={[4.5, 2.8, -154]}
          targetFootprint={1.3}
        />
        <WorldModel
          src="/world/props/christmas-bell-pair.glb"
          position={[-4.5, 2.8 + 0.15, -154]}
          targetHeight={1.2}
        />

        {/* Glowing Wrapped Christmas Gift beside Santa Divyam */}
        <group ref={giftRef} position={[2.4, 2.8 + 0.45, -151]}>
          <mesh castShadow>
            <boxGeometry args={[0.72, 0.62, 0.72]} />
            <meshPhysicalMaterial
              color="#b81d2c"
              emissive="#ffb74d"
              emissiveIntensity={0.45}
              roughness={0.28}
              clearcoat={0.65}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.76, 0.65, 0.13]} />
            <meshStandardMaterial color="#ffd54f" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.13, 0.65, 0.76]} />
            <meshStandardMaterial color="#ffd54f" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
