import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { createAuroraMaterial } from '../graphics/shaders';
import { useGameStore } from '../state/useGameStore';

export function EnvironmentSky() {
  const graphics = useGameStore((s) => s.graphics);

  const auroraMat1 = useMemo(() => createAuroraMaterial(), []);
  const auroraMat2 = useMemo(() => createAuroraMaterial(), []);
  const starRef = useRef<THREE.Group>(null);
  const snowRef = useRef<THREE.Points>(null);
  const shootingStarRefs = useRef<Array<THREE.Group | null>>([]);

  const snowCount = useMemo(() => {
    const base = graphics.quality === 'high' ? 1400 : 850;
    return Math.max(200, Math.round(base * graphics.snowIntensity));
  }, [graphics.quality, graphics.snowIntensity]);

  const snowData = useMemo(() => {
    const positions = new Float32Array(snowCount * 3);
    const speeds = new Float32Array(snowCount);
    const phases = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = Math.random() * 44;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
      speeds[i] = 1.8 + Math.random() * 2.2;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, [snowCount]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    auroraMat1.uniforms.uTime.value = t;
    auroraMat1.uniforms.uIntensity.value = 1.1;
    auroraMat2.uniforms.uTime.value = t * 0.8 + 12.0;
    auroraMat2.uniforms.uIntensity.value = 0.9;

    if (starRef.current) {
      starRef.current.rotation.z = t * 0.22;
      const pulse = 1 + Math.sin(t * 2.1) * 0.08;
      starRef.current.scale.setScalar(pulse);
    }

    if (snowRef.current) {
      const [px, py, pz] = useGameStore.getState().playerPosition;
      const posAttr = snowRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const halfSpan = 70;

      for (let i = 0; i < snowCount; i++) {
        const idx = i * 3;
        arr[idx] += (1.05 + Math.sin(t * 0.9 + snowData.phases[i]) * 0.55) * dt;
        arr[idx + 1] -= snowData.speeds[i] * dt;
        arr[idx + 2] += Math.cos(t * 0.75 + snowData.phases[i]) * 0.45 * dt;

        // Keep snow volume seamlessly centered around Priiiii across the entire Winter Kingdom
        if (arr[idx + 1] < py - 4) {
          arr[idx + 1] = py + 36 + Math.random() * 8;
          arr[idx] = px + (Math.random() - 0.5) * halfSpan * 2;
          arr[idx + 2] = pz + (Math.random() - 0.5) * halfSpan * 2;
        }
        if (arr[idx] > px + halfSpan) arr[idx] -= halfSpan * 2;
        else if (arr[idx] < px - halfSpan) arr[idx] += halfSpan * 2;
        if (arr[idx + 2] > pz + halfSpan) arr[idx + 2] -= halfSpan * 2;
        else if (arr[idx + 2] < pz - halfSpan) arr[idx + 2] += halfSpan * 2;
      }
      posAttr.needsUpdate = true;
    }

    // 3 periodic shooting stars streaking diagonally across the winter sky
    shootingStarRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const period = 7.5 + idx * 3.1;
      const cyc = (t + idx * 2.6) % period;
      const active = cyc < 1.35;
      grp.visible = active;
      if (active) {
        const p = cyc / 1.35;
        const startX = -75 + idx * 65;
        const startY = 74 + idx * 8;
        const startZ = -155 - idx * 14;
        grp.position.set(startX + p * 68, startY - p * 26, startZ + p * 16);
        const fade = Math.sin(p * Math.PI);
        grp.scale.set(0.6 + fade * 0.7, 0.6 + fade * 0.7, 1 + fade * 1.4);
      }
    });
  });

  const fogColor = '#091529';
  const fogDensity = 0.0052;

  return (
    <group>
      <color attach="background" args={[fogColor]} />
      <fogExp2 attach="fog" args={[fogColor, fogDensity]} />

      {/* Baked Procedural IBL Environment for snowy speculars & palace reflections */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#284c87"
          position={[0, 35, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[120, 120, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#34e8b4"
          position={[0, 28, -40]}
          rotation={[Math.PI / 3, 0, 0]}
          scale={[80, 22, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2.6}
          color="#ffd089"
          position={[0, 4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[90, 90, 1]}
        />
        <Lightformer
          form="circle"
          intensity={3.2}
          color="#dcebff"
          position={[-40, 45, -50]}
          scale={[25, 25, 1]}
        />
      </Environment>

      {/* Ambient Holiday Sparkles over Christmas Town & Palace */}
      <Sparkles
        count={graphics.quality === 'high' ? 140 : 80}
        scale={[150, 26, 220]}
        position={[0, 10, -25]}
        size={3.0}
        speed={0.3}
        opacity={0.5}
        color="#ffe6a8"
      />

      {/* Moonlight & Polar Ambient Fill */}
      <hemisphereLight args={['#94bcff', '#1e2c42', 0.72]} />
      <ambientLight intensity={0.32} color="#a4c2f4" />

      <directionalLight
        position={[-55, 76, 48]}
        intensity={1.55}
        color="#cfe2ff"
        castShadow={graphics.shadows}
        shadow-mapSize-width={graphics.quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={graphics.quality === 'high' ? 2048 : 1024}
        shadow-camera-near={10}
        shadow-camera-far={280}
        shadow-camera-left={-130}
        shadow-camera-right={130}
        shadow-camera-top={130}
        shadow-camera-bottom={-130}
        shadow-bias={-0.0005}
      />

      {/* Warm Counter-Rim Light */}
      <directionalLight position={[48, 26, -70]} intensity={0.38} color="#ffd1a6" />

      {/* Deep Starfield */}
      <Stars radius={210} depth={70} count={2600} factor={4.2} saturation={0.35} fade speed={0.3} />

      {/* Glowing Full Winter Moon */}
      <group position={[-85, 78, -145]}>
        <mesh>
          <sphereGeometry args={[7.0, 24, 24]} />
          <meshBasicMaterial color="#eef5ff" />
        </mesh>
        <mesh>
          <sphereGeometry args={[10.5, 24, 24]} />
          <meshBasicMaterial color="#9cc6ff" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      </group>

      {/* Hero Christmas Star over Grand Christmas Palace */}
      <group ref={starRef} position={[0, 48, -165]}>
        <mesh>
          <octahedronGeometry args={[1.8, 0]} />
          <meshBasicMaterial color="#fff3c4" />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[1.25, 0]} />
          <meshBasicMaterial color="#ffd570" />
        </mesh>
        <mesh>
          <sphereGeometry args={[5.0, 20, 20]} />
          <meshBasicMaterial color="#ffe49e" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      </group>

      {/* Aurora Borealis Curtains */}
      <mesh position={[0, 60, -190]} rotation={[0.16, 0.1, 0]} material={auroraMat1}>
        <planeGeometry args={[280, 48, 48, 12]} />
      </mesh>
      <mesh position={[-35, 66, -110]} rotation={[0.24, -0.45, 0]} material={auroraMat2}>
        <planeGeometry args={[260, 40, 48, 12]} />
      </mesh>

      {/* Shooting Stars */}
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          ref={(el) => {
            shootingStarRefs.current[i] = el;
          }}
          rotation={[0.25, 0.2, -0.36]}
          visible={false}
        >
          <mesh>
            <sphereGeometry args={[0.38, 8, 8]} />
            <meshBasicMaterial color="#fff9df" />
          </mesh>
          <mesh position={[-4.5, 1.6, -0.5]} rotation={[0, 0, -0.36]}>
            <cylinderGeometry args={[0.04, 0.28, 9.5, 6]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? '#ffe599' : '#96ebff'}
              transparent
              opacity={0.72}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* Realistic Falling Snowflakes */}
      <points ref={snowRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.35}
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
