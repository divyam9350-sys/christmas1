import { useCallback, useEffect, useRef, useState } from 'react';
import { X, RotateCcw, Star, Trophy, Sparkles, Eye, EyeOff, Lightbulb } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import {
  createMemoryDeck,
  findSlideHint,
  isSlideBoardSolved,
  loadBestNumber,
  saveBestNumber,
  shuffleSlideBoard,
  trySlideChain,
  type MemoryMatchCard,
  type SlideDirection,
  type SlideHint,
} from '../game/marketPuzzles';
import { useGameStore } from '../state/useGameStore';
import { useUprightImageUrl } from '../utils/photoOrientation';
import type { MarketGameTab } from '../world/ChristmasMarketPlaza';

const TAB_ITEMS: Array<{ id: MarketGameTab; label: string; badge: string }> = [
  { id: 'match', label: 'Candy Match', badge: 'Memory Puzzle' },
  { id: 'slide', label: 'Photo Slide', badge: '3×3 Jigsaw' },
  { id: 'catch', label: 'Gift Catch', badge: 'Reflex Arcade' },
];

/* -------------------------------------------------------------------------- */
/*  1. CANDY MATCH — FESTIVE MEMORY PAIR PUZZLE                               */
/* -------------------------------------------------------------------------- */

function CandyMatchGame({ onEarnStars }: { onEarnStars: (n: number) => void }) {
  const [pairs, setPairs] = useState<6 | 8 | 10>(8);
  const [cards, setCards] = useState<MemoryMatchCard[]>(() => createMemoryDeck(8));
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(() => loadBestNumber('wk_match_best_8'));
  const timerRef = useRef<number | null>(null);

  const clearPending = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearPending(), []);

  const resetDeck = useCallback((nextPairs: 6 | 8 | 10) => {
    clearPending();
    setPairs(nextPairs);
    setCards(createMemoryDeck(nextPairs));
    setFlippedIds([]);
    setMoves(0);
    setStreak(0);
    setLocked(false);
    setWon(false);
    setBestMoves(loadBestNumber(`wk_match_best_${nextPairs}`));
  }, []);

  const handleFlip = (index: number) => {
    if (locked || won) return;
    const card = cards[index];
    if (!card || card.flipped || card.matched) return;

    soundEngine.playMagicChime();
    const nextCards = cards.map((c, idx) => (idx === index ? { ...c, flipped: true } : c));
    const nextFlipped = [...flippedIds, index];
    setCards(nextCards);
    setFlippedIds(nextFlipped);

    if (nextFlipped.length < 2) return;

    const [aIdx, bIdx] = nextFlipped;
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setLocked(true);

    if (nextCards[aIdx].symbol === nextCards[bIdx].symbol) {
      soundEngine.playBellHit(Math.min(1, 0.35 + streak * 0.15));
      setStreak((s) => s + 1);
      timerRef.current = window.setTimeout(() => {
        setCards((prev) => {
          const updated = prev.map((c, idx) =>
            idx === aIdx || idx === bIdx ? { ...c, matched: true, flipped: true } : c,
          );
          if (updated.every((c) => c.matched)) {
            setWon(true);
            soundEngine.playGiftFanfare();
            const reward = pairs === 10 ? 3 : pairs === 8 ? 2 : 1;
            onEarnStars(reward);
            const prevBest = loadBestNumber(`wk_match_best_${pairs}`);
            if (prevBest === null || nextMoves < prevBest) {
              saveBestNumber(`wk_match_best_${pairs}`, nextMoves);
              setBestMoves(nextMoves);
            }
          }
          return updated;
        });
        setFlippedIds([]);
        setLocked(false);
      }, 280);
    } else {
      setStreak(0);
      timerRef.current = window.setTimeout(() => {
        setCards((prev) =>
          prev.map((c, idx) =>
            idx === aIdx || idx === bIdx ? { ...c, flipped: false } : c,
          ),
        );
        setFlippedIds([]);
        setLocked(false);
      }, 680);
    }
  };

  const cols = pairs === 10 ? 5 : 4;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '14px',
        }}
      >
        <div style={{ display: 'flex', gap: '6px' }}>
          {([
            { p: 6 as const, label: 'Cozy 4×3' },
            { p: 8 as const, label: 'Classic 4×4' },
            { p: 10 as const, label: 'Royal 5×4' },
          ]).map((opt) => (
            <button
              key={opt.p}
              className={pairs === opt.p ? 'btn-gold' : 'btn-glass'}
              style={{ padding: '6px 11px', fontSize: '12px' }}
              onClick={() => resetDeck(opt.p)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', color: '#e5eeff' }}>
          <span>Moves: <strong style={{ color: '#f5cd73' }}>{moves}</strong></span>
          {streak > 1 && <span style={{ color: '#ff9ec2' }}>Streak ×{streak}</span>}
          {bestMoves !== null && (
            <span style={{ opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Trophy size={13} color="#f5cd73" /> {bestMoves}
            </span>
          )}
          <button
            className="btn-glass"
            style={{ padding: '6px 10px', fontSize: '12px' }}
            onClick={() => resetDeck(pairs)}
          >
            <RotateCcw size={13} /> Shuffle
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: '10px',
          maxWidth: cols === 5 ? '500px' : '400px',
          margin: '0 auto',
        }}
      >
        {cards.map((card, idx) => {
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              onClick={() => handleFlip(idx)}
              style={{
                aspectRatio: '1 / 1',
                borderRadius: '14px',
                border: card.matched
                  ? '2px solid rgba(245, 205, 115, 0.85)'
                  : revealed
                    ? '2px solid rgba(255, 165, 200, 0.8)'
                    : '1px solid rgba(245, 205, 115, 0.28)',
                backgroundColor: card.matched
                  ? 'rgba(245, 205, 115, 0.2)'
                  : revealed
                    ? 'rgba(255, 248, 235, 0.14)'
                    : 'rgba(18, 28, 54, 0.88)',
                backgroundImage: revealed
                  ? 'none'
                  : 'linear-gradient(145deg, rgba(145, 26, 56, 0.5), rgba(20, 32, 62, 0.92))',
                fontSize: '30px',
                cursor: card.matched ? 'default' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'transform 0.18s ease, background-color 0.2s ease',
                transform: revealed ? 'scale(1.02)' : 'scale(1)',
                color: '#ffe599',
              }}
              aria-label={revealed ? card.symbol : 'Hidden holiday card'}
            >
              {revealed ? card.symbol : '✦'}
            </button>
          );
        })}
      </div>

      {won && (
        <div
          style={{
            marginTop: '14px',
            padding: '12px 16px',
            borderRadius: '12px',
            border: '1px solid rgba(245, 205, 115, 0.55)',
            backgroundColor: 'rgba(245, 205, 115, 0.14)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '14px', color: '#fff3cf', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="#f5cd73" /> Matched all pairs in <strong>{moves}</strong> moves! +{pairs === 10 ? 3 : pairs === 8 ? 2 : 1} Market Stars
          </span>
          <button className="btn-gold" style={{ padding: '7px 14px', fontSize: '12px' }} onClick={() => resetDeck(pairs)}>
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. STARLIGHT SLIDE — 3×3 REAL PHOTO SLIDING JIGSAW PUZZLE                 */
/* -------------------------------------------------------------------------- */

/** Pre-slices an upright image into 9 crisp square data URLs (smart face-safe cover crop). */
function useSquarePuzzleSlices(uprightUrl: string): string[] {
  const [slices, setSlices] = useState<string[]>([]);

  useEffect(() => {
    if (!uprightUrl) {
      setSlices([]);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2;
      // Bias slightly toward upper portrait area so faces stay centered
      const sy = Math.max(0, (img.naturalHeight - side) * 0.22);
      const tilePx = 180;
      const tileCanvas = document.createElement('canvas');
      tileCanvas.width = tilePx;
      tileCanvas.height = tilePx;
      const ctx = tileCanvas.getContext('2d');
      if (!ctx) return;

      const out: string[] = [];
      const srcTile = side / 3;
      for (let idx = 0; idx < 9; idx++) {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        ctx.clearRect(0, 0, tilePx, tilePx);
        ctx.drawImage(img, sx + c * srcTile, sy + r * srcTile, srcTile, srcTile, 0, 0, tilePx, tilePx);
        out.push(tileCanvas.toDataURL('image/jpeg', 0.9));
      }
      setSlices(out);
    };
    img.src = uprightUrl;
    return () => {
      cancelled = true;
    };
  }, [uprightUrl]);

  return slices;
}

const ALL_PIECES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const DIRECTION_ARROW: Record<SlideDirection, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

function PhotoSlideGame({ onEarnStars }: { onEarnStars: (n: number) => void }) {
  const memories = useGameStore((s) => s.memories);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [board, setBoard] = useState<number[]>(() => shuffleSlideBoard(58));
  const [moves, setMoves] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [hint, setHint] = useState<SlideHint | null>(null);
  const [won, setWon] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(() => loadBestNumber('wk_slide_best'));

  // Live drag offset for the currently dragged tile
  const [dragState, setDragState] = useState<{
    piece: number;
    dx: number;
    dy: number;
  } | null>(null);
  const dragOriginRef = useRef<{
    piece: number;
    slotIdx: number;
    startX: number;
    startY: number;
    dirX: number;
    dirY: number;
    tileSize: number;
    moved: boolean;
  } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const boardStateRef = useRef<number[]>(board);
  boardStateRef.current = board;
  const movesRef = useRef(moves);
  movesRef.current = moves;

  const currentMemory = memories[photoIdx] ?? memories[0];
  const uprightUrl = useUprightImageUrl(currentMemory?.imageUrl, currentMemory?.rotationDeg ?? 0);
  const slices = useSquarePuzzleSlices(uprightUrl);

  const resetPuzzle = useCallback((nextIdx?: number) => {
    if (typeof nextIdx === 'number') setPhotoIdx(nextIdx);
    const fresh = shuffleSlideBoard(58);
    boardStateRef.current = fresh;
    movesRef.current = 0;
    setBoard(fresh);
    setMoves(0);
    setHint(null);
    setWon(false);
    setDragState(null);
    dragOriginRef.current = null;
  }, []);

  const commitSlide = useCallback(
    (slotIdx: number) => {
      if (won) return;
      const next = trySlideChain(boardStateRef.current, slotIdx, 3);
      if (!next) return;
      boardStateRef.current = next;
      setBoard(next);
      setHint(null);
      soundEngine.playMagicChime();
      const solved = isSlideBoardSolved(next);
      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      if (solved) {
        setWon(true);
        soundEngine.playGiftFanfare();
        onEarnStars(3);
        const prevBest = loadBestNumber('wk_slide_best');
        if (prevBest === null || nextMoves < prevBest) {
          saveBestNumber('wk_slide_best', nextMoves);
          setBestMoves(nextMoves);
        }
      }
    },
    [onEarnStars, won],
  );

  const handleRequestHint = useCallback(() => {
    if (won) return;
    const nextHint = findSlideHint(boardStateRef.current);
    setHint(nextHint);
    if (nextHint) soundEngine.playMagicChime();
  }, [won]);

  const handleApplyHint = useCallback(() => {
    if (won) return;
    const active = hint ?? findSlideHint(boardStateRef.current);
    if (!active) return;
    commitSlide(active.slotIdx);
    if (!isSlideBoardSolved(boardStateRef.current)) {
      setHint(findSlideHint(boardStateRef.current));
    }
  }, [commitSlide, hint, won]);

  // Arrow-key support for tactile keyboard play
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (won) return;
      const emptyIdx = boardStateRef.current.indexOf(8);
      const row = Math.floor(emptyIdx / 3);
      const col = emptyIdx % 3;
      let target = -1;
      if (e.key === 'ArrowUp' && row < 2) target = (row + 1) * 3 + col;
      else if (e.key === 'ArrowDown' && row > 0) target = (row - 1) * 3 + col;
      else if (e.key === 'ArrowLeft' && col < 2) target = row * 3 + (col + 1);
      else if (e.key === 'ArrowRight' && col > 0) target = row * 3 + (col - 1);
      if (target >= 0) {
        e.preventDefault();
        commitSlide(target);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commitSlide, won]);

  const emptyIdx = board.indexOf(8);
  const emptyRow = Math.floor(emptyIdx / 3);
  const emptyCol = emptyIdx % 3;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, piece: number, slotIdx: number) => {
    if (won) return;
    const row = Math.floor(slotIdx / 3);
    const col = slotIdx % 3;
    const sameRow = row === emptyRow;
    const sameCol = col === emptyCol;
    if (!sameRow && !sameCol) return;

    const dirX = sameRow ? Math.sign(emptyCol - col) : 0;
    const dirY = sameCol ? Math.sign(emptyRow - row) : 0;
    const rect = boardRef.current?.getBoundingClientRect();
    const tileSize = rect ? rect.width / 3 : 110;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      piece,
      slotIdx,
      startX: e.clientX,
      startY: e.clientY,
      dirX,
      dirY,
      tileSize,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const rawDx = e.clientX - origin.startX;
    const rawDy = e.clientY - origin.startY;
    if (Math.hypot(rawDx, rawDy) > 5) origin.moved = true;

    // Restrict drag strictly toward the open slot (0 .. tileSize)
    const dx = origin.dirX !== 0
      ? Math.max(0, Math.min(origin.tileSize, rawDx * origin.dirX)) * origin.dirX
      : 0;
    const dy = origin.dirY !== 0
      ? Math.max(0, Math.min(origin.tileSize, rawDy * origin.dirY)) * origin.dirY
      : 0;
    setDragState({ piece: origin.piece, dx, dy });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    setDragState(null);
    if (!origin) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const distAlong =
      (e.clientX - origin.startX) * origin.dirX +
      (e.clientY - origin.startY) * origin.dirY;

    // Slide immediately on a crisp tap/click OR any drag toward the empty slot (> 12px)
    if (!origin.moved || distAlong > 12) {
      commitSlide(origin.slotIdx);
    }
  };

  const handlePointerCancel = () => {
    dragOriginRef.current = null;
    setDragState(null);
  };

  const selectable = memories.slice(0, Math.min(6, memories.length));

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {selectable.map((m, idx) => (
            <button
              key={m.id}
              className={photoIdx === idx ? 'btn-gold' : 'btn-glass'}
              style={{ padding: '5px 10px', fontSize: '11px' }}
              onClick={() => resetPuzzle(idx)}
            >
              Photo {idx + 1}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#e5eeff', flexWrap: 'wrap' }}>
          <span>Moves: <strong style={{ color: '#f5cd73' }}>{moves}</strong></span>
          {bestMoves !== null && (
            <span style={{ opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Trophy size={13} color="#f5cd73" /> {bestMoves}
            </span>
          )}
          <button
            className={hint && !won ? 'btn-gold' : 'btn-glass'}
            style={{ padding: '6px 10px', fontSize: '12px' }}
            onClick={handleRequestHint}
            disabled={won}
            aria-label="Show best next move hint"
          >
            <Lightbulb size={13} /> Hint
          </button>
          <button
            className="btn-glass"
            style={{ padding: '6px 9px', fontSize: '12px' }}
            onClick={() => setShowNumbers((v) => !v)}
          >
            {showNumbers ? <EyeOff size={13} /> : <Eye size={13} />} {showNumbers ? 'Hide #' : 'Show #'}
          </button>
          <button
            className="btn-glass"
            style={{ padding: '6px 9px', fontSize: '12px' }}
            onClick={() => setShowPreview((v) => !v)}
          >
            {showPreview ? 'Hide Photo' : 'Preview'}
          </button>
          <button className="btn-glass" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => resetPuzzle()}>
            <RotateCcw size={13} /> Shuffle
          </button>
        </div>
      </div>

      {hint && !won && (
        <div
          style={{
            marginBottom: '12px',
            padding: '8px 12px',
            borderRadius: '11px',
            border: '1px solid rgba(116, 255, 198, 0.5)',
            backgroundColor: 'rgba(18, 64, 56, 0.55)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12.5px',
            color: '#eafff6',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Lightbulb size={14} color="#74ffc6" />
            Slide tile <strong style={{ color: '#ffe599' }}>#{hint.piece + 1}</strong>{' '}
            <strong style={{ color: '#74ffc6' }}>{hint.direction} {DIRECTION_ARROW[hint.direction]}</strong>
            <span style={{ opacity: 0.8 }}>
              ({hint.movesLeft} {hint.movesLeft === 1 ? 'move' : 'moves'} to solve)
            </span>
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              className="btn-gold"
              style={{ padding: '4px 10px', fontSize: '11.5px' }}
              onClick={handleApplyHint}
            >
              Auto-Move
            </button>
            <button
              className="btn-glass"
              style={{ padding: '4px 8px', fontSize: '11.5px' }}
              onClick={() => setHint(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: '14px', flexWrap: 'wrap' }}>
        {/* Fixed-order absolute tile board — smooth 180ms GPU slide & zero DOM reordering */}
        <div
          ref={boardRef}
          style={{
            position: 'relative',
            width: 'min(360px, 82vw)',
            aspectRatio: '1 / 1',
            borderRadius: '16px',
            backgroundColor: 'rgba(10, 16, 34, 0.94)',
            border: won ? '2px solid rgba(245, 205, 115, 0.95)' : '1px solid rgba(245, 205, 115, 0.35)',
            overflow: 'hidden',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          {ALL_PIECES.map((piece) => {
            if (piece === 8 && !won) return null;
            const slotIdx = board.indexOf(piece);
            const row = Math.floor(slotIdx / 3);
            const col = slotIdx % 3;
            const movable = !won && (row === emptyRow || col === emptyCol);
            const isHinted = !won && hint?.slotIdx === slotIdx;
            const isDragging = dragState?.piece === piece;
            const extraX = isDragging ? dragState.dx : 0;
            const extraY = isDragging ? dragState.dy : 0;

            return (
              <button
                key={`tile-${piece}`}
                type="button"
                onPointerDown={(e) => handlePointerDown(e, piece, slotIdx)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '33.3333%',
                  height: '33.3333%',
                  padding: '2px',
                  border: 0,
                  backgroundColor: 'transparent',
                  cursor: won ? 'default' : movable ? 'grab' : 'not-allowed',
                  transform: `translate3d(calc(${col * 100}% + ${extraX}px), calc(${row * 100}% + ${extraY}px), 0)`,
                  transition: isDragging ? 'none' : 'transform 175ms cubic-bezier(0.22, 1, 0.36, 1)',
                  zIndex: isDragging ? 5 : isHinted ? 4 : 2,
                  touchAction: 'none',
                }}
                aria-label={`Slide tile ${piece + 1}`}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    border: won
                      ? '1px solid rgba(245, 205, 115, 0.7)'
                      : isHinted
                        ? '2.5px solid #74ffc6'
                        : movable
                          ? '1.5px solid rgba(245, 205, 115, 0.65)'
                          : '1px solid rgba(255, 240, 200, 0.22)',
                    backgroundColor: '#1b2644',
                    boxShadow: isDragging
                      ? '0 10px 24px rgba(0,0,0,0.45)'
                      : isHinted
                        ? '0 0 18px rgba(116, 255, 198, 0.75), inset 0 0 14px rgba(116, 255, 198, 0.3)'
                        : 'none',
                  }}
                >
                  {slices[piece] && (
                    <img
                      src={slices[piece]}
                      alt=""
                      draggable={false}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {isHinted && hint && (
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'rgba(10, 42, 38, 0.3)',
                        pointerEvents: 'none',
                      }}
                    >
                      <span
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '999px',
                          backgroundColor: 'rgba(12, 52, 46, 0.9)',
                          border: '2px solid #74ffc6',
                          color: '#74ffc6',
                          fontSize: '20px',
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 0 14px rgba(116, 255, 198, 0.65)',
                        }}
                      >
                        {DIRECTION_ARROW[hint.direction]}
                      </span>
                    </span>
                  )}
                  {showNumbers && !won && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '6px',
                        left: '6px',
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(10, 14, 28, 0.82)',
                        color: '#ffe599',
                        fontSize: '12px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid rgba(245, 205, 115, 0.55)',
                        pointerEvents: 'none',
                      }}
                    >
                      {piece + 1}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {showPreview && uprightUrl && (
          <div
            style={{
              width: '132px',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(245, 205, 115, 0.45)',
              backgroundColor: 'rgba(10, 16, 34, 0.9)',
              padding: '6px',
            }}
          >
            <img
              src={uprightUrl}
              alt="Solved preview"
              draggable={false}
              style={{
                width: '120px',
                height: '120px',
                objectFit: 'cover',
                objectPosition: 'center 22%',
                borderRadius: '8px',
                display: 'block',
              }}
            />
            <div style={{ fontSize: '10px', textAlign: 'center', color: '#f5cd73', marginTop: '4px' }}>
              Target Photo
            </div>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', fontSize: '12px', opacity: 0.78, marginTop: '10px', color: '#dbe7ff' }}>
        Tap or drag any gold-bordered tile into the empty space (or use arrow keys)
      </div>

      {won && (
        <div
          style={{
            marginTop: '12px',
            padding: '12px 16px',
            borderRadius: '12px',
            border: '1px solid rgba(245, 205, 115, 0.55)',
            backgroundColor: 'rgba(245, 205, 115, 0.14)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '14px', color: '#fff3cf' }}>
            ✨ <strong>{currentMemory?.title || 'Photo'}</strong> revealed in {moves} moves! +3 Market Stars
          </span>
          <button className="btn-gold" style={{ padding: '7px 14px', fontSize: '12px' }} onClick={() => resetPuzzle()}>
            Shuffle Again
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. SANTA'S GIFT CATCH — 60 FPS CANVAS REFLEX ARCADE                       */
/* -------------------------------------------------------------------------- */

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  kind: 'gift' | 'ornament' | 'heart' | 'coal';
  size: number;
  spin: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

function GiftCatchGame({ onEarnStars }: { onEarnStars: (n: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(45);
  const [combo, setCombo] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => loadBestNumber('wk_catch_best') ?? 0);

  const stateRef = useRef({
    basketX: 250,
    targetX: 250,
    items: [] as FallingItem[],
    popups: [] as FloatingText[],
    spawnTimer: 0,
    score: 0,
    lives: 3,
    combo: 0,
    timeLeft: 45,
    keys: { left: false, right: false },
  });

  const startGame = () => {
    stateRef.current = {
      basketX: 250,
      targetX: 250,
      items: [],
      popups: [],
      spawnTimer: 0.2,
      score: 0,
      lives: 3,
      combo: 0,
      timeLeft: 45,
      keys: { left: false, right: false },
    };
    setScore(0);
    setLives(3);
    setCombo(0);
    setTimeLeft(45);
    setFinished(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let raf = 0;
    let last = performance.now();
    let uiAccum = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stateRef.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stateRef.current.keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stateRef.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      st.timeLeft = Math.max(0, st.timeLeft - dt);
      if (st.keys.left) st.targetX -= 380 * dt;
      if (st.keys.right) st.targetX += 380 * dt;
      st.targetX = Math.max(44, Math.min(W - 44, st.targetX));
      st.basketX += (st.targetX - st.basketX) * Math.min(1, dt * 16);

      // Escalating wave spawn rate
      const difficulty = 1 + (45 - st.timeLeft) / 30;
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        st.spawnTimer = Math.max(0.28, 0.72 / difficulty);
        const r = Math.random();
        const kind: FallingItem['kind'] =
          r < 0.12 ? 'heart' : r < 0.34 ? 'coal' : r < 0.62 ? 'ornament' : 'gift';
        st.items.push({
          x: 28 + Math.random() * (W - 56),
          y: -26,
          vy: (125 + Math.random() * 85) * Math.min(1.65, difficulty),
          kind,
          size: kind === 'heart' ? 20 : 22,
          spin: Math.random() * Math.PI * 2,
        });
      }

      // Draw snowy twilight market backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0f1b38');
      sky.addColorStop(0.75, '#1d2d56');
      sky.addColorStop(1, '#2b3e68');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Subtle twinkling stars
      ctx.fillStyle = 'rgba(255, 240, 195, 0.75)';
      for (let i = 0; i < 18; i++) {
        const sx = (i * 97 + 23) % W;
        const sy = (i * 53 + 17) % (H * 0.55);
        ctx.fillRect(sx, sy, 2, 2);
      }
      // Snow floor
      ctx.fillStyle = '#e7f1ff';
      ctx.fillRect(0, H - 24, W, 24);

      const basketY = H - 46;
      // Update & draw falling items
      const kept: FallingItem[] = [];
      for (const item of st.items) {
        item.y += item.vy * dt;
        item.spin += dt * 1.6;
        const hit =
          Math.abs(item.x - st.basketX) < 42 &&
          Math.abs(item.y - basketY) < 26;

        if (hit) {
          if (item.kind === 'coal') {
            st.lives -= 1;
            st.combo = 0;
            soundEngine.playBellShatter();
            st.popups.push({ x: item.x, y: basketY - 22, text: 'COAL -1♥', color: '#ff708d', life: 0.9 });
          } else {
            st.combo += 1;
            const mult = st.combo >= 8 ? 3 : st.combo >= 4 ? 2 : 1;
            const pts = (item.kind === 'heart' ? 50 : item.kind === 'ornament' ? 25 : 10) * mult;
            st.score += pts;
            soundEngine.playBellHit(Math.min(1, 0.3 + st.combo * 0.08));
            st.popups.push({
              x: item.x,
              y: basketY - 24,
              text: mult > 1 ? `+${pts} ×${mult}` : `+${pts}`,
              color: item.kind === 'heart' ? '#ff9ec2' : '#ffe599',
              life: 0.85,
            });
          }
          continue;
        }
        if (item.y > H + 30) continue;
        kept.push(item);

        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(Math.sin(item.spin) * 0.2);
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          item.kind === 'gift' ? '🎁' : item.kind === 'ornament' ? '🔮' : item.kind === 'heart' ? '💖' : '🪨',
          0,
          0,
        );
        ctx.restore();
      }
      st.items = kept;

      // Draw velvet sleigh catch basket
      ctx.fillStyle = '#a81e3b';
      ctx.beginPath();
      ctx.roundRect(st.basketX - 42, basketY - 12, 84, 24, 9);
      ctx.fill();
      ctx.strokeStyle = '#f5cd73';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffd978';
      ctx.fillRect(st.basketX - 38, basketY - 15, 76, 5);

      // Popups
      const nextPopups: FloatingText[] = [];
      for (const p of st.popups) {
        p.y -= 36 * dt;
        p.life -= dt;
        if (p.life <= 0) continue;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1;
        nextPopups.push(p);
      }
      st.popups = nextPopups;

      uiAccum += dt;
      if (uiAccum > 0.08) {
        uiAccum = 0;
        setScore(st.score);
        setLives(st.lives);
        setCombo(st.combo);
        setTimeLeft(Math.ceil(st.timeLeft));
      }

      if (st.lives <= 0 || st.timeLeft <= 0) {
        setScore(st.score);
        setLives(Math.max(0, st.lives));
        setTimeLeft(Math.ceil(st.timeLeft));
        setRunning(false);
        setFinished(true);
        soundEngine.playGiftFanfare();
        if (st.score >= 80) {
          onEarnStars(st.score >= 250 ? 3 : st.score >= 150 ? 2 : 1);
        }
        const prev = loadBestNumber('wk_catch_best') ?? 0;
        if (st.score > prev) {
          saveBestNumber('wk_catch_best', st.score);
          setHighScore(st.score);
        }
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onEarnStars, running]);

  const movePointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    stateRef.current.targetX = ((clientX - rect.left) / rect.width) * canvas.width;
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '10px',
          fontSize: '13px',
          color: '#e5eeff',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span>Score: <strong style={{ color: '#f5cd73' }}>{score}</strong></span>
          <span>Lives: <strong style={{ color: '#ff8fb6' }}>{'♥'.repeat(Math.max(0, lives)) || '0'}</strong></span>
          <span>Time: <strong>{timeLeft}s</strong></span>
          {combo >= 4 && <span style={{ color: '#ffd86b' }}>Combo ×{combo >= 8 ? 3 : 2}</span>}
        </div>
        <span style={{ opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Trophy size={13} color="#f5cd73" /> Best {highScore}
        </span>
      </div>

      <div style={{ position: 'relative', maxWidth: '500px', margin: '0 auto' }}>
        <canvas
          ref={canvasRef}
          width={500}
          height={310}
          onMouseMove={(e) => running && movePointer(e.clientX)}
          onTouchMove={(e) => {
            if (running && e.touches[0]) movePointer(e.touches[0].clientX);
          }}
          style={{
            width: '100%',
            display: 'block',
            borderRadius: '16px',
            border: '1px solid rgba(245, 205, 115, 0.35)',
            touchAction: 'none',
            cursor: running ? 'ew-resize' : 'default',
          }}
        />

        {!running && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '16px',
              backgroundColor: 'rgba(10, 16, 36, 0.72)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              padding: '20px',
              textAlign: 'center',
            }}
          >
            <div className="font-display" style={{ fontSize: '22px', color: '#ffe599' }}>
              {finished ? `Round Complete! Score: ${score}` : "Santa's Gift Catch"}
            </div>
            <div style={{ fontSize: '13px', color: '#dbe7ff', maxWidth: '340px', lineHeight: 1.5 }}>
              {finished
                ? score >= 80
                  ? `Awesome catch! You earned +${score >= 250 ? 3 : score >= 150 ? 2 : 1} Market Stars.`
                  : 'Score 80+ to earn Market Stars — give it another try!'
                : 'Move mouse, drag on touch, or press ← / → to catch Gifts (+10), Ornaments (+25) & Hearts (+50) while dodging Coal!'}
            </div>
            <button className="btn-gold" onClick={startGame}>
              {finished ? 'Play Again' : 'Start Catching'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  MAIN MARKET ARCADE MODAL                                                  */
/* -------------------------------------------------------------------------- */

export function MarketGamesModal() {
  const showMarketGame = useGameStore((s) => s.showMarketGame);
  const marketGameTab = useGameStore((s) => s.marketGameTab);
  const marketStars = useGameStore((s) => s.marketStars);
  const closeMarketGame = useGameStore((s) => s.closeMarketGame);
  const openMarketGame = useGameStore((s) => s.openMarketGame);
  const addMarketStars = useGameStore((s) => s.addMarketStars);

  useEffect(() => {
    if (!showMarketGame) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMarketGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeMarketGame, showMarketGame]);

  if (!showMarketGame) return null;

  return (
    <div className="modal-backdrop" onClick={closeMarketGame}>
      <div
        className="modal-card"
        style={{ maxWidth: '640px', width: '94vw', maxHeight: '92vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '11px',
                letterSpacing: '0.16em',
                color: '#f5cd73',
                textTransform: 'uppercase',
              }}
            >
              Starlight Christmas Market
            </div>
            <h3 className="font-display" style={{ margin: '2px 0 0', fontSize: '22px' }}>
              Market Puzzles &amp; Mini-Games
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 11px',
                borderRadius: '999px',
                border: '1px solid rgba(245, 205, 115, 0.45)',
                backgroundColor: 'rgba(245, 205, 115, 0.14)',
                fontSize: '13px',
                color: '#ffe599',
                fontWeight: 700,
              }}
            >
              <Star size={14} fill="#f5cd73" color="#f5cd73" /> {marketStars}
            </span>
            <button className="btn-glass" onClick={closeMarketGame} aria-label="Close market games">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Game switcher tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
          {TAB_ITEMS.map((tab) => {
            const active = marketGameTab === tab.id;
            return (
              <button
                key={tab.id}
                className={active ? 'btn-gold' : 'btn-glass'}
                style={{ padding: '8px 14px', fontSize: '13px' }}
                onClick={() => openMarketGame(tab.id)}
              >
                {tab.label}
                <span style={{ opacity: 0.78, fontSize: '11px', marginLeft: '6px' }}>
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {marketGameTab === 'match' && <CandyMatchGame onEarnStars={addMarketStars} />}
        {marketGameTab === 'slide' && <PhotoSlideGame onEarnStars={addMarketStars} />}
        {marketGameTab === 'catch' && <GiftCatchGame onEarnStars={addMarketStars} />}
      </div>
    </div>
  );
}
