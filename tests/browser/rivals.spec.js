import { test, expect } from './game.js';

const start = async (game, more = {}) => { await game.jump({ stage: 2, heard: true, home: { level: 4, mates: 4 }, ...more }); await game.page.evaluate(() => { const g = __game.game; g.player.safe = g.raidT = g.visitT = 1e9; }); };
const change = (game, kind, t) => game.page.evaluate(([kind, t]) => { const g = __game.game; Object.assign(g.run.sea, { begun: true, kind, phase: 'on', t, wait: 40 }); g.paintSea(true); }, [kind, t]);

test('a hungry colony may leave one of its grounds, which is then free to claim', async ({ game, page }) => {
  await start(game); await change(game, 'erupting', 75.5); await page.evaluate(() => { Math.random = () => .1; }); await game.pass(1); const G = (await game.run()).grounds, free = Object.keys(G).filter(k => G[k].state === 'free'); expect(free.length).toBe(1); expect(['ember', 'chimneys']).toContain(free[0]);
  const at = await page.evaluate(async id => (await import('./js/data.js')).GROUNDS[id].at, free[0]); await game.jump({ ...(await game.run()), geo: { x: at[0] + 6, y: at[1] } }); await page.evaluate(() => { __game.game.player.safe = 1e9; }); await game.pass(10); expect((await game.run()).grounds[free[0]].state).toBe('yours');
});

test('a gift counts double while a colony is going hungry', async ({ game, page }) => {
  const gift = () => page.evaluate(() => { const g = __game.game, q = g.run.rivals.thornweed; q.mood = -15; g.run.dna = 500; g.inside = 'thornweed'; g.gift(); return q.mood; });
  await start(game); expect(await gift()).toBe(17); await change(game, 'clouded', 100); expect(await gift()).toBe(49);
});

test('a colony that loses to you learns one answer to how you fought, three at most', async ({ game, page }) => {
  await start(game); const lose = (how, soft) => page.evaluate(([how, soft]) => { const g = __game.game, P = g.player, c = g.addGuard('nightglass', P.x + 60, P.y, { raider: true }); P.dash = how === 'ram' ? 1 : 0; g.how = how === 'shock' ? 'shock' : null; g.hurt(c, c.max * .5, P, soft); g.how = null; P.dash = 0; g.vanish(c); g.learn('nightglass'); return g.run.rivals.nightglass.learned; }, [how, !!soft]);
  const size = () => page.evaluate(() => __game.game.design('nightglass').parts.length), before = await size();
  expect(await lose('ram')).toEqual(['ram']); expect(await size()).toBe(before + 1); expect(await lose('ram')).toEqual(['ram']); expect(await lose('poison', true)).toEqual(['ram', 'poison']); expect(await lose('close')).toEqual(['ram', 'poison', 'close']); expect(await lose('shock')).toEqual(['ram', 'poison', 'close']);
  const c = await page.evaluate(() => { const g = __game.game, c = g.addGuard('nightglass', g.player.x + 60, g.player.y); return { immune: !!c.immune, weak: c.weak }; }); expect(c.immune).toBe(true); expect(c.weak).not.toBeNull();
  await page.evaluate(() => { __game.game.run.rivals.nightglass.met = true; document.querySelector('#mapbtn').click(); }); await page.locator('.place').nth(4).click(); await expect(page.locator('#atlasinfo')).toContainText('shell, against ramming');
});
