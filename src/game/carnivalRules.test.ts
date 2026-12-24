import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BELL_BREAK_SCORE,
  BELL_TOSS_POINTS,
  KID_CRY_END,
  KID_FLEE_END,
  KID_FLEE_START,
  computeBellHitDamageFactor,
  getKidPhaseAtElapsed,
  resolveBellTossThrow,
} from './carnivalRules.ts';

test('bell toss reaches break threshold cleanly in 5 throws of 20', () => {
  let score = 0;
  let broken = false;

  for (let i = 1; i <= 4; i++) {
    const res = resolveBellTossThrow(score, broken);
    score = res.nextScore;
    broken = res.broken;
    assert.equal(score, i * BELL_TOSS_POINTS);
    assert.equal(res.justBroke, false);
    assert.equal(broken, false);
  }

  const finalHit = resolveBellTossThrow(score, broken);
  assert.equal(finalHit.nextScore, BELL_BREAK_SCORE);
  assert.equal(finalHit.justBroke, true);
  assert.equal(finalHit.broken, true);

  const afterBreak = resolveBellTossThrow(finalHit.nextScore, finalHit.broken);
  assert.equal(afterBreak.justBroke, false);
  assert.equal(afterBreak.broken, true);
});

test('kid reaction timeline progresses crying -> punching -> fleeing -> gone', () => {
  assert.equal(getKidPhaseAtElapsed(false, 0, 0), 'idle');
  assert.equal(getKidPhaseAtElapsed(false, 0, 0.8), 'cheer');
  assert.equal(getKidPhaseAtElapsed(true, 0.5, 0), 'crying');
  assert.equal(getKidPhaseAtElapsed(true, KID_CRY_END + 0.1, 0), 'punching');
  assert.equal(getKidPhaseAtElapsed(true, KID_FLEE_START + 0.2, 0), 'fleeing');
  assert.equal(getKidPhaseAtElapsed(true, KID_FLEE_END + 0.1, 0), 'gone');
});

test('bell damage factor stays clamped between 0 and 1', () => {
  assert.equal(computeBellHitDamageFactor(-10), 0);
  assert.equal(computeBellHitDamageFactor(60), 0.6);
  assert.equal(computeBellHitDamageFactor(140), 1);
});
