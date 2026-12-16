import { useEffect, useRef } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Compass,
  Gift,
  Heart,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { christmasConfig } from '../config/christmasConfig';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore, type RomanticSceneId } from '../state/useGameStore';
import { getWalkableHeight } from '../world/terrainMath';

export function GameModals() {
  const phase = useGameStore((s) => s.phase);
  const realm = useGameStore((s) => s.realm);
  const activeQuestModal = useGameStore((s) => s.activeQuestModal);
  const activeMemory = useGameStore((s) => s.activeMemory);
  const collectedQuestIds = useGameStore((s) => s.collectedQuestIds);
  const santaDialogueIndex = useGameStore((s) => s.santaDialogueIndex);
  const showQuestLog = useGameStore((s) => s.showQuestLog);
  const showMap = useGameStore((s) => s.showMap);
  const showSettings = useGameStore((s) => s.showSettings);
  const graphics = useGameStore((s) => s.graphics);
  const audio = useGameStore((s) => s.audio);
  const isTouchDevice = useGameStore((s) => s.isTouchDevice);

  const closeQuestModal = useGameStore((s) => s.closeQuestModal);
  const openMemory = useGameStore((s) => s.openMemory);
  const closeMemory = useGameStore((s) => s.closeMemory);
  const advanceSantaDialogue = useGameStore((s) => s.advanceSantaDialogue);
  const finishSkyArrivalCutscene = useGameStore((s) => s.finishSkyArrivalCutscene);
  const skyArrivalProgress = useGameStore((s) => s.skyArrivalProgress);
  const activeRomanticScene = useGameStore((s) => s.activeRomanticScene);
  const startRomanticScene = useGameStore((s) => s.startRomanticScene);
  const stopRomanticScene = useGameStore((s) => s.stopRomanticScene);
  const openChristmasWish = useGameStore((s) => s.openChristmasWish);
  const setPhase = useGameStore((s) => s.setPhase);
  const setShowQuestLog = useGameStore((s) => s.setShowQuestLog);
  const setShowMap = useGameStore((s) => s.setShowMap);
  const setShowSettings = useGameStore((s) => s.setShowSettings);
  const updateGraphics = useGameStore((s) => s.updateGraphics);
  const updateAudio = useGameStore((s) => s.updateAudio);
  const setIsTouchDevice = useGameStore((s) => s.setIsTouchDevice);
  const requestTeleport = useGameStore((s) => s.requestTeleport);
  const setRealm = useGameStore((s) => s.setRealm);

  const memoryAudioRef = useRef<HTMLAudioElement | null>(null);

  // Sync volume settings into SoundEngine
  useEffect(() => {
    soundEngine.setVolumes(audio.muted, audio.masterVolume, audio.musicVolume, audio.sfxVolume);
  }, [audio]);

  // Optional per-memory audio track
  useEffect(() => {
    if (phase === 'memory-focus' && activeMemory?.musicUrl && !audio.muted) {
      const el = new Audio(activeMemory.musicUrl);
      el.volume = Math.min(1, audio.masterVolume * audio.musicVolume);
      void el.play().catch(() => undefined);
      memoryAudioRef.current = el;
      return () => {
        el.pause();
        memoryAudioRef.current = null;
      };
    }
  }, [phase, activeMemory, audio.muted, audio.masterVolume, audio.musicVolume]);

  // 1. QUEST DISCOVERY MODAL
  if (activeQuestModal) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 12, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#f5cd73' }}>
            {activeQuestModal.locationLabel}
          </div>
          <h2 className="font-display" style={{ margin: '10px 0 8px', fontSize: 26, color: '#fff8e6' }}>
            {activeQuestModal.letterTitle}
          </h2>
          <p
            className="font-serif-lyric"
            style={{
              fontSize: 21,
              lineHeight: 1.55,
              color: '#e8eefc',
              margin: '16px 0 24px',
            }}
          >
            “{activeQuestModal.letterBody}”
          </p>
          <button className="btn-gold" onClick={closeQuestModal}>
            <Sparkles size={16} /> Continue Adventure
          </button>
        </div>
      </div>
    );
  }

  // 2. MEMORY FOCUS CINEMATIC DISPLAY
  if (phase === 'memory-focus' && activeMemory) {
    const idx = christmasConfig.memories.findIndex((m) => m.id === activeMemory.id);
    const prevMem = christmasConfig.memories[(idx - 1 + christmasConfig.memories.length) % christmasConfig.memories.length];
    const nextMem = christmasConfig.memories[(idx + 1) % christmasConfig.memories.length];

    return (
      <div
        className="modal-backdrop"
        style={{ background: 'linear-gradient(180deg, rgba(4,8,22,0.45), rgba(4,8,22,0.88))', alignItems: 'flex-end' }}
      >
        <div className="modal-card" style={{ maxWidth: 680, marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="pill-badge">{activeMemory.subtitle}</span>
            <span style={{ fontSize: 12, color: '#f5cd73' }}>{activeMemory.dateLabel}</span>
          </div>

          {activeMemory.photoUrl ? (
            <div style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 16, border: '1px solid rgba(255,224,150,0.35)' }}>
              <img
                src={activeMemory.photoUrl}
                alt={activeMemory.title}
                style={{ width: '100%', maxHeight: 300, objectFit: 'cover', display: 'block' }}
              />
            </div>
          ) : (
            <div
              style={{
                borderRadius: 14,
                padding: '22px 18px',
                marginBottom: 16,
                background: 'linear-gradient(135deg, rgba(22,36,74,0.85), rgba(42,24,58,0.75))',
                border: '1px dashed rgba(245,205,115,0.45)',
                textAlign: 'center',
              }}
            >
              <Sparkles size={22} color="#f5cd73" style={{ marginBottom: 6 }} />
              <div style={{ fontSize: 13, color: '#ffe8b5' }}>
                Editable Photo Slot — Add <code>photoUrl</code> in <code>src/config/christmasConfig.ts</code>
              </div>
            </div>
          )}

          <h2 className="font-display" style={{ margin: '0 0 8px', fontSize: 24, color: '#fff7e0' }}>
            {activeMemory.title}
          </h2>
          <p className="font-serif-lyric" style={{ fontSize: 21, lineHeight: 1.5, color: '#e6eeff', margin: '0 0 20px' }}>
            {activeMemory.message}
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-glass" onClick={() => openMemory(prevMem)}>
                <ChevronLeft size={16} /> Previous
              </button>
              <button className="btn-glass" onClick={() => openMemory(nextMem)}>
                Next <ChevronRight size={16} />
              </button>
            </div>
            <button className="btn-gold" style={{ padding: '10px 22px', fontSize: 13 }} onClick={closeMemory}>
              Return to Memory Universe
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2B. SANTA DIVYAM FLYING SKY ARRIVAL CUTSCENE
  if (phase === 'sky-arrival') {
    const caption =
      skyArrivalProgress < 0.45
        ? 'High above the aurora, sleigh bells ring across the starlit sky...'
        : skyArrivalProgress < 0.85
          ? `Santa ${christmasConfig.myName} swoops down from the stars carrying ${christmasConfig.herName}’s Christmas gift...`
          : `Touching down beneath the Summit Tree for ${christmasConfig.herName}...`;

    return (
      <div
        className="modal-backdrop"
        style={{
          background: 'linear-gradient(180deg, rgba(2,4,12,0.55) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 76%, rgba(2,4,12,0.78) 100%)',
          backdropFilter: 'none',
          alignItems: 'flex-end',
          pointerEvents: 'none',
        }}
      >
        <div
          className="glass-panel"
          style={{
            pointerEvents: 'auto',
            maxWidth: 680,
            width: '100%',
            padding: '18px 24px',
            borderRadius: 18,
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.18em', color: '#f5cd73', textTransform: 'uppercase' }}>
              Santa {christmasConfig.myName} Arrives From The Sky
            </div>
            <p className="font-serif-lyric" style={{ fontSize: 21, margin: '4px 0 0', color: '#fff8ea' }}>
              {caption}
            </p>
          </div>
          <button className="btn-glass" onClick={finishSkyArrivalCutscene}>
            Skip
          </button>
        </div>
      </div>
    );
  }

  // 2C. ROMANTIC SCENES (Dance, Kiss, Embrace, Sleigh Ride)
  if (phase === 'romantic-scene' && activeRomanticScene) {
    const sceneMeta: Record<RomanticSceneId, { title: string; line: string }> = {
      dance: {
        title: 'Moonlight Waltz',
        line: `${christmasConfig.herName} & ${christmasConfig.myName} dancing beneath the Northern Lights.`,
      },
      kiss: {
        title: 'Under the Mistletoe',
        line: `A warm winter kiss beneath the glowing Summit Star.`,
      },
      embrace: {
        title: 'Stargazing Together',
        line: `Side by side, watching the Aurora dance across the sky.`,
      },
      'sleigh-ride': {
        title: 'Sky Sleigh Ride',
        line: `Soaring above Christmas Wonderland together in Santa ${christmasConfig.myName}’s sleigh.`,
      },
    };
    const info = sceneMeta[activeRomanticScene];

    return (
      <div
        className="modal-backdrop"
        style={{
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 65%, rgba(4,8,20,0.82) 100%)',
          backdropFilter: 'none',
          alignItems: 'flex-end',
          pointerEvents: 'none',
        }}
      >
        <div
          className="glass-panel"
          style={{
            pointerEvents: 'auto',
            maxWidth: 720,
            width: '100%',
            padding: '18px 22px',
            borderRadius: 20,
            marginBottom: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <span className="pill-badge" style={{ marginRight: 10 }}>
                <Heart size={12} fill="#ff859d" color="#ff859d" style={{ marginRight: 5, verticalAlign: 'middle' }} />
                {info.title}
              </span>
              <span className="font-serif-lyric" style={{ fontSize: 20, color: '#fff7e6' }}>
                {info.line}
              </span>
            </div>
            <button className="btn-glass" onClick={stopRomanticScene}>
              Back to Summit
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(
              [
                { id: 'dance', label: 'Moonlight Dance' },
                { id: 'kiss', label: 'Mistletoe Kiss' },
                { id: 'embrace', label: 'Stargazing Embrace' },
                { id: 'sleigh-ride', label: 'Fly Together in Sleigh' },
              ] as Array<{ id: RomanticSceneId; label: string }>
            ).map((sc) => (
              <button
                key={sc.id}
                className="btn-glass"
                style={{
                  borderColor: activeRomanticScene === sc.id ? '#f5cd73' : undefined,
                  background: activeRomanticScene === sc.id ? 'rgba(245, 205, 115, 0.25)' : undefined,
                }}
                onClick={() => startRomanticScene(sc.id)}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 3. SANTA SUMMIT DIALOGUE
  if (phase === 'santa-dialogue') {
    const lines = christmasConfig.santaConfig.dialogueLines;
    const isLast = santaDialogueIndex >= lines.length - 1;

    return (
      <div
        className="modal-backdrop"
        style={{ background: 'linear-gradient(180deg, rgba(4,8,20,0.12) 0%, rgba(4,8,20,0.72) 100%)', alignItems: 'flex-end' }}
      >
        <div className="modal-card" style={{ maxWidth: 680, marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="pill-badge">
              Santa {christmasConfig.myName}
            </span>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
              {santaDialogueIndex + 1} / {lines.length}
            </span>
          </div>
          <p
            className="font-serif-lyric"
            style={{ fontSize: 24, lineHeight: 1.48, color: '#fff8eb', margin: '8px 0 22px' }}
          >
            “{lines[santaDialogueIndex]}”
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <button className="btn-glass" onClick={() => setPhase('playing')}>
              Step Back
            </button>
            {!isLast ? (
              <button className="btn-gold" onClick={advanceSantaDialogue}>
                Continue <ChevronRight size={17} />
              </button>
            ) : (
              <button
                className="btn-gold"
                onClick={() => {
                  soundEngine.playGiftFanfare();
                  openChristmasWish();
                }}
              >
                <Gift size={17} /> {christmasConfig.santaConfig.giftPromptLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 4. CHRISTMAS WISH FINALE REVEAL
  if (phase === 'wish-reveal') {
    const wish = christmasConfig.christmasWish;
    return (
      <div className="modal-backdrop" style={{ background: 'rgba(4, 7, 18, 0.84)' }}>
        <div className="modal-card" style={{ maxWidth: 700, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
            <Heart size={28} color="#ff859d" fill="#ff859d" />
          </div>
          <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#f5cd73' }}>
            For {christmasConfig.herName}
          </div>
          <h2
            className="font-display"
            style={{
              margin: '10px 0 12px',
              fontSize: 'clamp(24px, 3.6vw, 34px)',
              background: 'linear-gradient(180deg, #ffffff, #ffd982)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {wish.wishHeadline}
          </h2>
          <p style={{ fontSize: 14, color: 'rgba(224,234,255,0.88)', lineHeight: 1.65, margin: '0 0 16px' }}>
            {wish.wishDescription}
          </p>

          {wish.giftPhotoUrl && (
            <div style={{ borderRadius: 16, overflow: 'hidden', margin: '0 0 18px', border: '1px solid rgba(255,224,150,0.45)' }}>
              <img src={wish.giftPhotoUrl} alt="Your Christmas Wish" style={{ width: '100%', maxHeight: 280, objectFit: 'cover' }} />
            </div>
          )}

          {wish.giftVideoUrl && (
            <div style={{ borderRadius: 16, overflow: 'hidden', margin: '0 0 18px', border: '1px solid rgba(255,224,150,0.45)' }}>
              <video src={wish.giftVideoUrl} controls style={{ width: '100%', maxHeight: 280 }} />
            </div>
          )}

          <div
            style={{
              padding: '18px 20px',
              borderRadius: 16,
              background: 'rgba(255, 226, 154, 0.08)',
              border: '1px solid rgba(255, 226, 154, 0.25)',
              marginBottom: 18,
            }}
          >
            <p className="font-serif-lyric" style={{ fontSize: 20, lineHeight: 1.5, margin: '0 0 12px', color: '#fff7e6' }}>
              {wish.personalLetter}
            </p>
            <p
              className="font-serif-lyric"
              style={{ fontSize: 22, fontStyle: 'italic', color: '#ffd984', margin: 0 }}
            >
              “{wish.closingMessage}”
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn-glass" onClick={() => startRomanticScene('dance')}>
              <Heart size={15} color="#ff859d" /> Dance Together
            </button>
            <button className="btn-glass" onClick={() => startRomanticScene('kiss')}>
              <Heart size={15} color="#ff859d" /> Mistletoe Kiss
            </button>
            <button className="btn-glass" onClick={() => startRomanticScene('sleigh-ride')}>
              <Sparkles size={15} color="#f5cd73" /> Sleigh Ride
            </button>
            <button className="btn-gold" onClick={() => setPhase('playing')}>
              <Sparkles size={16} /> Keep Exploring Wonderland
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. QUEST JOURNAL MODAL
  if (showQuestLog) {
    return (
      <div className="modal-backdrop" onClick={() => setShowQuestLog(false)}>
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe5a3' }}>
              Journey to Find Santa
            </h2>
            <button className="btn-glass" onClick={() => setShowQuestLog(false)}>
              <X size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {christmasConfig.quests.map((q) => {
              const done = collectedQuestIds.includes(q.id);
              return (
                <div
                  key={q.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 14,
                    background: done ? 'rgba(54, 150, 96, 0.14)' : 'rgba(255, 255, 255, 0.04)',
                    border: `1px solid ${done ? 'rgba(110, 235, 165, 0.4)' : 'rgba(255,255,255,0.12)'}`,
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                  }}
                >
                  {done ? (
                    <CheckCircle2 size={20} color="#7ef5b2" style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <Circle size={20} color="#f5cd73" style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, letterSpacing: '0.12em', color: '#f5cd73', textTransform: 'uppercase' }}>
                      Chapter {q.chapter} • {q.locationLabel}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 15, margin: '2px 0 4px' }}>{q.title}</div>
                    <div style={{ fontSize: 13, color: 'rgba(220,230,248,0.78)' }}>{q.hint}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 6. WORLD MAP & FAST TRAVEL
  if (showMap) {
    const locations: Array<{ label: string; desc: string; pos: [number, number]; heading: number; targetRealm?: 'overworld' | 'memory-universe' }> = [
      { label: 'Christmas Village Square', desc: 'Giant Village Tree, cozy cottages & Chapter I letter', pos: [0, 12], heading: Math.PI, targetRealm: 'overworld' },
      { label: 'Hidden Crystal Ice Cave', desc: 'Glowing sapphire crystals & Starlight Key', pos: [-37, -25], heading: Math.atan2(-46 - (-37), -34 - (-25)), targetRealm: 'overworld' },
      { label: 'Magical Christmas Castle', desc: 'Royal courtyard & Portal to Memory Universe', pos: [44, -22], heading: Math.PI, targetRealm: 'overworld' },
      { label: "Santa's Workshop", desc: 'Animated elves, toy conveyor belt, sleigh & reindeer', pos: [44, 38], heading: Math.atan2(47 - 44, 28 - 38), targetRealm: 'overworld' },
      { label: 'Frozen Starlight Lake', desc: 'Reflective ice skating basin & arched lantern bridge', pos: [-14, 30], heading: Math.atan2(-26 - (-14), 20 - 30), targetRealm: 'overworld' },
      { label: 'Mountain Summit Sanctuary', desc: 'Tallest Christmas tree, Northern Lights & Santa Claus', pos: [0, 66], heading: 0, targetRealm: 'overworld' },
      { label: 'The Memory Universe', desc: 'Floating 3D museum of relationship memories', pos: [0, 4], heading: Math.PI, targetRealm: 'memory-universe' },
    ];

    return (
      <div className="modal-backdrop" onClick={() => setShowMap(false)}>
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Compass size={20} color="#f5cd73" />
              <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe5a3' }}>
                Wonderland Map & Fast Travel
              </h2>
            </div>
            <button className="btn-glass" onClick={() => setShowMap(false)}>
              <X size={16} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            {locations.map((loc) => (
              <button
                key={loc.label}
                className="btn-glass"
                style={{
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  textAlign: 'left',
                  padding: '12px 14px',
                  height: 'auto',
                }}
                onClick={() => {
                  const targetRealm = loc.targetRealm ?? 'overworld';
                  if (targetRealm !== realm) {
                    soundEngine.playPortalWhoosh();
                    setRealm(targetRealm);
                  }
                  if (targetRealm === 'overworld') {
                    const y = getWalkableHeight(loc.pos[0], loc.pos[1]);
                    requestTeleport([loc.pos[0], y + 0.1, loc.pos[1]], loc.heading);
                  } else {
                    requestTeleport([0, 0.2, 4], loc.heading);
                  }
                  setShowMap(false);
                }}
              >
                <span style={{ fontWeight: 600, color: '#ffe5a3', fontSize: 14 }}>{loc.label}</span>
                <span style={{ fontSize: 12, color: 'rgba(220,232,255,0.75)', lineHeight: 1.4 }}>{loc.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 7. GRAPHICS & AUDIO SETTINGS
  if (showSettings) {
    return (
      <div className="modal-backdrop" onClick={() => setShowSettings(false)}>
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe5a3' }}>
              Graphics & Audio Settings
            </h2>
            <button className="btn-glass" onClick={() => setShowSettings(false)}>
              <X size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: '#f5cd73', marginBottom: 6 }}>GRAPHICS QUALITY PRESET</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['ultra', 'high', 'medium'] as const).map((q) => (
                  <button
                    key={q}
                    className="btn-glass"
                    style={{
                      flex: 1,
                      textTransform: 'capitalize',
                      borderColor: graphics.quality === q ? '#f5cd73' : undefined,
                      background: graphics.quality === q ? 'rgba(245, 205, 115, 0.22)' : undefined,
                    }}
                    onClick={() => updateGraphics({ quality: q })}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, color: '#f5cd73', marginBottom: 6 }}>WEATHER ATMOSPHERE</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { id: 'gentle-snow', label: 'Gentle Snow' },
                  { id: 'blizzard-aurora', label: 'Blizzard & Aurora' },
                  { id: 'starlit-calm', label: 'Starlit Calm' },
                ].map((w) => (
                  <button
                    key={w.id}
                    className="btn-glass"
                    style={{
                      flex: 1,
                      borderColor: graphics.weatherMode === w.id ? '#f5cd73' : undefined,
                      background: graphics.weatherMode === w.id ? 'rgba(245, 205, 115, 0.22)' : undefined,
                    }}
                    onClick={() => updateGraphics({ weatherMode: w.id as typeof graphics.weatherMode })}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={graphics.shadows}
                  onChange={(e) => updateGraphics({ shadows: e.target.checked })}
                />
                Real-Time Shadows
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={graphics.bloom}
                  onChange={(e) => updateGraphics({ bloom: e.target.checked })}
                />
                Cinematic Bloom
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={graphics.depthOfField}
                  onChange={(e) => updateGraphics({ depthOfField: e.target.checked })}
                />
                Depth of Field
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={isTouchDevice}
                  onChange={(e) => setIsTouchDevice(e.target.checked)}
                />
                On-Screen Touch Joysticks
              </label>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span>Snowfall Density</span>
                <span>{Math.round(graphics.snowIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.5}
                step={0.05}
                value={graphics.snowIntensity}
                onChange={(e) => updateGraphics({ snowIntensity: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#f5cd73', marginBottom: 8 }}>
                <Volume2 size={15} /> AUDIO MIXER
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={audio.muted}
                    onChange={(e) => updateAudio({ muted: e.target.checked })}
                  />
                  Mute All Audio
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                  <span style={{ width: 90 }}>Music</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audio.musicVolume}
                    onChange={(e) => updateAudio({ musicVolume: Number(e.target.value) })}
                    style={{ flex: 1 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                  <span style={{ width: 90 }}>Effects</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audio.sfxVolume}
                    onChange={(e) => updateAudio({ sfxVolume: Number(e.target.value) })}
                    style={{ flex: 1 }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
