import test from 'node:test';
import assert from 'node:assert/strict';
import { startCell, cellStats, armourOf, slotsUsed, upgradeSave, START_PARTS } from '../../js/data.js';
import { copyCell, express } from '../../js/family.js';
import { TRIMS, MOST, SURFACES, EYES } from '../../js/style.js';

const dressed = () => ({ ...startCell('meat'), op: 1, skin: 2, ss: 1.2, es: 3, ec: '#8fe04c', trims: Object.keys(TRIMS).map(t => ({ t, a: TRIMS[t].at, s: 1.4 })) });

test('looks never change how strong a cell is', () => {
  const plain = startCell('meat'), c = dressed(); assert.deepEqual(cellStats(c), cellStats(plain)); assert.deepEqual(armourOf(c), armourOf(plain)); assert.equal(slotsUsed(c), slotsUsed(plain));
});
test('every look has a name, and every trim says what it is', () => {
  assert.equal(new Set(SURFACES.map(s => s[1])).size, SURFACES.length); assert.equal(new Set(EYES).size, EYES.length); for (const p of Object.values(TRIMS)) assert.ok(p.name && p.text && p.at >= 0 && p.at <= Math.PI);
});
test('young inherit the looks, as a copy of their own', () => {
  const c = dressed(), y = express(c, { k: 'strong', t: 'jaw' }).cell; assert.deepEqual(y.trims, c.trims); y.trims[0].a = 9; assert.notEqual(c.trims[0].a, 9); assert.equal(copyCell(startCell('plant')).trims, undefined);
});
test('a save with looks this version does not know still opens, without them', () => {
  const cell = { ...dressed(), skin: 99, es: -1, op: 7, ec: 'red;', trims: [{ t: 'nothing', a: 1 }, { t: 'fan', a: null }, ...Array.from({ length: 12 }, () => ({ t: 'fan', a: 1, c: 'x' }))] };
  const s = upgradeSave({ stage: 0, growth: 0, dna: 0, diet: 'meat', seen: [], unlocked: [...START_PARTS], cell }); assert.ok(s); assert.deepEqual([s.cell.skin, s.cell.es, s.cell.op, s.cell.ec], [undefined, undefined, 1, undefined]); assert.equal(s.cell.trims.length, MOST); assert.ok(s.cell.trims.every(p => p.t === 'fan' && !p.c));
});
