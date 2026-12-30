// Shaping the home reef: the screen, what is remembered, and what the things you build do.
import { test, expect } from './game.js';

const home = (game, changes = {}, diet = 'plant') => game.jump({ stage: 1, dna: 500, home: { level: 3, mates: 3 }, ...changes }, diet);
const enter = async (game, page) => { await game.pass(.2); await page.keyboard.press('KeyB'); expect(await game.mode()).toBe('shape'); await game.pass(.2); };
// things already standing in the reef when the game opens
const reef = (...items) => ({ level: 3, mates: 3, shape: { items: items.map(([t, x, y]) => ({ t, x, y, a: 0 })) } });
// where a place in the reef is on the screen
const spot = (page, x, y) => page.evaluate(([x, y]) => { const g = __game.game, h = g.homePos(), S = g.lands.find(l => l.id === 'home').R / 16.5; return __game.world.toScreen(h.x + x * S, h.y + y * S); }, [x, y]);
const kinds = run => run.home.shape.items.map(o => o.t);
// puts a cell of some kind at a place in the reef and lets time pass, with you far enough away not to matter
const drop = (page, key, x, y, extra = {}) => page.evaluate(([key, x, y, extra]) => { const g = __game.game, h = g.homePos(), S = g.lands.find(l => l.id === 'home').R / 16.5, c = g.addCell(key, h.x + x * S, h.y + y * S); Object.assign(c, { r: S, age: 9 }, extra); c.max = c.hp = 200; c.ai.stun = 1e9; g.player.safe = 1e9; c.test = true; }, [key, x, y, extra]);
const health = page => page.evaluate(() => { const c = __game.game.cells.find(c => c.test); return c ? c.hp / c.max : 0; });

test('you can place gifts, build, undo and keep it all', async ({ game, page }) => {
  await home(game); await expect(page.locator('#shapebtn')).toBeHidden(); await enter(game, page); await expect(page.locator('#shape')).toBeVisible();
  await page.click('#shtabs button:has-text("Decorate")'); await expect(page.locator('[data-t=clam]')).toContainText('put away, free'); await page.click('[data-t=clam]'); let run = await game.run(); expect(kinds(run)).toEqual(['clam']); expect(run.dna).toBe(500);
  await page.click('[data-t=clam]'); expect((await game.run()).dna, 'the second one has to be paid for').toBe(488); await page.click('#shundo'); run = await game.run(); expect(run.dna).toBe(500); expect(kinds(run)).toEqual(['clam']);
  await page.click('#shtabs button:has-text("Build")'); await page.click('[data-t=garden]'); await page.click('[data-t=thorns]'); await game.pass(.5); run = await game.run(); expect(kinds(run)).toEqual(['clam', 'garden', 'thorns']); expect(run.dna).toBe(425);
  await page.click('#shaway'); run = await game.run(); expect(kinds(run)).toEqual(['clam', 'garden']); expect(run.home.shape.store).toContainEqual({ t: 'thorns' }); await page.click('#shdone'); await game.playing(); await game.pass(.1); expect(await page.evaluate(() => { const I = __game.game.input; return Math.hypot(I.x, I.y); }), 'the cell must not swim after the Done button').toBe(0); expect(kinds(await game.saved())).toEqual(['clam', 'garden']);
  await game.reload(); await page.click('#continue'); await game.playing(); expect(kinds(await game.run())).toEqual(['clam', 'garden']); expect(await page.evaluate(() => __game.world.reefs.home.s.children.length)).toBe(2);
});

test('undo everything puts the reef and your DNA back', async ({ game, page }) => {
  await home(game); await enter(game, page); const before = await game.run(); await page.click('[data-t=nest]'); await page.click('#shtabs button:has-text("Colours")'); await page.click('[data-coral=lagoon]'); expect((await game.run()).home.shape.coral).toBe('lagoon');
  await page.click('#shcancel'); await game.playing(); const run = await game.run(); expect(run.home.shape).toEqual(before.home.shape); expect(run.dna).toBe(before.dna);
});

test('a building can be dragged out of the shelf, and dragged somewhere else', async ({ game, page }) => {
  await home(game); await enter(game, page); await game.pass(2); const card = await page.locator('[data-t=garden]').boundingBox(), to = await spot(page, 2, 4);
  await page.mouse.move(card.x + 40, card.y + 40); await page.mouse.down(); await page.mouse.move(500, 300, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 4 }); await page.mouse.up(); let q = (await game.run()).home.shape.items; expect(q.length).toBe(1); expect(Math.hypot(q[0].x - 2, q[0].y - 4)).toBeLessThan(3.5); expect((await game.run()).dna).toBe(460);
  await game.pass(.1); const from = await spot(page, q[0].x, q[0].y), at = await spot(page, 14, 0); await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(from.x + 10, from.y); await page.mouse.move(at.x + 200, at.y, { steps: 3 }); await page.mouse.up(); const back = (await game.run()).home.shape.items; expect(back, 'outside the reef it goes back').toEqual(q); await expect(page.locator('#shmsg')).toContainText('outside your territory');
});

test('coral you move is solid where it stands now, and not where it was', async ({ game, page }) => {
  await home(game); await enter(game, page); const was = await page.evaluate(async () => { const { coralPlan } = await import('./js/coral.js'), o = coralPlan(3)[0], S = __game.shaper; S.sel = { bank: 0 }; S.putAway(); const p = { x: o.lobes[1].x, y: o.lobes[1].y }; return p; }); await page.click('#shdone'); await game.pass(.2);
  const solid = p => page.evaluate(({ x, y }) => { const g = __game.game, h = g.homePos(), S = g.lands.find(l => l.id === 'home').R / 16.5; return g.solid.some(s => Math.hypot(s.x - h.x - x * S, s.y - h.y - y * S) < s.r); }, p); expect(await solid(was)).toBe(false);
  await enter(game, page); await page.click('#shtabs button:has-text("Coral")'); await page.click('[data-bank="0"]'); await page.click('#shleftturn'); const [x, y] = (await game.run()).home.shape.moved[0]; await page.click('#shdone'); await game.pass(.2); const now = await page.evaluate(() => { const b = __game.world.reefs.home.plan.find(o => o.k === 0); return { x: b.lobes[1].x, y: b.lobes[1].y }; }); expect(Math.hypot(now.x - x, now.y - y)).toBeLessThan(2.5); expect(await solid(now)).toBe(true);
  await enter(game, page); await page.click('#shback'); const S = (await game.run()).home.shape; expect(S.moved).toEqual({}); expect(S.away).toEqual([]);
});

test('gardens, nets, nurseries and anemones change how many mates you can have', async ({ game, page }) => {
  const look = async (diet, ...items) => { await home(game, { home: reef(...items) }, diet); await game.pass(.1); return page.evaluate(() => [__game.game.food(), __game.game.room()]); }, g1 = ['garden', 4, 3], n1 = ['net', 4, 3], nest = ['nest', 5, 3];
  const [food, room] = await look('plant'); const placed = async (diet, t) => { await home(game, {}, diet); await enter(game, page); await page.click(`[data-t=${t}]`); return page.evaluate(() => [__game.game.food(), __game.game.room()]); };
  expect(await placed('plant', 'garden')).toEqual([food + 1, room]); expect(await placed('meat', 'garden')).toEqual([food, room]); expect(await placed('meat', 'net')).toEqual([food + 1, room]); expect(await placed('plant', 'nest')).toEqual([food, room + 1]); expect(await placed('plant', 'anemone')).toEqual([food - 1, room]);
});

for (const [t, x, y] of [['thorns', 1.6, 0], ['anemone', 3.5, 0]]) test(`${t} hurts raiders and hunters, but never your family`, async ({ game, page }) => {
  await home(game); await enter(game, page); await page.click(`[data-t=${t}]`); const o = (await game.run()).home.shape.items[0]; await page.click('#shdone'); await game.pass(.5);
  await drop(page, 'gulper', o.x + x, o.y + y, { raider: true, clan: null }); await game.pass(6); expect(await health(page)).toBeLessThan(.95); await page.evaluate(() => { const g = __game.game; g.vanish(g.cells.find(c => c.test)); });
  await drop(page, 'gulper', o.x + x, o.y + y, { kin: true, post: 'x' }); await game.pass(4); expect(await health(page)).toBe(1);
});

test('a weed thicket hides you, and a garden grows algae', async ({ game, page }) => {
  await home(game); await enter(game, page); await page.click('[data-t=thicket]'); await page.click('[data-t=garden]'); const [a, b] = (await game.run()).home.shape.items; await page.click('#shdone'); await game.pass(1);
  const cover = o => page.evaluate(({ x, y }) => { const g = __game.game, h = g.homePos(), S = g.lands.find(l => l.id === 'home').R / 16.5; return g.coverAt(h.x + x * S, h.y + y * S); }, o); expect(await cover(a)).toBe('weeds'); expect(await page.evaluate(() => __game.game.weeds.plants.length)).toBe(3);
  // your mates eat it as it grows, so look all the way through and not only at the end
  const grown = () => page.evaluate(() => { const g = __game.game, h = g.homePos(), w = g.weeds?.plants || []; g.player.safe = 1e9; g.player.x = h.x; g.player.y = h.y; return g.pellets.filter(p => w.includes(p.on)).length; });
  let most = 0; for (let i = 0; i < 40; i++) { most = Math.max(most, await grown()); await game.pass(.6); } expect(most).toBeGreaterThan(0);
});

test('expanding the reef keeps what you built, and an older save gets the two gifts', async ({ game, page }) => {
  await home(game, { dna: 900 }); await enter(game, page); for (const t of ['garden', 'thorns', 'lantern', 'spring', 'thicket']) await page.click(`[data-t=${t}]`); await expect(page.locator('[data-t=nest]')).toHaveClass(/poor/); await page.click('[data-t=nest]'); await expect(page.locator('#shmsg')).toContainText('no room'); await page.click('#shdone'); await game.pass(.5);
  await page.keyboard.press('KeyG'); await game.pass(2); const run = await game.run(); expect(run.home.level).toBe(4); expect([...run.home.shape.items, ...run.home.shape.store].map(o => o.t).sort()).toEqual(['clam', 'fan', 'garden', 'lantern', 'spring', 'thicket', 'thorns']);
  await page.evaluate(() => { const G = __game, r = JSON.parse(JSON.stringify(G.game.run)); delete r.home.shape; G.play(r); }); await game.pass(.3); expect((await game.run()).home.shape.store).toEqual([{ t: 'clam' }, { t: 'fan' }]);
});

test('it only opens at home, and not in the middle of an attack', async ({ game, page }) => {
  await home(game); await game.pass(.2); await page.evaluate(() => { __game.game.raid = { id: 'emberjaw', at: 'home', n: 1, t: 50, here: true }; }); await page.keyboard.press('KeyB'); expect(await game.mode()).toBe('play');
  await home(game, { geo: { x: 60, y: 0 } }); await game.pass(.2); await page.keyboard.press('KeyB'); expect(await game.mode()).toBe('play'); await game.pass(.2); await expect(page.locator('#shapebtn')).toBeHidden();
});

test('a dead cell never comes back inside something it built', async ({ game, page }) => {
  await home(game); await page.evaluate(() => { const S = __game.game.run.home.shape; S.items.push({ t: 'anemone', x: 3, y: 0, a: 0 }); __game.game.arrange(); const g = __game.game; g.player.safe = 0; g.player.hp = 0; }); await game.pass(.2); await page.evaluate(() => __game.game.revive()); expect(await page.evaluate(() => { const g = __game.game, P = g.player; return g.solid.every(s => Math.hypot(s.x - P.x, s.y - P.y) > s.r + P.r * .9); })).toBe(true);
});

for (const [width, height] of [[390, 780], [780, 360]]) test.describe(`on a phone, ${width} by ${height}`, () => {
  test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });
  test('the reef screen fits, and tapping builds', async ({ game, page }) => {
    await home(game); await game.pass(.3); await page.evaluate(() => { __game.step(1 / 30, true); }); await game.pass(.3); await page.tap('#shapebtn'); await game.pass(1); await page.tap('[data-t=garden]'); await game.pass(.3); expect(kinds(await game.run())).toEqual(['garden']);
    for (const id of ['#shdone', '#shcancel', '#shundo', '#shin', '#shout', '#shaway', '#shleftturn', '#shrightturn']) await expect(page.locator(id), id).toBeInViewport({ ratio: 1 }); const seen = await page.evaluate(() => { const g = __game.game, h = g.homePos(), R = g.homeR(), W = __game.world, a = W.toScreen(h.x - R, h.y), b = W.toScreen(h.x + R, h.y), l = document.querySelector('#shleft').getBoundingClientRect(); return { left: a.x, right: b.x, size: b.x - a.x, shelf: l.height > innerHeight * .8 ? l.right : 0 }; }); expect(seen.left).toBeGreaterThan(seen.shelf); expect(seen.right).toBeLessThan(width); expect(seen.size, 'the reef must be large enough to touch things in').toBeGreaterThan(200); await page.tap('#shaway'); expect(kinds(await game.run())).toEqual([]); await page.tap('#shdone'); await game.playing();
  });
});

test('what you built is still there, in its place, after you grow up a stage', async ({ game, page }) => {
  await home(game); await enter(game, page); for (const t of ['garden', 'thorns']) await page.click(`[data-t=${t}]`); await page.click('#shdone'); await game.pass(.5); const was = (await game.run()).home.shape.items;
  await page.evaluate(() => { const g = __game.game; g.player.safe = 1e9; const s = g.run.stage; g.startSurge(s - 1); }); await game.pass(.2); await page.keyboard.press('KeyB'); expect(await game.mode(), 'the reef waits until you have finished growing').toBe('play');
  for (let i = 0; i < 5; i++) { await page.evaluate(() => { const g = __game.game, h = g.homePos(); g.player.x = h.x; g.player.y = h.y; }); await game.pass(1.5); }
  expect((await game.run()).home.shape.items).toEqual(was); expect(await page.evaluate(() => { const g = __game.game, h = g.homePos(), o = g.run.home.shape.items[0], S = g.lands.find(l => l.id === 'home').R / 16.5, q = g.weeds.plants[0].m.position; return Math.hypot(q.x - h.x - o.x * S, q.y - h.y - o.y * S) / S; })).toBeLessThan(.1);
});

test('a statue keeps the surface, eyes and trims of a dressed cell', async ({ game, page }) => {
  await home(game); await page.evaluate(() => { Object.assign(__game.game.run.cell, { skin: 3, es: 3, ec: '#ff0000', trims: [{ t: 'fan', a: 1.6 }] }); }); await enter(game, page); await page.click('#shtabs button:has-text("Decorate")'); await page.click('[data-t=statue]'); await page.click('#shdone'); await game.playing();
  await game.reload(); await page.click('#continue'); await game.playing(); const { look } = (await game.run()).home.shape.items[0]; expect(look).toMatchObject({ skin: 3, es: 3 }); expect(look.trims.length).toBe(1);
});
