import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { EnvironmentSky } from '../world/EnvironmentSky';
import { WinterKingdomWorld } from '../world/WinterKingdomWorld';
import { InstancedForest } from '../world/InstancedForest';
import { GrandPalaceFinale } from '../world/GrandPalaceFinale';
import { FestivalMagicFX } from '../world/FestivalMagicFX';
import { PlayerAndCamera } from '../player/PlayerAndCamera';
import { SnowFootprints } from '../player/SnowFootprints';
import { preloadExtendedGLTF } from '../world/WorldModel';
import { ALL_PRELOAD_ASSETS, computePreloadProgress } from '../world/assetManifest';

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
            timerRef.current = window.setTimeout(cb, 115);
          }
        };
        timerRef.current = window.setTimeout(poll, 10);
      } else {
        timerRef.current = window.setTimeout(cb, 115);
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
  const { gl } = useThree();
  const setAssetsReady = useGameStore((s) => s.setAssetsReady);
  const dbLoading = useGameStore((s) => s.dbLoading);
  const dbLoadingRef = useRef(dbLoading);
  dbLoadingRef.current = dbLoading;

  const progressStateRef = useRef({
    loaded: 0,
    total: ALL_PRELOAD_ASSETS.length as number,
    managerDone: false,
    ready: false,
  });

  useEffect(() => {
    let active = true;
    const manager = THREE.DefaultLoadingManager;
    const prevOnStart = manager.onStart;
    const prevOnProgress = manager.onProgress;
    const prevOnLoad = manager.onLoad;
    const prevOnError = manager.onError;

    const finish = () => {
      if (!active || progressStateRef.current.ready) return;
      progressStateRef.current.ready = true;
      setAssetsReady(true, 100);
    };

    const syncProgress = () => {
      if (!active || progressStateRef.current.ready) return;
      const { loaded, total, managerDone } = progressStateRef.current;
      const pct = computePreloadProgress(loaded, total, dbLoadingRef.current);
      if (managerDone && !dbLoadingRef.current) {
        finish();
      } else {
        setAssetsReady(false, pct);
      }
    };

    manager.onStart = (url, itemsLoaded, itemsTotal) => {
      progressStateRef.current.loaded = itemsLoaded;
      progressStateRef.current.total = Math.max(itemsTotal, ALL_PRELOAD_ASSETS.length);
      syncProgress();
      prevOnStart?.(url, itemsLoaded, itemsTotal);
    };

    manager.onProgress = (url, itemsLoaded, itemsTotal) => {
      progressStateRef.current.loaded = itemsLoaded;
      progressStateRef.current.total = Math.max(itemsTotal, ALL_PRELOAD_ASSETS.length);
      syncProgress();
      prevOnProgress?.(url, itemsLoaded, itemsTotal);
    };

    manager.onLoad = () => {
      progressStateRef.current.managerDone = true;
      syncProgress();
      prevOnLoad?.();
    };

    manager.onError = (url) => {
      prevOnError?.(url);
    };

    // Preload characters first, then buildings, props, and forest trees
    ALL_PRELOAD_ASSETS.forEach((src) => {
      preloadExtendedGLTF(src, gl);
    });

    const settleCheckId = window.setInterval(() => {
      if (!active || progressStateRef.current.ready) return;
      const { loaded, total, managerDone } = progressStateRef.current;
      if ((managerDone || (total > 0 && loaded >= total)) && !dbLoadingRef.current) {
        finish();
      }
    }, 150);

    // Hard safety cap so a single stalled external/network asset never blocks entry permanently
    const fallbackTimeoutId = window.setTimeout(() => {
      finish();
    }, 22000);

    return () => {
      active = false;
      window.clearInterval(settleCheckId);
      window.clearTimeout(fallbackTimeoutId);
      manager.onStart = prevOnStart;
      manager.onProgress = prevOnProgress;
      manager.onLoad = prevOnLoad;
      manager.onError = prevOnError;
    };
  }, [gl, setAssetsReady]);

  useEffect(() => {
    if (
      !dbLoading &&
      progressStateRef.current.managerDone &&
      !progressStateRef.current.ready
    ) {
      progressStateRef.current.ready = true;
      setAssetsReady(true, 100);
    }
  }, [dbLoading, setAssetsReady]);

  return null;
}

function PostEffects({ isSoftwareGl }: { isSoftwareGl: boolean }) {
  const graphics = useGameStore((s) => s.graphics);
  if (!graphics.bloom || isSoftwareGl) return null;

  return (
    <EffectComposer multisampling={0} resolutionScale={0.5}>
      <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.72} levels={3} />
      <Vignette eskil={false} offset={0.22} darkness={0.4} />
    </EffectComposer>
  );
}

export function ChristmasScene() {
  const graphics = useGameStore((s) => s.graphics);
  const introVideoActive = useGameStore((s) => s.introVideoActive);
  const phase = useGameStore((s) => s.phase);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const pauseCanvasLoop = isSoftwareGl || (phase === 'title' && introVideoActive);
  const dpr: [number, number] = isSoftwareGl
    ? [0.65, 0.75]
    : graphics.quality === 'performance'
      ? [0.75, 0.95]
      : graphics.quality === 'high'
        ? [1, 1.4]
        : [0.85, 1.05];

  return (
    <div className="canvas-layer">
      <Canvas
        frameloop={pauseCanvasLoop ? 'demand' : 'always'}
        shadows={graphics.shadows && !isSoftwareGl}
        dpr={dpr}
        camera={{ fov: 55, near: 0.25, far: 780, position: [0, 18, 134] }}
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
        <EnvironmentSky />
        <Suspense fallback={null}>
          <WinterKingdomWorld />
        </Suspense>
        <Suspense fallback={null}>
          <InstancedForest />
        </Suspense>
        <SnowFootprints />
        <Suspense fallback={null}>
          <GrandPalaceFinale />
        </Suspense>
        <FestivalMagicFX />
        <Suspense fallback={null}>
          <PlayerAndCamera />
        </Suspense>
        <PostEffects isSoftwareGl={isSoftwareGl} />
        <SoftwareWebGLPacer active={isSoftwareGl} />
        <PreloadProgressTracker />
      </Canvas>
    </div>
  );
}
