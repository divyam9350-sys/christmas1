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
  alignDelayTimer: number;
}

export interface CameraAutoAlignOutput {
  nextCamYaw: number;
  nextManualLookCooldown: number;
  nextAlignSettleTimer: number;
  nextAlignDelayTimer: number;
}

export const AUTO_ALIGN_DELAY = 0.65;
export const AUTO_ALIGN_DEADZONE = 0.2;

/**
 * Gently glides the third-person camera behind Priiiii's facing direction after a short
 * natural delay so quick side steps never whip the screen around. Respects a small deadzone,
 * pauses cleanly during manual drags/look cooldowns, and never flips 180° on pure backward steps.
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
    alignDelayTimer,
  } = input;

  const nextManualLookCooldown = Math.max(0, manualLookCooldown - delta);

  if (isDraggingCamera || manualLookCooldown > 0) {
    return {
      nextCamYaw: normalizeAngle(camYaw),
      nextManualLookCooldown,
      nextAlignSettleTimer: 0,
      nextAlignDelayTimer: AUTO_ALIGN_DELAY,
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
      nextAlignDelayTimer: AUTO_ALIGN_DELAY,
    };
  }

  const targetYaw = normalizeAngle(playerHeading + Math.PI);
  const diff = shortestAngleDelta(camYaw, targetYaw);
  const absDiff = Math.abs(diff);

  if (isSideMove || isForwardMove || isAutoWalking) {
    // Wait briefly before beginning auto-follow so short sidesteps stay calm and steady
    if (!isAutoWalking && alignDelayTimer > 0) {
      return {
        nextCamYaw: normalizeAngle(camYaw),
        nextManualLookCooldown,
        nextAlignSettleTimer: 0.9,
        nextAlignDelayTimer: Math.max(0, alignDelayTimer - delta),
      };
    }

    if (absDiff < AUTO_ALIGN_DEADZONE) {
      return {
        nextCamYaw: normalizeAngle(camYaw),
        nextManualLookCooldown,
        nextAlignSettleTimer: 0.6,
        nextAlignDelayTimer: 0,
      };
    }

    // Gentle ease-in turn rate proportional to angle error (capped for cinematic smoothness)
    const errorScale = Math.min(1.6, 0.75 + absDiff * 0.55);
    const baseRate = isAutoWalking ? 1.65 : isSideMove ? 1.45 : 1.05;
    const rate = baseRate * errorScale;
    const step = diff * Math.min(1, delta * rate);
    return {
      nextCamYaw: normalizeAngle(camYaw + step),
      nextManualLookCooldown,
      nextAlignSettleTimer: 0.95,
      nextAlignDelayTimer: 0,
    };
  }

  // After stopping, finish gently settling only if auto-align had already engaged
  if (alignSettleTimer > 0 && alignDelayTimer <= 0 && absDiff > AUTO_ALIGN_DEADZONE * 0.6) {
    const nextAlignSettleTimer = Math.max(0, alignSettleTimer - delta);
    const step = diff * Math.min(1, delta * 1.35);
    return {
      nextCamYaw: normalizeAngle(camYaw + step),
      nextManualLookCooldown,
      nextAlignSettleTimer,
      nextAlignDelayTimer: 0,
    };
  }

  // Reset delay gracefully once idle
  return {
    nextCamYaw: normalizeAngle(camYaw),
    nextManualLookCooldown,
    nextAlignSettleTimer: 0,
    nextAlignDelayTimer: Math.min(AUTO_ALIGN_DELAY, alignDelayTimer + delta * 1.5),
  };
}
