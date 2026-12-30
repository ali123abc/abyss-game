import test from 'node:test';
import assert from 'node:assert/strict';
import { FULL, outgrown, smallFor, viewFor } from '../../js/growth.js';
import { SPECIES, STAGE_R } from '../../js/data.js';
import { wildlife } from '../../js/species.js';

const onScreen = (stage, full) => STAGE_R[stage] * (1 + (FULL - 1) * full) / viewFor(stage, full);

test('growing up never makes you look smaller on the screen', () => {
  let last = 0; for (let s = 0; s < STAGE_R.length; s++) for (let f = 0; f <= 1.001; f += .1) { const now = onScreen(s, f); assert.ok(now >= last - 1e-9, `stage ${s}, bar ${f.toFixed(1)}: ${now} after ${last}`); last = now; }
});

test('everything else looks smaller the more you grow', () => {
  let last = 0; for (let s = 1; s < STAGE_R.length; s++) for (let f = 0; f <= 1.001; f += .25) { assert.ok(viewFor(s, f) >= last); last = viewFor(s, f); }
  for (let s = 1; s < STAGE_R.length; s++) assert.ok(viewFor(s, 0) > viewFor(s - 1, 1) * 1.3, `the view opens up on reaching stage ${s}`);
});

test('every growth stage has a cell to outgrow, in any game', () => {
  for (const seed of [1, 2, 3, 77, 4242, 987654]) {
    wildlife(seed); for (let s = 1; s < STAGE_R.length; s++) { const k = outgrown(s - 1, s, [], 'open'), r = SPECIES[k]?.r; assert.ok(r > STAGE_R[s - 1] && r < STAGE_R[s], `game ${seed}, stage ${s}: ${k}`); assert.ok(smallFor(s).length, `tiny cells at stage ${s}`); }
  }
});

test('the cell you have outgrown is one you have met, if there is one', () => {
  wildlife(1); const all = Object.keys(SPECIES).filter(k => outgrown(1, 2, [k], 'open') === k); assert.ok(all.length > 1); assert.equal(outgrown(1, 2, [all.at(-1)], 'open'), all.at(-1));
});
