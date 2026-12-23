import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore } from '../state/useGameStore';

const CANONICAL_VIDEO_URL = '/intro/winter_kingdom_intro.mp4';
const FALLBACK_UPLOADED_VIDEO_URL =
  '/starting%20video/WhatsApp%20Video%202026-12-22%20at%203.53.59%20AM.mp4';

const INTRO_VIDEO_URL =
  typeof __INTRO_VIDEO_URL__ !== 'undefined' && __INTRO_VIDEO_URL__
    ? __INTRO_VIDEO_URL__
    : CANONICAL_VIDEO_URL;
const FIRST_FRAME_URL =
  typeof __FIRST_FRAME_URL__ !== 'undefined' && __FIRST_FRAME_URL__
    ? __FIRST_FRAME_URL__
    : '/assets/starting_first_frame.jpg';
const FINAL_FRAME_URL =
  typeof __FINAL_FRAME_URL__ !== 'undefined' && __FINAL_FRAME_URL__
    ? __FINAL_FRAME_URL__
    : '/assets/starting_final_frame.jpg';
const HAS_INTRO_VIDEO =
  typeof __HAS_INTRO_VIDEO__ !== 'undefined' ? Boolean(__HAS_INTRO_VIDEO__) : true;

export function IntroCinematic() {
  const phase = useGameStore((s) => s.phase);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const loadProgress = useGameStore((s) => s.loadProgress);
  const storyConfig = useGameStore((s) => s.storyConfig);
  const setPhase = useGameStore((s) => s.setPhase);
  const setSceneBootReady = useGameStore((s) => s.setSceneBootReady);
  const setIntroVideoActive = useGameStore((s) => s.setIntroVideoActive);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [localVideoSrc, setLocalVideoSrc] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState(0);
  const [videoReadyToPlay, setVideoReadyToPlay] = useState(false);

  const [videoDone, setVideoDone] = useState(!HAS_INTRO_VIDEO);
  const [videoFading, setVideoFading] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progressPct, setProgressPct] = useState(0);
  const [holdingFinalFrame, setHoldingFinalFrame] = useState(false);
  const [handoffFading, setHandoffFading] = useState(false);

  const finishedRef = useRef(false);
  const enteringRef = useRef(false);
  const resetToStartRef = useRef(false);
  const sceneBootedRef = useRef(false);
  const fallbackAttemptedRef = useRef(false);

  const revokeBlob = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const bootSceneOnce = useCallback(() => {
    if (sceneBootedRef.current) return;
    sceneBootedRef.current = true;
    setSceneBootReady(true);
  }, [setSceneBootReady]);

  // Keep WebGL rendering paused while the full-screen video is downloading or playing
  useEffect(() => {
    const active = phase === 'title' && HAS_INTRO_VIDEO && !videoDone && !videoFailed;
    setIntroVideoActive(active);
    return () => {
      if (active) setIntroVideoActive(false);
    };
  }, [phase, videoDone, videoFailed, setIntroVideoActive]);

  // Preload 100% of the original MP4 into local browser memory (Blob URL) before starting playback.
  // Same logic runs identically in local dev, preview, and Vercel production builds.
  useEffect(() => {
    if (phase !== 'title' || !HAS_INTRO_VIDEO || videoDone || videoFailed) return;
    const controller = new AbortController();
    let cancelled = false;

    const downloadFullVideo = async (url: string): Promise<string> => {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: 'force-cache',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error('Unexpected HTML response for video');
      }

      const contentLength = Number(response.headers.get('content-length') || 0);
      if (!response.body || typeof response.body.getReader !== 'function') {
        const blob = await response.blob();
        if (!cancelled) setDownloadPct(100);
        return URL.createObjectURL(blob);
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          if (!cancelled && contentLength > 0) {
            setDownloadPct(Math.min(99, Math.round((received / contentLength) * 100)));
          }
        }
      }

      const blobParts: BlobPart[] = chunks.map(
        (chunk) => chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer,
      );
      const blob = new Blob(blobParts, { type: 'video/mp4' });
      if (blob.size < 1024) {
        throw new Error('Downloaded video payload too small');
      }
      if (!cancelled) setDownloadPct(100);
      return URL.createObjectURL(blob);
    };

    const run = async () => {
      try {
        const objectUrl = await downloadFullVideo(INTRO_VIDEO_URL);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        blobUrlRef.current = objectUrl;
        setLocalVideoSrc(objectUrl);
      } catch (err: unknown) {
        if (cancelled) return;
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
          return;
        }
        // Try the alternate uploaded video URL before falling back to direct streaming
        if (INTRO_VIDEO_URL !== FALLBACK_UPLOADED_VIDEO_URL && !fallbackAttemptedRef.current) {
          fallbackAttemptedRef.current = true;
          try {
            const fallbackBlobUrl = await downloadFullVideo(FALLBACK_UPLOADED_VIDEO_URL);
            if (cancelled) {
              URL.revokeObjectURL(fallbackBlobUrl);
              return;
            }
            blobUrlRef.current = fallbackBlobUrl;
            setLocalVideoSrc(fallbackBlobUrl);
            return;
          } catch {
            // Fall through to direct streaming fallback
          }
        }
        if (!cancelled) {
          setDownloadPct(100);
          setLocalVideoSrc(INTRO_VIDEO_URL);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [phase, videoDone, videoFailed]);

  // Free local Blob URL memory on unmount
  useEffect(() => {
    return () => {
      revokeBlob();
    };
  }, [revokeBlob]);

  const handleEnter = useCallback(() => {
    if (enteringRef.current) return;
    enteringRef.current = true;
    bootSceneOnce();
    soundEngine.init();
    soundEngine.setZone('mountain-gate');
    setHandoffFading(true);
    setPhase('playing');
  }, [bootSceneOnce, setPhase]);

  const finishVideo = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    bootSceneOnce();
    const vid = videoRef.current;
    if (vid) {
      try {
        vid.pause();
      } catch {
        // Ignore pause errors on detached elements
      }
    }

    // Hold the exact final frame reference cleanly during the video -> live 3D bridge
    if (FINAL_FRAME_URL) {
      setHoldingFinalFrame(true);
    }
    setVideoFading(true);

    window.setTimeout(() => {
      revokeBlob();
      setLocalVideoSrc(null);
      setVideoDone(true);
      if (useGameStore.getState().assetsReady) {
        setHandoffFading(true);
        soundEngine.init();
        soundEngine.setZone('mountain-gate');
        setPhase('playing');
      }
    }, 380);
  }, [bootSceneOnce, revokeBlob, setPhase]);

  // If the video ended before 3D finished loading, hold the final frame until ready then crossfade in
  useEffect(() => {
    if (phase === 'title' && videoDone && holdingFinalFrame && assetsReady && !enteringRef.current) {
      const timer = window.setTimeout(() => {
        handleEnter();
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [phase, videoDone, holdingFinalFrame, assetsReady, handleEnter]);

  // Clear the final frame overlay cleanly after fade-out completes in playing phase
  useEffect(() => {
    if (phase === 'playing' && holdingFinalFrame && handoffFading) {
      const timer = window.setTimeout(() => {
        setHoldingFinalFrame(false);
        setHandoffFading(false);
      }, 950);
      return () => window.clearTimeout(timer);
    }
  }, [phase, holdingFinalFrame, handoffFading]);

  const attemptAutoplay = useCallback((vid: HTMLVideoElement, isCancelled?: () => boolean) => {
    vid.defaultMuted = true;
    vid.muted = true;
    vid.playsInline = true;
    vid.setAttribute('muted', '');
    vid.setAttribute('playsinline', '');
    vid.setAttribute('webkit-playsinline', '');

    if (!resetToStartRef.current) {
      resetToStartRef.current = true;
      try {
        vid.currentTime = 0;
      } catch {
        // Ignore seek before metadata is loaded
      }
    }

    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (isCancelled?.()) return;
          setNeedsTapToPlay(false);
        })
        .catch((err: unknown) => {
          if (isCancelled?.()) return;
          if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
            return;
          }
          setNeedsTapToPlay(true);
        });
    }
  }, []);

  // Start playback immediately once the full video Blob URL is mounted locally
  useEffect(() => {
    if (!localVideoSrc || phase !== 'title' || videoDone || videoFailed) return;
    const vid = videoRef.current;
    if (!vid) return;

    let cancelled = false;
    attemptAutoplay(vid, () => cancelled);

    return () => {
      cancelled = true;
    };
  }, [localVideoSrc, phase, videoDone, videoFailed, attemptAutoplay]);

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

  const toggleMute = () => {
    const vid = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (vid) {
      vid.muted = nextMuted;
      if (!nextMuted) {
        vid.removeAttribute('muted');
      } else {
        vid.setAttribute('muted', '');
      }
      if (!nextMuted && vid.paused) {
        vid.play().catch(() => {});
      }
    }
  };

  // Seamless final-frame dissolve layer bridging the video ending directly into the live 3D game
  if (phase === 'playing') {
    if (!holdingFinalFrame || !FINAL_FRAME_URL) return null;
    return (
      <div
        role="presentation"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 85,
          pointerEvents: 'none',
          backgroundColor: '#050814',
          backgroundImage: `url(${FINAL_FRAME_URL})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: handoffFading ? 0 : 1,
          transition: 'opacity 900ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    );
  }

  if (phase !== 'title') return null;

  // Opening original MP4 cinematic video mode (preloaded 100% into local browser memory first)
  if (HAS_INTRO_VIDEO && !videoDone && !videoFailed) {
    const backdropUrl = holdingFinalFrame ? FINAL_FRAME_URL : FIRST_FRAME_URL;
    const isBufferingLocally = !localVideoSrc;

    return (
      <div
        role="presentation"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 90,
          backgroundColor: '#050814',
          backgroundImage: !videoReadyToPlay && backdropUrl ? `url(${backdropUrl})` : undefined,
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          opacity: videoFading ? 0 : 1,
          transition: 'opacity 420ms ease',
          pointerEvents: videoFading ? 'none' : 'auto',
          overflow: 'hidden',
        }}
      >
        {localVideoSrc && (
          <video
            ref={videoRef}
            src={localVideoSrc}
            poster={FIRST_FRAME_URL || undefined}
            playsInline
            muted={isMuted}
            autoPlay
            preload="auto"
            disableRemotePlayback
            onCanPlayThrough={(e) => {
              setVideoReadyToPlay(true);
              const vid = e.currentTarget;
              if (!finishedRef.current && vid.paused) {
                attemptAutoplay(vid);
              }
            }}
            onLoadedData={(e) => {
              setVideoReadyToPlay(true);
              const vid = e.currentTarget;
              if (!finishedRef.current && vid.paused) {
                attemptAutoplay(vid);
              }
            }}
            onPlaying={() => {
              setVideoReadyToPlay(true);
              setNeedsTapToPlay(false);
              // Video is already 100% in local browser RAM — safely preload 3D assets in the background
              // while WebGL rendering remains paused until the video finishes.
              bootSceneOnce();
            }}
            onTimeUpdate={(e) => {
              const vid = e.currentTarget;
              if (vid.duration > 0 && Number.isFinite(vid.duration)) {
                setProgressPct(Math.min(100, (vid.currentTime / vid.duration) * 100));
              }
            }}
            onEnded={finishVideo}
            onError={() => {
              bootSceneOnce();
              revokeBlob();
              setVideoFailed(true);
              setVideoDone(true);
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              backgroundColor: '#050814',
              opacity: videoReadyToPlay ? 1 : 0,
              transition: 'opacity 180ms ease',
            }}
          />
        )}

        {/* Full-file local preload indicator before video playback starts */}
        {isBufferingLocally && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              backgroundColor: 'rgba(5, 8, 20, 0.56)',
            }}
          >
            <div
              className="font-display"
              style={{
                fontSize: '12px',
                letterSpacing: '0.24em',
                color: '#ffd98a',
                textTransform: 'uppercase',
              }}
            >
              Preparing Intro Video · {downloadPct}%
            </div>
            <div
              style={{
                width: '260px',
                maxWidth: '80vw',
                height: '5px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundImage: 'linear-gradient(90deg, #f5cd73, #42f5b3)',
                  transformOrigin: 'left center',
                  transform: `scaleX(${Math.max(0.03, downloadPct / 100)})`,
                  willChange: 'transform',
                }}
              />
            </div>
          </div>
        )}

        {localVideoSrc && needsTapToPlay && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(5, 8, 20, 0.42)',
            }}
          >
            <button
              type="button"
              className="btn-gold"
              onClick={() => {
                const vid = videoRef.current;
                if (!vid) return;
                vid.currentTime = 0;
                vid.muted = false;
                vid.removeAttribute('muted');
                setIsMuted(false);
                vid
                  .play()
                  .then(() => {
                    setNeedsTapToPlay(false);
                    bootSceneOnce();
                  })
                  .catch(() => {
                    vid.muted = true;
                    vid.setAttribute('muted', '');
                    setIsMuted(true);
                    vid
                      .play()
                      .then(() => {
                        setNeedsTapToPlay(false);
                        bootSceneOnce();
                      })
                      .catch(() => finishVideo());
                  });
              }}
            >
              <Play size={16} />
              Play Intro
            </button>
          </div>
        )}

        {/* Minimal GPU-composited playback progress hairline */}
        {!isBufferingLocally && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '2px',
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                backgroundImage: 'linear-gradient(90deg, #f5cd73, #42f5b3)',
                transformOrigin: 'left center',
                transform: `scaleX(${progressPct / 100})`,
                willChange: 'transform',
              }}
            />
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            right: '20px',
            bottom: '20px',
            zIndex: 95,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {!isBufferingLocally && (
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'rgba(255, 248, 232, 0.92)',
                backgroundColor: 'rgba(10, 15, 30, 0.78)',
                border: '1px solid rgba(255, 217, 138, 0.42)',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {isMuted ? 'Sound Off' : 'Sound On'}
            </button>
          )}

          <button
            type="button"
            data-skip-intro="true"
            onClick={finishVideo}
            style={{
              padding: '7px 14px',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'rgba(255, 248, 232, 0.92)',
              backgroundColor: 'rgba(10, 15, 30, 0.78)',
              border: '1px solid rgba(255, 217, 138, 0.44)',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            Skip Intro
          </button>
        </div>
      </div>
    );
  }

  // Fallback title/loading screen styled with the exact final video frame reference
  return (
    <div
      className="intro-overlay is-title"
      style={
        FINAL_FRAME_URL
          ? {
              backgroundColor: '#050814',
              backgroundImage: `linear-gradient(180deg, rgba(6, 12, 28, 0.42), rgba(5, 8, 20, 0.58)), url(${FINAL_FRAME_URL})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <div className="intro-star-glyph" />

      <div
        className="font-display"
        style={{
          fontSize: '12px',
          letterSpacing: '0.28em',
          color: '#ffd98a',
          textTransform: 'uppercase',
          marginBottom: '12px',
          textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)',
        }}
      >
        Santa Divyam · Winter Kingdom
      </div>

      <h1
        className="font-display"
        style={{
          fontSize: 'clamp(32px, 5.5vw, 56px)',
          lineHeight: 1.12,
          margin: '0 0 14px',
          color: '#fff8e8',
          textShadow: '0 8px 34px rgba(0, 0, 0, 0.85)',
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
            textShadow: '0 4px 20px rgba(0, 0, 0, 0.85)',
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
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              overflow: 'hidden',
              marginBottom: '10px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.5)',
            }}
          >
            <div
              style={{
                width: `${Math.max(8, loadProgress)}%`,
                height: '100%',
                backgroundImage: 'linear-gradient(90deg, #f5cd73, #42f5b3)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
          <div
            style={{
              fontSize: '12px',
              color: 'rgba(240, 246, 255, 0.92)',
              letterSpacing: '0.08em',
              textShadow: '0 2px 10px rgba(0,0,0,0.9)',
            }}
          >
            Entering Winter Kingdom · {loadProgress}%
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
