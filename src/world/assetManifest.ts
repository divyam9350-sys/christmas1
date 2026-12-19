export const CRITICAL_CHARACTER_ASSETS = [
  '/models/characters/girlfriend-christmas-elf-rigged.glb',
  '/models/characters/santa-claus-rigged.glb',
  '/models/characters/reindeer-v1-lod1.glb',
] as const;

export const WORLD_GLB_ASSETS = [
  '/world/buildings/winter-palace.glb',
  '/world/buildings/ice-cream-shop.glb',
  '/world/buildings/historic-timber-log-cabin.glb',
  '/world/buildings/wooden-log-cabin.glb',
  '/world/props/christmas-fireplace.glb',
  '/world/props/melting-snowman.glb',
  '/world/props/advent-candle-wreath.glb',
  '/world/props/christmas-bell-pair.glb',
  '/world/props/christmas-fruitcake.glb',
  '/world/props/christmas-tree-star-topper.glb',
  '/world/north-atlantic/GLB/Low/SM_SnowBank_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_SnowDrift_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Spruce_L_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Spruce_M_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Pine_L_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Pine_M_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Oak_M_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Mid/SM_RockingChair_Realistic_Mid.glb',
  '/world/north-atlantic/GLB/Mid/SM_Campfire_Assembled_Realistic_Mid.glb',
  '/world/north-atlantic/GLB/Mid/SM_LeanTo_Assembled_Realistic_Mid.glb',
] as const;

export const ALL_PRELOAD_ASSETS = [
  ...CRITICAL_CHARACTER_ASSETS,
  ...WORLD_GLB_ASSETS,
] as const;

export function computePreloadProgress(
  itemsLoaded: number,
  itemsTotal: number,
  dbLoading: boolean,
): number {
  const assetRatio = itemsTotal > 0 ? Math.min(1, itemsLoaded / itemsTotal) : 0;
  const dbBonus = dbLoading ? 0 : 8;
  return Math.min(99, Math.round(assetRatio * 91) + dbBonus);
}
