// Quick checks on how traits are passed on. They catch mistakes in the rules without opening a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/data.js';
import * as F from '../../js/family.js';
import { adapt, speciality } from '../../js/branches.js';

const newRun = (diet = 'meat', more = {}) => ({ diet, stage: 1, dna: 100, tree: [{ gen: 1, stage: 0, diet, cell: D.startCell(diet) }], ...D.freshFamily(), home: { level: 3, mates: 4 }, cell: D.startCell(diet), unlocked: [...D.START_PARTS], ready: false, ...more });
const legal = (cell, slots) => { assert.ok(cell.parts.length <= slots, 'has room for its parts'); for (const p of cell.parts) { assert.ok(D.PARTS[p.t], p.t); assert.ok(Number.isFinite(p.a)); assert.ok((p.g || 0) <= D.MAXG, 'no part is too strong'); } for (const [k, v] of Object.entries(D.cellStats(cell))) if (typeof v === 'number') assert.ok(Number.isFinite(v), k); };
const birth = (run, pick) => { F.makeClutch(run, F.kinGene(run.cell, F.slotsNow(run))); F.openEgg(run); return F.settle(run, pick, F.youngFrom(run, run.clutch[pick])); };

test('surprises follow the intended odds', () => {
  const run = newRun('meat', { stage: 4, dormant: [{ t: 'spike', a: 1.7 }] }), n = {}, N = 20000; for (let i = 0; i < N; i++) { const g = F.mutate(run); n[g.k] = (n[g.k] || 0) + 1; }
  for (const [k, v] of Object.entries(F.ODDS)) assert.ok(Math.abs(n[k] / N * 100 - v) < 3, `${k}: ${(n[k] / N * 100).toFixed(1)}%, meant to be ${v}%`);
});

test('every young is a legal cell, for many generations', () => {
  for (let k = 0; k < 100; k++) { const run = newRun(k % 2 ? 'meat' : 'plant'); for (let i = 0; i < 12; i++) { run.stage = Math.min(4, i >> 1); birth(run, ['you', 'mate', 'egg'][i % 3]); legal(run.cell, F.slotsNow(run)); assert.equal(run.clutch, null); } }
});

test('the three young stay the same until one is chosen', () => { const run = newRun(), mate = { k: 'shape', t: 'long' }; F.makeClutch(run, mate); F.openEgg(run); const { you, egg } = structuredClone(run.clutch); F.makeClutch(run, mate); assert.deepEqual([run.clutch.you, run.clutch.egg], [you, egg]); });

test('guiding the surprise costs DNA and gives the chosen kind of part', () => {
  const run = newRun(); F.makeClutch(run, null); const g = F.guideEgg(run, 'Senses'); assert.equal(run.dna, 100 - F.GUIDE_COST); assert.equal(D.PARTS[g.t].group, 'Senses'); assert.equal(F.guideEgg(run, 'Mouths'), null, 'only once');
});

test('a part carried for three generations becomes a family trait that mates keep', () => {
  const run = newRun(); for (let i = 0; i < 2; i++) { birth(run, 'you'); assert.deepEqual(F.establish(run), []); } birth(run, 'you'); assert.ok(F.establish(run).includes(D.PARTS.eye.name)); assert.deepEqual(F.establish(run), [], 'said only once');
  run.cell.parts = run.cell.parts.filter(p => p.t !== 'eye'); assert.ok(F.relative(run, null).parts.some(p => p.t === 'eye')); assert.ok(!run.traits.some(p => D.isMouth(p.t)), 'a mouth is never a family trait, or mates could end up with two');
});

test('relatives carry on one at a time, and their differences never add up', () => {
  const run = newRun('meat', { stage: 4 }), own = structuredClone(run.cell), size = c => c.parts.reduce((s, p) => s + 1 + (p.g || 0), 0); run.kin = Array.from({ length: 4 }, (_, id) => ({ id, gene: F.kinGene(run.cell, 14) }));
  for (let left = 3; left >= 0; left--) { assert.ok(F.carryOn(run, 14).gene); assert.equal(run.home.mates, left); assert.deepEqual(run.base, own); assert.ok(size(run.cell) <= size(own) + 2); } assert.ok(F.carryOn(run, 14).egg, 'then the last egg hatches');
});

test('differences that help mates survive spread through the reef', () => {
  const cell = D.startCell('meat'), gene = { k: 'strong', t: 'eye' }, is = g => F.geneName(g) === F.geneName(gene);
  const share = risk => { let s = 0; const N = 1500; for (let k = 0; k < N; k++) { const L = [gene, ...Array.from({ length: 4 }, () => F.kinGene(cell, 9))]; for (let i = 0; i < 30; i++) { const w = L.map(g => is(g) ? risk : 1); let q = Math.random() * w.reduce((a, b) => a + b), j = 0; while (j < 4 && (q -= w[j]) > 0) j++; L.splice(j, 1); L.push(F.newbornGene(cell, 9, L)); } s += L.filter(is).length / 5; } return s / N; };
  assert.ok(share(.5) > share(1) * 1.5);
});

test('older saves gain a family, and newer ones are left alone', () => {
  const old = { diet: 'meat', stage: 2, growth: 5, dna: 9, seen: [], cell: D.startCell('meat'), unlocked: [...D.START_PARTS], forms: [{ stage: 0, diet: 'meat', cell: D.startCell('meat') }, { stage: 2, diet: 'meat', cell: D.startCell('meat') }] }, now = D.upgradeSave(old); assert.equal(now.tree.length, 2); assert.deepEqual(now.traits, []); assert.deepEqual(D.upgradeSave(structuredClone(now)), now);
});

test('young born during a change of the sea often have something that helps with it', () => {
  for (const kind in D.SEAS) for (const diet of ['plant', 'meat']) {
    const S = D.SEAS[kind], apt = g => S.parts.includes(g.t) || (g.k === 'shape' && S.shapes.includes(g.t)), share = sea => { let n = 0; for (let i = 0; i < 400; i++) { const run = newRun(diet, { stage: 2, sea }), g = F.mutate(run); assert.ok(F.fits(g, run.cell, F.slotsNow(run))); if (apt(g)) n++; } return n / 400; };
    assert.ok(share({ phase: 'on', kind }) > share({ phase: 'calm', kind: null }) + .15, `${kind} ${diet}`);
  }
});

test('a cell always has one mouth, and breeding can change which', () => {
  const mouths = c => c.parts.filter(p => D.isMouth(p.t)); let swaps = 0;
  for (let k = 0; k < 60; k++) {
    const run = newRun(k % 2 ? 'meat' : 'plant', { stage: 4 }); for (let i = 0; i < 12; i++) { run.dna = 999; const was = mouths(run.cell)[0].t; F.makeClutch(run, F.strangerGene(run.cell, 14, run.unlocked)); if (i % 2) F.guideEgg(run, 'Mouths'); const c = F.openEgg(run), pick = i % 3 ? 'egg' : 'mate', gene = pick === 'egg' ? c : run.clutch.mate; F.settle(run, pick, F.youngFrom(run, gene)); assert.equal(mouths(run.cell).length, 1); if (mouths(run.cell)[0].t !== was) swaps++; for (let n = 0; n < 5; n++) assert.equal(mouths(F.relative(run, F.kinGene(run.cell, 14))).length, 1); }
  }
  assert.ok(swaps > 30, `${swaps} births changed the mouth`);
  const c = F.express(D.startCell('plant'), { k: 'new', t: 'jaw' }).cell, s = D.cellStats(c); assert.ok(s.meat && !s.plant, 'an algae eater can have a meat eater'); assert.equal(c.parts.length, D.startCell('plant').parts.length, 'without using up room');
  const run = newRun('plant', { stage: 4 }); run.home.mates = 1; run.kin = [{ id: 1, gene: { k: 'new', t: 'jaw' } }]; F.carryOn(run, 14); assert.equal(mouths(run.cell)[0].t, 'filter', 'dying never changes what you eat');
});

test('a branch keeps one mouth however long it adapts, and can pass on a mouth of another kind', () => {
  for (const diet of ['plant', 'meat']) for (const id in D.BRANCHES) for (let i = 0; i < 30; i++) {
    const run = newRun(diet, { stage: 4 }); run.branches = { [id]: { cell: F.copyCell(run.cell), gen: 1, log: [] } }; for (let k = 0; k < 10; k++) adapt(run, id);
    const cell = run.branches[id].cell, g = speciality(run, id); legal(cell, F.slotsNow(run)); assert.equal(cell.parts.filter(p => D.isMouth(p.t)).length, 1, id); if (g) assert.equal(F.express(run.cell, g).cell.parts.filter(p => D.isMouth(p.t)).length, 1, id);
    for (const s of run.branches[id].log) assert.ok(!/:|mouth mouth/.test(F.stepName(s)), F.stepName(s));
  }
});
