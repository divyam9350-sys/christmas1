import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LAKE_CENTER,
  MARKET_CENTER,
  MEMORY_CASTLE_CENTER,
  SPAWN_POINT,
  STATIC_BOX_COLLIDERS,
  STATIC_CIRCLE_COLLIDERS,
  getWalkableHeight,
  getZoneAtPosition,
  isInsideMemoryCastle,
  resolveWorldCollisions,
} from './terrainMath.ts';
import { GOLDEN_BELLS, STORY_STOPS } from '../config/christmasConfig.ts';

function isTrappedInCollider(x: number, z: number): string | null {
  const [rx, rz] = resolveWorldCollisions(x, z, 0.65);
  if (Math.hypot(rx - x, rz - z) > 0.35) {
    return `shifted from (${x.toFixed(2)}, ${z.toFixed(2)}) to (${rx.toFixed(2)}, ${rz.toFixed(2)})`;
  }
  return null;
}

test('spawn point and every World Map teleport destination are clear and in expected zones', () => {
  assert.equal(isTrappedInCollider(SPAWN_POINT[0], SPAWN_POINT[2]), null, 'Spawn point collides with obstacle');
  assert.ok(Number.isFinite(getWalkableHeight(SPAWN_POINT[0], SPAWN_POINT[2])));

  for (const stop of STORY_STOPS) {
    const [x, z] = stop.position;
    const trap = isTrappedInCollider(x, z);
    assert.equal(trap, null, `Teleport ${stop.title} trapped: ${trap}`);
    assert.ok(Number.isFinite(getWalkableHeight(x, z)), `Non-finite height at ${stop.title}`);
    assert.equal(getZoneAtPosition(x, z), stop.id, `Zone mismatch at ${stop.title}`);
  }

  // Market Plaza teleport destination
  const marketTrap = isTrappedInCollider(101.2, 34.8);
  assert.equal(marketTrap, null, `Market Plaza teleport trapped: ${marketTrap}`);
  assert.equal(getZoneAtPosition(101.2, 34.8), 'frozen-lake', 'Market Plaza teleport should stay in frozen-lake zone');
});

test('entire Starlight Market Plaza stays inside frozen-lake zone (never flips to pine-forest)', () => {
  const marketSpots: Array<[number, number, string]> = [
    [MARKET_CENTER[0], MARKET_CENTER[1], 'center tree'],
    [100.8, 22.8, 'hot cocoa stand'],
    [108.0, 17.5, 'gingerbread house'],
    [115.2, 22.0, 'candy shop'],
    [116.4, 29.0, 'ornament shop'],
    [112.4, 34.4, 'lights shop'],
    [99.8, 29.4, 'gift stall'],
    [105.0, 35.8, 'tree lot'],
    [LAKE_CENTER[0], LAKE_CENTER[1], 'ice rink'],
    [74.5, 40.5, 'bell toss spot'],
  ];
  for (const [x, z, label] of marketSpots) {
    assert.equal(getZoneAtPosition(x, z), 'frozen-lake', `${label} (${x}, ${z}) mapped to wrong zone`);
  }
});

test('Memory Gallery Castle doorway is passable and central heart dais blocks clipping', () => {
  // Walking right through the open South Gothic archway at x=-85, z=-80.5
  assert.equal(isTrappedInCollider(-85, -80.5), null, 'Memory Castle South archway is blocked!');
  assert.equal(isInsideMemoryCastle(-85, -82), true);
  assert.equal(isInsideMemoryCastle(-85, -78), false);

  // Central marble heart pedestal must push player gently outside
  const [hx, hz] = resolveWorldCollisions(MEMORY_CASTLE_CENTER[0] + 0.1, MEMORY_CASTLE_CENTER[1], 0.65);
  assert.ok(
    Math.hypot(hx - MEMORY_CASTLE_CENTER[0], hz - MEMORY_CASTLE_CENTER[1]) >= 2.1,
    'Castle heart dais collider should keep player from walking through pedestal',
  );
});

test('all 6 Golden Bells and static colliders are valid and reachable', () => {
  assert.equal(GOLDEN_BELLS.length, 6);
  for (const bell of GOLDEN_BELLS) {
    const trap = isTrappedInCollider(bell.position[0], bell.position[1]);
    assert.equal(trap, null, `Golden Bell ${bell.label} trapped inside collider: ${trap}`);
  }
  for (const c of STATIC_CIRCLE_COLLIDERS) {
    assert.ok(c.radius > 0 && Number.isFinite(c.x) && Number.isFinite(c.z));
  }
  for (const b of STATIC_BOX_COLLIDERS) {
    assert.ok(b.maxX > b.minX && b.maxZ > b.minZ, `Invalid box collider ${b.id}`);
  }
});

test('christmasContent.json has all 12 existing photos and required letters/dialogue', () => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'src/data/christmasContent.json'), 'utf8');
  const data = JSON.parse(raw) as {
    memories: Array<{ imageUrl: string; title: string }>;
    storyConfig: Record<string, string>;
  };

  assert.equal(data.memories.length, 12, 'Expected all 12 uploaded photos');
  for (const mem of data.memories) {
    const disk = path.join(process.cwd(), 'public', mem.imageUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(disk), `Missing photo file: ${mem.imageUrl}`);
  }

  for (const field of [
    'personalLetter',
    'closingMessage',
    'townNote',
    'wishHeadline',
    'wishDescription',
    'santaLine1',
    'santaLine2',
    'santaLine3',
  ]) {
    assert.ok(data.storyConfig[field]?.trim().length > 0, `Missing storyConfig.${field}`);
  }
});
