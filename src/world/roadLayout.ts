import {
  CABIN_BRANCH,
  ICE_LEVEL,
  LAKE_BRANCH,
  MAIN_ROUTE,
  getTerrainHeight,
} from './terrainMath.ts';

export interface RoadInstance {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  sx: number;
  sy: number;
  sz: number;
}

export interface RoadLayoutData {
  clearedStone: RoadInstance[];
  northPoleLane: RoadInstance[];
  plazaPaving: RoadInstance[];
  snowbank: RoadInstance[];
  candyMarkers: RoadInstance[];
  lowStoneWall: RoadInstance[];
  pathStoneA: RoadInstance[];
  pathStoneB: RoadInstance[];
}

/** Deterministic pseudo-random helper so road stones never shift across reloads. */
function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Pitch angle along forward direction (dx, dz) matching terrain slope smoothly. */
function sampleSlope(x: number, z: number, dirX: number, dirZ: number, step = 1.4): number {
  const yFwd = Math.max(ICE_LEVEL + 0.02, getTerrainHeight(x + dirX * step, z + dirZ * step));
  const yBack = Math.max(ICE_LEVEL + 0.02, getTerrainHeight(x - dirX * step, z - dirZ * step));
  return Math.atan2(yFwd - yBack, step * 2);
}

/** Samples a polyline at uniform spacing, yielding position, tangent, perpendicular, and slope. */
function samplePolyline(
  pts: Array<[number, number]>,
  spacing: number,
  skipStart = 0,
  skipEnd = 0,
): Array<{ x: number; z: number; dx: number; dz: number; px: number; pz: number; s: number; totalLen: number }> {
  const out: Array<{ x: number; z: number; dx: number; dz: number; px: number; pz: number; s: number; totalLen: number }> = [];

  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(len);
    totalLen += len;
  }

  const startS = Math.max(0, skipStart);
  const endS = Math.max(startS, totalLen - skipEnd);
  const count = Math.max(1, Math.floor((endS - startS) / spacing));
  const realStep = (endS - startS) / count;

  let segIdx = 0;
  let accum = 0;
  for (let k = 0; k <= count; k++) {
    const s = startS + k * realStep;
    while (segIdx < segLens.length - 1 && accum + segLens[segIdx] < s) {
      accum += segLens[segIdx];
      segIdx++;
    }
    const segLen = Math.max(0.0001, segLens[segIdx]);
    const localT = Math.max(0, Math.min(1, (s - accum) / segLen));
    const [ax, az] = pts[segIdx];
    const [bx, bz] = pts[segIdx + 1];
    const dx = (bx - ax) / segLen;
    const dz = (bz - az) / segLen;
    out.push({
      x: ax + (bx - ax) * localT,
      z: az + (bz - az) * localT,
      dx,
      dz,
      px: -dz,
      pz: dx,
      s,
      totalLen,
    });
  }
  return out;
}

function insideLakeWater(x: number, z: number): boolean {
  return getTerrainHeight(x, z) < ICE_LEVEL + 0.04;
}

function insideTownCenter(x: number, z: number): boolean {
  return Math.hypot(x, z) < 9.5;
}

function insidePalaceForecourt(x: number, z: number): boolean {
  return Math.abs(x) < 10.5 && z < -141.5 && z > -156.5;
}

function insideMemoryCastleInterior(x: number, z: number): boolean {
  return x >= -95.8 && x <= -74.2 && z >= -101.6 && z <= -80.4;
}

function nearBellBooth(x: number, z: number): boolean {
  return Math.hypot(x - 71.5, z - 37.5) < 2.6;
}

/**
 * Generates instanced placements for all downloaded 3D road, cobblestone, snowbank,
 * wall, and marker GLBs across every Winter Kingdom route.
 */
export function buildWinterRoadLayout(): RoadLayoutData {
  const clearedStone: RoadInstance[] = [];
  const northPoleLane: RoadInstance[] = [];
  const plazaPaving: RoadInstance[] = [];
  const snowbank: RoadInstance[] = [];
  const candyMarkers: RoadInstance[] = [];
  const lowStoneWall: RoadInstance[] = [];
  const pathStoneA: RoadInstance[] = [];
  const pathStoneB: RoadInstance[] = [];

  let seed = 1;
  const rnd = () => hash1(seed++);

  // Helper: orient local +Z axis along (dx, dz) with upward pitch along slope
  const zYaw = (dx: number, dz: number) => Math.atan2(dx, dz);
  // Helper: orient local +X axis along (dx, dz)
  const xYaw = (dx: number, dz: number) => Math.atan2(-dz, dx);

  /* 1. GRAND SNOWFALL MOUNTAIN GATE AVENUE: [0, 126] -> [0, 14] */
  const gateRoute: Array<[number, number]> = [[0, 126], [0, 14]];
  for (const pt of samplePolyline(gateRoute, 3.85)) {
    if (insideTownCenter(pt.x, pt.z)) continue;
    const slope = sampleSlope(pt.x, pt.z, pt.dx, pt.dz);
    const y = Math.max(ICE_LEVEL + 0.05, getTerrainHeight(pt.x, pt.z));
    // Double-wide cobblestone carriageway (2 lanes × 1.88m = 3.76m + subtle center stone)
    for (const laneOffset of [-1.72, 0, 1.72]) {
      const lx = pt.x + pt.px * laneOffset;
      const lz = pt.z + pt.pz * laneOffset;
      northPoleLane.push({
        x: lx,
        y: getTerrainHeight(lx, lz) + 0.045,
        z: lz,
        yaw: zYaw(pt.dx, pt.dz),
        pitch: -slope,
        roll: 0,
        sx: laneOffset === 0 ? 1.08 : 0.96,
        sy: 1.0,
        sz: 1.04,
      });
    }
    // Sculpted ploughed snowbanks framing both shoulders (kept clear of Gate arches/props)
    const bankDist = pt.z > 54 ? 4.4 : 3.9;
    if (pt.z < 122 && pt.z > 16) {
      for (const side of [-1, 1]) {
        const bx = pt.x + pt.px * bankDist * side;
        const bz = pt.z + pt.pz * bankDist * side;
        if (Math.hypot(bx - 3.6, bz - 102) < 1.8) continue; // Keep Gatehouse Bell clear
        snowbank.push({
          x: bx,
          y: getTerrainHeight(bx, bz) - 0.06,
          z: bz,
          yaw: xYaw(pt.dx * side, pt.dz * side),
          pitch: 0,
          roll: 0,
          sx: 1.02 + rnd() * 0.14,
          sy: 0.72 + rnd() * 0.25,
          sz: 0.85 + rnd() * 0.18,
        });
      }
    }
    // Festive candy-cane path markers every other tile near town & gatehouse
    if (Math.round(pt.s / 3.85) % 3 === 0 && pt.z < 118 && pt.z > 18) {
      for (const side of [-1, 1]) {
        const mx = pt.x + pt.px * 3.1 * side;
        const mz = pt.z + pt.pz * 3.1 * side;
        candyMarkers.push({
          x: mx,
          y: getTerrainHeight(mx, mz) + 0.02,
          z: mz,
          yaw: xYaw(pt.dx, pt.dz),
          pitch: 0,
          roll: 0,
          sx: 0.95,
          sy: 1.0,
          sz: 1.0,
        });
      }
    }
    // Occasional snow-dusted edge flagstones along shoulder
    if (rnd() > 0.35) {
      const side = rnd() > 0.5 ? 1 : -1;
      const sx = pt.x + pt.px * (2.65 + rnd() * 0.55) * side;
      const sz = pt.z + pt.pz * (2.65 + rnd() * 0.55) * side;
      pathStoneA.push({
        x: sx,
        y: getTerrainHeight(sx, sz) + 0.025,
        z: sz,
        yaw: rnd() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        sx: 0.9 + rnd() * 0.35,
        sy: 1.0,
        sz: 0.9 + rnd() * 0.35,
      });
    }
    void y;
  }

  /* 2. ENCHANTED PINE FOREST WINDING ROAD: MAIN_ROUTE[2..6] ([0, 20] -> [0, -110]) */
  const forestRoute = MAIN_ROUTE.slice(2, 7);
  for (const pt of samplePolyline(forestRoute, 2.05, 8.5, 0)) {
    if (insideTownCenter(pt.x, pt.z) || insideMemoryCastleInterior(pt.x, pt.z)) continue;
    const slope = sampleSlope(pt.x, pt.z, pt.dx, pt.dz);
    const yaw = zYaw(pt.dx, pt.dz);

    // Double-wide snow-cleared 3D stone slabs (2 × 2m tiles with subtle natural rotation)
    for (const lane of [-1.02, 1.02]) {
      const lx = pt.x + pt.px * lane;
      const lz = pt.z + pt.pz * lane;
      const jitterYaw = (rnd() - 0.5) * 0.08;
      clearedStone.push({
        x: lx,
        y: getTerrainHeight(lx, lz) + 0.015,
        z: lz,
        yaw: yaw + jitterYaw,
        pitch: -slope,
        roll: 0,
        sx: 1.08 + rnd() * 0.08,
        sy: 1.15,
        sz: 1.08 + rnd() * 0.08,
      });
    }

    // Center seam cobblestone accent every ~2m
    if (rnd() > 0.25) {
      const ox = (rnd() - 0.5) * 0.5;
      const oz = (rnd() - 0.5) * 0.5;
      const stoneX = pt.x + ox;
      const stoneZ = pt.z + oz;
      const bucket = rnd() > 0.45 ? pathStoneA : pathStoneB;
      bucket.push({
        x: stoneX,
        y: getTerrainHeight(stoneX, stoneZ) + 0.08,
        z: stoneZ,
        yaw: rnd() * Math.PI * 2,
        pitch: -slope,
        roll: 0,
        sx: 1.1 + rnd() * 0.45,
        sy: 1.0,
        sz: 1.1 + rnd() * 0.45,
      });
    }

    // Sculpted ploughed snowbank shoulders alternating organically
    if (Math.round(pt.s / 2.05) % 2 === 0) {
      for (const side of [-1, 1]) {
        if (rnd() < 0.16) continue;
        // Keep side clear where branch exits to Memory Castle near (-45, -75)
        if (Math.hypot(pt.x - -45, pt.z - -75) < 7.5 && side < 0) continue;
        const bx = pt.x + pt.px * (3.15 + rnd() * 0.45) * side;
        const bz = pt.z + pt.pz * (3.15 + rnd() * 0.45) * side;
        snowbank.push({
          x: bx,
          y: getTerrainHeight(bx, bz) - 0.08,
          z: bz,
          yaw: xYaw(pt.dx * side, pt.dz * side) + (rnd() - 0.5) * 0.12,
          pitch: 0,
          roll: 0,
          sx: 0.96 + rnd() * 0.16,
          sy: 0.65 + rnd() * 0.28,
          sz: 0.78 + rnd() * 0.2,
        });
      }
    }

    // Subtle candy-cane markers every ~14m along the forest trail
    if (Math.round(pt.s / 2.05) % 7 === 0) {
      const side = Math.round(pt.s / 2.05) % 14 === 0 ? 1 : -1;
      const mx = pt.x + pt.px * 2.45 * side;
      const mz = pt.z + pt.pz * 2.45 * side;
      candyMarkers.push({
        x: mx,
        y: getTerrainHeight(mx, mz) + 0.01,
        z: mz,
        yaw: xYaw(pt.dx, pt.dz),
        pitch: 0,
        roll: 0,
        sx: 0.85,
        sy: 0.92,
        sz: 0.85,
      });
    }
  }

  /* 3. GRAND PALACE ROYAL APPROACH RAMP: [0, -108] -> [0, -144] */
  const palaceRamp: Array<[number, number]> = [[0, -108], [0, -143]];
  for (const pt of samplePolyline(palaceRamp, 3.85)) {
    const slope = sampleSlope(pt.x, pt.z, pt.dx, pt.dz, 1.8);
    // Double-wide grand stone plaza paving tiles
    for (const lane of [-1.95, 1.95]) {
      const lx = pt.x + pt.px * lane;
      const lz = pt.z + pt.pz * lane;
      plazaPaving.push({
        x: lx,
        y: getTerrainHeight(lx, lz) + 0.055,
        z: lz,
        yaw: zYaw(pt.dx, pt.dz),
        pitch: -slope,
        roll: 0,
        sx: 1.01,
        sy: 1.0,
        sz: 1.01,
      });
    }
    // Royal low stone curbing walls flanking both sides of the palace ramp
    if (pt.z < -111 && pt.z > -141) {
      for (const side of [-1, 1]) {
        const wx = pt.x + pt.px * 4.25 * side;
        const wz = pt.z + pt.pz * 4.25 * side;
        lowStoneWall.push({
          x: wx,
          y: getTerrainHeight(wx, wz) - 0.05,
          z: wz,
          yaw: xYaw(pt.dx, pt.dz),
          pitch: 0,
          roll: slope,
          sx: 1.96,
          sy: 0.92,
          sz: 1.0,
        });
      }
    }
  }

  // Grand Palace paved forecourt apron (under the sleigh, dance & kiss scene)
  for (let gx = -6; gx <= 6; gx += 4) {
    for (let gz = -153; gz <= -145; gz += 4) {
      plazaPaving.push({
        x: gx,
        y: getTerrainHeight(gx, gz) + 0.055,
        z: gz,
        yaw: 0,
        pitch: 0,
        roll: 0,
        sx: 1.01,
        sy: 1.0,
        sz: 1.01,
      });
    }
  }

  /* 4. STARLIGHT ICE CARNIVAL BRANCH: LAKE_BRANCH ([0, 20] -> [74, 48]) */
  for (const pt of samplePolyline(LAKE_BRANCH, 2.1, 7.5, 4.0)) {
    if (insideLakeWater(pt.x, pt.z) || insideTownCenter(pt.x, pt.z) || nearBellBooth(pt.x, pt.z)) continue;
    const slope = sampleSlope(pt.x, pt.z, pt.dx, pt.dz);
    const yaw = zYaw(pt.dx, pt.dz);
    for (const lane of [-0.98, 0.98]) {
      const lx = pt.x + pt.px * lane;
      const lz = pt.z + pt.pz * lane;
      if (insideLakeWater(lx, lz) || nearBellBooth(lx, lz)) continue;
      clearedStone.push({
        x: lx,
        y: getTerrainHeight(lx, lz) + 0.015,
        z: lz,
        yaw: yaw + (rnd() - 0.5) * 0.08,
        pitch: -slope,
        roll: 0,
        sx: 1.05,
        sy: 1.1,
        sz: 1.06,
      });
    }
    if (Math.round(pt.s / 2.1) % 5 === 0) {
      for (const side of [-1, 1]) {
        const mx = pt.x + pt.px * 2.35 * side;
        const mz = pt.z + pt.pz * 2.35 * side;
        if (insideLakeWater(mx, mz) || nearBellBooth(mx, mz)) continue;
        candyMarkers.push({
          x: mx,
          y: getTerrainHeight(mx, mz) + 0.01,
          z: mz,
          yaw: xYaw(pt.dx, pt.dz),
          pitch: 0,
          roll: 0,
          sx: 0.85,
          sy: 0.95,
          sz: 0.85,
        });
      }
    }
  }

  /* 5. CONNECTOR TO STARLIGHT MARKET PLAZA ARCHWAY ([68, 42] -> [100.2, 33.8]) */
  const marketConnector: Array<[number, number]> = [
    [62, 42],
    [82, 40],
    [98.8, 34.6],
  ];
  for (const pt of samplePolyline(marketConnector, 2.05)) {
    if (insideLakeWater(pt.x, pt.z) || nearBellBooth(pt.x, pt.z)) continue;
    const slope = sampleSlope(pt.x, pt.z, pt.dx, pt.dz);
    for (const lane of [-0.95, 0.95]) {
      const lx = pt.x + pt.px * lane;
      const lz = pt.z + pt.pz * lane;
      if (insideLakeWater(lx, lz) || nearBellBooth(lx, lz)) continue;
      clearedStone.push({
        x: lx,
        y: getTerrainHeight(lx, lz) + 0.02,
        z: lz,
        yaw: zYaw(pt.dx, pt.dz) + (rnd() - 0.5) * 0.06,
        pitch: -slope,
        roll: 0,
        sx: 1.04,
        sy: 1.1,
        sz: 1.05,
      });
    }
    if (Math.round(pt.s / 2.05) % 4 === 0) {
      const mx = pt.x + pt.px * -2.25;
      const mz = pt.z + pt.pz * -2.25;
      if (!insideLakeWater(mx, mz) && !nearBellBooth(mx, mz)) {
        candyMarkers.push({
          x: mx,
          y: getTerrainHeight(mx, mz) + 0.01,
          z: mz,
          yaw: xYaw(pt.dx, pt.dz),
          pitch: 0,
          roll: 0,
          sx: 0.85,
          sy: 0.9,
          sz: 0.85,
        });
      }
    }
  }

  /* 6. MEMORY GALLERY CASTLE APPROACH: CABIN_BRANCH ([-45, -75] -> [-85, -80.4]) */
  for (const pt of samplePolyline(CABIN_BRANCH, 2.05, 1.5, 0.8)) {
    if (insideMemoryCastleInterior(pt.x, pt.z)) continue;
    const slope = sampleSlope(pt.x, pt.z, pt.dx, pt.dz);
    for (const lane of [-1.0, 1.0]) {
      const lx = pt.x + pt.px * lane;
      const lz = pt.z + pt.pz * lane;
      if (insideMemoryCastleInterior(lx, lz)) continue;
      clearedStone.push({
        x: lx,
        y: getTerrainHeight(lx, lz) + 0.02,
        z: lz,
        yaw: zYaw(pt.dx, pt.dz),
        pitch: -slope,
        roll: 0,
        sx: 1.08,
        sy: 1.15,
        sz: 1.08,
      });
    }
    if (Math.round(pt.s / 2.05) % 3 === 0) {
      const side = Math.round(pt.s / 2.05) % 6 === 0 ? 1 : -1;
      const bx = pt.x + pt.px * 3.1 * side;
      const bz = pt.z + pt.pz * 3.1 * side;
      if (!insideMemoryCastleInterior(bx, bz)) {
        snowbank.push({
          x: bx,
          y: getTerrainHeight(bx, bz) - 0.06,
          z: bz,
          yaw: xYaw(pt.dx * side, pt.dz * side),
          pitch: 0,
          roll: 0,
          sx: 0.88,
          sy: 0.62,
          sz: 0.72,
        });
      }
    }
  }

  // Memory Castle South Entry Plaza (right outside the Gothic arch at z = -80..-73)
  for (const gx of [-87, -83]) {
    for (const gz of [-77.8, -74.0]) {
      plazaPaving.push({
        x: gx,
        y: getTerrainHeight(gx, gz) + 0.045,
        z: gz,
        yaw: 0,
        pitch: 0,
        roll: 0,
        sx: 1.0,
        sy: 1.0,
        sz: 1.0,
      });
    }
  }
  // Low stone wing walls framing the Castle courtyard outside the open doorway
  for (const side of [-1, 1]) {
    lowStoneWall.push({
      x: -85 + side * 4.4,
      y: getTerrainHeight(-85 + side * 4.4, -77.6) - 0.04,
      z: -77.6,
      yaw: 0,
      pitch: 0,
      roll: 0,
      sx: 1.35,
      sy: 0.9,
      sz: 1.0,
    });
  }

  /* 7. CHRISTMAS TOWN SQUARE COBBLESTONE PLAZA RING ([0, 0]) */
  for (const ringR of [4.8, 8.3]) {
    const count = ringR < 6 ? 8 : 14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const rx = Math.cos(ang) * ringR;
      const rz = Math.sin(ang) * ringR;
      plazaPaving.push({
        x: rx,
        y: getTerrainHeight(rx, rz) + (ringR < 6 ? 0.048 : 0.04),
        z: rz,
        yaw: -ang + Math.PI / 2,
        pitch: 0,
        roll: 0,
        sx: ringR < 6 ? 0.94 : 0.92,
        sy: 1.0,
        sz: ringR < 6 ? 0.94 : 0.92,
      });
    }
  }

  // Organic scattered flagstones transitioning out from Town Square toward snow drifts
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + rnd() * 0.14;
    const rad = 10.6 + rnd() * 3.0;
    const sx = Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    const bucket = i % 2 === 0 ? pathStoneA : pathStoneB;
    bucket.push({
      x: sx,
      y: getTerrainHeight(sx, sz) + 0.03,
      z: sz,
      yaw: rnd() * Math.PI * 2,
      pitch: 0,
      roll: 0,
      sx: 1.15 + rnd() * 0.55,
      sy: 1.0,
      sz: 1.15 + rnd() * 0.55,
    });
  }

  void insidePalaceForecourt;

  return {
    clearedStone,
    northPoleLane,
    plazaPaving,
    snowbank,
    candyMarkers,
    lowStoneWall,
    pathStoneA,
    pathStoneB,
  };
}
