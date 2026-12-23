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
