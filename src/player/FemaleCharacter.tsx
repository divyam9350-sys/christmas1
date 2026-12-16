import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { christmasConfig } from '../config/christmasConfig';
import type { PlayerEmoteId, RomanticSceneId } from '../state/useGameStore';

export interface FemaleCharacterProps {
  speedRatio: number; // 0 = idle, ~0.6 = walk, 1.0 = run
  isGrounded: boolean;
  turnLean: number;
  emote: PlayerEmoteId;
  romanticScene: RomanticSceneId | null;
  showNameplate?: boolean;
}

export function FemaleCharacter({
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
  const ponytailRef = useRef<THREE.Group>(null);
  const scarfRef = useRef<THREE.Mesh>(null);
  const skirtRef = useRef<THREE.Mesh>(null);

  const lShoulderRef = useRef<THREE.Group>(null);
  const lElbowRef = useRef<THREE.Group>(null);
  const rShoulderRef = useRef<THREE.Group>(null);
  const rElbowRef = useRef<THREE.Group>(null);

  const lHipRef = useRef<THREE.Group>(null);
  const lKneeRef = useRef<THREE.Group>(null);
  const rHipRef = useRef<THREE.Group>(null);
  const rKneeRef = useRef<THREE.Group>(null);

  const phaseRef = useRef(0);

  // Sculpted flared winter trench coat skirt via LatheGeometry
  const coatSkirtGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.39, 0.0),
      new THREE.Vector2(0.34, 0.14),
      new THREE.Vector2(0.26, 0.34),
      new THREE.Vector2(0.15, 0.56),
      new THREE.Vector2(0.14, 0.62),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  // Sculpted upper torso coat via LatheGeometry (tailored waist -> bust -> shoulders)
  const coatBodiceGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.14, 0.0),
      new THREE.Vector2(0.165, 0.14),
      new THREE.Vector2(0.195, 0.28),
      new THREE.Vector2(0.175, 0.42),
      new THREE.Vector2(0.11, 0.48),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  // Sculpted flowing wavy hair strands via TubeGeometry
  const ponytailGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.14, -0.09),
      new THREE.Vector3(0, -0.32, -0.13),
      new THREE.Vector3(0, -0.5, -0.07),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.068, 10, false);
  }, []);

  // Flowing scarf tail curve
  const scarfTailGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0, -0.05),
      new THREE.Vector3(0.14, -0.16, -0.14),
      new THREE.Vector3(0.12, -0.36, -0.22),
      new THREE.Vector3(0.16, -0.52, -0.26),
    ]);
    return new THREE.TubeGeometry(curve, 14, 0.044, 8, false);
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const isMoving = speedRatio > 0.05;

    // Advance gait phase smoothly
    if (isMoving && isGrounded) {
      phaseRef.current += dt * (speedRatio > 0.72 ? 12.5 : 8.4);
    }
    const p = phaseRef.current;

    // Default target joint angles
    let hipsY = 0.88;
    let hipsRotY = 0;
    let hipsRotZ = 0;
    let spineRotX = 0;
    let spineRotY = 0;
    let spineRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;

    let lHipX = 0;
    let lKneeX = 0;
    let rHipX = 0;
    let rKneeX = 0;

    let lShX = 0;
    let lShZ = 0.14;
    let lElbX = -0.18;
    let rShX = 0;
    let rShZ = -0.14;
    let rElbX = -0.18;

    // 1. COUPLE ROMANTIC SCENES
    if (romanticScene === 'dance') {
      hipsY = 0.88 + Math.abs(Math.sin(t * 3.2)) * 0.05;
      hipsRotY = Math.sin(t * 1.6) * 0.25;
      hipsRotZ = Math.sin(t * 1.6) * 0.07;
      spineRotZ = Math.sin(t * 1.6) * 0.08;
      // Ballroom hold arms
      lShX = -1.15;
      lShZ = 0.35;
      lElbX = -0.55;
      rShX = -1.05;
      rShZ = -0.42;
      rElbX = -0.45;
      lHipX = Math.sin(t * 3.2) * 0.22;
      rHipX = -Math.sin(t * 3.2) * 0.22;
      lKneeX = Math.max(0, Math.sin(t * 3.2) * 0.35);
      rKneeX = Math.max(0, -Math.sin(t * 3.2) * 0.35);
      headRotX = -0.08;
    } else if (romanticScene === 'kiss') {
      // Gentle tiptoe lean forward & arms around his shoulders
      hipsY = 0.93;
      spineRotX = 0.14;
      headRotX = -0.22;
      lShX = -1.38;
      lShZ = 0.22;
      lElbX = -0.85;
      rShX = -1.38;
      rShZ = -0.22;
      rElbX = -0.85;
    } else if (romanticScene === 'embrace') {
      hipsY = 0.88 + Math.sin(t * 1.6) * 0.015;
      spineRotZ = -0.08;
      headRotX = -0.26;
      headRotY = 0.18;
      lShX = -0.45;
      lShZ = 0.28;
      lElbX = -0.65;
      rShX = -0.85;
      rShZ = -0.15;
      rElbX = -0.5;
    } else if (romanticScene === 'sleigh-ride') {
      // Seated happily inside the flying sleigh
      hipsY = 0.68;
      lHipX = -1.35;
      lKneeX = 1.35;
      rHipX = -1.35;
      rKneeX = 1.35;
      rShX = -1.8 + Math.sin(t * 4) * 0.25;
      rShZ = -0.35;
      lShX = -0.55;
      lElbX = -0.7;
      headRotX = -0.12 + Math.sin(t * 1.5) * 0.06;
    } else if (!isGrounded) {
      // 2. AIRBORNE JUMP POSE
      hipsY = 0.91;
      spineRotX = 0.08;
      lHipX = -0.42;
      lKneeX = 0.65;
      rHipX = 0.18;
      rKneeX = 0.32;
      lShX = -0.65;
      lShZ = 0.45;
      rShX = -0.65;
      rShZ = -0.45;
    } else if (isMoving) {
      // 3. ARTICULATED REALISTIC WALK / RUN LOCOMOTION
      const amp = speedRatio > 0.72 ? 0.82 : 0.52;
      const s = Math.sin(p);
      const c = Math.cos(p);

      hipsY = 0.88 + Math.abs(c) * (speedRatio > 0.72 ? 0.075 : 0.042);
      hipsRotY = s * 0.12;
      hipsRotZ = s * 0.05;
      spineRotX = speedRatio > 0.72 ? 0.18 : 0.06;
      spineRotY = -s * 0.16;
      spineRotZ = turnLean * 0.22;

      lHipX = s * amp;
      rHipX = -s * amp;
      // Knee bends deeply during forward swing recovery & slightly cushions heel strike
      lKneeX = Math.max(0.06, -c * (speedRatio > 0.72 ? 0.95 : 0.62) + 0.18);
      rKneeX = Math.max(0.06, c * (speedRatio > 0.72 ? 0.95 : 0.62) + 0.18);

      lShX = -s * amp * 0.75;
      rShX = s * amp * 0.75;
      lElbX = -0.35 - Math.max(0, -s) * 0.45;
      rElbX = -0.35 - Math.max(0, s) * 0.45;
    } else if (emote === 'dance') {
      hipsY = 0.88 + Math.abs(Math.sin(t * 5.2)) * 0.07;
      hipsRotY = Math.sin(t * 2.6) * 0.35;
      hipsRotZ = Math.sin(t * 2.6) * 0.09;
      spineRotZ = -Math.sin(t * 2.6) * 0.12;
      lShX = -1.35 + Math.sin(t * 5.2) * 0.4;
      lShZ = 0.55;
      lElbX = -0.65;
      rShX = -1.35 - Math.sin(t * 5.2) * 0.4;
      rShZ = -0.55;
      rElbX = -0.65;
      lKneeX = Math.max(0, Math.sin(t * 5.2) * 0.32);
      rKneeX = Math.max(0, -Math.sin(t * 5.2) * 0.32);
    } else if (emote === 'twirl') {
      hipsY = 0.9 + Math.sin(t * 4) * 0.04;
      hipsRotY = t * 4.5;
      lShX = -0.9;
      lShZ = 1.05;
      rShX = -0.9;
      rShZ = -1.05;
      lKneeX = 0.25;
    } else if (emote === 'wave') {
      hipsY = 0.88 + Math.sin(t * 2.2) * 0.015;
      rShX = -2.35;
      rShZ = -0.35 + Math.sin(t * 6.5) * 0.25;
      rElbX = -0.35;
      headRotZSafe(headRef.current, Math.sin(t * 2) * 0.06);
    } else if (emote === 'kiss') {
      // Blowing a playful kiss
      rShX = -1.45;
      rShZ = -0.15 + Math.max(0, Math.sin(t * 3)) * -0.45;
      rElbX = -1.1 + Math.max(0, Math.sin(t * 3)) * 0.85;
      headRotX = -0.06;
    } else {
      // 4. NATURAL IDLE BREATHING & WEIGHT SHIFT
      hipsY = 0.88 + Math.sin(t * 2.0) * 0.015;
      hipsRotZ = Math.sin(t * 0.75) * 0.035;
      spineRotZ = -Math.sin(t * 0.75) * 0.03;
      headRotY = Math.sin(t * 0.6) * 0.09;
      headRotX = Math.sin(t * 1.1) * 0.03;
      lShZ = 0.14 + Math.sin(t * 2) * 0.02;
      rShZ = -0.14 - Math.sin(t * 2) * 0.02;
    }

    const lerpRate = Math.min(1, dt * 13);
    if (hipsRef.current) {
      hipsRef.current.position.y = THREE.MathUtils.lerp(hipsRef.current.position.y, hipsY, lerpRate);
      hipsRef.current.rotation.y = THREE.MathUtils.lerp(hipsRef.current.rotation.y, hipsRotY, lerpRate);
      hipsRef.current.rotation.z = THREE.MathUtils.lerp(hipsRef.current.rotation.z, hipsRotZ, lerpRate);
    }
    if (spineRef.current) {
      spineRef.current.rotation.x = THREE.MathUtils.lerp(spineRef.current.rotation.x, spineRotX, lerpRate);
      spineRef.current.rotation.y = THREE.MathUtils.lerp(spineRef.current.rotation.y, spineRotY, lerpRate);
      spineRef.current.rotation.z = THREE.MathUtils.lerp(spineRef.current.rotation.z, spineRotZ, lerpRate);
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headRotX, lerpRate);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headRotY, lerpRate);
    }

    if (lHipRef.current) lHipRef.current.rotation.x = THREE.MathUtils.lerp(lHipRef.current.rotation.x, lHipX, lerpRate);
    if (lKneeRef.current) lKneeRef.current.rotation.x = THREE.MathUtils.lerp(lKneeRef.current.rotation.x, lKneeX, lerpRate);
    if (rHipRef.current) rHipRef.current.rotation.x = THREE.MathUtils.lerp(rHipRef.current.rotation.x, rHipX, lerpRate);
    if (rKneeRef.current) rKneeRef.current.rotation.x = THREE.MathUtils.lerp(rKneeRef.current.rotation.x, rKneeX, lerpRate);

    if (lShoulderRef.current) {
      lShoulderRef.current.rotation.x = THREE.MathUtils.lerp(lShoulderRef.current.rotation.x, lShX, lerpRate);
      lShoulderRef.current.rotation.z = THREE.MathUtils.lerp(lShoulderRef.current.rotation.z, lShZ, lerpRate);
    }
    if (lElbowRef.current) lElbowRef.current.rotation.x = THREE.MathUtils.lerp(lElbowRef.current.rotation.x, lElbX, lerpRate);

    if (rShoulderRef.current) {
      rShoulderRef.current.rotation.x = THREE.MathUtils.lerp(rShoulderRef.current.rotation.x, rShX, lerpRate);
      rShoulderRef.current.rotation.z = THREE.MathUtils.lerp(rShoulderRef.current.rotation.z, rShZ, lerpRate);
    }
    if (rElbowRef.current) rElbowRef.current.rotation.x = THREE.MathUtils.lerp(rElbowRef.current.rotation.x, rElbX, lerpRate);

    // Secondary motion: ponytail, scarf, and flared coat hem
    if (ponytailRef.current) {
      ponytailRef.current.rotation.x = 0.12 + speedRatio * 0.45 + Math.sin(t * 4.2) * 0.06;
      ponytailRef.current.rotation.z = Math.cos(t * 3.1) * 0.07 - turnLean * 0.25;
    }
    if (scarfRef.current) {
      scarfRef.current.rotation.x = 0.08 + speedRatio * 0.48 + Math.sin(t * 5.0) * 0.09;
      scarfRef.current.rotation.z = Math.sin(t * 3.4) * 0.08;
    }
    if (skirtRef.current) {
      const flare = 1 + speedRatio * 0.08 + (emote === 'twirl' ? 0.16 : 0);
      skirtRef.current.scale.set(flare, 1, flare);
    }
  });

  return (
    <group>
      {/* Floating Nameplate above Priiiii */}
      {showNameplate && (
        <Html position={[0, 2.28, 0]} center zIndexRange={[12, 0]}>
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
      )}

      {/* ROOT PELVIS / HIPS */}
      <group ref={hipsRef} position={[0, 0.88, 0]}>
        {/* Flared Velvet Coat Skirt + Plush Fur Hem */}
        <mesh ref={skirtRef} geometry={coatSkirtGeo} position={[0, -0.34, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={app.coatColor}
            roughness={0.58}
            sheen={0.85}
            sheenRoughness={0.45}
            sheenColor="#ff94a8"
          />
        </mesh>
        <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.385, 0.045, 10, 28]} />
          <meshStandardMaterial color={app.furTrimColor} roughness={0.92} />
        </mesh>

        {/* LEFT ARTICULATED LEG */}
        <group ref={lHipRef} position={[-0.1, -0.04, 0]}>
          {/* Thigh */}
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.068, 0.32, 8, 12]} />
            <meshStandardMaterial color="#1f2433" roughness={0.7} />
          </mesh>
          {/* Knee Joint */}
          <group ref={lKneeRef} position={[0, -0.4, 0]}>
            {/* Shin + Fur-Trimmed Leather Boot */}
            <mesh position={[0, -0.15, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.24, 8, 12]} />
              <meshPhysicalMaterial color={app.bootColor} roughness={0.32} clearcoat={0.55} clearcoatRoughness={0.25} />
            </mesh>
            {/* Plush Boot Fur Cuff */}
            <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.066, 0.024, 8, 16]} />
              <meshStandardMaterial color={app.furTrimColor} roughness={0.9} />
            </mesh>
            {/* Sculpted Boot Foot & Heel */}
            <mesh position={[0, -0.36, 0.045]} castShadow>
              <capsuleGeometry args={[0.058, 0.13, 8, 12]} />
              <meshPhysicalMaterial color={app.bootColor} roughness={0.3} clearcoat={0.6} />
            </mesh>
            <mesh position={[0, -0.39, -0.035]}>
              <boxGeometry args={[0.06, 0.08, 0.06]} />
              <meshStandardMaterial color="#140d0c" roughness={0.4} />
            </mesh>
          </group>
        </group>

        {/* RIGHT ARTICULATED LEG */}
        <group ref={rHipRef} position={[0.1, -0.04, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.068, 0.32, 8, 12]} />
            <meshStandardMaterial color="#1f2433" roughness={0.7} />
          </mesh>
          <group ref={rKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.24, 8, 12]} />
              <meshPhysicalMaterial color={app.bootColor} roughness={0.32} clearcoat={0.55} clearcoatRoughness={0.25} />
            </mesh>
            <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.066, 0.024, 8, 16]} />
              <meshStandardMaterial color={app.furTrimColor} roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.36, 0.045]} castShadow>
              <capsuleGeometry args={[0.058, 0.13, 8, 12]} />
              <meshPhysicalMaterial color={app.bootColor} roughness={0.3} clearcoat={0.6} />
            </mesh>
            <mesh position={[0, -0.39, -0.035]}>
              <boxGeometry args={[0.06, 0.08, 0.06]} />
              <meshStandardMaterial color="#140d0c" roughness={0.4} />
            </mesh>
          </group>
        </group>

        {/* SPINE & TAILORED COAT BODICE */}
        <group ref={spineRef} position={[0, 0.06, 0]}>
          <mesh geometry={coatBodiceGeo} position={[0, 0.02, 0]} castShadow>
            <meshPhysicalMaterial
              color={app.coatColor}
              roughness={0.56}
              sheen={0.85}
              sheenRoughness={0.45}
              sheenColor="#ff94a8"
            />
          </mesh>

          {/* Gold Belt & Buckle */}
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.158, 0.158, 0.055, 20]} />
            <meshStandardMaterial color="#1f1716" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.16, 0.16]}>
            <boxGeometry args={[0.085, 0.065, 0.025]} />
            <meshStandardMaterial color="#ffd56b" metalness={0.9} roughness={0.18} />
          </mesh>

          {/* Double-Breasted Gold Coat Buttons */}
          {[0.28, 0.38].map((by, i) => (
            <group key={i}>
              <mesh position={[-0.055, by, 0.175]}>
                <sphereGeometry args={[0.018, 10, 10]} />
                <meshStandardMaterial color="#ffd56b" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0.055, by, 0.175]}>
                <sphereGeometry args={[0.018, 10, 10]} />
                <meshStandardMaterial color="#ffd56b" metalness={0.9} roughness={0.18} />
              </mesh>
            </group>
          ))}

          {/* Plush Scarf Collar & Trailing Scarf */}
          <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.145, 0.055, 12, 24]} />
            <meshStandardMaterial color={app.scarfColor} roughness={0.82} />
          </mesh>
          <mesh ref={scarfRef} geometry={scarfTailGeo} position={[0, 0.46, 0]} castShadow>
            <meshStandardMaterial color={app.scarfColor} roughness={0.82} />
          </mesh>

          {/* LEFT ARTICULATED ARM */}
          <group ref={lShoulderRef} position={[-0.21, 0.43, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.048, 0.19, 8, 12]} />
              <meshPhysicalMaterial color={app.coatColor} roughness={0.58} sheen={0.75} />
            </mesh>
            <group ref={lElbowRef} position={[0, -0.24, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow>
                <capsuleGeometry args={[0.042, 0.17, 8, 12]} />
                <meshPhysicalMaterial color={app.coatColor} roughness={0.58} sheen={0.75} />
              </mesh>
              {/* Fur Cuff & Warm Glove */}
              <mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.048, 0.018, 8, 14]} />
                <meshStandardMaterial color={app.furTrimColor} roughness={0.9} />
              </mesh>
              <mesh position={[0, -0.26, 0.01]}>
                <sphereGeometry args={[0.048, 12, 12]} />
                <meshStandardMaterial color={app.scarfColor} roughness={0.68} />
              </mesh>
            </group>
          </group>

          {/* RIGHT ARTICULATED ARM */}
          <group ref={rShoulderRef} position={[0.21, 0.43, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow>
              <capsuleGeometry args={[0.048, 0.19, 8, 12]} />
              <meshPhysicalMaterial color={app.coatColor} roughness={0.58} sheen={0.75} />
            </mesh>
            <group ref={rElbowRef} position={[0, -0.24, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow>
                <capsuleGeometry args={[0.042, 0.17, 8, 12]} />
                <meshPhysicalMaterial color={app.coatColor} roughness={0.58} sheen={0.75} />
              </mesh>
              <mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.048, 0.018, 8, 14]} />
                <meshStandardMaterial color={app.furTrimColor} roughness={0.9} />
              </mesh>
              <mesh position={[0, -0.26, 0.01]}>
                <sphereGeometry args={[0.048, 12, 12]} />
                <meshStandardMaterial color={app.scarfColor} roughness={0.68} />
              </mesh>
            </group>
          </group>

          {/* NECK & EXPRESSIVE SCULPTED HEAD */}
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.046, 0.055, 0.12, 12]} />
            <meshPhysicalMaterial color={app.skinTone} roughness={0.52} sheen={0.25} sheenColor="#ff9e85" />
          </mesh>

          <group ref={headRef} position={[0, 0.72, 0.01]}>
            {/* Sculpted Face Head */}
            <mesh scale={[0.94, 1.06, 0.98]} castShadow>
              <sphereGeometry args={[0.165, 24, 24]} />
              <meshPhysicalMaterial
                color={app.skinTone}
                roughness={0.48}
                sheen={0.3}
                sheenColor="#ff9d80"
                clearcoat={0.08}
              />
            </mesh>

            {/* Delicate Nose Bridge */}
            <mesh position={[0, -0.01, 0.16]}>
              <sphereGeometry args={[0.019, 10, 10]} />
              <meshPhysicalMaterial color={app.skinTone} roughness={0.5} />
            </mesh>

            {/* Rosy Winter Cheeks */}
            {[-0.082, 0.082].map((cx, i) => (
              <mesh key={i} position={[cx, -0.032, 0.135]} scale={[1.2, 0.7, 0.4]}>
                <sphereGeometry args={[0.028, 10, 10]} />
                <meshStandardMaterial color="#f28c96" transparent opacity={0.45} roughness={0.7} />
              </mesh>
            ))}

            {/* Soft Rose Lips */}
            <mesh position={[0, -0.065, 0.148]} scale={[1.35, 0.65, 0.6]}>
              <sphereGeometry args={[0.022, 10, 10]} />
              <meshPhysicalMaterial color="#c94c62" roughness={0.32} clearcoat={0.45} />
            </mesh>

            {/* Expressive Eyes (Sclera, Dark Iris, Specular Cornea & Lashes) */}
            {[-0.056, 0.056].map((ex, i) => (
              <group key={i} position={[ex, 0.022, 0.138]}>
                <mesh scale={[1.15, 0.85, 0.6]}>
                  <sphereGeometry args={[0.024, 12, 12]} />
                  <meshStandardMaterial color="#fbfcff" roughness={0.18} />
                </mesh>
                <mesh position={[0, 0, 0.011]}>
                  <sphereGeometry args={[0.014, 12, 12]} />
                  <meshPhysicalMaterial color="#2b1912" roughness={0.1} clearcoat={0.95} />
                </mesh>
                {/* Eyelash / Brow Arc */}
                <mesh position={[0, 0.028, 0.004]} rotation={[0, 0, i === 0 ? 0.1 : -0.1]}>
                  <boxGeometry args={[0.044, 0.008, 0.01]} />
                  <meshStandardMaterial color={app.hairColor} />
                </mesh>
              </group>
            ))}

            {/* Gold Drop Earrings */}
            {[-0.16, 0.16].map((ex, i) => (
              <mesh key={i} position={[ex, -0.04, 0]}>
                <sphereGeometry args={[0.018, 10, 10]} />
                <meshStandardMaterial color="#ffd873" metalness={0.95} roughness={0.15} />
              </mesh>
            ))}

            {/* Layered Hair Crown & Side Locks */}
            <mesh position={[0, 0.04, -0.02]} scale={[1.05, 1.04, 1.08]}>
              <sphereGeometry args={[0.17, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshPhysicalMaterial color={app.hairColor} roughness={0.38} clearcoat={0.45} clearcoatRoughness={0.3} />
            </mesh>
            {/* Face-framing Side Hair Strands */}
            {[-0.135, 0.135].map((hx, i) => (
              <mesh key={i} position={[hx, -0.12, 0.03]} rotation={[0.06, 0, i === 0 ? 0.08 : -0.08]} castShadow>
                <capsuleGeometry args={[0.036, 0.24, 8, 10]} />
                <meshPhysicalMaterial color={app.hairColor} roughness={0.38} clearcoat={0.45} />
              </mesh>
            ))}

            {/* Flowing Swinging Back Hair / Ponytail */}
            <group ref={ponytailRef} position={[0, 0.02, -0.15]}>
              <mesh geometry={ponytailGeo} castShadow>
                <meshPhysicalMaterial color={app.hairColor} roughness={0.36} clearcoat={0.5} clearcoatRoughness={0.28} />
              </mesh>
            </group>

            {/* Stylish Tilted Fur-Trimmed Winter Beret & Pom-Pom */}
            <group position={[0, 0.12, -0.02]} rotation={[-0.18, 0, 0.16]}>
              <mesh scale={[1.15, 0.55, 1.15]} castShadow>
                <sphereGeometry args={[0.175, 20, 14]} />
                <meshPhysicalMaterial color={app.hatColor} roughness={0.62} sheen={0.75} />
              </mesh>
              <mesh position={[0, -0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.17, 0.034, 10, 24]} />
                <meshStandardMaterial color={app.furTrimColor} roughness={0.92} />
              </mesh>
              <mesh position={[0, 0.11, 0]}>
                <sphereGeometry args={[0.052, 12, 12]} />
                <meshStandardMaterial color={app.furTrimColor} roughness={0.92} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function headRotZSafe(group: THREE.Group | null, z: number): void {
  if (group) group.rotation.z = z;
}
