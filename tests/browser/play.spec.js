import { test, expect } from './game.js';

const eat = (page, kind, mul) => page.evaluate(([kind, mul]) => { const g = __game.game; g.eat({ kind, x: g.player.x, y: g.player.y, r: .3 }, mul); }, [kind, mul]);

test('swimming into algae feeds you', async ({ game, page }) => {
  await game.jump({ hunger: 40 }); await page.evaluate(() => { const g = __game.game; g.addPellet('plant', g.player.x + 2, g.player.y, .3); });
  await page.mouse.move(850, 300); await page.mouse.move(860, 300); await game.pass(2); const run = await game.run(); expect(run.eaten).toBeGreaterThan(0); expect(run.hunger).toBeGreaterThan(40);
});

test('growing up: eat, expand the reef, call a mate, add a part and hatch', async ({ game, page }) => {
  await game.jump({ dna: 200 }); await page.evaluate(() => { __game.game.player.safe = 1e9; });
  await page.keyboard.press('KeyG'); expect((await game.run()).home.level).toBe(2);
  await eat(page, 'plant', 999); expect((await game.run()).ready).toBe(true);
  await page.keyboard.press('KeyF'); for (let i = 0; i < 60 && await game.mode() === 'play'; i++) await game.pass(1);
  await game.chooseYoung(); const dna = await page.evaluate(() => __game.editor.dna);
  await page.click('.tab[data-t=Defence]'); await page.click('.part[data-p=spike]'); expect(await page.evaluate(() => __game.editor.dna)).toBeLessThan(dna);
  await page.click('#undo'); expect(await page.evaluate(() => __game.editor.dna)).toBe(dna); await page.click('#redo');
  await page.click('#hatch'); expect(await game.mode()).toBe('play'); await game.pass(.5);
  const run = await game.run(); expect(run.stage).toBe(1); expect(run.cell.parts.some(p => p.t === 'spike')).toBe(true);
  await game.reload(); await page.click('#continue'); const after = await game.run(); expect(after.stage).toBe(1); expect(after.cell).toEqual(run.cell); expect(after.home.level).toBe(2);
});

test('leaving the editor without hatching changes nothing', async ({ game, page }) => {
  await game.jump({ dna: 200, ready: true, stage: 1 }); const before = await game.run(); await game.openEditor();
  await page.click('.tab[data-t=Defence]'); await page.click('.part[data-p=spike]'); await page.click('#cancel'); const run = await game.run(); expect(run.cell).toEqual(before.cell); expect(run.dna).toBe(200);
});

test('a cell with no mouth is not allowed to hatch', async ({ game, page }) => {
  await game.jump({ dna: 200 }); await game.openEditor();
  await page.evaluate(() => { const e = __game.editor; e.remove(e.cell.parts.findIndex(p => p.t === 'filter')); }); await page.click('#hatch'); await expect(page.locator('#edmsg')).toHaveText(/needs a mouth/); expect(await game.mode()).toBe('edit');
});

test('when you die, a relative carries on from your reef with your design and one difference of its own', async ({ game, page }) => {
  await game.jump({ stage: 1, dna: 60, growth: 40, geo: { x: 40, y: 0 } }, 'meat'); const before = await game.run();
  await page.evaluate(() => { const g = __game.game; g.player.safe = 0; g.player.hp = 0; }); await game.pass(.2); expect(await game.mode()).toBe('dead');
  await expect(page.locator('#dead')).toBeVisible(); await page.click('#again'); expect(await game.mode()).toBe('play');
  const run = await game.run(); expect(run.dna).toBe(60);   // looked at before any time passes, because spotting a new species nearby earns 5 DNA
  expect(run.growth).toBeCloseTo(30, 0); expect(run.home.mates).toBe(before.home.mates - 1); expect(run.base, 'the family design is unchanged').toEqual(before.cell); expect(run.cell, 'the relative has a difference').not.toEqual(before.cell);
  expect(run.cell.parts.length - before.cell.parts.length, 'at most one extra part').toBeLessThanOrEqual(1);
  await game.pass(.5); expect(await page.evaluate(() => __game.game.atHome && __game.game.player.hp > 0)).toBe(true);
});

test('bites hurt soft spots, and spike against spike does nothing', async ({ game, page }) => {
  await game.jump({ stage: 2 }, 'meat');
  const bite = (key, side) => page.evaluate(([key, side]) => { const g = __game.game, P = g.player, c = g.addCell(key, 0, 0), R = P.r + c.r; Object.assign(P, { x: Math.cos(side) * R, y: Math.sin(side) * R, h: side + Math.PI, cool: 0, touch: 0, safe: 0 }); c.h = 0; const hp = c.hp; g.bite(P, c, R, c.x - P.x, c.y - P.y); return c.hp / hp; }, [key, side]);
  expect(await bite('thornback', 0), 'the soft face of a Thornback').toBeLessThan(1); expect(await bite('thornback', Math.PI * .57), 'its spikes').toBe(1);
  expect(await page.evaluate(() => { const g = __game.game, P = g.player; g.run.cell.parts.push({ t: 'spike', a: 1.5 }); P.look.parts.push({ t: 'spike', a: 1.5 }); g.applyStats(P); g.arm(P); const c = g.addCell('thornback', 0, 0); c.h = 0; P.x = 0; P.y = P.r + c.r; P.h = -Math.PI / 2 - 1.5; const was = [c.hp, P.hp]; g.sting(P, c); g.sting(c, P); return c.hp === was[0] && P.hp === was[1]; })).toBe(true);
});

test('reaching the shore plays the ending, and you can keep swimming', async ({ game, page }) => {
  await game.jump({ stage: 4, called: true, geo: { x: 62, y: 146 }, home: { level: 5, mates: 9, hp: 100 } }); await page.evaluate(() => { __game.game.player.safe = 1e9; __game.game.run.geo.y = 151; });
  for (let i = 0; i < 20 && await game.mode() === 'play'; i++) await game.pass(.5); expect(await game.mode()).toBe('finale');
  for (let i = 0; i < 60 && await game.mode() === 'finale'; i++) await game.pass(1); await expect(page.locator('#win')).toBeVisible(); await page.click('#roam'); await game.pass(1); expect(await game.mode()).toBe('play');
});

const old = { 'the first version': { diet: 'meat', stage: 4, growth: 20, dna: 120, hunger: 80, energy: 90, hp: 1, muts: ['spikes', 'tail', 'omni', 'store'], seen: ['mote'], eaten: 5, kills: 2, deaths: 0, time: 9, won: false, taught: true } };
for (const [name, save] of Object.entries(old)) test(`a save from ${name} still opens`, async ({ game, page }) => {
  await page.evaluate(s => { __game.stop(); __game.game.run = null; localStorage.setItem('firstdrop.save.v1', JSON.stringify(s)); }, save); await game.reload(); await page.click('#continue'); await game.playing(); await game.pass(3); const run = await game.run(); expect(run.stage).toBe(4); expect(run.dna).toBeGreaterThanOrEqual(120);
});

test('a damaged save does not stop the game from opening', async ({ game, page }) => {
  await page.evaluate(() => { __game.stop(); __game.game.run = null; localStorage.setItem('firstdrop.save.v1', '{"stage":2,"diet":"meat","seen":'); }); await game.reload(); await expect(page.locator('#new')).toBeVisible(); await expect(page.locator('#continue')).toBeHidden();
});

test('new colours do not make you safer or shake off a hunter', async ({ game, page }) => {
  await game.jump({ stage: 1 }, 'plant');
  const r = await page.evaluate(() => { const g = __game.game, P = g.player; P.safe = 1; const c = g.addCell('razorfin', P.x + P.r * 5, P.y); Object.assign(c.ai, { state: 'hunt', target: P, tired: 0 }); g.recolour({ a: '#ff0000' }); return { colour: g.run.cell.a, safe: g.player.safe, hunting: c.ai.state === 'hunt' && c.ai.target === g.player && g.player !== P }; });
  expect(r).toEqual({ colour: '#ff0000', safe: 1, hunting: true });
});

test('dying next to the relative who takes over does not break the game', async ({ game, page }) => {
  await game.jump({ stage: 1, home: { level: 3, mates: 5 } }, 'plant'); await game.pass(1);
  for (let i = 0; i < 3; i++) {
    // with you last in the list, your death and the relative stepping in leave it two shorter, which used to break the count
    const mates = await page.evaluate(() => { const g = __game.game, P = g.player; P.safe = 0; P.hp = -9; g.cells = [...g.cells.filter(c => c !== P), P]; return g.cells.filter(c => c.kin).length; });
    expect(mates).toBeGreaterThan(0); await game.pass(.1); expect(await game.mode()).toBe('dead'); await expect(page.locator('#dead')).toBeVisible(); await page.click('#again'); await game.pass(1); expect(await game.mode()).toBe('play');
  }
});

test('having young during a raid does not beat the raiders', async ({ game, page }) => {
  await game.jump({ stage: 2, ready: true, home: { level: 4, mates: 3 } }, 'plant');
  const count = () => page.evaluate(() => __game.game.cells.filter(c => c.raider).length);
  await page.evaluate(() => { const g = __game.game; g.player.safe = 1e3; g.raidT = 0; }); for (let i = 0; i < 60 && !await count(); i++) await game.pass(1);
  const before = await count(); expect(before, 'raiders have arrived').toBeGreaterThan(0);
  await page.evaluate(() => { const g = __game.game; g.emit('birth', null); }); await game.chooseYoung(); await page.click('#hatch'); expect(await game.mode()).toBe('play');
  expect(await count()).toBe(before); expect(await page.evaluate(() => [!!__game.game.raid, __game.game.run.brood])).toEqual([true, false]);
});

test('coral is solid: you slide round it without being hurt', async ({ game, page }) => {
  await game.jump({ home: { level: 3, mates: 0, hp: 100 }, kin: [] });
  const r = await page.evaluate(() => {
    const G = __game, g = G.game, out = []; g.cells.filter(c => !c.player).forEach(c => g.vanish(c)); g.populate = () => {};
    for (const bank of g.world.reef.plan) for (const dash of [false, true]) {   // swim straight at the middle of every bank
      const P = g.player, h = g.homePos(), l = bank.lobes[1], x = h.x + l.x, y = h.y + l.y, d = Math.hypot(l.x, l.y), at = g.open(x - l.x / d * 5, y - l.y / d * 5, 1); P.x = at.x; P.y = at.y; P.vx = P.vy = 0; g.last.x = P.x; g.last.y = P.y; g.run.geo.x = P.x - h.x; g.run.geo.y = P.y - h.y;
      P.hp = P.max; g.run.hunger = 100; g.run.energy = 100; let deep = 0; const a = Math.atan2(y - P.y, x - P.x); P.h = a;
      for (let i = 0; i < 90; i++) { g.input.x = Math.cos(a); g.input.y = Math.sin(a); g.input.dash = dash && i === 20; G.step(1 / 30, false); for (const s of g.solid) deep = Math.max(deep, s.r + P.r * .85 - Math.hypot(P.x - s.x, P.y - s.y)); }
      out.push({ deep, hurt: P.max - P.hp });
    }
    return out;
  });
  for (const o of r) { expect(o.deep).toBeLessThan(.1); expect(o.hurt).toBeLessThan(.01); }
});
test('every cell keeps out of the coral, and raiders still reach the heart', async ({ game, page }) => {
  await game.jump({ stage: 2, home: { level: 3, mates: 1, hp: 100 } });
  const r = await page.evaluate(() => {
    const G = __game, g = G.game; g.run.rivals.emberjaw.mood = -60; g.raidT = .1; let deep = 0, low = 100;
    for (let i = 0; i < 1800; i++) { g.run.hunger = 90; g.player.hp = g.player.max; g.player.safe = 5; G.step(1 / 30, false); if (G.mode !== 'play') break; low = Math.min(low, g.run.home.hp); for (const c of g.cells) if (!c.ai.on && c.age > 1) for (const s of g.coralFor(c)) deep = Math.max(deep, (s.r + c.r * .9 - Math.hypot(c.x - s.x, c.y - s.y)) / c.r); }
    return { deep, low };
  });
  expect(r.deep).toBeLessThan(.15); expect(r.low).toBeLessThan(95);
});

test('home holds your own cells: wild ones stay out, and leave if they are inside', async ({ game, page }) => {
  const all = [];   // how many cells drift past outside is partly luck, so take the average of three tries
  for (let go = 0; go < 3; go++) {
    await game.jump({ stage: 3, home: { level: 4, mates: 7, hp: 100 }, grounds: { shelf: { state: 'yours', keepers: [{ gene: null }] } } });
    const r = await page.evaluate(() => {
      const G = __game, g = G.game, count = k => { const h = g.homePos(), R = g.homeR(); return g.cells.filter(c => g.stranger(c) && c.ai.target !== g.player && Math.hypot(c.x - h.x, c.y - h.y) < R * k).length; }; g.visitT = 1e9; g.raidT = 1e9;
      const h = g.homePos(); for (let i = 0; i < 6; i++) { const a = i * 1.05, p = g.open(h.x + Math.cos(a) * g.homeR() * .5, h.y + Math.sin(a) * g.homeR() * .5); g.addCell('pufflet', p.x, p.y); } const before = count(1);
      let sum = 0, n = 0, edge = 0; for (let i = 0; i < 2700; i++) { g.run.hunger = 90; g.run.growth = 0; g.player.hp = g.player.max; G.step(1 / 30, false); if (i > 1200 && i % 30 === 0) { n++; sum += count(.95); edge += count(1.25); } }
      return { before, inside: sum / n, edge: edge / n, mates: g.cells.filter(c => c.kin).length };
    });
    expect(r.before).toBe(6); expect(r.inside).toBeLessThan(1); expect(r.mates).toBeGreaterThan(4); all.push(r.edge);
  }
  expect(all.reduce((a, b) => a + b) / 3).toBeLessThan(7);
});
test('now and then a hostile visitor comes into your home, and goes again', async ({ game, page }) => {
  await game.jump({ stage: 1, home: { level: 2, mates: 0, hp: 100 }, kin: [] });
  const r = await page.evaluate(() => {
    const G = __game, g = G.game; g.visitT = 1; g.raidT = 1e9; let who = null, came = false; const keep = () => { g.run.hunger = 90; g.run.growth = 0; g.player.hp = g.player.max; };
    for (let i = 0; i < 3600 && !came; i++) { keep(); if (g.player.safe > 0) g.player.safe = 0; G.step(1 / 30, false); who = who || g.cells.find(c => c.visit > g.time); if (who && g.inHome(who.x, who.y)) came = true; else if (who && !g.cells.includes(who)) { who = null; g.visitT = 1; } }   // about one in ten is eaten or chased off by something wild on the way. Then the next one comes
    g.visitT = 1e9; g.player.safe = 1e9; for (let i = 0; i < 2100; i++) { keep(); G.step(1 / 30, false); } return { came, name: who?.name, gone: !g.cells.includes(who) || !g.inHome(who.x, who.y) };
  });
  expect(r.name).toBeTruthy(); expect(r.came).toBe(true); expect(r.gone).toBe(true);
});

test('a message that tells you what to do is not wiped out by the next one', async ({ game, page }) => {
  await game.jump(); const says = () => page.locator('#toast strong').textContent();
  const first = await page.evaluate(() => { const e = __game.game.emit; e('light'); e('discover', { name: 'Mote', note: 'Small.' }); e('event', 'bloom'); return document.querySelector('#toast strong').textContent; });
  expect(first).toBe('Something is glowing, far away'); await expect.poll(says, { timeout: 8000 }).toBe('Algae bloom');
});
test('danger is shown at once, and the message it interrupts comes back', async ({ game, page }) => {
  await game.jump(); const says = () => page.locator('#toast strong').textContent();
  const first = await page.evaluate(() => { const e = __game.game.emit; e('light'); e('decoy'); return document.querySelector('#toast strong').textContent; });
  expect(first).toBe('Your false head snapped off'); await expect.poll(says, { timeout: 8000 }).toBe('Something is glowing, far away');
});
test('a reef that grows keeps its coral, and you are not pushed about', async ({ game, page }) => {
  await game.jump({ dna: 500 }); await game.pass(1);
  const r = await page.evaluate(() => {
    const G = __game, g = G.game, q = () => g.world.reef, old = q().banks.map(b => b.geometry), solid = g.solid.filter(s => s.full).length; g.cells.filter(c => !c.player).forEach(c => g.vanish(c)); g.populate = () => {}; const x = g.player.x, y = g.player.y; g.growReef(); G.step(1 / 30, false);
    const first = g.solid.filter(s => s.full).slice(0, solid).every(s => s.r === s.full); for (let i = 0; i < 90; i++) G.step(1 / 30, i === 89); return { kept: old.every((o, i) => q().banks[i].geometry === o), first, banks: q().banks.length, plan: q().plan.length, moved: Math.hypot(g.player.x - x, g.player.y - y) };
  });
  expect(r.kept).toBe(true); expect(r.first).toBe(true); expect(r.banks).toBe(r.plan); expect(r.moved).toBeLessThan(1);
});
test('armoured prey does not keep its shell towards you for ever', async ({ game, page }) => {
  await game.jump({ stage: 4, geo: { x: 40, y: 0 }, home: { level: 1, mates: 0, hp: 100 }, kin: [] }, 'meat');
  const r = await page.evaluate(() => {
    const G = __game, g = G.game; g.populate = () => {}; g.cells.filter(c => !c.player).forEach(c => g.vanish(c)); const P = g.player, S = P.r, c = g.addCell('veil', P.x + S * 4, P.y); let open = 0;
    for (let i = 0; i < 1800; i++) { const a = i / 30 * .9; P.x = c.x + Math.cos(a) * (P.r + c.r) * 1.6; P.y = c.y + Math.sin(a) * (P.r + c.r) * 1.6; P.hp = P.max; g.run.hunger = 90; c.hp = c.max; c.ai.state = 'flee'; c.ai.from = P; c.ai.hold = 1; G.step(1 / 30, false); const v = c.h + c.weak - Math.atan2(P.y - c.y, P.x - c.x); if (Math.abs(Math.atan2(Math.sin(v), Math.cos(v))) < .8) open += 1 / 30; }
    return { open, weak: c.weak };
  });
  expect(r.weak).not.toBeNull(); expect(r.open).toBeGreaterThan(3);
});
