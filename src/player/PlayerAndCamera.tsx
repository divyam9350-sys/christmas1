import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../audio/SoundEngine';
import { GOLDEN_BELLS } from '../config/christmasConfig';
import { useGameStore, type InteractionTarget } from '../state/useGameStore';
import {
  LAKE_CENTER,
  MEMORY_CASTLE_CENTER,
  SPAWN_POINT,
  STATIC_CIRCLE_COLLIDERS,
  getTerrainHeight,
  getWalkableHeight,
  getZoneAtPosition,
  isInsideMemoryCastle,
  isOnFrozenLake,
  resolveWorldCollisions,
} from '../world/terrainMath';
import {
  DASHER_PARK_POS,
  PALACE_GIFT_POS,
  PALACE_SANTA_BASE,
  RUDOLPH_PARK_POS,
} from '../world/GrandPalaceFinale';
import { evaluateReunionDirector, reunionRuntime } from '../game/reunionDirector';
import { FIREWORK_CRATES } from '../world/FestivalMagicFX';
import { CASTLE_WALL_SLOTS } from '../world/MemoryGalleryCastle';
import { HOLIDAY_CUTOUTS } from '../world/HolidayCutouts';
import { BELL_TOSS_POS, LANTERN_PIER_POS } from '../world/StarlightIceCarnival';
import { MARKET_BOOTHS } from '../world/ChristmasMarketPlaza';
import { FemaleCharacter, type PlayerEmoteMode } from './FemaleCharacter';
import { registerSnowFootprint } from './SnowFootprints';
import { AUTO_ALIGN_DELAY, stepCameraAutoAlign } from './cameraFollowMath';

export function PlayerAndCamera() {
  const { camera, gl } = useThree();

  const phase = useGameStore((s) => s.phase);
  const activeShot = useGameStore((s) => s.activeShot);
  const teleportTarget = useGameStore((s) => s.teleportTarget);
  const teleportHeading = useGameStore((s) => s.teleportHeading);

  const playerGroupRef = useRef<THREE.Group>(null);

  const posRef = useRef(
    new THREE.Vector3(SPAWN_POINT[0], getWalkableHeight(SPAWN_POINT[0], SPAWN_POINT[2]), SPAWN_POINT[2]),
  );
  const velXZRef = useRef(new THREE.Vector2(0, 0));
  const velYRef = useRef(0);
  const groundedRef = useRef(true);
  const headingRef = useRef(Math.PI);
  const turnLeanRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const lastStepSignRef = useRef(1);

  const emoteTimerRef = useRef(0);
  const [activeEmote, setActiveEmote] = useState<PlayerEmoteMode>('none');
  const lastPunchSignalRef = useRef(0);
  const lastEmoteSeqRef = useRef(0);
  const traumaRef = useRef(0);

  const [animState, setAnimState] = useState({ speedRatio: 0, isGrounded: true, turnLean: 0 });
  const animReportTimer = useRef(0);

  // Third-person orbit camera state (heroic framing matching the intro video final frame)
  const camYawRef = useRef(0);
  const camPitchRef = useRef(0.14);
  const camDistRef = useRef(7.2);
  const camPosSmooth = useRef(new THREE.Vector3(0, getWalkableHeight(SPAWN_POINT[0], SPAWN_POINT[2]) + 1.95, SPAWN_POINT[2] + 7.1));
  const camLookSmooth = useRef(new THREE.Vector3(0, getWalkableHeight(SPAWN_POINT[0], SPAWN_POINT[2]) + 2.05, 96));
  const camGoalRef = useRef(new THREE.Vector3());
  const lookGoalRef = useRef(new THREE.Vector3());

  const assetsReady = useGameStore((s) => s.assetsReady);
  const punchSignal = useGameStore((s) => s.punchSignal);
  const emoteRequest = useGameStore((s) => s.emoteRequest);

  const keysRef = useRef<Record<string, boolean>>({});
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const manualLookCooldownRef = useRef(0);
  const alignDelayTimerRef = useRef(AUTO_ALIGN_DELAY);
  const alignSettleTimerRef = useRef(0);
  const transformReportTimerRef = useRef(0);
  const lastBroadcastPosRef = useRef(
    new THREE.Vector3(SPAWN_POINT[0], SPAWN_POINT[1], SPAWN_POINT[2]),
  );
  const lastBroadcastHeadingRef = useRef(Math.PI);
  const titleTimeRef = useRef(0);
  const autoStartHandledRef = useRef(false);

  useEffect(() => {
    if (punchSignal > 0) {
      traumaRef.current = 1.0;
    }
  }, [punchSignal]);

  useEffect(() => {
    if (!emoteRequest) return;
    const durations: Record<typeof emoteRequest.mode, number> = {
      dance: 3.6,
      kiss: 3.2,
      twirl: 3.4,
      wave: 3.0,
      recoil: 1.05,
      throw: 0.9,
    };
    emoteTimerRef.current = durations[emoteRequest.mode];
    setActiveEmote(emoteRequest.mode);
  }, [emoteRequest]);

  // Automated / direct-link ?autostart=1 support
  useEffect(() => {
    if (autoStartHandledRef.current || !assetsReady || phase !== 'title') return;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      autoStartHandledRef.current = true;
      soundEngine.init();
      soundEngine.setZone('mountain-gate');
      useGameStore.getState().setPhase('playing');
    }
  }, [assetsReady, phase]);

  useEffect(() => {
    if (!teleportTarget) return;
    const [tx, ty, tz] = teleportTarget;
    posRef.current.set(tx, ty, tz);
    velXZRef.current.set(0, 0);
    velYRef.current = 0;
    groundedRef.current = true;
    if (teleportHeading !== null) {
      headingRef.current = teleportHeading;
      camYawRef.current = teleportHeading + Math.PI;
      camPitchRef.current = 0.23;
      manualLookCooldownRef.current = 0;
      alignDelayTimerRef.current = AUTO_ALIGN_DELAY;
      alignSettleTimerRef.current = 0;
      const horiz = Math.cos(camPitchRef.current) * camDistRef.current;
      const vert = Math.sin(camPitchRef.current) * camDistRef.current + 1.5;
      camPosSmooth.current.set(
        tx + Math.sin(camYawRef.current) * horiz,
        ty + vert,
        tz + Math.cos(camYawRef.current) * horiz,
      );
      camLookSmooth.current.set(tx, ty + 1.4, tz);
    }
    useGameStore.getState().clearTeleport();
  }, [teleportTarget, teleportHeading]);

  const startTimedEmote = (mode: PlayerEmoteMode, duration: number) => {
    emoteTimerRef.current = duration;
    setActiveEmote(mode);
  };

  const triggerInteraction = () => {
    const store = useGameStore.getState();
    if (store.phase !== 'playing') return;
    if (store.showGallery || store.showMap || store.showTownNote || store.showSettings || store.showMarketGame) {
      return;
    }
    const target = store.nearbyInteraction;
    if (!target) return;

    if (target.kind === 'town-note') {
      soundEngine.playMagicChime();
      store.setShowTownNote(true);
    } else if (target.kind === 'gallery') {
      soundEngine.playMagicChime();
      store.openGallery(target.memoryIndex ?? 0);
    } else if (target.kind === 'cutout') {
      soundEngine.playCameraShutter();
      store.triggerCutoutFlash();
      if (target.posePosition) {
        posRef.current.set(target.posePosition[0], target.posePosition[1], target.posePosition[2]);
        velXZRef.current.set(0, 0);
      }
      if (target.poseHeading !== undefined) {
        headingRef.current = target.poseHeading;
      }
      manualLookCooldownRef.current = 3.2;
      alignDelayTimerRef.current = AUTO_ALIGN_DELAY;
      alignSettleTimerRef.current = 0;
      startTimedEmote('wave', 3.0);
      store.showToast(`Photo Snapshot! ${target.label}`);
    } else if (target.kind === 'golden-bell') {
      soundEngine.playGiftFanfare();
      const alreadyHad = store.collectedBells.includes(target.id);
      store.collectBell(target.id);
      const count = alreadyHad ? store.collectedBells.length : store.collectedBells.length + 1;
      store.launchFirework(posRef.current.x, posRef.current.y, posRef.current.z);
      if (count >= GOLDEN_BELLS.length) {
        store.showToast('Aurora Blessing Unlocked! Sparkle aura + 15% glide speed!');
      } else {
        store.showToast(`Golden Bell Collected! (${count}/${GOLDEN_BELLS.length})`);
      }
    } else if (target.kind === 'firework-crate') {
      soundEngine.playGiftFanfare();
      startTimedEmote('wave', 1.8);
      store.launchFirework(posRef.current.x, posRef.current.y, posRef.current.z);
      store.showToast('Sky Fireworks launched over the Winter Kingdom!');
    } else if (target.kind === 'reindeer-pet') {
      soundEngine.playMagicChime();
      store.petReindeer();
      startTimedEmote('wave', 2.0);
      store.showToast(`${target.label}! They love the holiday cheer!`);
    } else if (target.kind === 'lantern') {
      soundEngine.playMagicChime();
      store.releaseLantern();
      store.showToast(`Sky Lantern #${store.lanternsReleased + 1} floating into the stars!`);
    } else if (target.kind === 'bell-toss') {
      startTimedEmote('throw', 0.55);
      const { nextScore, justBroke } = store.throwCarnivalSnowball();
      if (justBroke) {
        soundEngine.playBellShatter();
        traumaRef.current = 0.65;
      } else {
        soundEngine.playBellHit(nextScore / 100);
        store.showToast(`Snowball Bullseye! Score: ${nextScore} / 100`);
      }
    } else if (target.kind === 'bell-reset') {
      soundEngine.playMagicChime();
      store.resetCarnivalGame();
      store.showToast('New Holiday Bell hung! Throw snowballs to test your aim!');
    } else if (target.kind === 'cocoa-stall') {
      soundEngine.playMagicChime();
      startTimedEmote('wave', 2.0);
      store.openMarketGame('match');
      store.showToast('Warm Hot Cocoa served! Enjoy the Market Puzzles & Mini-Games!');
    } else if (target.kind === 'market-game') {
      soundEngine.playMagicChime();
      store.openMarketGame(target.marketTab ?? 'match');
    } else if (target.kind === 'lake-dance') {
      soundEngine.playMagicChime();
      startTimedEmote('twirl', 3.8);
      store.showToast('Figure-skating twirl at the Starlight Ice Carnival!');
    } else if (target.kind === 'palace-reunion') {
      soundEngine.playPortalWhoosh();
      store.startPalaceReunion();
    } else if (target.kind === 'gift') {
      soundEngine.playGiftFanfare();
      store.openWishReveal();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE') {
        triggerInteraction();
      } else {
        const st = useGameStore.getState();
        const isModal =
          st.showGallery || st.showMap || st.showTownNote || st.showSettings || st.showMarketGame;
        if (st.phase === 'playing' && !isModal) {
          if (e.code === 'Digit1') {
            st.requestEmote('dance');
          } else if (e.code === 'Digit2') {
            st.requestEmote('kiss');
          } else if (e.code === 'Digit3') {
            st.requestEmote('twirl');
          } else if (e.code === 'Digit4') {
            st.requestEmote('wave');
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onWindowBlur = () => {
      keysRef.current = {};
      draggingRef.current = false;
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2) {
        draggingRef.current = true;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        manualLookCooldownRef.current = 2.8;
        alignDelayTimerRef.current = AUTO_ALIGN_DELAY;
        alignSettleTimerRef.current = 0;
      }
      camYawRef.current -= dx * 0.006;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.0046, 0.08, 0.95);
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.005, 3.4, 14);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl.domElement]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const store = useGameStore.getState();

    // 1. TITLE / HANDOFF HERO SHOT — Matches the uploaded intro video's exact final frame
    if (phase === 'title') {
      titleTimeRef.current += delta;
      const it = titleTimeRef.current;
      const sy = getWalkableHeight(SPAWN_POINT[0], SPAWN_POINT[2]);
      if (playerGroupRef.current) {
        playerGroupRef.current.position.set(SPAWN_POINT[0], sy, SPAWN_POINT[2]);
        playerGroupRef.current.rotation.y = Math.PI;
      }
      const driftX = Math.sin(it * 0.22) * 0.28;
      const driftY = Math.cos(it * 0.18) * 0.08;
      camera.position.set(driftX, sy + 1.95 + driftY, SPAWN_POINT[2] + 7.1);
      camera.lookAt(0, sy + 2.05, 96);
      camPosSmooth.current.copy(camera.position);
      camLookSmooth.current.set(0, sy + 2.05, 96);
      return;
    }

    // 2. GRAND PALACE AUTOMATIC MOVIE REUNION & WISH REVEAL
    if (phase === 'cinema-reunion' || phase === 'wish-reveal') {
      const palaceY = getWalkableHeight(PALACE_SANTA_BASE[0], PALACE_SANTA_BASE[2]);
      const baseZ = PALACE_SANTA_BASE[2];

      if (phase === 'wish-reveal') {
        posRef.current.set(0.35, palaceY, baseZ + 0.15);
        headingRef.current = 0.08;
        camGoalRef.current.set(2.8, palaceY + 2.15, baseZ + 4.8);
        lookGoalRef.current.set(0, palaceY + 1.45, baseZ - 0.6);
        camPosSmooth.current.lerp(camGoalRef.current, Math.min(1, delta * 2.8));
        camLookSmooth.current.lerp(lookGoalRef.current, Math.min(1, delta * 3.5));
      } else {
        const frame = evaluateReunionDirector(reunionRuntime.elapsed, palaceY, baseZ);
        posRef.current.set(frame.priiiiiPos.x, frame.priiiiiPos.y, frame.priiiiiPos.z);
        headingRef.current = frame.priiiiiYaw;

        const lerpRate = frame.shot === 'kiss' ? 2.6 : 3.1;
        camGoalRef.current.set(frame.camPos.x, frame.camPos.y, frame.camPos.z);
        lookGoalRef.current.set(frame.camLook.x, frame.camLook.y, frame.camLook.z);
        camPosSmooth.current.lerp(camGoalRef.current, Math.min(1, delta * lerpRate));
        camLookSmooth.current.lerp(lookGoalRef.current, Math.min(1, delta * (lerpRate + 1.2)));
      }

      if (playerGroupRef.current) {
        playerGroupRef.current.position.copy(posRef.current);
        playerGroupRef.current.rotation.y = headingRef.current;
      }
      camera.position.copy(camPosSmooth.current);
      camera.lookAt(camLookSmooth.current);
      return;
    }

    // 3. THIRD-PERSON EXPLORATION + AUTO-GUIDE WALKING
    const keys = keysRef.current;
    const lookDelta = store.consumeMobileLookDelta();
    if (lookDelta.x !== 0 || lookDelta.y !== 0) {
      camYawRef.current -= lookDelta.x * 0.0075;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + lookDelta.y * 0.0055, 0.08, 0.95);
      manualLookCooldownRef.current = 2.8;
      alignDelayTimerRef.current = AUTO_ALIGN_DELAY;
      alignSettleTimerRef.current = 0;
    }

    const modalOpen =
      store.showGallery || store.showMap || store.showTownNote || store.showSettings || store.showMarketGame;

    if (!modalOpen) {
      if (keys['KeyQ'] || keys['ArrowLeft']) {
        camYawRef.current += 1.75 * delta;
        manualLookCooldownRef.current = 2.8;
        alignDelayTimerRef.current = AUTO_ALIGN_DELAY;
        alignSettleTimerRef.current = 0;
      }
      if (keys['KeyR'] || keys['ArrowRight']) {
        camYawRef.current -= 1.75 * delta;
        manualLookCooldownRef.current = 2.8;
        alignDelayTimerRef.current = AUTO_ALIGN_DELAY;
        alignSettleTimerRef.current = 0;
      }
    }

    let inputForward = 0;
    let inputRight = 0;
    if (!modalOpen) {
      if (keys['KeyW'] || keys['ArrowUp']) inputForward += 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputForward -= 1;
      if (keys['KeyA']) inputRight -= 1;
      if (keys['KeyD']) inputRight += 1;

      if (Math.abs(store.mobileMoveInput.x) > 0.05 || Math.abs(store.mobileMoveInput.y) > 0.05) {
        inputRight += store.mobileMoveInput.x;
        inputForward += store.mobileMoveInput.y;
      }
    }

    const hasManualInput = Math.hypot(inputForward, inputRight) > 0.05;
    if (hasManualInput && store.autoWalkTarget) {
      store.setAutoWalkTarget(null);
    }

    if (store.punchSignal > lastPunchSignalRef.current) {
      lastPunchSignalRef.current = store.punchSignal;
      traumaRef.current = 1.0;
      startTimedEmote('recoil', 0.95);
    }

    if (store.emoteRequest && store.emoteRequest.seq > lastEmoteSeqRef.current) {
      lastEmoteSeqRef.current = store.emoteRequest.seq;
      if (!hasManualInput) {
        soundEngine.playMagicChime();
        startTimedEmote(store.emoteRequest.mode, 3.2);
      }
    }

    if (emoteTimerRef.current > 0) {
      emoteTimerRef.current -= delta;
      if (emoteTimerRef.current <= 0 || hasManualInput) {
        emoteTimerRef.current = 0;
        setActiveEmote('none');
      }
    }

    let targetVelX = 0;
    let targetVelZ = 0;
    let desiredHeading: number | null = null;

    const auroraSpeedBoost = store.collectedBells.length >= GOLDEN_BELLS.length ? 1.15 : 1.0;

    if (hasManualInput) {
      const inputMag = Math.min(1, Math.hypot(inputForward, inputRight));
      const isRunning = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && inputMag > 0.1;
      // Calibrated relaxed stroll walk (3.1 m/s) vs energetic Shift-run (7.8 m/s), +15% with Aurora Blessing
      const maxSpeed = (isRunning ? 7.8 : 3.1) * auroraSpeedBoost;

      const camForwardX = -Math.sin(camYawRef.current);
      const camForwardZ = -Math.cos(camYawRef.current);
      const camRightX = Math.cos(camYawRef.current);
      const camRightZ = -Math.sin(camYawRef.current);

      const moveDirX = camForwardX * inputForward + camRightX * inputRight;
      const moveDirZ = camForwardZ * inputForward + camRightZ * inputRight;
      const normLen = Math.hypot(moveDirX, moveDirZ) || 1;
      const nx = moveDirX / normLen;
      const nz = moveDirZ / normLen;

      targetVelX = nx * maxSpeed * inputMag;
      targetVelZ = nz * maxSpeed * inputMag;
      desiredHeading = Math.atan2(nx, nz);
    } else if (store.autoWalkTarget && !modalOpen) {
      const [ax, az] = store.autoWalkTarget;
      const dx = ax - posRef.current.x;
      const dz = az - posRef.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.2) {
        store.setAutoWalkTarget(null);
      } else {
        const nx = dx / dist;
        const nz = dz / dist;
        const autoSpeed = dist > 14 ? 7.2 : 3.4;
        targetVelX = nx * autoSpeed;
        targetVelZ = nz * autoSpeed;
        desiredHeading = Math.atan2(nx, nz);
      }
    }

    if (desiredHeading !== null) {
      let diff = desiredHeading - headingRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnLeanRef.current = THREE.MathUtils.lerp(
        turnLeanRef.current,
        THREE.MathUtils.clamp(diff, -0.8, 0.8),
        delta * 10,
      );
      headingRef.current += diff * Math.min(1, delta * 10);
    } else {
      turnLeanRef.current = THREE.MathUtils.lerp(turnLeanRef.current, 0, delta * 10);
    }

    if (!modalOpen) {
      const align = stepCameraAutoAlign({
        delta,
        camYaw: camYawRef.current,
        playerHeading: headingRef.current,
        inputForward,
        inputRight,
        isAutoWalking: Boolean(store.autoWalkTarget),
        isDraggingCamera: draggingRef.current,
        manualLookCooldown: manualLookCooldownRef.current,
        alignDelayTimer: alignDelayTimerRef.current,
        alignSettleTimer: alignSettleTimerRef.current,
      });
      camYawRef.current = align.nextCamYaw;
      manualLookCooldownRef.current = align.nextManualLookCooldown;
      alignDelayTimerRef.current = align.nextAlignDelayTimer;
      alignSettleTimerRef.current = align.nextAlignSettleTimer;
    }

    const accel = desiredHeading !== null ? 10.5 : 14.0;
    velXZRef.current.x = THREE.MathUtils.lerp(velXZRef.current.x, targetVelX, Math.min(1, delta * accel));
    velXZRef.current.y = THREE.MathUtils.lerp(velXZRef.current.y, targetVelZ, Math.min(1, delta * accel));

    const speed = velXZRef.current.length();
    if (speed > 0.04) {
      const nextX = posRef.current.x + velXZRef.current.x * delta;
      const nextZ = posRef.current.z + velXZRef.current.y * delta;
      const [resolvedX, resolvedZ] = resolveWorldCollisions(nextX, nextZ, 0.65);
      posRef.current.x = resolvedX;
      posRef.current.z = resolvedZ;
    }

    const mobileJump = store.consumeMobileJump();
    if ((keys['Space'] || mobileJump) && groundedRef.current && !modalOpen) {
      velYRef.current = 7.6;
      groundedRef.current = false;
    }

    if (store.consumeMobileInteract()) {
      triggerInteraction();
    }

    const groundY = getWalkableHeight(posRef.current.x, posRef.current.z);
    const wasGrounded = groundedRef.current;
    velYRef.current -= 20.5 * delta;
    posRef.current.y += velYRef.current * delta;
    if (posRef.current.y <= groundY) {
      posRef.current.y = groundY;
      velYRef.current = 0;
      groundedRef.current = true;
    }

    if (playerGroupRef.current) {
      playerGroupRef.current.position.copy(posRef.current);
      playerGroupRef.current.rotation.y = headingRef.current;
    }

    const speedRatio = Math.min(1, speed / 7.8);
    const onIce = isOnFrozenLake(posRef.current.x, posRef.current.z);
    const inCastle = isInsideMemoryCastle(posRef.current.x, posRef.current.z);

    if (!wasGrounded && groundedRef.current) {
      soundEngine.playFootstep(onIce);
      if (!onIce && !inCastle) {
        registerSnowFootprint(posRef.current.x, posRef.current.y, posRef.current.z, headingRef.current, true);
        registerSnowFootprint(posRef.current.x, posRef.current.y, posRef.current.z, headingRef.current, false);
      }
    }

    if (speed > 0.35 && groundedRef.current) {
      walkPhaseRef.current += delta * (speedRatio > 0.72 ? 11.2 : 6.4);
      const sign = Math.sin(walkPhaseRef.current) >= 0 ? 1 : -1;
      if (sign !== lastStepSignRef.current) {
        lastStepSignRef.current = sign;
        soundEngine.playFootstep(onIce);
        if (!onIce && !inCastle) {
          registerSnowFootprint(
            posRef.current.x,
            posRef.current.y,
            posRef.current.z,
            headingRef.current,
            sign > 0,
          );
        }
      }
    }

    animReportTimer.current += delta;
    if (animReportTimer.current > 0.05) {
      animReportTimer.current = 0;
      const nextSpeedRatio = speed < 0.2 ? 0 : speedRatio;
      const nextGrounded = groundedRef.current;
      const nextTurnLean = turnLeanRef.current;
      setAnimState((prev) => {
        if (
          Math.abs(prev.speedRatio - nextSpeedRatio) < 0.03 &&
          prev.isGrounded === nextGrounded &&
          Math.abs(prev.turnLean - nextTurnLean) < 0.05
        ) {
          return prev;
        }
        return {
          speedRatio: nextSpeedRatio,
          isGrounded: nextGrounded,
          turnLean: nextTurnLean,
        };
      });
    }

    // Third-person camera follow (keep the player's chosen zoom distance inside the Memory Castle)
    const effectiveDist = camDistRef.current;
    const horiz = Math.cos(camPitchRef.current) * effectiveDist;
    const vert = Math.sin(camPitchRef.current) * effectiveDist + 1.45;
    let desiredCamX = posRef.current.x + Math.sin(camYawRef.current) * horiz;
    let desiredCamZ = posRef.current.z + Math.cos(camYawRef.current) * horiz;
    let desiredCamY = Math.max(
      posRef.current.y + vert,
      getWalkableHeight(desiredCamX, desiredCamZ) + 0.85,
    );

    if (inCastle) {
      const floorY = getTerrainHeight(MEMORY_CASTLE_CENTER[0], MEMORY_CASTLE_CENTER[1]);
      desiredCamX = THREE.MathUtils.clamp(desiredCamX, -93.8, -76.2);
      desiredCamZ = Math.max(desiredCamZ, -99.0);
      // Allow the camera to stay back through the open South Gothic archway (-87.4..-82.6)
      // instead of abruptly zooming forward onto the player when entering the castle.
      const inDoorSightline = desiredCamX > -87.2 && desiredCamX < -82.8;
      if (!inDoorSightline && posRef.current.z < -85.0) {
        desiredCamZ = Math.min(desiredCamZ, -81.2);
      }
      desiredCamY = Math.min(desiredCamY, floorY + 7.2);
    } else {
      for (const col of STATIC_CIRCLE_COLLIDERS) {
        const dx = desiredCamX - col.x;
        const dz = desiredCamZ - col.z;
        const d = Math.hypot(dx, dz);
        const minCamDist = col.radius + 1.25;
        if (d < minCamDist && d > 0.001) {
          desiredCamX = col.x + (dx / d) * minCamDist;
          desiredCamZ = col.z + (dz / d) * minCamDist;
        }
      }
    }

    const lookAhead = 0.65 * speedRatio;
    const lookTargetX = posRef.current.x + Math.sin(headingRef.current) * lookAhead;
    const lookTargetZ = posRef.current.z + Math.cos(headingRef.current) * lookAhead;

    camGoalRef.current.set(desiredCamX, desiredCamY, desiredCamZ);
    lookGoalRef.current.set(lookTargetX, posRef.current.y + 1.48, lookTargetZ);
    camPosSmooth.current.lerp(camGoalRef.current, Math.min(1, delta * 5.6));
    camLookSmooth.current.lerp(lookGoalRef.current, Math.min(1, delta * 7.8));

    if (traumaRef.current > 0.001) {
      traumaRef.current = Math.max(0, traumaRef.current - delta * 2.1);
      const shake = traumaRef.current * traumaRef.current * 0.42;
      camera.position.set(
        camPosSmooth.current.x + Math.sin(t * 58) * shake,
        camPosSmooth.current.y + Math.cos(t * 72) * shake * 0.7,
        camPosSmooth.current.z + Math.sin(t * 44) * shake,
      );
    } else {
      camera.position.copy(camPosSmooth.current);
    }
    camera.lookAt(camLookSmooth.current);

    // Zone detection & player position broadcast
    const zone = getZoneAtPosition(posRef.current.x, posRef.current.z);
    if (zone !== store.currentZone) {
      store.setCurrentZone(zone);
      soundEngine.setZone(zone);
    }
    transformReportTimerRef.current += delta;
    if (
      transformReportTimerRef.current > 0.14 &&
      (posRef.current.distanceTo(lastBroadcastPosRef.current) > 0.2 ||
        Math.abs(headingRef.current - lastBroadcastHeadingRef.current) > 0.08)
    ) {
      transformReportTimerRef.current = 0;
      lastBroadcastPosRef.current.copy(posRef.current);
      lastBroadcastHeadingRef.current = headingRef.current;
      store.setPlayerTransform(
        [posRef.current.x, posRef.current.y, posRef.current.z],
        headingRef.current,
      );
    }

    // Auto-collect Golden Bells if walking directly through them (< 1.5m)
    for (const bell of GOLDEN_BELLS) {
      if (store.collectedBells.includes(bell.id)) continue;
      const db = Math.hypot(posRef.current.x - bell.position[0], posRef.current.z - bell.position[1]);
      if (db < 1.5) {
        soundEngine.playGiftFanfare();
        store.collectBell(bell.id);
        const nextCount = store.collectedBells.length + 1;
        store.launchFirework(posRef.current.x, posRef.current.y, posRef.current.z);
        if (nextCount >= GOLDEN_BELLS.length) {
          store.showToast('Aurora Blessing Unlocked! Sparkle aura + 15% glide speed!');
        } else {
          store.showToast(`Golden Bell Collected! (${nextCount}/${GOLDEN_BELLS.length})`);
        }
      }
    }

    // Contextual interaction detection
    let bestTarget: InteractionTarget | null = null;
    let bestDist = 7.5;

    const dTownNote = Math.hypot(posRef.current.x - -4.8, posRef.current.z - 9.2);
    if (dTownNote < 4.2 && dTownNote < bestDist) {
      bestDist = dTownNote;
      bestTarget = {
        id: 'town-note',
        label: 'Read Town Welcome Note',
        sublabel: 'Christmas Town Square',
        kind: 'town-note',
      };
    }

    for (const spec of HOLIDAY_CUTOUTS) {
      const dc = Math.hypot(posRef.current.x - spec.position[0], posRef.current.z - spec.position[1]);
      if (dc < 3.6 && dc < bestDist) {
        bestDist = dc;
        const gy = getWalkableHeight(
          spec.position[0] + spec.poseOffset[0],
          spec.position[1] + spec.poseOffset[1],
        );
        bestTarget = {
          id: spec.id,
          label: `Pose in ${spec.title}`,
          sublabel: spec.subtitle,
          kind: 'cutout',
          posePosition: [
            spec.position[0] + spec.poseOffset[0],
            gy,
            spec.position[1] + spec.poseOffset[1],
          ],
          poseHeading: spec.poseHeading,
        };
      }
    }

    for (const crate of FIREWORK_CRATES) {
      const df = Math.hypot(posRef.current.x - crate.x, posRef.current.z - crate.z);
      if (df < 3.6 && df < bestDist) {
        bestDist = df;
        bestTarget = {
          id: crate.id,
          label: crate.label,
          sublabel: crate.sublabel,
          kind: 'firework-crate',
        };
      }
    }

    for (const bell of GOLDEN_BELLS) {
      if (store.collectedBells.includes(bell.id)) continue;
      const db = Math.hypot(posRef.current.x - bell.position[0], posRef.current.z - bell.position[1]);
      if (db < 2.8 && db < bestDist) {
        bestDist = db;
        bestTarget = {
          id: bell.id,
          label: `Collect ${bell.label}`,
          sublabel: 'Golden Bell Hunt',
          kind: 'golden-bell',
        };
      }
    }

    const dLantern = Math.hypot(
      posRef.current.x - LANTERN_PIER_POS[0],
      posRef.current.z - LANTERN_PIER_POS[1],
    );
    if (dLantern < 3.6 && dLantern < bestDist) {
      bestDist = dLantern;
      bestTarget = {
        id: 'carnival-lantern',
        label: 'Release a Wishing Sky Lantern',
        sublabel: 'Starlight Ice Carnival',
        kind: 'lantern',
      };
    }

    const dBellToss = Math.hypot(
      posRef.current.x - BELL_TOSS_POS[0],
      posRef.current.z - BELL_TOSS_POS[1],
    );
    if (dBellToss < 3.6 && dBellToss < bestDist) {
      bestDist = dBellToss;
      if (store.bellBroken) {
        bestTarget = {
          id: 'carnival-bell-reset',
          label: 'Hang a New Holiday Bell & Play Again',
          sublabel: 'Bell Shattered at 100!',
          kind: 'bell-reset',
        };
      } else {
        bestTarget = {
          id: 'carnival-bell-toss',
          label: 'Toss Snowball at Holiday Bells (+20)',
          sublabel: `Score: ${store.carnivalScore} / 100`,
          kind: 'bell-toss',
        };
      }
    }

    for (const booth of MARKET_BOOTHS) {
      const dm = Math.hypot(posRef.current.x - booth.x, posRef.current.z - booth.z);
      if (dm < booth.radius && dm < bestDist) {
        bestDist = dm;
        bestTarget = {
          id: booth.id,
          label: booth.label,
          sublabel: booth.sublabel,
          kind: booth.isCocoa ? 'cocoa-stall' : 'market-game',
          marketTab: booth.tab,
        };
      }
    }

    const dLake = Math.hypot(posRef.current.x - LAKE_CENTER[0], posRef.current.z - LAKE_CENTER[1]);
    if (dLake < 11.5 && dLake < bestDist) {
      bestDist = dLake;
      bestTarget = {
        id: 'lake-dance',
        label: 'Figure-Skating Twirl on the Ice',
        sublabel: 'Starlight Ice Carnival',
        kind: 'lake-dance',
      };
    }

    if (inCastle) {
      let nearestSlot = CASTLE_WALL_SLOTS[0];
      let nearestSlotDist = 999;
      for (const slot of CASTLE_WALL_SLOTS) {
        const ds = Math.hypot(posRef.current.x - slot.position[0], posRef.current.z - slot.position[2]);
        if (ds < nearestSlotDist) {
          nearestSlotDist = ds;
          nearestSlot = slot;
        }
      }
      if (nearestSlotDist < 4.5 && nearestSlotDist < bestDist) {
        bestDist = nearestSlotDist;
        bestTarget = {
          id: `castle-frame-${nearestSlot.index}`,
          label: `View Framed Photo #${nearestSlot.index + 1}`,
          sublabel: 'Memory Gallery Castle',
          kind: 'gallery',
          memoryIndex: nearestSlot.index,
        };
      } else if (bestDist > 5.5) {
        bestTarget = {
          id: 'castle-gallery-all',
          label: 'Browse Castle Photo Gallery',
          sublabel: 'Memory Gallery Castle',
          kind: 'gallery',
          memoryIndex: 0,
        };
      }
    }

    const dGift = Math.hypot(
      posRef.current.x - PALACE_GIFT_POS[0],
      posRef.current.z - PALACE_GIFT_POS[2],
    );
    if (dGift < 3.4 && store.reunionCompleted && dGift < bestDist) {
      // Prioritize the glowing present over Santa's replay trigger when standing near the gift
      bestDist = dGift < 2.8 ? Math.max(0, dGift - 1.5) : dGift;
      bestTarget = {
        id: 'palace-gift',
        label: 'Open Your Christmas Present',
        sublabel: 'Grand Christmas Palace',
        kind: 'gift',
      };
    }

    const dRudolph = Math.hypot(
      posRef.current.x - RUDOLPH_PARK_POS[0],
      posRef.current.z - RUDOLPH_PARK_POS[1],
    );
    if (dRudolph < 3.4 && dRudolph < bestDist) {
      bestDist = dRudolph;
      bestTarget = {
        id: 'pet-rudolph',
        label: 'Pet Rudolph',
        sublabel: 'Grand Christmas Palace',
        kind: 'reindeer-pet',
      };
    }

    const dDasher = Math.hypot(
      posRef.current.x - DASHER_PARK_POS[0],
      posRef.current.z - DASHER_PARK_POS[1],
    );
    if (dDasher < 3.4 && dDasher < bestDist) {
      bestDist = dDasher;
      bestTarget = {
        id: 'pet-dasher',
        label: 'Pet Dasher',
        sublabel: 'Grand Christmas Palace',
        kind: 'reindeer-pet',
      };
    }

    const dSanta = Math.hypot(
      posRef.current.x - PALACE_SANTA_BASE[0],
      posRef.current.z - PALACE_SANTA_BASE[2],
    );
    if (dSanta < 6.8 && dSanta < bestDist) {
      bestDist = dSanta;
      bestTarget = {
        id: 'palace-reunion',
        label: 'Watch Santa Sleigh Arrival & Finale',
        sublabel: 'Grand Christmas Palace',
        kind: 'palace-reunion',
      };
    }

    if (
      store.nearbyInteraction?.id !== bestTarget?.id ||
      store.nearbyInteraction?.label !== bestTarget?.label ||
      store.nearbyInteraction?.sublabel !== bestTarget?.sublabel
    ) {
      store.setNearbyInteraction(bestTarget);
    }
  });

  const activeRomantic =
    phase === 'cinema-reunion' && activeShot !== 'arrival' ? activeShot : null;

  return (
    <group
      ref={playerGroupRef}
      position={[SPAWN_POINT[0], SPAWN_POINT[1], SPAWN_POINT[2]]}
    >
      <FemaleCharacter
        speedRatio={animState.speedRatio}
        isGrounded={animState.isGrounded}
        turnLean={animState.turnLean}
        emote={activeEmote}
        romanticScene={activeRomantic}
        showNameplate={phase !== 'title'}
      />
    </group>
  );
}
