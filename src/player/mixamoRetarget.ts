import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import type { HumanoidClipName, RigRestPose } from './rigAnimations';

/**
 * Exact bone mapping from standard Mixamo 65-bone FBX rigs to our 24-bone Meshy character rigs.
 * Note: Our Meshy rigs invert spine numbering (Spine02 is lower spine above Hips; Spine is upper chest).
 */
const MIXAMO_TO_MESHY: ReadonlyArray<[string, string]> = [
  ['Hips', 'Hips'],
  ['Spine', 'Spine02'],
  ['Spine1', 'Spine01'],
  ['Spine2', 'Spine'],
  ['Neck', 'neck'],
  ['Head', 'Head'],
  ['LeftShoulder', 'LeftShoulder'],
  ['LeftArm', 'LeftArm'],
  ['LeftForeArm', 'LeftForeArm'],
  ['LeftHand', 'LeftHand'],
  ['RightShoulder', 'RightShoulder'],
  ['RightArm', 'RightArm'],
  ['RightForeArm', 'RightForeArm'],
  ['RightHand', 'RightHand'],
  ['LeftUpLeg', 'LeftUpLeg'],
  ['LeftLeg', 'LeftLeg'],
  ['LeftFoot', 'LeftFoot'],
  ['LeftToeBase', 'LeftToeBase'],
  ['RightUpLeg', 'RightUpLeg'],
  ['RightLeg', 'RightLeg'],
  ['RightFoot', 'RightFoot'],
  ['RightToeBase', 'RightToeBase'],
];

/**
 * Bones whose rest pose may differ between Mixamo T-pose and Meshy A-pose.
 * Value is childBoneName used to compute the world rest-direction alignment quaternion.
 */
const LIMB_ALIGN_CHILD: Record<string, string> = {
  LeftArm: 'LeftForeArm',
  LeftForeArm: 'LeftHand',
  RightArm: 'RightForeArm',
  RightForeArm: 'RightHand',
  LeftUpLeg: 'LeftLeg',
  LeftLeg: 'LeftFoot',
  RightUpLeg: 'RightLeg',
  RightLeg: 'RightFoot',
};

export interface MixamoClipSpec {
  clipName: HumanoidClipName;
  url: string;
  /** Optional max duration in seconds to trim very long partner loops cleanly. */
  maxDuration?: number;
  /** Playback sampling FPS (default 24). */
  sampleFps?: number;
  /** Subtract initial frame-0 Hips yaw so the character always starts facing straight +Z. */
  normalizeInitialYaw?: boolean;
  /** Remove continuous Hips yaw drift around 0 so partners stay facing each other. */
  maxHipsYawDeg?: number;
}

export const GIRLFRIEND_MIXAMO_CLIPS: MixamoClipSpec[] = [
  {
    clipName: 'kiss',
    url: '/animations/blow_a_kiss.fbx',
    maxDuration: 4.5,
    sampleFps: 24,
    normalizeInitialYaw: true,
    maxHipsYawDeg: 12,
  },
  {
    clipName: 'dance',
    url: '/animations/salsa_female.fbx',
    maxDuration: 3.6,
    sampleFps: 24,
    normalizeInitialYaw: true,
    maxHipsYawDeg: 28,
  },
];

export const SANTA_MIXAMO_CLIPS: MixamoClipSpec[] = [
  {
    clipName: 'dance',
    url: '/animations/swing_dance.fbx',
    maxDuration: 4.0,
    sampleFps: 24,
    normalizeInitialYaw: true,
    maxHipsYawDeg: 26,
  },
  {
    clipName: 'wave',
    url: '/animations/swing_dance.fbx',
    maxDuration: 4.0,
    sampleFps: 24,
    normalizeInitialYaw: true,
    maxHipsYawDeg: 26,
  },
];

interface CachedFbxAsset {
  fbx: THREE.Group;
  mixBones: Record<string, THREE.Object3D>;
  mixRestWorldQuat: Record<string, THREE.Quaternion>;
  mixRestWorldPos: Record<string, THREE.Vector3>;
}

const fbxLoader = new FBXLoader();
const fbxAssetCache = new Map<string, Promise<CachedFbxAsset>>();
const retargetCache = new Map<string, Promise<THREE.AnimationClip | null>>();

function findMixamoBone(root: THREE.Object3D, shortName: string): THREE.Object3D | null {
  const direct =
    root.getObjectByName(`mixamorig:${shortName}`) ??
    root.getObjectByName(`mixamorig${shortName}`) ??
    root.getObjectByName(shortName);
  if (direct) return direct;

  let found: THREE.Object3D | null = null;
  const suffix = `:${shortName}`;
  root.traverse((obj) => {
    if (found) return;
    if (obj.name.endsWith(suffix) || obj.name === shortName) {
      found = obj;
    }
  });
  return found;
}

/**
 * Loads an FBX file once and immediately captures its immutable bind-pose world transforms
 * BEFORE any AnimationMixer ever mutates the skeleton.
 */
function loadFbxAssetCached(url: string): Promise<CachedFbxAsset> {
  let p = fbxAssetCache.get(url);
  if (!p) {
    p = new Promise<CachedFbxAsset>((resolve, reject) => {
      fbxLoader.load(
        url,
        (fbx) => {
          fbx.position.set(0, 0, 0);
          fbx.quaternion.identity();
          fbx.scale.set(1, 1, 1);
          fbx.updateMatrixWorld(true);

          const mixBones: Record<string, THREE.Object3D> = {};
          const mixRestWorldQuat: Record<string, THREE.Quaternion> = {};
          const mixRestWorldPos: Record<string, THREE.Vector3> = {};

          for (const [mixName, targetName] of MIXAMO_TO_MESHY) {
            const b = findMixamoBone(fbx, mixName);
            if (b) {
              mixBones[targetName] = b;
              mixRestWorldQuat[targetName] = b.getWorldQuaternion(new THREE.Quaternion());
              mixRestWorldPos[targetName] = b.getWorldPosition(new THREE.Vector3());
            }
          }

          resolve({ fbx, mixBones, mixRestWorldQuat, mixRestWorldPos });
        },
        undefined,
        reject,
      );
    });
    fbxAssetCache.set(url, p);
  }
  return p;
}

/**
 * Computes each tracked bone's rest transform strictly in `targetRoot`-LOCAL space
 * (completely ignoring `targetRoot.parent` so player/Santa world yaw is NEVER baked in!).
 */
function captureTargetRestLocalSpace(
  targetRoot: THREE.Object3D,
  rest: RigRestPose,
): {
  restWorldQuat: Record<string, THREE.Quaternion>;
  restWorldPos: Record<string, THREE.Vector3>;
  parentNameMap: Record<string, string | null>;
} {
  const restWorldQuat: Record<string, THREE.Quaternion> = {};
  const restWorldPos: Record<string, THREE.Vector3> = {};
  const parentNameMap: Record<string, string | null> = {};

  const boneSet = new Set<string>(MIXAMO_TO_MESHY.map(([, t]) => t));

  // Build chain matrices directly from each node up to targetRoot (excluding targetRoot itself!)
  const chain: THREE.Object3D[] = [];
  const localMat = new THREE.Matrix4();
  const accumMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();

  for (const [, targetName] of MIXAMO_TO_MESHY) {
    const bone = targetRoot.getObjectByName(targetName);
    if (!bone) continue;

    // Collect ancestors up to (but not including) targetRoot
    chain.length = 0;
    let cur: THREE.Object3D | null = bone;
    let mappedParent: string | null = null;
    while (cur && cur !== targetRoot) {
      chain.push(cur);
      if (cur !== bone && !mappedParent && boneSet.has(cur.name)) {
        mappedParent = cur.name;
      }
      cur = cur.parent;
    }
    parentNameMap[targetName] = mappedParent;

    accumMat.identity();
    for (let i = chain.length - 1; i >= 0; i--) {
      const node = chain[i];
      const usePos = rest.restLocalPos[node.name] ?? node.position;
      const useQuat = rest.restLocalQuat[node.name] ?? node.quaternion;
      localMat.compose(usePos, useQuat, node.scale);
      accumMat.multiply(localMat);
    }

    accumMat.decompose(tmpPos, tmpQuat, tmpScale);
    restWorldPos[targetName] = tmpPos.clone();
    restWorldQuat[targetName] = tmpQuat.clone().normalize();
  }

  return { restWorldQuat, restWorldPos, parentNameMap };
}

const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _invYawQ = new THREE.Quaternion();
const _eulerYXZ = new THREE.Euler(0, 0, 0, 'YXZ');

function extractYawRad(q: THREE.Quaternion): number {
  _fwd.set(0, 0, 1).applyQuaternion(q);
  return Math.atan2(_fwd.x, _fwd.z);
}

const _frameCorrQ = new THREE.Quaternion();

function computeHipsYawCorrection(
  deltaWorldQ: THREE.Quaternion,
  maxYawRad: number,
  outCorrQ: THREE.Quaternion,
): void {
  _eulerYXZ.setFromQuaternion(deltaWorldQ, 'YXZ');
  const clampedY = THREE.MathUtils.clamp(_eulerYXZ.y, -maxYawRad, maxYawRad);
  const diff = clampedY - _eulerYXZ.y;
  if (Math.abs(diff) > 1e-5) {
    outCorrQ.setFromAxisAngle(_up, diff);
  } else {
    outCorrQ.identity();
  }
}

/**
 * Retargets a downloaded Mixamo FBX skeletal clip onto a 24-bone Meshy character rig.
 * - Uses targetRoot-local space only (never bakes in world yaw of player/Santa groups!).
 * - Aligns Mixamo T-pose limbs to Meshy A-pose limbs cleanly.
 * - Normalizes initial Hips yaw so the character ALWAYS faces straight +Z on frame 0.
 * - Preserves vertical hip bounce while cancelling horizontal XZ drift.
 */
function retargetFbxClip(
  asset: CachedFbxAsset,
  spec: MixamoClipSpec,
  targetRoot: THREE.Object3D,
  rest: RigRestPose,
): THREE.AnimationClip | null {
  const { fbx, mixBones, mixRestWorldQuat, mixRestWorldPos } = asset;
  const sourceClip = fbx.animations?.[0];
  if (!sourceClip || sourceClip.duration <= 0.05) return null;

  const mixHips = mixBones['Hips'];
  if (!mixHips) return null;
  const mixHipsBaseY = mixRestWorldPos['Hips']?.y || 95;

  const { restWorldQuat: tgtRestWorldQ, restWorldPos: tgtRestWorldP, parentNameMap } =
    captureTargetRestLocalSpace(targetRoot, rest);

  const tgtHipsBasePos = rest.restLocalPos['Hips']?.clone() ?? new THREE.Vector3(0, 90, 0);
  const tgtHipsBaseLocalY = tgtRestWorldP['Hips']?.y || 0.9;
  const meterToLocal = rest.rootScaleY > 0.0001 ? 1 / rest.rootScaleY : 1;
  const hipScaleToMeters = tgtHipsBaseLocalY / Math.max(0.01, mixHipsBaseY);

  // Compute A-pose -> T-pose limb alignment quaternions in pure local rest space
  const alignQuat: Record<string, THREE.Quaternion> = {};
  const vMix = new THREE.Vector3();
  const vTgt = new THREE.Vector3();

  for (const [boneName, childName] of Object.entries(LIMB_ALIGN_CHILD)) {
    const mA = mixRestWorldPos[boneName];
    const mB = mixRestWorldPos[childName];
    const tA = tgtRestWorldP[boneName];
    const tB = tgtRestWorldP[childName];
    if (!mA || !mB || !tA || !tB) {
      alignQuat[boneName] = new THREE.Quaternion();
      continue;
    }
    vMix.subVectors(mB, mA).normalize();
    vTgt.subVectors(tB, tA).normalize();
    if (vMix.lengthSq() > 0.001 && vTgt.lengthSq() > 0.001) {
      alignQuat[boneName] = new THREE.Quaternion().setFromUnitVectors(vTgt, vMix);
    } else {
      alignQuat[boneName] = new THREE.Quaternion();
    }
  }

  const duration = Math.min(sourceClip.duration, spec.maxDuration ?? sourceClip.duration);
  const fps = spec.sampleFps ?? 24;
  const frameCount = Math.max(8, Math.min(180, Math.round(duration * fps)));
  const times: number[] = [];

  const mixer = new THREE.AnimationMixer(fbx);
  const action = mixer.clipAction(sourceClip);
  action.reset();
  action.play();

  // Compute initial frame-0 yaw offset so every clip faces straight +Z
  let initialYawOffset = 0;
  if (spec.normalizeInitialYaw) {
    mixer.setTime(0);
    fbx.updateMatrixWorld(true);
    const f0Q = mixHips.getWorldQuaternion(new THREE.Quaternion());
    const f0Delta = f0Q.multiply(mixRestWorldQuat['Hips'].clone().invert());
    initialYawOffset = extractYawRad(f0Delta);
  }
  _invYawQ.setFromAxisAngle(_up, -initialYawOffset);
  const maxYawRad = spec.maxHipsYawDeg !== undefined ? THREE.MathUtils.degToRad(spec.maxHipsYawDeg) : null;

  const quatBuffers: Record<string, number[]> = {};
  const activeTargets = MIXAMO_TO_MESHY.map(([, t]) => t).filter(
    (t) => mixBones[t] && tgtRestWorldQ[t],
  );
  for (const t of activeTargets) {
    quatBuffers[t] = [];
  }
  const hipsPosValues: number[] = [];

  const mixAnimWorldQ = new THREE.Quaternion();
  const mixRestInvQ = new THREE.Quaternion();
  const deltaWorldQ = new THREE.Quaternion();
  const desiredWorldQ = new THREE.Quaternion();
  const parentAnimWorldQ = new THREE.Quaternion();
  const parentInvQ = new THREE.Quaternion();
  const localQ = new THREE.Quaternion();
  const mixHipsNowPos = new THREE.Vector3();

  for (let i = 0; i <= frameCount; i++) {
    const t = (i / frameCount) * duration;
    times.push(t);

    mixer.setTime(t);
    fbx.updateMatrixWorld(true);

    // Hips vertical bounce (preserve natural stepping/dipping while canceling XZ drift)
    mixHips.getWorldPosition(mixHipsNowPos);
    const deltaYMeters = THREE.MathUtils.clamp(
      (mixHipsNowPos.y - mixHipsBaseY) * hipScaleToMeters,
      -0.32,
      0.2,
    );
    hipsPosValues.push(
      tgtHipsBasePos.x,
      tgtHipsBasePos.y + deltaYMeters * meterToLocal,
      tgtHipsBasePos.z,
    );

    // Compute a single whole-body yaw correction per frame so clamping Hips never twists the spine
    _frameCorrQ.identity();
    if (maxYawRad !== null) {
      mixHips.getWorldQuaternion(mixAnimWorldQ);
      mixRestInvQ.copy(mixRestWorldQuat['Hips']).invert();
      deltaWorldQ.copy(mixAnimWorldQ).multiply(mixRestInvQ);
      if (initialYawOffset !== 0) {
        deltaWorldQ.premultiply(_invYawQ);
      }
      computeHipsYawCorrection(deltaWorldQ, maxYawRad, _frameCorrQ);
    }

    const animWorldQMap: Record<string, THREE.Quaternion> = {};

    for (const targetName of activeTargets) {
      const mBone = mixBones[targetName];
      mBone.getWorldQuaternion(mixAnimWorldQ);
      mixRestInvQ.copy(mixRestWorldQuat[targetName]).invert();
      deltaWorldQ.copy(mixAnimWorldQ).multiply(mixRestInvQ);

      // Remove frame-0 yaw turn across the whole body so face & chest point cleanly along +Z
      if (initialYawOffset !== 0) {
        deltaWorldQ.premultiply(_invYawQ);
      }

      // Gently constrain yaw sway uniformly across the whole body so faces never twist sideways
      if (maxYawRad !== null) {
        deltaWorldQ.premultiply(_frameCorrQ);
      }

      desiredWorldQ.copy(deltaWorldQ);
      const qAlign = alignQuat[targetName];
      if (qAlign) {
        desiredWorldQ.multiply(qAlign);
      }
      desiredWorldQ.multiply(tgtRestWorldQ[targetName]);
      desiredWorldQ.normalize();

      const parentName = parentNameMap[targetName];
      if (parentName && animWorldQMap[parentName]) {
        parentAnimWorldQ.copy(animWorldQMap[parentName]);
      } else {
        parentAnimWorldQ.identity();
      }

      parentInvQ.copy(parentAnimWorldQ).invert();
      localQ.copy(parentInvQ).multiply(desiredWorldQ).normalize();

      animWorldQMap[targetName] = desiredWorldQ.clone();
      quatBuffers[targetName].push(localQ.x, localQ.y, localQ.z, localQ.w);
    }
  }

  mixer.stopAllAction();

  const tracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack('Hips.position', times, hipsPosValues),
  ];
  for (const targetName of activeTargets) {
    tracks.push(
      new THREE.QuaternionKeyframeTrack(`${targetName}.quaternion`, times, quatBuffers[targetName]),
    );
  }

  const clip = new THREE.AnimationClip(spec.clipName, duration, tracks);
  clip.optimize();
  return clip;
}

/**
 * Asynchronously loads and retargets a single Mixamo FBX animation onto a character role.
 * Cached globally so every downloaded motion is parsed only once per session.
 */
export function loadRetargetedMixamoClip(
  spec: MixamoClipSpec,
  targetRoot: THREE.Object3D,
  rest: RigRestPose,
  role: 'girlfriend' | 'santa',
): Promise<THREE.AnimationClip | null> {
  const key = `${role}:${spec.clipName}:${spec.url}`;
  let promise = retargetCache.get(key);
  if (!promise) {
    promise = loadFbxAssetCached(spec.url)
      .then((asset) => retargetFbxClip(asset, spec, targetRoot, rest))
      .catch((err) => {
        console.warn(`[mixamoRetarget] Failed to load ${spec.url}:`, err);
        return null;
      });
    retargetCache.set(key, promise);
  }
  return promise;
}
