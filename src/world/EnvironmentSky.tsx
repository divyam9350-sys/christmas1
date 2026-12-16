import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { createAuroraMaterial } from '../graphics/shaders';
import { useGameStore } from '../state/useGameStore';

export function EnvironmentSky() {
  const graphics = useGameStore((s) => s.graphics);
  const realm = useGameStore((s) => s.realm);

  const auroraMat1 = useMemo(() => createAuroraMaterial(), []);
  const auroraMat2 = useMemo(() => createAuroraMaterial(), []);
  const starRef = useRef<THREE.Group>(null);
  const snowRef = useRef<THREE.Points>(null);

  const snowCount = useMemo(() => {
    const base = graphics.quality === 'ultra' ? 2800 : graphics.quality === 'high' ? 1800 : 950;
    return Math.round(base * graphics.snowIntensity);
  }, [graphics.quality, graphics.snowIntensity]);

  const snowData = useMemo(() => {
    const positions = new Float32Array(snowCount * 3);
    const speeds = new Float32Array(snowCount);
    const phases = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 165;
      positions[i * 3 + 1] = Math.random() * 52;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 165;
      speeds[i] = 1.6 + Math.random() * 2.4;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, [snowCount]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const auroraStrength =
      graphics.weatherMode === 'blizzard-aurora'
        ? 1.35
        : graphics.weatherMode === 'starlit-calm'
          ? 0.95
          : 1.1;

    auroraMat1.uniforms.uTime.value = t;
    auroraMat1.uniforms.uIntensity.value = auroraStrength;
    auroraMat2.uniforms.uTime.value = t * 0.8 + 12.0;
    auroraMat2.uniforms.uIntensity.value = auroraStrength * 0.85;

    if (starRef.current) {
      starRef.current.rotation.z = t * 0.2;
      const pulse = 1 + Math.sin(t * 2.1) * 0.08;
      starRef.current.scale.setScalar(pulse);
    }

    if (snowRef.current) {
      const posAttr = snowRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const windX = graphics.weatherMode === 'blizzard-aurora' ? 4.2 : 1.15;
      const speedMult = graphics.weatherMode === 'blizzard-aurora' ? 1.65 : graphics.weatherMode === 'starlit-calm' ? 0.55 : 1.0;

      for (let i = 0; i < snowCount; i++) {
        const idx = i * 3;
        arr[idx] += (windX + Math.sin(t * 0.9 + snowData.phases[i]) * 0.65) * delta;
        arr[idx + 1] -= snowData.speeds[i] * speedMult * delta;
        arr[idx + 2] += Math.cos(t * 0.75 + snowData.phases[i]) * 0.55 * delta;

        if (arr[idx + 1] < -2) {
          arr[idx + 1] = 48 + Math.random() * 6;
          arr[idx] = (Math.random() - 0.5) * 165;
          arr[idx + 2] = (Math.random() - 0.5) * 165;
        }
        if (arr[idx] > 85) arr[idx] = -85;
      }
      posAttr.needsUpdate = true;
    }
  });

  const fogColor = realm === 'memory-universe' ? '#090b1d' : '#091529';
  const fogDensity = realm === 'memory-universe' ? 0.011 : graphics.weatherMode === 'blizzard-aurora' ? 0.013 : 0.0082;

  return (
    <group>
      <color attach="background" args={[fogColor]} />
      <fogExp2 attach="fog" args={[fogColor, fogDensity]} />

      {/* Procedural IBL Environment for Unreal-style PBR speculars, clearcoat & reflections */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.8} color="#284c87" position={[0, 35, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[120, 120, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#34e8b4" position={[0, 28, 30]} rotation={[Math.PI / 3, 0, 0]} scale={[80, 22, 1]} />
        <Lightformer form="ring" intensity={2.8} color="#ffd089" position={[0, 4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[90, 90, 1]} />
        <Lightformer form="circle" intensity={3.4} color="#dcebff" position={[-40, 45, -50]} scale={[25, 25, 1]} />
      </Environment>

      {/* Ambient Magic Firefly / Ice Glitter Dust */}
      <Sparkles
        count={graphics.quality === 'ultra' ? 240 : 120}
        scale={[110, 26, 110]}
        position={[0, 8, 18]}
        size={3.2}
        speed={0.35}
        opacity={0.55}
        color="#ffe6a8"
      />

      {/* Moonlight & Polar Ambient Fill */}
      <hemisphereLight args={['#8fb7ff', '#1e2c42', 0.65]} />
      <ambientLight intensity={0.28} color="#a4c2f4" />

      <directionalLight
        position={[-48, 64, -36]}
        intensity={1.55}
        color="#c6ddff"
        castShadow={graphics.shadows}
        shadow-mapSize-width={graphics.quality === 'ultra' ? 2048 : 1024}
        shadow-mapSize-height={graphics.quality === 'ultra' ? 2048 : 1024}
        shadow-camera-near={5}
        shadow-camera-far={185}
        shadow-camera-left={-75}
        shadow-camera-right={75}
        shadow-camera-top={75}
        shadow-camera-bottom={-75}
        shadow-bias={-0.0005}
      />

      {/* Warm Counter-Rim Light from Village & Horizon */}
      <directionalLight position={[42, 22, 48]} intensity={0.35} color="#ffd1a6" />

      {/* Deep Starfield */}
      <Stars radius={160} depth={70} count={3600} factor={4.5} saturation={0.35} fade speed={0.4} />

      {/* Glowing Full Winter Moon */}
      <group position={[-68, 72, -88]}>
        <mesh>
          <sphereGeometry args={[6.5, 32, 32]} />
          <meshBasicMaterial color="#eef5ff" />
        </mesh>
        <mesh>
          <sphereGeometry args={[9.2, 32, 32]} />
          <meshBasicMaterial color="#9cc6ff" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      </group>

      {/* Hero Christmas Star over the Mountain Summit */}
      <group ref={starRef} position={[0, 44, 92]}>
        <mesh>
          <octahedronGeometry args={[1.6, 0]} />
          <meshBasicMaterial color="#fff3c4" />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[1.1, 0]} />
          <meshBasicMaterial color="#ffd570" />
        </mesh>
        <mesh>
          <sphereGeometry args={[4.5, 24, 24]} />
          <meshBasicMaterial color="#ffe49e" transparent opacity={0.18} depthWrite={false} />
        </mesh>
        <pointLight color="#ffe394" intensity={4} distance={55} decay={1.5} />
      </group>

      {/* Aurora Borealis Curtains */}
      <mesh position={[0, 56, 35]} rotation={[0.18, 0.15, 0]} material={auroraMat1}>
        <planeGeometry args={[210, 42, 64, 16]} />
      </mesh>
      <mesh position={[-20, 62, -25]} rotation={[0.24, -0.45, 0]} material={auroraMat2}>
        <planeGeometry args={[220, 38, 64, 16]} />
      </mesh>

      {/* Realistic Falling Snowflakes */}
      <points ref={snowRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[snowData.positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.34}
          color="#f2f8ff"
          transparent
          opacity={0.82}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
