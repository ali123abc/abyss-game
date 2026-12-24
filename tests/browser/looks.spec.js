// Looks: surfaces, eye styles and trims. They have to show, last, and be inherited, and never change how strong a cell is.
import { test, expect } from './game.js';

const jump = async game => { await game.jump({ stage: 2, geo: { x: 3, y: 0 }, dna: 100, kin: [{ id: 1, gene: { k: 'strong', t: 'flagellum' } }], home: { level: 3, mates: 1, hp: 100 }, cell: { len: 1.2, taper: .1, lump: 0, freq: 6, a: '#ffd76a', b: '#ef6a4a', pat: 1, parts: [{ t: 'filter', a: 0 }, { t: 'eye', a: .75 }, { t: 'flagellum', a: Math.PI }] } }); await game.pass(.3); };
const dress = async page => {
  await page.click('.tab[data-t=Looks]'); await page.click('[data-skin="2"]'); await page.click('[data-es="1"]');
  await page.click('.tab[data-t=Trims]'); await page.click('.part[data-p=fan]'); await page.click('.part[data-p=bright]');
};
const worn = c => ({ skin: c.skin, solid: c.op > .4, es: c.es, trims: c.trims?.map(p => p.t) }), want = { skin: 2, solid: true, es: 1, trims: ['fan', 'bright'] };

test('looks chosen in the creator are free, take no part spaces and pass to the family', async ({ game, page }) => {
  await jump(game); const slots = () => page.textContent('#edslots'), dna = () => page.textContent('#eddna'); await game.openEditor(); const before = [await slots(), await dna()];
  await dress(page); expect([await slots(), await dna()]).toEqual(before); await page.click('#hatch'); await game.pass(1);
  const r = await page.evaluate(async () => { const { relative } = await import('./js/family.js'), R = __game.game.run; return { me: __game.game.player.look, mate: relative(R, null) }; }); expect(worn(r.me)).toEqual(want); expect(worn(r.mate)).toEqual(want);
});

test('a new look at the reef keeps the parts, and is still there after closing the game', async ({ game, page }) => {
  await jump(game); const parts = (await game.run()).cell.parts.map(p => p.t); await page.keyboard.press('KeyC'); await expect(page.locator('.tab[data-t=Defence]')).toBeHidden(); await dress(page); await page.click('#hatch'); await game.pass(1);
  expect((await game.run()).cell.parts.map(p => p.t)).toEqual(parts); await page.reload(); await page.waitForFunction(() => !!window.__game && !document.querySelector('#boot')); await page.click('#continue'); expect(worn((await game.run()).cell)).toEqual(want);
});

test('trims can be dragged on, turned into a single, undone and taken off, up to the most a cell can wear', async ({ game, page }) => {
  await jump(game); await page.keyboard.press('KeyC'); await page.click('.tab[data-t=Trims]'); await page.evaluate(() => __game.step(1 / 30, true)); const trims = () => page.evaluate(() => __game.editor.cell.trims.map(p => [p.t, !!p.solo]));
  const from = await page.locator('.part[data-p=curl]').boundingBox(), at = await page.evaluate(() => { const E = __game.editor, p = E.screen({ t: 'curl', a: 2 }, 1); return p; }); await page.mouse.move(from.x + 40, from.y + 40); await page.mouse.down(); await page.mouse.move(at.x, at.y, { steps: 6 }); await page.mouse.up(); expect(await trims()).toEqual([['curl', false]]);
  await page.click('#solo'); expect(await trims()).toEqual([['curl', true]]); await page.click('#undo'); expect(await trims()).toEqual([['curl', false]]);
  for (let i = 0; i < 9; i++) await page.click('.part[data-p=pearls]'); expect((await trims()).length).toBe(8); await page.click('#removepart'); expect((await trims()).length).toBe(7);
  expect(await page.evaluate(() => __game.editor.cell.parts.length)).toBe(3);
});
