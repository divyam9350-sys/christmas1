export interface MemoryMatchCard {
  id: number;
  symbol: string;
  flipped: boolean;
  matched: boolean;
}

export const FESTIVE_SYMBOLS = ['🎄', '🎁', '⛄', '🔔', '⭐', '🦌', '🍪', '🎀', '🧦', '🕯️'];

export function createMemoryDeck(pairCount: number, rng: () => number = Math.random): MemoryMatchCard[] {
  const safePairs = Math.max(2, Math.min(FESTIVE_SYMBOLS.length, pairCount));
  const picked = FESTIVE_SYMBOLS.slice(0, safePairs);
  const deck: MemoryMatchCard[] = [];
  picked.forEach((symbol, i) => {
    deck.push({ id: i * 2, symbol, flipped: false, matched: false });
    deck.push({ id: i * 2 + 1, symbol, flipped: false, matched: false });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

/** 3x3 Sliding Tile Puzzle helpers (index 8 = empty tile). */
export const SOLVED_SLIDE_BOARD = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function getSlideNeighbors(emptyIdx: number, size = 3): number[] {
  const row = Math.floor(emptyIdx / size);
  const col = emptyIdx % size;
  const out: number[] = [];
  if (row > 0) out.push((row - 1) * size + col);
  if (row < size - 1) out.push((row + 1) * size + col);
  if (col > 0) out.push(row * size + (col - 1));
  if (col < size - 1) out.push(row * size + (col + 1));
  return out;
}

/** Guarantees a solvable shuffle by applying random legal moves from solved state. */
export function shuffleSlideBoard(moves = 64, rng: () => number = Math.random): number[] {
  const board = [...SOLVED_SLIDE_BOARD];
  let emptyIdx = 8;
  let prevIdx = -1;
  for (let i = 0; i < moves; i++) {
    const options = getSlideNeighbors(emptyIdx, 3).filter((idx) => idx !== prevIdx);
    const nextIdx = options[Math.floor(rng() * options.length)];
    board[emptyIdx] = board[nextIdx];
    board[nextIdx] = 8;
    prevIdx = emptyIdx;
    emptyIdx = nextIdx;
  }
  if (isSlideBoardSolved(board)) {
    // Perform one guaranteed pair of moves so board never starts solved
    board[8] = board[7];
    board[7] = 8;
  }
  return board;
}

export function trySlideTile(board: number[], tileIdx: number): number[] | null {
  const emptyIdx = board.indexOf(8);
  if (!getSlideNeighbors(emptyIdx, 3).includes(tileIdx)) return null;
  const next = [...board];
  next[emptyIdx] = next[tileIdx];
  next[tileIdx] = 8;
  return next;
}

/** Slides 1 or 2 tiles in the same row or column toward the empty slot. */
export function trySlideChain(board: number[], tileIdx: number, size = 3): number[] | null {
  const emptyIdx = board.indexOf(size * size - 1);
  if (emptyIdx === -1 || tileIdx === emptyIdx || tileIdx < 0 || tileIdx >= board.length) {
    return null;
  }
  const er = Math.floor(emptyIdx / size);
  const ec = emptyIdx % size;
  const tr = Math.floor(tileIdx / size);
  const tc = tileIdx % size;

  if (er !== tr && ec !== tc) return null;

  const next = [...board];
  if (er === tr) {
    const step = tc > ec ? 1 : -1;
    for (let c = ec; c !== tc; c += step) {
      next[er * size + c] = next[er * size + (c + step)];
    }
  } else {
    const step = tr > er ? 1 : -1;
    for (let r = er; r !== tr; r += step) {
      next[r * size + ec] = next[(r + step) * size + ec];
    }
  }
  next[tileIdx] = size * size - 1;
  return next;
}

export function isSlideBoardSolved(board: number[]): boolean {
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== i) return false;
  }
  return true;
}

export type SlideDirection = 'up' | 'down' | 'left' | 'right';

export interface SlideHint {
  /** Current board index (0..8) of the tile to slide into the empty slot. */
  slotIdx: number;
  /** Piece id (0..7) located at slotIdx. */
  piece: number;
  /** Direction the tile should move into the empty slot. */
  direction: SlideDirection;
  /** Exact minimum number of single-tile slides remaining to solve the board. */
  movesLeft: number;
}

/** A 3×3 sliding board (8-puzzle) is solvable iff non-empty inversion count is even. */
export function isSlideBoardSolvable(board: number[]): boolean {
  if (board.length !== 9) return false;
  const seen = new Set<number>();
  let inversions = 0;
  for (let i = 0; i < 9; i++) {
    const v = board[i];
    if (v < 0 || v > 8 || seen.has(v)) return false;
    seen.add(v);
    if (v === 8) continue;
    for (let j = i + 1; j < 9; j++) {
      if (board[j] !== 8 && v > board[j]) inversions++;
    }
  }
  return inversions % 2 === 0;
}

function slideHeuristic(board: number[]): number {
  let dist = 0;
  for (let i = 0; i < 9; i++) {
    const tile = board[i];
    if (tile === 8) continue;
    const r = Math.floor(i / 3);
    const c = i % 3;
    const tr = Math.floor(tile / 3);
    const tc = tile % 3;
    dist += Math.abs(r - tr) + Math.abs(c - tc);
  }
  // Linear conflict bonus (admissible): +2 per inverted pair already in target row/col
  for (let r = 0; r < 3; r++) {
    const base = r * 3;
    for (let c1 = 0; c1 < 3; c1++) {
      const t1 = board[base + c1];
      if (t1 === 8 || Math.floor(t1 / 3) !== r) continue;
      for (let c2 = c1 + 1; c2 < 3; c2++) {
        const t2 = board[base + c2];
        if (t2 === 8 || Math.floor(t2 / 3) !== r) continue;
        if (t1 > t2) dist += 2;
      }
    }
  }
  for (let c = 0; c < 3; c++) {
    for (let r1 = 0; r1 < 3; r1++) {
      const t1 = board[r1 * 3 + c];
      if (t1 === 8 || t1 % 3 !== c) continue;
      for (let r2 = r1 + 1; r2 < 3; r2++) {
        const t2 = board[r2 * 3 + c];
        if (t2 === 8 || t2 % 3 !== c) continue;
        if (t1 > t2) dist += 2;
      }
    }
  }
  return dist;
}

function encodeSlideBoard(board: number[]): number {
  let key = 0;
  for (let i = 0; i < 9; i++) {
    key = key * 9 + board[i];
  }
  return key;
}

function directionBetween(fromIdx: number, toIdx: number): SlideDirection {
  const dr = Math.floor(toIdx / 3) - Math.floor(fromIdx / 3);
  if (dr === -1) return 'up';
  if (dr === 1) return 'down';
  return toIdx < fromIdx ? 'left' : 'right';
}

interface AStarNode {
  key: number;
  board: number[];
  emptyIdx: number;
  g: number;
  f: number;
  firstMove: number;
}

const SLIDE_NEIGHBORS: number[][] = Array.from({ length: 9 }, (_, i) => getSlideNeighbors(i, 3));

/**
 * Exact A* solver for the 3×3 Photo Slide puzzle.
 * Returns the optimal next single-tile slide toward the solved board, or null if already solved/invalid.
 */
export function findSlideHint(board: number[]): SlideHint | null {
  if (isSlideBoardSolved(board) || !isSlideBoardSolvable(board)) return null;

  const startBoard = [...board];
  const startKey = encodeSlideBoard(startBoard);
  const startEmpty = startBoard.indexOf(8);
  const goalKey = encodeSlideBoard(SOLVED_SLIDE_BOARD);

  // Binary min-heap ordered by f (tie-break toward deeper g for snappier search)
  const heap: AStarNode[] = [
    {
      key: startKey,
      board: startBoard,
      emptyIdx: startEmpty,
      g: 0,
      f: slideHeuristic(startBoard),
      firstMove: -1,
    },
  ];
  const bestG = new Map<number, number>([[startKey, 0]]);

  const pushNode = (node: AStarNode) => {
    heap.push(node);
    let idx = heap.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      const cur = heap[idx];
      const par = heap[parent];
      if (cur.f < par.f || (cur.f === par.f && cur.g > par.g)) {
        heap[idx] = par;
        heap[parent] = cur;
        idx = parent;
      } else {
        break;
      }
    }
  };

  const popNode = (): AStarNode | undefined => {
    if (heap.length === 0) return undefined;
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let idx = 0;
      const len = heap.length;
      while (true) {
        const left = idx * 2 + 1;
        const right = left + 1;
        let smallest = idx;
        if (
          left < len &&
          (heap[left].f < heap[smallest].f ||
            (heap[left].f === heap[smallest].f && heap[left].g > heap[smallest].g))
        ) {
          smallest = left;
        }
        if (
          right < len &&
          (heap[right].f < heap[smallest].f ||
            (heap[right].f === heap[smallest].f && heap[right].g > heap[smallest].g))
        ) {
          smallest = right;
        }
        if (smallest === idx) break;
        const tmp = heap[idx];
        heap[idx] = heap[smallest];
        heap[smallest] = tmp;
        idx = smallest;
      }
    }
    return top;
  };

  let iterations = 0;
  while (heap.length > 0 && iterations++ < 250_000) {
    const cur = popNode()!;
    if (cur.key === goalKey) {
      const slotIdx = cur.firstMove;
      return {
        slotIdx,
        piece: board[slotIdx],
        direction: directionBetween(slotIdx, startEmpty),
        movesLeft: cur.g,
      };
    }

    const recorded = bestG.get(cur.key);
    if (recorded !== undefined && cur.g > recorded) continue;

    const neighbors = SLIDE_NEIGHBORS[cur.emptyIdx];
    for (let i = 0; i < neighbors.length; i++) {
      const nextEmpty = neighbors[i];
      const nextBoard = [...cur.board];
      nextBoard[cur.emptyIdx] = nextBoard[nextEmpty];
      nextBoard[nextEmpty] = 8;
      const nextKey = encodeSlideBoard(nextBoard);
      const nextG = cur.g + 1;
      const prevG = bestG.get(nextKey);
      if (prevG !== undefined && nextG >= prevG) continue;
      bestG.set(nextKey, nextG);
      pushNode({
        key: nextKey,
        board: nextBoard,
        emptyIdx: nextEmpty,
        g: nextG,
        f: nextG + slideHeuristic(nextBoard),
        firstMove: cur.firstMove === -1 ? nextEmpty : cur.firstMove,
      });
    }
  }

  return null;
}

export function loadBestNumber(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveBestNumber(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage quota errors
  }
}
