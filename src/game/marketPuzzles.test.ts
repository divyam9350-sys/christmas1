import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOLVED_SLIDE_BOARD,
  createMemoryDeck,
  findSlideHint,
  isSlideBoardSolvable,
  isSlideBoardSolved,
  shuffleSlideBoard,
  trySlideChain,
  trySlideTile,
} from './marketPuzzles.ts';

test('createMemoryDeck creates exact pairs with unique ids', () => {
  const deck = createMemoryDeck(8, () => 0.42);
  assert.equal(deck.length, 16);
  const counts = new Map<string, number>();
  const ids = new Set<number>();
  for (const c of deck) {
    ids.add(c.id);
    counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1);
  }
  assert.equal(ids.size, 16);
  for (const count of counts.values()) {
    assert.equal(count, 2);
  }
});

test('shuffleSlideBoard stays a permutation of 0..8 and is not already solved', () => {
  const board = shuffleSlideBoard(40, () => 0.37);
  assert.equal(board.length, 9);
  assert.deepEqual([...board].sort((a, b) => a - b), SOLVED_SLIDE_BOARD);
  assert.equal(isSlideBoardSolved(board), false);
});

test('trySlideTile allows adjacent moves and blocks non-adjacent moves', () => {
  const board = [...SOLVED_SLIDE_BOARD];
  assert.equal(trySlideTile(board, 0), null);
  const moved = trySlideTile(board, 7);
  assert.ok(moved);
  assert.equal(moved[7], 8);
  assert.equal(moved[8], 7);
  const solvedAgain = trySlideTile(moved, 8);
  assert.ok(solvedAgain);
  assert.equal(isSlideBoardSolved(solvedAgain), true);
});

test('trySlideChain slides 2 tiles along same row or column and rejects diagonals', () => {
  const board = [...SOLVED_SLIDE_BOARD]; // empty at 8 (row 2, col 2)
  assert.equal(trySlideChain(board, 0), null); // diagonal
  const rowMoved = trySlideChain(board, 6); // row 2, col 0
  assert.deepEqual(rowMoved, [0, 1, 2, 3, 4, 5, 8, 6, 7]);
  const colMoved = trySlideChain(board, 2); // row 0, col 2
  assert.deepEqual(colMoved, [0, 1, 8, 3, 4, 2, 6, 7, 5]);
});

test('findSlideHint returns null for solved or unsolvable boards', () => {
  assert.equal(findSlideHint(SOLVED_SLIDE_BOARD), null);
  const unsolvable = [1, 0, 2, 3, 4, 5, 6, 7, 8];
  assert.equal(isSlideBoardSolvable(unsolvable), false);
  assert.equal(findSlideHint(unsolvable), null);
});

test('findSlideHint guides any shuffled board optimally to solved state', () => {
  // Deterministic one-move board
  const oneMove = [0, 1, 2, 3, 4, 5, 6, 8, 7];
  const h1 = findSlideHint(oneMove);
  assert.deepEqual(h1, { slotIdx: 8, piece: 7, direction: 'left', movesLeft: 1 });

  // Deeper shuffled board solved step-by-step via hints
  let board = shuffleSlideBoard(58, () => 0.61);
  assert.equal(isSlideBoardSolvable(board), true);
  const firstHint = findSlideHint(board);
  assert.ok(firstHint);
  const expectedMoves = firstHint.movesLeft;

  let steps = 0;
  while (!isSlideBoardSolved(board) && steps < 40) {
    const hint = findSlideHint(board);
    assert.ok(hint, 'Hint should exist while unsolved');
    const next = trySlideTile(board, hint.slotIdx);
    assert.ok(next, 'Hint move must be a legal adjacent slide');
    board = next;
    steps++;
  }
  assert.equal(isSlideBoardSolved(board), true);
  assert.equal(steps, expectedMoves);
});

