import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { EnvironmentSky } from '../world/EnvironmentSky';
import { WinterKingdomWorld } from '../world/WinterKingdomWorld';
import { InstancedForest } from '../world/InstancedForest';
import { GrandPalaceFinale } from '../world/GrandPalaceFinale';
import { PlayerAndCamera } from '../player/PlayerAndCamera';
import { SnowFootprints } from '../player/SnowFootprints';

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!ctx) return true;
    const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER),
    );
    ctx.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function SoftwareWebGLPacer({ active }: { active: boolean }) {
  const { gl, invalidate } = useThree();
  const timerRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const afterDraw = (cb: () => void) => {
      const ctx = gl.getContext() as WebGL2RenderingContext;
      if (ctx && typeof ctx.fenceSync === 'function') {
        const sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        ctx.flush();
        const poll = () => {
          if (cancelled) {
            if (sync) ctx.deleteSync(sync);
            return;
          }
          const state = sync ? ctx.getSyncParameter(sync, ctx.SYNC_STATUS) : ctx.SIGNALED;
          if (state === ctx.UNSIGNALED) {
            timerRef.current = window.setTimeout(poll, 8);
          } else {
            if (sync) ctx.deleteSync(sync);
            timerRef.current = window.setTimeout(cb, 85);
          }
        };
        timerRef.current = window.setTimeout(poll, 8);
      } else {
        timerRef.current = window.setTimeout(cb, 85);
      }
    };

    const tick = () => {
      if (cancelled) return;
      invalidate();
      requestAnimationFrame(() => {
        if (!cancelled) {
          afterDraw(tick);
        }
      });
    };

    timerRef.current = window.setTimeout(tick, 40);
    return () => {
      cancelled = true;
      window.clearTimeout(timerRef.current);
    };
  }, [active, gl, invalidate]);

  return null;
}

function PreloadProgressTracker() {
  const setAssetsReady = useGameStore((s) => s.setAssetsReady);

  useEffect(() => {
    let active = true;
    const startMs = performance.now();

    const tickId = window.setInterval(() => {
      if (!active) return;
      const elapsed = performance.now() - startMs;
      const pct = Math.min(99, Math.round((elapsed / 700) * 95));
      setAssetsReady(false, pct);
    }, 120);

    const readyId = window.setTimeout(() => {
      if (!active) return;
      window.clearInterval(tickId);
      setAssetsReady(true, 100);
    }, 700);

    return () => {
      active = false;
      window.clearInterval(tickId);
      window.clearTimeout(readyId);
    };
  }, [setAssetsReady]);

  return null;
}

function PostEffects({ isSoftwareGl }: { isSoftwareGl: boolean }) {
  const graphics = useGameStore((s) => s.graphics);
  if (!graphics.bloom || isSoftwareGl) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={0.82} intensity={0.78} />
      <Vignette eskil={false} offset={0.22} darkness={0.42} />
    </EffectComposer>
  );
}

export function ChristmasScene() {
  const graphics = useGameStore((s) => s.graphics);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const dpr: [number, number] = isSoftwareGl
    ? [0.65, 0.75]
    : graphics.quality === 'high'
      ? [1, 1.5]
      : [0.85, 1.15];

  return (
    <div className="canvas-layer">
      <Canvas
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        shadows={graphics.shadows && !isSoftwareGl}
        dpr={dpr}
        camera={{ fov: 55, near: 0.25, far: 420, position: [0, 18, 134] }}
        gl={{
          antialias: !isSoftwareGl && graphics.quality === 'high',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }}
      >
        <Suspense fallback={null}>
          <EnvironmentSky />
          <WinterKingdomWorld />
          <InstancedForest />
          <SnowFootprints />
          <GrandPalaceFinale />
          <PlayerAndCamera />
          <PostEffects isSoftwareGl={isSoftwareGl} />
          <SoftwareWebGLPacer active={isSoftwareGl} />
          <PreloadProgressTracker />
        </Suspense>
      </Canvas>
    </div>
  );
}
