import { test, expect } from './game.js';

// beside a feeding ground, with a home and a few mates already
const beside = (game, id, changes = {}) => game.page.evaluate(() => 0).then(async () => {
  const at = await game.page.evaluate(async id => (await import('./js/data.js')).GROUNDS[id].at, id);
  await game.jump({ home: { level: 3, mates: 4 }, heard: true, geo: { x: at[0] - 16, y: at[1] }, ...changes }); await game.page.evaluate(() => { __game.game.player.safe = 1e9; }); await game.pass(1);
});
const beat = (page, id) => page.evaluate(id => { const g = __game.game, c = g.cells.find(c => c.guard === id); g.hurt(c, 1e6, g.player); }, id);
const guardian = (page, id) => page.evaluate(id => { const g = __game.game, c = g.cells.find(c => c.guard === id), p = g.reefPos(id); return c && { name: c.name, health: c.hp / c.max, away: Math.hypot(c.x - p.x, c.y - p.y) / g.reefR(id), size: c.r / g.playerRadius() }; }, id);

for (const id of ['shelf', 'tangle', 'fall', 'meadow', 'stone', 'ember', 'chimneys', 'glimmer']) test(`beating the guardian of ${id} claims the ground, and a mate stays there`, async ({ game, page }) => {
  await beside(game, id); expect(await guardian(page, id)).toBeTruthy(); const before = await game.run(), [food, worth] = await page.evaluate(id => [__game.game.food(), __game.game.worth(id)], id);
  await beat(page, id); await game.pass(1); const run = await game.run();
  expect(run.grounds[id].state).toBe('yours'); expect(run.grounds[id].keepers.length).toBe(1); expect(run.home.mates).toBe(before.home.mates - 1); expect(run.kin.length).toBe(run.home.mates); expect(run.dna).toBeGreaterThanOrEqual(before.dna + 40);
  expect(await page.evaluate(() => __game.game.food())).toBe(food + worth); expect(await page.evaluate(id => __game.game.cells.filter(c => c.post === id).length, id)).toBe(1); expect(await guardian(page, id)).toBeFalsy();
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
  await beside(game, 'fall', { home: { level: 1, mates: 1 } }); await beat(page, 'fall'); await game.pass(.5); let run = await game.run(); expect(run.home.mates).toBe(1); expect(run.grounds.fall.keepers).toEqual([]);
  await page.evaluate(() => { __game.game.run.home.mates = 2; }); await game.pass(.5); run = await game.run(); expect(run.home.mates).toBe(1); expect(run.grounds.fall.keepers.length).toBe(1);
});

test('an older save without feeding grounds gets them', async ({ game, page }) => {
  await game.jump({ home: { level: 3, mates: 5 } }); await page.evaluate(() => { const G = __game, r = JSON.parse(JSON.stringify(G.game.run)); delete r.grounds; delete r.heard; G.play(r); }); await game.pass(.5); const run = await game.run(); expect(Object.keys(run.grounds)).toHaveLength(8); expect(run.heard).toBe(true); await expect(page.locator('#m-shelf')).toHaveClass(/met/);
});

/* ---------- attacks ---------- */
// you hold a ground, and a hostile colony is on its way there
const attacked = async (game, id, changes = {}) => { await beside(game, id, changes); await beat(game.page, id); await game.pass(1); await game.page.evaluate(id => { const g = __game.game; g.run.rivals.emberjaw.mood = -60; g.raidT = 1e9; g.raid = { id: 'emberjaw', at: id, n: 2, t: 90, here: false }; }, id); };

test('raiders come to a ground you hold, and beating them saves it', async ({ game, page }) => {
  await attacked(game, 'shelf'); await game.pass(12); expect(await page.evaluate(() => __game.game.raid.here)).toBe(true); expect(await page.evaluate(() => __game.game.cells.filter(c => c.raider).length)).toBeGreaterThan(0);
  await page.evaluate(() => { const g = __game.game; for (const c of g.cells.filter(c => c.raider)) g.hurt(c, 1e6, g.player); }); await game.pass(.5); expect(await page.evaluate(() => __game.game.raid)).toBeNull(); expect((await game.run()).grounds.shelf.state).toBe('yours');
});

test('raiders who break the heart of a ground take it, and it can be won back', async ({ game, page }) => {
  await attacked(game, 'tangle'); await game.pass(12); const mates = (await game.run()).home.mates; await page.evaluate(() => { const g = __game.game; g.hitHeart('tangle', 1000, g.cells.find(c => c.raider)); }); let run = await game.run();
  expect(run.grounds.tangle).toMatchObject({ state: 'rival', owner: 'emberjaw', keepers: [] }); expect(run.home.mates).toBe(mates + 1); expect(run.kin.length).toBe(run.home.mates);
  await game.pass(8); expect((await guardian(page, 'tangle')).name).toBe('Emberjaw champion'); await beat(page, 'tangle'); await game.pass(1); expect((await game.run()).grounds.tangle.state).toBe('yours');
});

test('your mates fight alone when you stay away, and more of them hold a ground more often', async ({ game, page }) => {
  await attacked(game, 'shelf'); const kept = await page.evaluate(() => { const g = __game.game, q = g.run.grounds.shelf, won = {}; for (const n of [0, 1, 3]) { won[n] = 0; for (let i = 0; i < 200; i++) { Object.assign(q, { state: 'yours', owner: null, keepers: Array.from({ length: n }, () => ({ gene: null })) }); g.raid = { id: 'emberjaw', at: 'shelf', n: 2, t: 0, here: false }; g.run.home.mates = 3; g.run.kin.length = 3; g.fightAlone(); if (q.state === 'yours') won[n]++; } } return won; });
  expect(kept[0]).toBeLessThan(kept[1]); expect(kept[1]).toBeLessThan(kept[3]); expect(kept[3]).toBeLessThan(200);
  await attacked(game, 'shelf'); await page.evaluate(() => { const g = __game.game; g.player.safe = 1e9; g.run.geo.x = 0; g.run.geo.y = 0; }); await game.pass(92); expect(await page.evaluate(() => __game.game.raid)).toBeNull();
});

test('you can leave more mates to look after a ground', async ({ game, page }) => {
  await beside(game, 'fall'); await beat(page, 'fall'); await game.pass(1); await page.evaluate(() => { const g = __game.game, P = g.player, p = g.reefPos('fall'); P.x = p.x - g.ref * 9; P.y = p.y; g.syncKin().forEach((q, i) => g.addKin(P.x - 2, P.y + i * 3 - 3, { kid: q.id, gene: q.gene, follow: true })); g.follow = true; }); await game.pass(.3);
  await expect(page.locator('#reefbtn')).toHaveText(/Leave a mate here/); const before = await game.run(); await page.keyboard.press('KeyG'); await game.pass(.2); const run = await game.run(); expect(run.grounds.fall.keepers.length).toBe(2); expect(run.home.mates).toBe(before.home.mates - 1); expect(await page.evaluate(() => __game.game.cells.filter(c => c.post === 'fall').length)).toBe(2);
});

/* ---------- colonies and food ---------- */
test('an ally shares its ground, and its champion lets you be', async ({ game, page }) => {
  await beside(game, 'meadow'); const alone = await page.evaluate(() => __game.game.food()); await page.evaluate(() => { __game.game.run.rivals.sunspear.mood = 80; }); expect(await page.evaluate(() => __game.game.food())).toBe(alone + 2); expect(await page.evaluate(() => __game.game.reach())).toBe(1);
  await page.evaluate(() => { const g = __game.game, c = g.cells.find(c => c.guard); g.player.safe = 0; g.hurt(c, 1, g.player); }); await game.pass(3); expect((await guardian(page, 'meadow')).health).toBe(1); await expect(page.locator('#m-meadow')).toHaveAttribute('data-s', 'allied');
});

test('capturing a colony frees its grounds, and free ground is yours if you stay', async ({ game, page }) => {
  await beside(game, 'ember'); await page.evaluate(() => __game.game.capture('emberjaw')); await game.pass(.5); let run = await game.run(); expect([run.grounds.ember.state, run.grounds.chimneys.state]).toEqual(['free', 'free']); expect(await guardian(page, 'ember')).toBeFalsy();
  // a cell that does nothing can be carried off by a current, so this one keeps its place, as a player would
  const spot = await page.evaluate(() => { const g = __game.game; g.run.geo.x += 8; return { ...g.run.geo }; }); for (let i = 0; i < 10; i++) { await game.pass(1); await page.evaluate(at => Object.assign(__game.game.run.geo, at), spot); }
  expect((await game.run()).grounds.ember.state).toBe('yours');
});

test('food limits how large the family can grow', async ({ game, page }) => {
  await game.jump({ stage: 3, home: { level: 5, mates: 5 } }); await page.evaluate(() => { __game.game.bornT = 0; }); await game.pass(3); expect((await game.run()).home.mates).toBe(5);
  await page.evaluate(() => { const g = __game.game; Object.assign(g.run.grounds.meadow, { state: 'yours', owner: null, keepers: [{ gene: null }] }); g.bornT = 0; }); await game.pass(2); expect((await game.run()).home.mates).toBe(6);
});

/* ---------- the map and the finish ---------- */
test('the big map opens, explains a place and points the way', async ({ game, page }) => {
  await game.jump({ home: { level: 3, mates: 3 } }); await game.pass(.5); await page.keyboard.press('KeyM'); await expect(page.locator('#atlas')).toBeVisible(); expect(await game.mode()).toBe('map'); await expect(page.locator('.place')).toHaveCount(14);
  const before = (await game.run()).time; await game.pass(2); expect((await game.run()).time).toBe(before); await page.getByRole('button', { name: 'Not visited yet' }).first().click(); await expect(page.locator('#atlasinfo')).toContainText('Not visited yet');
  await page.click('#atlasgo'); expect((await game.run()).mark).toBeTruthy(); await page.keyboard.press('Escape'); expect(await game.mode()).toBe('play'); await game.pass(.2); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.arrow.mark')).opacity)).toBe('1');
});

test('the map waits until your reef is large enough', async ({ game, page }) => { await game.jump({ home: { level: 2, mates: 2 } }); await game.pass(.3); await page.click('#mapbtn'); expect(await game.mode()).toBe('play'); await expect(page.locator('#toast')).toContainText('level 3'); });

test('the way to the shore opens once you are fully grown, hold three grounds and have lived through two changes of the sea', async ({ game, page }) => {
  await game.jump({ stage: 4, growth: 105, home: { level: 5, mates: 5 }, sea: { begun: true, phase: 'calm', t: 90, kind: null, last: 'cold', lived: 2, lost: 0, met: ['cold', 'dark'] } }); await game.pass(1); expect((await game.run()).called).toBeFalsy(); await expect(page.locator('#toast')).toContainText('3 feeding grounds');
  await page.evaluate(() => { for (const id of ['shelf', 'tangle', 'fall']) Object.assign(__game.game.run.grounds[id], { state: 'yours', keepers: [{ gene: null }] }); }); await game.pass(1); expect((await game.run()).called).toBe(true);
});

test('a well fed champion does not split in two like a wild cell', async ({ game, page }) => {
  await beside(game, 'stone'); for (let i = 0; i < 8; i++) { await page.evaluate(() => { const c = __game.game.cells.find(c => c.guard); c.age = 60; c.food = 1; }); await game.pass(.1); } expect(await page.evaluate(() => __game.game.cells.filter(c => c.guard).length)).toBe(1);
});
