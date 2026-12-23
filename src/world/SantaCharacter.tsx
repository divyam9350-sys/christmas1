import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { christmasConfig } from '../config/christmasConfig';
import type { RomanticShotId } from '../state/useGameStore';
import { ModelErrorBoundary, useExtendedGLTF } from './WorldModel';
import {
  buildMissingHumanoidClips,
  captureRigRestPose,
  type HumanoidClipName,
} from '../player/rigAnimations';
import { loadRetargetedMixamoClip, SANTA_MIXAMO_CLIPS } from '../player/mixamoRetarget';

export type SantaActionMode = 'idle' | 'wave' | 'carrying-gift' | 'walk' | 'run' | RomanticShotId | 'sleigh-ride';

interface SantaCharacterProps {
  mode: SantaActionMode;
  showNameplate?: boolean;
  showGiftInHands?: boolean;
}

function SantaNameplate() {
  return (
    <Html position={[0, 2.35, 0]} center zIndexRange={[12, 0]}>
      <div
        className="pill-badge"
        style={{
          background: 'linear-gradient(135deg, rgba(124, 18, 32, 0.9), rgba(20, 26, 48, 0.9))',
          border: '1px solid rgba(255, 215, 118, 0.8)',
          color: '#fff4d4',
          fontSize: 12,
          fontFamily: 'var(--font-display)',
          padding: '3px 12px',
          boxShadow: '0 4px 18px rgba(255, 190, 90, 0.35)',
        }}
      >
        Santa {christmasConfig.myName}
      </div>
    </Html>
  );
}

function HeldGiftBox() {
  return (
    <group position={[0, 1.16, 0.48]}>
      <mesh castShadow>
        <boxGeometry args={[0.38, 0.32, 0.38]} />
        <meshPhysicalMaterial
          color="#b71c1c"
          emissive="#ffb74d"
          emissiveIntensity={0.38}
          roughness={0.3}
          clearcoat={0.5}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[0.4, 0.34, 0.075]} />
        <meshStandardMaterial color="#ffd54f" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.075, 0.34, 0.4]} />
        <meshStandardMaterial color="#ffd54f" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}

function RiggedSantaCharacter({
  mode,
  showNameplate = true,
  showGiftInHands = false,
}: SantaCharacterProps) {
  const gltf = useExtendedGLTF('/models/characters/santa-claus-rigged.glb');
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
    const builtClips = buildMissingHumanoidClips(gltf.animations, restPose, 'santa');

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

    // Hot-swap downloaded real Mixamo mocap clips for partner kiss & dance once parsed
    let cancelled = false;
    SANTA_MIXAMO_CLIPS.forEach((spec) => {
      loadRetargetedMixamoClip(spec, cloned, rest, 'santa').then((mocapClip) => {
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

  const targetClip: HumanoidClipName = (() => {
    if (mode === 'dance') return 'romantic-dance';
    if (mode === 'dip') return 'romantic-dip';
    if (mode === 'kiss') return 'romantic-kiss';
    if (mode === 'embrace') return 'romantic-embrace';
    if (mode === 'sleigh-ride') return 'sleigh-ride';
    if (mode === 'carrying-gift' || showGiftInHands) return 'carrying-gift';
    if (mode === 'wave') return 'wave';
    if (mode === 'walk') return 'walk';
    if (mode === 'run') return 'run';
    return 'idle';
  })();

  useEffect(() => {
    const nextAction = actionsRef.current[targetClip];
    if (!nextAction) return;

    const prevName = currentClipRef.current;
    const prevAction = prevName ? actionsRef.current[prevName] : undefined;

    const isOneShot =
      targetClip === 'romantic-dip' ||
      targetClip === 'romantic-kiss' ||
      targetClip === 'romantic-embrace';

    if (prevAction !== nextAction) {
      nextAction.enabled = true;
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      nextAction.setEffectiveTimeScale(1);
      if (isOneShot) {
        nextAction.setLoop(THREE.LoopOnce, 1);
        nextAction.clampWhenFinished = true;
      } else {
        nextAction.setLoop(THREE.LoopRepeat, Infinity);
        nextAction.clampWhenFinished = false;
      }
      nextAction.play();

      if (prevAction) {
        prevAction.crossFadeTo(nextAction, targetClip.startsWith('romantic-') ? 0.34 : 0.28, false);
      }
      currentClipRef.current = targetClip;
    }
  }, [targetClip]);

  useFrame((_, rawDelta) => {
    mixerRef.current?.update(Math.min(rawDelta, 0.05));
  });

  return (
    <group>
      {showNameplate && <SantaNameplate />}
      <primitive object={cloned} position={[0, groundOffset, 0]} />
      {showGiftInHands && <HeldGiftBox />}
    </group>
  );
}

function ProceduralSantaFallback({
  showNameplate = true,
  showGiftInHands = false,
}: SantaCharacterProps) {
  const coat = christmasConfig.santaConfig.coatColor;
  return (
    <group>
      {showNameplate && <SantaNameplate />}
      <group position={[0, 0.9, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.42, 1.1, 14]} />
          <meshStandardMaterial color={coat} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <sphereGeometry args={[0.21, 14, 14]} />
          <meshStandardMaterial color="#f0c1a3" />
        </mesh>
        <mesh position={[0, 1.16, -0.04]} rotation={[-0.2, 0, 0]}>
          <coneGeometry args={[0.21, 0.45, 12]} />
          <meshStandardMaterial color={coat} />
        </mesh>
      </group>
      {showGiftInHands && <HeldGiftBox />}
    </group>
  );
}

export function SantaCharacter(props: SantaCharacterProps) {
  return (
    <ModelErrorBoundary fallback={<ProceduralSantaFallback {...props} />}>
      <Suspense fallback={<ProceduralSantaFallback {...props} />}>
        <RiggedSantaCharacter {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
