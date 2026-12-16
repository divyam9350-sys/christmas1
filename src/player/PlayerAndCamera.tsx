import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { christmasConfig } from '../config/christmasConfig';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore, type InteractionTarget } from '../state/useGameStore';
import {
  CASTLE_CENTER,
  STATIC_CIRCLE_COLLIDERS,
  SUMMIT_CENTER,
  WORKSHOP_CENTER,
  getTerrainHeight,
  getWalkableHeight,
  getZoneAtPosition,
  isOnFrozenLake,
  resolveWorldCollisions,
} from '../world/terrainMath';
import { getMemoryFrameLayout } from '../world/memoryLayout';
import { GIFT_POSITION, SANTA_POSITION } from '../world/MountainSummit';
import { FemaleCharacter } from './FemaleCharacter';
import { activeSleighWorldPos } from '../world/FlyingSleighCutscene';

export function PlayerAndCamera() {
  const { camera, gl } = useThree();

  const phase = useGameStore((s) => s.phase);
  const realm = useGameStore((s) => s.realm);
  const collectedQuestIds = useGameStore((s) => s.collectedQuestIds);
  const activeMemory = useGameStore((s) => s.activeMemory);
  const teleportTarget = useGameStore((s) => s.teleportTarget);
  const teleportHeading = useGameStore((s) => s.teleportHeading);
  const workshopDoorOpen = useGameStore((s) => s.workshopDoorOpen);
  const playerEmote = useGameStore((s) => s.playerEmote);
  const activeRomanticScene = useGameStore((s) => s.activeRomanticScene);

  const playerGroupRef = useRef<THREE.Group>(null);

  const posRef = useRef(new THREE.Vector3(0, getWalkableHeight(0, 12), 12));
  const velXZRef = useRef(new THREE.Vector2(0, 0));
  const velYRef = useRef(0);
  const groundedRef = useRef(true);
  const headingRef = useRef(Math.PI);
  const turnLeanRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const lastStepSignRef = useRef(1);

  const [animState, setAnimState] = useState({ speedRatio: 0, isGrounded: true, turnLean: 0 });
  const animReportTimer = useRef(0);

  // Orbit camera spherical coordinates
  const camYawRef = useRef(0);
  const camPitchRef = useRef(0.28);
  const camDistRef = useRef(6.4);
  const camPosSmooth = useRef(new THREE.Vector3(0, 6, 20));
  const camLookSmooth = useRef(new THREE.Vector3(0, 2, 0));

  const keysRef = useRef<Record<string, boolean>>({});
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const introTimeRef = useRef(0);

  const memoryNodes = useMemo(() => getMemoryFrameLayout(), []);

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
      camPitchRef.current = 0.26;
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

  const triggerInteraction = () => {
    const store = useGameStore.getState();
    if (store.phase !== 'playing' || store.activeQuestModal) return;
    const target = store.nearbyInteraction;
    if (!target) return;

    if (target.kind === 'quest') {
      soundEngine.playMagicChime();
      store.collectQuest(target.id);
    } else if (target.kind === 'door') {
      soundEngine.playDoorCreak();
      store.toggleWorkshopDoor();
    } else if (target.kind === 'portal') {
      soundEngine.playPortalWhoosh();
      store.setRealm(store.realm === 'overworld' ? 'memory-universe' : 'overworld');
    } else if (target.kind === 'memory') {
      const node = memoryNodes.find((n) => n.memory.id === target.id);
      if (node) {
        soundEngine.playMagicChime();
        store.openMemory(node.memory);
      }
    } else if (target.kind === 'santa') {
      soundEngine.playMagicChime();
      if (!store.skyArrivalDone) {
        store.startSkyArrivalCutscene();
      } else {
        store.startSantaDialogue();
      }
    } else if (target.kind === 'gift') {
      soundEngine.playGiftFanfare();
      store.openChristmasWish();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE') {
        triggerInteraction();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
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
      camYawRef.current -= dx * 0.0065;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.005, 0.08, 1.05);
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.005, 3.6, 13);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl.domElement, memoryNodes]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const store = useGameStore.getState();

    // 1. CINEMATIC INTRO FLYOVER CAMERA
    if (phase === 'intro-dark' || phase === 'intro-flyover' || phase === 'intro-title') {
      introTimeRef.current += delta;
      const it = introTimeRef.current;
      const angle = it * 0.14;
      const radius = 54 - Math.min(24, it * 1.3);
      const camX = Math.sin(angle) * radius;
      const camZ = Math.cos(angle) * radius;
      const camY = Math.max(getTerrainHeight(camX, camZ) + 7, 23 - Math.min(10, it * 0.55));
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, 6 + Math.sin(it * 0.25) * 2, 12);
      return;
    }

    // 2. SKY ARRIVAL CUTSCENE (Santa Divyam flying from the sky!)
    if (phase === 'sky-arrival') {
      // Position Priiiii cleanly facing up toward the sky & summit tree
      posRef.current.set(0, 11.5, 69.2);
      headingRef.current = 0;
      if (playerGroupRef.current) {
        playerGroupRef.current.position.copy(posRef.current);
        playerGroupRef.current.rotation.y = 0;
      }

      const targetCam = new THREE.Vector3(6.8, 15.2, 62.5);
      camPosSmooth.current.lerp(targetCam, delta * 2.5);
      camLookSmooth.current.lerp(activeSleighWorldPos, delta * 4.5);
      camera.position.copy(camPosSmooth.current);
      camera.lookAt(camLookSmooth.current);
      return;
    }

    // 3. ROMANTIC COUPLE SCENES (Dance / Kiss / Embrace / Sleigh Ride)
    if (phase === 'romantic-scene' && activeRomanticScene) {
      if (activeRomanticScene === 'sleigh-ride') {
        const camOffset = new THREE.Vector3(6.5, 3.2, -5.5).add(activeSleighWorldPos);
        camPosSmooth.current.lerp(camOffset, delta * 3.5);
        camLookSmooth.current.lerp(activeSleighWorldPos, delta * 5.0);
        camera.position.copy(camPosSmooth.current);
        camera.lookAt(camLookSmooth.current);
        return;
      }

      if (activeRomanticScene === 'dance') {
        const spin = t * 1.1;
        const radius = 0.42;
        posRef.current.set(
          -Math.sin(spin) * radius,
          11.5,
          73.2 - Math.cos(spin) * radius,
        );
        headingRef.current = spin;
        const orbitCam = new THREE.Vector3(
          Math.sin(t * 0.45) * 4.4,
          13.6,
          73.2 + Math.cos(t * 0.45) * 4.4,
        );
        camPosSmooth.current.lerp(orbitCam, delta * 3.2);
        camLookSmooth.current.lerp(new THREE.Vector3(0, 12.8, 73.2), delta * 4.5);
      } else if (activeRomanticScene === 'kiss') {
        posRef.current.set(0, 11.5, 72.65);
        headingRef.current = 0;
        const kissCam = new THREE.Vector3(
          Math.sin(t * 0.35) * 2.2,
          13.05,
          72.9 + Math.cos(t * 0.35) * 2.2,
        );
        camPosSmooth.current.lerp(kissCam, delta * 3.0);
        camLookSmooth.current.lerp(new THREE.Vector3(0, 12.9, 72.95), delta * 5.0);
      } else if (activeRomanticScene === 'embrace') {
        posRef.current.set(0.24, 11.5, 73.0);
        headingRef.current = 0.15;
        const embCam = new THREE.Vector3(2.4, 13.1, 69.8);
        camPosSmooth.current.lerp(embCam, delta * 3.0);
        camLookSmooth.current.lerp(new THREE.Vector3(0, 13.2, 73.5), delta * 4.5);
      }

      if (playerGroupRef.current) {
        playerGroupRef.current.position.copy(posRef.current);
        playerGroupRef.current.rotation.y = headingRef.current;
      }
      camera.position.copy(camPosSmooth.current);
      camera.lookAt(camLookSmooth.current);
      return;
    }

    // 4. MEMORY FOCUS CINEMATIC CAMERA
    if (phase === 'memory-focus' && activeMemory) {
      const node = memoryNodes.find((n) => n.memory.id === activeMemory.id);
      if (node) {
        const [fx, fy, fz] = node.position;
        const forwardX = Math.sin(node.rotationY);
        const forwardZ = Math.cos(node.rotationY);
        const targetCam = new THREE.Vector3(fx + forwardX * 4.4, fy + 0.15, fz + forwardZ * 4.4);
        const targetLook = new THREE.Vector3(fx, fy, fz);
        camPosSmooth.current.lerp(targetCam, delta * 4);
        camLookSmooth.current.lerp(targetLook, delta * 5);
        camera.position.copy(camPosSmooth.current);
        camera.lookAt(camLookSmooth.current);
      }
      return;
    }

    // 5. SANTA DIALOGUE / WISH REVEAL CINEMATIC CAMERA
    if (phase === 'santa-dialogue' || phase === 'wish-reveal') {
      posRef.current.set(0, 11.5, 71.2);
      headingRef.current = 0;
      if (playerGroupRef.current) {
        playerGroupRef.current.position.copy(posRef.current);
        playerGroupRef.current.rotation.y = 0;
      }
      const targetCam = new THREE.Vector3(3.8, 13.5, 68.8);
      const midPoint = new THREE.Vector3(0, 12.9, 73.2);
      camPosSmooth.current.lerp(targetCam, delta * 2.6);
      camLookSmooth.current.lerp(midPoint, delta * 3.2);
      camera.position.copy(camPosSmooth.current);
      camera.lookAt(camLookSmooth.current);
      return;
    }

    // 6. SMOOTH THIRD-PERSON PLAYER LOCOMOTION (playing)
    const keys = keysRef.current;
    const lookDelta = store.consumeMobileLookDelta();
    if (lookDelta.x !== 0 || lookDelta.y !== 0) {
      camYawRef.current -= lookDelta.x * 0.008;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + lookDelta.y * 0.006, 0.08, 1.05);
    }

    if (keys['KeyQ'] || keys['ArrowLeft']) camYawRef.current += 1.9 * delta;
    if (keys['KeyR'] || keys['ArrowRight']) camYawRef.current -= 1.9 * delta;

    let inputForward = 0;
    let inputRight = 0;
    if (keys['KeyW'] || keys['ArrowUp']) inputForward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) inputForward -= 1;
    if (keys['KeyA']) inputRight -= 1;
    if (keys['KeyD']) inputRight += 1;

    if (Math.abs(store.mobileMoveInput.x) > 0.05 || Math.abs(store.mobileMoveInput.y) > 0.05) {
      inputRight += store.mobileMoveInput.x;
      inputForward += store.mobileMoveInput.y;
    }

    const modalOpen = Boolean(store.activeQuestModal) || store.showSettings || store.showMap || store.showQuestLog;
    if (modalOpen) {
      inputForward = 0;
      inputRight = 0;
    }

    const inputMag = Math.min(1, Math.hypot(inputForward, inputRight));
    const isRunning = (keys['ShiftLeft'] || keys['ShiftRight'] || inputMag > 0.88) && inputMag > 0.1;
    const maxSpeed = isRunning ? 10.6 : 6.0;

    let targetVelX = 0;
    let targetVelZ = 0;

    if (inputMag > 0.05) {
      // Clear active solo emote when moving
      if (store.playerEmote !== 'none') store.setPlayerEmote('none');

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

      const targetHeading = Math.atan2(nx, nz);
      let diff = targetHeading - headingRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnLeanRef.current = THREE.MathUtils.lerp(turnLeanRef.current, THREE.MathUtils.clamp(diff, -0.8, 0.8), delta * 10);
      headingRef.current += diff * Math.min(1, delta * 11);
    } else {
      turnLeanRef.current = THREE.MathUtils.lerp(turnLeanRef.current, 0, delta * 10);
    }

    // Smooth acceleration & momentum deceleration
    const accel = inputMag > 0.05 ? 11.5 : 14.0;
    velXZRef.current.x = THREE.MathUtils.lerp(velXZRef.current.x, targetVelX, Math.min(1, delta * accel));
    velXZRef.current.y = THREE.MathUtils.lerp(velXZRef.current.y, targetVelZ, Math.min(1, delta * accel));

    const speed = velXZRef.current.length();
    if (speed > 0.05) {
      const nextX = posRef.current.x + velXZRef.current.x * delta;
      const nextZ = posRef.current.z + velXZRef.current.y * delta;
      const [resolvedX, resolvedZ] = resolveWorldCollisions(nextX, nextZ, 0.65, realm);
      posRef.current.x = resolvedX;
      posRef.current.z = resolvedZ;
    }

    const mobileJump = store.consumeMobileJump();
    if ((keys['Space'] || mobileJump) && groundedRef.current && !modalOpen) {
      velYRef.current = 7.8;
      groundedRef.current = false;
    }

    if (store.consumeMobileInteract()) {
      triggerInteraction();
    }

    const groundY =
      realm === 'memory-universe'
        ? 0.05
        : getWalkableHeight(posRef.current.x, posRef.current.z);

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

    const speedRatio = Math.min(1, speed / 10.6);
    if (speed > 0.4 && groundedRef.current) {
      walkPhaseRef.current += delta * (speedRatio > 0.72 ? 12.5 : 8.4);
      const sign = Math.sin(walkPhaseRef.current) >= 0 ? 1 : -1;
      if (sign !== lastStepSignRef.current) {
        lastStepSignRef.current = sign;
        const onIce = realm === 'memory-universe' || isOnFrozenLake(posRef.current.x, posRef.current.z);
        soundEngine.playFootstep(onIce);
      }
    }

    animReportTimer.current += delta;
    if (animReportTimer.current > 0.04) {
      animReportTimer.current = 0;
      setAnimState({
        speedRatio: speed < 0.25 ? 0 : speedRatio,
        isGrounded: groundedRef.current,
        turnLean: turnLeanRef.current,
      });
    }

    // 7. THIRD-PERSON CAMERA WITH TERRAIN & OBSTACLE COLLISION
    const dist = camDistRef.current;
    const horiz = Math.cos(camPitchRef.current) * dist;
    const vert = Math.sin(camPitchRef.current) * dist + 1.5;
    let desiredCamX = posRef.current.x + Math.sin(camYawRef.current) * horiz;
    let desiredCamZ = posRef.current.z + Math.cos(camYawRef.current) * horiz;
    let desiredCamY = posRef.current.y + vert;

    if (realm === 'overworld') {
      const camGround = getWalkableHeight(desiredCamX, desiredCamZ);
      desiredCamY = Math.max(desiredCamY, camGround + 0.9);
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
    } else {
      desiredCamY = Math.max(desiredCamY, 1.0);
    }

    camPosSmooth.current.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), Math.min(1, delta * 9));
    camLookSmooth.current.lerp(
      new THREE.Vector3(posRef.current.x, posRef.current.y + 1.4, posRef.current.z),
      Math.min(1, delta * 12),
    );
    camera.position.copy(camPosSmooth.current);
    camera.lookAt(camLookSmooth.current);

    // 8. ZONE DISCOVERY, SUMMIT SKY CUTSCENE AUTO-TRIGGER & PROXIMITY INTERACTIONS
    const zone = getZoneAtPosition(posRef.current.x, posRef.current.z, realm);
    if (zone !== store.currentZone) {
      store.setCurrentZone(zone);
      soundEngine.setZone(zone);
    }
    store.setPlayerTransform(
      [posRef.current.x, posRef.current.y, posRef.current.z],
      headingRef.current,
    );

    // Auto-trigger Santa Divyam Flying Sky Cutscene when arriving at Summit Sanctuary!
    if (
      realm === 'overworld' &&
      !store.skyArrivalDone &&
      Math.hypot(posRef.current.x - SUMMIT_CENTER[0], posRef.current.z - SUMMIT_CENTER[1]) < 11.5
    ) {
      store.startSkyArrivalCutscene();
      return;
    }

    let bestTarget: InteractionTarget | null = null;
    let bestDist = 4.4;

    if (realm === 'overworld') {
      for (const q of christmasConfig.quests) {
        if (q.type === 'gift' || collectedQuestIds.includes(q.id)) continue;
        const d = Math.hypot(posRef.current.x - q.position[0], posRef.current.z - q.position[2]);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = {
            id: q.id,
            label: `Inspect ${q.title}`,
            sublabel: q.locationLabel,
            kind: 'quest',
            position: q.position,
          };
        }
      }

      const doorX = WORKSHOP_CENTER[0];
      const doorZ = WORKSHOP_CENTER[1] + 6.8;
      const dDoor = Math.hypot(posRef.current.x - doorX, posRef.current.z - doorZ);
      if (dDoor < 3.6 && dDoor < bestDist) {
        bestDist = dDoor;
        bestTarget = {
          id: 'workshop-door',
          label: workshopDoorOpen ? 'Close Workshop Doors' : "Open Santa's Workshop Doors",
          sublabel: "Santa's Workshop",
          kind: 'door',
          position: [doorX, posRef.current.y, doorZ],
        };
      }

      const portalX = CASTLE_CENTER[0];
      const portalZ = CASTLE_CENTER[1] - 3.5;
      const dPortal = Math.hypot(posRef.current.x - portalX, posRef.current.z - portalZ);
      if (dPortal < 4.0 && dPortal < bestDist) {
        bestDist = dPortal;
        bestTarget = {
          id: 'portal-memory',
          label: 'Enter The Memory Universe',
          sublabel: 'Magical Portal',
          kind: 'portal',
          position: [portalX, posRef.current.y, portalZ],
        };
      }

      const dSanta = Math.hypot(
        posRef.current.x - SANTA_POSITION[0],
        posRef.current.z - SANTA_POSITION[2],
      );
      if (dSanta < 4.8 && dSanta < bestDist) {
        bestDist = dSanta;
        bestTarget = {
          id: 'santa-claus',
          label: `Speak with Santa ${christmasConfig.myName}`,
          sublabel: 'Mountain Summit Sanctuary',
          kind: 'santa',
          position: SANTA_POSITION,
        };
      }

      const dGift = Math.hypot(
        posRef.current.x - GIFT_POSITION[0],
        posRef.current.z - GIFT_POSITION[2],
      );
      if (dGift < 3.2 && dGift < bestDist) {
        bestDist = dGift;
        bestTarget = {
          id: 'christmas-wish-gift',
          label: christmasConfig.santaConfig.giftPromptLabel,
          sublabel: 'Magical Christmas Present',
          kind: 'gift',
          position: GIFT_POSITION,
        };
      }
    } else {
      const dReturn = Math.hypot(posRef.current.x - 0, posRef.current.z - 14);
      if (dReturn < 3.8) {
        bestDist = dReturn;
        bestTarget = {
          id: 'portal-overworld',
          label: 'Return to Christmas Wonderland',
          sublabel: 'Castle Courtyard',
          kind: 'portal',
          position: [0, 0, 14],
        };
      }

      for (const node of memoryNodes) {
        const dMem = Math.hypot(
          posRef.current.x - node.position[0],
          posRef.current.z - node.position[2],
        );
        if (dMem < 4.4 && dMem < bestDist) {
          bestDist = dMem;
          bestTarget = {
            id: node.memory.id,
            label: `View "${node.memory.title}"`,
            sublabel: node.memory.subtitle,
            kind: 'memory',
            position: node.position,
          };
        }
      }
    }

    const prevId = store.nearbyInteraction?.id;
    const nextId = bestTarget?.id;
    if (prevId !== nextId) {
      store.setNearbyInteraction(bestTarget);
    }
  });

  const hideGroundPlayer = phase === 'romantic-scene' && activeRomanticScene === 'sleigh-ride';

  if (hideGroundPlayer) return null;

  return (
    <group ref={playerGroupRef} position={[0, 0, 12]}>
      <FemaleCharacter
        speedRatio={animState.speedRatio}
        isGrounded={animState.isGrounded}
        turnLean={animState.turnLean}
        emote={playerEmote}
        romanticScene={phase === 'romantic-scene' ? activeRomanticScene : null}
        showNameplate={phase !== 'intro-dark' && phase !== 'intro-flyover'}
      />
      <pointLight position={[0, 2.2, 0.7]} color="#ffe6bf" intensity={1.0} distance={6} />
    </group>
  );
}
