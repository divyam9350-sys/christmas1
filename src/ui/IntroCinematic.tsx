import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore } from '../state/useGameStore';

export function IntroCinematic() {
  const phase = useGameStore((s) => s.phase);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const loadProgress = useGameStore((s) => s.loadProgress);
  const storyConfig = useGameStore((s) => s.storyConfig);
  const setPhase = useGameStore((s) => s.setPhase);

  const handleEnter = () => {
    soundEngine.init();
    soundEngine.setZone('mountain-gate');
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'title' || !assetsReady) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, assetsReady]);

  if (phase !== 'title') return null;

  return (
    <div className="intro-overlay is-title">
      <div className="intro-star-glyph" />

      <div
        className="font-display"
        style={{
          fontSize: '12px',
          letterSpacing: '0.28em',
          color: '#ffd98a',
          textTransform: 'uppercase',
          marginBottom: '12px',
        }}
      >
        Operation Christmas · Winter Kingdom
      </div>

      <h1
        className="font-display"
        style={{
          fontSize: 'clamp(32px, 5.5vw, 56px)',
          lineHeight: 1.12,
          margin: '0 0 14px',
          color: '#fff8e8',
          textShadow: '0 8px 34px rgba(0, 0, 0, 0.72)',
        }}
      >
        For {storyConfig.herName || 'Priiiii'}
      </h1>

      {storyConfig.introOpening.trim() && (
        <p
          className="font-serif-lyric"
          style={{
            fontSize: 'clamp(18px, 2.4vw, 24px)',
            fontStyle: 'italic',
            maxWidth: '580px',
            margin: '0 0 28px',
            color: '#e7efff',
            lineHeight: 1.5,
            textShadow: '0 4px 20px rgba(0, 0, 0, 0.75)',
          }}
        >
          “{storyConfig.introOpening}”
        </p>
      )}

      {!assetsReady ? (
        <div style={{ width: '280px', maxWidth: '84vw', marginTop: '12px' }}>
          <div
            style={{
              height: '6px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.14)',
              overflow: 'hidden',
              marginBottom: '10px',
            }}
          >
            <div
              style={{
                width: `${Math.max(8, loadProgress)}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #f5cd73, #ff8f70)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
          <div style={{ fontSize: '12px', color: 'rgba(230, 239, 255, 0.8)', letterSpacing: '0.08em' }}>
            Preparing Winter Kingdom · {loadProgress}%
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', marginTop: '8px' }}>
          <button className="btn-gold" data-start="true" onClick={handleEnter}>
            <Sparkles size={16} />
            Enter Wonderland
          </button>
        </div>
      )}
    </div>
  );
}
