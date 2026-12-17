import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAngle, shortestAngleDelta, stepCameraAutoAlign } from './cameraFollowMath.ts';

test('auto-align rotates camera behind player when going to the right side', () => {
  // Spawn orientation: camYaw = 0 (camera at +Z looking -Z), player turns right (+X -> heading = Math.PI/2)
  // Behind player (+X facing) puts camera at -X => targetYaw = normalizeAngle(Math.PI/2 + Math.PI) = -Math.PI/2
  let camYaw = 0;
  let settle = 0;
  let cooldown = 0;

  for (let i = 0; i < 45; i++) {
    const res = stepCameraAutoAlign({
      delta: 1 / 30,
      camYaw,
      playerHeading: Math.PI / 2,
      inputForward: 0,
      inputRight: 1,
      isAutoWalking: false,
      isDraggingCamera: false,
      manualLookCooldown: cooldown,
      alignSettleTimer: settle,
    });
    camYaw = res.nextCamYaw;
    settle = res.nextAlignSettleTimer;
    cooldown = res.nextManualLookCooldown;
  }

  const remainingError = Math.abs(shortestAngleDelta(camYaw, -Math.PI / 2));
  assert.ok(remainingError < 0.08, `Expected camera to align behind right-facing player, err=${remainingError}`);
  assert.ok(settle > 0.8, 'Settle timer should stay armed while moving sideways');
});

test('auto-align rotates camera behind player when going to the left side', () => {
  let camYaw = 0;
  let settle = 0;

  for (let i = 0; i < 45; i++) {
    const res = stepCameraAutoAlign({
      delta: 1 / 30,
      camYaw,
      playerHeading: -Math.PI / 2,
      inputForward: 0,
      inputRight: -1,
      isAutoWalking: false,
      isDraggingCamera: false,
      manualLookCooldown: 0,
      alignSettleTimer: settle,
    });
    camYaw = res.nextCamYaw;
    settle = res.nextAlignSettleTimer;
  }

  const remainingError = Math.abs(shortestAngleDelta(camYaw, Math.PI / 2));
  assert.ok(remainingError < 0.08, `Expected camera to align behind left-facing player, err=${remainingError}`);
});

test('auto-align continues settling briefly after releasing a side-turn key', () => {
  const initialError = Math.abs(shortestAngleDelta(0.2, -Math.PI / 2));
  let camYaw = 0.2;
  let settle = 0.85;

  for (let i = 0; i < 20; i++) {
    const res = stepCameraAutoAlign({
      delta: 1 / 30,
      camYaw,
      playerHeading: Math.PI / 2,
      inputForward: 0,
      inputRight: 0,
      isAutoWalking: false,
      isDraggingCamera: false,
      manualLookCooldown: 0,
      alignSettleTimer: settle,
    });
    camYaw = res.nextCamYaw;
    settle = res.nextAlignSettleTimer;
  }

  const finalError = Math.abs(shortestAngleDelta(camYaw, -Math.PI / 2));
  assert.ok(finalError < initialError * 0.25, `Expected settle window to reduce error (${finalError} vs ${initialError})`);
  assert.ok(settle >= 0 && settle < 0.25);
});

test('auto-align pauses while dragging or during manual look cooldown', () => {
  const draggingRes = stepCameraAutoAlign({
    delta: 0.05,
    camYaw: 0.4,
    playerHeading: Math.PI / 2,
    inputForward: 0,
    inputRight: 1,
    isAutoWalking: false,
    isDraggingCamera: true,
    manualLookCooldown: 0,
    alignSettleTimer: 0.5,
  });
  assert.equal(draggingRes.nextCamYaw, normalizeAngle(0.4));
  assert.equal(draggingRes.nextAlignSettleTimer, 0);

  const cooldownRes = stepCameraAutoAlign({
    delta: 0.05,
    camYaw: 0.4,
    playerHeading: Math.PI / 2,
    inputForward: 1,
    inputRight: 0,
    isAutoWalking: false,
    isDraggingCamera: false,
    manualLookCooldown: 1.2,
    alignSettleTimer: 0.5,
  });
  assert.equal(cooldownRes.nextCamYaw, normalizeAngle(0.4));
  assert.ok(Math.abs(cooldownRes.nextManualLookCooldown - 1.15) < 1e-6);
});

test('pure backward step does not flip camera 180 degrees', () => {
  const res = stepCameraAutoAlign({
    delta: 0.05,
    camYaw: 0,
    playerHeading: 0, // facing toward camera (+Z) when walking backwards
    inputForward: -1,
    inputRight: 0,
    isAutoWalking: false,
    isDraggingCamera: false,
    manualLookCooldown: 0,
    alignSettleTimer: 0.5,
  });
  assert.equal(res.nextCamYaw, 0);
  assert.equal(res.nextAlignSettleTimer, 0);
});
