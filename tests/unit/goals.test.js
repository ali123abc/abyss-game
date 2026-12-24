// What the game tells you to do next, at every point of the journey.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextGoal, journey, suggest } from '../../js/goals.js';
import { GROUNDS, newRivals } from '../../js/data.js';

const KEYS = { map: 'Press M', mate: 'press F', reef: 'Press G' };
const grounds = (...yours) => Object.fromEntries(Object.entries(GROUNDS).map(([id, D]) => [id, yours.includes(id) ? { state: 'yours', owner: null, met: true } : { state: D.owner ? 'rival' : 'wild', owner: D.owner || null, met: false }]));
const at = ({ stage = 0, full = false, atHome = false, homeless = false, ground = null, raid = null, yours = [], lived = 0, ...run } = {}) => ({
  stage, full, atHome, homeless, ground, raid, held(id) { return this.run.grounds[id].state === 'yours'; }, shared: () => false, reach() { return yours.length; }, worth: id => GROUNDS[id].algae,
  run: { home: { level: homeless ? 0 : 1, mates: 2, at: [0, 0] }, dna: 0, found: [], rivals: newRivals(), grounds: grounds(...yours), sea: { phase: 'calm', lived, kind: null }, ...run },
});
const next = q => nextGoal(at(q), KEYS), far = { stage: 4, home: { level: 5, mates: 5 }, heard: true };

test('it leads from the first home to the shore', () => {
  assert.match(next({ homeless: true }).how, /0 of 4 places/); assert.match(next({}).say, /grow into a Swimmer/); assert.match(next({}).how, /reef level 2, for 40 DNA/);
  assert.match(next({ dna: 40 }).how, /enough DNA. Swim home and press G/); assert.match(next({ full: true }).how, /costs 40 DNA/); assert.match(next({ ready: true, full: true }).how, /press F/);
  assert.match(next({ ...far, full: true }).say, /Claim a feeding ground/); assert.match(next({ ...far, yours: ['shelf', 'tangle', 'fall'] }).say, /full size/);
  assert.match(next({ ...far, full: true, yours: ['shelf', 'tangle', 'fall'], lived: 1 }).say, /one more change of the sea/); assert.match(next({ ...far, called: true }).how, /gold arrow/); assert.equal(next({ ...far, won: true }), null);
});

test('what the ending needs is shown as soon as the map opens, not only at the end', () => {
  assert.equal(next({ home: { level: 2, mates: 3 } }).rest, ''); const q = next({ stage: 1, home: { level: 3, mates: 4 }, heard: true, yours: ['shelf'] }); assert.equal(q.rest, 'To reach the shore: 1 of 3 feeding grounds, 0 of 2 sea changes');
});

test('feeding grounds are suggested a little at a time, well before the end', () => {
  const q = { home: { level: 5, mates: 5 }, heard: true }; assert.match(next({ ...q, stage: 1 }).say, /Eat/); assert.match(next({ ...q, stage: 2 }).say, /Claim a feeding/); assert.match(next({ ...q, stage: 2, yours: ['shelf'] }).say, /Eat/); assert.match(next({ ...q, stage: 3, yours: ['shelf'] }).say, /Claim another/);
});

test('the arrow goes to a ground you do not hold, and your own mark comes first', () => {
  assert.equal(GROUNDS[suggest(at(far))].owner, undefined, 'a wild guardian is suggested before a champion'); const all = Object.keys(GROUNDS); for (let i = 0; i <= all.length; i++) { const id = suggest(at({ ...far, yours: all.slice(0, i) })); assert.ok(i === all.length ? id === null : !all.slice(0, i).includes(id)); }
  assert.equal(next({ ...far, mark: 'ember' }).to, 'ember'); assert.equal(next({ ...far, mark: 'sunspear' }).to, undefined, 'nothing says to follow an arrow that leads elsewhere');
});

test('beside a guardian it says how to win', () => { assert.deepEqual([next({ ...far, ground: 'shelf' }).say, next({ ...far, ground: 'meadow' }).say], ['Beat Old Ramhorn', 'Beat the Sunspear champion']); assert.match(next({ ...far, ground: 'meadow' }).how, /gifts/); });

test('stepping just outside a ground during a fight does not change the line', () => {
  const g = away => Object.assign(at(far), { player: { x: 0, y: 0 }, reefR: () => 10, reefPos: id => ({ x: id === 'shelf' ? away : 900, y: 0 }) }); const there = nextGoal(g(5), KEYS); assert.equal(there.say, 'Beat Old Ramhorn'); assert.equal(there.at, 'shelf'); assert.equal(nextGoal(g(25), KEYS, there.at).say, there.say); assert.equal(nextGoal(g(25), KEYS).say, 'Claim a feeding ground'); assert.equal(nextGoal(g(40), KEYS, there.at).say, 'Claim a feeding ground');
});

test('the journey ticks off what is done', () => {
  const done = q => journey(at(q)).map(s => s.done); assert.deepEqual(done({ homeless: true }), [false, false, false, false, false, false]); assert.deepEqual(done({ ...far, full: true, yours: ['shelf', 'fall', 'tangle'], lived: 1 }), [true, true, true, true, false, false]);
  assert.deepEqual(done({ ...far, called: true }), [true, true, true, true, true, false]); assert.ok(done({ ...far, called: true, won: true }).every(Boolean));
});
