export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function shortestAngleDelta(from: number, to: number): number {
  return normalizeAngle(to - from);
}

export interface CameraAutoAlignInput {
  delta: number;
  camYaw: number;
  playerHeading: number;
  inputForward: number;
  inputRight: number;
  isAutoWalking: boolean;
  isDraggingCamera: boolean;
  manualLookCooldown: number;
  alignSettleTimer: number;
}

export interface CameraAutoAlignOutput {
  nextCamYaw: number;
  nextManualLookCooldown: number;
  nextAlignSettleTimer: number;
}

/**
 * Automatically rotates the third-person camera yaw behind Priiiii's facing direction
 * whenever she walks or turns toward any side, and finishes settling briefly after
 * key release. Pauses cleanly during manual orbit drags, camera orbit keys, or
 * pure backward steps (so S does not 180-flip the camera).
 */
export function stepCameraAutoAlign(input: CameraAutoAlignInput): CameraAutoAlignOutput {
  const {
    delta,
    camYaw,
    playerHeading,
    inputForward,
    inputRight,
    isAutoWalking,
    isDraggingCamera,
    manualLookCooldown,
    alignSettleTimer,
  } = input;

  const nextManualLookCooldown = Math.max(0, manualLookCooldown - delta);

  if (isDraggingCamera || manualLookCooldown > 0) {
    return {
      nextCamYaw: normalizeAngle(camYaw),
      nextManualLookCooldown,
      nextAlignSettleTimer: 0,
    };
  }

  const isSideMove = Math.abs(inputRight) > 0.15;
  const isForwardMove = inputForward > 0.15;
  const isPureBackward = inputForward < -0.2 && !isSideMove;

  if (isPureBackward) {
    return {
      nextCamYaw: normalizeAngle(camYaw),
      nextManualLookCooldown,
      nextAlignSettleTimer: 0,
    };
  }

  const targetYaw = normalizeAngle(playerHeading + Math.PI);
  const diff = shortestAngleDelta(camYaw, targetYaw);

  if (isSideMove || isForwardMove || isAutoWalking) {
    // Rotate smoothly behind the character when turning/moving to any side or auto-walking
    const rate = isSideMove ? 3.8 : 2.35;
    const step = diff * Math.min(1, delta * rate);
    return {
      nextCamYaw: normalizeAngle(camYaw + step),
      nextManualLookCooldown,
      nextAlignSettleTimer: 0.85,
    };
  }

  if (alignSettleTimer > 0) {
    const nextAlignSettleTimer = Math.max(0, alignSettleTimer - delta);
    const step = diff * Math.min(1, delta * 3.0);
    return {
      nextCamYaw: normalizeAngle(camYaw + step),
      nextManualLookCooldown,
      nextAlignSettleTimer,
    };
  }

  return {
    nextCamYaw: normalizeAngle(camYaw),
    nextManualLookCooldown,
    nextAlignSettleTimer: 0,
  };
}
