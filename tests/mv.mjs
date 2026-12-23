import { open, run } from './shot.mjs'; const { b, p } = await open(1100, 640); await p.evaluate(() => { const G = __game, g = G.game; G.stop(); G.play({ ...G.settledRun('plant'), stage: 1, taught: true, geo: { x: 45, y: 0 } }); g.populate = () => {}; for (const c of g.cells) if (!c.player) c.model.dispose(); g.cells = [g.player]; g.player.safe = 99; });
await run(p, .5, 'G.setPtr({x:1000,y:320})'); await run(p, .5, 'G.setPtr({x:1000,y:320})');
for (let i = 0; i < 6; i++) { await run(p, .2, 'G.setPtr({x:560,y:60})'); await p.screenshot({ path: `/tmp/v${i}.png`, clip: { x: 330, y: 120, width: 440, height: 400 } }); }
// a line of species, all turning
await p.evaluate(() => { const g = __game.game; window.kinds = Object.keys(g.constructor.SPECIES || {}); });
await p.mouse.move(500, 300); const z = []; for (const d of [600, -600]) { for (let i = 0; i < 6; i++) await p.mouse.wheel(0, d); await p.waitForTimeout(100); await run(p, 2, 'G.setPtr(null)'); z.push(await p.evaluate(() => [__game.game.zoom.toFixed(2), __game.world.half.toFixed(1)])); await p.screenshot({ path: `/tmp/z${z.length}.png` }); }
await p.keyboard.press('Minus'); z.push(await p.evaluate(() => __game.game.zoom.toFixed(2))); console.log(JSON.stringify(z)); await b.close(); process.exit();
