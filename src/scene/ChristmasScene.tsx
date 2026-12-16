import { Suspense, lazy } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { EnvironmentSky } from '../world/EnvironmentSky';
import { TerrainAndLake } from '../world/TerrainAndLake';
import { ChristmasVillage } from '../world/ChristmasVillage';
import { ChristmasCastle } from '../world/ChristmasCastle';
import { SantasWorkshop } from '../world/SantasWorkshop';
import { MountainSummit } from '../world/MountainSummit';
import { QuestCollectibles } from '../world/QuestCollectibles';
import { FlyingSleighCutscene } from '../world/FlyingSleighCutscene';
import { PlayerAndCamera } from '../player/PlayerAndCamera';
import { WinterAssetLandmarks } from '../world/WinterAssetLandmarks';

const LazyMemoryUniverse = lazy(() =>
  import('../world/MemoryUniverse').then((m) => ({ default: m.MemoryUniverse })),
);

function PostEffects() {
  const graphics = useGameStore((s) => s.graphics);
  const msaa = graphics.quality === 'ultra' ? 4 : graphics.quality === 'high' ? 2 : 0;

  if (!graphics.bloom && !graphics.depthOfField) return null;

  if (graphics.bloom && graphics.depthOfField) {
    return (
      <EffectComposer multisampling={msaa}>
        <Bloom mipmapBlur luminanceThreshold={0.78} intensity={0.85} />
        <DepthOfField focusDistance={0.018} focalLength={0.045} bokehScale={2.4} />
        <Vignette eskil={false} offset={0.2} darkness={0.46} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={msaa}>
      <Bloom mipmapBlur luminanceThreshold={0.78} intensity={0.85} />
      <Vignette eskil={false} offset={0.2} darkness={0.46} />
    </EffectComposer>
  );
}

export function ChristmasScene() {
  const graphics = useGameStore((s) => s.graphics);
  const realm = useGameStore((s) => s.realm);

  const dpr: [number, number] =
    graphics.quality === 'ultra' ? [1, 2] : graphics.quality === 'high' ? [1, 1.5] : [0.8, 1.15];

  return (
    <div className="canvas-layer">
      <Canvas
        shadows={graphics.shadows}
        dpr={dpr}
        camera={{ fov: 55, near: 0.25, far: 380, position: [0, 18, 45] }}
        gl={{
          antialias: graphics.quality !== 'medium',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          powerPreference: 'high-performance',
        }}
      >
        <Suspense fallback={null}>
          <EnvironmentSky />
          {realm === 'overworld' ? (
            <group>
              <TerrainAndLake />
              <ChristmasVillage />
              <ChristmasCastle />
              <SantasWorkshop />
              <MountainSummit />
              <WinterAssetLandmarks />
              <FlyingSleighCutscene />
              <QuestCollectibles />
            </group>
          ) : (
            <LazyMemoryUniverse />
          )}
          <PlayerAndCamera />
          <PostEffects />
        </Suspense>
      </Canvas>
    </div>
  );
}
