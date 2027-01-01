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
    await page.tap('#new'); await page.tap('#pick-plant'); await game.skip('tap');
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
const alone = async (game, page, changes = {}, diet = 'plant') => { await page.evaluate(([diet, changes]) => { const G = __game; G.stop(); G.play({ ...G.newRun(diet), taught: true, ...changes }); G.game.player.safe = 1e9; G.game.roamT = 1e9; }, [diet, changes]); };
// swim to the nearest of the four places, settle there if you may, and stay beside it
const swimHome = (page, secs) => page.evaluate(secs => { const G = __game, g = G.game; for (let i = 0; i < secs * 30 && g.homeless; i++) { const P = g.player, h = g.homePos(), dx = h.x - P.x, dy = h.y - P.y, d = Math.hypot(dx, dy), k = d > g.ref * 5 ? 1 : 0; const w = G.world.toScreen(g.anchor.x + dx / d * k * g.ref * 6, g.anchor.y + dy / d * k * g.ref * 6); G.setPtr(k ? w : null); if (g.canSettle()) g.settle(); g.run.hunger = 90; P.hp = P.max; G.step(1 / 30, false); } G.step(1 / 30, true); }, secs);
const ready = { growth: 36, found: ['hollow'], geo: { x: -44, y: -6 } };   // strong enough, with one place already seen, and close to Stone Cradle
const still = page => page.evaluate(() => { const W = __game.world; W.addStream = () => {}; while (W.streams.length) W.removeStream(W.streams[0]); });   // a current could carry an idle cell away

test('after hatching you are alone, then a smaller cell is eaten in front of you', async ({ game, page }) => {
  await page.click('#new'); await page.click('#pick-plant'); await page.waitForFunction(() => __game.intro?.constructor.name === 'Intro'); await page.evaluate(() => __game.stop()); await page.click('#skip');
  // the hatching may already be playing on a slow computer, and then it has to fade out before the next scene
  const at = t => page.evaluate(t => { const G = __game; while (G.intro?.constructor.name === 'Intro') G.step(1 / 30, false); while (G.intro && G.intro.t < t) G.step(1 / 30, false); const q = G.intro; return q && { others: G.game.cells.length - 1, small: q.small.group.visible, giant: q.giant.group.visible, wide: G.world.half }; }, t);
  const alone = await at(5); expect(alone).toMatchObject({ others: 0, small: false, giant: false }); expect(await at(12)).toMatchObject({ others: 0, small: true, giant: false }); expect(await at(15)).toMatchObject({ others: 0, small: false, giant: true });
  await at(60); expect(await game.mode()).toBe('play'); await expect(page.locator('#lines')).toBeHidden(); const run = await game.run(); expect([run.dna, run.eaten, run.home.level]).toEqual([0, 0, 0]); await expect(page.locator('#goal')).toContainText('0 of 4 places found');
});

test('you find places, choose one and hold it to win your first home', async ({ game, page }) => {
  await alone(game, page, ready); await game.pass(1); expect(await page.evaluate(() => __game.game.cells.filter(c => c.kin).length)).toBe(0); await expect(page.locator('#home')).toHaveText('No home yet');
  await swimHome(page, 100); await game.pass(.2); const run = await game.run(); expect(run.home).toMatchObject({ level: 1, mates: 2, site: 'cradle', at: [-54, -6] }); expect(run.found).toEqual(['hollow', 'cradle']);
  // how much DNA was picked up on the way is luck, and with enough of it the next step is to expand the reef instead
  expect(await page.evaluate(() => __game.game.cells.filter(c => c.kin).length)).toBe(2); await expect(page.locator('#home')).toHaveText('Reef level 1, 2 mates'); await page.evaluate(() => { __game.game.run.dna = 0; }); await game.pass(.5); await expect(page.locator('#goal')).toContainText('Eat to grow into a Swimmer');
  await game.pass(12); expect(await page.evaluate(() => __game.game.cells.filter(c => c.kin).map(c => !!c.arriving)), 'both mates arrive safely').toEqual([false, false]);
});

test('you cannot settle in the first place you see, or before you are strong', async ({ game, page }) => {
  await alone(game, page, { ...ready, found: [] }); await still(page); await page.evaluate(() => { __game.game.run.geo.x = -47; }); await game.pass(.5); await expect(page.locator('#site')).toContainText('Stone Cradle'); await expect(page.locator('#site')).toContainText('one more place'); await expect(page.locator('#reefbtn')).toBeHidden();
  await page.keyboard.press('KeyG'); await game.pass(1); expect(await page.evaluate(() => __game.game.claim)).toBe(0);
  await page.evaluate(() => { const R = __game.game.run; R.found.push('ledge'); R.growth = 5; }); await game.pass(.2); await expect(page.locator('#site')).toContainText('growth bar'); await page.keyboard.press('KeyG'); expect(await page.evaluate(() => __game.game.rooting)).toBe(false);
  await page.evaluate(() => { __game.game.run.growth = 36; }); await game.pass(.2); await expect(page.locator('#reefbtn')).toContainText('Make this home'); await page.evaluate(() => document.querySelector('#reefbtn').click()); await game.pass(1); expect(await page.evaluate(() => __game.game.claim)).toBeGreaterThan(0);
});

test('something comes for the place while your coral takes root, and leaving lets it fade', async ({ game, page }) => {
  await alone(game, page, { ...ready, geo: { x: -49.6, y: -6 } }); await still(page); await game.pass(.3); await page.evaluate(() => { const g = __game.game, P = g.player, { x, y } = P; g.settle(); for (let i = 0; i < 300; i++) { P.x = x; P.y = y; P.vx = P.vy = 0; __game.step(1 / 30, false); } });   // held in place, as the newcomer may shove
  const half = await page.evaluate(() => [__game.game.claim, __game.game.rival_]); expect(half[0]).toBeGreaterThan(.3); expect(half[0]).toBeLessThan(.6); expect(half[1]).toBe(true);
  await page.evaluate(() => { __game.game.run.geo.x += 20; }); await game.pass(30); expect(await page.evaluate(() => [__game.game.claim, __game.game.homeless, __game.game.rooting])).toEqual([0, true, false]);
});

test('after a long search a light shows the way to a new place', async ({ game, page }) => {
  await alone(game, page, { found: ['ledge'], eaten: 8, search: 74.5 }); await still(page); await game.pass(.2); expect((await game.run()).lit).toBeFalsy(); await game.pass(1); expect(['hollow', 'cradle', 'trench']).toContain((await game.run()).lit); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.arrow.light')).opacity)).toBe('1');
});

test('a giant hunter notices you in the open, but not between the rocks, and gives up when you hide', async ({ game, page }) => {
  const meet = (geo, dx) => page.evaluate(([geo, dx]) => { const g = __game.game, P = g.player; g.run.geo = geo; P.safe = 0; if (g.roamer) g.vanish(g.roamer); const c = g.addRoamer(); c.roam.fed = Infinity; c.x = P.x + dx; c.y = P.y; c.h = Math.PI; c.vx = c.vy = 0; c.ai.goal = { x: P.x - 20, y: P.y + 5 }; c.ai.t = 0; let seen = false; const emit = g.emit; g.emit = (n, d) => { if (n === 'noticed') seen = true; emit(n, d); }; for (let i = 0; i < 90 && !seen; i++) { P.hp = P.max; __game.step(1 / 30, false); } g.emit = emit; return seen; }, [geo, dx]);
  await alone(game, page, { geo: { x: 11, y: -7 } }); await still(page); await game.pass(1); expect(await page.evaluate(() => __game.game.hidden)).toBe(1); expect(await meet({ x: 11, y: -7 }, 12)).toBe(false);
  expect(await meet({ x: 0, y: 0 }, 8)).toBe(true);
  const after = await page.evaluate(() => { const g = __game.game, c = g.roamer; g.run.geo = { x: 11, y: -7 }; c.x = g.player.x + 12; c.y = g.player.y; for (let i = 0; i < 45; i++) { g.player.hp = g.player.max; __game.step(1 / 30, false); } return c.ai.target === g.player; }); expect(after).toBe(false);
});

test('each place changes how you live there', async ({ game, page }) => {
  const food = async site => { await game.jump({ home: { level: 3, mates: 3, site, at: [40, 0] }, geo: { x: 43, y: 0 } }); await game.pass(.2); return page.evaluate(() => __game.game.homeFood(null)); };
  expect([await food('hollow'), await food('cradle'), await food('ledge'), await food('trench'), await food(undefined)]).toEqual([7, 4, 6, 5, 5]); expect(await page.evaluate(() => __game.game.atHome), 'home is where you chose it').toBe(true);
});

test('with no home there are no young and no raids, and your next egg hatches in a shelter', async ({ game, page }) => {
  await alone(game, page, { growth: 39, stage: 0 }); await page.evaluate(() => { const g = __game.game; g.raidT = 0; g.eat({ kind: 'plant', x: g.player.x, y: g.player.y, r: .3 }, 99); });
  await game.pass(2); await page.keyboard.press('KeyF'); await page.keyboard.press('KeyG'); expect(await page.evaluate(() => { const g = __game.game; return [g.due, !!g.mate, !!g.raid, g.run.ready, g.run.brood, g.homeless]; })).toEqual([false, false, false, false, false, true]);
  await page.evaluate(() => { const g = __game.game; g.run.geo = { x: 20, y: 20 }; g.player.safe = 0; g.player.hp = 0; }); await game.pass(.2); expect(await game.mode()).toBe('dead'); await expect(page.locator('#dead')).toBeVisible(); await expect(page.locator('#heir')).toHaveText(/alone/); await page.click('#again');
  await game.pass(1); expect(await page.evaluate(() => [__game.game.coverAt(__game.game.player.x, __game.game.player.y), __game.game.run.home.level])).toEqual(['rocks', 0]);
});

test('closing the game before you have a home keeps your place', async ({ game, page }) => {
  await alone(game, page, { dna: 12, found: ['ledge'], geo: { x: -20, y: 20 } }); await page.keyboard.press('Escape'); await game.reload(); await page.click('#continue'); await game.playing(); const run = await game.run(); expect(run.home.level).toBe(0); expect(run.dna).toBeGreaterThanOrEqual(12); expect(run.geo.x).toBeLessThan(-15); expect(run.found).toEqual(['ledge']);
});

test('growing up as far as you can while alone is not lost when you find a home', async ({ game, page }) => {
  await alone(game, page, { ...ready, growth: 40 }); await swimHome(page, 60); expect(await page.evaluate(() => { const g = __game.game; return [g.homeless, g.due]; })).toEqual([false, true]);
});
