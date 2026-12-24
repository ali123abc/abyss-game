// Goliaths: it takes a pack of five, they hold on when you do, and what happens when one falls.
import { test, expect } from './game.js';

// close to a goliath, with some mates following
const near = async (game, page, mates, changes = {}) => {
  await page.evaluate(() => { window.said = []; const t = document.querySelector('#toast'); new MutationObserver(() => window.said.push(t.textContent)).observe(t, { childList: true, subtree: true, characterData: true }); });   // messages can follow each other quickly, so keep them all
  await game.jump({ stage: 2, heard: true, home: { level: 4, mates }, geo: { x: 60, y: 66 }, goliath: { on: true, at: 0, lap: .75, hp: 1, wait: 0, beaten: 0 }, ...changes }, 'meat');
  await page.evaluate(() => { const g = __game.game, P = g.player; g.happening = () => {}; g.raidT = 1e9; g.bornT = 1e9; for (const q of g.syncKin()) if (!g.cells.some(c => c.kid === q.id)) g.addKin(P.x, P.y, { kid: q.id, gene: q.gene }); g.cells.filter(c => c.kin).forEach((c, i) => { c.x = P.x + (i - 2) * g.ref * 2; c.y = P.y - g.ref * 3; c.follow = true; }); g.follow = true; for (let i = 0; i < 60 && !g.goliath; i++) g.update(1 / 30); if (!g.goliath) throw new Error('no goliath came into view'); });
};
const said = page => page.evaluate(() => window.said.join(' / '));
// swims into its side. letGo: dashes off when a warning comes, and otherwise you stay on
const fight = (page, seconds, letGo = true) => page.evaluate(([seconds, letGo]) => {
  const G = __game, g = G.game, out = { most: 0, low: 1, pinned: 0 }; for (let i = 0; i < seconds * 30; i++) {
    const P = g.player, c = g.goliath; if (!P || !c) break; const b = c.goliath, away = letGo && b.warn && b.warn.t < .9, a = Math.atan2(c.y - P.y, c.x - P.x), k = away ? -1 : 1; g.run.hunger = 80; P.hp = P.max; if (away && P.hang) g.input.dash = true; g.input.x = Math.cos(a) * k; g.input.y = Math.sin(a) * k; g.update(1 / 30); G.world.frame(1 / 30, g.anchor.x, g.anchor.y, g.viewHalf());
    out.most = Math.max(out.most, b.on); out.low = Math.min(out.low, c.hp / c.max); if (b.pinned) out.pinned++;
  } return { ...out, beaten: g.run.goliath.beaten, view: g.wide };
}, [seconds, letGo]);

test('a pack of five brings a goliath down, and the whole family feasts', async ({ game, page }) => {
  await near(game, page, 5); const before = await game.run(), r = await fight(page, 240);
  expect(r.most).toBeGreaterThanOrEqual(5); expect(r.beaten).toBe(1); const run = await game.run(); expect(run.dna).toBeGreaterThanOrEqual(before.dna + 180); expect(run.goliath.on).toBe(false); expect(run.goliath.wait).toBeGreaterThan(60);
  expect(await page.evaluate(() => __game.game.pellets.filter(p => p.kind === 'meat').length)).toBeGreaterThan(20); expect(await page.evaluate(() => __game.game.cells.some(c => c.hang))).toBe(false); expect(await said(page)).toContain('You brought down a goliath');
  expect((await game.saved()).goliath.beaten).toBe(1); await page.evaluate(() => { __game.game.run.goliath.wait = .1; }); await game.pass(.5); expect((await game.run()).goliath).toMatchObject({ on: true, beaten: 1 }); expect((await game.run()).goliath.at).not.toBe(0);
});

test('you cannot hurt a goliath alone or with too few, and the game says why', async ({ game, page }) => {
  await near(game, page, 0); await page.evaluate(() => { __game.game.syncKin = () => []; }); const alone = await fight(page, 40); expect(alone).toMatchObject({ most: 1, low: 1, pinned: 0, beaten: 0 }); const words = await said(page); expect(words).toContain('Too big for you alone'); expect(words).not.toContain('Go back in');
  await page.evaluate(() => { const g = __game.game, c = g.goliath; g.hurt(c, 1e6, g.player); }); expect(await page.evaluate(() => __game.game.goliath.hp / __game.game.goliath.max)).toBe(1);
  await near(game, page, 3); const few = await fight(page, 40); expect(few.most).toBeLessThanOrEqual(4); expect(few).toMatchObject({ low: 1, pinned: 0, beaten: 0 });
});

test('mates hold on when you do and let go when you do', async ({ game, page }) => {
  await near(game, page, 6); const r = await page.evaluate(() => {
    const G = __game, g = G.game, on = () => g.cells.filter(c => c.kin && c.hang).length, go = (s, k) => { for (let i = 0; i < s * 30; i++) { const P = g.player, c = g.goliath, a = Math.atan2(c.y - P.y, c.x - P.x); c.goliath.next = 9; g.input.x = Math.cos(a) * k; g.input.y = Math.sin(a) * k; g.update(1 / 30); } return on(); };
    return { on: go(12, 1), off: go(1.2, -1), held: !!g.player.hang };
  }); expect(r.on).toBeGreaterThanOrEqual(4); expect(r).toMatchObject({ off: 0, held: false });
});

test('letting go in time saves you from a shake, and holding on does not', async ({ game, page }) => {
  const shake = letGo => page.evaluate(letGo => {
    const g = __game.game, step = k => { const P = g.player, c = g.goliath, a = Math.atan2(c.y - P.y, c.x - P.x); g.input.x = Math.cos(a) * k; g.input.y = Math.sin(a) * k; g.update(1 / 30); }; for (let i = 0; i < 400 && !g.player.hang; i++) step(1); const P = g.player, b = g.goliath.goliath; P.hp = P.max; b.warn = { kind: 'shake', side: P.hang.side, t: 1, all: 1, beat: 0 }; for (let i = 0; i < 40 && b.warn; i++) step(letGo ? -1 : 1); return P.hp / P.max;
  }, letGo);
  await near(game, page, 5); expect(await shake(false)).toBeLessThan(.8); await near(game, page, 5); expect(await shake(true)).toBeGreaterThan(.95);
});

test('the screen shows the pack, and the music has its own theme for the fight', async ({ game, page }) => {
  await near(game, page, 5); await game.pass(.3); await expect(page.locator('.goliath span')).toHaveText('Your pack: 6 of 5'); await expect(page.locator('#goal')).toContainText('A goliath'); const calm = await page.evaluate(() => __game.sound.want.theme); expect(calm).not.toBe('goliath');
  await fight(page, 5, false); await page.evaluate(() => { __game.game.goliath.goliath.next = 9; }); await game.pass(.4); await expect(page.locator('#goal')).toContainText('Bring down the goliath'); expect(await page.evaluate(() => __game.sound.want.theme)).toBe('goliath'); expect(await page.evaluate(() => __game.game.wide)).toBeGreaterThan(.5);
  const tune = await page.evaluate(async () => {   // the written tune plays, and a recording can take its place
    const { Sound } = await import('./js/audio.js'), M = await import('./js/goliath-music.js'), R = 22050, play = async file => { const a = new OfflineAudioContext(1, 12 * R, R), s = new Sound(); s.offline = true; if (file) await M.loadRecording(a, file); s.mood({ theme: 'open', stage: 2 }); s.build(a); let clip = false; while (s.next < 11) { if (s.next > 2) s.mood({ theme: 'goliath', pack: 1, fight: .9 }); s.beat(); clip ||= !!s.clip; } const d = (await a.startRendering()).getChannelData(0); let top = 0, bad = 0; for (const v of d) { if (!isFinite(v)) bad++; top = Math.max(top, Math.abs(v)); } return { theme: s.theme, clip, bad, heard: top > .05 && top <= 1 }; }; return [await play(), await play('audio/piano/45.mp3')];
  }); expect(tune).toEqual([{ theme: 'goliath', clip: false, bad: 0, heard: true }, { theme: 'goliath', clip: true, bad: 0, heard: true }]);
});

test('the first goliath comes once your reef is large enough, near home, and is on the map', async ({ game, page }) => {
  await game.jump({ home: { level: 2, mates: 3 } }); await game.pass(2); expect((await game.run()).goliath.on).toBe(false);
  await game.jump({ home: { level: 3, mates: 4, at: [-54, -6], site: 'cradle' }, heard: true, geo: { x: -51, y: -6 } }); await game.pass(2); const q = (await game.run()).goliath; expect(q.on).toBe(true); expect([2, 3]).toContain(q.at);
  await page.keyboard.press('KeyM'); await page.locator('.place').nth(13).click(); await expect(page.locator('#atlasinfo')).toContainText('Bring a pack of 5'); await page.click('#atlasgo'); expect((await game.run()).mark).toBe('goliath'); await page.keyboard.press('Escape'); await game.pass(.3); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.arrow.mark')).opacity)).toBe('1');
});

test('closing the game, growing up, dying or having young during a fight is safe', async ({ game, page }) => {
  await near(game, page, 5); await fight(page, 12); await page.evaluate(() => { const c = __game.game.goliath; c.hp = c.max * .5; }); await game.pass(.2); await page.keyboard.press('Escape'); const save = await game.saved(); expect(save.goliath.hp).toBeGreaterThan(.45); expect(save.goliath.hp).toBeLessThan(.6);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('firstdrop.save.v1')); __game.play(s); }); await game.pass(1); expect(await page.evaluate(() => { const c = __game.game.goliath; return c.hp / c.max; })).toBeLessThan(.65);
  await near(game, page, 5); await fight(page, 5, false); await page.evaluate(() => { const g = __game.game; g.stage = g.run.stage = 3; g.world.setStage(3); g.remake(true); }); await game.pass(1); expect(await page.evaluate(() => { const g = __game.game; return +(g.goliath.r / 4.2).toFixed(1); })).toBe(5.2);
  await near(game, page, 5); await fight(page, 5, false); await page.evaluate(() => { const g = __game.game; g.hurt(g.player, 1e9, g.goliath); }); await game.pass(6); expect(await page.evaluate(() => { const g = __game.game; return [g.cells.some(c => c.hang), !!g.goliath?.goliath.fight]; })).toEqual([false, false]); await expect(page.locator('#deadby')).toHaveText('A Goliath got you.'); await page.click('#again'); await game.pass(1); expect(await page.evaluate(() => { const P = __game.game.player; return isFinite(P.x + P.y + P.hp) && !P.hang; })).toBe(true);
});

test('scraps of meat do not heal a goliath', async ({ game, page }) => {
  await near(game, page, 5, { goliath: { on: true, at: 0, lap: .75, hp: .5, wait: 0, beaten: 0 } });
  expect(await page.evaluate(() => { const g = __game.game, c = g.goliath, was = c.hp / c.max; for (let i = 0; i < 6; i++) g.addPellet('meat', c.x, c.y, g.ref * .3); for (let i = 0; i < 30; i++) g.update(1 / 30); return c.hp / c.max - was; })).toBeLessThan(.03);
});
