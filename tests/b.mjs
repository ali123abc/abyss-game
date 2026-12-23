import { open, run } from './shot.mjs';
const { b, p } = await open(); const ev = (f, a) => p.evaluate(f, a), S = n => p.screenshot({ path: `/tmp/${n}.png` });
// live loop with real keyboard
await p.click('#new'); await p.click('#pick-plant'); await p.evaluate(() => __game.intro?.skip()); await p.keyboard.down('KeyD'); await p.waitForTimeout(2500); await p.keyboard.press('Space'); await p.waitForTimeout(200); await p.keyboard.up('KeyD');
console.log('keyboard', await ev(() => [__game.mode, __game.game.player.x.toFixed(2), __game.game.run.energy.toFixed(0)]));
await p.keyboard.press('Escape'); console.log('paused', await ev(() => __game.mode)); await p.waitForTimeout(500); await S('4pause'); await p.click('#resume');
await ev(() => __game.stop());
// grow through the real screen
for (let s = 0; s < 4; s++) { await ev(() => { const g = __game.game; g.run.growth = 999; g.player.safe = 99; g.eat({ kind: 'plant', x: g.player.x, y: g.player.y, r: .3 }); }); await run(p, 2); await p.waitForTimeout(900); console.log('mode', await ev(() => __game.mode), await p.$$eval('#cards strong', e => e.map(x => x.textContent))); if (s == 1) { await run(p, 1); await S('5choose'); } await p.click('#cards .card'); await run(p, 7, 'G.setPtr({x:900,y:300})'); if (s == 1) await S('6mid'); }
await p.waitForTimeout(500); await S('7giant');
// idle player: does the world kill it?
let t = await ev(() => { const G = __game, g = G.game; g.player.safe = 0; g.run.hunger = 100; let t = 0; G.setPtr(null); while (G.mode === 'play' && t < 400) { G.step(1 / 30, false); t += 1 / 30; } return [Math.round(t), G.mode, document.querySelector('#deadby').textContent]; }); console.log('idle', t);
await p.waitForTimeout(1200); await run(p, 1); await S('8dead'); if (t[1] === 'dead') await p.click('#again'); console.log('after', await ev(() => [__game.mode, __game.game.stage]));
await p.reload(); await p.waitForFunction('window.__game'); console.log('continue:', await p.textContent('#continue')); await p.click('#continue'); console.log(await ev(() => [__game.game.stage, __game.game.run.muts.join()])); await b.close();
process.exit();
