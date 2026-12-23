import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARRIVAL_FLIGHT_DURATION,
  REUNION_TOTAL_DURATION,
  evaluateReunionDirector,
} from './reunionDirector.ts';

test('reunion director transitions automatically across all 5 chapters', () => {
  const arrival = evaluateReunionDirector(1.0, 2.8, -149);
  assert.equal(arrival.shot, 'arrival');
  assert.equal(arrival.isFlying, true);
  assert.equal(arrival.arrivedLanded, false);

  const landed = evaluateReunionDirector(ARRIVAL_FLIGHT_DURATION + 0.5, 2.8, -149);
  assert.equal(landed.shot, 'arrival');
  assert.equal(landed.isFlying, false);
  assert.equal(landed.arrivedLanded, true);

  const dance = evaluateReunionDirector(10.0, 2.8, -149);
  assert.equal(dance.shot, 'dance');
  assert.equal(dance.isTwirling, false);

  const twirl = evaluateReunionDirector(14.6, 2.8, -149);
  assert.equal(twirl.shot, 'dance');
  assert.equal(twirl.isTwirling, true);

  const dip = evaluateReunionDirector(22.5, 2.8, -149);
  assert.equal(dip.shot, 'dip');

  const kiss = evaluateReunionDirector(28.5, 2.8, -149);
  assert.equal(kiss.shot, 'kiss');
  const kissDist = Math.hypot(
    kiss.santaPos.x - kiss.priiiiiPos.x,
    kiss.santaPos.z - kiss.priiiiiPos.z,
  );
  assert.ok(kissDist > 0.49 && kissDist < 0.55, `Expected exact lip-to-lip kiss spacing, got ${kissDist}`);
  // Camera views from the side profile (+X) so faces aren't occluded behind heads
  assert.ok(Math.abs(kiss.camPos.x) > 1.2, `Expected side-profile kiss cam, got x=${kiss.camPos.x}`);

  const embrace = evaluateReunionDirector(34.0, 2.8, -149);
  assert.equal(embrace.shot, 'embrace');
  assert.equal(embrace.finished, false);

  const done = evaluateReunionDirector(REUNION_TOTAL_DURATION + 0.2, 2.8, -149);
  assert.equal(done.finished, true);
  assert.equal(done.progress, 1);
});

test('kiss approaches gently before closing in', () => {
  const start = evaluateReunionDirector(25.45, 2.8, -149);
  const mid = evaluateReunionDirector(28.5, 2.8, -149);
  const dStart = Math.hypot(start.santaPos.x - start.priiiiiPos.x, start.santaPos.z - start.priiiiiPos.z);
  const dMid = Math.hypot(mid.santaPos.x - mid.priiiiiPos.x, mid.santaPos.z - mid.priiiiiPos.z);
  assert.ok(dMid < dStart, `Expected gentle approach (${dMid} < ${dStart})`);
});
