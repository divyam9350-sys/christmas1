export type ZoneId =
  | 'village'
  | 'cave'
  | 'castle'
  | 'workshop'
  | 'lake'
  | 'summit'
  | 'forest'
  | 'memory-universe';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height?: number;
  isDoor?: boolean;
}

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const gaussian = (x: number, z: number, cx: number, cz: number, rx: number, rz: number): number => {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
};

// Distance to a line segment in 2D XZ plane
export const distToSegment2D = (
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { dist: number; t: number } => {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  const dx = px - projX;
  const dz = pz - projZ;
  return { dist: Math.sqrt(dx * dx + dz * dz), t };
};

// Pseudo-noise for organic snow drifts and mountain ridges
const hash2 = (x: number, z: number): number => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

export const valueNoise2D = (x: number, z: number): number => {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
};

export const fbm2D = (x: number, z: number, octaves = 4): number => {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise2D(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
};

export const SUMMIT_CENTER: [number, number] = [0, 74];
export const LAKE_CENTER: [number, number] = [-26, 20];
export const CASTLE_CENTER: [number, number] = [44, -36];
export const CAVE_CENTER: [number, number] = [-46, -34];
export const WORKSHOP_CENTER: [number, number] = [48, 26];

export const ICE_LEVEL = -0.25;

// Waypoints for the lantern-lit ascent trail to the Mountain Summit
const SUMMIT_TRAIL: Array<[number, number, number]> = [
  [0, 32, 0.2],
  [-8, 42, 3.0],
  [8, 52, 6.2],
  [-4, 61, 9.2],
  [0, 68, 11.2],
  [0, 74, 11.5],
];

/**
 * Returns road/path blend factor [0..1] for cobblestone / cleared snow trail shading.
 */
export function getPathFactor(x: number, z: number): number {
  const segments: Array<[number, number, number, number, number]> = [
    // Village plaza cross-roads
    [0, 0, -44, -32, 3.0], // Village -> Crystal Cave
    [0, 0, 42, -34, 3.4],  // Village -> Castle
    [0, 0, 46, 25, 3.4],   // Village -> Workshop
    [0, 0, -24, 32, 3.0],  // Village -> Frozen Lake Pier
    [0, 0, 0, 32, 3.4],    // Village -> Summit Trailhead
  ];

  let factor = 0;
  // Central village ring
  const rCenter = Math.hypot(x, z);
  factor = Math.max(factor, 1 - smoothstep(11, 16, rCenter));

  for (const [ax, az, bx, bz, width] of segments) {
    const { dist } = distToSegment2D(x, z, ax, az, bx, bz);
    factor = Math.max(factor, 1 - smoothstep(width * 0.55, width * 1.15, dist));
  }

  // Summit trail path
  for (let i = 0; i < SUMMIT_TRAIL.length - 1; i++) {
    const [ax, az] = SUMMIT_TRAIL[i];
    const [bx, bz] = SUMMIT_TRAIL[i + 1];
    const { dist } = distToSegment2D(x, z, ax, az, bx, bz);
    factor = Math.max(factor, 1 - smoothstep(2.4, 4.4, dist));
  }

  return Math.max(0, Math.min(1, factor));
}

/**
 * Exact deterministic heightfield used by terrain geometry, buildings, props, and player physics.
 */
export function getTerrainHeight(x: number, z: number): number {
  // Subtle rolling snow drifts everywhere
  const drift = (fbm2D(x * 0.045 + 10, z * 0.045 + 10, 3) - 0.5) * 1.6;

  // Outer alpine mountain ring
  const distFromOrigin = Math.hypot(x, z);
  const mountainRing = smoothstep(66, 108, distFromOrigin);
  const ridgeNoise = fbm2D(x * 0.06 + 3.1, z * 0.06 + 7.4, 4);
  let h = drift + mountainRing * (14 + ridgeNoise * 26);

  // Flatten Village Square around origin
  const villageFlat = gaussian(x, z, 0, 0, 22, 20);
  h = h * (1 - villageFlat * 0.92);

  // Frozen Lake basin (-26, 20)
  const lakeMask = gaussian(x, z, LAKE_CENTER[0], LAKE_CENTER[1], 16, 12);
  if (lakeMask > 0.02) {
    h = h * (1 - lakeMask) + -0.9 * lakeMask;
  }

  // Castle plateau (44, -36)
  const castleFlat = gaussian(x, z, CASTLE_CENTER[0], CASTLE_CENTER[1], 16, 16);
  h = h * (1 - castleFlat * 0.95) + 2.2 * castleFlat;

  // Crystal Cave alcove (-46, -34)
  const caveFlat = gaussian(x, z, CAVE_CENTER[0], CAVE_CENTER[1], 13, 13);
  h = h * (1 - caveFlat * 0.9) + 1.4 * caveFlat;

  // Santa's Workshop yard (48, 26)
  const workshopFlat = gaussian(x, z, WORKSHOP_CENTER[0], WORKSHOP_CENTER[1], 16, 15);
  h = h * (1 - workshopFlat * 0.95) + 0.8 * workshopFlat;

  // Summit Sanctuary plateau (0, 74)
  const summitPlateau = gaussian(x, z, SUMMIT_CENTER[0], SUMMIT_CENTER[1], 14, 13);
  h = h * (1 - summitPlateau) + 11.5 * summitPlateau;

  // Carve smooth walkable Summit Trail ramp over terrain
  for (let i = 0; i < SUMMIT_TRAIL.length - 1; i++) {
    const [ax, az, ay] = SUMMIT_TRAIL[i];
    const [bx, bz, by] = SUMMIT_TRAIL[i + 1];
    const { dist, t } = distToSegment2D(x, z, ax, az, bx, bz);
    const blend = 1 - smoothstep(2.8, 6.8, dist);
    if (blend > 0.001) {
      const targetY = ay + (by - ay) * t;
      h = h * (1 - blend) + targetY * blend;
    }
  }

  // Flatten Frozen Lake Pier approach at (-26, 34)
  const pierFlat = gaussian(x, z, -26, 34, 6, 5);
  h = h * (1 - pierFlat * 0.85) + 0.35 * pierFlat;

  return h;
}

/**
 * Walkable height accounts for the solid frozen ice surface of the Frozen Lake and the arched bridge.
 */
export function getWalkableHeight(x: number, z: number): number {
  const terrainY = getTerrainHeight(x, z);

  // Arched wooden bridge spanning the eastern cove of Frozen Lake: from (-14, 24) to (-22, 32)
  const { dist, t } = distToSegment2D(x, z, -14, 22, -25, 32);
  if (dist < 1.85) {
    const arch = Math.sin(t * Math.PI) * 1.45;
    const bridgeY = 0.25 + arch;
    if (bridgeY > terrainY) {
      return bridgeY;
    }
  }

  return Math.max(terrainY, ICE_LEVEL);
}

export function isOnFrozenLake(x: number, z: number): boolean {
  const t = getTerrainHeight(x, z);
  return t < ICE_LEVEL - 0.05;
}

export function getZoneAtPosition(x: number, z: number, activeRealm: 'overworld' | 'memory-universe'): ZoneId {
  if (activeRealm === 'memory-universe') return 'memory-universe';
  if (Math.hypot(x - SUMMIT_CENTER[0], z - SUMMIT_CENTER[1]) < 16) return 'summit';
  if (Math.hypot(x - CASTLE_CENTER[0], z - CASTLE_CENTER[1]) < 18) return 'castle';
  if (Math.hypot(x - CAVE_CENTER[0], z - CAVE_CENTER[1]) < 16) return 'cave';
  if (Math.hypot(x - WORKSHOP_CENTER[0], z - WORKSHOP_CENTER[1]) < 20) return 'workshop';
  if (Math.hypot(x - LAKE_CENTER[0], z - LAKE_CENTER[1]) < 18) return 'lake';
  if (Math.hypot(x, z) < 25) return 'village';
  return 'forest';
}

export const WORLD_BOUNDARY_RADIUS = 84;

export const STATIC_CIRCLE_COLLIDERS: CircleCollider[] = [
  // Giant Village Christmas Tree trunk
  { id: 'village-tree', x: 0, z: 0, radius: 2.2 },
  // Giant Summit Christmas Tree trunk
  { id: 'summit-tree', x: 0, z: 80, radius: 2.4 },
  // Santa's Sleigh outside workshop
  { id: 'santa-sleigh', x: 38, z: 33, radius: 2.6 },
];

export const STATIC_BOX_COLLIDERS: BoxCollider[] = [
  // Village cottages (around village ring)
  { id: 'cottage-nw', minX: -18, maxX: -11, minZ: -14, maxZ: -7 },
  { id: 'cottage-ne', minX: 11, maxX: 18, minZ: -14, maxZ: -7 },
  { id: 'cottage-sw', minX: -19, maxX: -12, minZ: 4, maxZ: 11 },
  { id: 'cottage-se', minX: 12, maxX: 19, minZ: 5, maxZ: 12 },
  { id: 'bakery-n', minX: -4, maxX: 4, minZ: -19, maxZ: -13 },
  // Castle perimeter walls (leaving south-west gate open!)
  { id: 'castle-tower-nw', minX: 34, maxX: 38.5, minZ: -46, maxZ: -41.5 },
  { id: 'castle-tower-ne', minX: 49.5, maxX: 54, minZ: -46, maxZ: -41.5 },
  { id: 'castle-back-wall', minX: 36, maxX: 52, minZ: -46.5, maxZ: -43.5 },
  // Workshop walls (south-west entrance open via animated doors!)
  { id: 'workshop-back', minX: 42, maxX: 56, minZ: 18, maxZ: 20 },
  { id: 'workshop-east', minX: 54.5, maxX: 56.5, minZ: 19, maxZ: 33 },
  { id: 'workshop-north-w', minX: 42, maxX: 45, minZ: 19, maxZ: 33 },
];

/**
 * Resolves circle-vs-circle and circle-vs-AABB collisions for smooth sliding movement.
 */
export function resolveWorldCollisions(
  x: number,
  z: number,
  playerRadius = 0.65,
  activeRealm: 'overworld' | 'memory-universe' = 'overworld',
): [number, number] {
  let px = x;
  let pz = z;

  if (activeRealm === 'memory-universe') {
    const r = Math.hypot(px, pz);
    const maxR = 36;
    if (r > maxR) {
      px = (px / r) * maxR;
      pz = (pz / r) * maxR;
    }
    return [px, pz];
  }

  // Keep player inside alpine valley amphitheater
  const r = Math.hypot(px, pz);
  if (r > WORLD_BOUNDARY_RADIUS) {
    px = (px / r) * WORLD_BOUNDARY_RADIUS;
    pz = (pz / r) * WORLD_BOUNDARY_RADIUS;
  }

  for (const c of STATIC_CIRCLE_COLLIDERS) {
    const dx = px - c.x;
    const dz = pz - c.z;
    const dist = Math.hypot(dx, dz);
    const minDist = c.radius + playerRadius;
    if (dist < minDist && dist > 0.0001) {
      px = c.x + (dx / dist) * minDist;
      pz = c.z + (dz / dist) * minDist;
    }
  }

  for (const b of STATIC_BOX_COLLIDERS) {
    const closestX = Math.max(b.minX, Math.min(px, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
    const dx = px - closestX;
    const dz = pz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < playerRadius * playerRadius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = playerRadius - dist;
        px += (dx / dist) * overlap;
        pz += (dz / dist) * overlap;
      } else {
        px += playerRadius;
      }
    }
  }

  return [px, pz];
}
