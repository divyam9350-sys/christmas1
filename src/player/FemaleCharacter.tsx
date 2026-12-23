import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { christmasConfig } from '../config/christmasConfig';
import type { RomanticShotId } from '../state/useGameStore';
import { ModelErrorBoundary, useExtendedGLTF } from '../world/WorldModel';
import {
  buildMissingHumanoidClips,
  captureRigRestPose,
  type HumanoidClipName,
} from './rigAnimations';
import { GIRLFRIEND_MIXAMO_CLIPS, loadRetargetedMixamoClip } from './mixamoRetarget';

export type PlayerEmoteMode = 'none' | 'dance' | 'kiss' | 'twirl' | 'wave' | 'recoil' | 'throw';

export interface FemaleCharacterProps {
  speedRatio: number; // 0 = idle, ~0.55 = walk, 1.0 = run
  isGrounded: boolean;
  turnLean: number;
  emote: PlayerEmoteMode;
  romanticScene: RomanticShotId | 'sleigh-ride' | null;
  showNameplate?: boolean;
}

function FemaleNameplate() {
  return (
    <Html position={[0, 2.05, 0]} center zIndexRange={[12, 0]}>
      <div
        className="pill-badge"
        style={{
          background: 'linear-gradient(135deg, rgba(16, 22, 46, 0.88), rgba(74, 18, 36, 0.85))',
          border: '1px solid rgba(255, 220, 140, 0.72)',
          color: '#fff4d4',
          fontSize: 12,
          fontFamily: 'var(--font-display)',
          padding: '3px 12px',
          boxShadow: '0 4px 18px rgba(255, 195, 110, 0.35)',
        }}
      >
        {christmasConfig.herName}
      </div>
    </Html>
  );
}

function HeartBurstAura({ active }: { active: boolean }) {
  const heartRefs = useRef<Array<THREE.Group | null>>([]);
  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.1);
    s.bezierCurveTo(0.14, -0.02, 0.16, 0.12, 0.07, 0.15);
    s.bezierCurveTo(0.02, 0.16, 0, 0.11, 0, 0.09);
    s.bezierCurveTo(0, 0.11, -0.02, 0.16, -0.07, 0.15);
    s.bezierCurveTo(-0.16, 0.12, -0.14, -0.02, 0, -0.1);
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
  }, []);

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;
    heartRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const cycle = (t * 0.65 + idx * 0.14) % 1;
      const ang = idx * 0.9 + t * 1.4;
      const rad = 0.35 + cycle * 0.55;
      grp.position.set(Math.cos(ang) * rad, 1.15 + cycle * 1.25, Math.sin(ang) * rad);
      grp.rotation.y = ang + Math.PI * 0.5;
      const sc = Math.sin(cycle * Math.PI) * 0.95;
      grp.scale.setScalar(Math.max(0.01, sc));
    });
  });

  if (!active) return null;

  return (
    <group>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <group
          key={i}
          ref={(el) => {
            heartRefs.current[i] = el;
          }}
        >
          <mesh geometry={heartGeo}>
            <meshStandardMaterial
              color={i % 2 === 0 ? '#ff6992' : '#ffadc7'}
              emissive="#ff477e"
              emissiveIntensity={1.6}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function RiggedFemaleCharacter({
  speedRatio,
  isGrounded,
  turnLean,
  emote,
  romanticScene,
  showNameplate = true,
}: FemaleCharacterProps) {
  const gltf = useExtendedGLTF('/models/characters/girlfriend-christmas-elf-rigged.glb');
  const leanGroupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Partial<Record<HumanoidClipName, THREE.AnimationAction>>>({});
  const currentClipRef = useRef<HumanoidClipName | null>(null);

  const { cloned, clips, rest, groundOffset } = useMemo(() => {
    const c = cloneSkeleton(gltf.scene);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
    });

    c.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c);
    const gOffset = Number.isFinite(box.min.y) ? -box.min.y : 0;

    const restPose = captureRigRestPose(c);
    const builtClips = buildMissingHumanoidClips(gltf.animations, restPose, 'girlfriend');

    return { cloned: c, clips: builtClips, rest: restPose, groundOffset: gOffset };
  }, [gltf.scene, gltf.animations]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    const actions: Partial<Record<HumanoidClipName, THREE.AnimationAction>> = {};
    (Object.keys(clips) as HumanoidClipName[]).forEach((name) => {
      const clip = clips[name];
      if (clip) {
        actions[name] = mixer.clipAction(clip);
      }
    });
    actionsRef.current = actions;
    currentClipRef.current = null;

    // Hot-swap downloaded real Mixamo mocap clips for kiss & dance once parsed
    let cancelled = false;
    GIRLFRIEND_MIXAMO_CLIPS.forEach((spec) => {
      loadRetargetedMixamoClip(spec, cloned, rest, 'girlfriend').then((mocapClip) => {
        if (cancelled || !mocapClip || mixerRef.current !== mixer) return;
        const oldAction = actionsRef.current[spec.clipName];
        const wasActive = currentClipRef.current === spec.clipName;
        const newAction = mixer.clipAction(mocapClip);
        actionsRef.current[spec.clipName] = newAction;
        if (wasActive) {
          newAction.reset();
          newAction.setEffectiveWeight(1);
          const isOneShot = spec.clipName === 'romantic-kiss';
          newAction.setLoop(isOneShot ? THREE.LoopOnce : THREE.LoopRepeat, isOneShot ? 1 : Infinity);
          newAction.clampWhenFinished = isOneShot;
          newAction.play();
          if (oldAction && oldAction !== newAction) {
            oldAction.crossFadeTo(newAction, 0.25, false);
          }
        } else if (oldAction) {
          oldAction.stop();
        }
      });
    });

    return () => {
      cancelled = true;
      mixer.stopAllAction();
      mixerRef.current = null;
      actionsRef.current = {};
      currentClipRef.current = null;
    };
  }, [cloned, clips, rest]);

  // Select active animation state (native walk/run + generated expressives & romantic clips)
  const targetClip: HumanoidClipName = (() => {
    if (romanticScene === 'dance') return 'romantic-dance';
    if (romanticScene === 'dip') return 'romantic-dip';
    if (romanticScene === 'kiss') return 'romantic-kiss';
    if (romanticScene === 'embrace') return 'romantic-embrace';
    if (romanticScene === 'sleigh-ride') return 'sleigh-ride';
    if (emote === 'recoil') return 'recoil';
    if (emote === 'throw') return 'throw';
    if (!isGrounded) return 'jump';
    if (speedRatio > 0.72) return 'run';
    if (speedRatio > 0.05) return 'walk';
    if (emote === 'dance') return 'dance';
    if (emote === 'kiss') return 'kiss';
    if (emote === 'twirl') return 'twirl';
    if (emote === 'wave') return 'wave';
    return 'idle';
  })();

  useEffect(() => {
    const nextAction = actionsRef.current[targetClip];
    if (!nextAction) return;

    const prevName = currentClipRef.current;
    const prevAction = prevName ? actionsRef.current[prevName] : undefined;
    const isOneShot =
      targetClip === 'jump' ||
      targetClip === 'recoil' ||
      targetClip === 'throw' ||
      targetClip === 'romantic-dip' ||
      targetClip === 'romantic-kiss' ||
      targetClip === 'romantic-embrace';

    if (prevAction !== nextAction || (isOneShot && !targetClip.startsWith('romantic-'))) {
      nextAction.enabled = true;
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      if (isOneShot) {
        nextAction.setLoop(THREE.LoopOnce, 1);
        nextAction.clampWhenFinished = true;
      } else {
        nextAction.setLoop(THREE.LoopRepeat, Infinity);
        nextAction.clampWhenFinished = false;
      }
      nextAction.play();

      if (prevAction && prevAction !== nextAction) {
        const isRomantic = targetClip.startsWith('romantic-') || Boolean(prevName?.startsWith('romantic-'));
        const fade = isRomantic ? 0.34 : isOneShot || prevName === 'jump' ? 0.12 : 0.24;
        prevAction.crossFadeTo(nextAction, fade, false);
      }
      currentClipRef.current = targetClip;
    }
  }, [targetClip]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const active = currentClipRef.current ? actionsRef.current[currentClipRef.current] : undefined;
    if (active) {
      if (currentClipRef.current === 'walk') {
        active.timeScale = 0.76 + speedRatio * 0.42;
      } else if (currentClipRef.current === 'run') {
        active.timeScale = 0.9 + speedRatio * 0.18;
      } else {
        active.timeScale = 1;
      }
    }
    mixerRef.current?.update(dt);

    if (leanGroupRef.current) {
      const targetRoll = isGrounded && speedRatio > 0.1 ? -turnLean * 0.16 : 0;
      leanGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        leanGroupRef.current.rotation.z,
        targetRoll,
        Math.min(1, dt * 10),
      );
    }
  });

  const showHearts =
    emote === 'kiss' ||
    (romanticScene !== null && romanticScene !== 'sleigh-ride');

  return (
    <group>
      {showNameplate && <FemaleNameplate />}
      <group ref={leanGroupRef}>
        <primitive object={cloned} position={[0, groundOffset, 0]} />
      </group>
      <HeartBurstAura active={showHearts} />
    </group>
  );
}

function ProceduralFemaleFallback({
  speedRatio,
  isGrounded,
  turnLean,
  emote,
  romanticScene,
  showNameplate = true,
}: FemaleCharacterProps) {
  const app = christmasConfig.playerAppearance;
  const hipsRef = useRef<THREE.Group>(null);
  const spineRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lShRef = useRef<THREE.Group>(null);
  const rShRef = useRef<THREE.Group>(null);
  const lHipRef = useRef<THREE.Group>(null);
  const rHipRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const isMoving = speedRatio > 0.05;
    if (isMoving && isGrounded) phaseRef.current += dt * (speedRatio > 0.72 ? 12.5 : 8.4);
    const p = phaseRef.current;

    let hipsY = 0.85;
    let lHipX = 0;
    let rHipX = 0;
    let lShX = 0;
    let rShX = 0;

    if (romanticScene === 'dance' || emote === 'dance') {
      hipsY = 0.85 + Math.abs(Math.sin(t * 4)) * 0.05;
      lShX = -1.2;
      rShX = -1.2;
    } else if (romanticScene === 'kiss' || emote === 'kiss') {
      lShX = -1.35;
      rShX = -1.35;
    } else if (!isGrounded) {
      lHipX = -0.4;
      rHipX = 0.2;
      lShX = -0.7;
      rShX = -0.7;
    } else if (isMoving) {
      const s = Math.sin(p) * (speedRatio > 0.72 ? 0.8 : 0.5);
      lHipX = s;
      rHipX = -s;
      lShX = -s * 0.7;
      rShX = s * 0.7;
    }

    const lr = Math.min(1, dt * 12);
    if (hipsRef.current) hipsRef.current.position.y = THREE.MathUtils.lerp(hipsRef.current.position.y, hipsY, lr);
    if (spineRef.current) spineRef.current.rotation.z = THREE.MathUtils.lerp(spineRef.current.rotation.z, turnLean * 0.2, lr);
    if (lHipRef.current) lHipRef.current.rotation.x = THREE.MathUtils.lerp(lHipRef.current.rotation.x, lHipX, lr);
    if (rHipRef.current) rHipRef.current.rotation.x = THREE.MathUtils.lerp(rHipRef.current.rotation.x, rHipX, lr);
    if (lShRef.current) lShRef.current.rotation.x = THREE.MathUtils.lerp(lShRef.current.rotation.x, lShX, lr);
    if (rShRef.current) rShRef.current.rotation.x = THREE.MathUtils.lerp(rShRef.current.rotation.x, rShX, lr);
  });

  return (
    <group>
      {showNameplate && <FemaleNameplate />}
      <group ref={hipsRef} position={[0, 0.85, 0]}>
        <group ref={lHipRef} position={[-0.1, 0, 0]}>
          <mesh position={[0, -0.4, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.55, 6, 10]} />
            <meshStandardMaterial color={app.bootColor} />
          </mesh>
        </group>
        <group ref={rHipRef} position={[0.1, 0, 0]}>
          <mesh position={[0, -0.4, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.55, 6, 10]} />
            <meshStandardMaterial color={app.bootColor} />
          </mesh>
        </group>
        <group ref={spineRef} position={[0, 0.05, 0]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.26, 0.58, 12]} />
            <meshStandardMaterial color={app.coatColor} />
          </mesh>
          <group ref={lShRef} position={[-0.2, 0.48, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.045, 0.34, 6, 8]} />
              <meshStandardMaterial color={app.coatColor} />
            </mesh>
          </group>
          <group ref={rShRef} position={[0.2, 0.48, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.045, 0.34, 6, 8]} />
              <meshStandardMaterial color={app.coatColor} />
            </mesh>
          </group>
          <group ref={headRef} position={[0, 0.72, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.16, 14, 14]} />
              <meshStandardMaterial color={app.skinTone} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

export function FemaleCharacter(props: FemaleCharacterProps) {
  return (
    <ModelErrorBoundary fallback={<ProceduralFemaleFallback {...props} />}>
      <Suspense fallback={<ProceduralFemaleFallback {...props} />}>
        <RiggedFemaleCharacter {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
