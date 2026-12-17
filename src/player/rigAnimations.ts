import * as THREE from 'three';

export type HumanoidClipName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'dance'
  | 'romantic-dance'
  | 'romantic-dip'
  | 'kiss'
  | 'romantic-kiss'
  | 'romantic-embrace'
  | 'twirl'
  | 'wave'
  | 'recoil'
  | 'throw'
  | 'sleigh-ride'
  | 'carrying-gift';

export interface RigRestPose {
  rootScaleY: number;
  restLocalPos: Record<string, THREE.Vector3>;
  restLocalQuat: Record<string, THREE.Quaternion>;
  restParentWorldQuat: Record<string, THREE.Quaternion>;
}

const TRACKED_BONES = [
  'Hips',
  'Spine02',
  'Spine01',
  'Spine',
  'neck',
  'Head',
  'LeftShoulder',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightShoulder',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
] as const;

/**
 * Captures the bind/rest pose of a cloned 24-bone humanoid rig in character-local space
 * (+Z forward, +Y up, +X character-left).
 */
export function captureRigRestPose(root: THREE.Object3D): RigRestPose {
  const prevPos = root.position.clone();
  const prevQuat = root.quaternion.clone();
  const prevScale = root.scale.clone();

  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);

  const armature = root.getObjectByName('Armature');
  const rootScaleY = armature ? armature.scale.y : 1;

  const restLocalPos: Record<string, THREE.Vector3> = {};
  const restLocalQuat: Record<string, THREE.Quaternion> = {};
  const restParentWorldQuat: Record<string, THREE.Quaternion> = {};

  for (const name of TRACKED_BONES) {
    const bone = root.getObjectByName(name);
    if (!bone) continue;
    restLocalPos[name] = bone.position.clone();
    restLocalQuat[name] = bone.quaternion.clone();
    const pQuat = new THREE.Quaternion();
    if (bone.parent) {
      bone.parent.getWorldQuaternion(pQuat);
    }
    restParentWorldQuat[name] = pQuat;
  }

  root.position.copy(prevPos);
  root.quaternion.copy(prevQuat);
  root.scale.copy(prevScale);
  root.updateMatrixWorld(true);

  return { rootScaleY, restLocalPos, restLocalQuat, restParentWorldQuat };
}

type BoneEulerMap = Partial<Record<(typeof TRACKED_BONES)[number], [number, number, number]>>;

interface KeyframePose {
  time: number;
  /** Hips vertical offset in metres (converted to Armature units internally). */
  hipsOffsetY?: number;
  hipsOffsetZ?: number;
  bones: BoneEulerMap;
}

const _euler = new THREE.Euler();
const _deltaChar = new THREE.Quaternion();
const _pInv = new THREE.Quaternion();
const _localQuat = new THREE.Quaternion();

function charEulerToBoneLocalQuat(
  rest: RigRestPose,
  boneName: string,
  eulerXYZ: [number, number, number],
): THREE.Quaternion {
  const restQ = rest.restLocalQuat[boneName];
  const parentWQ = rest.restParentWorldQuat[boneName];
  if (!restQ || !parentWQ) return new THREE.Quaternion();

  _euler.set(eulerXYZ[0], eulerXYZ[1], eulerXYZ[2], 'YXZ');
  _deltaChar.setFromEuler(_euler);
  _pInv.copy(parentWQ).invert();
  _localQuat.copy(_pInv).multiply(_deltaChar).multiply(parentWQ).multiply(restQ);
  return _localQuat.clone();
}

function buildClipFromPoses(
  name: HumanoidClipName,
  duration: number,
  poses: KeyframePose[],
  rest: RigRestPose,
): THREE.AnimationClip {
  const times = poses.map((p) => p.time);
  const tracks: THREE.KeyframeTrack[] = [];

  // 1. Hips position track (so crossfades from walk/run cleanly restore Hips height!)
  const hipsBase = rest.restLocalPos['Hips'] ?? new THREE.Vector3(0, 90, 0);
  const meterToLocal = rest.rootScaleY > 0.0001 ? 1 / rest.rootScaleY : 1;
  const hipsPosValues: number[] = [];
  for (const p of poses) {
    hipsPosValues.push(
      hipsBase.x,
      hipsBase.y + (p.hipsOffsetY ?? 0) * meterToLocal,
      hipsBase.z + (p.hipsOffsetZ ?? 0) * meterToLocal,
    );
  }
  tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, hipsPosValues));

  // 2. Bone quaternion tracks for all tracked bones
  for (const boneName of TRACKED_BONES) {
    if (!rest.restLocalQuat[boneName]) continue;
    const values: number[] = [];
    for (const p of poses) {
      const rot = p.bones[boneName] ?? [0, 0, 0];
      const q = charEulerToBoneLocalQuat(rest, boneName, rot);
      values.push(q.x, q.y, q.z, q.w);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values));
  }

  const clip = new THREE.AnimationClip(name, duration, tracks);
  clip.optimize();
  return clip;
}

/**
 * Natural relaxed arms baseline so Meshy A-pose arms rest gracefully beside the hips.
 */
const RELAXED_ARMS: BoneEulerMap = {
  LeftArm: [0.06, 0, -0.34],
  LeftForeArm: [-0.2, 0, 0],
  RightArm: [0.06, 0, 0.34],
  RightForeArm: [-0.2, 0, 0],
};

const clipCache = new Map<'girlfriend' | 'santa', Record<HumanoidClipName, THREE.AnimationClip>>();

/**
 * Generates expressive skeletal AnimationClips for any action missing from a character's GLB,
 * caching the result per character role to keep initial load and scene transitions instant.
 */
export function buildMissingHumanoidClips(
  existingClips: THREE.AnimationClip[],
  rest: RigRestPose,
  role: 'girlfriend' | 'santa',
): Record<HumanoidClipName, THREE.AnimationClip> {
  const cached = clipCache.get(role);
  if (cached) return cached;

  const map = {} as Record<HumanoidClipName, THREE.AnimationClip>;

  for (const clip of existingClips) {
    const key = clip.name.toLowerCase() as HumanoidClipName;
    map[key] = clip;
  }

  // IDLE: gentle breathing, soft head glance, relaxed shoulders
  if (!map.idle) {
    map.idle = buildClipFromPoses(
      'idle',
      3.2,
      [
        {
          time: 0,
          hipsOffsetY: 0,
          bones: {
            ...RELAXED_ARMS,
            Hips: [0, 0, 0.015],
            Spine01: [-0.02, 0, -0.015],
            Head: [0.02, -0.06, 0],
          },
        },
        {
          time: 1.6,
          hipsOffsetY: 0.012,
          bones: {
            LeftArm: [0.04, 0, -0.31],
            LeftForeArm: [-0.24, 0, 0],
            RightArm: [0.04, 0, 0.31],
            RightForeArm: [-0.24, 0, 0],
            Hips: [0, 0, -0.015],
            Spine01: [0.03, 0, 0.015],
            Head: [-0.03, 0.07, 0.02],
          },
        },
        {
          time: 3.2,
          hipsOffsetY: 0,
          bones: {
            ...RELAXED_ARMS,
            Hips: [0, 0, 0.015],
            Spine01: [-0.02, 0, -0.015],
            Head: [0.02, -0.06, 0],
          },
        },
      ],
      rest,
    );
  }

  // JUMP: athletic airborne leap with knees tucked and arms lifted joyfully
  if (!map.jump) {
    map.jump = buildClipFromPoses(
      'jump',
      0.8,
      [
        {
          time: 0,
          hipsOffsetY: 0.04,
          bones: {
            Spine01: [0.08, 0, 0],
            Head: [-0.08, 0, 0],
            LeftArm: [-0.85, 0, 0.45],
            LeftForeArm: [-0.45, 0, 0],
            RightArm: [-0.85, 0, -0.45],
            RightForeArm: [-0.45, 0, 0],
            LeftUpLeg: [-0.55, 0, 0.06],
            LeftLeg: [0.95, 0, 0],
            RightUpLeg: [0.22, 0, -0.05],
            RightLeg: [0.42, 0, 0],
          },
        },
        {
          time: 0.4,
          hipsOffsetY: 0.08,
          bones: {
            Spine01: [0.05, 0, 0],
            Head: [-0.1, 0, 0],
            LeftArm: [-1.05, 0, 0.6],
            LeftForeArm: [-0.35, 0, 0],
            RightArm: [-1.05, 0, -0.6],
            RightForeArm: [-0.35, 0, 0],
            LeftUpLeg: [-0.62, 0, 0.06],
            LeftLeg: [1.05, 0, 0],
            RightUpLeg: [0.15, 0, -0.05],
            RightLeg: [0.52, 0, 0],
          },
        },
        {
          time: 0.8,
          hipsOffsetY: 0.04,
          bones: {
            Spine01: [0.08, 0, 0],
            Head: [-0.08, 0, 0],
            LeftArm: [-0.85, 0, 0.45],
            LeftForeArm: [-0.45, 0, 0],
            RightArm: [-0.85, 0, -0.45],
            RightForeArm: [-0.45, 0, 0],
            LeftUpLeg: [-0.55, 0, 0.06],
            LeftLeg: [0.95, 0, 0],
            RightUpLeg: [0.22, 0, -0.05],
            RightLeg: [0.42, 0, 0],
          },
        },
      ],
      rest,
    );
  }

  // SOLO FESTIVE DANCE: upbeat Christmas rhythm with hip bounce, arms raised & alternating steps
  if (!map.dance) {
    map.dance = buildClipFromPoses(
      'dance',
      1.6,
      [
        {
          time: 0,
          hipsOffsetY: 0,
          bones: {
            Hips: [0, 0.22, 0.07],
            Spine01: [0.04, -0.14, -0.06],
            Head: [-0.04, -0.08, 0.06],
            LeftArm: [-1.35, -0.15, 0.45],
            LeftForeArm: [-0.75, 0, 0],
            RightArm: [-0.95, 0.2, -0.35],
            RightForeArm: [-0.95, 0, 0],
            LeftUpLeg: [-0.24, 0, 0.05],
            LeftLeg: [0.36, 0, 0],
            RightUpLeg: [0.08, 0, -0.04],
          },
        },
        {
          time: 0.4,
          hipsOffsetY: 0.05,
          bones: {
            Hips: [0, 0, 0],
            Spine01: [-0.04, 0, 0],
            Head: [-0.06, 0, 0],
            LeftArm: [-1.55, 0, 0.55],
            LeftForeArm: [-0.55, 0, 0],
            RightArm: [-1.55, 0, -0.55],
            RightForeArm: [-0.55, 0, 0],
          },
        },
        {
          time: 0.8,
          hipsOffsetY: 0,
          bones: {
            Hips: [0, -0.22, -0.07],
            Spine01: [0.04, 0.14, 0.06],
            Head: [-0.04, 0.08, -0.06],
            LeftArm: [-0.95, -0.2, 0.35],
            LeftForeArm: [-0.95, 0, 0],
            RightArm: [-1.35, 0.15, -0.45],
            RightForeArm: [-0.75, 0, 0],
            RightUpLeg: [-0.24, 0, -0.05],
            RightLeg: [0.36, 0, 0],
            LeftUpLeg: [0.08, 0, 0.04],
          },
        },
        {
          time: 1.2,
          hipsOffsetY: 0.05,
          bones: {
            Hips: [0, 0, 0],
            Spine01: [-0.04, 0, 0],
            Head: [-0.06, 0, 0],
            LeftArm: [-1.55, 0, 0.55],
            LeftForeArm: [-0.55, 0, 0],
            RightArm: [-1.55, 0, -0.55],
            RightForeArm: [-0.55, 0, 0],
          },
        },
        {
          time: 1.6,
          hipsOffsetY: 0,
          bones: {
            Hips: [0, 0.22, 0.07],
            Spine01: [0.04, -0.14, -0.06],
            Head: [-0.04, -0.08, 0.06],
            LeftArm: [-1.35, -0.15, 0.45],
            LeftForeArm: [-0.75, 0, 0],
            RightArm: [-0.95, 0.2, -0.35],
            RightForeArm: [-0.95, 0, 0],
            LeftUpLeg: [-0.24, 0, 0.05],
            LeftLeg: [0.36, 0, 0],
            RightUpLeg: [0.08, 0, -0.04],
          },
        },
      ],
      rest,
    );
  }

  // ROMANTIC DANCE: graceful ballroom waltz hold
  map['romantic-dance'] = buildClipFromPoses(
    'romantic-dance',
    2.4,
    role === 'girlfriend'
      ? [
          {
            time: 0,
            hipsOffsetY: 0,
            bones: {
              Hips: [0, 0.14, 0.05],
              Spine01: [-0.05, -0.08, -0.05],
              Head: [-0.1, 0.06, 0.04],
              LeftArm: [-1.25, -0.25, 0.28],
              LeftForeArm: [-0.65, 0, 0],
              RightArm: [-1.05, 0.12, -0.45],
              RightForeArm: [-0.45, 0, 0],
              LeftUpLeg: [-0.16, 0, 0.04],
              LeftLeg: [0.24, 0, 0],
            },
          },
          {
            time: 1.2,
            hipsOffsetY: 0.035,
            bones: {
              Hips: [0, -0.14, -0.05],
              Spine01: [-0.05, 0.08, 0.05],
              Head: [-0.1, -0.06, -0.04],
              LeftArm: [-1.28, -0.22, 0.3],
              LeftForeArm: [-0.6, 0, 0],
              RightArm: [-1.08, 0.1, -0.48],
              RightForeArm: [-0.42, 0, 0],
              RightUpLeg: [-0.16, 0, -0.04],
              RightLeg: [0.24, 0, 0],
            },
          },
          {
            time: 2.4,
            hipsOffsetY: 0,
            bones: {
              Hips: [0, 0.14, 0.05],
              Spine01: [-0.05, -0.08, -0.05],
              Head: [-0.1, 0.06, 0.04],
              LeftArm: [-1.25, -0.25, 0.28],
              LeftForeArm: [-0.65, 0, 0],
              RightArm: [-1.05, 0.12, -0.45],
              RightForeArm: [-0.45, 0, 0],
              LeftUpLeg: [-0.16, 0, 0.04],
              LeftLeg: [0.24, 0, 0],
            },
          },
        ]
      : [
          {
            time: 0,
            hipsOffsetY: 0,
            bones: {
              Hips: [0, -0.14, -0.04],
              Spine01: [0.03, 0.08, 0.04],
              Head: [0.06, -0.05, -0.03],
              LeftArm: [-1.05, -0.12, 0.45],
              LeftForeArm: [-0.45, 0, 0],
              RightArm: [-0.95, 0.38, -0.18],
              RightForeArm: [-0.72, 0, 0],
              RightUpLeg: [-0.15, 0, -0.04],
              RightLeg: [0.22, 0, 0],
            },
          },
          {
            time: 1.2,
            hipsOffsetY: 0.035,
            bones: {
              Hips: [0, 0.14, 0.04],
              Spine01: [0.03, -0.08, -0.04],
              Head: [0.06, 0.05, 0.03],
              LeftArm: [-1.08, -0.1, 0.48],
              LeftForeArm: [-0.42, 0, 0],
              RightArm: [-0.98, 0.36, -0.2],
              RightForeArm: [-0.7, 0, 0],
              LeftUpLeg: [-0.15, 0, 0.04],
              LeftLeg: [0.22, 0, 0],
            },
          },
          {
            time: 2.4,
            hipsOffsetY: 0,
            bones: {
              Hips: [0, -0.14, -0.04],
              Spine01: [0.03, 0.08, 0.04],
              Head: [0.06, -0.05, -0.03],
              LeftArm: [-1.05, -0.12, 0.45],
              LeftForeArm: [-0.45, 0, 0],
              RightArm: [-0.95, 0.38, -0.18],
              RightForeArm: [-0.72, 0, 0],
              RightUpLeg: [-0.15, 0, -0.04],
              RightLeg: [0.22, 0, 0],
            },
          },
        ],
    rest,
  );

  // SOLO KISS EMOTE: Blowing a sweet kiss forward
  if (!map.kiss) {
    map.kiss = buildClipFromPoses(
      'kiss',
      2.2,
      [
        {
          time: 0,
          hipsOffsetY: 0,
          bones: {
            ...RELAXED_ARMS,
            Head: [-0.04, 0, 0.05],
          },
        },
        {
          time: 0.65,
          hipsOffsetY: 0.015,
          bones: {
            LeftArm: [0.06, 0, -0.34],
            LeftForeArm: [-0.24, 0, 0],
            RightArm: [-1.35, 0.45, 0.05],
            RightForeArm: [-1.45, 0, 0],
            Spine01: [-0.03, 0, -0.03],
            Head: [-0.08, 0.06, 0.08],
          },
        },
        {
          time: 1.35,
          hipsOffsetY: 0.02,
          bones: {
            LeftArm: [0.08, 0, -0.38],
            LeftForeArm: [-0.2, 0, 0],
            RightArm: [-1.15, -0.08, -0.32],
            RightForeArm: [-0.28, 0, 0],
            Spine01: [0.05, 0, 0],
            Head: [-0.05, 0, -0.04],
          },
        },
        {
          time: 2.2,
          hipsOffsetY: 0,
          bones: {
            ...RELAXED_ARMS,
            Head: [-0.04, 0, 0.05],
          },
        },
      ],
      rest,
    );
  }

  // ROMANTIC KISS (Real Calibrated Mistletoe Kiss — lips meet seamlessly)
  map['romantic-kiss'] = buildClipFromPoses(
    'romantic-kiss',
    3.0,
    role === 'girlfriend'
      ? [
          {
            time: 0,
            hipsOffsetY: 0.06,
            hipsOffsetZ: 0.075,
            bones: {
              Spine02: [0.1, 0, 0],
              Spine01: [0.14, 0, 0],
              Head: [-0.14, 0.08, 0.11],
              LeftArm: [-1.62, -0.35, 0.14],
              LeftForeArm: [-0.95, 0, 0],
              RightArm: [-1.62, 0.35, -0.14],
              RightForeArm: [-0.95, 0, 0],
              LeftFoot: [0.26, 0, 0],
              RightFoot: [0.26, 0, 0],
            },
          },
          {
            time: 1.5,
            hipsOffsetY: 0.068,
            hipsOffsetZ: 0.082,
            bones: {
              Spine02: [0.11, 0, 0],
              Spine01: [0.15, 0, 0],
              Head: [-0.15, 0.09, 0.12],
              LeftArm: [-1.65, -0.36, 0.12],
              LeftForeArm: [-1.0, 0, 0],
              RightArm: [-1.65, 0.36, -0.12],
              RightForeArm: [-1.0, 0, 0],
              LeftFoot: [0.28, 0, 0],
              RightFoot: [0.28, 0, 0],
            },
          },
          {
            time: 3.0,
            hipsOffsetY: 0.06,
            hipsOffsetZ: 0.075,
            bones: {
              Spine02: [0.1, 0, 0],
              Spine01: [0.14, 0, 0],
              Head: [-0.14, 0.08, 0.11],
              LeftArm: [-1.62, -0.35, 0.14],
              LeftForeArm: [-0.95, 0, 0],
              RightArm: [-1.62, 0.35, -0.14],
              RightForeArm: [-0.95, 0, 0],
              LeftFoot: [0.26, 0, 0],
              RightFoot: [0.26, 0, 0],
            },
          },
        ]
      : [
          {
            time: 0,
            hipsOffsetY: -0.025,
            hipsOffsetZ: 0.075,
            bones: {
              Spine02: [0.12, 0, 0],
              Spine01: [0.16, 0, 0],
              Head: [0.18, -0.08, -0.11],
              LeftArm: [-1.05, -0.46, 0.12],
              LeftForeArm: [-0.88, 0, 0],
              RightArm: [-1.05, 0.46, -0.12],
              RightForeArm: [-0.88, 0, 0],
            },
          },
          {
            time: 1.5,
            hipsOffsetY: -0.022,
            hipsOffsetZ: 0.082,
            bones: {
              Spine02: [0.13, 0, 0],
              Spine01: [0.17, 0, 0],
              Head: [0.19, -0.09, -0.12],
              LeftArm: [-1.08, -0.48, 0.1],
              LeftForeArm: [-0.92, 0, 0],
              RightArm: [-1.08, 0.48, -0.1],
              RightForeArm: [-0.92, 0, 0],
            },
          },
          {
            time: 3.0,
            hipsOffsetY: -0.025,
            hipsOffsetZ: 0.075,
            bones: {
              Spine02: [0.12, 0, 0],
              Spine01: [0.16, 0, 0],
              Head: [0.18, -0.08, -0.11],
              LeftArm: [-1.05, -0.46, 0.12],
              LeftForeArm: [-0.88, 0, 0],
              RightArm: [-1.05, 0.46, -0.12],
              RightForeArm: [-0.88, 0, 0],
            },
          },
        ],
    rest,
  );

  // ROMANTIC EMBRACE (Stargazing side by side)
  map['romantic-embrace'] = buildClipFromPoses(
    'romantic-embrace',
    3.2,
    role === 'girlfriend'
      ? [
          {
            time: 0,
            hipsOffsetY: 0,
            bones: {
              Spine01: [-0.04, 0, -0.06],
              Head: [-0.26, 0.14, 0.08],
              LeftArm: [0.18, 0.25, -0.22],
              LeftForeArm: [-0.35, 0, 0],
              RightArm: [-0.75, 0.35, -0.12],
              RightForeArm: [-0.65, 0, 0],
            },
          },
          {
            time: 1.6,
            hipsOffsetY: 0.01,
            bones: {
              Spine01: [-0.05, 0, -0.08],
              Head: [-0.3, 0.16, 0.1],
              LeftArm: [0.18, 0.25, -0.22],
              LeftForeArm: [-0.35, 0, 0],
              RightArm: [-0.78, 0.38, -0.12],
              RightForeArm: [-0.68, 0, 0],
            },
          },
          {
            time: 3.2,
            hipsOffsetY: 0,
            bones: {
              Spine01: [-0.04, 0, -0.06],
              Head: [-0.26, 0.14, 0.08],
              LeftArm: [0.18, 0.25, -0.22],
              LeftForeArm: [-0.35, 0, 0],
              RightArm: [-0.75, 0.35, -0.12],
              RightForeArm: [-0.65, 0, 0],
            },
          },
        ]
      : [
          {
            time: 0,
            hipsOffsetY: 0,
            bones: {
              Spine01: [-0.04, 0, 0.05],
              Head: [-0.24, -0.14, -0.06],
              LeftArm: [-0.68, -0.36, 0.14],
              LeftForeArm: [-0.55, 0, 0],
              RightArm: [0.06, 0, 0.3],
              RightForeArm: [-0.22, 0, 0],
            },
          },
          {
            time: 1.6,
            hipsOffsetY: 0.01,
            bones: {
              Spine01: [-0.05, 0, 0.07],
              Head: [-0.28, -0.16, -0.08],
              LeftArm: [-0.72, -0.38, 0.12],
              LeftForeArm: [-0.58, 0, 0],
              RightArm: [0.06, 0, 0.3],
              RightForeArm: [-0.22, 0, 0],
            },
          },
          {
            time: 3.2,
            hipsOffsetY: 0,
            bones: {
              Spine01: [-0.04, 0, 0.05],
              Head: [-0.24, -0.14, -0.06],
              LeftArm: [-0.68, -0.36, 0.14],
              LeftForeArm: [-0.55, 0, 0],
              RightArm: [0.06, 0, 0.3],
              RightForeArm: [-0.22, 0, 0],
            },
          },
        ],
    rest,
  );

  // TWIRL: Graceful figure-skating spin
  map.twirl = buildClipFromPoses(
    'twirl',
    1.2,
    [
      {
        time: 0,
        hipsOffsetY: 0.02,
        bones: {
          Hips: [0, 0, 0],
          Spine01: [-0.04, 0, 0],
          Head: [-0.06, 0, 0],
          LeftArm: [-0.85, 0, 0.95],
          LeftForeArm: [-0.35, 0, 0],
          RightArm: [-0.85, 0, -0.95],
          RightForeArm: [-0.35, 0, 0],
          LeftUpLeg: [-0.22, 0, 0.12],
          LeftLeg: [0.55, 0, 0],
        },
      },
      {
        time: 0.3,
        hipsOffsetY: 0.05,
        bones: {
          Hips: [0, Math.PI * 0.5, 0],
          Spine01: [-0.04, 0, 0],
          Head: [-0.06, 0, 0],
          LeftArm: [-0.9, 0, 1.0],
          LeftForeArm: [-0.3, 0, 0],
          RightArm: [-0.9, 0, -1.0],
          RightForeArm: [-0.3, 0, 0],
          LeftUpLeg: [-0.22, 0, 0.12],
          LeftLeg: [0.55, 0, 0],
        },
      },
      {
        time: 0.6,
        hipsOffsetY: 0.02,
        bones: {
          Hips: [0, Math.PI, 0],
          Spine01: [-0.04, 0, 0],
          Head: [-0.06, 0, 0],
          LeftArm: [-0.85, 0, 0.95],
          LeftForeArm: [-0.35, 0, 0],
          RightArm: [-0.85, 0, -0.95],
          RightForeArm: [-0.35, 0, 0],
          LeftUpLeg: [-0.22, 0, 0.12],
          LeftLeg: [0.55, 0, 0],
        },
      },
      {
        time: 0.9,
        hipsOffsetY: 0.05,
        bones: {
          Hips: [0, Math.PI * 1.5, 0],
          Spine01: [-0.04, 0, 0],
          Head: [-0.06, 0, 0],
          LeftArm: [-0.9, 0, 1.0],
          LeftForeArm: [-0.3, 0, 0],
          RightArm: [-0.9, 0, -1.0],
          RightForeArm: [-0.3, 0, 0],
          LeftUpLeg: [-0.22, 0, 0.12],
          LeftLeg: [0.55, 0, 0],
        },
      },
      {
        time: 1.2,
        hipsOffsetY: 0.02,
        bones: {
          Hips: [0, Math.PI * 2, 0],
          Spine01: [-0.04, 0, 0],
          Head: [-0.06, 0, 0],
          LeftArm: [-0.85, 0, 0.95],
          LeftForeArm: [-0.35, 0, 0],
          RightArm: [-0.85, 0, -0.95],
          RightForeArm: [-0.35, 0, 0],
          LeftUpLeg: [-0.22, 0, 0.12],
          LeftLeg: [0.55, 0, 0],
        },
      },
    ],
    rest,
  );

  // WAVE: Cheerful greeting wave
  map.wave = buildClipFromPoses(
    'wave',
    1.2,
    [
      {
        time: 0,
        hipsOffsetY: 0,
        bones: {
          LeftArm: [0.06, 0, -0.34],
          LeftForeArm: [-0.2, 0, 0],
          RightArm: [-2.25, 0, -0.45],
          RightForeArm: [-0.35, 0, -0.25],
          Head: [-0.05, 0, 0.06],
        },
      },
      {
        time: 0.6,
        hipsOffsetY: 0.015,
        bones: {
          LeftArm: [0.06, 0, -0.34],
          LeftForeArm: [-0.2, 0, 0],
          RightArm: [-2.25, 0, -0.45],
          RightForeArm: [-0.35, 0, 0.35],
          Head: [-0.05, 0, -0.04],
        },
      },
      {
        time: 1.2,
        hipsOffsetY: 0,
        bones: {
          LeftArm: [0.06, 0, -0.34],
          LeftForeArm: [-0.2, 0, 0],
          RightArm: [-2.25, 0, -0.45],
          RightForeArm: [-0.35, 0, -0.25],
          Head: [-0.05, 0, 0.06],
        },
      },
    ],
    rest,
  );

  // SLEIGH RIDE: Seated inside Santa's sleigh waving at the stars
  map['sleigh-ride'] = buildClipFromPoses(
    'sleigh-ride',
    1.6,
    [
      {
        time: 0,
        hipsOffsetY: -0.26,
        bones: {
          Spine01: [-0.06, 0, 0],
          Head: [-0.1, 0, 0.04],
          LeftUpLeg: [-1.35, 0, 0.05],
          LeftLeg: [1.35, 0, 0],
          RightUpLeg: [-1.35, 0, -0.05],
          RightLeg: [1.35, 0, 0],
          LeftArm: [-0.65, 0, 0.15],
          LeftForeArm: [-0.65, 0, 0],
          RightArm: [-1.95, 0, -0.45],
          RightForeArm: [-0.3, 0, -0.22],
        },
      },
      {
        time: 0.8,
        hipsOffsetY: -0.25,
        bones: {
          Spine01: [-0.04, 0, 0],
          Head: [-0.14, 0.08, -0.04],
          LeftUpLeg: [-1.35, 0, 0.05],
          LeftLeg: [1.35, 0, 0],
          RightUpLeg: [-1.35, 0, -0.05],
          RightLeg: [1.35, 0, 0],
          LeftArm: [-0.65, 0, 0.15],
          LeftForeArm: [-0.65, 0, 0],
          RightArm: [-1.95, 0, -0.45],
          RightForeArm: [-0.3, 0, 0.28],
        },
      },
      {
        time: 1.6,
        hipsOffsetY: -0.26,
        bones: {
          Spine01: [-0.06, 0, 0],
          Head: [-0.1, 0, 0.04],
          LeftUpLeg: [-1.35, 0, 0.05],
          LeftLeg: [1.35, 0, 0],
          RightUpLeg: [-1.35, 0, -0.05],
          RightLeg: [1.35, 0, 0],
          LeftArm: [-0.65, 0, 0.15],
          LeftForeArm: [-0.65, 0, 0],
          RightArm: [-1.95, 0, -0.45],
          RightForeArm: [-0.3, 0, -0.22],
        },
      },
    ],
    rest,
  );

  // CARRYING GIFT: Santa holding the glowing gift box gently in both hands
  map['carrying-gift'] = buildClipFromPoses(
    'carrying-gift',
    2.6,
    [
      {
        time: 0,
        hipsOffsetY: 0,
        bones: {
          Spine01: [0.02, 0, 0],
          Head: [0.04, 0, 0],
          LeftArm: [-0.9, -0.28, 0.05],
          LeftForeArm: [-0.75, 0, 0],
          RightArm: [-0.9, 0.28, -0.05],
          RightForeArm: [-0.75, 0, 0],
        },
      },
      {
        time: 1.3,
        hipsOffsetY: 0.015,
        bones: {
          Spine01: [0.04, 0, 0],
          Head: [0.01, 0.04, 0],
          LeftArm: [-0.94, -0.28, 0.05],
          LeftForeArm: [-0.78, 0, 0],
          RightArm: [-0.94, 0.28, -0.05],
          RightForeArm: [-0.78, 0, 0],
        },
      },
      {
        time: 2.6,
        hipsOffsetY: 0,
        bones: {
          Spine01: [0.02, 0, 0],
          Head: [0.04, 0, 0],
          LeftArm: [-0.9, -0.28, 0.05],
          LeftForeArm: [-0.75, 0, 0],
          RightArm: [-0.9, 0.28, -0.05],
          RightForeArm: [-0.75, 0, 0],
        },
      },
    ],
    rest,
  );

  // ROMANTIC DIP: Classic ballroom dip with Santa supporting Priiiii
  map['romantic-dip'] = buildClipFromPoses(
    'romantic-dip',
    3.0,
    role === 'girlfriend'
      ? [
          {
            time: 0,
            hipsOffsetY: -0.04,
            hipsOffsetZ: 0.02,
            bones: {
              Spine01: [-0.28, 0.08, -0.08],
              Spine02: [-0.22, 0.06, -0.04],
              Head: [-0.14, 0.12, 0.1],
              LeftArm: [-1.42, -0.32, 0.18],
              LeftForeArm: [-0.75, 0, 0],
              RightArm: [-0.62, 0.25, -0.82],
              RightForeArm: [-0.28, 0, 0],
              LeftUpLeg: [-0.36, 0, 0.08],
              LeftLeg: [0.55, 0, 0],
            },
          },
          {
            time: 1.5,
            hipsOffsetY: -0.08,
            hipsOffsetZ: 0.04,
            bones: {
              Spine01: [-0.38, 0.1, -0.1],
              Spine02: [-0.28, 0.08, -0.06],
              Head: [-0.2, 0.15, 0.14],
              LeftArm: [-1.48, -0.35, 0.18],
              LeftForeArm: [-0.78, 0, 0],
              RightArm: [-0.68, 0.28, -0.92],
              RightForeArm: [-0.22, 0, 0],
              LeftUpLeg: [-0.46, 0, 0.1],
              LeftLeg: [0.72, 0, 0],
            },
          },
          {
            time: 3.0,
            hipsOffsetY: -0.04,
            hipsOffsetZ: 0.02,
            bones: {
              Spine01: [-0.28, 0.08, -0.08],
              Spine02: [-0.22, 0.06, -0.04],
              Head: [-0.14, 0.12, 0.1],
              LeftArm: [-1.42, -0.32, 0.18],
              LeftForeArm: [-0.75, 0, 0],
              RightArm: [-0.62, 0.25, -0.82],
              RightForeArm: [-0.28, 0, 0],
              LeftUpLeg: [-0.36, 0, 0.08],
              LeftLeg: [0.55, 0, 0],
            },
          },
        ]
      : [
          {
            time: 0,
            hipsOffsetY: -0.03,
            hipsOffsetZ: 0.04,
            bones: {
              Spine01: [0.28, 0, 0.04],
              Spine02: [0.14, 0, 0],
              Head: [0.18, -0.06, -0.05],
              LeftArm: [-1.22, -0.25, 0.15],
              LeftForeArm: [-0.7, 0, 0],
              RightArm: [-1.02, 0.38, -0.22],
              RightForeArm: [-0.75, 0, 0],
              LeftUpLeg: [-0.25, 0, 0.08],
              LeftLeg: [0.45, 0, 0],
            },
          },
          {
            time: 1.5,
            hipsOffsetY: -0.06,
            hipsOffsetZ: 0.06,
            bones: {
              Spine01: [0.36, 0, 0.06],
              Spine02: [0.18, 0, 0],
              Head: [0.24, -0.08, -0.08],
              LeftArm: [-1.28, -0.28, 0.15],
              LeftForeArm: [-0.76, 0, 0],
              RightArm: [-1.08, 0.42, -0.2],
              RightForeArm: [-0.82, 0, 0],
              LeftUpLeg: [-0.32, 0, 0.1],
              LeftLeg: [0.58, 0, 0],
            },
          },
          {
            time: 3.0,
            hipsOffsetY: -0.03,
            hipsOffsetZ: 0.04,
            bones: {
              Spine01: [0.28, 0, 0.04],
              Spine02: [0.14, 0, 0],
              Head: [0.18, -0.06, -0.05],
              LeftArm: [-1.22, -0.25, 0.15],
              LeftForeArm: [-0.7, 0, 0],
              RightArm: [-1.02, 0.38, -0.22],
              RightForeArm: [-0.75, 0, 0],
              LeftUpLeg: [-0.25, 0, 0.08],
              LeftLeg: [0.45, 0, 0],
            },
          },
        ],
    rest,
  );

  // COMIC PUNCH RECOIL: Knocked back slightly clutching cheek after the angry carnival kid punch
  map.recoil = buildClipFromPoses(
    'recoil',
    0.9,
    [
      {
        time: 0,
        hipsOffsetY: 0,
        hipsOffsetZ: 0,
        bones: { ...RELAXED_ARMS },
      },
      {
        time: 0.18,
        hipsOffsetY: -0.04,
        hipsOffsetZ: -0.08,
        bones: {
          Hips: [0, 0.14, -0.08],
          Spine01: [-0.28, -0.2, 0.12],
          Head: [-0.38, -0.45, 0.3],
          LeftArm: [-0.65, 0, 0.65],
          LeftForeArm: [-0.45, 0, 0],
          RightArm: [-1.4, 0.45, -0.1],
          RightForeArm: [-1.45, 0, 0],
        },
      },
      {
        time: 0.55,
        hipsOffsetY: -0.02,
        hipsOffsetZ: -0.05,
        bones: {
          Hips: [0, 0.08, -0.04],
          Spine01: [-0.14, -0.1, 0.06],
          Head: [-0.22, -0.28, 0.18],
          LeftArm: [0.06, 0, -0.34],
          LeftForeArm: [-0.25, 0, 0],
          RightArm: [-1.35, 0.48, -0.05],
          RightForeArm: [-1.52, 0, 0],
        },
      },
      {
        time: 0.9,
        hipsOffsetY: 0,
        hipsOffsetZ: 0,
        bones: { ...RELAXED_ARMS },
      },
    ],
    rest,
  );

  // SNOWBALL THROW: Snappy windup & release toward the carnival bell booth
  map.throw = buildClipFromPoses(
    'throw',
    0.55,
    [
      {
        time: 0,
        hipsOffsetY: 0,
        bones: { ...RELAXED_ARMS },
      },
      {
        time: 0.16,
        hipsOffsetY: -0.02,
        bones: {
          Spine01: [-0.12, -0.32, 0],
          Head: [0, 0.25, 0],
          LeftArm: [-0.85, 0.25, 0.2],
          RightArm: [0.65, 0, 0.45],
          RightForeArm: [-0.95, 0, 0],
        },
      },
      {
        time: 0.34,
        hipsOffsetY: 0.02,
        bones: {
          Spine01: [0.22, 0.34, 0],
          Head: [-0.06, -0.2, 0],
          LeftArm: [0.2, 0, -0.35],
          RightArm: [-1.95, 0.22, -0.12],
          RightForeArm: [-0.22, 0, 0],
        },
      },
      {
        time: 0.55,
        hipsOffsetY: 0,
        bones: { ...RELAXED_ARMS },
      },
    ],
    rest,
  );

  clipCache.set(role, map);
  return map;
}
