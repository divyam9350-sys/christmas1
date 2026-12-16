import * as THREE from 'three';
import type { MemoryItemConfig } from '../config/christmasConfig';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  key: string,
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getSnowTextures(repeat = 24): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const mapKey = `snow-map-${repeat}`;
  const normKey = `snow-norm-${repeat}`;
  const roughKey = `snow-rough-${repeat}`;

  if (textureCache.has(mapKey)) {
    return {
      map: textureCache.get(mapKey)!,
      normalMap: textureCache.get(normKey)!,
      roughnessMap: textureCache.get(roughKey)!,
    };
  }

  const size = 512;
  const [cMap, ctxMap] = makeCanvas(size);
  const [cNorm, ctxNorm] = makeCanvas(size);
  const [cRough, ctxRough] = makeCanvas(size);

  ctxMap.fillStyle = '#eef5fc';
  ctxMap.fillRect(0, 0, size, size);

  ctxNorm.fillStyle = 'rgb(128,128,255)';
  ctxNorm.fillRect(0, 0, size, size);

  ctxRough.fillStyle = 'rgb(185,185,185)';
  ctxRough.fillRect(0, 0, size, size);

  // Soft snow drifts & micro-glitter facets
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 6;
    const shade = 232 + Math.floor(Math.random() * 23);
    ctxMap.fillStyle = `rgba(${shade - 6}, ${shade}, 255, 0.28)`;
    ctxMap.beginPath();
    ctxMap.arc(x, y, r, 0, Math.PI * 2);
    ctxMap.fill();

    const nx = 112 + Math.floor(Math.random() * 32);
    const ny = 112 + Math.floor(Math.random() * 32);
    ctxNorm.fillStyle = `rgba(${nx}, ${ny}, 248, 0.35)`;
    ctxNorm.beginPath();
    ctxNorm.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctxNorm.fill();
  }

  // Ice-crystal sparkle glints in roughness map
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctxRough.fillStyle = Math.random() > 0.5 ? 'rgba(35,35,35,0.85)' : 'rgba(220,220,220,0.5)';
    ctxRough.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(mapKey, cMap, repeat, repeat, true),
    normalMap: finalizeTexture(normKey, cNorm, repeat, repeat, false),
    roughnessMap: finalizeTexture(roughKey, cRough, repeat, repeat, false),
  };
}

export function getIceTextures(repeat = 6): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const mapKey = `ice-map-${repeat}`;
  const normKey = `ice-norm-${repeat}`;
  if (textureCache.has(mapKey)) {
    return { map: textureCache.get(mapKey)!, normalMap: textureCache.get(normKey)! };
  }

  const size = 512;
  const [cMap, ctxMap] = makeCanvas(size);
  const [cNorm, ctxNorm] = makeCanvas(size);

  const grad = ctxMap.createRadialGradient(256, 256, 20, 256, 256, 360);
  grad.addColorStop(0, '#9ad8f7');
  grad.addColorStop(0.5, '#6bb8e6');
  grad.addColorStop(1, '#4b8ec2');
  ctxMap.fillStyle = grad;
  ctxMap.fillRect(0, 0, size, size);

  ctxNorm.fillStyle = 'rgb(128,128,255)';
  ctxNorm.fillRect(0, 0, size, size);

  // Subsurface frost fractures
  for (let i = 0; i < 65; i++) {
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctxMap.strokeStyle = 'rgba(225, 248, 255, 0.42)';
    ctxMap.lineWidth = 0.8 + Math.random() * 1.4;
    ctxNorm.strokeStyle = 'rgba(165, 100, 245, 0.55)';
    ctxNorm.lineWidth = 1.6;
    ctxMap.beginPath();
    ctxNorm.beginPath();
    ctxMap.moveTo(x, y);
    ctxNorm.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 90;
      y += (Math.random() - 0.5) * 90;
      ctxMap.lineTo(x, y);
      ctxNorm.lineTo(x, y);
    }
    ctxMap.stroke();
    ctxNorm.stroke();
  }

  return {
    map: finalizeTexture(mapKey, cMap, repeat, repeat, true),
    normalMap: finalizeTexture(normKey, cNorm, repeat, repeat, false),
  };
}

export function getWoodTexture(tint = '#6d4429', repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const key = `wood-${tint}-${repeatX}-${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,215,170,0.07)';
    ctx.fillRect(0, y, size, 1 + Math.random() * 2);
  }
  // Plank seams
  ctx.fillStyle = 'rgba(20,10,5,0.45)';
  for (let y = 0; y < size; y += 64) {
    ctx.fillRect(0, y, size, 2);
  }
  return finalizeTexture(key, canvas, repeatX, repeatY, true);
}

export function getStoneTexture(repeat = 4): THREE.CanvasTexture {
  const key = `stone-${repeat}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = '#6f7785';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 24;
    for (let x = -32; x < size; x += 48) {
      const shade = 95 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 14})`;
      ctx.fillRect(x + offset + 2, r * rowH + 2, 44, rowH - 4);
    }
  }
  return finalizeTexture(key, canvas, repeat, repeat, true);
}

/**
 * Generates an illuminated museum-grade placeholder artwork texture when no photoUrl is supplied.
 */
export function createMemoryPlaceholderTexture(memory: MemoryItemConfig): THREE.CanvasTexture {
  const key = `mem-placeholder-${memory.id}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const w = 640;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palettes: Record<MemoryItemConfig['placeholderMotif'], [string, string, string]> = {
    stars: ['#0c132c', '#1f3564', '#ffd88a'],
    lanterns: ['#1c0f1d', '#542038', '#ffba69'],
    snowglobe: ['#0c2233', '#1d4d6b', '#a8ecff'],
    aurora: ['#081d26', '#11474b', '#7affc2'],
    hearth: ['#261010', '#61251d', '#ffcf86'],
    crown: ['#18102b', '#412869', '#f7d68d'],
  };
  const [c1, c2, accent] = palettes[memory.placeholderMotif];

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, c1);
  bg.addColorStop(1, c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 90; i++) {
    const sx = Math.random() * w;
    const sy = Math.random() * h * 0.72;
    const r = 0.6 + Math.random() * 1.8;
    ctx.fillStyle = `rgba(255, 250, 235, ${0.35 + Math.random() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft glowing halo
  const halo = ctx.createRadialGradient(w / 2, h * 0.44, 10, w / 2, h * 0.44, 150);
  halo.addColorStop(0, `${accent}66`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Delicate decorative border
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Category pill
  ctx.fillStyle = accent;
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(memory.subtitle.toUpperCase(), w / 2, 74);

  // Title
  ctx.fillStyle = '#fff9f0';
  ctx.font = '600 28px "Cinzel", serif';
  ctx.fillText(memory.title, w / 2, h * 0.46);

  // Editable prompt hint
  ctx.fillStyle = 'rgba(255,245,230,0.75)';
  ctx.font = 'italic 19px "Cormorant Garamond", serif';
  ctx.fillText('Editable Photo Frame — Add Your Photo in christmasConfig.ts', w / 2, h * 0.56);

  ctx.fillStyle = accent;
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(memory.dateLabel, w / 2, h - 52);

  return finalizeTexture(key, canvas, 1, 1, true);
}
