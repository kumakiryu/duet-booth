import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFittedStageBox } from './stage-fit';

test('computeFittedStageBox fits tall photo strips inside compact mobile stages without clipping', () => {
  // 4-photo vertical strip (600x1800, 1:3) inside a 350x340 mobile stage
  const fit = computeFittedStageBox(350, 340, 600, 1800);
  assert.deepEqual(fit, { width: 113, height: 340 });
});

test('computeFittedStageBox fits wide landscape frames inside narrow portrait mobile stages', () => {
  // 16:9 landscape frame inside a 350x340 mobile stage
  const fit = computeFittedStageBox(350, 340, 1600, 900);
  assert.deepEqual(fit, { width: 350, height: 196 });
});

test('computeFittedStageBox fits square 2x2 grids cleanly', () => {
  const fit = computeFittedStageBox(360, 320, 1200, 1280);
  assert.deepEqual(fit, { width: 300, height: 320 });
});

test('computeFittedStageBox returns null for invalid or zero dimensions', () => {
  assert.equal(computeFittedStageBox(0, 300, 1200, 1200), null);
  assert.equal(computeFittedStageBox(300, -10, 1200, 1200), null);
  assert.equal(computeFittedStageBox(300, 300, 0, 1200), null);
});
