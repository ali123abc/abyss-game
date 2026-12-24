// Quick checks on goliaths: what a save remembers, where they live, and that a family can be large enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/data.js';
import { GOLIATH, loadGoliath } from '../../js/goliath.js';

test('an old or broken save gets a goliath that makes sense', () => {
  for (const q of [undefined, null, 5, {}, { on: 'yes', at: 99, hp: NaN, wait: -4, lap: 'x', beaten: null }]) { const s = loadGoliath(q); assert.equal(s.on, false); assert.ok(s.at >= -1 && s.at < GOLIATH.haunts.length); for (const k of ['at', 'lap', 'hp', 'wait', 'beaten']) assert.ok(Number.isFinite(s[k]), k); assert.ok(s.hp > 0); }
  const kept = { on: true, at: 2, lap: .5, hp: .4, wait: 0, beaten: 3 }; assert.deepEqual(loadGoliath(kept), kept);
});

test('goliaths live clear of every home, reef and feeding ground', () => {
  const places = [...Object.values(D.SITES).map(s => [...s.at, D.HOME.size.at(-1)]), ...Object.values(D.RIVALS).map(s => [...s.at, D.HOME.size.at(-1)]), ...Object.values(D.GROUNDS).map(s => [...s.at, D.HOME.size[D.GROUND.level - 1]])];
  for (const [x, y] of GOLIATH.haunts) for (const [px, py, r] of places) assert.ok(Math.hypot(x - px, y - py) > r + GOLIATH.roam + GOLIATH.size, `${x}, ${y} is too close to ${px}, ${py}`);
});

test('a home in any of the four places can feed a large enough pack', () => { for (const [id, s] of Object.entries(D.SITES)) assert.ok(Math.min(D.HOME.mates[GOLIATH.hear - 1], D.GROUND.home + (s.food || 0)) + 1 >= GOLIATH.pack, id); });
