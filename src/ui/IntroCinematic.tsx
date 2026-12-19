import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore } from '../state/useGameStore';

const INTRO_VIDEO_URL = '/intro/priiiii_christmas_intro_720p.mp4';
const HAS_INTRO_VIDEO =
  typeof __HAS_INTRO_VIDEO__ !== 'undefined' && Boolean(__HAS_INTRO_VIDEO__);

export function IntroCinematic() {
  const phase = useGameStore((s) => s.phase);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const loadProgress = useGameStore((s) => s.loadProgress);
  const storyConfig = useGameStore((s) => s.storyConfig);
  const setPhase = useGameStore((s) => s.setPhase);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoDone, setVideoDone] = useState(!HAS_INTRO_VIDEO);
  const [videoFading, setVideoFading] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [waitingForAssets, setWaitingForAssets] = useState(false);
  const finishedRef = useRef(false);

  const handleEnter = useCallback(() => {
    soundEngine.init();
    soundEngine.setZone('mountain-gate');
    setPhase('playing');
  }, [setPhase]);

  const finishVideo = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const vid = videoRef.current;
    if (vid) {
      try {
        vid.pause();
      } catch {
        // Ignore pause errors on detached elements
      }
    }
    setVideoFading(true);
    window.setTimeout(() => {
      setVideoDone(true);
      if (useGameStore.getState().assetsReady) {
        handleEnter();
      } else {
        setWaitingForAssets(true);
      }
    }, 450);
  }, [handleEnter]);

  // Once assets finish loading after the video ended/skipped, seamlessly enter gameplay
  useEffect(() => {
    if (phase === 'title' && waitingForAssets && assetsReady) {
      handleEnter();
    }
  }, [phase, waitingForAssets, assetsReady, handleEnter]);

  // Attempt autoplay when the real MP4 cinematic is present
  useEffect(() => {
    if (phase !== 'title' || !HAS_INTRO_VIDEO || videoDone || videoFailed) return;
    const vid = videoRef.current;
    if (!vid) return;

    const attemptPlay = vid.play();
    if (attemptPlay && typeof attemptPlay.catch === 'function') {
      attemptPlay.catch(() => {
        setNeedsTapToPlay(true);
      });
    }
  }, [phase, videoDone, videoFailed]);

  // Keyboard shortcuts: Escape skips video; Enter/Space starts from title fallback
  useEffect(() => {
    if (phase !== 'title') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (HAS_INTRO_VIDEO && !videoDone && !videoFailed) {
        if (e.code === 'Escape') {
          e.preventDefault();
          finishVideo();
        }
        return;
      }
      if (assetsReady && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, videoDone, videoFailed, assetsReady, finishVideo, handleEnter]);

  if (phase !== 'title') return null;

  // Opening AI-generated cinematic video mode (active automatically when MP4 is present)
  if (HAS_INTRO_VIDEO && !videoDone && !videoFailed) {
    return (
      <div
        role="presentation"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 90,
          background: '#050814',
          opacity: videoFading ? 0 : 1,
          transition: 'opacity 450ms ease',
          pointerEvents: videoFading ? 'none' : 'auto',
          overflow: 'hidden',
        }}
      >
        <video
          ref={videoRef}
          src={INTRO_VIDEO_URL}
          playsInline
          muted
          autoPlay
          preload="auto"
          onEnded={finishVideo}
          onError={() => {
            setVideoFailed(true);
            setVideoDone(true);
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            background: '#050814',
          }}
        />

        {needsTapToPlay && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(5, 8, 20, 0.55)',
            }}
          >
            <button
              type="button"
              className="btn-gold"
              onClick={() => {
                const vid = videoRef.current;
                if (!vid) return;
                vid.play().then(() => setNeedsTapToPlay(false)).catch(() => finishVideo());
              }}
            >
              <Play size={16} />
              Play Intro
            </button>
          </div>
        )}

        <button
          type="button"
          data-skip-intro="true"
          onClick={finishVideo}
          style={{
            position: 'absolute',
            right: '20px',
            bottom: '20px',
            zIndex: 95,
            padding: '7px 14px',
            fontSize: '11px',
            fontWeight: 600,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: 'rgba(255, 248, 232, 0.92)',
            background: 'rgba(10, 15, 30, 0.58)',
            border: '1px solid rgba(255, 217, 138, 0.38)',
            borderRadius: '6px',
            backdropFilter: 'blur(6px)',
            cursor: 'pointer',
          }}
        >
          Skip Intro
        </button>
      </div>
    );
  }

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
