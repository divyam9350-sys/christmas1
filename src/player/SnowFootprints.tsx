import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const MAX_FOOTPRINTS = 96;

interface FootprintSlot {
  x: number;
  y: number;
  z: number;
  heading: number;
  createdAt: number;
}

const slots: FootprintSlot[] = Array.from({ length: MAX_FOOTPRINTS }, () => ({
  x: 0,
  y: -100,
  z: 0,
  heading: 0,
  createdAt: -999,
}));
let writeCursor = 0;
let needsSync = false;

export function registerSnowFootprint(
  x: number,
  y: number,
  z: number,
  heading: number,
  isLeft: boolean,
) {
  const sideOffset = isLeft ? 0.11 : -0.11;
  const rx = Math.cos(heading) * sideOffset;
  const rz = -Math.sin(heading) * sideOffset;

  slots[writeCursor] = {
    x: x + rx,
    y: y + 0.028,
    z: z + rz,
    heading,
    createdAt: performance.now() * 0.001,
  };
  writeCursor = (writeCursor + 1) % MAX_FOOTPRINTS;
  needsSync = true;
}

function createBootPrintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 128);
    // Crisp recessed snow boot sole silhouette
    const grad = ctx.createRadialGradient(32, 64, 6, 32, 64, 30);
    grad.addColorStop(0, 'rgba(92, 124, 166, 0.72)');
    grad.addColorStop(0.65, 'rgba(128, 158, 198, 0.45)');
    grad.addColorStop(1, 'rgba(180, 206, 236, 0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.ellipse(32, 42, 18, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(32, 92, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function SnowFootprints() {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const printTex = useMemo(() => createBootPrintTexture(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastFadeCheckRef = useRef(0);

  useFrame(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    const now = performance.now() * 0.001;
    if (!needsSync && now - lastFadeCheckRef.current < 0.25) return;
    needsSync = false;
    lastFadeCheckRef.current = now;

    for (let i = 0; i < MAX_FOOTPRINTS; i++) {
      const s = slots[i];
      const age = now - s.createdAt;
      if (s.createdAt < 0 || age > 18) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.001);
      } else {
        const fade = Math.max(0.1, 1 - age / 18);
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(-Math.PI / 2, 0, Math.PI + s.heading);
        dummy.scale.set(0.24 * fade, 0.42 * fade, 1);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instRef} args={[undefined, undefined, MAX_FOOTPRINTS]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={printTex}
        transparent
        opacity={0.78}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </instancedMesh>
  );
}
