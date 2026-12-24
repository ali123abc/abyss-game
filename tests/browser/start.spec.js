import { test, expect } from './game.js';

test('the menu appears, with nothing to continue yet', async ({ game, page }) => {
  await expect(page.locator('#new')).toBeVisible(); await expect(page.locator('#continue')).toBeHidden();
});

for (const [diet, name] of [['plant', 'algae eater'], ['meat', 'meat eater']]) test(`a new ${name} can swim and dash with the keyboard`, async ({ game, page }) => {
  await game.begin(diet); const look = () => page.evaluate(() => ({ x: __game.game.player.x, energy: __game.game.run.energy, time: __game.game.time }));
  const start = await look(); await expect.poll(async () => (await look()).time, 'the game runs by itself').toBeGreaterThan(start.time);
  // from here the check moves the clock on, so that a slow computer gives the same result as a fast one
  await page.evaluate(() => __game.stop()); const before = await look(); await page.keyboard.down('KeyD'); await game.pass(2); const swum = await look(); expect(swum.x).toBeGreaterThan(before.x + 1);
  await page.keyboard.press('Space'); await game.pass(.2); expect((await look()).energy).toBeLessThan(swum.energy - 5); await page.keyboard.up('KeyD');
  expect((await game.run()).diet).toBe(diet);
});

test('the mouse steers', async ({ game, page }) => {
  await game.jump(); await page.mouse.move(850, 300); await page.mouse.move(860, 300);
  const x = () => page.evaluate(() => __game.game.player.x), before = await x(); await game.pass(1.5); expect(await x()).toBeGreaterThan(before + 1);
});

test('the hatching scene plays to its end and hands over to the game', async ({ game, page }) => {
  await page.click('#new'); await page.click('#pick-plant'); await page.waitForFunction(() => __game.intro?.running);
  await page.evaluate(() => { const G = __game; G.stop(); for (let i = 0; i < 3000 && G.intro; i++) G.step(1 / 30, false); });
  expect(await page.evaluate(() => !!__game.intro)).toBe(false); expect(await game.mode()).toBe('play'); await expect(page.locator('#lines')).toBeHidden();
  const run = await game.run(); expect([run.dna, run.eaten, run.stage]).toEqual([0, 0, 0]);
});

test('the hatching scene page opens on its own', async ({ page }) => {
  await page.goto('opening.html'); await expect(page.locator('#watch')).toBeEnabled({ timeout: 90_000 });
});

test('pause, settings and resume work', async ({ game, page }) => {
  await game.begin(); await page.keyboard.press('Escape'); await expect(page.locator('#pause')).toBeVisible();
  await page.click('#set2'); await page.selectOption('#s-level', 'fierce'); await page.click('#setdone'); await page.click('#resume'); await game.playing();
  await game.reload(); expect(await page.evaluate(() => __game.settings.level)).toBe('fierce');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  test('a new game starts and the buttons fit on the screen', async ({ game, page }) => {
    await page.tap('#new'); await page.tap('#pick-plant'); await page.tap('#skip'); await game.playing();
    for (const id of ['#pausebtn', '#dashbtn', '#health']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  });
});

for (const [width, height] of [[667, 375], [780, 360], [932, 430]]) test.describe(`on a phone held sideways, ${width} by ${height}`, () => {
  test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });
  test('every button fits on the screen without covering another', async ({ game, page }) => {
    await game.jump({ stage: 3, brood: true, dna: 400, home: { level: 4, mates: 5 } }, 'plant'); await game.pass(1);
    await page.evaluate(() => { for (const b of document.querySelectorAll('#acts button')) b.hidden = false; });   // the most there can ever be
    const boxes = await page.evaluate(() => [...document.querySelectorAll('#acts button, #pausebtn, #dashbtn, #vitals .bar, #map svg, #dna')].map(e => { const r = e.getBoundingClientRect(); return { name: e.id || e.parentElement.id, l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
    const wrong = boxes.filter(q => q.l < 0 || q.t < 0 || q.r > width || q.b > height).map(q => `${q.name} is off the screen`);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => { if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) wrong.push(`${a.name} covers ${b.name}`); }));
    expect(wrong).toEqual([]);
  });
});

// Alone at the start: skip the hatching scene and take over the clock
const alone = async (game, page, changes = {}, diet = 'plant') => { await page.evaluate(([diet, changes]) => { const G = __game; G.stop(); G.play({ ...G.newRun(diet), taught: true, ...changes }); G.game.player.safe = 1e9; }, [diet, changes]); };
// swim towards the old reef, and stay beside it
const swimHome = (page, secs) => page.evaluate(secs => { const G = __game, g = G.game; for (let i = 0; i < secs * 30 && g.homeless; i++) { const P = g.player, h = g.homePos(), dx = h.x - P.x, dy = h.y - P.y, d = Math.hypot(dx, dy), k = d > g.ref * 5 ? 1 : 0; const w = G.world.toScreen(g.anchor.x + dx / d * k * g.ref * 6, g.anchor.y + dy / d * k * g.ref * 6); G.setPtr(k ? w : null); g.run.hunger = 90; G.step(1 / 30, false); } G.step(1 / 30, true); }, secs);

test('you start alone, find the light and claim your first home', async ({ game, page }) => {
  await alone(game, page); await game.pass(1); let run = await game.run();
  expect(run.home).toMatchObject({ level: 0, mates: 0 }); expect(await page.evaluate(() => __game.game.cells.filter(c => c.kin).length)).toBe(0);
  await expect(page.locator('#home')).toHaveText('No home yet'); await expect(page.locator('#reefbtn')).toBeHidden(); expect(run.lit).toBe(false);
  await page.evaluate(() => { Object.assign(__game.game.run, { eaten: 8, time: 30 }); }); await game.pass(.5); expect((await game.run()).lit).toBe(true); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.arrow.light')).opacity)).toBe('1');
  await swimHome(page, 100); await game.pass(.2); run = await game.run(); expect(run.home).toMatchObject({ level: 1, mates: 2 });
  expect(await page.evaluate(() => __game.game.cells.filter(c => c.kin).length)).toBe(2); await expect(page.locator('#home')).toHaveText('Reef level 1, 2 mates');
  await game.pass(12); expect(await page.evaluate(() => __game.game.cells.filter(c => c.kin).map(c => !!c.arriving)), 'both mates arrive safely').toEqual([false, false]);
});

test('leaving the old reef early does not claim it', async ({ game, page }) => {
  await alone(game, page, { geo: { x: 4, y: 0 }, lit: true }); await page.evaluate(() => { const W = __game.world; W.addStream = () => {}; while (W.streams.length) W.removeStream(W.streams[0]); });   // a current could carry an idle cell away
  await game.pass(10); const half = await page.evaluate(() => __game.game.claim); expect(half).toBeGreaterThan(.4); expect(half).toBeLessThan(.6);
  await page.evaluate(() => { const g = __game.game; g.run.geo.x += 40; }); await game.pass(24); expect(await page.evaluate(() => [__game.game.claim, __game.game.homeless])).toEqual([0, true]);
});

test('with no home there are no young and no raids, and dying starts you where you hatched', async ({ game, page }) => {
  await alone(game, page, { growth: 39, stage: 0 }); await page.evaluate(() => { const g = __game.game; g.raidT = 0; g.eat({ kind: 'plant', x: g.player.x, y: g.player.y, r: .3 }, 99); });
  await game.pass(2); await page.keyboard.press('KeyF'); await page.keyboard.press('KeyG'); expect(await page.evaluate(() => { const g = __game.game; return [g.due, !!g.mate, !!g.raid, g.run.ready, g.run.brood, g.homeless]; })).toEqual([false, false, false, false, false, true]);
  await page.evaluate(() => { const g = __game.game; g.run.geo = { x: 20, y: 20 }; g.player.safe = 0; g.player.hp = 0; }); await game.pass(.2); expect(await game.mode()).toBe('dead'); await expect(page.locator('#dead')).toBeVisible(); await expect(page.locator('#heir')).toHaveText(/alone/); await page.click('#again');
  const run = await game.run(); expect(run.geo).toEqual({ x: -46, y: 44 }); expect(run.home.level).toBe(0);
});

test('closing the game before you have a home keeps your place', async ({ game, page }) => {
  await alone(game, page, { dna: 12, lit: true, geo: { x: -20, y: 20 } }); await page.keyboard.press('Escape'); await game.reload(); await page.click('#continue'); await game.playing(); const run = await game.run(); expect(run.home.level).toBe(0); expect(run.dna).toBeGreaterThanOrEqual(12); expect(run.geo.x).toBeLessThan(-15);
});

test('growing up as far as you can while alone is not lost when you find a home', async ({ game, page }) => {
  await alone(game, page, { growth: 40, lit: true, geo: { x: 5, y: 0 } }); await swimHome(page, 40); /* an idle cell can be carried off by a current */ expect(await page.evaluate(() => { const g = __game.game; return [g.homeless, g.due]; })).toEqual([false, true]);
});
