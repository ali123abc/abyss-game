import { test, expect } from './game.js';

const KINDS = ['clouded', 'erupting', 'cold', 'hunters', 'dark'];
// at home with a family, and the sea at a chosen point of a change. The player is kept fed and safe, and no raid comes
const during = async (game, kind, phase, changes = {}, diet = 'plant') => {
  await game.jump({ stage: 2, heard: true, home: { level: 4, mates: 7 }, ...changes }, diet);
  await game.page.evaluate(([kind, phase]) => { const g = __game.game; g.player.safe = 1e9; g.raidT = g.visitT = 1e9; Object.assign(g.run.sea, { begun: true, kind, phase, t: phase === 'on' ? 150 : 60, wait: 40 }); g.paintSea(true); }, [kind, phase]);
};
// lets time pass with everyone at home unharmed, so that only hunger can shrink the family
const later = async (game, s) => { for (; s > 0; s -= 10) { await game.page.evaluate(() => { const g = __game.game; g.run.hunger = 90; for (const c of g.cells) if (c.kin) { c.hp = c.max; c.safe = 1e9; } }); await game.pass(Math.min(10, s)); } };
const sea = async game => (await game.run()).sea;

test('the sea stays calm until you hold a ground, then changes after a minute of warning', async ({ game, page }) => {
  await game.jump({ home: { level: 3, mates: 3 } }); await page.evaluate(() => { const g = __game.game; g.player.safe = g.raidT = 1e9; }); await later(game, 60); expect((await sea(game)).begun).toBe(false);
  await page.evaluate(() => { const g = __game.game; Object.assign(g.run.grounds.shelf, { state: 'yours', met: true }); }); await later(game, 47); const q = await sea(game); expect(q.phase).toBe('warn'); await expect(page.locator('#sea')).toContainText('in 0:5');
  await later(game, 50); expect((await sea(game)).phase).toBe('warn'); await later(game, 12); const now = await sea(game); expect(now.phase).toBe('on'); expect(now.kind).toBe(q.kind); await expect(page.locator('#sea')).toContainText('left');
  await later(game, 150); const over = await sea(game); expect(over.phase).toBe('calm'); expect(over.lived).toBe(1); await expect(page.locator('#sea')).toBeHidden();
  await later(game, 95); const next = await sea(game); expect(next.phase).toBe('warn'); expect(next.kind).not.toBe(q.kind);
});

for (const kind of KINDS) test(`a family too large for the ${kind} sea shrinks to what the food can feed`, async ({ game, page }) => {
  const diet = kind === 'hunters' ? 'meat' : 'plant'; await during(game, kind, 'on', {}, diet); const food = await page.evaluate(() => __game.game.food()); expect(food).toBeLessThan(5); expect(food).toBeGreaterThanOrEqual(2);
  await later(game, 35); expect((await game.run()).home.mates).toBe(7); await later(game, 110); const run = await game.run(); expect(run.home.mates).toBeLessThan(7); expect(run.home.mates).toBeGreaterThanOrEqual(Math.max(2, food)); expect(run.kin.length).toBe(run.home.mates); expect(run.sea.lost).toBeGreaterThan(0);
  const low = run.home.mates; await later(game, 60); expect((await sea(game)).phase).toBe('calm'); expect((await game.run()).home.mates).toBeGreaterThan(low);
});

test('hunger never leaves you with fewer than two mates', async ({ game, page }) => {
  await during(game, 'cold', 'on', { home: { level: 4, mates: 4 } }); await page.evaluate(() => { __game.game.food = () => 0; }); await later(game, 145); expect((await game.run()).home.mates).toBe(2);
});

test('the least suited mates leave first', async ({ game, page }) => {
  const kin = [{ id: 1, gene: { k: 'shape', t: 'long' } }, { id: 2, gene: { k: 'shape', t: 'broad' } }, { id: 3, gene: { k: 'shape', t: 'round' } }, { id: 4, gene: { k: 'extra', t: 'flagellum' } }];
  await during(game, 'cold', 'on', { kin, kid: 4, home: { level: 3, mates: 4 } }); await page.evaluate(() => { __game.game.food = () => 3; }); await later(game, 45); expect((await game.run()).kin.map(k => k.id)).toEqual([2, 3, 4]);
});

test('spreading out and being suited both keep the family fed', async ({ game, page }) => {
  await during(game, 'cold', 'on'); const alone = await page.evaluate(() => __game.game.food());
  await page.evaluate(() => { const g = __game.game; Object.assign(g.run.grounds.meadow, { state: 'yours', owner: null, met: true }); }); const spread = await page.evaluate(() => __game.game.food()); expect(spread).toBeGreaterThan(alone);
  const warm = await page.evaluate(() => { const g = __game.game, before = g.homeFood(); Object.assign(g.run.grounds.chimneys, { state: 'yours', owner: null, met: true }); return [before, g.homeFood(), g.worth('chimneys'), g.worth('chimneys', null)]; }); expect(warm[1]).toBeGreaterThan(warm[0]); expect(warm[2]).toBe(warm[3]);
  const [plain, round] = await page.evaluate(() => { const g = __game.game; g.run.grounds.chimneys.state = 'wild'; const a = g.homeFood(); g.run.cell = { ...g.run.cell, len: .85, fw: 1.3, mw: 1.3, bw: 1.3 }; return [a, g.homeFood()]; }); expect(round).toBeGreaterThan(plain);
});

test('a dark sea reaches home, and the light comes back', async ({ game, page }) => {
  await during(game, 'dark', 'on'); await game.pass(1); expect(await page.evaluate(() => __game.world.dark)).toBeGreaterThan(.6);
  await page.evaluate(() => { __game.game.run.sea.t = .1; }); await game.pass(8); expect(await page.evaluate(() => __game.world.dark)).toBeLessThan(.05);
});

test('poison from the vents spreads towards home but not into it, and clears afterwards', async ({ game, page }) => {
  await during(game, 'erupting', 'on', { geo: { x: 55, y: 0 } }); await later(game, 20); const vents = () => page.evaluate(() => { const g = __game.game; return g.vents.filter(v => g.zoneOf(v.x, v.y) === 'open').map(v => g.geo(v.x, v.y).x); }); const near = await vents(); expect(near.length).toBeGreaterThan(0); expect(Math.min(...near)).toBeGreaterThan(30);
  await page.evaluate(() => { __game.game.run.sea.t = .1; }); await game.pass(2); expect(await vents()).toEqual([]);
});

test('the map says what a change will do, and marks the places that suffer', async ({ game, page }) => {
  await during(game, 'cold', 'warn'); await page.evaluate(() => { const g = __game.game; for (const id of ['meadow', 'chimneys']) Object.assign(g.run.grounds[id], { state: 'yours', owner: null, met: true }); }); await game.pass(.2); await page.click('#mapbtn');
  await expect(page.locator('#atlassea')).toContainText('Cold sea in 60 seconds'); await expect(page.locator('#atlassea')).toContainText('What helps'); await expect(page.locator('#atlasinfo')).toContainText('instead of 5');
  await expect(page.locator('.place.poorer')).toHaveCount(2);
});

test('a change carries on where it was when you come back to the game', async ({ game, page }) => {
  await during(game, 'cold', 'on'); await later(game, 20); await page.evaluate(() => __game.game.emit('reef', 4)); const was = await sea(game); await game.reload(); await page.click('#continue'); await game.playing(); const q = await sea(game); expect(q.kind).toBe('cold'); expect(q.phase).toBe('on'); expect(Math.abs(q.t - was.t)).toBeLessThan(6);
});

test('the way to the shore waits until you have lived through two changes', async ({ game, page }) => {
  await during(game, 'cold', 'on', { stage: 4, growth: 200, home: { level: 5, mates: 3 } }); await page.evaluate(() => { const g = __game.game; for (const id of ['shelf', 'meadow', 'chimneys']) Object.assign(g.run.grounds[id], { state: 'yours', owner: null, met: true, keepers: [{ gene: { k: 'shape', t: 'round' } }] }); g.run.sea.lived = 1; g.run.sea.t = 5; });
  await game.pass(2); expect((await game.run()).called).toBeFalsy(); await game.pass(4); expect((await game.run()).called).toBe(true);
});
