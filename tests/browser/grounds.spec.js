import { test, expect } from './game.js';

// beside a feeding ground, with a home and a few mates already
const beside = (game, id, changes = {}) => game.page.evaluate(() => 0).then(async () => {
  const at = await game.page.evaluate(async id => (await import('./js/data.js')).GROUNDS[id].at, id);
  await game.jump({ home: { level: 3, mates: 4 }, heard: true, geo: { x: at[0] - 16, y: at[1] }, ...changes }); await game.page.evaluate(() => { __game.game.player.safe = 1e9; }); await game.pass(1);
});
const beat = (page, id) => page.evaluate(id => { const g = __game.game, c = g.cells.find(c => c.guard === id); g.hurt(c, 1e6, g.player); }, id);
const guardian = (page, id) => page.evaluate(id => { const g = __game.game, c = g.cells.find(c => c.guard === id), p = g.reefPos(id); return c && { name: c.name, health: c.hp / c.max, away: Math.hypot(c.x - p.x, c.y - p.y) / g.reefR(id), size: c.r / g.playerRadius() }; }, id);

for (const id of ['shelf', 'tangle', 'fall']) test(`beating the guardian of ${id} claims the ground, and a mate stays there`, async ({ game, page }) => {
  await beside(game, id); expect(await guardian(page, id)).toBeTruthy(); const before = await game.run(), room = await page.evaluate(() => __game.game.mateCap());
  await beat(page, id); await game.pass(1); const run = await game.run();
  expect(run.grounds[id].state).toBe('yours'); expect(run.grounds[id].keeper).toBeTruthy(); expect(run.home.mates).toBe(before.home.mates - 1); expect(run.kin.length).toBe(run.home.mates); expect(run.dna).toBeGreaterThanOrEqual(before.dna + 40);
  expect(await page.evaluate(() => __game.game.mateCap())).toBe(room + 1); expect(await page.evaluate(id => __game.game.cells.filter(c => c.post === id).length, id)).toBe(1); expect(await guardian(page, id)).toBeFalsy();
  expect((await game.saved()).grounds[id].state).toBe('yours'); await expect(page.locator('#m-' + id)).toHaveAttribute('data-s', 'yours');
});

test('a guardian stays on its own ground, and heals once you leave', async ({ game, page }) => {
  await beside(game, 'shelf'); await page.evaluate(() => { const c = __game.game.cells.find(c => c.guard); c.hp = c.max * .5; });
  await game.pass(12); const now = await guardian(page, 'shelf'); expect(now.away).toBeLessThan(1.1); expect(now.health).toBeGreaterThan(.7); expect((await game.run()).grounds.shelf.state).toBe('wild');
});

test('a guardian keeps its wounds for a while when you swim out of sight, and grows as you do', async ({ game, page }) => {
  await beside(game, 'tangle'); const small = await guardian(page, 'tangle'); await page.evaluate(() => { const g = __game.game, c = g.cells.find(c => c.guard); c.hp = c.max * .3; g.run.geo.x += 70; }); await game.pass(2); expect(await guardian(page, 'tangle')).toBeFalsy();
  await page.evaluate(() => { __game.game.run.geo.x -= 70; }); await game.pass(.5); expect((await guardian(page, 'tangle')).health).toBeLessThan(.6);
  await beside(game, 'tangle', { stage: 2 }); const big = await guardian(page, 'tangle'); expect(big.size).toBeGreaterThan(1.2); expect(Math.abs(big.size - small.size)).toBeLessThan(.3);
});

test('home always keeps its last mate, so a ground can wait for its keeper', async ({ game, page }) => {
  await beside(game, 'fall', { home: { level: 1, mates: 1 } }); await beat(page, 'fall'); await game.pass(.5); let run = await game.run(); expect(run.home.mates).toBe(1); expect(run.grounds.fall.keeper).toBeNull();
  await page.evaluate(() => { __game.game.run.home.mates = 2; }); await game.pass(.5); run = await game.run(); expect(run.home.mates).toBe(1); expect(run.grounds.fall.keeper).toBeTruthy();
});

test('an older save without feeding grounds gets them', async ({ game, page }) => {
  await game.jump({ home: { level: 3, mates: 5 } }); await page.evaluate(() => { const G = __game, r = JSON.parse(JSON.stringify(G.game.run)); delete r.grounds; delete r.heard; G.play(r); }); await game.pass(.5); const run = await game.run(); expect(Object.keys(run.grounds)).toEqual(['shelf', 'tangle', 'fall']); expect(run.heard).toBe(true); await expect(page.locator('#m-shelf')).toHaveClass(/met/);
});
