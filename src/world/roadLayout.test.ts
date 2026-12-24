import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildWinterRoadLayout } from './roadLayout.ts';

const REQUIRED_ROAD_GLBS = [
  'cleared-stone-path-tile.glb',
  'north-pole-lane-tile.glb',
  'ploughed-snowbank-run.glb',
  'candy-cane-path-markers.glb',
  'low-stone-wall.glb',
  'path-stone-a.glb',
  'path-stone-b.glb',
  'plaza-paving-tile.glb',
];

test('all downloaded 3D road GLB models exist and are non-empty', () => {
  for (const fname of REQUIRED_ROAD_GLBS) {
    const full = path.join(process.cwd(), 'public/world/downloaded', fname);
    assert.ok(fs.existsSync(full), `Missing road GLB: ${fname}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 4096, `Road GLB unexpectedly tiny: ${fname} (${stat.size} bytes)`);
  }
});

test('buildWinterRoadLayout produces finite placements across every category', () => {
  const layout = buildWinterRoadLayout();
  for (const [key, list] of Object.entries(layout)) {
    assert.ok(list.length > 0, `Road layer ${key} should not be empty`);
    for (const item of list) {
      for (const field of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'sx', 'sy', 'sz'] as const) {
        assert.ok(Number.isFinite(item[field]), `Non-finite ${field} in ${key}`);
      }
    }
  }
});

test('no road tile blocks Memory Castle interior or Bell-Breaking Game booth', () => {
  const layout = buildWinterRoadLayout();
  for (const [key, list] of Object.entries(layout)) {
    for (const item of list) {
      const insideCastle =
        item.x > -95.2 && item.x < -74.8 && item.z > -101.0 && item.z < -80.6;
      assert.equal(insideCastle, false, `Road item in ${key} entered Memory Castle at (${item.x}, ${item.z})`);
      const distBellBooth = Math.hypot(item.x - 71.5, item.z - 37.5);
      assert.ok(distBellBooth >= 2.5, `Road item in ${key} overlaps Bell-Breaking booth (${distBellBooth})`);
    }
  }
});
