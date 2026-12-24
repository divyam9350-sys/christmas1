import {
  Compass,
  Images,
  Map as MapIcon,
  Settings,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { GOLDEN_BELLS, STORY_STOPS, ZONE_LABELS } from '../config/christmasConfig';
import { BELL_BREAK_SCORE } from '../game/carnivalRules';
import { useGameStore } from '../state/useGameStore';

export function GameHUD() {
  const phase = useGameStore((s) => s.phase);
  const currentZone = useGameStore((s) => s.currentZone);
  const nearbyInteraction = useGameStore((s) => s.nearbyInteraction);
  const autoWalkTarget = useGameStore((s) => s.autoWalkTarget);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const audio = useGameStore((s) => s.audio);
  const collectedBells = useGameStore((s) => s.collectedBells);
  const lanternsReleased = useGameStore((s) => s.lanternsReleased);
  const reindeerPets = useGameStore((s) => s.reindeerPets);
  const fireworksLaunched = useGameStore((s) => s.fireworksLaunched);
  const carnivalScore = useGameStore((s) => s.carnivalScore);
  const bellBroken = useGameStore((s) => s.bellBroken);
  const marketStars = useGameStore((s) => s.marketStars);

  const openGallery = useGameStore((s) => s.openGallery);
  const openMarketGame = useGameStore((s) => s.openMarketGame);
  const setShowMap = useGameStore((s) => s.setShowMap);
  const setShowSettings = useGameStore((s) => s.setShowSettings);
  const setAutoWalkTarget = useGameStore((s) => s.setAutoWalkTarget);
  const queueMobileInteract = useGameStore((s) => s.queueMobileInteract);
  const requestEmote = useGameStore((s) => s.requestEmote);
  const updateAudio = useGameStore((s) => s.updateAudio);
  const showToast = useGameStore((s) => s.showToast);

  if (phase !== 'playing') return null;

  const activeStopIndex = STORY_STOPS.findIndex((s) => s.id === currentZone);
  const nextStop =
    activeStopIndex >= 0 && activeStopIndex < STORY_STOPS.length - 1
      ? STORY_STOPS[activeStopIndex + 1]
      : STORY_STOPS[STORY_STOPS.length - 1];

  const handleToggleGuide = () => {
    if (autoWalkTarget) {
      setAutoWalkTarget(null);
      return;
    }
    setAutoWalkTarget(nextStop.position);
    showToast(`Guiding to ${nextStop.title}`);
  };

  const handleTriggerInteract = () => {
    if (!nearbyInteraction) return;
    queueMobileInteract();
  };

  const handleToggleMute = () => {
    const nextMuted = !audio.muted;
    updateAudio({ muted: nextMuted });
    soundEngine.setVolumes(nextMuted, audio.masterVolume, audio.musicVolume, audio.sfxVolume);
  };

  return (
    <div className="hud-layer">
      {/* Top-Left Region, Guided Walk & Fun Collectibles Card */}
      <div className="hud-top-left">
        <div
          className="glass-panel"
          style={{
            borderRadius: '16px',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '11px', letterSpacing: '0.14em', color: '#f5cd73', textTransform: 'uppercase' }}>
            {activeStopIndex >= 0 ? `Chapter ${STORY_STOPS[activeStopIndex].chapter} of 4` : 'Winter Kingdom'}
          </div>
          <div className="font-display" style={{ fontSize: '16px', fontWeight: 600, color: '#fff8e6' }}>
            {ZONE_LABELS[currentZone]}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '11px', color: 'rgba(232, 240, 255, 0.85)' }}>
            <span>🔔 Bells {collectedBells.length}/{GOLDEN_BELLS.length}</span>
            {fireworksLaunched > 0 && <span>🎆 Fireworks {fireworksLaunched}</span>}
            {reindeerPets > 0 && <span>🦌 Pets {reindeerPets}</span>}
            {(lanternsReleased > 0 || currentZone === 'frozen-lake') && (
              <span>🏮 Lanterns {lanternsReleased}</span>
            )}
            {(carnivalScore > 0 || bellBroken || currentZone === 'frozen-lake') && (
              <span>{bellBroken ? '💥 Bell Shattered!' : `❄️ Bell Toss ${carnivalScore}/${BELL_BREAK_SCORE}`}</span>
            )}
            {(marketStars > 0 || currentZone === 'frozen-lake') && (
              <span>⭐ Market {marketStars}</span>
            )}
          </div>
          {collectedBells.length >= GOLDEN_BELLS.length && (
            <div style={{ fontSize: '11px', color: '#7efcb8', fontWeight: 600 }}>
              ✨ Aurora Blessing Active (+15% Glide)
            </div>
          )}

          <button
            className="btn-glass"
            style={{
              padding: '7px 12px',
              fontSize: '12px',
              justifyContent: 'flex-start',
              borderColor: autoWalkTarget ? 'rgba(245, 205, 115, 0.7)' : 'rgba(255, 255, 255, 0.16)',
            }}
            onClick={handleToggleGuide}
          >
            <Compass size={14} color="#f5cd73" />
            {autoWalkTarget ? 'Cancel Auto-Walk' : `Guide to ${nextStop.title}`}
          </button>
        </div>
      </div>

      {/* Top-Right Compact Controls (no Studio button) */}
      <div className="hud-top-right">
        <button className="btn-glass" onClick={() => openGallery(0)}>
          <Images size={15} color="#f5cd73" />
          <span>Gallery</span>
        </button>
        <button className="btn-glass" onClick={() => openMarketGame('match')}>
          <Store size={15} color="#ff9ec2" />
          <span>Market</span>
        </button>
        <button className="btn-glass" onClick={() => setShowMap(true)}>
          <MapIcon size={15} color="#82d4ff" />
          <span>Map</span>
        </button>
        <button className="btn-glass" onClick={handleToggleMute} title={audio.muted ? 'Unmute' : 'Mute'}>
          {audio.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        <button className="btn-glass" onClick={() => setShowSettings(true)} title="Settings">
          <Settings size={15} />
        </button>
      </div>

      {/* Toast Banner */}
      {toastMessage && <div className="toast-banner">{toastMessage}</div>}

      {/* Contextual Interact Prompt */}
      {nearbyInteraction && (
        <button className="hud-interact-prompt" onClick={handleTriggerInteract}>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'rgba(245, 205, 115, 0.22)',
              border: '1px solid rgba(245, 205, 115, 0.6)',
              color: '#ffe5a3',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            E
          </span>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>{nearbyInteraction.label}</div>
            {nearbyInteraction.sublabel && (
              <div style={{ fontSize: '11px', opacity: 0.75 }}>{nearbyInteraction.sublabel}</div>
            )}
          </div>
        </button>
      )}

      {/* Compact Emotes Strip (1-4 Keys or Click) */}
      <div className="hud-emote-strip">
        {(
          [
            { key: '1', mode: 'dance', label: 'Dance' },
            { key: '2', mode: 'kiss', label: 'Blow Kiss' },
            { key: '3', mode: 'twirl', label: 'Twirl' },
            { key: '4', mode: 'wave', label: 'Wave' },
          ] as const
        ).map((em) => (
          <button
            key={em.mode}
            className="btn-glass"
            style={{ padding: '6px 10px', fontSize: '12px' }}
            onClick={() => requestEmote(em.mode)}
          >
            <span style={{ color: '#f5cd73', fontWeight: 700 }}>{em.key}</span>
            <span>{em.label}</span>
          </button>
        ))}
      </div>

      {/* Subtle Controls Hint */}
      <div className="hud-controls-hint">
        WASD Stroll · Shift Run · Space Jump · 1-4 Emotes · Drag Camera · E Interact
      </div>
    </div>
  );
}
