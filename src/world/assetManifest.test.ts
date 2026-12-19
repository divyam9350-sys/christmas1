import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_PRELOAD_ASSETS,
  CRITICAL_CHARACTER_ASSETS,
  computePreloadProgress,
} from './assetManifest.ts';

test('all critical characters and world GLB assets exist in public/', () => {
  assert.ok(CRITICAL_CHARACTER_ASSETS.length >= 3);
  for (const url of ALL_PRELOAD_ASSETS) {
    const filePath = path.join(process.cwd(), 'public', url.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing public asset for Vercel: ${url}`);
  }
});

test('self-hosted Draco and Basis decoder files exist in public/', () => {
  const decoders = [
    'public/draco/draco_decoder.js',
    'public/draco/draco_decoder.wasm',
    'public/draco/draco_wasm_wrapper.js',
    'public/basis/basis_transcoder.js',
    'public/basis/basis_transcoder.wasm',
  ];
  for (const rel of decoders) {
    assert.ok(fs.existsSync(path.join(process.cwd(), rel)), `Missing decoder asset: ${rel}`);
  }
});

test('computePreloadProgress scales smoothly and reserves final readiness for db + assets', () => {
  assert.equal(computePreloadProgress(0, 23, true), 0);
  assert.equal(computePreloadProgress(23, 23, true), 91);
  assert.equal(computePreloadProgress(23, 23, false), 99);
});
