// Checks on the species that each game invents for itself.
import { test, expect } from './game.js';

const names = page => page.evaluate(async () => { const { SPECIES } = await import('./js/data.js'); return Object.values(SPECIES).filter(s => s.wild).map(s => s.name); });

test('a game keeps its invented species after closing and coming back, and another game has its own', async ({ page, game }) => {
  await game.jump({ wild: 11 }); const first = await names(page); expect(first).toHaveLength(14); await page.evaluate(() => __game.finish && localStorage.setItem('firstdrop.save.v1', JSON.stringify(__game.game.run)));
  await game.reload(); expect(await names(page)).toEqual(first); await page.click('#continue'); await game.playing(); expect((await game.run()).wild).toBe(11); expect(await names(page)).toEqual(first);
  await game.jump(); expect((await game.run()).wild).toBeGreaterThan(0); expect(await names(page)).not.toEqual(first);
});

test('every invented species can swim about, be found, and be seen in the gallery', async ({ page, game }) => {
  await game.jump({ wild: 11, stage: 2 });
  const met = await page.evaluate(async () => { const { SPECIES } = await import('./js/data.js'), g = __game.game, P = g.player; P.safe = 99; const keys = Object.keys(SPECIES).filter(k => SPECIES[k].wild); g.run.seen.push(...keys); keys.forEach((k, i) => { const a = i / keys.length * 6.28; g.addCell(k, P.x + Math.cos(a) * 30, P.y + Math.sin(a) * 30); }); return keys.map(k => SPECIES[k].name); });
  await game.pass(2); expect(await page.evaluate(() => __game.game.cells.every(c => isFinite(c.x + c.y + c.hp)))).toBe(true);
  await page.evaluate(() => { __game.gallery.open({ seen: __game.game.run.seen, done: [], run: __game.game.run }); }); const text = await page.locator('#gallist').textContent(); for (const n of met) expect(text).toContain(n); expect(text).toContain('Only in this sea');
});
