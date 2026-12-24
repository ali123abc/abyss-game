// The rules for shaping the home reef: whatever is built or moved, nobody can be shut in, and nothing is ever lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDS, DECOR, KINDS, USES, CORALS, FORMS, ROOMS, DECORS, newShape, loadShape, homePlan, clash, others, nearest, itemThing, bankThing, bankAt, refit, totals, built, roomAt, decorAt } from '../../js/shape.js';
import { coralPlan, GAP, HEART } from '../../js/coral.js';
import { HOME } from '../../js/data.js';
const hyp = Math.hypot, LEVELS = HOME.size.map((_, i) => i + 1), put = (S, l, t, x = 0, y = 0) => { const p = nearest(itemThing({ t }), l, others(S, l), x, y); if (p) S.items.push({ t, x: p[0], y: p[1], a: 0 }); return !!p; };
// every solid thing keeps its distance from every other, as in coral.test.js
const open = (S, l) => {
  const banks = homePlan(l, S), solid = [[{ x: 0, y: 0, r: HEART }], ...banks.map(o => o.lobes), ...S.items.filter(o => KINDS[o.t].solid).map(o => [{ x: o.x, y: o.y, r: KINDS[o.t].r }])];
  solid.forEach((a, i) => solid.forEach((b, j) => { if (j > i) for (const p of a) for (const q of b) assert.ok(hyp(p.x - q.x, p.y - q.y) - p.r - q.r >= GAP - .01, 'a way through stays open'); })); for (const a of solid) for (const p of a) assert.ok(hyp(p.x, p.y) + p.r < HOME.size[l - 1], 'inside the territory');
};
const things = S => [...S.items, ...S.store].map(o => o.t).sort();

test('everything you can build is described, and has a good side and a catch', () => {
  for (const [k, D] of Object.entries(BUILDS)) { assert.ok(D.name && D.good && D.bad && USES[D.use] && D.cost > 0 && D.r > 0 && D.most > 0, k); } for (const [k, D] of Object.entries(DECOR)) assert.ok(D.name && D.cost > 0 && D.r > 0, k);
  assert.equal(ROOMS.length, HOME.size.length); assert.equal(DECORS.length, HOME.size.length); for (const l of LEVELS.slice(1)) assert.ok(roomAt(l) > roomAt(l - 1) && decorAt(l) > decorAt(l - 1));
});
test('a reef nobody has touched is exactly as it was before', () => { for (const l of LEVELS) { const S = newShape(); assert.equal(refit(S, l), 0); assert.deepEqual(S, newShape()); assert.deepEqual(homePlan(l, S), coralPlan(l, 'home')); assert.deepEqual(homePlan(l), coralPlan(l, 'home')); } });
test('there is a place for every kind of thing, even in the smallest reef', () => { for (const l of LEVELS) for (const t in KINDS) { const S = newShape(); assert.ok(put(S, l, t, 3, 2), `${t} at level ${l}`); open(S, l); } });
test('a full reef still has a way through everywhere', () => { for (const l of LEVELS) { const S = newShape(); for (let i = 0; i < roomAt(l); i++) put(S, l, ['thorns', 'anemone', 'lantern'][i % 3], Math.cos(i) * 5, Math.sin(i) * 5); assert.ok(built(S) >= 2, `level ${l}`); open(S, l); } });
test('things cannot stand outside the reef, on the heart or on each other', () => {
  const S = newShape(), at = (t, x, y) => clash({ t, x, y, a: 0 }, 2, others(S, 2)); assert.match(at('star', 12.4, 0), /outside/); assert.match(at('garden', 0, 0), /heart/); assert.match(at('star', NaN, 0), /outside/); const o = coralPlan(2)[0].lobes[0]; assert.match(at('nest', o.x, o.y), /already/); assert.match(at('thorns', o.x, o.y), /way through/);
});
test('coral can be moved and turned, and keeps its shape', () => {
  const l = 3, S = newShape(), o = coralPlan(l)[0], p = nearest(bankThing(o), l, others(S, l, null, 0), -9, -9, 1); assert.ok(p); S.moved[0] = p; const now = homePlan(l, S)[0].lobes, d = L => hyp(L[0].x - L.at(-1).x, L[0].y - L.at(-1).y); assert.ok(Math.abs(d(now) - d(o.lobes)) < 1e-9); const c = bankAt(homePlan(l, S)[0]); assert.ok(hyp(c.x - p[0], c.y - p[1]) < 1e-9); open(S, l);
});
test('a reef that grows round what you built, and shrinks again, loses nothing', () => {
  for (let seed = 1; seed < 9; seed++) {
    const S = newShape(); let l = 1, r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, kinds = Object.keys(KINDS);
    const step = () => { for (let i = 0; i < 12; i++) { const t = kinds[Math.floor(rnd() * kinds.length)]; if (BUILDS[t] ? built(S) < roomAt(l) : S.items.length - built(S) < decorAt(l)) put(S, l, t, (rnd() - .5) * 40, (rnd() - .5) * 40); } const plan = homePlan(l, S), k = plan[Math.floor(rnd() * plan.length)].k, o = coralPlan(l).find(o => o.k === k), p = nearest(bankThing(o), l, others(S, l, null, o.k), (rnd() - .5) * 30, (rnd() - .5) * 30, rnd() * 6, 10); if (p) S.moved[o.k] = p; };
    for (const to of [2, 3, 4, 5, 4, 3, 4]) {
      step(); open(S, l); const had = things(S), banks = [...homePlan(l, S).map(o => o.k), ...S.away]; refit(S, to, l); l = to; open(S, l); assert.deepEqual(things(S), had); assert.ok(built(S) <= roomAt(l)); for (const o of S.items) assert.equal(clash(o, l, others(S, l, o)), null);
      const all = new Set([...homePlan(l, S).map(o => o.k), ...S.away]); for (const o of coralPlan(l)) assert.ok(all.has(o.k), 'no coral is lost'); assert.equal(new Set(S.away).size, S.away.length); assert.ok(banks.length);
    }
  }
});
test('what you build adds up, and three of a kind give a speciality', () => {
  const S = newShape(), add = (...l) => { S.items = l.map(t => ({ t, x: 0, y: 0, a: 0 })); return totals(S); }; let T = add(); assert.deepEqual([T.algae, T.prey, T.room, T.grow, T.visit, T.raid, T.use], [0, 0, 0, 1, 1, 1, null]);
  const one = add('garden').visit; T = add('garden', 'garden'); assert.equal(T.algae, 2); assert.ok(one > 1 && T.visit > one, 'each garden draws more hunters'); assert.equal(T.use, null); T = add('garden', 'garden', 'net'); assert.deepEqual([T.use, T.algae, T.prey], ['feed', 3, 1]); T = add('nest', 'nest', 'spring'); assert.deepEqual([T.use, T.room, T.grow, T.hatch], ['raise', 2, 2, 1.5]); T = add('thorns', 'anemone', 'lantern'); assert.deepEqual([T.use, T.eats, T.hurt, T.guards], ['guard', 1, 1.5, 2]); assert.ok(T.visit < 1 && T.raid > 1); assert.equal(add('star', 'star', 'star').use, null);
});
test('a damaged or older save still opens', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}]) assert.deepEqual(loadShape(bad), newShape());
  const S = loadShape({ items: [{ t: 'garden', x: 1, y: 2 }, { t: 'nothing', x: 0, y: 0 }, { t: 'star', x: 'a', y: 0 }, { t: 'statue', x: 0, y: 5 }, null], store: [{ t: 'fan' }, { t: '?' }], moved: { 1: [1, 2, 3], 2: [1, 2], x: [1, 2, 3] }, away: [1, 1, -2, 'b'], coral: 'zzz', form: 9, line: 'red' });
  assert.deepEqual(S, { items: [{ t: 'garden', x: 1, y: 2, a: 0 }], store: [{ t: 'fan' }], moved: { 1: [1, 2, 3] }, away: [1], coral: 'sunrise', form: -1, line: null }); for (const k in CORALS) assert.equal(loadShape({ coral: k, form: FORMS.length - 1 }).coral, k);
});
