// How cells knock into each other, and how a bite holds on.
import { test, expect } from './game.js';

// puts the player and one other cell nose to nose in empty water, and reports what happens over a moment
const meet = (page, o) => page.evaluate(o => {
  const G = __game, g = G.game, P = g.player; g.hush = true; g.clashT = 0; g.populate = () => {}; for (const c of [...g.cells]) if (c !== P) g.vanish(c); g.pellets = []; g.solid = []; g.bulk = []; g.gatherCoral = () => {}; g.places = () => {};
  g.run.cell.parts = [{ t: o.mouth || 'jaw', a: 0 }, ...(o.mine || [])]; P.look = { ...g.run.cell, parts: g.run.cell.parts.map(p => ({ ...p })) }; g.applyStats(P); g.arm(P); P.hp = P.max; P.model.rebuild(P.look);
  const x = 0, y = 0, c = g.addMember({ ...g.run.cell, parts: [{ t: 'jaw', a: 0 }, ...(o.theirs || [])] }, x, y, { key: 'nipper', name: 'Tester', diet: 'meat', food: 0 }); if (o.size) { c.r = P.r * o.size; c.max = c.hp = 10 * c.r ** 1.5 * c.tough; }
  const R = (P.r + c.r) * 1.9; Object.assign(P, { x: x - R, y: y + (o.off || 0) * P.r, h: 0, vx: P.r * 5, vy: 0, safe: 0, touch: 0, cool: 0 }); Object.assign(c, { x, y, h: o.back ? 0 : Math.PI, vx: o.back ? 0 : -c.r * 3, vy: 0, safe: 0, touch: 0, cool: 0, age: 1 }); Object.assign(c.ai, o.still ? { stun: 9 } : { state: 'hunt', target: P, t: 9, tired: 0, rest: 9 });
  const was = [P.hp, c.hp], seen = [], emit = g.emit; g.emit = (n, d) => { seen.push(n === 'clash' ? 'clash:' + d.kind : n); return emit(n, d); };
  let held = 0, back = 0, spin = 0, freed = null; for (let i = 0; i < (o.time || 1.5) * 30; i++) { g.input.x = o.steer ?? 1; g.input.y = 0; if (o.dashAt && ((P.grip && o.dashAt === 'holding') || (c.grip && o.dashAt === 'held'))) { P.dash = -1; g.run.energy = 100; g.input.dash = true; } if (o.release && P.grip) g.input.x = o.release; g.update(1 / 30); if (P.grip) held++; if (c.grip) held++; back = Math.min(back, P.vx / P.r); spin = Math.max(spin, Math.abs(P.spin)); if (o.stop && seen.includes(o.stop)) break; }
  g.emit = emit; return { mine: P.hp / was[0], theirs: c.hp / was[1], seen, held, back, spin, gone: !g.cells.includes(c), meat: g.pellets.filter(p => p.kind === 'meat').length, eaten: g.run.eaten, food: g.run.hunger };
}, o);
const spike = a => ({ t: 'spike', a });

test('two cells meeting spike to spike bounce apart and neither is hurt', async ({ game, page }) => {
  await game.jump({ stage: 2 }, 'meat');
  for (const at of [0, .35]) { const r = await meet(page, { mine: [spike(at)], theirs: [spike(at)], stop: 'clash:spikes' }); expect(r.seen, `spikes at ${at}`).toContain('clash:spikes'); expect(r.mine).toBe(1); expect(r.theirs).toBe(1); }
  const r = await meet(page, { mine: [spike(0)], theirs: [spike(0)], time: .8 }); expect(r.back, 'thrown backwards').toBeLessThan(-1); expect([r.mine, r.theirs]).toEqual([1, 1]);
});
test('a spike still hurts a soft cell', async ({ game, page }) => { await game.jump({ stage: 2 }, 'plant'); const r = await meet(page, { mouth: 'filter', mine: [spike(0)], back: true, still: true, time: 1 }); expect(r.theirs).toBeLessThan(1); });
test('an off-centre knock turns you', async ({ game, page }) => { await game.jump({ stage: 2 }, 'plant'); const straight = await meet(page, { mouth: 'filter', back: true, still: true, time: .7 }), glance = await meet(page, { mouth: 'filter', back: true, still: true, off: 1.2, time: .7 }); expect(glance.spin).toBeGreaterThan(straight.spin + .15); });
test('a bite on a bigger cell holds on, then tears off a piece you can eat', async ({ game, page }) => {
  await game.jump({ stage: 2 }, 'meat'); const r = await meet(page, { back: true, still: true, size: 1.4, stop: 'torn', time: 4 });
  expect(r.seen).toContain('latched'); expect(r.seen).toContain('torn'); expect(r.held).toBeGreaterThan(8); expect(r.theirs).toBeLessThan(1); expect(r.meat).toBeGreaterThan(0);
});
test('pulling away tears the piece off sooner', async ({ game, page }) => { await game.jump({ stage: 2 }, 'meat'); const o = { back: true, still: true, size: 1.4, stop: 'torn', time: 4 }, wait = await meet(page, o), pull = await meet(page, { ...o, release: -1 }); expect(pull.seen).toContain('torn'); expect(pull.held).toBeLessThan(wait.held); });
test('small cells are swallowed whole', async ({ game, page }) => { await game.jump({ stage: 2 }, 'meat'); const r = await meet(page, { back: true, still: true, size: .5, time: 2 }); expect(r.seen).toContain('swallow'); expect(r.seen).not.toContain('latched'); expect(r.gone).toBe(true); });
test('a hunter can hold you, and a dash breaks you free', async ({ game, page }) => {
  await game.jump({ stage: 2 }, 'plant'); const r = await meet(page, { mouth: 'filter', size: 1.4, steer: 0, dashAt: 'held', stop: 'freed', time: 3 }); expect(r.seen).toContain('gripped'); expect(r.seen).toContain('freed');
});
