import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { MARKET_CENTER, getTerrainHeight } from './terrainMath';
import { WorldModel } from './WorldModel';

export type MarketGameTab = 'match' | 'slide' | 'catch';

export interface MarketBoothSpec {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  radius: number;
  tab: MarketGameTab;
  isCocoa?: boolean;
}

/** Single source of truth for interactive stalls inside the Starlight Christmas Market Plaza. */
export const MARKET_BOOTHS: MarketBoothSpec[] = [
  {
    id: 'market-candy-match',
    label: 'Play Candy Match Puzzle',
    sublabel: 'Candy Shop · Festive Memory Pairs',
    x: 113.0,
    z: 23.0,
    radius: 4.1,
    tab: 'match',
  },
  {
    id: 'market-photo-slide',
    label: 'Play Starlight Photo Slide',
    sublabel: 'Ornament Shop · 3×3 Photo Puzzle',
    x: 114.0,
    z: 29.0,
    radius: 4.1,
    tab: 'slide',
  },
  {
    id: 'market-gift-catch',
    label: "Play Santa's Gift Catch",
    sublabel: 'Gift Stall · Reflex Arcade Mini-Game',
    x: 102.0,
    z: 29.4,
    radius: 4.1,
    tab: 'catch',
  },
  {
    id: 'carnival-cocoa-stall',
    label: 'Hot Cocoa & Market Games',
    sublabel: 'Starlight Christmas Market',
    x: 102.6,
    z: 23.8,
    radius: 4.1,
    tab: 'match',
    isCocoa: true,
  },
];

/** Warm cobbled European plaza texture with subtle snowy mortar seams. */
function createMarketCobbleTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#332928';
    ctx.fillRect(0, 0, S, S);
    const rows = 12;
    const cols = 10;
    const cw = S / cols;
    const ch = S / rows;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const shade = 78 + ((r * 37 + c * 53) % 34);
        const warm = 8 + ((r * 19 + c * 29) % 16);
        ctx.fillStyle = `rgb(${shade + warm + 12}, ${shade + 4}, ${shade - 4})`;
        const px = c * cw + offset + 3;
        const py = r * ch + 3;
        ctx.beginPath();
        ctx.roundRect(px, py, cw - 6, ch - 6, 7);
        ctx.fill();
        // Faint frost sheen inside mortar
        if ((r + c) % 5 === 0) {
          ctx.fillStyle = 'rgba(220, 236, 255, 0.22)';
          ctx.fillRect(px + 2, py + 2, cw - 12, 4);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 2;
  return tex;
}

/** Crisp illuminated wooden market signage board. */
function createMarketSignTexture(
  title: string,
  subtitle: string,
  accent: string,
  bgTop = '#2d121d',
  bgBottom = '#141a2e',
): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = 'rgba(255, 244, 210, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, W - 44, H - 44);

    ctx.fillStyle = '#fff8e3';
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(title, W / 2, 92);

    ctx.fillStyle = accent;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subtitle, W / 2, 142);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

/** Elevated lit sign stand marking an interactive mini-game stall. */
function MarketGameSign({
  position,
  rotationY,
  texture,
  accent,
  onClick,
}: {
  position: [number, number, number];
  rotationY: number;
  texture: THREE.CanvasTexture;
  accent: string;
  onClick: () => void;
}) {
  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
    };
  }, []);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        const st = useGameStore.getState();
        const modalOpen =
          st.showGallery || st.showMap || st.showTownNote || st.showSettings || st.showMarketGame;
        if (st.phase !== 'playing' || modalOpen) return;
        document.body.style.cursor = '';
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        const st = useGameStore.getState();
        if (st.phase === 'playing') {
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <mesh position={[0, 1.45, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 2.9, 8]} />
        <meshStandardMaterial color="#3c2618" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.85, 0]}>
        <boxGeometry args={[2.15, 0.85, 0.14]} />
        <meshStandardMaterial color="#2a1614" roughness={0.65} />
      </mesh>
      <mesh position={[0, 2.85, 0.08]}>
        <planeGeometry args={[2.0, 0.72]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      <mesh position={[0, 2.85, -0.08]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.0, 0.72]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      {/* Top glowing star finial */}
      <mesh position={[0, 3.45, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={2.0} />
      </mesh>
    </group>
  );
}

/** Sagging overhead festoon cord with glowing warm gold / ruby / emerald bulbs. */
function MarketFestoon({
  from,
  to,
  sag,
  bulbGeo,
  bulbMats,
}: {
  from: [number, number, number];
  to: [number, number, number];
  sag: number;
  bulbGeo: THREE.SphereGeometry;
  bulbMats: THREE.MeshStandardMaterial[];
}) {
  const { tubeGeo, bulbPositions } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= sag;
    const curve = new THREE.CatmullRomCurve3([a, mid, b]);
    const tube = new THREE.TubeGeometry(curve, 14, 0.03, 5, false);
    const pts: Array<[number, number, number]> = [];
    const count = 9;
    for (let i = 1; i < count; i++) {
      const p = curve.getPoint(i / count);
      pts.push([p.x, p.y - 0.1, p.z]);
    }
    return { tubeGeo: tube, bulbPositions: pts };
  }, [from, to, sag]);

  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial color="#1f2430" roughness={0.75} />
      </mesh>
      {bulbPositions.map((p, idx) => (
        <mesh
          key={idx}
          geometry={bulbGeo}
          material={bulbMats[idx % bulbMats.length]}
          position={p}
        />
      ))}
    </group>
  );
}

/** Lightweight animated Christmas Market Villager. */
function MarketVillager({
  position,
  rotationY = 0,
  coat,
  scarf,
  hat,
  hasMug = false,
  phase = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
  coat: string;
  scarf: string;
  hat: string;
  hasMug?: boolean;
  phase?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.abs(Math.sin(t * 2.1)) * 0.04;
    ref.current.rotation.y = rotationY + Math.sin(t * 0.9) * 0.12;
  });

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.56, 0]}>
        <coneGeometry args={[0.28, 0.88, 10]} />
        <meshStandardMaterial color={coat} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <torusGeometry args={[0.16, 0.05, 6, 12]} />
        <meshStandardMaterial color={scarf} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshStandardMaterial color="#f5c9a8" roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.38, 0]}>
        <coneGeometry args={[0.18, 0.34, 10]} />
        <meshStandardMaterial color={hat} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.54, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#f6f9ff" roughness={0.8} />
      </mesh>
      {hasMug && (
        <mesh position={[0.24, 0.84, 0.2]}>
          <cylinderGeometry args={[0.06, 0.05, 0.14, 8]} />
          <meshStandardMaterial color="#d83a56" roughness={0.4} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Full redesigned European Starlight Christmas Market Plaza at [108, 26]
 * overlooking the Starlight Ice Carnival rink (preserving the Bell-Breaking Game at [71.5, 37.5]).
 */
export function ChristmasMarketPlaza() {
  const openMarketGame = useGameStore((s) => s.openMarketGame);
  const cobbleTex = useMemo(() => createMarketCobbleTexture(), []);
  const bannerTex = useMemo(
    () => createMarketSignTexture('STARLIGHT MARKET', 'PUZZLES · COCOA · GIFTS', '#ffd66b', '#521024', '#1a2444'),
    [],
  );
  const matchSignTex = useMemo(
    () => createMarketSignTexture('CANDY MATCH', 'PRESS E · MEMORY PUZZLE', '#ff9bc2', '#4a1430', '#1d1633'),
    [],
  );
  const slideSignTex = useMemo(
    () => createMarketSignTexture('PHOTO SLIDE', 'PRESS E · 3×3 PUZZLE', '#8ee6ff', '#0f2d47', '#1a1e38'),
    [],
  );
  const catchSignTex = useMemo(
    () => createMarketSignTexture('GIFT CATCH', 'PRESS E · ARCADE GAME', '#ffd86b', '#3f1e0e', '#1a2238'),
    [],
  );
  const cocoaSignTex = useMemo(
    () => createMarketSignTexture('HOT COCOA', 'PRESS E · MARKET HUB', '#ffb870', '#441a18', '#221520'),
    [],
  );

  // Shared festoon bulb geometry & materials (fast draw setup)
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.11, 8, 8), []);
  const bulbMats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffc44d', emissiveIntensity: 2.6 }),
      new THREE.MeshStandardMaterial({ color: '#ffd0de', emissive: '#ff527f', emissiveIntensity: 2.3 }),
      new THREE.MeshStandardMaterial({ color: '#d6ffe8', emissive: '#3ee69a', emissiveIntensity: 2.1 }),
    ],
    [],
  );

  const starTopperRef = useRef<THREE.Mesh>(null);
  const fireRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => {
      cobbleTex.dispose();
      bannerTex.dispose();
      matchSignTex.dispose();
      slideSignTex.dispose();
      catchSignTex.dispose();
      cocoaSignTex.dispose();
      bulbGeo.dispose();
      bulbMats.forEach((m) => m.dispose());
    };
  }, [cobbleTex, bannerTex, matchSignTex, slideSignTex, catchSignTex, cocoaSignTex, bulbGeo, bulbMats]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const [px, , pz] = useGameStore.getState().playerPosition;
    if (Math.hypot(px - MARKET_CENTER[0], pz - MARKET_CENTER[1]) > 75) return;

    if (starTopperRef.current) {
      starTopperRef.current.rotation.y = t * 1.1;
      starTopperRef.current.position.y = 7.75 + Math.sin(t * 2.2) * 0.08;
    }
    if (fireRef.current) {
      const s = 0.92 + Math.sin(t * 9.5) * 0.14;
      fireRef.current.scale.set(1, s, 1);
    }
  });

  const cx = MARKET_CENTER[0];
  const cz = MARKET_CENTER[1];
  const plazaY = getTerrainHeight(cx, cz);

  return (
    <group name="ChristmasMarketPlaza">
      {/* === 1. COBBLED MARKET SQUARE TERRACE & TIMBER BOARDWALK APRON === */}
      <mesh position={[cx, plazaY + 0.02, cz]} receiveShadow>
        <boxGeometry args={[21.8, 0.16, 20.6]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.82} metalness={0.05} />
      </mesh>
      {/* Decorative snow-dusted wooden border curb (with clean welcoming opening at the entrance carpet) */}
      <mesh position={[cx + 2.8, plazaY + 0.06, cz + 10.45]}>
        <boxGeometry args={[16.6, 0.24, 0.42]} />
        <meshStandardMaterial color="#4e301f" roughness={0.85} />
      </mesh>
      <mesh position={[cx, plazaY + 0.06, cz - 10.45]}>
        <boxGeometry args={[22.2, 0.24, 0.42]} />
        <meshStandardMaterial color="#4e301f" roughness={0.85} />
      </mesh>
      <mesh position={[cx + 11.0, plazaY + 0.06, cz]}>
        <boxGeometry args={[0.42, 0.24, 21.2]} />
        <meshStandardMaterial color="#4e301f" roughness={0.85} />
      </mesh>
      <mesh position={[cx - 11.0, plazaY + 0.06, cz - 3.6]}>
        <boxGeometry args={[0.42, 0.24, 14.0]} />
        <meshStandardMaterial color="#4e301f" roughness={0.85} />
      </mesh>

      {/* Festive Crimson Promenade Carpet guiding straight from the Ice Rink into the Market Square */}
      <mesh position={[102.2, plazaY + 0.11, 32.8]} rotation={[0, -0.62, 0]} receiveShadow>
        <boxGeometry args={[3.4, 0.03, 12.2]} />
        <meshStandardMaterial color="#8f1832" roughness={0.88} />
      </mesh>

      {/* === 2. GRAND WELCOME ENTRANCE ARCHWAY (FACING THE ICE RINK) === */}
      <group position={[99.6, plazaY + 0.06, 35.8]} rotation={[0, -0.62, 0]}>
        <WorldModel
          src="/world/downloaded/candy-cane-arch.glb"
          targetHeight={5.6}
          castShadow={false}
        />
        {/* Glowing STARLIGHT MARKET marquee banner */}
        <mesh position={[0, 4.9, 0.08]}>
          <boxGeometry args={[4.4, 1.2, 0.18]} />
          <meshStandardMaterial color="#2a111a" roughness={0.55} />
        </mesh>
        <mesh position={[0, 4.9, 0.18]}>
          <planeGeometry args={[4.15, 1.02]} />
          <meshBasicMaterial map={bannerTex} />
        </mesh>
        <mesh position={[0, 4.9, -0.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[4.15, 1.02]} />
          <meshBasicMaterial map={bannerTex} />
        </mesh>
      </group>

      {/* Twin vintage garland lamps flanking the market entry */}
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[97.4, plazaY + 0.06, 33.4]}
        targetHeight={4.2}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[102.2, plazaY + 0.06, 37.8]}
        targetHeight={4.2}
        castShadow={false}
      />
      {/* Corner lamp posts supporting the overhead canopy festoons */}
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[99.2, plazaY + 0.08, 17.5]}
        targetHeight={4.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[116.8, plazaY + 0.08, 17.5]}
        targetHeight={4.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[116.8, plazaY + 0.08, 34.8]}
        targetHeight={4.6}
        castShadow={false}
      />

      {/* === 3. HEROIC CENTERPIECE CHRISTMAS TREE & PRESENT PILES === */}
      <group position={[cx, plazaY + 0.08, cz]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[2.2, 2.45, 0.5, 8]} />
          <meshStandardMaterial color="#b4c0d4" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.22, 0.08, 6, 24]} />
          <meshStandardMaterial color="#f5cd73" metalness={0.82} roughness={0.22} />
        </mesh>
        <WorldModel
          src="/world/downloaded/village-christmas-tree.glb"
          position={[0, 0.42, 0]}
          targetHeight={7.0}
          castShadow={false}
        />
        {/* Rotating glowing golden star topper */}
        <mesh ref={starTopperRef} position={[0, 7.75, 0]}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color="#fff3ba" emissive="#ffc44d" emissiveIntensity={3.0} />
        </mesh>
        {/* Gift piles around the planter */}
        <WorldModel
          src="/world/downloaded/wrapped-present-pile.glb"
          position={[-1.9, 0.02, 1.4]}
          targetFootprint={1.5}
          castShadow={false}
        />
        <WorldModel
          src="/world/downloaded/wrapped-present-pile.glb"
          position={[1.8, 0.02, 1.5]}
          rotation={[0, 1.1, 0]}
          targetFootprint={1.45}
          castShadow={false}
        />
        <WorldModel
          src="/world/downloaded/wrapped-present-pile.glb"
          position={[0.2, 0.02, -2.0]}
          rotation={[0, 2.3, 0]}
          targetFootprint={1.5}
          castShadow={false}
        />
      </group>

      {/* === 4. FULL U-SHAPED VILLAGE OF 7 REAL DOWNLOADED 3D SHOPS & BOOTHS === */}
      {/* Hot Cocoa Stand [100.8, 22.8] */}
      <WorldModel
        src="/world/downloaded/hot-cocoa-stand.glb"
        position={[100.8, plazaY + 0.08, 22.8]}
        rotation={[0, 1.12, 0]}
        targetHeight={5.1}
        castShadow={false}
      />
      {/* Gingerbread Toy House [108.0, 17.5] */}
      <WorldModel
        src="/world/downloaded/gingerbread-house.glb"
        position={[108.0, plazaY + 0.08, 17.5]}
        rotation={[0, 0, 0]}
        targetHeight={5.4}
        castShadow={false}
      />
      {/* Candy & Sweets Shop [115.2, 22.0] — CANDY MATCH PUZZLE */}
      <WorldModel
        src="/world/downloaded/candy-shop.glb"
        position={[115.2, plazaY + 0.08, 22.0]}
        rotation={[0, -1.05, 0]}
        targetHeight={5.4}
        castShadow={false}
      />
      {/* Ornament & Glass Shop [116.4, 29.0] — PHOTO SLIDE PUZZLE */}
      <WorldModel
        src="/world/downloaded/ornament-shop.glb"
        position={[116.4, plazaY + 0.08, 29.0]}
        rotation={[0, -Math.PI / 2, 0]}
        targetHeight={5.5}
        castShadow={false}
      />
      {/* Christmas Lights Shop [112.4, 34.4] */}
      <WorldModel
        src="/world/downloaded/christmas-lights-shop.glb"
        position={[112.4, plazaY + 0.08, 34.4]}
        rotation={[0, -2.55, 0]}
        targetHeight={5.3}
        castShadow={false}
      />
      {/* Gift Market Stall [99.8, 29.4] — GIFT CATCH ARCADE */}
      <WorldModel
        src="/world/downloaded/christmas-market-stall.glb"
        position={[99.8, plazaY + 0.08, 29.4]}
        rotation={[0, Math.PI / 2, 0]}
        targetHeight={4.6}
        castShadow={false}
      />
      {/* Evergreen Tree Lot Stand [105.0, 35.8] */}
      <WorldModel
        src="/world/downloaded/tree-lot-stand.glb"
        position={[105.0, plazaY + 0.08, 35.8]}
        rotation={[0, Math.PI, 0]}
        targetHeight={4.7}
        castShadow={false}
      />

      {/* === 5. INTERACTIVE GAME STALL SIGNBOARDS (CLICKABLE + PRESS E!) === */}
      <MarketGameSign
        position={[112.6, plazaY + 0.08, 23.4]}
        rotationY={-1.05}
        texture={matchSignTex}
        accent="#ff9bc2"
        onClick={() => openMarketGame('match')}
      />
      <MarketGameSign
        position={[113.6, plazaY + 0.08, 29.0]}
        rotationY={-Math.PI / 2}
        texture={slideSignTex}
        accent="#8ee6ff"
        onClick={() => openMarketGame('slide')}
      />
      <MarketGameSign
        position={[102.2, plazaY + 0.08, 29.4]}
        rotationY={Math.PI / 2}
        texture={catchSignTex}
        accent="#ffd86b"
        onClick={() => openMarketGame('catch')}
      />
      <MarketGameSign
        position={[103.0, plazaY + 0.08, 23.6]}
        rotationY={1.12}
        texture={cocoaSignTex}
        accent="#ffb870"
        onClick={() => openMarketGame('match')}
      />

      {/* === 6. OVERHEAD WARM FESTOON CANOPY (CHRISTKINDLMARKT GLOW) === */}
      <MarketFestoon from={[99.2, plazaY + 4.3, 17.5]} to={[cx, plazaY + 5.8, cz]} sag={0.75} bulbGeo={bulbGeo} bulbMats={bulbMats} />
      <MarketFestoon from={[116.8, plazaY + 4.3, 17.5]} to={[cx, plazaY + 5.8, cz]} sag={0.75} bulbGeo={bulbGeo} bulbMats={bulbMats} />
      <MarketFestoon from={[116.8, plazaY + 4.3, 34.8]} to={[cx, plazaY + 5.8, cz]} sag={0.75} bulbGeo={bulbGeo} bulbMats={bulbMats} />
      <MarketFestoon from={[97.4, plazaY + 3.9, 33.4]} to={[cx, plazaY + 5.8, cz]} sag={0.72} bulbGeo={bulbGeo} bulbMats={bulbMats} />
      <MarketFestoon from={[99.2, plazaY + 4.3, 17.5]} to={[116.8, plazaY + 4.3, 17.5]} sag={0.9} bulbGeo={bulbGeo} bulbMats={bulbMats} />
      <MarketFestoon from={[116.8, plazaY + 4.3, 17.5]} to={[116.8, plazaY + 4.3, 34.8]} sag={0.9} bulbGeo={bulbGeo} bulbMats={bulbMats} />

      {/* === 7. COZY MARKET BRAZIER, BENCHES, REINDEER, SNOWMEN & PROPS === */}
      {/* Crackling Stone Firepit Brazier */}
      <group position={[104.2, plazaY + 0.08, 27.6]}>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.62, 0.72, 0.68, 10]} />
          <meshStandardMaterial color="#4b5362" roughness={0.8} />
        </mesh>
        <mesh ref={fireRef} position={[0, 0.88, 0]}>
          <coneGeometry args={[0.38, 0.72, 8]} />
          <meshStandardMaterial color="#ffb452" emissive="#ff6b2b" emissiveIntensity={2.8} />
        </mesh>
      </group>

      {/* Cozy Wooden Benches around the plaza */}
      {[
        { pos: [108.0, plazaY + 0.08, 30.8] as [number, number, number], rot: 0 },
        { pos: [111.4, plazaY + 0.08, 25.8] as [number, number, number], rot: Math.PI / 2 },
      ].map((b, i) => (
        <group key={i} position={b.pos} rotation={[0, b.rot, 0]}>
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[2.0, 0.14, 0.62]} />
            <meshStandardMaterial color="#5c3621" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.72, -0.26]}>
            <boxGeometry args={[2.0, 0.44, 0.1]} />
            <meshStandardMaterial color="#4a2b1a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Festive holiday decorations */}
      <WorldModel
        src="/world/downloaded/light-up-reindeer.glb"
        position={[104.8, plazaY + 0.08, 21.8]}
        rotation={[0, -0.45, 0]}
        targetHeight={1.65}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/light-up-reindeer.glb"
        position={[111.4, plazaY + 0.08, 21.6]}
        rotation={[0, 0.55, 0]}
        targetHeight={1.65}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/snowman-poly.glb"
        position={[97.8, plazaY + 0.06, 31.8]}
        rotation={[0, 1.2, 0]}
        targetHeight={1.75}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/snowman-poly.glb"
        position={[109.2, plazaY + 0.08, 34.4]}
        rotation={[0, -2.1, 0]}
        targetHeight={1.7}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/letters-to-santa-mailbox.glb"
        position={[104.2, plazaY + 0.08, 20.6]}
        rotation={[0, 0.25, 0]}
        targetHeight={1.55}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/north-pole-sign-post.glb"
        position={[101.8, plazaY + 0.06, 36.2]}
        rotation={[0, -0.6, 0]}
        targetHeight={2.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/snow-fence-run.glb"
        position={[118.2, plazaY + 0.06, 22.8]}
        rotation={[0, Math.PI / 2, 0]}
        targetFootprint={4.2}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/snow-fence-run.glb"
        position={[118.2, plazaY + 0.06, 31.4]}
        rotation={[0, Math.PI / 2, 0]}
        targetFootprint={4.2}
        castShadow={false}
      />

      {/* Lively Market Villagers browsing stalls & sipping cocoa */}
      <MarketVillager position={[103.5, plazaY + 0.08, 24.4]} rotationY={-1.8} coat="#1e6e50" scarf="#ffd466" hat="#c92a49" hasMug phase={0.2} />
      <MarketVillager position={[111.8, plazaY + 0.08, 24.1]} rotationY={1.5} coat="#7a2e7d" scarf="#ff9ebb" hat="#ffe082" phase={1.1} />
      <MarketVillager position={[112.4, plazaY + 0.08, 29.4]} rotationY={1.7} coat="#2567a8" scarf="#ffe28a" hat="#c92a49" hasMug phase={2.0} />
      <MarketVillager position={[103.4, plazaY + 0.08, 30.2]} rotationY={-1.4} coat="#c92a49" scarf="#fff3c4" hat="#1e6e50" phase={3.1} />
      <MarketVillager position={[107.6, plazaY + 0.08, 22.1]} rotationY={0.1} coat="#d96b27" scarf="#fff3c4" hat="#2d5c9e" hasMug phase={4.0} />

      {/* Warm Market Canopy Glow (strictly 2 pointLights total for blazing FPS!) */}
      <pointLight position={[cx, plazaY + 6.2, cz]} color="#ffd49c" intensity={8.2} distance={34} decay={1.25} />
      <pointLight position={[104.2, plazaY + 1.8, 27.6]} color="#ff9648" intensity={3.8} distance={14} decay={1.5} />

      {/* Gentle Golden Market Sparkles */}
      <Sparkles
        count={28}
        scale={[18, 5.2, 16]}
        position={[cx, plazaY + 3.2, cz]}
        size={2.5}
        speed={0.2}
        color="#ffdf9e"
      />
    </group>
  );
}
