import test from 'node:test'; import assert from 'node:assert/strict';
import { shelters, boulders, ROOM, ROCKS } from '../../js/cover.js';
import { SITES, RIVALS, GROUNDS, HOME, upgradeSave, startCell, freshFamily, newRivals } from '../../js/data.js';
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('every rock shelter has room inside and two ways in', () => { for (const kind of [0, 1, 2]) {
  const L = boulders(kind); for (const l of L) { assert.ok(Math.hypot(l.x, l.y) - l.r > ROOM - .1); assert.ok(Math.hypot(l.x, l.y) + l.r <= ROCKS + .05); }
  for (const side of [1, -1]) { const a = L.filter(l => l.x * side > 0); let gap = 99; for (const p of a.filter(l => l.y > 0)) for (const q of a.filter(l => l.y < 0)) gap = Math.min(gap, far([p.x, p.y], [q.x, q.y]) - p.r - q.r); assert.ok(gap > 3 && gap < 6, `way in is ${gap}`); }
} });
test('there are shelters to find, and none on top of a place, a colony or a feeding ground', () => {
  assert.ok(shelters.length > 15, String(shelters.length)); for (const s of shelters) { for (const k in SITES) assert.ok(far([s.x, s.y], SITES[k].at) > HOME.size[0] + ROCKS, k); for (const D of Object.values({ ...RIVALS, ...GROUNDS })) assert.ok(far([s.x, s.y], D.at) > HOME.size[4]); }
});
test('the four places are apart from each other and leave room for a full-size home', () => {
  const L = Object.values(SITES); for (const a of L) { for (const b of L) if (a !== b) assert.ok(far(a.at, b.at) > 50); for (const D of Object.values(RIVALS)) assert.ok(far(a.at, D.at) > HOME.size[4] * 2); for (const D of Object.values(GROUNDS)) assert.ok(far(a.at, D.at) > HOME.size[4] + HOME.size[1]); assert.ok(a.good && a.bad); }
});
test('games saved before there was a choice of home still work', () => {
  const s = upgradeSave({ stage: 1, diet: 'plant', cell: startCell('plant'), seen: [], unlocked: ['filter'], dna: 1, home: { level: 2, mates: 2 }, rivals: newRivals(), geo: { x: 3, y: 0 }, zones: ['open'], ...freshFamily() }); assert.ok(s); assert.equal(s.home.at, undefined); assert.deepEqual(s.found, []);
});
