// Shared setup for the browser checks. Every check that uses `game` starts on the main menu of a freshly opened game,
// and fails if the page reports any error or asks for a file that is not there.
import { test as base, expect } from '@playwright/test';

// The game is full of chance. The same "random" numbers every time keep a check from passing one day and failing the next.
const seedRandom = seed => { let s = seed; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const test = base.extend({
  problems: [async ({ page }, use) => {
    const problems = [];
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.addInitScript(seedRandom, 7);
    await page.addInitScript(() => addEventListener('blur', e => { if (e.target === window) e.stopImmediatePropagation(); }, true));   // the game pauses when its window loses focus, which can happen to any window while several checks run side by side
    page.on('pageerror', e => problems.push(`error: ${e.stack || e}`));
    page.on('console', m => { if (m.type() === 'error' || /could not play/i.test(m.text())) problems.push(`console: ${m.text()}`); });
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) problems.push(`missing file: ${r.url()}`); });
    await use(problems);
    expect(problems, 'the game ran without errors or missing files').toEqual([]);
  }, { auto: true }],

  game: async ({ page, problems }, use) => {
    await page.goto('./'); await ready(page, problems); await use(new Player(page));
  },
});

export { expect };
/** Wait for the game to finish loading, or stop at once if it has already gone wrong. */
export const ready = (page, problems = []) => expect.poll(async () => problems.length ? problems.join('\n') : await page.evaluate(() => !!window.__game && !document.querySelector('#boot')) ? 'started' : 'still loading', { timeout: 90_000 }).not.toBe('still loading').then(() => { if (problems.length) throw new Error('The game could not start.\n' + problems.join('\n')); });

export class Player {
  constructor(page) { this.page = page; }
  mode() { return this.page.evaluate(() => __game.mode); }
  run() { return this.page.evaluate(() => JSON.parse(JSON.stringify(__game.game.run))); }
  saved() { return this.page.evaluate(() => JSON.parse(localStorage.getItem('firstdrop.save.v1'))); }

  /** Start a new game with the real buttons and skip both scenes, the hatching and the ocean. */
  async begin(diet = 'plant') { await this.page.click('#new'); await this.page.click(`#pick-${diet}`); await this.skip(); }
  async skip(press = 'click') { for (const scene of ['Intro', 'Awakening']) { await this.page.waitForFunction(n => __game.intro?.constructor.name === n, scene); await this.page[press]('#skip'); } await this.playing(); }
  async playing() { await expect.poll(() => this.mode()).toBe('play'); }

  /** Jump straight to a point in the game, with its own clock stopped so that only pass() moves time on. */
  async jump(changes = {}, diet = 'plant') {
    await this.page.evaluate(([diet, changes]) => { const G = __game; G.stop(); G.play({ ...G.settledRun(diet), taught: true, ...changes }); }, [diet, changes]);
  }
  /** Let some game time go by, faster than real life, and draw the last moment. */
  pass(seconds) { return this.page.evaluate(s => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) __game.step(1 / 30, i === n - 1); }, seconds); }
  /** From the birth screen (if the game has one), choose the first young, which leads to the cell editor. */
  async chooseYoung() { if (await this.mode() === 'birth') await this.page.locator('.young .about .main').first().click(); await expect(this.page.locator('#editor')).toBeVisible(); }
  /** Open the cell editor without having to find a mate first. */
  async openEditor() { await this.page.evaluate(() => { __game.game.emit('edit'); if (__game.mode === 'play') __game.game.emit('birth'); }); await this.chooseYoung(); }
  async reload() { await this.page.reload(); await ready(this.page); }
}
