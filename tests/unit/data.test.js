// Quick checks on the game's lists of species, parts and places. They catch typing slips without opening a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/data.js';

const finite = (o, at = '') => { for (const [k, v] of Object.entries(o)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${at}${k} is ${v}`); };
const MOUTHS = Object.keys(D.PARTS).filter(k => D.PARTS[k].group === 'Mouths');

test('every growth stage has a size, a goal, a name, colours and room for parts', () => {
  const n = D.STAGE_R.length; for (const k of ['STAGE_NEED', 'STAGE_NAME', 'WATER', 'SLOTS']) assert.equal(D[k].length, n, k); assert.equal(D.HOME.size.length, D.HOME.mates.length); assert.equal(D.HOME.cost.length, D.HOME.size.length - 1);
  for (let i = 1; i < n; i++) assert.ok(D.STAGE_R[i] > D.STAGE_R[i - 1], 'each stage is bigger than the last');
});

for (const [key, s] of Object.entries(D.SPECIES)) test(`species: ${s.name || key}`, () => {
  assert.ok(s.name && s.note, 'has a name and a note'); for (const k of ['r', 'speed', 'tough', 'w']) assert.ok(s[k] > 0, k); assert.ok(['plant', 'meat'].includes(s.diet)); assert.match(s.look.a, /^#[0-9a-f]{6}$/i); assert.match(s.look.b, /^#[0-9a-f]{6}$/i);
  for (const z of Object.keys(s.home || {})) assert.ok(D.ZONES[z], `lives in an unknown zone, ${z}`); for (const a of D.armourOf(s.look)) finite(a, 'armour ');
});

for (const [key, p] of Object.entries(D.PARTS)) test(`part: ${p.name || key}`, () => {
  assert.ok(p.name && p.text && p.group, 'has a name, a description and a group'); assert.ok(p.cost > 0 && Number.isFinite(p.at)); if (p.from) assert.ok(D.SPECIES[p.from], `is dropped by an unknown species, ${p.from}`); else if (p.zone) assert.ok(D.ZONES[p.zone], `is found in an unknown zone, ${p.zone}`); else assert.ok(D.START_PARTS.includes(key), 'can never be found: no species drops it and you do not start with it');
  const cell = D.startCell('plant'); cell.parts.push({ t: key, a: p.at }); finite(D.cellStats(cell));
});

test('no two parts are dropped by the same species', () => { const from = Object.values(D.PARTS).map(p => p.from).filter(Boolean); assert.equal(new Set(from).size, from.length); });

for (const [key, r] of Object.entries(D.RIVALS)) test(`rival colony: ${r.name || key}`, () => {
  for (const p of r.cell.parts) assert.ok(D.PARTS[p.t], `uses an unknown part, ${p.t}`); assert.ok(r.cell.parts.slice(0, 5).some(p => MOUTHS.includes(p.t)), 'can eat'); finite(D.cellStats(r.cell)); assert.notEqual(D.zoneAt(...r.at), 'open', 'is away from your own reef');
});

test('both starting cells can eat what they should', () => { const p = D.cellStats(D.startCell('plant')), m = D.cellStats(D.startCell('meat')); assert.ok(p.plant && !p.meat); assert.ok(m.meat && !m.plant && m.power > 0); });

test('parts do what they say', () => {
  const plain = D.cellStats(D.startCell('meat')), plus = (t, a) => { const c = D.startCell('meat'); c.parts.push({ t, a }); return D.cellStats(c); };
  assert.ok(plus('flagellum', 2.75).speed > plain.speed); assert.ok(plus('cilia', 1.6).turn > plain.turn); assert.ok(plus('plate', 2.2).tough > plain.tough); assert.ok(plus('eye', .9).view > plain.view); assert.ok(plus('jet', Math.PI).dashCost < plain.dashCost);
});

test('all five zones can be reached', () => { const found = new Set(); for (let x = -150; x <= 150; x += 10) for (let y = -150; y <= 150; y += 10) found.add(D.zoneAt(x, y)); assert.deepEqual([...found].sort(), Object.keys(D.ZONES).sort()); });

test('challenge levels get harder in order', () => { const { calm, normal, fierce } = D.CHALLENGE; assert.ok(calm.dmg < normal.dmg && normal.dmg < fierce.dmg); assert.ok(calm.hunger < normal.hunger && normal.hunger < fierce.hunger); });

test('old saves are brought up to date, and broken ones are refused', () => {
  const s = D.upgradeSave({ diet: 'meat', stage: 4, growth: 20, dna: 120, muts: ['spikes', 'tail', 'omni', 'store'], seen: ['mote'] });
  assert.equal(s.dna, 170, 'the second mouth is paid back'); assert.deepEqual(s.cell.parts.filter(p => D.isMouth(p.t)).map(p => p.t), ['proboscis'], 'one mouth that still eats both'); assert.ok(s.cell.parts.some(p => p.t === 'spike')); assert.deepEqual(Object.keys(s.rivals).sort(), Object.keys(D.RIVALS).sort()); assert.ok(s.home.level >= 1);
  for (const bad of [null, {}, { stage: 9, diet: 'meat', seen: [] }, { stage: 1, diet: 'rocks', seen: [] }, { ...s, cell: { parts: [{ t: 'wings', a: 0 }] } }]) assert.equal(D.upgradeSave(bad), null);
});

test('every change of the sea names parts, shapes and places that exist, and leaves some food', () => {
  for (const [k, S] of Object.entries(D.SEAS)) {
    for (const t of S.parts) assert.ok(D.PARTS[t], `${k}: ${t}`); for (const id of [S.worst, S.warm]) if (id) assert.ok(D.GROUNDS[id], `${k}: ${id}`);
    for (const what of ['algae', 'prey']) for (const z in S[what]) { assert.ok(D.ZONES[z], `${k}: ${z}`); assert.ok(S[what][z] > .2 && S[what][z] < 1.5); }
    for (const diet of ['plant', 'meat']) { const c = D.startCell(diet), v = S.suits(D.cellStats(c), c); assert.ok(v >= 0 && v < .3, `${k}: a new cell should not cope well yet`); }
  }
});

test('an old or broken save starts with a calm sea', () => {
  for (const q of [undefined, null, {}, { phase: 'on', t: 5, kind: 'nonsense' }, { phase: 'on', kind: 'cold' }]) { const s = D.loadSea(q); assert.equal(s.phase, 'calm'); assert.equal(s.lived, 0); }
  assert.equal(D.loadSea({ phase: 'on', t: 5, kind: 'cold', lived: 1 }).lived, 1);
});

test('a colony always has a weak spot, whatever it has learned', async () => {
  const { rivalry, openSide } = await import('../../js/rivals.js'), all = Object.keys(D.LESSONS);
  for (const how of all) assert.ok(D.PARTS[D.LESSONS[how].part], how);
  for (const id in D.RIVALS) for (let level = 1; level <= 5; level++) for (let skip = 0; skip < all.length; skip++) {
    const learned = all.filter((_, i) => i !== skip), g = { run: { rivals: { [id]: { level, learned } } } }, plain = rivalry.design.call({ run: { rivals: { [id]: { level } } } }, id), c = rivalry.design.call(g, id);
    assert.ok(openSide(c) > .3, `${id} at level ${level}: ${openSide(c).toFixed(2)}, before ${openSide(plain).toFixed(2)}`); assert.ok(c.parts.length > plain.parts.length, `${id} at level ${level} shows what it learned`);
  }
});

test('two abilities at a time: your choice comes first, and nothing sits on both keys', () => {
  const c = (parts, keys) => D.abilityKeys({ parts: parts.map(t => ({ t, a: 1 })), keys });
  assert.deepEqual(c([]), [null, null]); assert.deepEqual(c(['zap']), [null, 'zap']); assert.deepEqual(c(['toxin', 'zap']), ['toxin', 'zap']); assert.deepEqual(c(['plume']), ['plume', null]); assert.deepEqual(c(['plume', 'toxin', 'zap'], ['plume', 'toxin']), ['plume', 'toxin']); assert.deepEqual(c(['zap'], ['plume', 'zap']), [null, 'zap']); assert.deepEqual(c(['zap', 'plume'], ['zap', 'zap']), ['zap', 'plume']);
});

test('a save with a part that no longer exists loses the part and carries on', () => {
  const s = { ...D.freshFamily(), stage: 1, diet: 'plant', seen: [], dna: 5, cell: { ...D.startCell('plant'), parts: [{ t: 'gone', a: 0 }, { t: 'eye', a: 1 }] }, unlocked: ['gone', 'eye'], kin: [{ id: 1, gene: { k: 'strong', t: 'gone' } }], dormant: [{ t: 'gone', a: 1 }] }, u = D.upgradeSave(s);
  assert.ok(u); assert.deepEqual(u.cell.parts.map(p => p.t).sort(), ['eye', 'filter']); assert.deepEqual(u.unlocked, ['eye']); assert.equal(u.kin.length + u.dormant.length, 0);
});

test('every branch favours parts that exist, and broken saves lose only what is broken', () => {
  for (const id in D.RIVALS) { assert.ok(D.BRANCHES[id], id); for (const t of D.BRANCHES[id].favours) assert.ok(D.PARTS[t], t); }
  const cell = D.startCell('plant'), save = more => D.upgradeSave({ diet: 'plant', stage: 1, growth: 0, dna: 0, seen: [], cell, unlocked: [...D.START_PARTS], ...more });
  assert.deepEqual(save({}).branches, {}); assert.equal(save({}).as, null);
  const s = save({ branches: { nightglass: { cell }, sunspear: { cell: { parts: [{ t: 'nonsense', a: 0 }] } } }, as: 'sunspear', main: { cell, base: null, diet: 'plant' } }); assert.deepEqual(Object.keys(s.branches), ['nightglass']); assert.equal(s.as, null); assert.deepEqual(s.cell, cell);
});

test('everything in the game has one mouth', () => {
  for (const [k, R] of Object.entries(D.RIVALS)) assert.equal(R.cell.parts.filter(p => D.isMouth(p.t)).length, 1, k);
  const s = D.upgradeSave({ ...D.freshFamily(), stage: 2, diet: 'meat', seen: [], dna: 5, unlocked: ['jaw', 'eye'], cell: { ...D.startCell('meat'), parts: [{ t: 'jaw', a: 0 }, { t: 'jaw', a: .6, g: 2 }, { t: 'eye', a: 1 }] }, traits: [{ t: 'jaw', a: 0 }], kin: [{ id: 1, gene: { k: 'extra', t: 'jaw' } }] });
  assert.deepEqual(s.cell.parts.filter(p => D.isMouth(p.t)), [{ t: 'jaw', a: 0, g: 2 }], 'the strongest is kept, at the front'); assert.equal(s.dna, 25); assert.equal(s.traits.length, 0); assert.equal(s.kin.length, 1);
  assert.deepEqual(D.sides({ t: 'jaw', a: .8 }), [1], 'a mouth never comes as a pair');
});

test('boosting is for the right moment: you cannot keep it up', () => {
  const s = D.cellStats(D.startCell('plant')), rest = s.dashCost / D.DASH.back + D.DASH.tired; assert.ok(rest > 4, `one every ${rest.toFixed(1)} seconds`); assert.ok(s.dashCost * 2 < 100, 'but two in a row are possible');
  const c = D.startCell('plant'); c.parts.push({ t: 'jet', a: 3 }, { t: 'jet', a: 2.5 }); const j = D.cellStats(c); assert.ok(j.dashCost < s.dashCost && j.dashCost / D.DASH.back + D.DASH.tired > 3, 'Jets help, within reason');
});
