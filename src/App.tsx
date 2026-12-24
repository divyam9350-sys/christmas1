import { useEffect } from 'react';
import { loadChristmasContent } from './data/contentTypes';
import { useGameStore } from './state/useGameStore';
import { ChristmasScene } from './scene/ChristmasScene';
import { IntroCinematic } from './ui/IntroCinematic';
import { GameHUD } from './ui/GameHUD';
import { MobileControls } from './ui/MobileControls';
import { WinterKingdomMapModal } from './ui/WinterKingdomMapModal';
import { PhotoGalleryModal } from './ui/PhotoGalleryModal';
import { GameModals } from './ui/GameModals';
import { MarketGamesModal } from './ui/MarketGamesModal';

export function App() {
  const phase = useGameStore((s) => s.phase);
  const sceneBootReady = useGameStore((s) => s.sceneBootReady);
  const setMemories = useGameStore((s) => s.setMemories);
  const setStoryConfig = useGameStore((s) => s.setStoryConfig);
  const setDbLoading = useGameStore((s) => s.setDbLoading);

  useEffect(() => {
    let active = true;
    setDbLoading(true);

    loadChristmasContent()
      .then((content) => {
        if (!active) return;
        setMemories(content.memories);
        setStoryConfig(content.storyConfig);
      })
      .finally(() => {
        if (active) setDbLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setMemories, setStoryConfig, setDbLoading]);

  const shouldMountScene = sceneBootReady || phase !== 'title';

  return (
    <main className="game-shell">
      {shouldMountScene && <ChristmasScene />}
      <IntroCinematic />
      <GameHUD />
      <MobileControls />
      <WinterKingdomMapModal />
      <PhotoGalleryModal />
      <MarketGamesModal />
      <GameModals />
    </main>
  );
}

export default App;
