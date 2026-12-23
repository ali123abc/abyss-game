// The coral is drawn and made solid from one plan. These check that nobody can get trapped by it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { coralPlan, pushOut, openSpot, wayRound, GAP, HEART } from '../../js/coral.js';
import { HOME, RIVALS } from '../../js/data.js';
const hyp = Math.hypot, reefs = ['home', ...Object.keys(RIVALS)], solids = (l, id) => [{ x: 0, y: 0, r: HEART }, ...coralPlan(l, id).flatMap(o => o.lobes)];

for (const id of reefs) test(`reef ${id}: every way through is wide enough at every level`, () => {
  for (let l = 1; l <= 5; l++) {
    const plan = coralPlan(l, id); assert.ok(plan.length >= l * 2, 'has coral');
    for (const o of plan) for (const p of o.lobes) {
      assert.ok(hyp(p.x, p.y) + p.r < HOME.size[l - 1], 'stays inside the territory'); assert.ok(hyp(p.x, p.y) - p.r - HEART >= GAP - 1e-6, 'leaves room round the heart');
      for (const q of plan) if (q !== o) for (const k of q.lobes) assert.ok(hyp(p.x - k.x, p.y - k.y) - p.r - k.r >= GAP - 1e-6, 'leaves room between banks');
    }
    if (l > 1) assert.deepEqual(plan.slice(0, coralPlan(l - 1, id).length), coralPlan(l - 1, id), 'a growing reef keeps its old coral');
  }
});
test('the place where you start and come back is clear, even fully grown', () => { for (let l = 1; l <= 5; l++) for (const s of solids(l, 'home')) assert.ok(hyp(s.x - 3, s.y) > s.r + 1.2); });
test('cells find their way from outside every reef to the heart', () => {
  let lost = 0, all = 0;   // steering is by feel, not by map, so a rare one may dither. In the game it soon gives up and does something else
  for (const id of reefs) for (const l of [1, 2, 3, 4, 5]) for (let k = 0; k < 72; k++) {
    const L = solids(l, id), a = k * .0873, R = HOME.size[l - 1] + 3, c = { x: Math.cos(a) * R, y: Math.sin(a) * R, vx: 0, vy: 0, r: 1.2 }; let t = 0;
    for (; t < 40 && hyp(c.x, c.y) > HEART + 1.6; t += 1 / 30) { const to = wayRound(c, Math.atan2(-c.y, -c.x), L, { x: 0, y: 0 }); c.vx += (Math.cos(to) * 4 - c.vx) * .15; c.vy += (Math.sin(to) * 4 - c.vy) * .15; c.x += c.vx / 30; c.y += c.vy / 30; pushOut(c, c.r * .9, L); }
    all++; if (t > 25) lost++;
  }
  assert.ok(lost / all < .01, `${lost} of ${all} never arrived`);
});
test('something that appears inside coral is moved to open water', () => { for (const id of reefs) { const L = solids(5, id); for (const s of L) { const p = openSpot(s.x + .1, s.y, 1, L); assert.ok(L.every(q => hyp(p.x - q.x, p.y - q.y) > q.r + .95)); } } });
