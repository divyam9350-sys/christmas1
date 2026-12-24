import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { MemoryRecord } from '../data/contentTypes';
import { getStoneTexture, getWoodTexture } from '../graphics/proceduralTextures';
import { useGameStore } from '../state/useGameStore';
import { getUprightImageUrl } from '../utils/photoOrientation';
import { MEMORY_CASTLE_CENTER, getTerrainHeight } from './terrainMath';
import { WorldModel } from './WorldModel';

const CASTLE_X = MEMORY_CASTLE_CENTER[0]; // -85
const CASTLE_Z = MEMORY_CASTLE_CENTER[1] - 0.5; // -90.5
const WALL_H = 8.4;
const CAROUSEL_RADIUS = 5.15;

export interface WallFrameSlot {
  index: number;
  position: [number, number, number];
  rotationY: number;
}

/**
 * 12 evenly spaced slots orbiting the central Starlight Memory Carousel.
 * Kept exported as CASTLE_WALL_SLOTS so PlayerAndCamera interaction opens the nearest memory.
 */
export const CASTLE_WALL_SLOTS: WallFrameSlot[] = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  return {
    index: i,
    position: [
      CASTLE_X + Math.sin(angle) * CAROUSEL_RADIUS,
      2.6 + (i % 2 === 0 ? 0.24 : -0.18),
      CASTLE_Z + Math.cos(angle) * CAROUSEL_RADIUS,
    ],
    rotationY: angle,
  };
});

/** Stained-glass lancet & rose window texture (jewel sapphire, rose-gold & candle amber). */
function createStainedGlassTexture(variant: 'lancet' | 'rose'): THREE.CanvasTexture {
  const W = variant === 'rose' ? 512 : 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (variant === 'rose') {
      const cx = W / 2;
      const cy = H / 2;
      const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, W * 0.5);
      bg.addColorStop(0, '#fff2c2');
      bg.addColorStop(0.28, '#ff9bb3');
      bg.addColorStop(0.62, '#4a68c7');
      bg.addColorStop(1, '#1a1f42');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 12 stained-glass cathedral petals
      ctx.strokeStyle = '#1b1d2e';
      ctx.lineWidth = 8;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 198, 120, 0.72)' : 'rgba(255, 125, 168, 0.65)';
        ctx.beginPath();
        ctx.ellipse(0, -135, 34, 86, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 224, 0, Math.PI * 2);
      ctx.strokeStyle = '#d4a64c';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5cf';
      ctx.fill();
      ctx.strokeStyle = '#b98934';
      ctx.lineWidth = 8;
      ctx.stroke();
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#698be6');
      grad.addColorStop(0.45, '#e899b5');
      grad.addColorStop(0.82, '#ffd485');
      grad.addColorStop(1, '#ffeec4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Diamond leaded glass lattice
      ctx.strokeStyle = 'rgba(22, 24, 38, 0.85)';
      ctx.lineWidth = 5;
      for (let y = -H; y < H * 2; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y + W);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(W, y);
        ctx.lineTo(0, y + W);
        ctx.stroke();
      }
      // Subtle top rosette circle
      ctx.beginPath();
      ctx.arc(W / 2, 108, 48, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 240, 190, 0.85)';
      ctx.fill();
      ctx.strokeStyle = '#1b1d2e';
      ctx.lineWidth = 7;
      ctx.stroke();
      // Center vertical mullion
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Marble compass floor inlay texture for the Castle rotunda. */
function createFloorCompassTexture(): THREE.CanvasTexture {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = S / 2;
    const cy = S / 2;
    // Deep sapphire-slate marble base
    const base = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.56);
    base.addColorStop(0, '#2c2540');
    base.addColorStop(0.55, '#1d253b');
    base.addColorStop(1, '#141c2e');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);

    // Subtle marble veining
    ctx.strokeStyle = 'rgba(255, 232, 200, 0.06)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      const sy = (i / 24) * S;
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(S * 0.3, sy + Math.sin(i) * 48, S * 0.65, sy - Math.cos(i) * 42, S, sy + Math.sin(i * 2) * 30);
      ctx.stroke();
    }

    // Concentric gilded compass rings
    [450, 390, 290, 260, 145].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(245, 205, 115, 0.8)' : 'rgba(255, 168, 198, 0.45)';
      ctx.lineWidth = idx === 0 || idx === 2 ? 7 : 3;
      ctx.stroke();
    });

    // 12-point star rays aligned with the 12 orbiting photos
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 205, 115, 0.55)' : 'rgba(255, 175, 202, 0.32)';
      ctx.beginPath();
      ctx.moveTo(0, -390);
      ctx.lineTo(14, -145);
      ctx.lineTo(0, -108);
      ctx.lineTo(-14, -145);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Placeholder card before photo finishes loading. */
function createPlaceholderPolaroid(index: number, title?: string): THREE.CanvasTexture {
  const W = 512;
  const H = 620;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, H * 0.78);
    grad.addColorStop(0, '#1e2748');
    grad.addColorStop(1, '#4b1a33');
    ctx.fillStyle = grad;
    ctx.fillRect(32, 32, W - 64, 466);
    ctx.strokeStyle = 'rgba(245, 205, 115, 0.7)';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, W - 84, 446);
    ctx.fillStyle = '#ffe5a3';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', W / 2, 260);
    ctx.fillStyle = '#3b2430';
    ctx.font = 'italic 600 26px Georgia, serif';
    ctx.fillText(title ? title.slice(0, 22) : `Memory ${index + 1}`, W / 2, 560);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Shared module-level cache so the 4 altar tapestries reuse the exact same GPU texture as the carousel (12 total instead of 16). */
const polaroidTexCache = new Map<string, THREE.CanvasTexture>();
const polaroidPromiseCache = new Map<string, Promise<THREE.CanvasTexture>>();

/** Fast offscreen blur via tiny 40x48 canvas downsample — 100× faster than ctx.filter='blur(20px)'. */
function drawFastBlurredBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  pad: number,
  winW: number,
  winH: number,
): void {
  const tw = 40;
  const th = 48;
  const tiny = document.createElement('canvas');
  tiny.width = tw;
  tiny.height = th;
  const tctx = tiny.getContext('2d');
  if (tctx) {
    const coverScale = Math.max(tw / img.naturalWidth, th / img.naturalHeight);
    const cw = img.naturalWidth * coverScale;
    const ch = img.naturalHeight * coverScale;
    tctx.drawImage(img, (tw - cw) / 2, (th - ch) / 2, cw, ch);
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tiny, pad - 6, pad - 6, winW + 12, winH + 12);
    ctx.fillStyle = 'rgba(20, 14, 28, 0.28)';
    ctx.fillRect(pad, pad, winW, winH);
    ctx.restore();
  }
}

/** Crisp floating Polaroid texture: cream card + gold inner hairline + upright uncropped photo + serif title. */
function createPolaroidMemoryTexture(
  img: HTMLImageElement,
  index: number,
  title?: string,
  dateLabel?: string,
): THREE.CanvasTexture {
  const W = 512;
  const H = 614;
  const pad = 28;
  const winW = W - pad * 2;
  const winH = 452;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Ivory archival Polaroid card
    const cardGrad = ctx.createLinearGradient(0, 0, W, H);
    cardGrad.addColorStop(0, '#fffaf1');
    cardGrad.addColorStop(1, '#f4e6d2');
    ctx.fillStyle = cardGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm rose-gold outer trim
    ctx.strokeStyle = 'rgba(204, 152, 76, 0.55)';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, W - 10, H - 10);

    // Photo window clip
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, winW, winH);
    ctx.clip();

    // Soft color-matched blurred fill (fast downsampled blur — zero main-thread hitch)
    drawFastBlurredBackground(ctx, img, pad, winW, winH);

    // Draw full upright uncropped photo cleanly inside window
    const fitScale = Math.min(winW / img.naturalWidth, winH / img.naturalHeight);
    const fw = img.naturalWidth * fitScale;
    const fh = img.naturalHeight * fitScale;
    ctx.drawImage(img, pad + (winW - fw) / 2, pad + (winH - fh) / 2, fw, fh);
    ctx.restore();

    // Fine gilded photo mat hairline
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad, pad, winW, winH);

    // Handwritten-style serif title on the bottom Polaroid margin
    ctx.fillStyle = '#381e2c';
    ctx.textAlign = 'center';
    ctx.font = 'italic 600 26px Georgia, serif';
    ctx.fillText((title || `Memory ${index + 1}`).slice(0, 26), W / 2, 532);

    ctx.fillStyle = '#9c6e46';
    ctx.font = '600 15px sans-serif';
    ctx.fillText(dateLabel || `♥  № ${String(index + 1).padStart(2, '0')}  ♥`, W / 2, 568);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function loadCachedPolaroidTexture(
  rawUrl: string,
  rotationDeg: number,
  index: number,
  title?: string,
  dateLabel?: string,
): Promise<THREE.CanvasTexture> {
  const key = `${rawUrl}|${rotationDeg}|${index}|${title ?? ''}|${dateLabel ?? ''}`;
  const cached = polaroidTexCache.get(key);
  if (cached) return Promise.resolve(cached);
  const inflight = polaroidPromiseCache.get(key);
  if (inflight) return inflight;

  const promise = getUprightImageUrl(rawUrl, rotationDeg).then(
    (url) =>
      new Promise<THREE.CanvasTexture>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const tex = createPolaroidMemoryTexture(img, index, title, dateLabel);
          polaroidTexCache.set(key, tex);
          polaroidPromiseCache.delete(key);
          resolve(tex);
        };
        img.onerror = (err) => {
          polaroidPromiseCache.delete(key);
          reject(err);
        };
        img.src = url;
      }),
  );
  polaroidPromiseCache.set(key, promise);
  return promise;
}

/** Shared upright texture loader hook for both floating Polaroids and grand altar tapestries. */
function useMemoryPolaroidTexture(
  memory: MemoryRecord | undefined,
  index: number,
): THREE.Texture {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const fallbackTex = useMemo(
    () => createPlaceholderPolaroid(index, memory?.title),
    [index, memory?.title],
  );

  useEffect(() => {
    const rawUrl = memory?.imageUrl?.trim();
    if (!rawUrl) {
      setTexture(null);
      return;
    }
    let cancelled = false;
    loadCachedPolaroidTexture(rawUrl, memory?.rotationDeg ?? 0, index, memory?.title, memory?.dateLabel)
      .then((tex) => {
        if (!cancelled) setTexture(tex);
      })
      .catch(() => {
        if (!cancelled) setTexture(null);
      });
    return () => {
      cancelled = true;
    };
  }, [memory?.imageUrl, memory?.rotationDeg, memory?.title, memory?.dateLabel, index]);

  useEffect(() => () => fallbackTex.dispose(), [fallbackTex]);

  return texture ?? fallbackTex;
}

/** Individual levitating double-sided Polaroid locket orbiting the central crystal heart.
 * Animated via parent's single batched useFrame (zero per-card hook overhead) and no shadow spam. */
function FloatingMemoryPolaroid({
  index,
  memory,
  angle,
  onSelect,
  cardRefCallback,
  hoveredIndex,
  setHoveredIndex,
  sharedGeos,
  sharedMats,
}: {
  index: number;
  memory?: MemoryRecord;
  angle: number;
  onSelect: () => void;
  cardRefCallback: (el: THREE.Group | null) => void;
  hoveredIndex: number | null;
  setHoveredIndex: (idx: number | null) => void;
  sharedGeos: {
    filament: THREE.CylinderGeometry;
    clasp: THREE.TorusGeometry;
    frame: THREE.BoxGeometry;
    photoPlane: THREE.PlaneGeometry;
    crystal: THREE.OctahedronGeometry;
  };
  sharedMats: {
    gold: THREE.MeshStandardMaterial;
    frameIdle: THREE.MeshStandardMaterial;
    frameHover: THREE.MeshStandardMaterial;
    crystalIdle: THREE.MeshStandardMaterial;
    crystalHover: THREE.MeshStandardMaterial;
  };
}) {
  const tex = useMemoryPolaroidTexture(memory, index);
  const hovered = hoveredIndex === index;

  const baseY = 2.6 + (index % 2 === 0 ? 0.24 : -0.18);
  const baseX = Math.sin(angle) * CAROUSEL_RADIUS;
  const baseZ = Math.cos(angle) * CAROUSEL_RADIUS;

  return (
    <group
      ref={cardRefCallback}
      position={[baseX, baseY, baseZ]}
      rotation={[0, angle, 0]}
      onClick={(e) => {
        e.stopPropagation();
        const st = useGameStore.getState();
        const modalOpen =
          st.showGallery || st.showMap || st.showTownNote || st.showSettings || st.showMarketGame;
        if (st.phase !== 'playing' || modalOpen) return;
        document.body.style.cursor = '';
        setHoveredIndex(null);
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        const st = useGameStore.getState();
        if (st.phase === 'playing') {
          setHoveredIndex(index);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHoveredIndex(null);
        document.body.style.cursor = '';
      }}
    >
      {/* Thin hanging golden silk filament up to the floating halo ring */}
      <mesh geometry={sharedGeos.filament} material={sharedMats.gold} position={[0, 1.32, 0]} />
      {/* Top golden locket clasp */}
      <mesh geometry={sharedGeos.clasp} material={sharedMats.gold} position={[0, 0.88, 0]} />
      {/* Ornate Rose-Gold Backing Frame */}
      <mesh geometry={sharedGeos.frame} material={hovered ? sharedMats.frameHover : sharedMats.frameIdle} />
      {/* Front Photo Surface */}
      <mesh geometry={sharedGeos.photoPlane} position={[0, 0, 0.034]}>
        <meshBasicMaterial map={tex} />
      </mesh>
      {/* Back Photo Surface (visible from inside looking out AND outside looking in!) */}
      <mesh geometry={sharedGeos.photoPlane} position={[0, 0, -0.034]} rotation={[0, Math.PI, 0]}>
        <meshBasicMaterial map={tex} />
      </mesh>
      {/* Dangling Rose-Crystal Teardrop Star Pendant underneath */}
      <mesh
        geometry={sharedGeos.crystal}
        material={hovered ? sharedMats.crystalHover : sharedMats.crystalIdle}
        position={[0, -1.04, 0]}
        rotation={[0, Math.PI / 4, 0]}
      />
    </group>
  );
}

/** Illuminated Royal Portrait Tapestry mounted in the vaulted North altar wall alcoves. */
function RoyalAltarTapestry({
  position,
  memory,
  index,
  onSelect,
}: {
  position: [number, number, number];
  memory?: MemoryRecord;
  index: number;
  onSelect: () => void;
}) {
  const tex = useMemoryPolaroidTexture(memory, index);
  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        const st = useGameStore.getState();
        const modalOpen =
          st.showGallery || st.showMap || st.showTownNote || st.showSettings || st.showMarketGame;
        if (st.phase !== 'playing' || modalOpen) return;
        document.body.style.cursor = '';
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (useGameStore.getState().phase === 'playing') {
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* Heavy gilded arch-backed wall frame */}
      <mesh>
        <boxGeometry args={[2.06, 2.48, 0.14]} />
        <meshStandardMaterial color="#d8a852" metalness={0.78} roughness={0.24} emissive="#ffb84d" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[1.9, 2.32, 0.06]} />
        <meshStandardMaterial color="#421226" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0, 0.085]}>
        <planeGeometry args={[1.76, 2.12]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      {/* Brass Gallery Crown Light */}
      <mesh position={[0, 1.34, 0.22]}>
        <boxGeometry args={[0.92, 0.08, 0.12]} />
        <meshStandardMaterial color="#ffe9b0" emissive="#ffc95e" emissiveIntensity={2.0} />
      </mesh>
    </group>
  );
}

/** Swooping fairy-tale turret roof profile built with LatheGeometry. */
function createTurretRoofGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, 5.4),
    new THREE.Vector2(0.28, 4.1),
    new THREE.Vector2(0.72, 2.75),
    new THREE.Vector2(1.32, 1.4),
    new THREE.Vector2(2.1, 0.35),
    new THREE.Vector2(2.45, 0.0),
    new THREE.Vector2(1.9, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/** Pointed Gothic Cathedral Archway built with ExtrudeGeometry + bevel. */
function createGothicArchGeometry(): THREE.ExtrudeGeometry {
  const outerW = 3.85;
  const innerW = 2.42;
  const shape = new THREE.Shape();
  shape.moveTo(-outerW, 0);
  shape.lineTo(-outerW, 4.2);
  shape.quadraticCurveTo(-outerW * 0.9, 7.1, 0, 8.2);
  shape.quadraticCurveTo(outerW * 0.9, 7.1, outerW, 4.2);
  shape.lineTo(outerW, 0);
  shape.lineTo(innerW, 0);
  shape.lineTo(innerW, 3.8);
  shape.quadraticCurveTo(innerW * 0.85, 5.75, 0, 6.55);
  shape.quadraticCurveTo(-innerW * 0.85, 5.75, -innerW, 3.8);
  shape.lineTo(-innerW, 0);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 1.5,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
}

/** Faceted crystal heart centerpiece inside the floating astrolabe. */
function createCrystalHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.58);
  s.bezierCurveTo(0.68, -0.14, 0.78, 0.52, 0.34, 0.64);
  s.bezierCurveTo(0.12, 0.7, 0.02, 0.48, 0, 0.38);
  s.bezierCurveTo(-0.02, 0.48, -0.12, 0.7, -0.34, 0.64);
  s.bezierCurveTo(-0.78, 0.52, -0.68, -0.14, 0, -0.58);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
}

/** Draped golden fairy-light garland curve between two interior points. */
function createGarlandTube(a: THREE.Vector3, b: THREE.Vector3, sag = 0.8): THREE.TubeGeometry {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([a, mid, b]);
  return new THREE.TubeGeometry(curve, 14, 0.035, 6, false);
}

/**
 * Redesigned Fairy-Tale Memory Gallery Castle & Floating Starlight Memory Carousel at (-85, -90).
 * Keeps the exact interior walkable bounds (-95.8..-74.2, -101.4..-79.8) so all collisions match cleanly.
 */
export function MemoryGalleryCastle() {
  const stoneTex = useMemo(() => getStoneTexture(6), []);
  const woodTex = useMemo(() => getWoodTexture('#4e2b1a', 2, 3), []);
  const floorCompassTex = useMemo(() => createFloorCompassTexture(), []);
  const lancetGlassTex = useMemo(() => createStainedGlassTexture('lancet'), []);
  const roseGlassTex = useMemo(() => createStainedGlassTexture('rose'), []);
  const turretRoofGeo = useMemo(() => createTurretRoofGeometry(), []);
  const gothicArchGeo = useMemo(() => createGothicArchGeometry(), []);
  const heartGeo = useMemo(() => createCrystalHeartGeometry(), []);

  const garlands = useMemo(() => {
    const hub = new THREE.Vector3(0, 6.2, 0);
    return [
      createGarlandTube(hub, new THREE.Vector3(-8.8, 7.2, -8.8), 1.15),
      createGarlandTube(hub, new THREE.Vector3(8.8, 7.2, -8.8), 1.15),
      createGarlandTube(hub, new THREE.Vector3(-8.8, 7.2, 8.8), 1.15),
      createGarlandTube(hub, new THREE.Vector3(8.8, 7.2, 8.8), 1.15),
    ];
  }, []);

  // Shared Polaroid geometries & materials across all 12 cards (reduces draw setup & memory)
  const cardGeos = useMemo(
    () => ({
      filament: new THREE.CylinderGeometry(0.012, 0.012, 1.15, 6),
      clasp: new THREE.TorusGeometry(0.09, 0.022, 6, 14),
      frame: new THREE.BoxGeometry(1.46, 1.74, 0.06),
      photoPlane: new THREE.PlaneGeometry(1.34, 1.61),
      crystal: new THREE.OctahedronGeometry(0.1, 0),
      crownBulb: new THREE.SphereGeometry(0.11, 8, 8),
    }),
    [],
  );
  const cardMats = useMemo(
    () => ({
      gold: new THREE.MeshStandardMaterial({ color: '#f5cd73', metalness: 0.85, roughness: 0.2, emissive: '#ffbe55', emissiveIntensity: 0.45 }),
      frameIdle: new THREE.MeshStandardMaterial({ color: '#d6a45c', metalness: 0.78, roughness: 0.24, emissive: '#ffb84d', emissiveIntensity: 0.16 }),
      frameHover: new THREE.MeshStandardMaterial({ color: '#ffe099', metalness: 0.78, roughness: 0.24, emissive: '#ff9fb8', emissiveIntensity: 0.55 }),
      crystalIdle: new THREE.MeshStandardMaterial({ color: '#ffb7cf', emissive: '#ff6e9c', emissiveIntensity: 1.3, roughness: 0.15, metalness: 0.25 }),
      crystalHover: new THREE.MeshStandardMaterial({ color: '#ffb7cf', emissive: '#ff6e9c', emissiveIntensity: 2.3, roughness: 0.15, metalness: 0.25 }),
      crownBulb: new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffd06b', emissiveIntensity: 2.6 }),
      stoneMerlon: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#b4c0d4', roughness: 0.78 }),
      stonePilaster: new THREE.MeshStandardMaterial({ map: stoneTex, color: '#b2bdd1', roughness: 0.75 }),
    }),
    [stoneTex],
  );

  useEffect(() => {
    return () => {
      floorCompassTex.dispose();
      lancetGlassTex.dispose();
      roseGlassTex.dispose();
      turretRoofGeo.dispose();
      gothicArchGeo.dispose();
      heartGeo.dispose();
      garlands.forEach((g) => g.dispose());
      Object.values(cardGeos).forEach((g) => g.dispose());
      Object.values(cardMats).forEach((m) => m.dispose());
    };
  }, [floorCompassTex, lancetGlassTex, roseGlassTex, turretRoofGeo, gothicArchGeo, heartGeo, garlands, cardGeos, cardMats]);

  const memories = useGameStore((s) => s.memories);
  const openGallery = useGameStore((s) => s.openGallery);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const hoveredCardRef = useRef<number | null>(null);
  hoveredCardRef.current = hoveredCard;

  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const carouselRef = useRef<THREE.Group>(null);
  const cardRefs = useRef<Array<THREE.Group | null>>([]);
  const heartRef = useRef<THREE.Group>(null);
  const astroOuterRef = useRef<THREE.Mesh>(null);
  const astroInnerRef = useRef<THREE.Mesh>(null);
  const pennantRefs = useRef<Array<THREE.Mesh | null>>([]);

  const floorY = getTerrainHeight(MEMORY_CASTLE_CENTER[0], MEMORY_CASTLE_CENTER[1]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const [px, , pz] = useGameStore.getState().playerPosition;
    const distToCastle = Math.hypot(px - CASTLE_X, pz - CASTLE_Z);
    if (distToCastle > 70) return;

    const distToGate = Math.hypot(px - CASTLE_X, pz - -80.4);
    const inside = px >= -95.4 && px <= -74.6 && pz >= -100.8 && pz <= -79.2;
    const shouldOpen = distToGate < 11.5 || inside;
    const targetRot = shouldOpen ? 1.48 : 0;

    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(leftDoorRef.current.rotation.y, -targetRot, Math.min(1, delta * 4.2));
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(rightDoorRef.current.rotation.y, targetRot, Math.min(1, delta * 4.2));
    }

    // Slow dreamy rotation for the floating Starlight Memory Carousel
    if (carouselRef.current) {
      carouselRef.current.rotation.y += delta * 0.14;
    }

    // Batched gentle bob, sway & hover scale across all 12 Polaroids (1 loop instead of 12 useFrames)
    const activeHover = hoveredCardRef.current;
    for (let i = 0; i < cardRefs.current.length; i++) {
      const card = cardRefs.current[i];
      if (!card) continue;
      const baseY = 2.6 + (i % 2 === 0 ? 0.24 : -0.18);
      card.position.y = baseY + Math.sin(t * 1.15 + i * 0.9) * 0.12;
      card.rotation.z = Math.sin(t * 0.8 + i * 1.3) * 0.032;
      const targetScale = activeHover === i ? 1.12 : 1.0;
      const s = THREE.MathUtils.lerp(card.scale.x, targetScale, 0.14);
      card.scale.setScalar(s);
    }

    // Levitating rose-crystal heart & spinning brass astrolabe rings
    if (heartRef.current) {
      heartRef.current.rotation.y = t * 0.65;
      heartRef.current.position.y = 2.45 + Math.sin(t * 1.4) * 0.12;
      const pulse = 1 + Math.sin(t * 2.2) * 0.055;
      heartRef.current.scale.setScalar(pulse);
    }
    if (astroOuterRef.current) {
      astroOuterRef.current.rotation.z = t * 0.4;
      astroOuterRef.current.rotation.x = Math.sin(t * 0.35) * 0.35;
    }
    if (astroInnerRef.current) {
      astroInnerRef.current.rotation.y = -t * 0.55;
      astroInnerRef.current.rotation.x = 0.65;
    }

    // Fluttering royal silk pennants atop the 4 corner spires
    for (let i = 0; i < pennantRefs.current.length; i++) {
      const m = pennantRefs.current[i];
      if (m) m.rotation.y = Math.sin(t * 3.1 + i * 1.4) * 0.22;
    }
  });

  const frameCount = Math.max(8, Math.min(12, memories.length || 12));

  // Signature 4 altar portraits framed behind the carousel
  const altarIndices = [0, 3, 4, 11];

  return (
    <group name="MemoryGalleryCastle">
      {/* === 1. INTERIOR POLISHED MARBLE FLOOR, COMPASS INLAY & CRIMSON RUNNER === */}
      <mesh position={[CASTLE_X, floorY + 0.03, CASTLE_Z]} receiveShadow>
        <boxGeometry args={[20.8, 0.08, 21.0]} />
        <meshStandardMaterial map={floorCompassTex} roughness={0.28} metalness={0.22} />
      </mesh>
      {/* Crimson Royal Carpet Runner from outer steps straight to the Memory Carousel Dais */}
      <mesh position={[CASTLE_X, floorY + 0.075, -83.8]} receiveShadow>
        <boxGeometry args={[4.1, 0.025, 11.4]} />
        <meshStandardMaterial color="#8c162e" roughness={0.86} />
      </mesh>
      {/* Gold Carpet Borders */}
      {[-2.08, 2.08].map((ox, i) => (
        <mesh key={i} position={[CASTLE_X + ox, floorY + 0.082, -83.8]}>
          <boxGeometry args={[0.14, 0.02, 11.4]} />
          <meshStandardMaterial color="#e6ba5e" metalness={0.78} roughness={0.26} />
        </mesh>
      ))}
      {/* Glowing entrance marble steps */}
      <mesh position={[CASTLE_X, floorY + 0.05, -77.6]} receiveShadow>
        <boxGeometry args={[6.4, 0.14, 2.2]} />
        <meshStandardMaterial map={stoneTex} color="#a7b2c7" roughness={0.62} />
      </mesh>

      {/* === 2. CENTRAL TIERED MARBLE DAIS, LEVITATING CRYSTAL HEART & ASTROLABE === */}
      <group position={[CASTLE_X, floorY, CASTLE_Z]}>
        {/* Low stepped marble platform (small radius so player walks freely all around the carousel!) */}
        <mesh position={[0, 0.14, 0]} receiveShadow>
          <cylinderGeometry args={[1.45, 1.72, 0.28, 28]} />
          <meshStandardMaterial color="#e8dfec" roughness={0.34} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.34, 0]} receiveShadow>
          <cylinderGeometry args={[0.92, 1.15, 0.2, 24]} />
          <meshStandardMaterial color="#fff4df" roughness={0.3} metalness={0.16} />
        </mesh>
        {/* Inlaid Rose-Gold Base Ring */}
        <mesh position={[0, 0.285, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.45, 0.05, 8, 36]} />
          <meshStandardMaterial color="#f5cd73" metalness={0.85} roughness={0.2} emissive="#ffb84d" emissiveIntensity={0.45} />
        </mesh>
        {/* Sculpted Pedestal Column */}
        <mesh position={[0, 0.92, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.42, 1.1, 16]} />
          <meshStandardMaterial color="#efe5f4" roughness={0.32} metalness={0.14} />
        </mesh>
        <mesh position={[0, 1.48, 0]}>
          <torusGeometry args={[0.38, 0.06, 10, 24]} />
          <meshStandardMaterial color="#f5cd73" metalness={0.86} roughness={0.2} />
        </mesh>

        {/* Floating Faceted Rose-Crystal Heart (click to open Gallery!) */}
        <group
          ref={heartRef}
          position={[0, 2.45, 0]}
          onClick={(e) => {
            e.stopPropagation();
            const st = useGameStore.getState();
            const modalOpen =
              st.showGallery || st.showMap || st.showTownNote || st.showSettings || st.showMarketGame;
            if (st.phase !== 'playing' || modalOpen) return;
            document.body.style.cursor = '';
            openGallery(0);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (useGameStore.getState().phase === 'playing') {
              document.body.style.cursor = 'pointer';
            }
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        >
          <mesh geometry={heartGeo} position={[0, 0, -0.12]}>
            {/* Lightweight glowing crystal shader — NO transmission render pass! */}
            <meshStandardMaterial
              color="#ff9ec2"
              emissive="#ff477e"
              emissiveIntensity={1.65}
              roughness={0.14}
              metalness={0.32}
              transparent
              opacity={0.9}
            />
          </mesh>
          {/* Orbiting Gold Astrolabe Gyroscope Rings */}
          <mesh ref={astroOuterRef}>
            <torusGeometry args={[1.18, 0.032, 8, 40]} />
            <meshStandardMaterial color="#ffd778" metalness={0.9} roughness={0.16} emissive="#ffbe55" emissiveIntensity={0.5} />
          </mesh>
          <mesh ref={astroInnerRef}>
            <torusGeometry args={[0.92, 0.025, 8, 36]} />
            <meshStandardMaterial color="#ffc4d6" metalness={0.85} roughness={0.2} emissive="#ff7ca3" emissiveIntensity={0.45} />
          </mesh>
        </group>

        {/* === 3. LEVITATING STARLIGHT MEMORY CAROUSEL (ALL 12 REAL PHOTOS ORBITING IN 360°!) === */}
        <group ref={carouselRef}>
          {/* Upper Gilded Carousel Crown Ring holding all hanging silk filaments */}
          <mesh position={[0, 4.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[CAROUSEL_RADIUS, 0.085, 10, 56]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.88} roughness={0.2} emissive="#ffb84d" emissiveIntensity={0.42} />
          </mesh>
          <mesh position={[0, 4.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[CAROUSEL_RADIUS - 0.16, 0.035, 8, 56]} />
            <meshStandardMaterial color="#ffd8e8" emissive="#ff8cb4" emissiveIntensity={1.15} />
          </mesh>

          {/* 12 Fairy-Light Bulbs sharing one geometry & material */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh
                key={i}
                geometry={cardGeos.crownBulb}
                material={cardMats.crownBulb}
                position={[
                  Math.sin(a) * CAROUSEL_RADIUS,
                  4.15,
                  Math.cos(a) * CAROUSEL_RADIUS,
                ]}
              />
            );
          })}

          {/* All 12 Double-Sided Floating Polaroid Lockets */}
          {Array.from({ length: frameCount }, (_, i) => (
            <FloatingMemoryPolaroid
              key={i}
              index={i}
              memory={memories[i]}
              angle={(i / frameCount) * Math.PI * 2}
              onSelect={() => openGallery(i)}
              cardRefCallback={(el) => {
                cardRefs.current[i] = el;
              }}
              hoveredIndex={hoveredCard}
              setHoveredIndex={setHoveredCard}
              sharedGeos={cardGeos}
              sharedMats={cardMats}
            />
          ))}
        </group>

        {/* Draped Golden Starlight Garlands from Central Chandelier Hub to all 4 Corners */}
        {garlands.map((tubeGeo, i) => (
          <mesh key={i} geometry={tubeGeo}>
            <meshStandardMaterial color="#ffd77d" emissive="#ffb84d" emissiveIntensity={1.1} metalness={0.75} roughness={0.25} />
          </mesh>
        ))}

        {/* Single warm central Rotunda Light (half the per-pixel light shading cost!) */}
        <pointLight position={[0, 5.4, -0.6]} color="#ffd8b0" intensity={7.0} distance={28} decay={1.35} />

        {/* Central Grand Chandelier Crown above the Carousel */}
        <group position={[0, 6.2, 0]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
            <torusGeometry args={[1.55, 0.08, 10, 32]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.86} roughness={0.2} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.55, -0.25, Math.sin(a) * 1.55]}>
                <sphereGeometry args={[0.13, 8, 8]} />
                <meshStandardMaterial color="#fff3cf" emissive="#ffc45c" emissiveIntensity={3.0} />
              </mesh>
            );
          })}
        </group>

        {/* Interior Velvet Gallery Benches positioned comfortably along Left & Right walls */}
        {[-7.9, 7.9].map((bx, i) => (
          <group key={i} position={[bx, 0.08, 2.2]}>
            <mesh position={[0, 0.38, 0]}>
              <boxGeometry args={[1.15, 0.24, 3.2]} />
              <meshStandardMaterial color="#7a152e" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <boxGeometry args={[1.05, 0.06, 3.1]} />
              <meshStandardMaterial color="#e0b25b" metalness={0.78} roughness={0.26} />
            </mesh>
            {[-1.3, 1.3].map((lz, j) => (
              <mesh key={j} position={[0, 0.14, lz]}>
                <boxGeometry args={[0.92, 0.28, 0.16]} />
                <meshStandardMaterial color="#422618" roughness={0.65} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Interior Tall Stone Pilasters flanking the wall niches */}
        {[-9.1, -3.2, 3.2, 9.1].map((pz, i) => (
          <group key={`pil-${i}`}>
            <mesh material={cardMats.stonePilaster} position={[-9.35, WALL_H / 2, pz]}>
              <boxGeometry args={[0.6, WALL_H, 0.6]} />
            </mesh>
            <mesh material={cardMats.stonePilaster} position={[9.35, WALL_H / 2, pz]}>
              <boxGeometry args={[0.6, WALL_H, 0.6]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 4. EXTERIOR & INTERIOR STONE CASTLE WALLS (exact STATIC_BOX_COLLIDERS match!) === */}
      {/* Back Wall (-100.5) */}
      <mesh position={[CASTLE_X, floorY + WALL_H / 2, -100.5]} castShadow receiveShadow>
        <boxGeometry args={[21.6, WALL_H, 1.4]} />
        <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
      </mesh>
      {/* Left Wall (-95.1) */}
      <mesh position={[-95.1, floorY + WALL_H / 2, CASTLE_Z]} castShadow receiveShadow>
        <boxGeometry args={[1.4, WALL_H, 21.4]} />
        <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
      </mesh>
      {/* Right Wall (-74.9) */}
      <mesh position={[-74.9, floorY + WALL_H / 2, CASTLE_Z]} castShadow receiveShadow>
        <boxGeometry args={[1.4, WALL_H, 21.4]} />
        <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
      </mesh>
      {/* Front-Left Wall (-95.8..-87.4) */}
      <mesh position={[-91.6, floorY + WALL_H / 2, -80.5]} castShadow receiveShadow>
        <boxGeometry args={[8.4, WALL_H, 1.4]} />
        <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
      </mesh>
      {/* Front-Right Wall (-82.6..-74.2) */}
      <mesh position={[-78.4, floorY + WALL_H / 2, -80.5]} castShadow receiveShadow>
        <boxGeometry args={[8.4, WALL_H, 1.4]} />
        <meshStandardMaterial map={stoneTex} color="#9aa6ba" roughness={0.82} />
      </mesh>
      {/* Upper Front Wall Header above the Gothic Archway */}
      <mesh position={[CASTLE_X, floorY + 7.2, -80.5]} castShadow>
        <boxGeometry args={[5.4, 2.4, 1.45]} />
        <meshStandardMaterial map={stoneTex} color="#a6b2c7" roughness={0.8} />
      </mesh>

      {/* Ornate Stone Trim Cornice Band wrapping the entire Castle */}
      {[
        { pos: [CASTLE_X, floorY + WALL_H + 0.1, -100.5] as [number, number, number], size: [22.4, 0.55, 2.0] as [number, number, number] },
        { pos: [-95.1, floorY + WALL_H + 0.1, CASTLE_Z] as [number, number, number], size: [2.0, 0.55, 22.2] as [number, number, number] },
        { pos: [-74.9, floorY + WALL_H + 0.1, CASTLE_Z] as [number, number, number], size: [2.0, 0.55, 22.2] as [number, number, number] },
        { pos: [CASTLE_X, floorY + WALL_H + 0.1, -80.5] as [number, number, number], size: [22.4, 0.55, 2.0] as [number, number, number] },
      ].map((b, i) => (
        <mesh key={i} position={b.pos} castShadow>
          <boxGeometry args={b.size} />
          <meshStandardMaterial color="#cfd7e6" roughness={0.7} />
        </mesh>
      ))}

      {/* Crenellated Castle Battlements (Merlons) along all 4 Roofline Parapets (shared material, no shadow spam) */}
      {[-8, -5.5, -3, 0, 3, 5.5, 8].map((offset, i) => (
        <group key={`merlon-${i}`}>
          <mesh material={cardMats.stoneMerlon} position={[CASTLE_X + offset, floorY + WALL_H + 0.72, -100.5]}>
            <boxGeometry args={[1.3, 0.85, 1.1]} />
          </mesh>
          <mesh material={cardMats.stoneMerlon} position={[CASTLE_X + offset, floorY + WALL_H + 0.72, -80.5]}>
            <boxGeometry args={[1.3, 0.85, 1.1]} />
          </mesh>
          <mesh material={cardMats.stoneMerlon} position={[-95.1, floorY + WALL_H + 0.72, CASTLE_Z + offset]}>
            <boxGeometry args={[1.1, 0.85, 1.3]} />
          </mesh>
          <mesh material={cardMats.stoneMerlon} position={[-74.9, floorY + WALL_H + 0.72, CASTLE_Z + offset]}>
            <boxGeometry args={[1.1, 0.85, 1.3]} />
          </mesh>
        </group>
      ))}

      {/* Glowing Stained-Glass Rose Window on Grand South Façade + Back North Altar */}
      <mesh position={[CASTLE_X, floorY + 7.45, -79.24]}>
        <circleGeometry args={[0.98, 28]} />
        <meshBasicMaterial map={roseGlassTex} />
      </mesh>
      <mesh position={[CASTLE_X, floorY + 7.45, -79.27]}>
        <torusGeometry args={[1.03, 0.11, 10, 28]} />
        <meshStandardMaterial color="#f5cd73" metalness={0.82} roughness={0.24} />
      </mesh>
      <mesh position={[CASTLE_X, floorY + 6.45, -99.72]}>
        <circleGeometry args={[1.75, 28]} />
        <meshBasicMaterial map={roseGlassTex} />
      </mesh>
      <mesh position={[CASTLE_X, floorY + 6.45, -99.74]}>
        <torusGeometry args={[1.8, 0.13, 10, 28]} />
        <meshStandardMaterial color="#f5cd73" metalness={0.82} roughness={0.24} />
      </mesh>

      {/* Tall Lancet Stained-Glass Windows lining Left & Right Walls (inside & outside visible!) */}
      {[-95.8, -90.5, -85.2].map((wz, i) => (
        <group key={`win-${i}`}>
          <mesh position={[-95.82, floorY + 4.35, wz]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.95, 4.4]} />
            <meshBasicMaterial map={lancetGlassTex} />
          </mesh>
          <mesh position={[-94.36, floorY + 4.35, wz]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.95, 4.4]} />
            <meshBasicMaterial map={lancetGlassTex} />
          </mesh>
          <mesh position={[-74.18, floorY + 4.35, wz]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.95, 4.4]} />
            <meshBasicMaterial map={lancetGlassTex} />
          </mesh>
          <mesh position={[-75.64, floorY + 4.35, wz]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.95, 4.4]} />
            <meshBasicMaterial map={lancetGlassTex} />
          </mesh>
        </group>
      ))}

      {/* === 5. GRAND POINTED GOTHIC ENTRANCE ARCHWAY & SWINGING ROYAL DOORS === */}
      <mesh
        geometry={gothicArchGeo}
        position={[CASTLE_X, floorY, -80.95]}
        castShadow
      >
        <meshStandardMaterial map={stoneTex} color="#c0cadc" roughness={0.74} />
      </mesh>
      {/* Glowing Gilded Keystone Star atop the Archway */}
      <mesh position={[CASTLE_X, floorY + 6.26, -79.24]} rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#ffe599" emissive="#ffc44d" emissiveIntensity={2.6} />
      </mesh>

      {/* Ornate Double Oak-and-Brass Castle Doors */}
      <group position={[-87.3, floorY, -80.5]} ref={leftDoorRef}>
        <mesh position={[1.12, 2.4, 0]} castShadow>
          <boxGeometry args={[2.22, 4.8, 0.24]} />
          <meshStandardMaterial map={woodTex} roughness={0.72} />
        </mesh>
        <mesh position={[1.75, 2.15, 0.14]}>
          <torusGeometry args={[0.14, 0.032, 8, 16]} />
          <meshStandardMaterial color="#f5cd73" metalness={0.9} roughness={0.18} />
        </mesh>
        {[1.1, 2.4, 3.7].map((hy, j) => (
          <mesh key={j} position={[0.75, hy, 0.13]}>
            <boxGeometry args={[1.35, 0.12, 0.04]} />
            <meshStandardMaterial color="#2b2f3d" metalness={0.8} roughness={0.32} />
          </mesh>
        ))}
      </group>
      <group position={[-82.7, floorY, -80.5]} ref={rightDoorRef}>
        <mesh position={[-1.12, 2.4, 0]} castShadow>
          <boxGeometry args={[2.22, 4.8, 0.24]} />
          <meshStandardMaterial map={woodTex} roughness={0.72} />
        </mesh>
        <mesh position={[-1.75, 2.15, 0.14]}>
          <torusGeometry args={[0.14, 0.032, 8, 16]} />
          <meshStandardMaterial color="#f5cd73" metalness={0.9} roughness={0.18} />
        </mesh>
        {[1.1, 2.4, 3.7].map((hy, j) => (
          <mesh key={j} position={[-0.75, hy, 0.13]}>
            <boxGeometry args={[1.35, 0.12, 0.04]} />
            <meshStandardMaterial color="#2b2f3d" metalness={0.8} roughness={0.32} />
          </mesh>
        ))}
      </group>

      {/* === 6. ROYAL SLATE-BLUE PITCHED ROOF, STARLIGHT GLASS DOME & SOARING CENTRAL SPIRE === */}
      <group position={[CASTLE_X, floorY + WALL_H, CASTLE_Z]}>
        {/* Wide sloped slate mansard roof collar */}
        <mesh position={[0, 1.35, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <cylinderGeometry args={[9.2, 15.6, 2.8, 4]} />
          <meshStandardMaterial color="#1f345d" roughness={0.58} metalness={0.22} />
        </mesh>
        {/* Translucent Glowing Crystal Starlight Conservatory Dome (lightweight standard shader) */}
        <mesh position={[0, 2.6, 0]}>
          <sphereGeometry args={[5.9, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#a9d4ff"
            emissive="#4a79c9"
            emissiveIntensity={0.48}
            transparent
            opacity={0.42}
            depthWrite={false}
            roughness={0.14}
            metalness={0.22}
          />
        </mesh>
        {/* Gilded Ribbed Dome Meridians */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 2.6, 0]} rotation={[0, (i / 4) * Math.PI, 0]}>
            <torusGeometry args={[5.95, 0.09, 8, 36, Math.PI]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.86} roughness={0.22} />
          </mesh>
        ))}
        {/* Soaring Central Fairy-Tale Clock/Star Belfry Spire */}
        <mesh position={[0, 8.6, 0]} castShadow>
          <cylinderGeometry args={[1.25, 1.55, 3.2, 12]} />
          <meshStandardMaterial color="#d2dcef" roughness={0.62} />
        </mesh>
        <mesh geometry={turretRoofGeo} position={[0, 10.1, 0]} scale={[0.92, 1.18, 0.92]} castShadow>
          <meshStandardMaterial color="#1c3569" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 16.5, 0]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial color="#ffe89c" emissive="#ffc44d" emissiveIntensity={3.2} />
        </mesh>
      </group>

      {/* === 7. FOUR LAYERED FAIRY-TALE CORNER TURRETS WITH SWOOPING SPIRES & PENNANTS === */}
      {[
        [-95.3, -100.6],
        [-74.7, -100.6],
        [-95.3, -80.4],
        [-74.7, -80.4],
      ].map(([tx, tz], idx) => (
        <group key={idx} position={[tx, floorY, tz]}>
          {/* Tapered Stone Turret Shaft */}
          <mesh position={[0, 5.2, 0]} castShadow>
            <cylinderGeometry args={[1.75, 2.05, 10.4, 16]} />
            <meshStandardMaterial map={stoneTex} color="#a4b0c7" roughness={0.78} />
          </mesh>
          {/* Decorative Corbel Collar */}
          <mesh position={[0, 10.35, 0]}>
            <cylinderGeometry args={[2.18, 1.8, 0.85, 16]} />
            <meshStandardMaterial color="#cfd8e8" roughness={0.65} />
          </mesh>
          {/* Glowing Belfry Lantern Drum */}
          <mesh position={[0, 11.2, 0]}>
            <cylinderGeometry args={[1.45, 1.55, 1.05, 12]} />
            <meshStandardMaterial color="#ffe2a8" emissive="#ffb44f" emissiveIntensity={1.6} />
          </mesh>
          {/* Swooping Royal Blue Lathe Roof */}
          <mesh geometry={turretRoofGeo} position={[0, 11.65, 0]} castShadow>
            <meshStandardMaterial color="#1d3c74" roughness={0.48} metalness={0.22} />
          </mesh>
          {/* Soft Snow Rim Accent */}
          <mesh position={[0, 11.72, 0]}>
            <torusGeometry args={[2.1, 0.16, 8, 24]} />
            <meshStandardMaterial color="#f2f7ff" roughness={0.78} />
          </mesh>
          {/* Finial Mast & Fluttering Crimson Silk Pennant */}
          <mesh position={[0, 17.5, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 1.4, 8]} />
            <meshStandardMaterial color="#f5cd73" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh
            ref={(el) => {
              pennantRefs.current[idx] = el;
            }}
            position={[0.62, 17.9, 0]}
          >
            <planeGeometry args={[1.25, 0.42]} />
            <meshStandardMaterial color="#b91e3a" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* === 8. GRAND NORTH ALTAR: 4 SIGNATURE ROYAL PORTRAITS + COZY FIREPLACE === */}
      <RoyalAltarTapestry position={[-91.4, floorY + 2.85, -99.65]} memory={memories[altarIndices[0]]} index={altarIndices[0]} onSelect={() => openGallery(altarIndices[0])} />
      <RoyalAltarTapestry position={[-88.6, floorY + 3.05, -99.65]} memory={memories[altarIndices[1]]} index={altarIndices[1]} onSelect={() => openGallery(altarIndices[1])} />
      <RoyalAltarTapestry position={[-81.4, floorY + 3.05, -99.65]} memory={memories[altarIndices[2]]} index={altarIndices[2]} onSelect={() => openGallery(altarIndices[2])} />
      <RoyalAltarTapestry position={[-78.6, floorY + 2.85, -99.65]} memory={memories[altarIndices[3]]} index={altarIndices[3]} onSelect={() => openGallery(altarIndices[3])} />

      <WorldModel
        src="/world/props/christmas-fireplace.glb"
        position={[CASTLE_X, floorY + 0.08, -98.7]}
        targetHeight={1.95}
        castShadow={false}
      />
      <WorldModel
        src="/world/props/advent-candle-wreath.glb"
        position={[CASTLE_X, floorY + 5.65, -79.45]}
        rotation={[Math.PI / 2, 0, 0]}
        targetFootprint={1.65}
        castShadow={false}
      />

      {/* === 9. DOWNLOADED POLYFORK MEDIEVAL & FESTIVE EXTERIOR DRESSING === */}
      <WorldModel
        src="/world/downloaded/castle-gatehouse.glb"
        position={[-98.4, floorY, -79.8]}
        rotation={[0, 0.14, 0]}
        targetFootprint={5.8}
      />
      <WorldModel
        src="/world/downloaded/castle-gatehouse.glb"
        position={[-71.6, floorY, -79.8]}
        rotation={[0, -0.14, 0]}
        targetFootprint={5.8}
      />
      <WorldModel
        src="/world/downloaded/castle-round-tower.glb"
        position={[-100.8, floorY, -97.6]}
        targetHeight={14.5}
      />
      <WorldModel
        src="/world/downloaded/castle-round-tower.glb"
        position={[-69.2, floorY, -97.6]}
        targetHeight={14.5}
      />
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[-89.0, floorY, -74.6]}
        targetHeight={3.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/garland-lamp-post.glb"
        position={[-81.0, floorY, -74.6]}
        targetHeight={3.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/light-up-reindeer.glb"
        position={[-89.6, floorY, -76.8]}
        rotation={[0, 0.55, 0]}
        targetHeight={1.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/light-up-reindeer.glb"
        position={[-80.4, floorY, -76.8]}
        rotation={[0, -0.55, 0]}
        targetHeight={1.6}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/wrapped-present-pile.glb"
        position={[-88.6, floorY + 0.04, -81.8]}
        targetFootprint={1.5}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/wrapped-present-pile.glb"
        position={[-81.4, floorY + 0.04, -81.8]}
        targetFootprint={1.5}
        castShadow={false}
      />

      {/* Swirling Champagne & Rose-Gold Starlight Motes inside the Rotunda */}
      <Sparkles
        count={30}
        scale={[15, 5.2, 15]}
        position={[CASTLE_X, floorY + 3.1, CASTLE_Z]}
        size={2.6}
        speed={0.22}
        color="#ffd4a3"
      />
      <Sparkles
        count={16}
        scale={[7, 3.6, 7]}
        position={[CASTLE_X, floorY + 2.6, CASTLE_Z]}
        size={3.0}
        speed={0.35}
        color="#ffa6c8"
      />
    </group>
  );
}
