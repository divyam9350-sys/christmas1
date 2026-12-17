import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ModelErrorBoundary, useExtendedGLTF } from './WorldModel';

export type ReindeerClipName = 'idle' | 'graze' | 'trot' | 'walk';

interface ReindeerCharacterProps {
  position?: [number, number, number];
  rotationY?: number;
  animation?: ReindeerClipName;
  rudolph?: boolean;
  phase?: number;
  scale?: number;
  speed?: number;
}

function ProceduralReindeerFallback({
  position = [0, 0, 0],
  rotationY = 0,
  rudolph = false,
  phase = 0,
  scale = 1,
}: ReindeerCharacterProps) {
  const headRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime + phase;
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.4) * 0.14;
      headRef.current.rotation.y = Math.cos(t * 0.8) * 0.12;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.36, 0.9, 8, 12]} />
        <meshStandardMaterial color="#7b5234" roughness={0.85} />
      </mesh>
      {[
        [-0.18, 0.45, 0.42],
        [0.18, 0.45, 0.42],
        [-0.18, 0.45, -0.42],
        [0.18, 0.45, -0.42],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.9, 8]} />
          <meshStandardMaterial color="#593a24" roughness={0.88} />
        </mesh>
      ))}
      <group ref={headRef} position={[0, 1.32, 0.58]}>
        <mesh position={[0, 0.25, 0.1]} rotation={[-0.35, 0, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.2, 0.54, 10]} />
          <meshStandardMaterial color="#7b5234" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.5, 0.32]} castShadow>
          <boxGeometry args={[0.26, 0.24, 0.42]} />
          <meshStandardMaterial color="#875c3c" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.48, 0.55]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          {rudolph ? (
            <meshStandardMaterial color="#ff2a2a" emissive="#ff1744" emissiveIntensity={3.2} />
          ) : (
            <meshStandardMaterial color="#2b1b12" roughness={0.5} />
          )}
        </mesh>
      </group>
    </group>
  );
}

function RiggedReindeerInner({
  position = [0, 0, 0],
  rotationY = 0,
  animation = 'idle',
  rudolph = false,
  phase = 0,
  scale = 1,
  speed = 1,
}: ReindeerCharacterProps) {
  const gltf = useExtendedGLTF('/models/characters/reindeer-v1-lod1.glb');
  const outerRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  const { cloned, normalizedScale, groundOffset, noseBone } = useMemo(() => {
    const c = cloneSkeleton(gltf.scene);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
      }
    });

    c.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = new THREE.Vector3();
    box.getSize(size);
    const nScale = size.y > 0.001 ? 1.55 / size.y : 1;
    const gOffset = -box.min.y * nScale;
    const headObj = c.getObjectByName('head') ?? null;

    return {
      cloned: c,
      normalizedScale: nScale,
      groundOffset: gOffset,
      noseBone: headObj,
    };
  }, [gltf.scene]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(cloned);
    mixerRef.current = mixer;
    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
      activeActionRef.current = null;
    };
  }, [cloned]);

  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer || !gltf.animations.length) return;

    const clip =
      THREE.AnimationClip.findByName(gltf.animations, animation) ??
      THREE.AnimationClip.findByName(gltf.animations, 'idle') ??
      gltf.animations[0];
    if (!clip) return;

    const nextAction = mixer.clipAction(clip);
    nextAction.enabled = true;
    nextAction.timeScale = speed;

    const prev = activeActionRef.current;
    if (prev !== nextAction) {
      nextAction.reset();
      if (!prev) {
        nextAction.time = (phase * 0.37) % Math.max(0.2, clip.duration);
        nextAction.play();
      } else {
        nextAction.play();
        prev.crossFadeTo(nextAction, 0.25, false);
      }
      activeActionRef.current = nextAction;
    } else {
      nextAction.timeScale = speed;
    }
  }, [animation, gltf.animations, phase, speed]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    mixerRef.current?.update(dt);

    // Subtle floating bob during sky gallop
    if (outerRef.current && animation === 'trot') {
      const t = state.clock.elapsedTime * 6.5 + phase;
      outerRef.current.position.y = position[1] + Math.sin(t) * 0.12;
    } else if (outerRef.current) {
      outerRef.current.position.y = position[1];
    }
  });

  return (
    <group ref={outerRef} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <group position={[0, groundOffset, 0]} scale={normalizedScale}>
        <primitive object={cloned} />
      </group>
      {rudolph && (
        <group position={[0, 1.18, noseBone ? 0.85 : 0.82]}>
          <mesh>
            <sphereGeometry args={[0.068, 12, 12]} />
            <meshStandardMaterial color="#ff2a2a" emissive="#ff1744" emissiveIntensity={3.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function ReindeerCharacter(props: ReindeerCharacterProps) {
  return (
    <ModelErrorBoundary fallback={<ProceduralReindeerFallback {...props} />}>
      <Suspense fallback={<ProceduralReindeerFallback {...props} />}>
        <RiggedReindeerInner {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
