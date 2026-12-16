import { useEffect, useRef, useState } from 'react';
import { Sparkles, Volume2 } from 'lucide-react';
import { christmasConfig } from '../config/christmasConfig';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore } from '../state/useGameStore';

export function IntroCinematic() {
  const phase = useGameStore((s) => s.phase);
  const setPhase = useGameStore((s) => s.setPhase);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [audioStarted, setAudioStarted] = useState(false);

  // Smooth automatic cinematic progression: dark -> flyover -> title
  useEffect(() => {
    if (phase === 'intro-dark') {
      const t = window.setTimeout(() => {
        setPhase('intro-flyover');
      }, 3200);
      return () => window.clearTimeout(t);
    }
    if (phase === 'intro-flyover') {
      const t = window.setTimeout(() => {
        setPhase('intro-title');
      }, 4800);
      return () => window.clearTimeout(t);
    }
  }, [phase, setPhase]);

  // Delicate falling snowflakes over the dark intro curtain
  useEffect(() => {
    if (phase !== 'intro-dark' && phase !== 'intro-flyover' && phase !== 'intro-title') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2,
      vy: 0.35 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.35,
      alpha: 0.25 + Math.random() * 0.65,
    }));

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > canvas.height + 4) {
          f.y = -4;
          f.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = `rgba(235, 246, 255, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [phase]);

  if (phase !== 'intro-dark' && phase !== 'intro-flyover' && phase !== 'intro-title') {
    return null;
  }

  const startSound = () => {
    if (!audioStarted) {
      soundEngine.init();
      soundEngine.setTheme('intro');
      soundEngine.playMagicChime();
      setAudioStarted(true);
    }
  };

  const enterGame = () => {
    startSound();
    soundEngine.setTheme('village');
    setPhase('playing');
  };

  const modeClass =
    phase === 'intro-dark'
      ? 'is-dark'
      : phase === 'intro-flyover'
        ? 'is-flyover'
        : 'is-title';

  return (
    <div className={`intro-overlay ${modeClass}`} onClick={startSound}>
      <canvas ref={canvasRef} className="intro-snow-canvas" />

      <div style={{ position: 'relative', zIndex: 2, maxWidth: 740 }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="intro-star-glyph" />
        </div>

        {phase === 'intro-dark' && (
          <p
            className="font-serif-lyric"
            style={{
              fontSize: 'clamp(19px, 2.6vw, 28px)',
              color: 'rgba(240, 244, 255, 0.85)',
              letterSpacing: '0.03em',
            }}
          >
            Click anywhere to awaken the winter music...
          </p>
        )}

        {phase === 'intro-flyover' && (
          <p
            className="font-serif-lyric"
            style={{
              fontSize: 'clamp(22px, 3vw, 34px)',
              lineHeight: 1.45,
              color: '#fff6e0',
              textShadow: '0 4px 24px rgba(0,0,0,0.8)',
              fontStyle: 'italic',
            }}
          >
            “{christmasConfig.introLines.opening}”
          </p>
        )}

        {phase === 'intro-title' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                fontSize: 13,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
                color: '#f5cd73',
              }}
            >
              Operation Christmas
            </div>
            <h1
              className="font-display"
              style={{
                margin: 0,
                fontSize: 'clamp(36px, 6vw, 66px)',
                fontWeight: 700,
                background: 'linear-gradient(180deg, #ffffff 15%, #f7d37c 90%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 6px 26px rgba(245, 200, 100, 0.35))',
              }}
            >
              {christmasConfig.herName}
            </h1>
            <p
              className="font-serif-lyric"
              style={{
                margin: 0,
                fontSize: 'clamp(20px, 2.5vw, 29px)',
                color: '#eef4ff',
                textShadow: '0 3px 16px rgba(0,0,0,0.75)',
              }}
            >
              {christmasConfig.introLines.welcomePrefix}
            </p>
            <p
              style={{
                margin: '0 0 10px',
                maxWidth: 540,
                fontSize: 14,
                color: 'rgba(222, 232, 250, 0.85)',
                lineHeight: 1.6,
              }}
            >
              {christmasConfig.introLines.welcomeSuffix}
            </p>
            <button className="btn-gold" onClick={enterGame}>
              <Sparkles size={18} />
              {christmasConfig.introLines.buttonLabel}
            </button>
          </div>
        )}
      </div>

      {/* Skip / Audio Cue Footer */}
      <div
        style={{
          position: 'absolute',
          bottom: 24,
          right: 24,
          zIndex: 5,
          display: 'flex',
          gap: 10,
        }}
      >
        {!audioStarted && (
          <button
            className="btn-glass"
            onClick={(e) => {
              e.stopPropagation();
              startSound();
            }}
          >
            <Volume2 size={15} /> Enable Sound
          </button>
        )}
        <button
          className="btn-glass"
          onClick={(e) => {
            e.stopPropagation();
            enterGame();
          }}
        >
          Skip Intro
        </button>
      </div>
    </div>
  );
}
