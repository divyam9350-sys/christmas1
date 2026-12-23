import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GOLDEN_BELLS } from '../config/christmasConfig';
import { useGameStore } from '../state/useGameStore';
import { getTerrainHeight } from './terrainMath';

export interface CutoutSpec {
  id: string;
  title: string;
  subtitle: string;
  position: [number, number];
  rotationY: number;
  poseOffset: [number, number];
  poseHeading: number;
  theme: 'sleigh' | 'heart' | 'snowman';
}

export const HOLIDAY_CUTOUTS: CutoutSpec[] = [
  {
    id: 'cutout-gate',
    title: 'Winter Kingdom Welcome Sign',
    subtitle: 'Snowfall Mountain Gate',
    position: [-7.2, 111.0],
    rotationY: 0.22,
    poseOffset: [-0.25, -0.7],
    poseHeading: 0.22,
    theme: 'sleigh',
  },
  {
    id: 'cutout-town',
    title: 'Santa & Elf Heart Cutout',
    subtitle: 'Christmas Town Square',
    position: [5.4, 9.8],
    rotationY: -0.28,
    poseOffset: [0.3, -0.7],
    poseHeading: -0.28,
    theme: 'heart',
  },
  {
    id: 'cutout-carnival',
    title: 'Frosty Carnival Photo Cutout',
    subtitle: 'Starlight Ice Carnival',
    position: [70.5, 55.5],
    rotationY: 0.45,
    poseOffset: [-0.4, -0.7],
    poseHeading: 0.45,
    theme: 'snowman',
  },
];

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  color: string,
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(size * 0.55, -size * 0.1, size * 0.55, -size * 0.65, 0, -size * 0.3);
  ctx.bezierCurveTo(-size * 0.55, -size * 0.65, -size * 0.55, -size * 0.1, 0, size * 0.35);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x2 = cx + Math.cos(a) * r;
    const y2 = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCandyBorder(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = '#ffd878';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.restore();
}

function createBannerTexture(spec: CutoutSpec): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 320);
    if (spec.theme === 'sleigh') {
      grad.addColorStop(0, '#8d142c');
      grad.addColorStop(0.5, '#52183f');
      grad.addColorStop(1, '#1d376c');
    } else if (spec.theme === 'heart') {
      grad.addColorStop(0, '#9c1736');
      grad.addColorStop(0.5, '#6b1846');
      grad.addColorStop(1, '#9c1736');
    } else {
      grad.addColorStop(0, '#14446b');
      grad.addColorStop(0.5, '#1b6485');
      grad.addColorStop(1, '#14446b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 320);

    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(255, 232, 165, ${0.12 + (i % 4) * 0.06})`;
      ctx.beginPath();
      ctx.arc((i * 137) % 1024, (i * 89) % 320, 8 + (i % 5) * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCandyBorder(ctx, 1024, 320);

    drawStar(ctx, 105, 115, 5, 34, 15, '#ffe082');
    drawStar(ctx, 919, 115, 5, 34, 15, '#ffe082');
    if (spec.theme === 'heart') {
      drawHeart(ctx, 185, 120, 56, '#ff6d96');
      drawHeart(ctx, 839, 120, 56, '#ff6d96');
    } else {
      drawSnowflake(ctx, 185, 115, 26, '#c4eeff');
      drawSnowflake(ctx, 839, 115, 26, '#c4eeff');
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8df';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 12;
    ctx.fillText(
      spec.theme === 'sleigh'
        ? 'WINTER KINGDOM'
        : spec.theme === 'heart'
          ? 'MERRY CHRISTMAS'
          : 'STARLIGHT CARNIVAL',
      512,
      138,
    );

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd97d';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(
      spec.theme === 'sleigh'
        ? 'WELCOME TO THE NORTH POLE  ·  [E] POSE'
        : 'STAND INSIDE ARCH & PRESS [E] TO POSE!',
      512,
      224,
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createWingTexture(spec: CutoutSpec, side: 'left' | 'right'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 640);
    if (spec.theme === 'sleigh') {
      grad.addColorStop(0, '#122657');
      grad.addColorStop(1, '#1e3a78');
    } else if (spec.theme === 'heart') {
      grad.addColorStop(0, '#781534');
      grad.addColorStop(1, '#3b153c');
    } else {
      grad.addColorStop(0, '#164b74');
      grad.addColorStop(1, '#1c6d82');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 384, 640);

    ctx.fillStyle = 'rgba(14, 42, 46, 0.72)';
    for (let t = 0; t < 3; t++) {
      const tx = 65 + t * 125;
      ctx.beginPath();
      ctx.moveTo(tx, 340);
      ctx.lineTo(tx - 65, 560);
      ctx.lineTo(tx + 65, 560);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#e7f2ff';
    ctx.beginPath();
    ctx.ellipse(192, 625, 240, 85, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCandyBorder(ctx, 384, 640);

    if (spec.theme === 'sleigh' && side === 'left') {
      ctx.fillStyle = '#8b512c';
      ctx.beginPath();
      ctx.ellipse(192, 345, 76, 98, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(192, 235, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd68a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(155, 178);
      ctx.lineTo(120, 110);
      ctx.moveTo(138, 145);
      ctx.lineTo(100, 142);
      ctx.moveTo(229, 178);
      ctx.lineTo(264, 110);
      ctx.moveTo(246, 145);
      ctx.lineTo(284, 142);
      ctx.stroke();
      ctx.fillStyle = '#ff385c';
      ctx.beginPath();
      ctx.arc(192, 248, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d32f2f';
      ctx.fillRect(130, 290, 124, 28);
    } else if (spec.theme === 'sleigh' && side === 'right') {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(72, 260, 100, 96);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(184, 230, 118, 126);
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(236, 230, 16, 126);
      ctx.fillRect(184, 285, 118, 16);
      ctx.fillStyle = '#b5172d';
      ctx.beginPath();
      ctx.roundRect(68, 348, 248, 86, 26);
      ctx.fill();
      ctx.strokeStyle = '#ffd573';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(54, 466);
      ctx.lineTo(324, 466);
      ctx.stroke();
    } else if (spec.theme === 'heart' && side === 'left') {
      ctx.fillStyle = '#c62828';
      ctx.beginPath();
      ctx.roundRect(102, 295, 180, 190, 42);
      ctx.fill();
      ctx.fillStyle = '#ffd4b8';
      ctx.beginPath();
      ctx.arc(192, 226, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(192, 266, 66, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#c62828';
      ctx.beginPath();
      ctx.moveTo(126, 198);
      ctx.lineTo(258, 198);
      ctx.lineTo(192, 102);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(120, 186, 144, 28);
      drawHeart(ctx, 192, 405, 58, '#ffd573');
    } else if (spec.theme === 'heart' && side === 'right') {
      drawHeart(ctx, 192, 210, 105, '#ff5e8a');
      drawHeart(ctx, 192, 206, 74, '#ff98b6');
      ctx.fillStyle = '#1b6e49';
      ctx.beginPath();
      ctx.roundRect(110, 315, 164, 170, 36);
      ctx.fill();
      drawStar(ctx, 192, 396, 5, 42, 18, '#ffd97a');
    } else if (side === 'left') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(192, 415, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(192, 290, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(192, 196, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e53935';
      ctx.fillRect(142, 232, 100, 22);
      ctx.fillStyle = '#1b263b';
      ctx.fillRect(144, 145, 96, 16);
      ctx.fillRect(156, 98, 72, 52);
      ctx.fillStyle = '#ff8f3b';
      ctx.beginPath();
      ctx.moveTo(192, 194);
      ctx.lineTo(240, 204);
      ctx.lineTo(192, 214);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#1d3152';
      ctx.beginPath();
      ctx.ellipse(192, 340, 78, 125, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(192, 365, 52, 92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.moveTo(176, 250);
      ctx.lineTo(208, 250);
      ctx.lineTo(192, 276);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(132, 286, 120, 24);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#182b4f';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(spec.subtitle.split(' ')[0].toUpperCase(), 192, 598);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function CutoutBoard({ spec }: { spec: CutoutSpec }) {
  const bannerTex = useMemo(() => createBannerTexture(spec), [spec]);
  const leftTex = useMemo(() => createWingTexture(spec, 'left'), [spec]);
  const rightTex = useMemo(() => createWingTexture(spec, 'right'), [spec]);
  const cutoutFlashSignal = useGameStore((s) => s.cutoutFlashSignal);

  const flashRef = useRef<THREE.Mesh>(null);
  const sparkGroupRef = useRef<THREE.Group>(null);
  const flashTimerRef = useRef(0);
  const lastSignalRef = useRef(cutoutFlashSignal);
  const [flashing, setFlashing] = useState(false);

  const y = getTerrainHeight(spec.position[0], spec.position[1]);

  useEffect(() => {
    if (cutoutFlashSignal > lastSignalRef.current) {
      lastSignalRef.current = cutoutFlashSignal;
      const [px, , pz] = useGameStore.getState().playerPosition;
      const dist = Math.hypot(px - spec.position[0], pz - spec.position[1]);
      if (dist < 6.0) {
        flashTimerRef.current = 0.9;
        setFlashing(true);
      }
    }
  }, [cutoutFlashSignal, spec.position]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (flashTimerRef.current > 0) {
      flashTimerRef.current = Math.max(0, flashTimerRef.current - dt);
      const p = 1 - flashTimerRef.current / 0.9;
      if (flashRef.current) {
        const s = 0.6 + p * 3.2;
        flashRef.current.scale.setScalar(s);
        const mat = flashRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (1 - p) * 0.85);
      }
      if (sparkGroupRef.current) {
        sparkGroupRef.current.rotation.z = p * 2.5;
        sparkGroupRef.current.scale.setScalar(0.5 + p * 1.4);
      }
      if (flashTimerRef.current === 0) {
        setFlashing(false);
      }
    }
  });

  return (
    <group position={[spec.position[0], y, spec.position[1]]} rotation={[0, spec.rotationY, 0]}>
      {[-1.35, 1.35].map((lx, i) => (
        <mesh key={i} position={[lx, 1.25, -0.15]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[0.14, 2.55, 0.14]} />
          <meshStandardMaterial color="#4c2d1b" roughness={0.85} />
        </mesh>
      ))}

      {/* Top Banner Backing + Crisp Illuminated UV Plane */}
      <mesh position={[0, 2.32, 0]} castShadow>
        <boxGeometry args={[3.3, 0.96, 0.1]} />
        <meshStandardMaterial color="#6e1526" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.32, 0.055]}>
        <planeGeometry args={[3.22, 0.9]} />
        <meshStandardMaterial
          map={bannerTex}
          emissiveMap={bannerTex}
          emissive="#ffffff"
          emissiveIntensity={0.5}
          roughness={0.45}
        />
      </mesh>

      {/* Left Wing Backing + Crisp Illuminated UV Plane */}
      <mesh position={[-1.18, 0.98, 0]} castShadow>
        <boxGeometry args={[0.94, 1.72, 0.1]} />
        <meshStandardMaterial color="#591426" roughness={0.6} />
      </mesh>
      <mesh position={[-1.18, 0.98, 0.055]}>
        <planeGeometry args={[0.88, 1.66]} />
        <meshStandardMaterial
          map={leftTex}
          emissiveMap={leftTex}
          emissive="#ffffff"
          emissiveIntensity={0.46}
          roughness={0.45}
        />
      </mesh>

      {/* Right Wing Backing + Crisp Illuminated UV Plane */}
      <mesh position={[1.18, 0.98, 0]} castShadow>
        <boxGeometry args={[0.94, 1.72, 0.1]} />
        <meshStandardMaterial color="#591426" roughness={0.6} />
      </mesh>
      <mesh position={[1.18, 0.98, 0.055]}>
        <planeGeometry args={[0.88, 1.66]} />
        <meshStandardMaterial
          map={rightTex}
          emissiveMap={rightTex}
          emissive="#ffffff"
          emissiveIntensity={0.46}
          roughness={0.45}
        />
      </mesh>

      {/* Marquee Glowing Bulbs */}
      {[-1.4, -0.7, 0, 0.7, 1.4].map((bx, i) => (
        <mesh key={i} position={[bx, 2.84, 0.07]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#ffe599' : '#ff8ca6'}
            emissive={i % 2 === 0 ? '#ffc44d' : '#ff4f79'}
            emissiveIntensity={2.4}
          />
        </mesh>
      ))}

      {/* Gold Trim Arch Frame */}
      <mesh position={[0, 1.84, 0.06]}>
        <boxGeometry args={[1.48, 0.09, 0.06]} />
        <meshStandardMaterial color="#ffd878" emissive="#ffb94d" emissiveIntensity={1.1} metalness={0.6} />
      </mesh>

      {/* Photo-Spot Pedestal Marker */}
      <mesh position={[0, 0.04, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.62, 24]} />
        <meshBasicMaterial color="#ffe28a" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Camera Flash & Starburst Confetti on Pose */}
      {flashing && (
        <group position={[0, 1.4, 0.45]}>
          <mesh ref={flashRef}>
            <sphereGeometry args={[0.55, 16, 16]} />
            <meshBasicMaterial color="#fff8de" transparent opacity={0.8} depthWrite={false} />
          </mesh>
          <group ref={sparkGroupRef}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0]}>
                  <octahedronGeometry args={[0.1, 0]} />
                  <meshBasicMaterial color={i % 2 === 0 ? '#ffe07a' : '#ff88b2'} />
                </mesh>
              );
            })}
          </group>
        </group>
      )}
    </group>
  );
}

function CollectibleBell({ id, position }: { id: string; position: [number, number] }) {
  const collected = useGameStore((s) => s.collectedBells.includes(id));
  const bellRef = useRef<THREE.Group>(null);
  const baseY = getTerrainHeight(position[0], position[1]);

  useFrame((state) => {
    if (!bellRef.current || collected) return;
    const t = state.clock.elapsedTime;
    bellRef.current.position.y = baseY + 1.05 + Math.sin(t * 2.5 + position[0]) * 0.14;
    bellRef.current.rotation.y = t * 1.4;
  });

  if (collected) return null;

  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={bellRef} position={[0, baseY + 1.05, 0]}>
        <mesh castShadow>
          <coneGeometry args={[0.32, 0.5, 14]} />
          <meshStandardMaterial
            color="#ffd966"
            emissive="#ffb830"
            emissiveIntensity={1.1}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, -0.24, 0]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#fff1b8" emissive="#ffd56b" emissiveIntensity={1.8} />
        </mesh>
      </group>
    </group>
  );
}

export function HolidayCutouts() {
  return (
    <group name="HolidayCutoutsAndBells">
      {HOLIDAY_CUTOUTS.map((spec) => (
        <CutoutBoard key={spec.id} spec={spec} />
      ))}
      {GOLDEN_BELLS.map((b) => (
        <CollectibleBell key={b.id} id={b.id} position={b.position} />
      ))}
    </group>
  );
}
