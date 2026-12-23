import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './terrainMath';
import { WorldModel } from './WorldModel';

function createSantaDivyamBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep crimson velvet arched banner backing
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#680e20');
    grad.addColorStop(0.25, '#8f142a');
    grad.addColorStop(0.5, '#a31932');
    grad.addColorStop(0.75, '#8f142a');
    grad.addColorStop(1, '#680e20');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    // Subtle starry shimmer dots
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255, 224, 150, ${0.14 + (i % 4) * 0.08})`;
      ctx.beginPath();
      ctx.arc((i * 97 + 20) % 1024, (i * 53 + 15) % 256, 2 + (i % 3) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Double gold trim lines
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 14, 1004, 228);
    ctx.strokeStyle = 'rgba(255, 238, 190, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 28, 976, 200);

    // Flanking snowflakes
    const drawFlake = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.strokeStyle = '#ffe599';
      ctx.lineWidth = 4;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawFlake(108, 128, 22);
    drawFlake(916, 128, 22);

    // Warm golden serif lettering: SANTA DIVYAM
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 88px Georgia, "Times New Roman", serif';
    ctx.shadowColor = 'rgba(255, 198, 92, 0.65)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffebb3';
    ctx.fillText('SANTA DIVYAM', 512, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPillarSnowflakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b1428';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#f5cd73';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 236, 492);

    // Upper snowflake emblem
    const drawFlake = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.strokeStyle = '#fff3d1';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
        const bx = cx + Math.cos(a) * (r * 0.65);
        const by = cy + Math.sin(a) * (r * 0.65);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.6) * (r * 0.25), by + Math.sin(a + 0.6) * (r * 0.25));
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.6) * (r * 0.25), by + Math.sin(a - 0.6) * (r * 0.25));
        ctx.stroke();
      }
      ctx.restore();
    };
    drawFlake(128, 155, 58);
    drawFlake(128, 365, 42);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Real garland-wrapped street lamp post matching the glowing promenade in the intro video's final frame.
 */
function VintageStreetLamp({ position, tall = false }: { position: [number, number, number]; tall?: boolean }) {
  const h = tall ? 4.6 : 4.05;
  return (
    <group position={position}>
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        targetHeight={h}
        castShadow={false}
        receiveShadow
      />
      {/* Warm emissive glow inside the lantern globe for bloom sparkle */}
      <mesh position={[0, h * 0.87, 0]}>
        <sphereGeometry args={[tall ? 0.24 : 0.2, 10, 10]} />
        <meshStandardMaterial color="#fff3c8" emissive="#ffc864" emissiveIntensity={3.0} roughness={0.18} />
      </mesh>
    </group>
  );
}

/**
 * Heroic crimson-and-gold "SANTA DIVYAM" entrance arch draped with evergreen garland,
 * glowing fairy lights, central wreath, red velvet bow, and warm lantern pillars.
 */
function SantaDivyamArch({ position }: { position: [number, number, number] }) {
  const bannerTex = useMemo(() => createSantaDivyamBannerTexture(), []);
  const pillarTex = useMemo(() => createPillarSnowflakeTexture(), []);

  const fairyPoints = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const count = 17;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = THREE.MathUtils.lerp(-5.0, 5.0, t);
      const y = 4.25 + Math.sin(t * Math.PI) * 1.15;
      pts.push([x, y, 0.42]);
    }
    return pts;
  }, []);

  const garlandSegments = useMemo(() => {
    const pts: Array<{ pos: [number, number, number]; rotZ: number }> = [];
    const count = 18;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = THREE.MathUtils.lerp(-5.1, 5.1, t);
      const y = 4.3 + Math.sin(t * Math.PI) * 1.12;
      const slope = Math.cos(t * Math.PI) * 0.22;
      pts.push({ pos: [x, y, 0.24], rotZ: slope });
    }
    return pts;
  }, []);

  return (
    <group position={position} name="SantaDivyamArch">
      {/* Main Crimson & Gold Columns */}
      {[-5.55, 5.55].map((px, i) => (
        <group key={i} position={[px, 0, 0]}>
          {/* Snow-dusted stone base */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.6, 1.38]} />
            <meshStandardMaterial color="#cfd8e8" roughness={0.85} />
          </mesh>
          {/* Main pillar core */}
          <mesh position={[0, 2.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 4.3, 1.02]} />
            <meshStandardMaterial color="#871426" roughness={0.55} />
          </mesh>
          {/* Snowflake-embossed front & back faces */}
          <mesh position={[0, 2.75, 0.52]}>
            <planeGeometry args={[0.92, 4.05]} />
            <meshStandardMaterial map={pillarTex} emissiveMap={pillarTex} emissive="#5e121f" emissiveIntensity={0.22} roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.75, -0.52]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.92, 4.05]} />
            <meshStandardMaterial map={pillarTex} roughness={0.5} />
          </mesh>
          {/* Gold cornice cap */}
          <mesh position={[0, 5.02, 0]} castShadow>
            <boxGeometry args={[1.36, 0.28, 1.36]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.78} roughness={0.24} />
          </mesh>
          {/* Glowing pillar lantern globe */}
          <mesh position={[0, 5.52, 0]}>
            <sphereGeometry args={[0.36, 14, 14]} />
            <meshStandardMaterial color="#fff1c4" emissive="#ffc454" emissiveIntensity={3.2} />
          </mesh>
          {/* Inner side snow-capped mini lantern arm */}
          <mesh position={[px < 0 ? 0.85 : -0.85, 4.45, 0]}>
            <sphereGeometry args={[0.18, 10, 10]} />
            <meshStandardMaterial color="#ffe8a3" emissive="#ffbe4a" emissiveIntensity={2.8} />
          </mesh>
        </group>
      ))}

      {/* Curved Upper Arch Beam */}
      <mesh position={[0, 4.8, 0]} scale={[1.18, 0.42, 0.85]} castShadow>
        <torusGeometry args={[4.85, 0.45, 10, 32, Math.PI]} />
        <meshStandardMaterial color="#7d1125" roughness={0.5} />
      </mesh>
      {/* Gold Top Rim */}
      <mesh position={[0, 5.02, 0]} scale={[1.18, 0.42, 0.85]}>
        <torusGeometry args={[5.05, 0.1, 8, 32, Math.PI]} />
        <meshStandardMaterial color="#f5cd73" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Main Illuminated "SANTA DIVYAM" Sign Banner (front & back so both directions read crisply) */}
      <mesh position={[0, 5.95, 0]} castShadow>
        <boxGeometry args={[9.9, 1.48, 0.48]} />
        <meshStandardMaterial color="#751023" roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.95, 0.255]}>
        <planeGeometry args={[9.6, 1.36]} />
        <meshStandardMaterial
          map={bannerTex}
          emissiveMap={bannerTex}
          emissive="#ffe29a"
          emissiveIntensity={0.45}
          roughness={0.42}
        />
      </mesh>
      <mesh position={[0, 5.95, -0.255]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[9.6, 1.36]} />
        <meshStandardMaterial
          map={bannerTex}
          emissiveMap={bannerTex}
          emissive="#ffe29a"
          emissiveIntensity={0.38}
          roughness={0.42}
        />
      </mesh>

      {/* Evergreen Garland draped along the arch underside */}
      {garlandSegments.map((seg, i) => (
        <group key={i} position={seg.pos} rotation={[0, 0, seg.rotZ]}>
          <mesh>
            <sphereGeometry args={[0.26, 7, 7]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#18502d' : '#1f6438'} roughness={0.9} />
          </mesh>
          {i % 3 === 1 && (
            <mesh position={[0, -0.1, 0.19]}>
              <sphereGeometry args={[0.075, 6, 6]} />
              <meshStandardMaterial color="#e0243f" emissive="#c4122e" emissiveIntensity={0.9} />
            </mesh>
          )}
        </group>
      ))}

      {/* Glowing warm fairy bulbs along the garland */}
      {fairyPoints.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.075, 6, 6]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#fff0ba' : '#ffcf70'}
            emissive={i % 2 === 0 ? '#ffd068' : '#ff9944'}
            emissiveIntensity={2.6}
          />
        </mesh>
      ))}

      {/* Central Holiday Wreath & Crimson Ribbon Bow */}
      <group position={[0, 4.98, 0.48]}>
        <mesh>
          <torusGeometry args={[0.56, 0.17, 10, 20]} />
          <meshStandardMaterial color="#185a30" roughness={0.88} />
        </mesh>
        {/* Red velvet bow loops */}
        <mesh position={[-0.24, -0.44, 0.12]} rotation={[0, 0, 0.45]}>
          <boxGeometry args={[0.42, 0.18, 0.14]} />
          <meshStandardMaterial color="#c91834" roughness={0.45} />
        </mesh>
        <mesh position={[0.24, -0.44, 0.12]} rotation={[0, 0, -0.45]}>
          <boxGeometry args={[0.42, 0.18, 0.14]} />
          <meshStandardMaterial color="#c91834" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.45, 0.15]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#ffd573" emissive="#ffae3d" emissiveIntensity={0.9} metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Bow tails */}
        <mesh position={[-0.14, -0.95, 0.08]} rotation={[0, 0, 0.12]}>
          <boxGeometry args={[0.16, 0.85, 0.06]} />
          <meshStandardMaterial color="#b3122c" roughness={0.5} />
        </mesh>
        <mesh position={[0.14, -0.95, 0.08]} rotation={[0, 0, -0.12]}>
          <boxGeometry args={[0.16, 0.85, 0.06]} />
          <meshStandardMaterial color="#b3122c" roughness={0.5} />
        </mesh>
      </group>

      {/* Warm golden archway pool light */}
      <pointLight position={[0, 4.4, 1.5]} color="#ffcb7a" intensity={4.8} distance={30} decay={1.45} />
    </group>
  );
}

/**
 * Detailed downloaded Christmas market booth / festive shop with soft warm awning lights.
 */
function MarketStall({
  src,
  position,
  rotationY = 0,
  targetHeight = 4.7,
}: {
  src: string;
  position: [number, number, number];
  rotationY?: number;
  targetHeight?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <WorldModel src={src} targetHeight={targetHeight} />
      {/* Subtle warm lantern glow along the storefront */}
      <mesh position={[0, targetHeight * 0.46, targetHeight * 0.26]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial color="#fff0c0" emissive="#ffc45c" emissiveIntensity={2.6} />
      </mesh>
    </group>
  );
}

/**
 * Real decorated village Christmas tree flanking the promenade.
 */
function AvenueMiniPine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position}>
      <WorldModel
        src="/world/downloaded/village-christmas-tree.glb"
        targetHeight={3.9 * scale}
      />
    </group>
  );
}

/**
 * Draped festive glowing string-light festoon between two world points.
 */
function FestoonString({
  from,
  to,
  sag = 0.55,
}: {
  from: [number, number, number];
  to: [number, number, number];
  sag?: number;
}) {
  const bulbs = useMemo(() => {
    const list: Array<[number, number, number]> = [];
    const n = 9;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      list.push([
        THREE.MathUtils.lerp(from[0], to[0], t),
        THREE.MathUtils.lerp(from[1], to[1], t) - Math.sin(t * Math.PI) * sag,
        THREE.MathUtils.lerp(from[2], to[2], t),
      ]);
    }
    return list;
  }, [from, to, sag]);

  return (
    <group>
      {bulbs.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.075, 6, 6]} />
          <meshStandardMaterial
            color="#fff0c0"
            emissive="#ffc45c"
            emissiveIntensity={2.6}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Dramatic fairy-tale keep and gatehouse (downloaded GLB models) with glowing cyan portal
 * perched on the left horizon — matching the intro video's final frame.
 */
function HorizonCastleSilhouette({ position }: { position: [number, number, number] }) {
  const portalRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!portalRef.current) return;
    const mat = portalRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 2.6 + Math.sin(state.clock.elapsedTime * 1.8) * 0.45;
  });

  return (
    <group position={position} rotation={[0, 0.34, 0]} name="HorizonCastleSilhouette">
      {/* Main downloaded fairy-tale palace keep */}
      <WorldModel
        src="/world/downloaded/fairy-tale-palace-keep.glb"
        targetHeight={28}
        castShadow={false}
        receiveShadow
      />
      {/* Flanking downloaded stone gatehouse wing */}
      <WorldModel
        src="/world/downloaded/castle-gatehouse.glb"
        position={[-9.5, 0, 5.2]}
        rotation={[0, 0.2, 0]}
        targetHeight={11.0}
        castShadow={false}
        receiveShadow
      />
      {/* Signature glowing cyan-blue arched entrance portal at base */}
      <mesh ref={portalRef} position={[0, 2.8, 8.15]}>
        <capsuleGeometry args={[1.65, 2.2, 8, 16]} />
        <meshStandardMaterial color="#80f0ff" emissive="#22b8ff" emissiveIntensity={2.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 2.8, 8.4]}>
        <circleGeometry args={[3.5, 16]} />
        <meshBasicMaterial color="#42c8ff" transparent opacity={0.16} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Complete redesigned Snowfall Mountain Gate avenue crafted to seamlessly match
 * the exact final frame of the uploaded starting video.
 */
export function WinterKingdomEntrance() {
  const archZ = 100;
  const archY = getTerrainHeight(0, archZ);

  const lampSpecs = useMemo<Array<{ pos: [number, number, number]; tall: boolean }>>(() => {
    const coords: Array<[number, number, boolean]> = [
      // Foreground framing pair flanking Priiiii
      [-5.1, 114, true],
      [5.1, 114, true],
      // Pre-arch pair
      [-5.5, 105.2, false],
      [5.5, 105.2, false],
      // Receding avenue colonnade leading toward Christmas Town
      [-5.5, 92.5, false],
      [5.5, 92.5, false],
      [-5.5, 83.5, false],
      [5.5, 83.5, false],
      [-5.5, 74.5, false],
      [5.5, 74.5, false],
      [-5.5, 65.5, false],
      [5.5, 65.5, false],
    ];
    return coords.map(([x, z, tall]) => ({
      pos: [x, getTerrainHeight(x, z), z],
      tall,
    }));
  }, []);

  const leftCastleY = getTerrainHeight(-27, 62);

  return (
    <group name="SnowfallMountainGate">
      {/* Heroic "SANTA DIVYAM" Archway */}
      <SantaDivyamArch position={[0, archY, archZ]} />

      {/* Glowing Vintage Cast-Iron Street Lamps */}
      {lampSpecs.map((spec, idx) => (
        <VintageStreetLamp key={idx} position={spec.pos} tall={spec.tall} />
      ))}

      {/* Draped warm light festoons linking the arch pillars to the side market stalls */}
      <FestoonString from={[-5.6, archY + 4.4, archZ]} to={[-10.2, getTerrainHeight(-10.2, 95) + 3.2, 95]} sag={0.65} />
      <FestoonString from={[5.6, archY + 4.4, archZ]} to={[10.2, getTerrainHeight(10.2, 95) + 3.2, 95]} sag={0.65} />

      {/* Real downloaded Christmas market stalls & festive booths beyond the arch */}
      <MarketStall
        src="/world/downloaded/christmas-market-stall.glb"
        position={[-10.5, getTerrainHeight(-10.5, 91.5), 91.5]}
        rotationY={1.15}
        targetHeight={4.6}
      />
      <MarketStall
        src="/world/downloaded/hot-cocoa-stand.glb"
        position={[10.5, getTerrainHeight(10.5, 91.5), 91.5]}
        rotationY={-1.15}
        targetHeight={4.85}
      />
      <MarketStall
        src="/world/downloaded/candy-shop.glb"
        position={[-11.2, getTerrainHeight(-11.2, 82.0), 82.0]}
        rotationY={1.45}
        targetHeight={5.2}
      />
      <MarketStall
        src="/world/downloaded/ornament-shop.glb"
        position={[11.2, getTerrainHeight(11.2, 82.0), 82.0]}
        rotationY={-1.45}
        targetHeight={5.5}
      />

      {/* Decorated village Christmas trees */}
      <AvenueMiniPine position={[-7.6, getTerrainHeight(-7.6, 95.5), 95.5]} scale={0.95} />
      <AvenueMiniPine position={[7.6, getTerrainHeight(7.6, 95.5), 95.5]} scale={0.95} />
      <AvenueMiniPine position={[-7.8, getTerrainHeight(-7.8, 86.5), 86.5]} scale={0.85} />
      <AvenueMiniPine position={[7.8, getTerrainHeight(7.8, 86.5), 86.5]} scale={0.85} />
      <AvenueMiniPine position={[12.5, getTerrainHeight(12.5, 101), 101]} scale={1.15} />

      {/* Real downloaded alpine chalet & Christmas lights shop flanking the promenade */}
      <WorldModel
        src="/world/downloaded/alpine-chalet.glb"
        position={[-17.2, getTerrainHeight(-17.2, 79.5), 79.5]}
        rotation={[0, 1.35, 0]}
        targetFootprint={8.8}
      />
      <WorldModel
        src="/world/downloaded/christmas-lights-shop.glb"
        position={[17.2, getTerrainHeight(17.2, 79.5), 79.5]}
        rotation={[0, -1.35, 0]}
        targetFootprint={8.4}
      />

      {/* Dramatic dark-blue fairy-tale castle silhouette with glowing cyan portal on the left horizon */}
      <HorizonCastleSilhouette position={[-27.5, leftCastleY + 0.5, 62]} />

      {/* Sculpted rolling foreground snowbanks framing the wide snowy avenue */}
      <WorldModel
        src="/world/north-atlantic/GLB/Low/SM_SnowBank_Realistic_Low.glb"
        position={[-10.2, getTerrainHeight(-10.2, 114.5), 114.5]}
        rotation={[0, 0.35, 0]}
        scale={1.55}
        castShadow={false}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Low/SM_SnowBank_Realistic_Low.glb"
        position={[9.6, getTerrainHeight(9.6, 113.5), 113.5]}
        rotation={[0, -0.35, 0]}
        scale={1.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Low/SM_SnowDrift_Realistic_Low.glb"
        position={[-9.2, getTerrainHeight(-9.2, 103.5), 103.5]}
        scale={1.35}
        castShadow={false}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Low/SM_SnowDrift_Realistic_Low.glb"
        position={[9.2, getTerrainHeight(9.2, 103.5), 103.5]}
        rotation={[0, Math.PI, 0]}
        scale={1.35}
        castShadow={false}
      />
      {/* Soft snow mound cushions behind foreground lamps */}
      <mesh position={[-11.8, getTerrainHeight(-11.8, 120) - 0.6, 120]} scale={[5.5, 2.1, 4.2]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#dce8fa" roughness={0.85} />
      </mesh>
      <mesh position={[11.4, getTerrainHeight(11.4, 120) - 0.6, 120]} scale={[5.8, 2.3, 4.4]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#dce8fa" roughness={0.85} />
      </mesh>
    </group>
  );
}
