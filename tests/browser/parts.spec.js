// The newer parts in js/powers.js: each one has to do in play what its description says, and have its weak side.
import { test, expect } from './game.js';

const cell = (diet, ...parts) => ({ len: 1.2, taper: .1, lump: 0, freq: 6, a: '#ffc27a', b: '#ef4a4a', pat: 1, parts: [{ t: diet === 'meat' ? 'jaw' : 'filter', a: 0 }, ...parts] });
/** Open water with nobody else in it, so that a check only sees what it adds. */
async function alone(game, page, c, diet = 'plant', more = {}) {
  await game.jump({ stage: 1, geo: { x: 40, y: 0 }, kin: [], home: { level: 2, mates: 0, hp: 100 }, cell: c, ...more }, diet);
  await page.evaluate(() => { const g = __game.game; g.populate = () => g.gatherCoral(); for (const c of g.cells.filter(c => !c.player)) g.vanish(c); g.pellets = []; while (g.world.streams.length) g.world.removeStream(g.world.streams[0]); for (const v of g.vents) v.life = 0; g.vents = []; g.eventT = g.raidT = g.rockT = 1e9; g.player.safe = 0; g.player.h = 0; });
}

test('Whirl crown: pulls algae in, and poison too', async ({ game, page }) => {
  const drift = async c => { await alone(game, page, c); return page.evaluate(() => { const g = __game.game, P = g.player, d = 3 * P.r; g.addPellet('plant', P.x, P.y + d, .4); g.addPellet('meat', P.x, P.y - d, .4); const v = g.world.addCloud(P.x + P.r * 5, P.y, P.r, true), x = v.x; for (let i = 0; i < 30; i++) __game.step(1 / 30, false); const [a, m] = g.pellets; return { algae: d - Math.hypot(a.x - P.x, a.y - P.y), meat: d - Math.hypot(m.x - P.x, m.y - P.y), poison: x - v.x }; }); };
  const without = await drift(cell('plant')), withIt = await drift({ ...cell('plant'), parts: [{ t: 'whirl', a: 0 }] });
  expect(without.algae).toBeLessThan(.4); expect(withIt.algae).toBeGreaterThan(1); expect(withIt.meat).toBeLessThan(.4); expect(without.poison).toBe(0); expect(withIt.poison).toBeGreaterThan(.1);
});

test('Ripple skirt: hold to swim sideways without turning, but the frill is soft', async ({ game, page }) => {
  await alone(game, page, cell('plant', { t: 'skirt', a: 1.5 }));
  await page.keyboard.down('KeyX'); await page.keyboard.down('KeyW');
  const go = () => page.evaluate(() => { const g = __game.game, P = g.player, y = P.y; g.input.x = 0; g.input.y = 1; for (let i = 0; i < 30; i++) { g.input.x = 0; g.input.y = 1; g.update(1 / 30); } return { up: P.y - y, turned: Math.abs(P.h) }; });
  const held = await go(); expect(held.up).toBeGreaterThan(1); expect(held.turned).toBeLessThan(.05); await page.keyboard.up('KeyX'); expect((await go()).turned).toBeGreaterThan(.5);
  const hurt = q => page.evaluate(q => { const g = __game.game, P = g.player, a = P.h + q, c = g.addCell('razorfin', P.x + Math.cos(a) * P.r * 2, P.y + Math.sin(a) * P.r * 2); P.hp = P.max; g.strike(c, P, 1, c.x, c.y); g.vanish(c); return P.max - P.hp; }, q);
  expect(await hurt(1.5)).toBeGreaterThan(await hurt(.3) * 1.2);
});

test('Hinged quills: the first bite gets in, the next one is pricked', async ({ game, page }) => {
  await alone(game, page, cell('plant', { t: 'quill', a: 2 }));
  const r = await page.evaluate(() => {
    const g = __game.game, P = g.player, a = P.h + 2, c = g.addCell('razorfin', P.x + Math.cos(a) * P.r * 2.5, P.y + Math.sin(a) * P.r * 2.5), hp = () => [P.hp, c.hp], bite = () => { P.touch = c.touch = 0; const [p, q] = hp(); g.strike(c, P, 1, c.x, c.y); return { you: p - P.hp, biter: q - c.hp }; };
    const first = bite(), second = bite(); g.vanish(c); for (let i = 0; i < 300; i++) g.update(1 / 30); const lying = P.armour.every(p => p.t > 0); return { first, second, lying };
  });
  expect(r.first.you).toBeGreaterThan(0); expect(r.first.biter).toBe(0); expect(r.second.you).toBe(0); expect(r.second.biter).toBeGreaterThan(0); expect(r.lying, 'they fold down again').toBe(true);
});

test('Breakaway tail: a hunter takes the false head and leaves you alone, and it grows back', async ({ game, page }) => {
  await alone(game, page, cell('plant', { t: 'decoy', a: Math.PI }));
  const r = await page.evaluate(() => {
    const g = __game.game, P = g.player, c = g.addCell('razorfin', P.x + P.r * 5, P.y + P.r); c.food = .1; Object.assign(c.ai, { state: 'hunt', target: P, tired: 0, hold: 9, t: 9 }); const n = P.armour.length; let snapped = 0, lost = 0;
    for (let i = 0; i < 900 && !snapped; i++) { c.ai.t = 1; c.ai.chase = 0; g.input.x = g.input.y = 0; g.update(1 / 30); if (g.baits.length) snapped = 1; } lost = P.max - P.hp; let free = 0; for (let i = 0; i < 120; i++) { g.update(1 / 30); if (c.ai.target !== P) free++; }
    const baits = g.baits.length; g.vanish(c); for (let i = 0; i < 900; i++) { g.run.hunger = 90; g.update(1 / 30); } return { n, snapped, lost, free, baits, left: g.baits.length, back: P.armour[0].t <= 0 && !P.look.parts.find(p => p.t === 'decoy').off[1] };
  });
  expect(r.snapped).toBe(1); expect(r.lost).toBeLessThan(.01); expect(r.free).toBe(120); expect(r.left).toBe(0); expect(r.back).toBe(true);
});

test('Scent plume: small cells come to you, and a hunter smells it too', async ({ game, page }) => {
  await alone(game, page, cell('meat', { t: 'plume', a: .85 }), 'meat');
  const r = await page.evaluate(() => {
    const g = __game.game, P = g.player, far = P.r * 6, small = [0, 2, 4].map(a => g.addCell('mote', P.x + Math.cos(a) * far, P.y + Math.sin(a) * far)), big = g.addCell('razorfin', P.x - P.r * 9, P.y); big.ai.hold = 9; small.forEach((c, i) => { c.h = [0, 2, 4][i] + Math.PI / 2; });   // side-on, so how far they must turn is not left to luck
    const e = g.run.energy, gap = () => small.reduce((s, c) => s + Math.hypot(c.x - P.x, c.y - P.y), 0) / 3, was = gap();
    g.input.plume = true; g.update(1 / 30); const spent = e - g.run.energy, hunted = big.ai.target === P; g.vanish(big); for (let i = 0; i < 90; i++) { g.input.x = g.input.y = 0; g.update(1 / 30); } const now = gap(); for (let i = 0; i < 120; i++) g.update(1 / 30); return { was, now, spent, hunted, over: !g.scent };
  });
  expect(r.spent).toBeGreaterThan(20); expect(r.now).toBeLessThan(r.was * .75); expect(r.hunted).toBe(true); expect(r.over).toBe(true);
});

test('Ripple whiskers: show cells moving out of sight, but not ones lying still', async ({ game, page }) => {
  await alone(game, page, cell('plant', { t: 'whisker', a: 1 }));
  const seen = await page.evaluate(async () => { const g = __game.game, P = g.player, W = g.world, { felt } = await import('./js/powers.js'); __game.step(1 / 30, false); const c = g.addCell('razorfin', W.focus.x + W.halfW * 1.3, W.focus.y); c.vx = P.r * 3; const moving = felt(g); __game.step(0, true); const shown = [...document.querySelectorAll('.ripple')].filter(e => +e.style.opacity > 0).length; c.vx = c.vy = 0; const still = felt(g).length; c.x = W.focus.x + W.halfW * .8; c.vx = P.r * 3; return { moving: moving.map(m => m.danger), shown, still, inView: felt(g).length }; });
  expect(seen).toEqual({ moving: [true], shown: 1, still: 0, inView: 0 });
});

test('you choose which two abilities are on E and Q', async ({ game, page }) => {
  await game.jump({ stage: 2, dna: 300, unlocked: ['filter', 'jaw', 'flagellum', 'spike', 'eye', 'toxin', 'zap', 'plume'], cell: cell('plant', { t: 'toxin', a: 2.4 }, { t: 'zap', a: 1.2 }, { t: 'plume', a: .8 }) });
  const used = () => page.evaluate(() => { const g = __game.game, was = g.emit; let n = null; g.run.energy = 100; g.scent = null; g.emit = (k, d) => { if (['toxin', 'zap', 'plume'].includes(k)) n = k; was(k, d); }; g.update(1 / 30); g.emit = was; return n; });
  await page.keyboard.press('KeyE'); expect(await used()).toBe('toxin'); await page.keyboard.press('KeyQ'); expect(await used()).toBe('zap');
  await game.openEditor(); await page.click('.tab[data-t=Abilities]'); await page.click('[data-key=Eplume]'); await expect(page.locator('[data-key=Eplume]')).toHaveAttribute('aria-pressed', 'true'); await page.click('[data-key=Qtoxin]'); await page.click('#hatch'); await game.pass(.3);
  await page.keyboard.press('KeyE'); expect(await used()).toBe('plume'); await page.keyboard.press('KeyQ'); expect(await used()).toBe('toxin'); await expect(page.locator('#ebtn')).toContainText('Scent');
});

test('every part can be bought in the creator and worn in play', async ({ game, page }) => {
  await game.jump({ stage: 4, dna: 5000 }); await page.evaluate(async () => { const { PARTS } = await import('./js/data.js'); __game.game.run.unlocked = Object.keys(PARTS); }); await game.openEditor();
  for (const [tab, parts] of Object.entries({ Mouths: ['whirl'], Movement: ['skirt'], Defence: ['quill', 'decoy'], Abilities: ['plume'], Senses: ['whisker'] })) { await page.click(`.tab[data-t=${tab}]`); for (const t of parts) await page.click(`.part[data-p=${t}]`); }
  await page.click('#hatch'); await game.pass(2); const run = await game.run(); for (const t of ['whirl', 'skirt', 'quill', 'decoy', 'plume', 'whisker']) expect(run.cell.parts.some(p => p.t === t), t).toBe(true);
});
