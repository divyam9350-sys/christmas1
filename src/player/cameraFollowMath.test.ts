import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTO_ALIGN_DEADZONE,
  AUTO_ALIGN_DELAY,
  normalizeAngle,
  shortestAngleDelta,
  stepCameraAutoAlign,
} from './cameraFollowMath.ts';

test('auto-align waits through grace delay before gently rotating behind player', () => {
  let camYaw = 0;
  let settle = 0;
  let delay = AUTO_ALIGN_DELAY;

  // During the initial 0.45s sidestep, camera should stay calm and not whip
  for (let i = 0; i < 13; i++) {
    const res = stepCameraAutoAlign({
      delta: 1 / 30,
      camYaw,
      playerHeading: Math.PI / 2,
      inputForward: 0,
      inputRight: 1,
      isAutoWalking: false,
      isDraggingCamera: false,
      manualLookCooldown: 0,
      alignSettleTimer: settle,
      alignDelayTimer: delay,
    });
    camYaw = res.nextCamYaw;
    settle = res.nextAlignSettleTimer;
    delay = res.nextAlignDelayTimer;
  }
  assert.equal(camYaw, 0, 'Camera must wait during grace delay before rotating');

  // After holding turn past the grace delay, camera smoothly rotates toward behind player
  for (let i = 0; i < 60; i++) {
    const res = stepCameraAutoAlign({
      delta: 1 / 30,
      camYaw,
      playerHeading: Math.PI / 2,
      inputForward: 0,
      inputRight: 1,
      isAutoWalking: false,
      isDraggingCamera: false,
      manualLookCooldown: 0,
      alignSettleTimer: settle,
      alignDelayTimer: delay,
    });
    camYaw = res.nextCamYaw;
    settle = res.nextAlignSettleTimer;
    delay = res.nextAlignDelayTimer;
  }

  const remainingError = Math.abs(shortestAngleDelta(camYaw, -Math.PI / 2));
  assert.ok(remainingError <= AUTO_ALIGN_DEADZONE + 0.05, `Expected smooth alignment, err=${remainingError}`);
});

test('auto-align rotates camera behind left-facing player smoothly', () => {
  let camYaw = 0;
  let settle = 0;
  let delay = 0;

  for (let i = 0; i < 75; i++) {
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
      alignDelayTimer: delay,
    });
    camYaw = res.nextCamYaw;
    settle = res.nextAlignSettleTimer;
    delay = res.nextAlignDelayTimer;
  }

  const remainingError = Math.abs(shortestAngleDelta(camYaw, Math.PI / 2));
  assert.ok(remainingError <= AUTO_ALIGN_DEADZONE + 0.05, `Expected left alignment, err=${remainingError}`);
});

test('auto-align ignores tiny angle changes inside deadzone', () => {
  const res = stepCameraAutoAlign({
    delta: 0.033,
    camYaw: Math.PI - 0.1,
    playerHeading: 0,
    inputForward: 1,
    inputRight: 0,
    isAutoWalking: false,
    isDraggingCamera: false,
    manualLookCooldown: 0,
    alignSettleTimer: 0.5,
    alignDelayTimer: 0,
  });
  assert.equal(res.nextCamYaw, normalizeAngle(Math.PI - 0.1));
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
    alignDelayTimer: 0,
  });
  assert.equal(draggingRes.nextCamYaw, normalizeAngle(0.4));
  assert.equal(draggingRes.nextAlignDelayTimer, AUTO_ALIGN_DELAY);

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
    alignDelayTimer: 0,
  });
  assert.equal(cooldownRes.nextCamYaw, normalizeAngle(0.4));
  assert.ok(Math.abs(cooldownRes.nextManualLookCooldown - 1.15) < 1e-6);
});

test('pure backward step does not flip camera 180 degrees', () => {
  const res = stepCameraAutoAlign({
    delta: 0.05,
    camYaw: 0,
    playerHeading: 0,
    inputForward: -1,
    inputRight: 0,
    isAutoWalking: false,
    isDraggingCamera: false,
    manualLookCooldown: 0,
    alignSettleTimer: 0.5,
    alignDelayTimer: 0,
  });
  assert.equal(res.nextCamYaw, 0);
  assert.equal(res.nextAlignDelayTimer, AUTO_ALIGN_DELAY);
});
