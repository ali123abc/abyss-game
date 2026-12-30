import { test, expect } from './game.js';

const NEED = [40, 80, 92, 85];
const grow = async (game, page, stage, calm = false) => {
  await game.jump({ stage, growth: NEED[stage], ready: true, dna: 200, home: { level: stage + 2, mates: 2 } }, 'meat'); await page.evaluate(c => { __game.settings.shake = !c; }, calm); await game.pass(2);
  const before = await look(page); await game.openEditor(); await page.click('#hatch'); await game.playing(); return before;
};
// how big you, and a cell one unit across, look on the screen
const look = page => page.evaluate(() => { const g = __game.game, h = __game.world.half; return { me: g.player.r / h, other: 1 / h, r: g.player.r, on: !!g.surge, safe: g.player.safe }; });

for (const stage of [0, 1, 2, 3]) test(`growing up from stage ${stage}: you swell, then everything around you shrinks`, async ({ game, page }) => {
  const before = await grow(game, page, stage); await game.pass(.1); const start = await look(page); expect(start.on).toBe(true); expect(start.r).toBeCloseTo(before.r, 0);
  expect(await page.evaluate(() => { const g = __game.game, q = g.surge.yard; return g.cells.some(c => c.key === q); }), 'a cell to compare yourself with').toBe(true);
  await game.pass(2.4); const big = await look(page); expect(big.me).toBeGreaterThan(before.me * 1.35); expect(big.safe).toBeGreaterThan(0);
  await game.pass(5); const after = await look(page); expect(after.on).toBe(false); expect(after.other).toBeLessThan(before.other * .8); expect(after.r).toBeGreaterThan(before.r * 1.2);
  expect(await page.evaluate(() => __game.world.swell)).toBe(null); expect((await game.run()).stage).toBe(stage + 1);
});

test('with screen shake off, you grow without the close-up', async ({ game, page }) => {
  const before = await grow(game, page, 1, true); let last = 0; for (let i = 0; i < 12; i++) { await game.pass(.5); const h = await page.evaluate(() => __game.world.half); expect(h).toBeGreaterThanOrEqual(last - .05); last = h; }
  const after = await look(page); expect(after.on).toBe(false); expect(after.r).toBeGreaterThan(before.r * 1.2);
});

test('closing the game while you grow loses nothing', async ({ game, page }) => {
  await grow(game, page, 1); await game.pass(1); await game.reload(); await page.click('#continue'); await game.playing();
  expect((await game.run()).stage).toBe(2); const now = await look(page); expect(now.on).toBe(false); expect(now.r).toBeGreaterThan(2.5);
});

test('shoals of tiny cells drift by and scatter from you', async ({ game, page }) => {
  await game.jump({ stage: 2, geo: { x: 45, y: -10 }, home: { level: 3, mates: 0 } }); await page.evaluate(() => { const g = __game.game; g.player.safe = 1e9; }); await game.pass(6);
  const n = await page.evaluate(() => { const g = __game.game, L = g.cells.filter(c => c.small); if (L[0]) { L[0].x = g.player.x + g.player.r * 2; L[0].y = g.player.y; } return L.length; }); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(9);
  await page.evaluate(() => { __game.step(1 / 30, false); }); expect(await page.evaluate(() => __game.game.cells.some(c => c.small && c.ai.state === 'flee'))).toBe(true);
});
