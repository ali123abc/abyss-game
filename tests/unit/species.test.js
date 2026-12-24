// Quick checks on the species that each new game invents for itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/data.js';
import { invent, wildlife, variants, SIZE_STEPS } from '../../js/species.js';

const seeds = Array.from({ length: 300 }, (_, i) => i * 7919 + 1), hand = Object.keys(D.SPECIES);
// the same rule as spawnWild in js/game.js for which sizes can appear
const fits = (s, S) => { const q = s.r / S, lim = s.scale || [.38, s.diet === 'meat' ? 2.15 : 2.7]; return q >= lim[0] && q <= lim[1] && (!s.home || s.home.open); };

test('a seed always gives the same species, and another seed gives different ones', () => { assert.deepEqual(invent(5), invent(5)); assert.notDeepEqual(Object.values(invent(5)).map(s => s.look), Object.values(invent(6)).map(s => s.look)); });

test('every invented species is complete and within sensible limits', () => {
  for (const seed of seeds) {
    const all = Object.values(invent(seed)); assert.equal(all.length, SIZE_STEPS.length * 2); assert.equal(new Set(all.map(s => s.name)).size, all.length, `two share a name in ${seed}`);
    for (const s of all) {
      const at = `${s.name} (${seed})`, L = s.look; assert.ok(s.name && s.note, at); for (const k of ['r', 'speed', 'tough', 'w']) assert.ok(s[k] > 0, `${at} ${k}`); for (const v of Object.values(L)) if (typeof v === 'number') assert.ok(Number.isFinite(v), at);
      assert.match(L.a, /^#[0-9a-f]{6}$/, at); assert.match(L.b, /^#[0-9a-f]{6}$/, at); assert.equal(L.mouth, s.diet === 'meat' ? 'jaw' : 'filter', at); assert.ok(!hand.some(k => D.SPECIES[k].name === s.name), at);
      if (s.diet === 'meat') assert.ok(s.speed > 2.8 && s.speed < 4.5 && s.power <= 1.1, at); else assert.ok(!s.power, at); if (s.spikes) assert.ok(L.spikes, `${at} shows its spikes`);
      const cover = D.armourOf(L); let open = 0; for (let i = 0; i < 360; i++) { const a = i / 180 * Math.PI; if (!cover.some(c => Math.abs(Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a))) < c.w)) open++; } assert.ok(open > 70, `${at} has a weak spot`);
      for (const z of Object.keys(s.home || {})) assert.ok(D.ZONES[z], at);
    }
  }
});

test('each growth stage meets invented grazers and hunters, and solid, cloudy and clear bodies all turn up', () => {
  const op = [0, 0, 0]; for (const seed of seeds) { const all = Object.values(invent(seed)); for (const s of all) op[s.look.op === 0 ? 0 : s.look.op < 1 ? 1 : 2]++; for (const S of D.STAGE_R) for (const diet of ['plant', 'meat']) assert.ok(all.some(s => s.diet === diet && fits(s, S)), `${diet} at ${S} in ${seed}`); }
  const n = op.reduce((a, b) => a + b); assert.ok(op.every(k => k / n > .1), op.join()); assert.ok(op[2] / n > .4);
});

test('invented species do not tip the balance between hunters and harmless cells', () => {
  const share = (list, S) => { let m = 0, t = 0; for (const s of list) if (fits(s, S)) { const w = s.w * (s.home?.open || 1); t += w; if (s.diet === 'meat') m += w; } return m / t; }, own = hand.map(k => D.SPECIES[k]);
  for (const S of D.STAGE_R) { let sum = 0; for (const seed of seeds) sum += share([...own, ...Object.values(invent(seed))], S); const was = share(own, S), is = sum / seeds.length; assert.ok(Math.abs(is - was) < .06, `at size ${S}: ${was.toFixed(2)} became ${is.toFixed(2)}`); }
});

test('a new game swaps the invented species and leaves the others alone', () => {
  wildlife(1); const a = Object.keys(D.SPECIES); assert.equal(a.length, hand.length + SIZE_STEPS.length * 2); wildlife(2); const b = Object.keys(D.SPECIES); assert.equal(b.length, a.length); assert.deepEqual(b.filter(k => a.includes(k)), hand);
  for (const k of b) { const L = variants(k); assert.equal(L[0], D.SPECIES[k].look); assert.equal(L.length, 4); for (const l of L) { assert.match(l.a, /^#[0-9a-f]{6}$/); assert.match(l.b, /^#[0-9a-f]{6}$/); } }
});
