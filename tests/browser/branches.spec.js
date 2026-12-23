import { test, expect } from './game.js';

// beside a rival reef that is yours or an ally, with a family at home
const at = async (game, id = 'nightglass', state = 'taken', changes = {}, diet = 'plant') => {
  const [[x, y], rivals] = await game.page.evaluate(async ([id, state]) => { const D = await import('./js/data.js'), r = D.newRivals(); Object.assign(r[id], state === 'taken' ? { state, met: true } : { mood: 80, met: true }); return [D.RIVALS[id].at, r]; }, [id, state]);
  await game.jump({ stage: 2, heard: true, home: { level: 4, mates: 5 }, dna: 100, rivals, geo: { x: x + 6, y }, ...changes }, diet); await game.page.evaluate(() => { const g = __game.game; g.player.safe = g.raidT = g.visitT = 1e9; }); await game.pass(.3);
};
const settle = async (game, id, state, changes, diet) => { await at(game, id, state, changes, diet); await game.page.keyboard.press('g'); await game.pass(.5); };
const go = async (game, x, y) => { await game.page.evaluate(([x, y]) => { __game.game.run.geo = { x, y }; }, [x, y]); await game.pass(.3); };
const parts = c => c.parts.map(p => p.t);
// goes through a birth with the real rules, choosing the young like the mate
const birth = game => game.page.evaluate(async () => { const F = await import('./js/family.js'), g = __game.game, R = g.run; R.brood = true; F.makeClutch(R, null); g.hatch('mate', F.youngFrom(R, R.clutch.mate)); });

for (const [id, state] of [['nightglass', 'taken'], ['sunspear', 'ally'], ['thornweed', 'ally'], ['emberjaw', 'taken']]) test(`two mates can settle at the ${id} reef and start a branch that suits it`, async ({ game, page }) => {
  await at(game, id, state); const before = await game.run(); await expect(page.locator('#reefbtn')).toContainText('Settle a branch'); await page.keyboard.press('g'); await game.pass(.5); const run = await game.run(), b = run.branches[id], likes = await page.evaluate(async id => (await import('./js/data.js')).BRANCHES[id].favours, id);
  expect(run.home.mates).toBe(before.home.mates - 2); expect(run.kin.length).toBe(run.home.mates); expect(b.log.length).toBe(1); expect(likes).toContain(b.log[0].t); expect(b.cell.a).toBe(run.cell.a); expect(b.cell.b).not.toBe(run.cell.b);
  expect(await page.evaluate(id => __game.game.cells.filter(c => c.branch === id).length, id)).toBe(3); expect((await game.saved()).branches[id].cell).toBeTruthy();
});

test('a branch needs a friendly reef, and home always keeps a mate', async ({ game, page }) => {
  await at(game, 'thornweed', 'taken', { home: { level: 4, mates: 2 } }); expect(await page.evaluate(() => __game.game.settleBranch())).toBe(false);
  await at(game, 'thornweed', 'ally'); await page.evaluate(() => { __game.game.run.rivals.thornweed.mood = 20; }); expect(await page.evaluate(() => __game.game.settleBranch())).toBe(false);
});

test('you can play as a branch, shape it, and go back to your main line', async ({ game, page }) => {
  await settle(game); const main = (await game.run()).cell; await expect(page.locator('#swapbtn')).toContainText('Deep branch'); await page.keyboard.press('t'); await game.pass(.3);
  let run = await game.run(); expect(run.as).toBe('nightglass'); expect(run.cell).toEqual(run.branches.nightglass.cell); expect(run.main.cell).toEqual(main); expect(await page.evaluate(() => { const g = __game.game; return g.player.look.parts.length; })).toBe(run.cell.parts.length);
  await birth(game); await game.pass(.3); run = await game.run(); expect(run.as).toBe('nightglass'); expect(run.tree.at(-1).as).toBe('nightglass'); expect(run.main.cell).toEqual(main); expect(parts(run.base)).toEqual(parts(main)); const shaped = run.cell;
  await go(game, 3, 0); await expect(page.locator('#swapbtn')).toContainText('main line'); await page.click('#swapbtn'); await game.pass(.3); run = await game.run(); expect(run.as).toBeNull(); expect(run.main).toBeNull(); expect(run.cell).toEqual(main); expect(run.branches.nightglass.cell).toEqual(shaped);
  await page.evaluate(() => { __game.game.emit('home'); }); await game.reload(); await page.click('#continue'); await game.playing(); expect((await game.run()).cell).toEqual(main);
});

test('dying as a branch brings you back as a relative at home, and the branch lives on', async ({ game, page }) => {
  await settle(game); const main = (await game.run()).cell; await page.keyboard.press('t'); await game.pass(.3); const deep = (await game.run()).cell; await page.evaluate(() => { const g = __game.game; g.player.hp = -1e6; }); await game.pass(.2); expect(await game.mode()).toBe('dead'); await page.click('#again'); await game.pass(.3);
  const run = await game.run(); expect(run.as).toBeNull(); expect(run.branches.nightglass.cell).toEqual(deep); expect(parts(run.base)).toEqual(parts(main));
});

test('each new generation of yours moves a branch one step, and never beyond its room for parts', async ({ game, page }) => {
  await settle(game); for (let i = 2; i < 12; i++) { await birth(game); const { branches: { nightglass: b } } = await game.run(); expect(b.cell.parts.length).toBeLessThanOrEqual(10); expect(b.log.length).toBeLessThanOrEqual(i); if (i < 5) expect(b.log.length).toBe(i); }
});

test('a branch member can pass its speciality on to you', async ({ game, page }) => {
  await settle(game); const gene = await page.evaluate(() => { const g = __game.game, c = g.cells.find(c => c.branch), P = g.player; g.run.brood = true; c.x = P.x + P.r * 3; c.y = P.y; return [g.suitors().some(k => k.branch), c.gene]; }); expect(gene[0]).toBe(true); expect(['eye', 'zap']).toContain(gene[1].t);
});

test('a branch looks after grounds in its region, so your own mates can come home', async ({ game, page }) => {
  const grounds = { fall: { state: 'yours', met: true, keepers: [{ gene: { k: 'shape', t: 'long' } }] } }; await at(game, 'nightglass', 'taken', { grounds }); await page.keyboard.press('g'); await game.pass(.5); let run = await game.run(); expect(run.grounds.fall.keepers).toEqual([]); expect(run.home.mates).toBe(4);
  const odds = await page.evaluate(() => { const g = __game.game, n = 300; let won = 0; const emit = g.emit; g.emit = () => {}; for (let i = 0; i < n; i++) { g.raid = { id: 'emberjaw', at: 'fall', n: 2, t: 0 }; g.fightAlone(); if (g.held('fall')) won++; else Object.assign(g.run.grounds.fall, { state: 'yours', owner: null, keepers: [] }); } g.emit = emit; return won / n; }); expect(odds).toBeGreaterThan(.38);
  await go(game, 66, -118 + 8); await game.pass(1); run = await game.run(); expect(run.grounds.fall.keepers).toEqual([]); expect(await page.evaluate(() => __game.game.cells.filter(c => c.post === 'fall' && c.branch).length)).toBe(1);
});

test('a branch hides while its reef is hostile, and comes back when you make up', async ({ game, page }) => {
  await settle(game, 'sunspear', 'ally'); const n = () => page.evaluate(() => __game.game.cells.filter(c => c.branch).length); expect(await n()).toBe(3);
  await page.evaluate(() => { __game.game.run.rivals.sunspear.mood = 0; }); await game.pass(.3); expect(await n()).toBe(0); expect((await game.run()).branches.sunspear).toBeTruthy(); await page.evaluate(() => { __game.game.run.rivals.sunspear.mood = 80; }); await game.pass(.3); expect(await n()).toBe(3);
});

test('branches show on the map and in the family tree', async ({ game, page }) => {
  await settle(game); await page.keyboard.press('t'); await birth(game); await game.pass(.3); await page.click('#mapbtn'); await page.locator('.place').nth(4).click(); await expect(page.locator('#atlasinfo')).toContainText('Your Deep branch'); await page.click('#atlasdone');
  await page.click('#pausebtn'); await page.click('#gal2'); await page.click('[data-v="Family tree"]'); await expect(page.locator('#gallist')).toContainText('You are playing it now'); await expect(page.locator('#gallist')).toContainText('Deep branch, ');
});
