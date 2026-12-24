import { useEffect, useMemo, useRef } from 'react';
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
  const shootingStarRefs = useRef<Array<THREE.Group | null>>([]);

  const snowCount = useMemo(() => {
    const base = graphics.quality === 'high' ? 1400 : graphics.quality === 'performance' ? 500 : 850;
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

  // 100% GPU-driven snowfall shader: zero JS loops and zero buffer uploads per frame
  const snowMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPlayerPos: { value: new THREE.Vector3(0, 0, 121.5) },
          uColor: { value: new THREE.Color('#f2f8ff') },
          uOpacity: { value: 0.82 },
          uPointSize: { value: 18.0 },
        },
        vertexShader: `
          attribute float aSpeed;
          attribute float aPhase;
          uniform float uTime;
          uniform vec3 uPlayerPos;
          uniform float uPointSize;
          varying float vFade;
          void main() {
            float span = 140.0;
            float halfSpan = 70.0;
            float height = 44.0;
            vec3 p = position;
            p.x += uTime * 1.05 + sin(uTime * 0.9 + aPhase) * 1.4;
            p.y -= uTime * aSpeed;
            p.z += cos(uTime * 0.75 + aPhase) * 1.2;
            p.x = mod(p.x - uPlayerPos.x + halfSpan, span) - halfSpan + uPlayerPos.x;
            p.y = mod(p.y - (uPlayerPos.y - 4.0), height) + (uPlayerPos.y - 4.0);
            p.z = mod(p.z - uPlayerPos.z + halfSpan, span) - halfSpan + uPlayerPos.z;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float dist = max(1.0, -mv.z);
            gl_PointSize = clamp(uPointSize * (18.0 / dist), 1.5, 6.5);
            vFade = smoothstep(78.0, 22.0, dist);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vFade;
          void main() {
            vec2 c = gl_PointCoord - vec2(0.5);
            float r2 = dot(c, c);
            if (r2 > 0.25) discard;
            float soft = smoothstep(0.25, 0.04, r2);
            gl_FragColor = vec4(uColor, soft * uOpacity * vFade);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      auroraMat1.dispose();
      auroraMat2.dispose();
      snowMaterial.dispose();
    };
  }, [auroraMat1, auroraMat2, snowMaterial]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    auroraMat1.uniforms.uTime.value = t;
    auroraMat1.uniforms.uIntensity.value = 1.25;
    auroraMat2.uniforms.uTime.value = t * 0.8 + 12.0;
    auroraMat2.uniforms.uIntensity.value = 1.1;

    if (starRef.current) {
      starRef.current.rotation.z = t * 0.22;
      const pulse = 1 + Math.sin(t * 2.1) * 0.08;
      starRef.current.scale.setScalar(pulse);
    }

    const [px, py, pz] = useGameStore.getState().playerPosition;
    snowMaterial.uniforms.uTime.value = t;
    snowMaterial.uniforms.uPlayerPos.value.set(px, py, pz);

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
  const fogDensity = 0.0028;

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
        <planeGeometry args={[280, 48, 24, 6]} />
      </mesh>
      <mesh position={[-35, 66, -110]} rotation={[0.24, -0.45, 0]} material={auroraMat2}>
        <planeGeometry args={[260, 40, 24, 6]} />
      </mesh>
      {/* Prominent Entrance Vista Aurora Ribbon framed right above the SANTA DIVYAM arch */}
      <mesh position={[0, 38, 18]} rotation={[0.18, 0.08, 0]} material={auroraMat1}>
        <planeGeometry args={[175, 36, 24, 6]} />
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

      {/* GPU-driven Falling Snowflakes */}
      <points key={snowCount} frustumCulled={false} material={snowMaterial}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowData.positions, 3]} />
          <bufferAttribute attach="attributes-aSpeed" args={[snowData.speeds, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[snowData.phases, 1]} />
        </bufferGeometry>
      </points>
    </group>
  );
}
