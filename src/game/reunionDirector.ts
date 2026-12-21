import type { RomanticShotId } from '../state/useGameStore';

export interface ReunionShotWindow {
  id: RomanticShotId;
  start: number;
  end: number;
  chapterLabel: string;
  dialogueIndex: number;
}

export const ARRIVAL_FLIGHT_DURATION = 4.2;

export const REUNION_TIMELINE: ReunionShotWindow[] = [
  { id: 'arrival', start: 0.0, end: 7.4, chapterLabel: 'Chapter I · North Pole Sleigh Arrival', dialogueIndex: 0 },
  { id: 'dance', start: 7.4, end: 20.6, chapterLabel: 'Chapter II · Starlight Waltz', dialogueIndex: 1 },
  { id: 'dip', start: 20.6, end: 25.4, chapterLabel: 'Chapter III · Midnight Dip', dialogueIndex: 1 },
  { id: 'kiss', start: 25.4, end: 31.6, chapterLabel: 'Chapter IV · Under the Mistletoe', dialogueIndex: 2 },
  { id: 'embrace', start: 31.6, end: 36.8, chapterLabel: 'Chapter V · Stargazing Promise', dialogueIndex: 2 },
];

export const REUNION_TOTAL_DURATION = REUNION_TIMELINE[REUNION_TIMELINE.length - 1].end;

/** Shared monotonic clock updated by GrandPalaceFinale and read by PlayerAndCamera on the same frame. */
export const reunionRuntime = {
  elapsed: 0,
};

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CoupleChoreographyFrame {
  shot: RomanticShotId;
  chapterLabel: string;
  dialogueIndex: number;
  progress: number;
  shotTime: number;
  shotProgress: number;
  isFlying: boolean;
  arrivedLanded: boolean;
  isTwirling: boolean;
  finished: boolean;
  santaPos: Vec3Tuple;
  santaYaw: number;
  priiiiiPos: Vec3Tuple;
  priiiiiYaw: number;
  camPos: Vec3Tuple;
  camLook: Vec3Tuple;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Single-source-of-truth automatic movie director for the Grand Palace reunion.
 * Keeps Santa, Priiiii, the cinematic camera, captions, and scene transitions locked together.
 */
export function evaluateReunionDirector(
  elapsedInput: number,
  baseY: number,
  baseZ: number,
): CoupleChoreographyFrame {
  const elapsed = Math.max(0, elapsedInput);
  const finished = elapsed >= REUNION_TOTAL_DURATION;
  const t = Math.min(elapsed, REUNION_TOTAL_DURATION);

  let windowDef = REUNION_TIMELINE[REUNION_TIMELINE.length - 1];
  for (const w of REUNION_TIMELINE) {
    if (t >= w.start && t <= w.end) {
      windowDef = w;
      break;
    }
  }

  const shotTime = Math.max(0, t - windowDef.start);
  const shotDuration = Math.max(0.001, windowDef.end - windowDef.start);
  const shotProgress = clamp01(shotTime / shotDuration);
  const progress = clamp01(t / REUNION_TOTAL_DURATION);

  const isFlying = windowDef.id === 'arrival' && t < ARRIVAL_FLIGHT_DURATION;
  const arrivedLanded = t >= ARRIVAL_FLIGHT_DURATION;
  let isTwirling = false;

  // Defaults
  let santaPos: Vec3Tuple = { x: 0, y: baseY, z: baseZ };
  let santaYaw = 0;
  let priiiiiPos: Vec3Tuple = { x: 0, y: baseY, z: baseZ - 4.2 };
  let priiiiiYaw = Math.PI;
  let camPos: Vec3Tuple = { x: 4.2, y: baseY + 2.2, z: baseZ + 6.8 };
  let camLook: Vec3Tuple = { x: 0, y: baseY + 1.4, z: baseZ };

  if (windowDef.id === 'arrival') {
    if (isFlying) {
      const p = clamp01(t / ARRIVAL_FLIGHT_DURATION);
      const ease = 1 - Math.pow(1 - p, 3);
      const sx = lerp(18, 0, ease);
      const sz = lerp(baseZ - 35, baseZ - 1.5, ease);
      const sy = baseY + Math.pow(1 - p, 2.2) * 20.5 + Math.sin(p * Math.PI) * 1.6;
      santaPos = { x: sx, y: sy + 0.42, z: sz - 0.15 };
      santaYaw = lerp(-0.42, 0, ease);
      priiiiiPos = { x: 0, y: baseY, z: baseZ + 4.2 };
      priiiiiYaw = Math.PI;
      camPos = { x: lerp(7.8, 4.6, p), y: baseY + lerp(4.2, 2.3, p), z: baseZ + 8.6 };
      camLook = { x: sx * 0.6, y: sy + 1.1, z: sz };
    } else {
      const settle = clamp01((t - ARRIVAL_FLIGHT_DURATION) / (windowDef.end - ARRIVAL_FLIGHT_DURATION));
      const walkEase = smoothstep(0.15, 0.92, settle);
      // After landing, Santa and Priiiii step warmly toward each other with the gift
      santaPos = { x: 0, y: baseY, z: lerp(baseZ - 0.6, baseZ + 0.42, walkEase) };
      santaYaw = 0;
      priiiiiPos = { x: 0, y: baseY, z: lerp(baseZ + 3.4, baseZ + 1.45, walkEase) };
      priiiiiYaw = Math.PI;
      camPos = { x: lerp(4.8, 3.6, settle), y: baseY + lerp(2.2, 1.95, settle), z: baseZ + 5.6 };
      camLook = { x: 0, y: baseY + 1.32, z: baseZ + 0.6 };
    }
  } else if (windowDef.id === 'dance') {
    // Full 13.2s romantic ballroom waltz with traveling ellipse + mid-dance underarm twirl!
    const waltzTime = shotTime;
    const orbitAngle = waltzTime * 0.78;
    // Gentle elliptical ballroom glide around forecourt center
    const centerX = Math.sin(waltzTime * 0.45) * 0.95;
    const centerZ = baseZ + Math.cos(waltzTime * 0.45) * 0.42;

    // Underarm twirl window between 5.8s and 8.6s of the dance
    const twirlStart = 5.8;
    const twirlEnd = 8.6;
    let twirlOffset = 0;
    let pairDist = 0.42 + Math.sin(waltzTime * 1.31) * 0.04; // Breathing close hold

    if (waltzTime >= twirlStart && waltzTime <= twirlEnd) {
      isTwirling = true;
      const tp = clamp01((waltzTime - twirlStart) / (twirlEnd - twirlStart));
      // Open distance smoothly as she spins out under his raised hand, then pull back in
      const openCurve = Math.sin(tp * Math.PI);
      pairDist = 0.42 + openCurve * 0.48;
      twirlOffset = smoothstep(0.08, 0.92, tp) * Math.PI * 2;
    }

    const half = pairDist * 0.5;
    const dirX = Math.sin(orbitAngle);
    const dirZ = Math.cos(orbitAngle);

    santaPos = {
      x: centerX + dirX * half,
      y: baseY,
      z: centerZ + dirZ * half,
    };
    santaYaw = orbitAngle + Math.PI;

    priiiiiPos = {
      x: centerX - dirX * half,
      y: baseY,
      z: centerZ - dirZ * half,
    };
    priiiiiYaw = orbitAngle + twirlOffset;

    const camAngle = waltzTime * 0.34 + 0.5;
    const camRad = 3.7 + Math.sin(waltzTime * 0.5) * 0.35;
    camPos = {
      x: centerX + Math.sin(camAngle) * camRad,
      y: baseY + 1.88 + Math.sin(waltzTime * 0.4) * 0.22,
      z: centerZ + Math.cos(camAngle) * camRad,
    };
    camLook = { x: centerX, y: baseY + 1.24, z: centerZ };
  } else if (windowDef.id === 'dip') {
    const enterEase = smoothstep(0.0, 0.35, shotProgress);
    const pairDist = lerp(0.42, 0.30, enterEase);
    santaPos = { x: 0, y: baseY, z: baseZ + pairDist * 0.5 };
    santaYaw = Math.PI;
    priiiiiPos = { x: 0, y: baseY, z: baseZ - pairDist * 0.5 };
    priiiiiYaw = 0;

    // Dramatic low-angle side sweep showcasing the dip arch & palace behind
    const sweep = lerp(-0.55, 0.42, shotProgress);
    camPos = {
      x: Math.cos(sweep) * 2.55,
      y: baseY + lerp(1.45, 1.22, enterEase),
      z: baseZ + Math.sin(sweep) * 2.0 + 0.55,
    };
    camLook = { x: 0, y: baseY + 1.05, z: baseZ };
  } else if (windowDef.id === 'kiss') {
    // 0 -> 1.5s gentle step closer, 1.5 -> 4.6s tender kiss hold, 4.6 -> 6.2s soft pull back
    const closeIn = smoothstep(0.0, 0.24, shotProgress);
    const pullBack = smoothstep(0.76, 1.0, shotProgress);
    const spacing = lerp(0.44, 0.28, closeIn) + pullBack * 0.08;

    santaPos = { x: 0, y: baseY, z: baseZ + spacing * 0.5 };
    santaYaw = Math.PI;
    priiiiiPos = { x: 0, y: baseY, z: baseZ - spacing * 0.5 };
    priiiiiYaw = 0;

    // Side three-quarter close-up profile so BOTH faces & the kiss are clearly visible!
    const profileAngle = lerp(-0.32, 0.32, shotProgress);
    const closeDist = lerp(2.05, 1.62, closeIn) + pullBack * 0.45;
    camPos = {
      x: Math.cos(profileAngle) * closeDist,
      y: baseY + lerp(1.52, 1.47, closeIn),
      z: baseZ + Math.sin(profileAngle) * closeDist * 0.65,
    };
    camLook = { x: 0, y: baseY + 1.43, z: baseZ };
  } else {
    // Embrace: warm side-by-side stargazing watching fireworks above Grand Palace
    const settle = smoothstep(0.0, 0.28, shotProgress);
    santaPos = { x: -lerp(0.18, 0.25, settle), y: baseY, z: baseZ };
    santaYaw = -0.1;
    priiiiiPos = { x: lerp(0.18, 0.25, settle), y: baseY, z: baseZ + 0.02 };
    priiiiiYaw = 0.1;

    camPos = {
      x: lerp(1.65, 2.5, shotProgress),
      y: baseY + lerp(1.58, 2.05, shotProgress),
      z: baseZ + lerp(3.1, 4.4, shotProgress),
    };
    camLook = { x: 0, y: baseY + lerp(1.38, 1.95, shotProgress), z: baseZ - 1.6 };
  }

  return {
    shot: windowDef.id,
    chapterLabel: windowDef.chapterLabel,
    dialogueIndex: windowDef.dialogueIndex,
    progress,
    shotTime,
    shotProgress,
    isFlying,
    arrivedLanded,
    isTwirling,
    finished,
    santaPos,
    santaYaw,
    priiiiiPos,
    priiiiiYaw,
    camPos,
    camLook,
  };
}
