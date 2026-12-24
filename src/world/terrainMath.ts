export type ZoneId =
  | 'mountain-gate'
  | 'christmas-town'
  | 'pine-forest'
  | 'frozen-lake'
  | 'warm-cabin'
  | 'grand-palace';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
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

export const fbm2D = (x: number, z: number, octaves = 3): number => {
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

// Region Centers matching Winter Kingdom layout
export const GATE_CENTER: [number, number] = [0, 90];
export const TOWN_CENTER: [number, number] = [0, 0];
export const FOREST_CENTER: [number, number] = [-85, 15];
export const LAKE_CENTER: [number, number] = [88, 48];
export const MARKET_CENTER: [number, number] = [108, 26];
export const CABIN_CENTER: [number, number] = [-85, -90];
export const MEMORY_CASTLE_CENTER: [number, number] = [-85, -90];
export const PALACE_CENTER: [number, number] = [0, -165];

export const SPAWN_POINT: [number, number, number] = [0, 0.2, 121.5];
export const ICE_LEVEL = -0.18;

// Main Winter Kingdom Story Route
export const MAIN_ROUTE: Array<[number, number]> = [
  [0, 125],
  [0, 65],
  [0, 20],
  [-35, 0],
  [-70, -20],
  [-45, -75],
  [0, -110],
  [0, -165],
];

// Branch to Starlight Ice Carnival (formerly empty lake)
export const LAKE_BRANCH: Array<[number, number]> = [
  [0, 20],
  [44, 34],
  [74, 48],
];

// Branch right up to the Enterable Memory Castle front archway
export const CABIN_BRANCH: Array<[number, number]> = [
  [-45, -75],
  [-85, -73],
  [-85, -82],
];

export function isInsideMemoryCastle(x: number, z: number): boolean {
  return x >= -95.4 && x <= -74.6 && z >= -100.8 && z <= -80.2;
}

export function getPathFactor(x: number, z: number): number {
  let factor = 0;

  factor = Math.max(factor, 1 - smoothstep(10, 16, Math.hypot(x - TOWN_CENTER[0], z - TOWN_CENTER[1])));
  factor = Math.max(factor, 1 - smoothstep(14, 22, Math.hypot(x - PALACE_CENTER[0], z - (PALACE_CENTER[1] + 16))));

  const checkPolyline = (pts: Array<[number, number]>, innerW: number, outerW: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const { dist } = distToSegment2D(x, z, ax, az, bx, bz);
      factor = Math.max(factor, 1 - smoothstep(innerW, outerW, dist));
    }
  };

  checkPolyline(MAIN_ROUTE, 2.5, 4.6);
  checkPolyline(LAKE_BRANCH, 2.0, 4.0);
  checkPolyline(CABIN_BRANCH, 2.2, 4.2);

  return Math.max(0, Math.min(1, factor));
}

export function getTerrainHeight(x: number, z: number): number {
  const drift = (fbm2D(x * 0.032 + 10, z * 0.032 + 10, 3) - 0.5) * 2.1;

  const edgeX = Math.max(0, (Math.abs(x) - 120) / 52);
  const edgeZ = z > 0 ? Math.max(0, (z - 134) / 46) : Math.max(0, (-z - 178) / 42);
  const rimFactor = Math.min(1, Math.hypot(edgeX, edgeZ));
  const ridgeNoise = fbm2D(x * 0.045 + 3.1, z * 0.045 + 7.4, 3);
  let h = drift + rimFactor * rimFactor * (28 + ridgeNoise * 34);

  // Flatten Snowfall Mountain Gate entry avenue (wide grand promenade matching intro final frame)
  const gateFlat = gaussian(x, z, 0, 102, 22, 38);
  h = h * (1 - gateFlat * 0.94);

  // Flatten Christmas Town square
  const townFlat = gaussian(x, z, TOWN_CENTER[0], TOWN_CENTER[1], 28, 28);
  h = h * (1 - townFlat * 0.96);

  // Carve Starlight Ice Carnival rink basin (88, 48)
  const lakeMask = gaussian(x, z, LAKE_CENTER[0], LAKE_CENTER[1], 22, 18);
  if (lakeMask > 0.02) {
    h = h * (1 - lakeMask) + -0.75 * lakeMask;
  }

  // Level cobblestone terrace for the redesigned Starlight Christmas Market Plaza (108, 26)
  const marketFlat = gaussian(x, z, MARKET_CENTER[0], MARKET_CENTER[1], 19, 17);
  h = h * (1 - marketFlat * 0.96) + 0.28 * marketFlat;
  if (x >= 96.5 && x <= 119.5 && z >= 15.0 && z <= 37.0) {
    const innerEdge = Math.min(x - 96.5, 119.5 - x, z - 15.0, 37.0 - z);
    const blend = smoothstep(0, 2.2, innerEdge);
    h = h * (1 - blend) + 0.28 * blend;
  }

  // Flat level courtyard & floor for Enterable Memory Gallery Castle (-85, -90)
  const castleFlat = gaussian(x, z, CABIN_CENTER[0], CABIN_CENTER[1], 24, 24);
  h = h * (1 - castleFlat * 0.98) + 0.35 * castleFlat;
  if (x >= -97 && x <= -73 && z >= -102 && z <= -74) {
    h = 0.35;
  }

  // Raise Grand Christmas Palace snowy terrace (0, -165) cleanly via ramp
  const palacePlateau = gaussian(x, z, PALACE_CENTER[0], PALACE_CENTER[1], 32, 28);
  h = h * (1 - palacePlateau) + 2.8 * palacePlateau;

  if (z <= -105 && z >= -155 && Math.abs(x) < 18) {
    const tRamp = smoothstep(-110, -146, z);
    const xBlend = 1 - smoothstep(6, 18, Math.abs(x));
    const rampY = tRamp * 2.8;
    h = h * (1 - xBlend * 0.95) + rampY * (xBlend * 0.95);
  }

  const path = getPathFactor(x, z);
  if (path > 0.05 && z > -110 && !(x >= -98 && x <= -72 && z >= -102 && z <= -72)) {
    const targetRoadY = z < -60 ? smoothstep(-60, -110, z) * 0.25 : 0;
    h = h * (1 - path * 0.85) + targetRoadY * (path * 0.85);
  }

  return h;
}

export function getWalkableHeight(x: number, z: number): number {
  return Math.max(getTerrainHeight(x, z), ICE_LEVEL);
}

export function isOnFrozenLake(x: number, z: number): boolean {
  return getTerrainHeight(x, z) < ICE_LEVEL - 0.04;
}

export function getZoneAtPosition(x: number, z: number): ZoneId {
  if (Math.hypot(x - PALACE_CENTER[0], z - PALACE_CENTER[1]) < 36) return 'grand-palace';
  if (Math.hypot(x - CABIN_CENTER[0], z - CABIN_CENTER[1]) < 30) return 'warm-cabin';
  if (
    Math.hypot(x - LAKE_CENTER[0], z - LAKE_CENTER[1]) < 34 ||
    Math.hypot(x - MARKET_CENTER[0], z - MARKET_CENTER[1]) < 24
  ) {
    return 'frozen-lake';
  }
  if (Math.hypot(x - TOWN_CENTER[0], z - TOWN_CENTER[1]) < 34) return 'christmas-town';
  if (z > 42 && Math.abs(x) < 42) return 'mountain-gate';
  return 'pine-forest';
}

export const STATIC_CIRCLE_COLLIDERS: CircleCollider[] = [
  { id: 'town-tree', x: 0, z: 0, radius: 2.4 },
  { id: 'palace-tree', x: -12, z: -150, radius: 2.2 },
  // Center Ice Crystal Fountain & Bell-Toss Booth on Starlight Ice Carnival
  { id: 'carnival-fountain', x: LAKE_CENTER[0], z: LAKE_CENTER[1], radius: 2.1 },
  { id: 'carnival-bell-booth', x: 71.5, z: 37.5, radius: 1.55 },
  // Starlight Christmas Market Plaza centerpiece & flanking booths
  { id: 'market-center-tree', x: 108.0, z: 26.0, radius: 1.85 },
  { id: 'market-cocoa-stand', x: 100.8, z: 22.8, radius: 2.1 },
  { id: 'market-gingerbread', x: 108.0, z: 17.5, radius: 2.6 },
  { id: 'market-candy-shop', x: 115.2, z: 22.0, radius: 2.4 },
  { id: 'market-ornament-shop', x: 116.4, z: 29.0, radius: 2.4 },
  { id: 'market-lights-shop', x: 112.4, z: 34.4, radius: 2.4 },
  { id: 'market-gift-stall', x: 99.8, z: 29.4, radius: 2.0 },
  { id: 'market-tree-lot', x: 105.0, z: 35.8, radius: 2.0 },
  // Memory Gallery Castle central marble dais & crystal heart pedestal
  { id: 'castle-heart-dais', x: MEMORY_CASTLE_CENTER[0], z: MEMORY_CASTLE_CENTER[1], radius: 1.6 },
];

export const STATIC_BOX_COLLIDERS: BoxCollider[] = [
  // Christmas Town Buildings
  { id: 'town-shop', minX: 11.2, maxX: 18.8, minZ: -1.8, maxZ: 5.8 },
  { id: 'town-cabin-nw', minX: -19.5, maxX: -12.5, minZ: -9.5, maxZ: -2.5 },
  { id: 'town-cabin-ne', minX: 12.5, maxX: 19.5, minZ: -15.5, maxZ: -8.5 },
  { id: 'town-cabin-sw', minX: -18.5, maxX: -11.5, minZ: 7.5, maxZ: 14.5 },
  { id: 'town-cocoa-stand', minX: 8.4, maxX: 11.2, minZ: 9.2, maxZ: 12.0 },
  { id: 'town-ornament-shop', minX: -11.6, maxX: -8.8, minZ: -15.6, maxZ: -12.8 },
  { id: 'town-candy-shop', minX: 6.6, maxX: 9.8, minZ: -17.1, maxZ: -13.9 },
  { id: 'town-west-stall', minX: -21.0, maxX: -18.0, minZ: 0.3, maxZ: 3.3 },
  { id: 'town-gingerbread', minX: -17.4, maxX: -11.6, minZ: 19.1, maxZ: 24.9 },
  { id: 'town-elf-workyard', minX: 19.4, maxX: 27.6, minZ: -6.6, maxZ: 1.6 },
  { id: 'town-tree-lot', minX: -25.3, maxX: -19.7, minZ: -18.8, maxZ: -13.2 },

  // Enterable Memory Gallery Castle Walls (-85, -90) with 4.8m open South Archway
  { id: 'mem-castle-back', minX: -95.8, maxX: -74.2, minZ: -101.4, maxZ: -99.8 },
  { id: 'mem-castle-left', minX: -95.8, maxX: -94.4, minZ: -101.4, maxZ: -79.8 },
  { id: 'mem-castle-right', minX: -75.6, maxX: -74.2, minZ: -101.4, maxZ: -79.8 },
  { id: 'mem-castle-front-l', minX: -95.8, maxX: -87.4, minZ: -81.2, maxZ: -79.8 },
  { id: 'mem-castle-front-r', minX: -82.6, maxX: -74.2, minZ: -81.2, maxZ: -79.8 },

  // Grand Christmas Palace building body (leaving forecourt at z = -152..-140 wide open)
  { id: 'grand-palace-body', minX: -15, maxX: 15, minZ: -179, maxZ: -159 },
  { id: 'palace-reindeer-stable', minX: 10.6, maxX: 18.4, minZ: -157.4, maxZ: -149.6 },
];

export function resolveWorldCollisions(
  x: number,
  z: number,
  playerRadius = 0.65,
): [number, number] {
  let px = Math.max(-135, Math.min(135, x));
  let pz = Math.max(-182, Math.min(142, z));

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
