// One mouth, the boost, feeding beds and the music for the shore.
import { test, expect } from './game.js';

const mouths = run => run.cell.parts.filter(p => ['filter', 'jaw', 'proboscis', 'beak', 'whirl'].includes(p.t)).map(p => p.t);

test('a cell has one mouth, and choosing another after breeding changes what it eats', async ({ game, page }) => {
  await game.jump({ dna: 100 }); await game.openEditor(); await page.click('.tab[data-t=Mouths]'); await page.click('.part[data-p=jaw]');
  await expect(page.locator('#diet')).toHaveText('Eats meat'); await expect(page.locator('.part[data-p=jaw]')).toContainText('Your mouth now'); await expect(page.locator('#eddna')).toHaveText('87');
  await page.click('#undo'); await expect(page.locator('#diet')).toHaveText('Eats algae'); await expect(page.locator('#eddna')).toHaveText('100');
  await game.pass(.1);   // the same by dragging it from the shelf onto the cell
  await page.locator('.part[data-p=jaw]').hover(); await page.mouse.down(); await page.mouse.move(485, 190, { steps: 8 }); await page.mouse.up(); await expect(page.locator('#diet')).toHaveText('Eats meat'); await expect(page.locator('#eddna')).toHaveText('87');
  await page.click('#hatch'); await game.pass(1); const run = await game.run(); expect(mouths(run)).toEqual(['jaw']); expect(run.diet).toBe('meat');
});

test('boosting again and again gets you nowhere much faster than swimming', async ({ game, page }) => {
  await game.jump({ stage: 1 });
  const swim = boost => page.evaluate(boost => {
    const G = __game, g = G.game; G.play({ ...G.settledRun('plant'), taught: true, stage: 1, geo: { x: 0, y: -70 } }); g.populate = () => {}; for (const c of g.cells.filter(c => !c.player)) g.vanish(c); g.solid = []; g.gatherCoral = () => {}; while (g.world.streams.length) g.world.removeStream(g.world.streams[0]); g.happening = () => {};
    const x = g.player.x; for (let i = 0; i < 600; i++) { Object.assign(g.input, { x: 1, y: 0, dash: boost }); g.run.hunger = 90; g.update(1 / 30); } return g.player.x - x;
  }, boost);
  const plain = await swim(false), fast = await swim(true); expect(plain).toBeGreaterThan(1); expect(fast / plain).toBeGreaterThan(1); expect(fast / plain).toBeLessThan(1.2);
});

test('algae grows on the leaves of a feeding bed, comes off when you eat, and grows back', async ({ game, page }) => {
  await game.jump({ stage: 1, geo: { x: 70, y: 34 } });
  const r = await page.evaluate(() => {
    const g = __game.game, step = n => { for (let i = 0; i < n; i++) { g.run.hunger = 60; g.run.growth = 0; g.player.safe = 9; g.update(1 / 30); } }, here = () => g.pellets.filter(p => p.on && p.on.bed === bed), on = () => here().length; let bed; for (const c of g.cells.filter(c => !c.player)) g.vanish(c); g.spawnWild = () => {}; g.haunt = () => {}; step(30);
    bed = g.bedsNear(g.run.geo.x, g.run.geo.y)[0].id;   // only the bed you are at, as another may come into view when you move
    const full = on(), eaten = g.run.eaten; for (let k = 0; k < 6; k++) { const p = here()[0]; g.player.x = p.x; g.player.y = p.y; g.last.x = p.x; g.last.y = p.y; g.run.geo = { ...g.run.geo }; step(20); }
    const less = on(), ate = g.run.eaten - eaten; step(900); return { full, less, ate, later: on() };
  });
  expect(r.full).toBeGreaterThan(25); expect(r.ate).toBeGreaterThan(3); expect(r.less).toBeLessThan(r.full); expect(r.later).toBeGreaterThan(r.less);
});

// One hunter can be eaten, or be held up behind coral, so a single visit proves little. This adds up eight of them
test('hunters circle a rich feeding bed, and do not follow you far from it', async ({ game, page }) => {
  const sum = { most: 0, near: 0, home: 0, n: 0 };
  for (let visit = 0; visit < 8; visit++) {
    await game.jump({ stage: 2, geo: { x: 58, y: 34 } });
    const r = await page.evaluate(() => {
      const g = __game.game; g.time = 30; g.emit = () => {}; let most = 0, near = 0, home = 0, n = 0; for (let i = 0; i < 1500; i++) { g.run.hunger = 90; g.run.growth = 0; g.player.hp = g.player.max; g.player.safe = 9; Object.assign(g.input, { x: 0, y: 0 }); g.player.vx = g.player.vy = 0; g.update(1 / 30); const L = g.cells.filter(c => c.lair === 'f3'); most = Math.max(most, L.length); if (i > 300) for (const c of L) { const d = Math.hypot(c.x - c.den.x, c.y - c.den.y) / c.den.r; n++; if (d < 3.5) near++; if (d < 2.7) home++; } }
      return { most, near, home, n };
    });
    expect(r.most).toBeGreaterThan(0); for (const k in sum) sum[k] += r[k];
  }
  expect(sum.near / sum.n).toBeGreaterThan(.9); expect(sum.home / sum.n).toBeGreaterThan(.7);   // a hunter that turns back needs a moment to swim home
});

test('the music for the shore plays to its end, and then the usual music comes back', async ({ game, page }) => {
  await page.mouse.click(5, 5); await game.jump({ stage: 4, called: true, geo: { x: 62, y: 146 }, home: { level: 5, mates: 9, hp: 100 } });
  await page.evaluate(async () => { const G = __game, { Score } = await import('./js/score.js'); G.sound.unlock(); window.heard = 0; const was = Score.prototype.note; Score.prototype.note = function (...a) { window.heard++; return was.apply(this, a); }; G.game.emit('called'); G.game.player.safe = 1e9; G.game.run.geo.y = 151; });
  await page.waitForTimeout(2500); for (let i = 0; i < 20 && await game.mode() === 'play'; i++) await game.pass(.5); expect(await game.mode()).toBe('finale'); await game.pass(5); const early = await page.evaluate(() => heard); expect(early).toBeGreaterThan(5); expect(await page.evaluate(() => __game.sound.next)).toBe(Infinity);
  await page.keyboard.press('Escape'); await expect(page.locator('#win')).toBeVisible(); await game.pass(1); expect(await page.evaluate(() => heard)).toBeGreaterThan(early + 15); await game.pass(60); expect(await page.evaluate(() => __game.sound.next)).toBeLessThan(1e6);
});
