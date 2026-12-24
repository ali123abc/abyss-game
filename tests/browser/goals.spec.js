import { test, expect } from './game.js';

const late = { stage: 4, growth: 105, home: { level: 5, mates: 5 }, heard: true, geo: { x: 3, y: 0 }, sea: { begun: true, phase: 'calm', t: 90, kind: null, last: 'cold', lived: 0, lost: 0, met: ['cold'] } };
const arrow = page => page.evaluate(() => getComputedStyle(document.querySelector('.arrow.mark')).opacity);

test('fully grown without enough feeding grounds, the game keeps saying what is missing and points to one', async ({ game, page }) => {
  await game.jump(late); await game.pass(20); const goal = page.locator('#goal'); await expect(goal).toContainText('Claim a feeding ground'); await expect(goal).toContainText('0 of 3 feeding grounds, 0 of 2 sea changes'); expect(await arrow(page)).toBe('1');
  await page.evaluate(() => { for (const id of ['shelf', 'tangle', 'fall']) Object.assign(__game.game.run.grounds[id], { state: 'yours', owner: null, keepers: [{ gene: null }] }); }); await game.pass(1); await expect(goal).toContainText('Live through 2 changes of the sea'); expect(await arrow(page)).toBe('0');
  await page.evaluate(() => { __game.game.run.called = true; }); await game.pass(1); await expect(goal).toContainText('Swim to the shore');
});

test('the pause screen and the map show the whole journey', async ({ game, page }) => {
  await game.jump(late); await game.pass(1); await page.keyboard.press('Escape'); await expect(page.locator('#journey li')).toHaveCount(6); await expect(page.locator('#journey .done')).toHaveCount(3); await expect(page.locator('#journey')).toContainText('0 of 3');
  await page.click('#resume'); await page.keyboard.press('KeyM'); await expect(page.locator('#atlasgoal li')).toHaveCount(6); await expect(page.locator('#atlasgo')).toHaveText('Point me there');
});

test('the line and its arrow can be turned off, and stay off', async ({ game, page }) => {
  await game.jump(late); await game.pass(1); await page.keyboard.press('Escape'); await page.click('#set2'); await page.uncheck('#s-goals'); await page.click('#setdone'); await page.click('#resume'); await game.pass(1); await expect(page.locator('#goal')).toBeHidden(); expect(await arrow(page)).toBe('0');
  await game.reload(); await game.jump(late); await game.pass(1); await expect(page.locator('#goal')).toBeHidden();
});
