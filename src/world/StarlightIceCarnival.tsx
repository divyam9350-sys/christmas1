import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { soundEngine } from '../audio/SoundEngine';
import {
  BELL_BREAK_SCORE,
  KID_PUNCH_AT,
  getKidPhaseAtElapsed,
  type KidPhase,
} from '../game/carnivalRules';
import { getIceTextures, getWoodTexture } from '../graphics/proceduralTextures';
import { useGameStore } from '../state/useGameStore';
import { ICE_LEVEL, LAKE_CENTER, getTerrainHeight } from './terrainMath';
import { WorldModel } from './WorldModel';

export const LANTERN_PIER_POS: [number, number] = [88, 31.5];
export const BELL_TOSS_POS: [number, number] = [74.5, 40.5];

interface VillagerStyle {
  coatColor: string;
  scarfColor: string;
  hatColor: string;
  skinTone: string;
  prop?: 'cocoa' | 'bag' | 'none';
}

function CarnivalVillager({
  mode,
  style,
  phaseOffset = 0,
}: {
  mode: 'skate' | 'shopkeep' | 'shopper' | 'cheer';
  style: VillagerStyle;
  phaseOffset?: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phaseOffset;
    if (mode === 'skate') {
      const glide = Math.sin(t * 2.8);
      if (leftLegRef.current) leftLegRef.current.rotation.x = glide * 0.42;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -glide * 0.42;
      if (leftArmRef.current) leftArmRef.current.rotation.z = 0.28 + Math.sin(t * 2.8) * 0.14;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -0.28 - Math.sin(t * 2.8) * 0.14;
      if (rootRef.current) rootRef.current.rotation.z = Math.sin(t * 1.4) * 0.1;
    } else if (mode === 'shopkeep') {
      if (rightArmRef.current) rightArmRef.current.rotation.z = -2.35 + Math.sin(t * 4.5) * 0.35;
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.5) * 0.25;
    } else if (mode === 'cheer') {
      if (rootRef.current) rootRef.current.position.y = Math.abs(Math.sin(t * 4.2)) * 0.14;
      if (leftArmRef.current) leftArmRef.current.rotation.z = 2.25 + Math.sin(t * 6.5) * 0.3;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -2.25 - Math.sin(t * 6.5) * 0.3;
    } else {
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.1) * 0.22;
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 2.0) * 0.08;
    }
  });

  return (
    <group ref={rootRef}>
      <mesh ref={leftLegRef} position={[-0.1, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.44, 5, 8]} />
        <meshStandardMaterial color="#1f273d" roughness={0.85} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.1, 0.32, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.44, 5, 8]} />
        <meshStandardMaterial color="#1f273d" roughness={0.85} />
      </mesh>

      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.25, 0.68, 12]} />
        <meshStandardMaterial color={style.coatColor} roughness={0.75} />
      </mesh>

      <mesh position={[0, 1.24, 0]}>
        <torusGeometry args={[0.15, 0.05, 8, 16]} />
        <meshStandardMaterial color={style.scarfColor} roughness={0.7} />
      </mesh>

      <mesh ref={leftArmRef} position={[-0.22, 1.02, 0]} rotation={[0, 0, 0.25]} castShadow>
        <capsuleGeometry args={[0.055, 0.36, 5, 8]} />
        <meshStandardMaterial color={style.coatColor} roughness={0.75} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.22, 1.02, 0]} rotation={[0, 0, -0.25]} castShadow>
        <capsuleGeometry args={[0.055, 0.36, 5, 8]} />
        <meshStandardMaterial color={style.coatColor} roughness={0.75} />
      </mesh>

      {style.prop === 'cocoa' && (
        <mesh position={[0.26, 0.95, 0.16]}>
          <cylinderGeometry args={[0.06, 0.048, 0.14, 10]} />
          <meshStandardMaterial color="#d92b4b" emissive="#ffb05e" emissiveIntensity={0.25} />
        </mesh>
      )}
      {style.prop === 'bag' && (
        <mesh position={[-0.28, 0.68, 0.08]} castShadow>
          <boxGeometry args={[0.16, 0.22, 0.1]} />
          <meshStandardMaterial color="#f5cd73" roughness={0.5} />
        </mesh>
      )}

      <group ref={headRef} position={[0, 1.44, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color={style.skinTone} roughness={0.65} />
        </mesh>
        <mesh position={[-0.055, 0.02, 0.14]}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshBasicMaterial color="#181c2b" />
        </mesh>
        <mesh position={[0.055, 0.02, 0.14]}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshBasicMaterial color="#181c2b" />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.168, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color={style.hatColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.27, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#fff8e8" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function createPowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.save();
    ctx.translate(128, 128);
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 116 : 68;
      const a = (i * Math.PI) / spikes;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffdf4d';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ff2e55';
    ctx.stroke();

    ctx.fillStyle = '#c41034';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POW!', 0, 4);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScoreboardTexture(score: number, bellBroken: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bellBroken ? '#520c1a' : '#102446';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = bellBroken ? '#ff6978' : '#ffd873';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe59c';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(bellBroken ? 'BELL SHATTERED!' : 'BELL TOSS CHALLENGE', 256, 56);
    ctx.fillStyle = bellBroken ? '#ff91a4' : '#ffffff';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(
      bellBroken ? 'PRESS E TO REPAIR' : `SCORE: ${score} / ${BELL_BREAK_SCORE}`,
      256,
      118,
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function CarnivalKid({
  boothY,
  cheerTimerRef,
}: {
  boothY: number;
  cheerTimerRef: React.MutableRefObject<number>;
}) {
  const bellBroken = useGameStore((s) => s.bellBroken);

  const kidGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const lArmRef = useRef<THREE.Mesh>(null);
  const rArmRef = useRef<THREE.Mesh>(null);
  const lLegRef = useRef<THREE.Mesh>(null);
  const rLegRef = useRef<THREE.Mesh>(null);
  const tearGroupRef = useRef<THREE.Group>(null);
  const powSpriteRef = useRef<THREE.Sprite>(null);

  const powTex = useMemo(() => createPowTexture(), []);

  const breakElapsedRef = useRef(0);
  const punchFiredRef = useRef(false);
  const phaseRef = useRef<KidPhase>('idle');

  useEffect(() => {
    if (bellBroken) {
      breakElapsedRef.current = 0;
      punchFiredRef.current = false;
      phaseRef.current = 'crying';
      useGameStore.getState().showToast('OH NO! Score 100 — You Broke His Favorite Bell!');
    } else {
      breakElapsedRef.current = 0;
      punchFiredRef.current = false;
      phaseRef.current = 'idle';
    }
  }, [bellBroken]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const grp = kidGroupRef.current;
    if (!grp) return;

    if (bellBroken) {
      breakElapsedRef.current += dt;
    }

    const phase = getKidPhaseAtElapsed(
      bellBroken,
      breakElapsedRef.current,
      cheerTimerRef.current,
    );
    phaseRef.current = phase;

    if (phase === 'gone') {
      grp.visible = false;
      if (powSpriteRef.current) powSpriteRef.current.visible = false;
      return;
    }
    grp.visible = true;

    const homeX = 73.1;
    const homeZ = 38.0;
    const playerX = BELL_TOSS_POS[0];
    const playerZ = BELL_TOSS_POS[1];
    const playerY = getTerrainHeight(playerX, playerZ);
    const fleeEndX = 56.5;
    const fleeEndZ = 14.0;

    if (tearGroupRef.current) {
      tearGroupRef.current.visible = phase === 'crying' || phase === 'punching';
    }
    if (powSpriteRef.current) {
      const showPow =
        bellBroken &&
        breakElapsedRef.current >= KID_PUNCH_AT &&
        breakElapsedRef.current <= KID_PUNCH_AT + 0.65;
      powSpriteRef.current.visible = showPow;
      if (showPow) {
        const pp = (breakElapsedRef.current - KID_PUNCH_AT) / 0.65;
        const sc = (1 + Math.sin(pp * Math.PI) * 0.65) * 1.45;
        powSpriteRef.current.scale.set(sc, sc, 1);
        powSpriteRef.current.position.set(playerX - 0.15, playerY + 1.55, playerZ - 0.25);
      }
    }

    if (phase === 'idle') {
      grp.position.set(homeX, boothY + Math.sin(t * 2.2) * 0.03, homeZ);
      grp.rotation.set(0, 0.55, 0);
      grp.scale.setScalar(0.84);
      if (lArmRef.current) lArmRef.current.rotation.set(0, 0, 0.22);
      if (rArmRef.current) rArmRef.current.rotation.set(0, 0, -0.22);
      if (lLegRef.current) lLegRef.current.rotation.x = 0;
      if (rLegRef.current) rLegRef.current.rotation.x = 0;
      if (headGroupRef.current) headGroupRef.current.rotation.set(0, Math.sin(t * 1.6) * 0.18, 0);
    } else if (phase === 'cheer') {
      grp.position.set(homeX, boothY + Math.abs(Math.sin(t * 9.0)) * 0.24, homeZ);
      grp.rotation.set(0, 0.55, 0);
      grp.scale.setScalar(0.84);
      if (lArmRef.current) lArmRef.current.rotation.set(0, 0, 2.4 + Math.sin(t * 10) * 0.25);
      if (rArmRef.current) rArmRef.current.rotation.set(0, 0, -2.4 - Math.sin(t * 10) * 0.25);
    } else if (phase === 'crying') {
      grp.position.set(homeX + Math.sin(t * 26) * 0.03, boothY, homeZ);
      grp.rotation.set(0.22, 0.55, Math.sin(t * 18) * 0.08);
      grp.scale.setScalar(0.84);
      if (lArmRef.current) lArmRef.current.rotation.set(-1.95, 0, -0.35);
      if (rArmRef.current) rArmRef.current.rotation.set(-1.95, 0, 0.35);
      if (headGroupRef.current) {
        headGroupRef.current.rotation.set(0.32, Math.sin(t * 16) * 0.25, 0);
      }
      if (tearGroupRef.current) {
        tearGroupRef.current.children.forEach((tear, idx) => {
          const cyc = (t * 2.4 + idx * 0.18) % 1;
          const side = idx % 2 === 0 ? -1 : 1;
          tear.position.set(side * (0.1 + cyc * 0.48), 1.45 - cyc * cyc * 0.72, 0.16 + cyc * 0.22);
          tear.scale.setScalar(Math.max(0.2, 1 - cyc * 0.7));
        });
      }
    } else if (phase === 'punching') {
      const el = breakElapsedRef.current;
      if (el < KID_PUNCH_AT) {
        const p = THREE.MathUtils.clamp((el - 1.9) / (KID_PUNCH_AT - 1.9), 0, 1);
        const cx = THREE.MathUtils.lerp(homeX, playerX - 0.55, p);
        const cz = THREE.MathUtils.lerp(homeZ, playerZ - 0.55, p);
        const cy = getTerrainHeight(cx, cz) + Math.abs(Math.sin(t * 16)) * 0.12;
        grp.position.set(cx, cy, cz);
        grp.rotation.set(0.15, Math.atan2(playerX - cx, playerZ - cz), 0);
        if (lLegRef.current) lLegRef.current.rotation.x = Math.sin(t * 18) * 0.75;
        if (rLegRef.current) rLegRef.current.rotation.x = -Math.sin(t * 18) * 0.75;
        if (rArmRef.current) rArmRef.current.rotation.set(0.8, 0, -0.3);
        if (lArmRef.current) lArmRef.current.rotation.set(-0.9, 0, 0.3);
      } else {
        if (!punchFiredRef.current) {
          punchFiredRef.current = true;
          soundEngine.playComicPunch();
          useGameStore.getState().triggerPunchImpact();
          useGameStore.getState().showToast('POW! The kid punched you and ran away!');
        }
        const leap = Math.sin(((el - KID_PUNCH_AT) / 0.4) * Math.PI);
        grp.position.set(
          playerX - 0.52,
          playerY + Math.max(0, leap) * 0.45,
          playerZ - 0.52,
        );
        grp.rotation.set(-0.1, Math.atan2(0.52, 0.52), 0);
        if (rArmRef.current) rArmRef.current.rotation.set(-1.65, 0, 0.15);
        if (lArmRef.current) lArmRef.current.rotation.set(0.55, 0, 0.35);
      }
    } else if (phase === 'fleeing') {
      const p = THREE.MathUtils.clamp((breakElapsedRef.current - 3.15) / (8.2 - 3.15), 0, 1);
      const cx = THREE.MathUtils.lerp(playerX - 0.52, fleeEndX, p);
      const cz = THREE.MathUtils.lerp(playerZ - 0.52, fleeEndZ, p);
      const cy = getTerrainHeight(cx, cz) + Math.abs(Math.sin(t * 20)) * 0.15;
      grp.position.set(cx, cy, cz);
      grp.rotation.set(0.2, Math.atan2(fleeEndX - cx, fleeEndZ - cz), 0);
      grp.scale.setScalar(0.84 * (1 - p * 0.72));
      if (lLegRef.current) lLegRef.current.rotation.x = Math.sin(t * 22) * 0.85;
      if (rLegRef.current) rLegRef.current.rotation.x = -Math.sin(t * 22) * 0.85;
      if (lArmRef.current) lArmRef.current.rotation.set(-2.4, 0, 0.4 + Math.sin(t * 16) * 0.4);
      if (rArmRef.current) rArmRef.current.rotation.set(-2.4, 0, -0.4 - Math.sin(t * 16) * 0.4);
    }
  });

  return (
    <>
      <group ref={kidGroupRef} position={[73.1, boothY, 38.0]} scale={[0.84, 0.84, 0.84]}>
        <mesh ref={lLegRef} position={[-0.09, 0.3, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.4, 5, 8]} />
          <meshStandardMaterial color="#1d2c49" roughness={0.85} />
        </mesh>
        <mesh ref={rLegRef} position={[0.09, 0.3, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.4, 5, 8]} />
          <meshStandardMaterial color="#1d2c49" roughness={0.85} />
        </mesh>

        <mesh position={[0, 0.82, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.22, 0.62, 12]} />
          <meshStandardMaterial color="#d92b43" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.12, 0]}>
          <torusGeometry args={[0.14, 0.045, 8, 16]} />
          <meshStandardMaterial color="#ffd466" roughness={0.7} />
        </mesh>

        <mesh ref={lArmRef} position={[-0.21, 0.94, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.32, 5, 8]} />
          <meshStandardMaterial color="#d92b43" roughness={0.7} />
        </mesh>
        <mesh ref={rArmRef} position={[0.21, 0.94, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.32, 5, 8]} />
          <meshStandardMaterial color="#d92b43" roughness={0.7} />
        </mesh>

        <group ref={headGroupRef} position={[0, 1.32, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.175, 12, 12]} />
            <meshStandardMaterial color="#f5c6aa" roughness={0.65} />
          </mesh>
          <mesh position={[-0.06, 0.03, 0.15]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshBasicMaterial color="#141824" />
          </mesh>
          <mesh position={[0.06, 0.03, 0.15]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshBasicMaterial color="#141824" />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <sphereGeometry args={[0.184, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#1f6f54" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#ffd56b" roughness={0.7} />
          </mesh>
        </group>

        <group ref={tearGroupRef} visible={false}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshStandardMaterial
                color="#7be0ff"
                emissive="#45bfff"
                emissiveIntensity={1.6}
                roughness={0.1}
              />
            </mesh>
          ))}
        </group>
      </group>

      <sprite ref={powSpriteRef} visible={false} scale={[1.5, 1.5, 1]}>
        <spriteMaterial map={powTex} transparent depthWrite={false} />
      </sprite>
    </>
  );
}

export function StarlightIceCarnival() {
  const iceTex = useMemo(() => getIceTextures(5), []);
  const woodTex = useMemo(() => getWoodTexture('#5c3924', 2, 3), []);

  const lanternsReleased = useGameStore((s) => s.lanternsReleased);
  const carnivalScore = useGameStore((s) => s.carnivalScore);
  const carnivalThrowSeq = useGameStore((s) => s.carnivalThrowSeq);
  const bellBroken = useGameStore((s) => s.bellBroken);

  const scoreSignTex = useMemo(
    () => createScoreboardTexture(carnivalScore, bellBroken),
    [carnivalScore, bellBroken],
  );

  const fountainRingRef = useRef<THREE.Group>(null);
  const lanternRefs = useRef<Array<THREE.Group | null>>([]);
  const skaterRefs = useRef<Array<THREE.Group | null>>([]);
  const snowballRef = useRef<THREE.Mesh>(null);
  const targetBellRef = useRef<THREE.Group>(null);
  const hitRingRef = useRef<THREE.Mesh>(null);

  const lastThrowSeqRef = useRef(carnivalThrowSeq);
  const tossAnimRef = useRef(0);
  const cheerTimerRef = useRef(0);
  const [showHitRing, setShowHitRing] = useState(false);

  const activeLanternCount = Math.min(12, lanternsReleased);

  useEffect(() => {
    if (carnivalThrowSeq > lastThrowSeqRef.current) {
      lastThrowSeqRef.current = carnivalThrowSeq;
      tossAnimRef.current = 1.0;
      cheerTimerRef.current = 2.0;
      setShowHitRing(true);
    }
  }, [carnivalThrowSeq]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (fountainRingRef.current) {
      fountainRingRef.current.rotation.y = t * 0.55;
    }

    if (cheerTimerRef.current > 0) {
      cheerTimerRef.current = Math.max(0, cheerTimerRef.current - dt);
    }

    const skaterPaths = [
      { rx: 8.5, rz: 6.2, speed: 0.48, phase: 0 },
      { rx: 12.2, rz: 10.5, speed: -0.36, phase: 2.1 },
      { rx: 6.4, rz: 11.8, speed: 0.54, phase: 4.2 },
    ];
    skaterPaths.forEach((sp, i) => {
      const grp = skaterRefs.current[i];
      if (!grp) return;
      const a = t * sp.speed + sp.phase;
      const x = LAKE_CENTER[0] + Math.cos(a) * sp.rx;
      const z = LAKE_CENTER[1] + Math.sin(a) * sp.rz;
      const dx = -Math.sin(a) * sp.rx * sp.speed;
      const dz = Math.cos(a) * sp.rz * sp.speed;
      grp.position.set(x, ICE_LEVEL + 0.03, z);
      grp.rotation.y = Math.atan2(dx, dz);
    });

    if (tossAnimRef.current > 0) {
      tossAnimRef.current = Math.max(0, tossAnimRef.current - dt * 1.85);
      const p = 1 - tossAnimRef.current;
      if (snowballRef.current) {
        snowballRef.current.visible = p < 0.72;
        const flight = Math.min(1, p / 0.72);
        snowballRef.current.position.set(
          THREE.MathUtils.lerp(BELL_TOSS_POS[0], 71.5, flight),
          getTerrainHeight(74.5, 40.5) + 1.2 + Math.sin(flight * Math.PI) * 1.65,
          THREE.MathUtils.lerp(BELL_TOSS_POS[1], 37.5, flight),
        );
      }
      if (targetBellRef.current && !bellBroken) {
        targetBellRef.current.rotation.z = Math.sin(p * Math.PI * 7) * 0.52 * (1 - p);
      }
      if (hitRingRef.current) {
        const ringP = Math.max(0, (p - 0.55) / 0.45);
        hitRingRef.current.visible = ringP > 0;
        hitRingRef.current.scale.setScalar(0.3 + ringP * 2.4);
      }
      if (tossAnimRef.current === 0) {
        setShowHitRing(false);
      }
    } else if (snowballRef.current) {
      snowballRef.current.visible = false;
    }

    lanternRefs.current.forEach((grp, idx) => {
      if (!grp || idx >= activeLanternCount) return;
      const cycle = (t * 1.4 + idx * 1.7) % 18;
      grp.position.set(
        LANTERN_PIER_POS[0] + Math.sin(t * 0.6 + idx * 2.1) * (1.2 + idx * 0.45),
        ICE_LEVEL + 1.5 + cycle * 2.1,
        LANTERN_PIER_POS[1] + Math.cos(t * 0.5 + idx * 1.9) * (1.2 + idx * 0.35),
      );
      grp.rotation.y = t * 0.4 + idx;
    });
  });

  const gazeboY = getTerrainHeight(70, 50);
  const boothY = getTerrainHeight(71.5, 37.5);
  const marketY = getTerrainHeight(97.5, 36.0);

  return (
    <group name="StarlightIceCarnival">
      {/* Shimmering Ice Skating Rink */}
      <mesh
        position={[LAKE_CENTER[0], ICE_LEVEL, LAKE_CENTER[1]]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[19.5, 48]} />
        <meshPhysicalMaterial
          map={iceTex.map}
          normalMap={iceTex.normalMap}
          normalScale={new THREE.Vector2(0.32, 0.32)}
          roughness={0.14}
          metalness={0.08}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
          reflectivity={0.9}
          color="#a8dcff"
        />
      </mesh>

      {/* Center Rotating Crystal Ice Fountain */}
      <group position={[LAKE_CENTER[0], ICE_LEVEL, LAKE_CENTER[1]]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[1.9, 2.2, 0.9, 16]} />
          <meshStandardMaterial color="#b7e2ff" roughness={0.25} metalness={0.15} />
        </mesh>
        <group ref={fountainRingRef}>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.1, 1.5, Math.sin(a) * 1.1]} rotation={[0.25, a, 0]}>
                <octahedronGeometry args={[0.42, 0]} />
                <meshStandardMaterial
                  color="#96ecff"
                  emissive="#45d2ff"
                  emissiveIntensity={1.6}
                  roughness={0.15}
                />
              </mesh>
            );
          })}
          <mesh position={[0, 2.5, 0]}>
            <octahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial
              color="#ffe9a6"
              emissive="#ffca54"
              emissiveIntensity={2.0}
              roughness={0.15}
            />
          </mesh>
        </group>
        <Sparkles count={24} scale={[4, 3.5, 4]} position={[0, 2.0, 0]} size={2.8} color="#9eeaff" />
      </group>

      {/* 3 Ice Skaters Gliding Around the Rink */}
      {[
        { coatColor: '#c92a49', scarfColor: '#ffd466', hatColor: '#f6f8fc', skinTone: '#f4c7ab' },
        { coatColor: '#2567a8', scarfColor: '#ff7092', hatColor: '#ffd166', skinTone: '#eab595' },
        { coatColor: '#1f7a5a', scarfColor: '#ffe082', hatColor: '#c92a49', skinTone: '#f6d1b6' },
      ].map((s, idx) => (
        <group
          key={idx}
          ref={(el) => {
            skaterRefs.current[idx] = el;
          }}
        >
          <CarnivalVillager mode="skate" style={s} phaseOffset={idx * 1.7} />
        </group>
      ))}

      {/* Festive Carnival String-Light Posts circling the Rink */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2 + 0.35;
        const px = LAKE_CENTER[0] + Math.cos(a) * 17.8;
        const pz = LAKE_CENTER[1] + Math.sin(a) * 17.8;
        return (
          <group key={i} position={[px, ICE_LEVEL, pz]}>
            <mesh position={[0, 1.8, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.1, 3.6, 8]} />
              <meshStandardMaterial map={woodTex} roughness={0.85} />
            </mesh>
            <mesh position={[0, 3.7, 0]}>
              <sphereGeometry args={[0.22, 10, 10]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ffd878' : '#ff8ca6'}
                emissive={i % 2 === 0 ? '#ffc045' : '#ff5277'}
                emissiveIntensity={2.8}
              />
            </mesh>
          </group>
        );
      })}

      {/* Carnival Holiday Cocoa & Gift Market Stall [97.5, 36.0] */}
      <group position={[97.5, marketY, 36.0]} rotation={[0, -0.82, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[4.2, 1.1, 1.6]} />
          <meshStandardMaterial map={woodTex} roughness={0.82} />
        </mesh>
        {[-1.9, 1.9].map((px, i) => (
          <mesh key={i} position={[px, 1.75, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 2.4, 8]} />
            <meshStandardMaterial map={woodTex} />
          </mesh>
        ))}
        <mesh position={[0, 2.95, 0.1]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[4.5, 0.25, 2.1]} />
          <meshStandardMaterial color="#b71c32" roughness={0.55} />
        </mesh>
        {[-1.5, -0.5, 0.5, 1.5].map((bx, i) => (
          <mesh key={i} position={[bx, 2.75, 1.1]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#ffe599' : '#80f5d0'}
              emissive={i % 2 === 0 ? '#ffc247' : '#40e0b0'}
              emissiveIntensity={2.5}
            />
          </mesh>
        ))}
        <WorldModel src="/world/props/christmas-fruitcake.glb" position={[-0.7, 1.12, 0.1]} targetHeight={0.42} />
        <mesh position={[0.6, 1.25, 0.15]} castShadow>
          <boxGeometry args={[0.36, 0.28, 0.36]} />
          <meshStandardMaterial color="#f5cd73" roughness={0.35} />
        </mesh>
        <mesh position={[1.2, 1.22, -0.05]} castShadow>
          <boxGeometry args={[0.28, 0.22, 0.28]} />
          <meshStandardMaterial color="#218c62" roughness={0.4} />
        </mesh>

        <group position={[0, 0, -0.45]}>
          <CarnivalVillager
            mode="shopkeep"
            style={{ coatColor: '#1e6e50', scarfColor: '#ffd466', hatColor: '#c92a49', skinTone: '#f4c7ab' }}
          />
        </group>

        <group position={[-1.0, 0, 1.55]} rotation={[0, 2.8, 0]}>
          <CarnivalVillager
            mode="shopper"
            style={{
              coatColor: '#7a2e7d',
              scarfColor: '#ff9ebb',
              hatColor: '#ffe082',
              skinTone: '#f2bfa2',
              prop: 'cocoa',
            }}
            phaseOffset={0.8}
          />
        </group>
        <group position={[1.15, 0, 1.6]} rotation={[0, -2.75, 0]}>
          <CarnivalVillager
            mode="shopper"
            style={{
              coatColor: '#2d5c9e',
              scarfColor: '#ffe28a',
              hatColor: '#b71c32',
              skinTone: '#e6b090',
              prop: 'bag',
            }}
            phaseOffset={2.2}
          />
        </group>
      </group>

      {/* Spectators Beside Snowball Bell-Toss Booth */}
      <group position={[69.6, getTerrainHeight(69.6, 42.6), 42.6]} rotation={[0, 2.2, 0]}>
        <CarnivalVillager
          mode="cheer"
          style={{
            coatColor: '#d96b27',
            scarfColor: '#fff3c4',
            hatColor: '#1e6e50',
            skinTone: '#f4c7ab',
            prop: 'cocoa',
          }}
          phaseOffset={0.4}
        />
      </group>
      <group position={[76.4, getTerrainHeight(76.4, 36.2), 36.2]} rotation={[0, -0.7, 0]}>
        <CarnivalVillager
          mode="shopper"
          style={{
            coatColor: '#277da1',
            scarfColor: '#ff6f91',
            hatColor: '#ffe082',
            skinTone: '#e8b395',
            prop: 'bag',
          }}
          phaseOffset={1.9}
        />
      </group>

      {/* Warm Shore Gazebo & Cozy Campfire */}
      <WorldModel
        src="/world/north-atlantic/GLB/Mid/SM_LeanTo_Assembled_Realistic_Mid.glb"
        position={[69, gazeboY, 50]}
        rotation={[0, 1.35, 0]}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Mid/SM_Campfire_Assembled_Realistic_Mid.glb"
        position={[72.5, getTerrainHeight(72.5, 50.5), 50.5]}
      />
      <WorldModel
        src="/world/north-atlantic/GLB/Mid/SM_RockingChair_Realistic_Mid.glb"
        position={[70.5, getTerrainHeight(70.5, 48.2), 48.2]}
        rotation={[0, 1.1, 0]}
      />
      <WorldModel
        src="/world/props/melting-snowman.glb"
        position={[74.2, getTerrainHeight(74.2, 54.5), 54.5]}
        rotation={[0, -0.8, 0]}
        targetHeight={2.05}
      />

      {/* Snowball Bell-Toss Carnival Booth [71.5, 37.5] */}
      <group position={[71.5, boothY, 37.5]} rotation={[0, 0.65, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[3.0, 1.1, 1.2]} />
          <meshStandardMaterial color="#8f1c2e" roughness={0.75} />
        </mesh>
        {[-1.35, 1.35].map((px, i) => (
          <mesh key={i} position={[px, 1.75, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
            <meshStandardMaterial map={woodTex} />
          </mesh>
        ))}
        <mesh position={[0, 2.95, 0]} castShadow>
          <boxGeometry args={[3.2, 0.28, 1.4]} />
          <meshStandardMaterial color="#f5cd73" roughness={0.5} />
        </mesh>

        <mesh position={[0, 3.55, 0.05]}>
          <boxGeometry args={[2.8, 0.88, 0.12]} />
          <meshStandardMaterial color="#2c1914" />
        </mesh>
        <mesh position={[0, 3.55, 0.12]}>
          <planeGeometry args={[2.68, 0.8]} />
          <meshStandardMaterial
            map={scoreSignTex}
            emissiveMap={scoreSignTex}
            emissive="#ffffff"
            emissiveIntensity={0.65}
          />
        </mesh>

        {!bellBroken ? (
          <group ref={targetBellRef} position={[0, 2.05, 0]}>
            <WorldModel src="/world/props/christmas-bell-pair.glb" targetHeight={0.95} />
          </group>
        ) : (
          <group position={[0, 1.22, 0.1]}>
            <mesh position={[-0.36, 0, 0.05]} rotation={[0.4, 0.2, 0.9]} castShadow>
              <coneGeometry args={[0.24, 0.36, 10, 1, false, 0, Math.PI]} />
              <meshStandardMaterial color="#d49b35" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0.34, 0, -0.05]} rotation={[-0.35, -0.4, -1.05]} castShadow>
              <coneGeometry args={[0.24, 0.36, 10, 1, false, Math.PI, Math.PI]} />
              <meshStandardMaterial color="#b88128" metalness={0.8} roughness={0.35} />
            </mesh>
          </group>
        )}

        <mesh ref={hitRingRef} visible={showHitRing} position={[0, 2.0, 0.25]}>
          <ringGeometry args={[0.36, 0.48, 24]} />
          <meshBasicMaterial color="#ffe484" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>

      <CarnivalKid boothY={boothY} cheerTimerRef={cheerTimerRef} />

      <mesh ref={snowballRef} visible={false}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial color="#ffffff" emissive="#d8f0ff" emissiveIntensity={0.6} />
      </mesh>

      {/* Sky Lantern Launch Pier [88, 31.5] */}
      <group position={[LANTERN_PIER_POS[0], ICE_LEVEL + 0.08, LANTERN_PIER_POS[1]]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.8, 0.18, 2.6]} />
          <meshStandardMaterial map={woodTex} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.28, 0.24, 0.5, 12]} />
          <meshStandardMaterial color="#ffd578" emissive="#ff9f3b" emissiveIntensity={2.2} />
        </mesh>
      </group>

      {Array.from({ length: activeLanternCount }).map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            lanternRefs.current[idx] = el;
          }}
        >
          <mesh>
            <cylinderGeometry args={[0.26, 0.2, 0.44, 10]} />
            <meshStandardMaterial color="#ffe49e" emissive="#ffa73b" emissiveIntensity={2.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
