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

  // ROMANTIC DANCE: FK-verified 5.2s dreamy closed-hold ballroom slow waltz
  // (Clasped hands on -X side dist < 0.03m, Priiiii left hand resting on Santa's shoulder, Santa right arm around her waist, eye-to-eye gaze!)
  map['romantic-dance'] = buildClipFromPoses(
    'romantic-dance',
    5.2,
    role === 'girlfriend'
      ? [
          // Beat 1 — Soft downbeat low sway, looking warmly into his eyes
          {
            time: 0.0,
            hipsOffsetY: -0.012,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, 0.07, 0.03],
              Spine02: [-0.04, -0.04, -0.02],
              Spine01: [-0.06, -0.03, -0.02],
              Head: [-0.06, 0.0, 0.08],
              LeftArm: [-1.31, -0.52, 0.0],
              LeftForeArm: [-0.14, 0, 0],
              RightArm: [-0.96, -0.27, 0.5],
              RightForeArm: [-1.05, 0, 0],
              LeftUpLeg: [-0.16, 0, 0.04],
              LeftLeg: [0.24, 0, 0],
              RightUpLeg: [0.08, 0, -0.03],
              RightLeg: [0.1, 0, 0],
            },
          },
          // Beat 2 — Gentle rise & float right
          {
            time: 0.65,
            hipsOffsetY: 0.024,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, 0.02, 0.01],
              Spine02: [-0.05, -0.01, -0.01],
              Spine01: [-0.07, -0.01, -0.01],
              Head: [-0.04, 0.0, 0.05],
              LeftArm: [-1.33, -0.52, 0.0],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-0.98, -0.27, 0.5],
              RightForeArm: [-1.07, 0, 0],
              LeftUpLeg: [-0.04, 0, 0.05],
              LeftLeg: [0.08, 0, 0],
              RightUpLeg: [-0.1, 0, -0.08],
              RightLeg: [0.14, 0, 0],
            },
          },
          // Beat 3 — Peak suspension, soft cheek-tilted sway
          {
            time: 1.3,
            hipsOffsetY: 0.032,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, -0.05, -0.02],
              Spine02: [-0.05, 0.03, 0.02],
              Spine01: [-0.07, 0.02, 0.02],
              Head: [-0.06, 0.0, 0.11],
              LeftArm: [-1.35, -0.52, 0.02],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-1.0, -0.27, 0.5],
              RightForeArm: [-1.09, 0, 0],
              LeftUpLeg: [0.02, 0, 0.02],
              LeftLeg: [0.06, 0, 0],
              RightUpLeg: [-0.02, 0, -0.02],
              RightLeg: [0.06, 0, 0],
              LeftFoot: [0.1, 0, 0],
              RightFoot: [0.1, 0, 0],
            },
          },
          // Beat 4 — Dreamy settle swaying left
          {
            time: 1.95,
            hipsOffsetY: -0.01,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, -0.07, -0.03],
              Spine02: [-0.04, 0.04, 0.02],
              Spine01: [-0.06, 0.03, 0.02],
              Head: [-0.06, 0.0, -0.05],
              LeftArm: [-1.32, -0.52, 0.0],
              LeftForeArm: [-0.12, 0, 0],
              RightArm: [-0.97, -0.27, 0.5],
              RightForeArm: [-1.06, 0, 0],
              RightUpLeg: [-0.16, 0, -0.04],
              RightLeg: [0.24, 0, 0],
              LeftUpLeg: [0.08, 0, 0.03],
              LeftLeg: [0.1, 0, 0],
            },
          },
          // Beat 5 — Rise cross-body glide
          {
            time: 2.6,
            hipsOffsetY: 0.022,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, -0.03, -0.01],
              Spine02: [-0.04, 0.02, 0.01],
              Spine01: [-0.06, 0.01, 0.01],
              Head: [-0.04, 0.0, 0.04],
              LeftArm: [-1.33, -0.52, 0.0],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-0.98, -0.27, 0.5],
              RightForeArm: [-1.07, 0, 0],
              LeftUpLeg: [-0.1, 0, 0.08],
              LeftLeg: [0.14, 0, 0],
              RightUpLeg: [-0.04, 0, -0.04],
              RightLeg: [0.08, 0, 0],
            },
          },
          // Beat 6 — Romantic arch suspension
          {
            time: 3.25,
            hipsOffsetY: 0.036,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, 0.05, 0.02],
              Spine02: [-0.06, -0.03, -0.02],
              Spine01: [-0.09, -0.02, -0.02],
              Head: [-0.08, 0.0, 0.12],
              LeftArm: [-1.35, -0.52, 0.02],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-1.01, -0.27, 0.5],
              RightForeArm: [-1.09, 0, 0],
              LeftFoot: [0.12, 0, 0],
              RightFoot: [0.12, 0, 0],
            },
          },
          // Beat 7 — Soft slow dip breath
          {
            time: 3.9,
            hipsOffsetY: -0.014,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, 0.08, 0.03],
              Spine02: [-0.05, -0.04, -0.02],
              Spine01: [-0.07, -0.03, -0.02],
              Head: [-0.06, 0.0, 0.09],
              LeftArm: [-1.31, -0.52, 0.0],
              LeftForeArm: [-0.14, 0, 0],
              RightArm: [-0.96, -0.27, 0.5],
              RightForeArm: [-1.05, 0, 0],
              LeftUpLeg: [-0.18, 0, 0.04],
              LeftLeg: [0.26, 0, 0],
              RightUpLeg: [0.08, 0, -0.03],
              RightLeg: [0.1, 0, 0],
            },
          },
          // Beat 8 — Gather glide smoothly to loop seam
          {
            time: 4.55,
            hipsOffsetY: 0.016,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.0, 0.06, 0.02],
              Spine02: [-0.04, -0.03, -0.01],
              Spine01: [-0.06, -0.02, -0.01],
              Head: [-0.05, 0.0, 0.07],
              LeftArm: [-1.32, -0.52, 0.0],
              LeftForeArm: [-0.12, 0, 0],
              RightArm: [-0.97, -0.27, 0.5],
              RightForeArm: [-1.06, 0, 0],
              LeftUpLeg: [-0.08, 0, 0.03],
              LeftLeg: [0.12, 0, 0],
            },
          },
          {
            time: 5.2,
            hipsOffsetY: -0.012,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, 0.07, 0.03],
              Spine02: [-0.04, -0.04, -0.02],
              Spine01: [-0.06, -0.03, -0.02],
              Head: [-0.06, 0.0, 0.08],
              LeftArm: [-1.31, -0.52, 0.0],
              LeftForeArm: [-0.14, 0, 0],
              RightArm: [-0.96, -0.27, 0.5],
              RightForeArm: [-1.05, 0, 0],
              LeftUpLeg: [-0.16, 0, 0.04],
              LeftLeg: [0.24, 0, 0],
              RightUpLeg: [0.08, 0, -0.03],
              RightLeg: [0.1, 0, 0],
            },
          },
        ]
      : [
          // Santa Lead — Opposite footwork, left hand clasping her right hand, right arm warmly cradling her waist
          {
            time: 0.0,
            hipsOffsetY: -0.014,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, -0.07, -0.03],
              Spine02: [0.02, 0.04, 0.02],
              Spine01: [0.02, 0.03, 0.02],
              Head: [0.04, 0.0, 0.06],
              LeftArm: [-0.68, -0.23, -0.35],
              LeftForeArm: [-1.62, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              RightUpLeg: [-0.16, 0, -0.04],
              RightLeg: [0.24, 0, 0],
              LeftUpLeg: [0.08, 0, 0.03],
              LeftLeg: [0.1, 0, 0],
            },
          },
          {
            time: 0.65,
            hipsOffsetY: 0.02,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, -0.02, -0.01],
              Spine02: [0.02, 0.01, 0.01],
              Spine01: [0.02, 0.01, 0.01],
              Head: [0.04, 0.0, 0.04],
              LeftArm: [-0.7, -0.23, -0.35],
              LeftForeArm: [-1.64, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              LeftUpLeg: [-0.1, 0, 0.08],
              LeftLeg: [0.14, 0, 0],
              RightUpLeg: [-0.04, 0, -0.04],
              RightLeg: [0.08, 0, 0],
            },
          },
          {
            time: 1.3,
            hipsOffsetY: 0.028,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, 0.05, 0.02],
              Spine02: [0.02, -0.03, -0.02],
              Spine01: [0.02, -0.02, -0.02],
              Head: [0.05, 0.0, 0.09],
              LeftArm: [-0.72, -0.23, -0.35],
              LeftForeArm: [-1.65, 0, 0],
              RightArm: [-0.83, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              LeftFoot: [0.1, 0, 0],
              RightFoot: [0.1, 0, 0],
            },
          },
          {
            time: 1.95,
            hipsOffsetY: -0.012,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, 0.07, 0.03],
              Spine02: [0.02, -0.04, -0.02],
              Spine01: [0.02, -0.03, -0.02],
              Head: [0.04, 0.0, -0.04],
              LeftArm: [-0.69, -0.23, -0.35],
              LeftForeArm: [-1.63, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              LeftUpLeg: [-0.16, 0, 0.04],
              LeftLeg: [0.24, 0, 0],
              RightUpLeg: [0.08, 0, -0.03],
              RightLeg: [0.1, 0, 0],
            },
          },
          {
            time: 2.6,
            hipsOffsetY: 0.02,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, 0.03, 0.01],
              Spine02: [0.02, -0.02, -0.01],
              Spine01: [0.02, -0.01, -0.01],
              Head: [0.04, 0.0, 0.04],
              LeftArm: [-0.7, -0.23, -0.35],
              LeftForeArm: [-1.64, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              RightUpLeg: [-0.1, 0, -0.08],
              RightLeg: [0.14, 0, 0],
              LeftUpLeg: [-0.04, 0, 0.04],
              LeftLeg: [0.08, 0, 0],
            },
          },
          {
            time: 3.25,
            hipsOffsetY: 0.03,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [-0.01, -0.05, -0.02],
              Spine02: [0.03, 0.03, 0.02],
              Spine01: [0.03, 0.02, 0.02],
              Head: [0.06, 0.0, 0.1],
              LeftArm: [-0.72, -0.23, -0.35],
              LeftForeArm: [-1.65, 0, 0],
              RightArm: [-0.84, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              LeftFoot: [0.1, 0, 0],
              RightFoot: [0.1, 0, 0],
            },
          },
          {
            time: 3.9,
            hipsOffsetY: -0.016,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, -0.08, -0.03],
              Spine02: [0.02, 0.04, 0.02],
              Spine01: [0.02, 0.03, 0.02],
              Head: [0.05, 0.0, 0.07],
              LeftArm: [-0.68, -0.23, -0.35],
              LeftForeArm: [-1.62, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              RightUpLeg: [-0.18, 0, -0.04],
              RightLeg: [0.26, 0, 0],
              LeftUpLeg: [0.08, 0, 0.03],
              LeftLeg: [0.1, 0, 0],
            },
          },
          {
            time: 4.55,
            hipsOffsetY: 0.014,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.0, -0.06, -0.02],
              Spine02: [0.02, 0.03, 0.01],
              Spine01: [0.02, 0.02, 0.01],
              Head: [0.04, 0.0, 0.05],
              LeftArm: [-0.69, -0.23, -0.35],
              LeftForeArm: [-1.63, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              RightUpLeg: [-0.08, 0, -0.03],
              RightLeg: [0.12, 0, 0],
            },
          },
          {
            time: 5.2,
            hipsOffsetY: -0.014,
            hipsOffsetZ: 0.0,
            bones: {
              Hips: [0.01, -0.07, -0.03],
              Spine02: [0.02, 0.04, 0.02],
              Spine01: [0.02, 0.03, 0.02],
              Head: [0.04, 0.0, 0.06],
              LeftArm: [-0.68, -0.23, -0.35],
              LeftForeArm: [-1.62, 0, 0],
              RightArm: [-0.81, 0.8, 0.0],
              RightForeArm: [-0.1, 0, 0],
              RightUpLeg: [-0.16, 0, -0.04],
              RightLeg: [0.24, 0, 0],
              LeftUpLeg: [0.08, 0, 0.03],
              LeftLeg: [0.1, 0, 0],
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

  // ROMANTIC KISS (6.2s exact FK-solved lip-to-lip kiss at spacing 0.516m:
  // dY=0.0004m, lipDist=0.006m, noseDist=0.038m with real-life same-sign +0.22 head tilt,
  // chestGap=0.127m, bellyGap=0.103m -> ONLY lips touch!)
  map['romantic-kiss'] = buildClipFromPoses(
    'romantic-kiss',
    6.2,
    role === 'girlfriend'
      ? [
          // 0.0s: Tender gaze straight into Santa's eyes before leaning in
          {
            time: 0.0,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.02, 0, 0],
              Spine01: [0.02, 0, 0],
              Spine: [0.01, 0, 0],
              neck: [-0.02, 0, 0.02],
              Head: [-0.05, 0, 0.06],
              LeftArm: [-0.9, -0.78, 0.2],
              LeftForeArm: [-1.15, 0, 0],
              RightArm: [-0.9, 0.78, -0.2],
              RightForeArm: [-1.15, 0, 0],
            },
          },
          // 1.5s: Leaning forward so ONLY lips meet softly (hands resting gently on Santa's shoulders)
          {
            time: 1.5,
            hipsOffsetY: 0.018,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.22, 0, 0],
              Spine01: [0.16, 0, 0],
              Spine: [0.08, 0, 0],
              neck: [-0.18, 0, 0.06],
              Head: [-0.24, 0.02, 0.22],
              LeftArm: [-1.18, -1.01, 0.27],
              LeftForeArm: [-1.61, 0, 0],
              RightArm: [-1.19, 1.03, -0.27],
              RightForeArm: [-1.64, 0, 0],
              LeftFoot: [0.12, 0, 0],
              RightFoot: [0.12, 0, 0],
            },
          },
          // 3.05s: Tender still lip-to-lip kiss hold
          {
            time: 3.05,
            hipsOffsetY: 0.018,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.22, 0, 0],
              Spine01: [0.16, 0, 0],
              Spine: [0.08, 0, 0],
              neck: [-0.18, 0, 0.06],
              Head: [-0.24, 0.02, 0.22],
              LeftArm: [-1.18, -1.01, 0.27],
              LeftForeArm: [-1.61, 0, 0],
              RightArm: [-1.19, 1.03, -0.27],
              RightForeArm: [-1.64, 0, 0],
              LeftFoot: [0.12, 0, 0],
              RightFoot: [0.12, 0, 0],
            },
          },
          // 4.6s: Soft linger holding lips together before pulling back
          {
            time: 4.6,
            hipsOffsetY: 0.018,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.22, 0, 0],
              Spine01: [0.16, 0, 0],
              Spine: [0.08, 0, 0],
              neck: [-0.18, 0, 0.06],
              Head: [-0.24, 0.02, 0.22],
              LeftArm: [-1.18, -1.01, 0.27],
              LeftForeArm: [-1.61, 0, 0],
              RightArm: [-1.19, 1.03, -0.27],
              RightForeArm: [-1.64, 0, 0],
              LeftFoot: [0.12, 0, 0],
              RightFoot: [0.12, 0, 0],
            },
          },
          // 6.2s: Sweet pull-back resting heels down & smiling into his eyes
          {
            time: 6.2,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.02, 0, 0],
              Spine01: [0.02, 0, 0],
              Spine: [0.01, 0, 0],
              neck: [-0.02, 0, 0.02],
              Head: [-0.04, 0, 0.08],
              LeftArm: [-0.88, -0.76, 0.2],
              LeftForeArm: [-1.12, 0, 0],
              RightArm: [-0.88, 0.76, -0.2],
              RightForeArm: [-1.12, 0, 0],
            },
          },
        ]
      : [
          // Santa: gentle forward lean from waist so belly stays 10cm clear while ONLY lips kiss cleanly!
          {
            time: 0.0,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.02, 0, 0],
              Spine01: [0.02, 0, 0],
              Spine: [0.01, 0, 0],
              neck: [-0.02, 0, 0.02],
              Head: [0.02, 0, 0.06],
              LeftArm: [-0.88, -0.52, 0.05],
              LeftForeArm: [-0.24, 0, 0],
              RightArm: [-0.85, 0.56, -0.05],
              RightForeArm: [-0.3, 0, 0],
            },
          },
          // 1.5s: Leaning gently forward, same-sign +0.22 head tilt so noses pass on opposite sides!
          {
            time: 1.5,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.18, 0, 0],
              Spine01: [0.14, 0, 0],
              Spine: [0.08, 0, 0],
              neck: [-0.16, 0, 0.06],
              Head: [-0.22, 0.02, 0.22],
              LeftArm: [-1.17, -0.68, -0.04],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-1.06, 0.73, 0.0],
              RightForeArm: [-0.33, 0, 0],
            },
          },
          // 3.05s: Tender lip-to-lip kiss hold (hands framing her waist softly, clear of camera!)
          {
            time: 3.05,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.18, 0, 0],
              Spine01: [0.14, 0, 0],
              Spine: [0.08, 0, 0],
              neck: [-0.16, 0, 0.06],
              Head: [-0.22, 0.02, 0.22],
              LeftArm: [-1.17, -0.68, -0.04],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-1.06, 0.73, 0.0],
              RightForeArm: [-0.33, 0, 0],
            },
          },
          // 4.6s: Soft linger holding lips together
          {
            time: 4.6,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.18, 0, 0],
              Spine01: [0.14, 0, 0],
              Spine: [0.08, 0, 0],
              neck: [-0.16, 0, 0.06],
              Head: [-0.22, 0.02, 0.22],
              LeftArm: [-1.17, -0.68, -0.04],
              LeftForeArm: [-0.11, 0, 0],
              RightArm: [-1.06, 0.73, 0.0],
              RightForeArm: [-0.33, 0, 0],
            },
          },
          // 6.2s: Gentle pull back smiling softly
          {
            time: 6.2,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine02: [0.02, 0, 0],
              Spine01: [0.02, 0, 0],
              Spine: [0.01, 0, 0],
              neck: [-0.02, 0, 0.02],
              Head: [0.02, 0, 0.06],
              LeftArm: [-0.88, -0.52, 0.05],
              LeftForeArm: [-0.24, 0, 0],
              RightArm: [-0.85, 0.56, -0.05],
              RightForeArm: [-0.3, 0, 0],
            },
          },
        ],
    rest,
  );

  // ROMANTIC EMBRACE (5.0s warm shoulder-to-shoulder stargazing sway watching fireworks)
  map['romantic-embrace'] = buildClipFromPoses(
    'romantic-embrace',
    5.0,
    role === 'girlfriend'
      ? [
          {
            time: 0.0,
            hipsOffsetY: 0,
            bones: {
              Spine01: [-0.04, 0, -0.06],
              Head: [-0.2, 0.12, 0.09],
              LeftArm: [0.14, 0.22, -0.24],
              LeftForeArm: [-0.36, 0, 0],
              RightArm: [-0.72, 0.36, -0.12],
              RightForeArm: [-0.68, 0, 0],
            },
          },
          {
            time: 1.6,
            hipsOffsetY: 0.014,
            bones: {
              Spine01: [-0.06, 0.03, -0.1],
              Head: [-0.28, 0.18, 0.12],
              LeftArm: [0.14, 0.24, -0.22],
              LeftForeArm: [-0.38, 0, 0],
              RightArm: [-0.78, 0.4, -0.1],
              RightForeArm: [-0.74, 0, 0],
            },
          },
          {
            time: 3.3,
            hipsOffsetY: 0.006,
            bones: {
              Spine01: [-0.05, -0.02, -0.07],
              Head: [-0.32, 0.1, 0.08],
              LeftArm: [0.16, 0.2, -0.24],
              LeftForeArm: [-0.34, 0, 0],
              RightArm: [-0.76, 0.38, -0.12],
              RightForeArm: [-0.7, 0, 0],
            },
          },
          {
            time: 5.0,
            hipsOffsetY: 0.012,
            bones: {
              Spine01: [-0.06, 0.02, -0.09],
              Head: [-0.26, 0.15, 0.11],
              LeftArm: [0.14, 0.22, -0.22],
              LeftForeArm: [-0.36, 0, 0],
              RightArm: [-0.78, 0.4, -0.1],
              RightForeArm: [-0.72, 0, 0],
            },
          },
        ]
      : [
          {
            time: 0.0,
            hipsOffsetY: 0,
            bones: {
              Spine01: [-0.04, 0, 0.05],
              Head: [-0.18, -0.12, -0.07],
              LeftArm: [-0.7, -0.38, 0.12],
              LeftForeArm: [-0.6, 0, 0],
              RightArm: [0.06, 0, 0.28],
              RightForeArm: [-0.24, 0, 0],
            },
          },
          {
            time: 1.6,
            hipsOffsetY: 0.014,
            bones: {
              Spine01: [-0.06, -0.02, 0.08],
              Head: [-0.26, -0.18, -0.1],
              LeftArm: [-0.76, -0.42, 0.1],
              LeftForeArm: [-0.66, 0, 0],
              RightArm: [0.08, 0, 0.26],
              RightForeArm: [-0.28, 0, 0],
            },
          },
          {
            time: 3.3,
            hipsOffsetY: 0.006,
            bones: {
              Spine01: [-0.05, 0.02, 0.06],
              Head: [-0.3, -0.1, -0.06],
              LeftArm: [-0.74, -0.38, 0.12],
              LeftForeArm: [-0.62, 0, 0],
              RightArm: [0.06, 0, 0.28],
              RightForeArm: [-0.24, 0, 0],
            },
          },
          {
            time: 5.0,
            hipsOffsetY: 0.012,
            bones: {
              Spine01: [-0.05, -0.02, 0.07],
              Head: [-0.25, -0.15, -0.09],
              LeftArm: [-0.76, -0.4, 0.1],
              LeftForeArm: [-0.64, 0, 0],
              RightArm: [0.08, 0, 0.26],
              RightForeArm: [-0.26, 0, 0],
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

  // ROMANTIC DIP: 4.8s smooth ballroom arc (enter close -> deep supportive dip hold -> graceful recovery)
  map['romantic-dip'] = buildClipFromPoses(
    'romantic-dip',
    4.8,
    role === 'girlfriend'
      ? [
          {
            time: 0.0,
            hipsOffsetY: 0.01,
            hipsOffsetZ: 0.0,
            bones: {
              Spine01: [-0.06, 0.02, -0.02],
              Spine02: [-0.04, 0.02, -0.02],
              Head: [-0.1, 0.06, 0.05],
              LeftArm: [-1.26, -0.32, 0.24],
              LeftForeArm: [-0.78, 0, 0],
              RightArm: [-1.05, 0.18, -0.5],
              RightForeArm: [-0.5, 0, 0],
            },
          },
          {
            time: 1.45,
            hipsOffsetY: -0.075,
            hipsOffsetZ: 0.035,
            bones: {
              Spine01: [-0.36, 0.1, -0.1],
              Spine02: [-0.26, 0.08, -0.06],
              Head: [-0.2, 0.16, 0.14],
              LeftArm: [-1.48, -0.36, 0.18],
              LeftForeArm: [-0.88, 0, 0],
              RightArm: [-0.66, 0.28, -0.94],
              RightForeArm: [-0.22, 0, 0],
              LeftUpLeg: [-0.46, 0, 0.1],
              LeftLeg: [0.72, 0, 0],
            },
          },
          {
            time: 3.15,
            hipsOffsetY: -0.092,
            hipsOffsetZ: 0.042,
            bones: {
              Spine01: [-0.42, 0.12, -0.12],
              Spine02: [-0.3, 0.09, -0.08],
              Head: [-0.22, 0.18, 0.16],
              LeftArm: [-1.52, -0.38, 0.16],
              LeftForeArm: [-0.94, 0, 0],
              RightArm: [-0.7, 0.3, -1.02],
              RightForeArm: [-0.2, 0, 0],
              LeftUpLeg: [-0.5, 0, 0.11],
              LeftLeg: [0.78, 0, 0],
            },
          },
          {
            time: 4.8,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.01,
            bones: {
              Spine01: [-0.04, 0.02, -0.02],
              Spine02: [-0.02, 0.01, -0.01],
              Head: [-0.08, 0.05, 0.06],
              LeftArm: [-1.02, -0.28, 0.18],
              LeftForeArm: [-0.84, 0, 0],
              RightArm: [-0.96, 0.28, -0.18],
              RightForeArm: [-0.82, 0, 0],
            },
          },
        ]
      : [
          {
            time: 0.0,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.0,
            bones: {
              Spine01: [0.05, 0, 0.02],
              Spine02: [0.03, 0, 0],
              Head: [0.08, -0.04, -0.04],
              LeftArm: [-1.08, -0.16, 0.48],
              LeftForeArm: [-0.52, 0, 0],
              RightArm: [-0.96, 0.42, -0.16],
              RightForeArm: [-0.78, 0, 0],
            },
          },
          {
            time: 1.45,
            hipsOffsetY: -0.058,
            hipsOffsetZ: 0.055,
            bones: {
              Spine01: [0.34, 0, 0.06],
              Spine02: [0.18, 0, 0],
              Head: [0.22, -0.08, -0.08],
              LeftArm: [-1.26, -0.28, 0.16],
              LeftForeArm: [-0.76, 0, 0],
              RightArm: [-1.06, 0.44, -0.18],
              RightForeArm: [-0.86, 0, 0],
              LeftUpLeg: [-0.32, 0, 0.1],
              LeftLeg: [0.56, 0, 0],
            },
          },
          {
            time: 3.15,
            hipsOffsetY: -0.068,
            hipsOffsetZ: 0.065,
            bones: {
              Spine01: [0.38, 0, 0.07],
              Spine02: [0.2, 0, 0],
              Head: [0.25, -0.1, -0.1],
              LeftArm: [-1.3, -0.3, 0.14],
              LeftForeArm: [-0.82, 0, 0],
              RightArm: [-1.1, 0.46, -0.18],
              RightForeArm: [-0.9, 0, 0],
              LeftUpLeg: [-0.36, 0, 0.11],
              LeftLeg: [0.62, 0, 0],
            },
          },
          {
            time: 4.8,
            hipsOffsetY: 0.0,
            hipsOffsetZ: 0.01,
            bones: {
              Spine01: [0.04, 0, 0.01],
              Spine02: [0.02, 0, 0],
              Head: [0.06, -0.04, -0.05],
              LeftArm: [-0.86, -0.32, 0.2],
              LeftForeArm: [-0.68, 0, 0],
              RightArm: [-0.92, 0.28, -0.18],
              RightForeArm: [-0.72, 0, 0],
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
