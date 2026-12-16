import { ChristmasScene } from './scene/ChristmasScene';
import { IntroCinematic } from './ui/IntroCinematic';
import { GameHUD } from './ui/GameHUD';
import { GameModals } from './ui/GameModals';
import { MobileControls } from './ui/MobileControls';

export function App() {
  return (
    <main className="game-shell">
      <ChristmasScene />
      <IntroCinematic />
      <GameHUD />
      <MobileControls />
      <GameModals />
    </main>
  );
}

export default App;
