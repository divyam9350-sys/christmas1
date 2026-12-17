import { useState } from 'react';
import { ChevronRight, Gift, Heart, Music, X } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore, type RomanticShotId } from '../state/useGameStore';
import { ARRIVAL_DURATION } from '../world/GrandPalaceFinale';

const SHOT_BUTTONS: Array<{ id: RomanticShotId; label: string }> = [
  { id: 'arrival', label: 'Sleigh Arrival' },
  { id: 'dance', label: 'Waltz' },
  { id: 'dip', label: 'Ballroom Dip' },
  { id: 'kiss', label: 'Mistletoe Kiss' },
  { id: 'embrace', label: 'Stargaze' },
];

export function GameModals() {
  const phase = useGameStore((s) => s.phase);
  const activeShot = useGameStore((s) => s.activeShot);
  const arrivalElapsed = useGameStore((s) => s.arrivalElapsed);
  const santaDialogueIndex = useGameStore((s) => s.santaDialogueIndex);
  const storyConfig = useGameStore((s) => s.storyConfig);
  const showTownNote = useGameStore((s) => s.showTownNote);
  const showSettings = useGameStore((s) => s.showSettings);
  const graphics = useGameStore((s) => s.graphics);
  const audio = useGameStore((s) => s.audio);

  const setActiveShot = useGameStore((s) => s.setActiveShot);
  const advanceSantaDialogue = useGameStore((s) => s.advanceSantaDialogue);
  const openWishReveal = useGameStore((s) => s.openWishReveal);
  const exitCinemaToWorld = useGameStore((s) => s.exitCinemaToWorld);
  const setShowTownNote = useGameStore((s) => s.setShowTownNote);
  const setShowSettings = useGameStore((s) => s.setShowSettings);
  const updateGraphics = useGameStore((s) => s.updateGraphics);
  const updateAudio = useGameStore((s) => s.updateAudio);

  const [wishPhotoError, setWishPhotoError] = useState(false);

  const santaLines = [
    storyConfig.santaLine1.trim(),
    storyConfig.santaLine2.trim(),
    storyConfig.santaLine3.trim(),
  ].filter(Boolean);

  const activeSantaLine =
    santaLines.length > 0 ? santaLines[santaDialogueIndex % santaLines.length] : null;

  const hasPersonalWish = Boolean(
    storyConfig.wishHeadline.trim() ||
      storyConfig.wishDescription.trim() ||
      storyConfig.personalLetter.trim() ||
      storyConfig.closingMessage.trim(),
  );

  const showArrivalBanner =
    phase === 'cinema-reunion' && activeShot === 'arrival' && arrivalElapsed < ARRIVAL_DURATION;

  return (
    <>
      {/* 1. GRAND PALACE CINEMA REUNION LETTERBOX OVERLAY */}
      {phase === 'cinema-reunion' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 32,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {/* Top Letterbox Bar */}
          <div
            style={{
              background: 'linear-gradient(180deg, rgba(2, 5, 14, 0.92), rgba(2, 5, 14, 0))',
              padding: '18px 24px 30px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              pointerEvents: 'auto',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', letterSpacing: '0.18em', color: '#f5cd73', textTransform: 'uppercase' }}>
                {showArrivalBanner
                  ? 'North Pole Express · Arriving Now'
                  : 'Grand Christmas Palace · Finale'}
              </div>
              <div className="font-display" style={{ fontSize: '18px', color: '#fff7e2' }}>
                {storyConfig.herName || 'Priiiii'} & Santa {storyConfig.myName || 'Divyam'}
              </div>
            </div>
            <button className="btn-glass" onClick={exitCinemaToWorld}>
              Return to World
            </button>
          </div>

          {/* Bottom Letterbox Controls & Authored Dialogue */}
          <div
            style={{
              background: 'linear-gradient(0deg, rgba(2, 5, 14, 0.94) 45%, rgba(2, 5, 14, 0))',
              padding: '32px 24px 22px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
              pointerEvents: 'auto',
            }}
          >
            {activeSantaLine && (
              <div
                className="glass-panel"
                style={{
                  maxWidth: '640px',
                  borderRadius: '16px',
                  padding: '14px 20px',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <p
                  className="font-serif-lyric"
                  style={{ margin: 0, fontSize: '20px', color: '#fff7e4', lineHeight: 1.45 }}
                >
                  “{activeSantaLine}”
                </p>
                {santaLines.length > 1 && (
                  <button
                    className="btn-glass"
                    style={{ padding: '6px 10px', flexShrink: 0 }}
                    onClick={advanceSantaDialogue}
                    title="Next Line"
                  >
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
              {SHOT_BUTTONS.map((btn) => (
                <button
                  key={btn.id}
                  className="btn-glass"
                  style={{
                    borderColor: activeShot === btn.id ? '#f5cd73' : undefined,
                    background:
                      activeShot === btn.id ? 'rgba(245, 205, 115, 0.2)' : 'rgba(12, 20, 38, 0.8)',
                  }}
                  onClick={() => {
                    soundEngine.playMagicChime();
                    setActiveShot(btn.id);
                  }}
                >
                  {btn.id === 'kiss' || btn.id === 'dip' ? (
                    <Heart size={14} color="#ff85a6" />
                  ) : (
                    <Music size={14} color="#f5cd73" />
                  )}
                  {btn.label}
                </button>
              ))}

              <button
                className="btn-gold"
                style={{ padding: '9px 22px', fontSize: '13px' }}
                onClick={() => {
                  soundEngine.playGiftFanfare();
                  openWishReveal();
                }}
              >
                <Gift size={15} />
                Open Christmas Gift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. FINAL CHRISTMAS WISH & PERSONAL LETTER REVEAL */}
      {phase === 'wish-reveal' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '680px', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', letterSpacing: '0.2em', color: '#f5cd73', textTransform: 'uppercase' }}>
              Christmas Gift · For {storyConfig.herName || 'Priiiii'}
            </div>

            {!hasPersonalWish ? (
              <div style={{ padding: '26px 12px' }}>
                <h2 className="font-display" style={{ fontSize: '24px', margin: '10px 0 8px' }}>
                  Your Christmas Letter Slot
                </h2>
                <p style={{ fontSize: '14px', opacity: 0.78, maxWidth: '460px', margin: '0 auto 22px', lineHeight: 1.6 }}>
                  This space is reserved exclusively for Divyam’s real letter. Share your personal letter in chat anytime to save it to your database.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                  <button className="btn-gold" onClick={exitCinemaToWorld}>
                    Continue Exploring
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: '10px' }}>
                {storyConfig.wishHeadline.trim() && (
                  <h2 className="font-display" style={{ fontSize: '28px', margin: '6px 0 12px', color: '#fff6de' }}>
                    {storyConfig.wishHeadline}
                  </h2>
                )}

                {storyConfig.wishPhotoUrl.trim() && !wishPhotoError && (
                  <div
                    style={{
                      margin: '0 auto 16px',
                      maxWidth: '420px',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      border: '1px solid rgba(255, 222, 148, 0.35)',
                    }}
                  >
                    <img
                      src={storyConfig.wishPhotoUrl}
                      alt={storyConfig.wishHeadline || 'Christmas Keepsake'}
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', maxHeight: '260px', objectFit: 'cover', display: 'block' }}
                      onError={() => setWishPhotoError(true)}
                    />
                  </div>
                )}

                {storyConfig.wishDescription.trim() && (
                  <p style={{ fontSize: '15px', color: '#ffd98a', margin: '0 0 16px' }}>
                    {storyConfig.wishDescription}
                  </p>
                )}

                {storyConfig.personalLetter.trim() && (
                  <div
                    style={{
                      textAlign: 'left',
                      padding: '18px 20px',
                      borderRadius: '14px',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 222, 148, 0.2)',
                      marginBottom: '16px',
                    }}
                  >
                    <p
                      className="font-serif-lyric"
                      style={{
                        margin: 0,
                        fontSize: '20px',
                        lineHeight: 1.65,
                        color: '#eff4ff',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {storyConfig.personalLetter}
                    </p>
                  </div>
                )}

                {storyConfig.closingMessage.trim() && (
                  <div
                    className="font-display"
                    style={{ fontSize: '16px', color: '#f5cd73', marginBottom: '20px' }}
                  >
                    {storyConfig.closingMessage}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                  <button className="btn-gold" onClick={exitCinemaToWorld}>
                    Continue Exploring
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. CHRISTMAS TOWN WELCOME NOTE MODAL */}
      {showTownNote && (
        <div className="modal-backdrop" onClick={() => setShowTownNote(false)}>
          <div className="modal-card" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '11px', letterSpacing: '0.16em', color: '#f5cd73', textTransform: 'uppercase' }}>
                  Christmas Town Square
                </div>
                <h3 className="font-display" style={{ margin: '2px 0 0', fontSize: '21px' }}>
                  Welcome Note
                </h3>
              </div>
              <button className="btn-glass" onClick={() => setShowTownNote(false)}>
                <X size={16} />
              </button>
            </div>

            {storyConfig.townNote.trim() ? (
              <p
                className="font-serif-lyric"
                style={{ fontSize: '20px', lineHeight: 1.6, color: '#eef4ff', whiteSpace: 'pre-wrap' }}
              >
                {storyConfig.townNote}
              </p>
            ) : (
              <div style={{ fontSize: '14px', opacity: 0.78, lineHeight: 1.6 }}>
                <p style={{ margin: 0 }}>
                  No town welcome note has been added yet. Share your message in chat and it will be saved here.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. SETTINGS MODAL (Graphics & Audio) */}
      {showSettings && (
        <div className="modal-backdrop" onClick={() => setShowSettings(false)}>
          <div className="modal-card" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: '21px' }}>
                Settings
              </h3>
              <button className="btn-glass" onClick={() => setShowSettings(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
              <div>
                <div style={{ marginBottom: '6px', color: '#f5cd73', fontWeight: 600 }}>Graphics Quality</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {(['balanced', 'high'] as const).map((q) => (
                    <button
                      key={q}
                      className="btn-glass"
                      style={{
                        flex: 1,
                        textTransform: 'capitalize',
                        borderColor: graphics.quality === q ? '#f5cd73' : undefined,
                        background: graphics.quality === q ? 'rgba(245, 205, 115, 0.16)' : undefined,
                      }}
                      onClick={() => updateGraphics({ quality: q })}
                    >
                      {q} (60 FPS)
                    </button>
                  ))}
                </div>
              </div>

              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Dynamic Shadows</span>
                <input
                  type="checkbox"
                  checked={graphics.shadows}
                  onChange={(e) => updateGraphics({ shadows: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Soft Festive Bloom</span>
                <input
                  type="checkbox"
                  checked={graphics.bloom}
                  onChange={(e) => updateGraphics({ bloom: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span>Snowfall Intensity ({Math.round(graphics.snowIntensity * 100)}%)</span>
                <input
                  type="range"
                  min={0.2}
                  max={1.2}
                  step={0.1}
                  value={graphics.snowIntensity}
                  onChange={(e) => updateGraphics({ snowIntensity: Number(e.target.value) })}
                />
              </label>

              <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)', margin: '4px 0' }} />

              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span>Music Volume ({Math.round(audio.musicVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.musicVolume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    updateAudio({ musicVolume: v });
                    soundEngine.setVolumes(audio.muted, audio.masterVolume, v, audio.sfxVolume);
                  }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span>Sound Effects ({Math.round(audio.sfxVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.sfxVolume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    updateAudio({ sfxVolume: v });
                    soundEngine.setVolumes(audio.muted, audio.masterVolume, audio.musicVolume, v);
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
