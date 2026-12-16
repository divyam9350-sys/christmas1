import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { christmasConfig } from '../config/christmasConfig';
import type { RomanticSceneId } from '../state/useGameStore';

export type SantaActionMode = 'idle' | 'wave' | 'carrying-gift' | RomanticSceneId;

interface SantaCharacterProps {
  mode: SantaActionMode;
  showNameplate?: boolean;
  showGiftInHands?: boolean;
}

export function SantaCharacter({
  mode,
  showNameplate = true,
  showGiftInHands = false,
}: SantaCharacterProps) {
  const coat = christmasConfig.santaConfig.coatColor;

  const hipsRef = useRef<THREE.Group>(null);
  const spineRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lShRef = useRef<THREE.Group>(null);
  const lElbRef = useRef<THREE.Group>(null);
  const rShRef = useRef<THREE.Group>(null);
  const rElbRef = useRef<THREE.Group>(null);
  const lHipRef = useRef<THREE.Group>(null);
  const rHipRef = useRef<THREE.Group>(null);

  const coatSkirtGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.52, 0.0),
      new THREE.Vector2(0.47, 0.2),
      new THREE.Vector2(0.39, 0.48),
      new THREE.Vector2(0.32, 0.72),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  const coatTorsoGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.31, 0.0),
      new THREE.Vector2(0.38, 0.2),
      new THREE.Vector2(0.36, 0.44),
      new THREE.Vector2(0.26, 0.62),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    let hipsY = 0.92;
    let hipsRotY = 0;
    let spineRotX = 0;
    let spineRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;

    let lShX = 0;
    let lShZ = 0.18;
    let lElbX = -0.22;
    let rShX = 0;
    let rShZ = -0.18;
    let rElbX = -0.22;
    let lHipX = 0;
    let rHipX = 0;

    if (mode === 'dance') {
      hipsY = 0.92 + Math.abs(Math.sin(t * 3.2)) * 0.04;
      hipsRotY = -Math.sin(t * 1.6) * 0.22;
      spineRotZ = -Math.sin(t * 1.6) * 0.06;
      lShX = -1.05;
      lShZ = 0.36;
      lElbX = -0.45;
      rShX = -1.15;
      rShZ = -0.35;
      rElbX = -0.55;
      lHipX = -Math.sin(t * 3.2) * 0.18;
      rHipX = Math.sin(t * 3.2) * 0.18;
    } else if (mode === 'kiss') {
      spineRotX = 0.15;
      headRotX = 0.18;
      lShX = -1.18;
      lShZ = 0.24;
      lElbX = -0.82;
      rShX = -1.18;
      rShZ = -0.24;
      rElbX = -0.82;
    } else if (mode === 'embrace') {
      spineRotZ = 0.06;
      headRotX = -0.24;
      headRotY = -0.16;
      lShX = -0.78;
      lShZ = 0.18;
      lElbX = -0.55;
      rShX = -0.25;
      rShZ = -0.22;
    } else if (mode === 'sleigh-ride') {
      hipsY = 0.72;
      lHipX = -1.25;
      rHipX = -1.25;
      lShX = -0.95;
      lElbX = -0.55;
      rShX = -1.6 + Math.sin(t * 3.5) * 0.2;
      rShZ = -0.32;
      headRotX = -0.08 + Math.sin(t * 1.3) * 0.05;
    } else if (mode === 'carrying-gift' || showGiftInHands) {
      lShX = -0.95;
      lShZ = -0.12;
      lElbX = -0.65;
      rShX = -0.95;
      rShZ = 0.12;
      rElbX = -0.65;
      hipsY = 0.92 + Math.sin(t * 1.8) * 0.015;
    } else if (mode === 'wave') {
      rShX = -2.25;
      rShZ = -0.32 + Math.sin(t * 4.2) * 0.24;
      rElbX = -0.28;
      hipsY = 0.92 + Math.sin(t * 1.8) * 0.015;
    } else {
      hipsY = 0.92 + Math.sin(t * 1.6) * 0.015;
      headRotX = Math.sin(t * 1.1) * 0.03;
    }

    const lr = Math.min(1, dt * 10);
    if (hipsRef.current) {
      hipsRef.current.position.y = THREE.MathUtils.lerp(hipsRef.current.position.y, hipsY, lr);
      hipsRef.current.rotation.y = THREE.MathUtils.lerp(hipsRef.current.rotation.y, hipsRotY, lr);
    }
    if (spineRef.current) {
      spineRef.current.rotation.x = THREE.MathUtils.lerp(spineRef.current.rotation.x, spineRotX, lr);
      spineRef.current.rotation.z = THREE.MathUtils.lerp(spineRef.current.rotation.z, spineRotZ, lr);
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headRotX, lr);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, headRotY, lr);
    }
    if (lShRef.current) {
      lShRef.current.rotation.x = THREE.MathUtils.lerp(lShRef.current.rotation.x, lShX, lr);
      lShRef.current.rotation.z = THREE.MathUtils.lerp(lShRef.current.rotation.z, lShZ, lr);
    }
    if (lElbRef.current) lElbRef.current.rotation.x = THREE.MathUtils.lerp(lElbRef.current.rotation.x, lElbX, lr);
    if (rShRef.current) {
      rShRef.current.rotation.x = THREE.MathUtils.lerp(rShRef.current.rotation.x, rShX, lr);
      rShRef.current.rotation.z = THREE.MathUtils.lerp(rShRef.current.rotation.z, rShZ, lr);
    }
    if (rElbRef.current) rElbRef.current.rotation.x = THREE.MathUtils.lerp(rElbRef.current.rotation.x, rElbX, lr);
    if (lHipRef.current) lHipRef.current.rotation.x = THREE.MathUtils.lerp(lHipRef.current.rotation.x, lHipX, lr);
    if (rHipRef.current) rHipRef.current.rotation.x = THREE.MathUtils.lerp(rHipRef.current.rotation.x, rHipX, lr);
  });

  return (
    <group>
      {showNameplate && (
        <Html position={[0, 2.65, 0]} center zIndexRange={[12, 0]}>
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
      )}

      <group ref={hipsRef} position={[0, 0.92, 0]}>
        {/* Velvet Fur-Trimmed Coat Skirt */}
        <mesh geometry={coatSkirtGeo} position={[0, -0.45, 0]} castShadow>
          <meshPhysicalMaterial color={coat} roughness={0.58} sheen={0.85} sheenColor="#ff949e" />
        </mesh>
        <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.515, 0.06, 12, 28]} />
          <meshStandardMaterial color="#faf6ee" roughness={0.92} />
        </mesh>

        {/* Articulated Boots & Legs */}
        {[
          { ref: lHipRef, x: -0.17 },
          { ref: rHipRef, x: 0.17 },
        ].map((leg, i) => (
          <group key={i} ref={leg.ref} position={[leg.x, -0.12, 0]}>
            <mesh position={[0, -0.25, 0]} castShadow>
              <capsuleGeometry args={[0.1, 0.32, 8, 12]} />
              <meshStandardMaterial color="#23252c" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.58, 0.03]} castShadow>
              <capsuleGeometry args={[0.105, 0.22, 8, 12]} />
              <meshPhysicalMaterial color="#181518" roughness={0.28} clearcoat={0.65} />
            </mesh>
            <mesh position={[0, -0.72, 0.09]} castShadow>
              <capsuleGeometry args={[0.09, 0.15, 8, 12]} />
              <meshPhysicalMaterial color="#181518" roughness={0.28} clearcoat={0.65} />
            </mesh>
          </group>
        ))}

        {/* Torso & Golden Belt */}
        <group ref={spineRef} position={[0, 0.15, 0]}>
          <mesh geometry={coatTorsoGeo} position={[0, 0, 0]} castShadow>
            <meshPhysicalMaterial color={coat} roughness={0.58} sheen={0.85} sheenColor="#ff949e" />
          </mesh>
          {/* Fur Center Trim */}
          <mesh position={[0, 0.32, 0.34]}>
            <boxGeometry args={[0.1, 0.56, 0.06]} />
            <meshStandardMaterial color="#faf6ee" roughness={0.92} />
          </mesh>
          {/* Leather Belt & Gold Buckle */}
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.375, 0.375, 0.12, 24]} />
            <meshPhysicalMaterial color="#191618" roughness={0.35} clearcoat={0.4} />
          </mesh>
          <mesh position={[0, 0.14, 0.375]}>
            <boxGeometry args={[0.18, 0.15, 0.04]} />
            <meshStandardMaterial color="#ffd56b" metalness={0.92} roughness={0.18} />
          </mesh>

          {/* Left Arm */}
          <group ref={lShRef} position={[-0.36, 0.52, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <capsuleGeometry args={[0.082, 0.24, 8, 12]} />
              <meshPhysicalMaterial color={coat} roughness={0.58} sheen={0.8} />
            </mesh>
            <group ref={lElbRef} position={[0, -0.32, 0]}>
              <mesh position={[0, -0.14, 0]} castShadow>
                <capsuleGeometry args={[0.072, 0.2, 8, 12]} />
                <meshPhysicalMaterial color={coat} roughness={0.58} sheen={0.8} />
              </mesh>
              <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.078, 0.025, 8, 16]} />
                <meshStandardMaterial color="#faf6ee" roughness={0.92} />
              </mesh>
              <mesh position={[0, -0.31, 0]}>
                <sphereGeometry args={[0.082, 12, 12]} />
                <meshStandardMaterial color="#f6f2eb" roughness={0.8} />
              </mesh>
            </group>
          </group>

          {/* Right Arm */}
          <group ref={rShRef} position={[0.36, 0.52, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <capsuleGeometry args={[0.082, 0.24, 8, 12]} />
              <meshPhysicalMaterial color={coat} roughness={0.58} sheen={0.8} />
            </mesh>
            <group ref={rElbRef} position={[0, -0.32, 0]}>
              <mesh position={[0, -0.14, 0]} castShadow>
                <capsuleGeometry args={[0.072, 0.2, 8, 12]} />
                <meshPhysicalMaterial color={coat} roughness={0.58} sheen={0.8} />
              </mesh>
              <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.078, 0.025, 8, 16]} />
                <meshStandardMaterial color="#faf6ee" roughness={0.92} />
              </mesh>
              <mesh position={[0, -0.31, 0]}>
                <sphereGeometry args={[0.082, 12, 12]} />
                <meshStandardMaterial color="#f6f2eb" roughness={0.8} />
              </mesh>
            </group>
          </group>

          {/* Glowing Gift Box Held in Hands */}
          {showGiftInHands && (
            <group position={[0, 0.34, 0.56]}>
              <mesh castShadow>
                <boxGeometry args={[0.42, 0.34, 0.42]} />
                <meshPhysicalMaterial color="#b71c1c" emissive="#ffb74d" emissiveIntensity={0.35} roughness={0.3} clearcoat={0.5} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.44, 0.36, 0.08]} />
                <meshStandardMaterial color="#ffd54f" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.08, 0.36, 0.44]} />
                <meshStandardMaterial color="#ffd54f" metalness={0.85} roughness={0.2} />
              </mesh>
              <pointLight color="#ffd56b" intensity={2.2} distance={6} />
            </group>
          )}

          {/* Head, Expressive Face, Sculpted Beard & Santa Hat */}
          <group ref={headRef} position={[0, 0.78, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.23, 22, 22]} />
              <meshPhysicalMaterial color="#f0c1a3" roughness={0.5} sheen={0.25} sheenColor="#ff9e85" />
            </mesh>
            {/* Rosy Cheeks */}
            {[-0.1, 0.1].map((cx, i) => (
              <mesh key={i} position={[cx, -0.02, 0.195]}>
                <sphereGeometry args={[0.036, 10, 10]} />
                <meshStandardMaterial color="#ef848e" transparent opacity={0.45} />
              </mesh>
            ))}
            {/* Eyes */}
            {[-0.075, 0.075].map((ex, i) => (
              <group key={i} position={[ex, 0.04, 0.198]}>
                <mesh>
                  <sphereGeometry args={[0.026, 10, 10]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.2} />
                </mesh>
                <mesh position={[0, 0, 0.014]}>
                  <sphereGeometry args={[0.016, 10, 10]} />
                  <meshPhysicalMaterial color="#211816" clearcoat={0.9} roughness={0.1} />
                </mesh>
              </group>
            ))}
            {/* Layered Fluffy White Beard */}
            <mesh position={[0, -0.14, 0.14]} scale={[1.05, 1.15, 0.82]} castShadow>
              <coneGeometry args={[0.22, 0.36, 14]} />
              <meshStandardMaterial color="#fafbff" roughness={0.9} />
            </mesh>
            {[-0.07, 0.07].map((mx, i) => (
              <mesh key={i} position={[mx, -0.04, 0.22]} rotation={[0, 0, i === 0 ? 0.28 : -0.28]}>
                <capsuleGeometry args={[0.032, 0.09, 6, 10]} />
                <meshStandardMaterial color="#ffffff" roughness={0.88} />
              </mesh>
            ))}
            {/* Fur-Trimmed Santa Hat */}
            <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.225, 0.062, 12, 24]} />
              <meshStandardMaterial color="#fafbff" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.4, -0.05]} rotation={[-0.25, 0, 0]}>
              <coneGeometry args={[0.23, 0.52, 16]} />
              <meshPhysicalMaterial color={coat} roughness={0.6} sheen={0.8} />
            </mesh>
            <mesh position={[0, 0.65, -0.17]}>
              <sphereGeometry args={[0.072, 12, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
