import { BookOpen, Compass, Heart, Music, Settings, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { christmasConfig } from '../config/christmasConfig';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore, type PlayerEmoteId } from '../state/useGameStore';
import { getMemoryFrameLayout } from '../world/memoryLayout';
import type { ZoneId } from '../world/terrainMath';

const ZONE_LABELS: Record<ZoneId, string> = {
  village: 'Christmas Village',
  cave: 'Hidden Crystal Ice Cave',
  castle: 'Magical Christmas Castle',
  workshop: "Santa's Workshop",
  lake: 'Frozen Starlight Lake',
  summit: 'Mountain Summit Sanctuary',
  forest: 'Whispering Pine Forest',
  'memory-universe': 'The Memory Universe',
};

export function GameHUD() {
  const phase = useGameStore((s) => s.phase);
  const currentZone = useGameStore((s) => s.currentZone);
  const realm = useGameStore((s) => s.realm);
  const collectedQuestIds = useGameStore((s) => s.collectedQuestIds);
  const nearbyInteraction = useGameStore((s) => s.nearbyInteraction);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const audio = useGameStore((s) => s.audio);
  const playerEmote = useGameStore((s) => s.playerEmote);

  const setShowQuestLog = useGameStore((s) => s.setShowQuestLog);
  const setShowMap = useGameStore((s) => s.setShowMap);
  const setShowSettings = useGameStore((s) => s.setShowSettings);
  const updateAudio = useGameStore((s) => s.updateAudio);
  const setPlayerEmote = useGameStore((s) => s.setPlayerEmote);
  const startRomanticScene = useGameStore((s) => s.startRomanticScene);
  const startSkyArrivalCutscene = useGameStore((s) => s.startSkyArrivalCutscene);

  if (phase !== 'playing') return null;

  const activeQuest =
    christmasConfig.quests.find((q) => !collectedQuestIds.includes(q.id)) ??
    christmasConfig.quests[christmasConfig.quests.length - 1];

  const handleInteractionClick = () => {
    const store = useGameStore.getState();
    const target = store.nearbyInteraction;
    if (!target) return;
    if (target.kind === 'quest') {
      soundEngine.playMagicChime();
      store.collectQuest(target.id);
    } else if (target.kind === 'door') {
      soundEngine.playDoorCreak();
      store.toggleWorkshopDoor();
    } else if (target.kind === 'portal') {
      soundEngine.playPortalWhoosh();
      store.setRealm(store.realm === 'overworld' ? 'memory-universe' : 'overworld');
    } else if (target.kind === 'memory') {
      const mem = getMemoryFrameLayout().find((n) => n.memory.id === target.id)?.memory;
      if (mem) {
        soundEngine.playMagicChime();
        store.openMemory(mem);
      }
    } else if (target.kind === 'santa') {
      soundEngine.playMagicChime();
      store.startSantaDialogue();
    } else if (target.kind === 'gift') {
      soundEngine.playGiftFanfare();
      store.openChristmasWish();
    }
  };

  return (
    <div className="hud-layer">
      {/* Top Left Location & Active Quest Guidance */}
      <div className="hud-top-left">
        <div className="glass-panel" style={{ padding: '12px 16px', borderRadius: 16 }}>
          <div style={{ fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#f5cd73' }}>
            {realm === 'memory-universe' ? 'Celestial Realm' : 'Wonderland Valley'}
          </div>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 600, color: '#fff8ea', marginTop: 2 }}>
            {ZONE_LABELS[currentZone]}
          </div>
          {activeQuest && (
            <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontSize: 11, color: '#9ed2ff', fontWeight: 600 }}>
                Next: {activeQuest.title}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(230,238,255,0.78)', marginTop: 2 }}>
                {activeQuest.hint}
              </div>
            </div>
          )}
        </div>

        {/* Priiiii Solo Emotes + Summit Romantic Scenes Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(
            [
              { id: 'dance', label: 'Dance' },
              { id: 'twirl', label: 'Twirl' },
              { id: 'wave', label: 'Wave' },
              { id: 'kiss', label: 'Blow Kiss' },
            ] as Array<{ id: PlayerEmoteId; label: string }>
          ).map((em) => (
            <button
              key={em.id}
              className="btn-glass"
              style={{
                padding: '5px 10px',
                fontSize: 11,
                borderColor: playerEmote === em.id ? '#f5cd73' : undefined,
                background: playerEmote === em.id ? 'rgba(245, 205, 115, 0.25)' : undefined,
              }}
              onClick={() => setPlayerEmote(playerEmote === em.id ? 'none' : em.id)}
            >
              <Music size={12} color="#f5cd73" /> {em.label}
            </button>
          ))}
        </div>

        {currentZone === 'summit' && (
          <div className="glass-panel" style={{ padding: '10px 12px', borderRadius: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ width: '100%', fontSize: 11, color: '#ffb8cc', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Heart size={12} fill="#ff85a2" color="#ff85a2" /> Priiiii & Divyam Moments
            </div>
            <button className="btn-glass" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => startRomanticScene('dance')}>
              Dance
            </button>
            <button className="btn-glass" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => startRomanticScene('kiss')}>
              Kiss
            </button>
            <button className="btn-glass" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => startRomanticScene('embrace')}>
              Embrace
            </button>
            <button className="btn-glass" style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => startRomanticScene('sleigh-ride')}>
              Sleigh Ride
            </button>
            <button className="btn-glass" style={{ padding: '5px 10px', fontSize: 11 }} onClick={startSkyArrivalCutscene}>
              Sky Arrival
            </button>
          </div>
        )}
      </div>

      {/* Top Right Quick Actions */}
      <div className="hud-top-right">
        <button className="btn-glass" onClick={() => setShowQuestLog(true)}>
          <BookOpen size={15} color="#f5cd73" />
          Quests ({collectedQuestIds.length}/{christmasConfig.quests.length})
        </button>
        <button className="btn-glass" onClick={() => setShowMap(true)}>
          <Compass size={15} color="#82e6ff" />
          Map
        </button>
        <button
          className="btn-glass"
          aria-label="Toggle Mute"
          onClick={() => {
            soundEngine.init();
            updateAudio({ muted: !audio.muted });
          }}
        >
          {audio.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        <button className="btn-glass" aria-label="Settings" onClick={() => setShowSettings(true)}>
          <Settings size={15} />
        </button>
      </div>

      {/* Zone Discovery Toast */}
      {toastMessage && <div className="toast-banner">{toastMessage}</div>}

      {/* Contextual Interact Prompt */}
      {nearbyInteraction && (
        <button className="hud-interact-prompt" onClick={handleInteractionClick}>
          <Sparkles size={17} color="#f5cd73" />
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 6,
              background: 'rgba(245, 205, 115, 0.22)',
              border: '1px solid rgba(245, 205, 115, 0.55)',
              fontSize: 12,
              fontWeight: 700,
              color: '#ffe394',
            }}
          >
            E
          </span>
          <span style={{ fontWeight: 600, fontSize: 14 }}>{nearbyInteraction.label}</span>
        </button>
      )}

      {/* Desktop Controls Legend */}
      <div className="hud-controls-hint">
        WASD / Arrows: Move • Shift: Run • Space: Jump • Drag Mouse / Q-R: Rotate Camera • E: Interact
      </div>
    </div>
  );
}
