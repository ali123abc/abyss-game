import { open, run } from './shot.mjs'; const { b, p } = await open(1280, 760); await p.evaluate(() => { __game.stop(); __game.play({ ...__game.settledRun('meat'), stage: 1, dna: 300, taught: true }); const g = __game.game; g.player.safe = 99; g.level = { ...g.level, bite: 0 }; }); const S = n => p.screenshot({ path: `/tmp/t${n}.png` });
await run(p, 4); await p.waitForTimeout(300); await S(1); console.log(await p.evaluate(() => { const g = __game.game; return [g.atHome, g.cells.filter(c => c.kin).length, g.run.home]; }));
await p.keyboard.press('KeyG'); await run(p, 1.2); await S(2); console.log(await p.evaluate(() => [__game.game.run.home, __game.game.run.dna]));
// swallow
await p.evaluate(() => { const g = __game.game, P = g.player; g.populate = () => {}; for (const c of g.cells) if (!c.player && !c.kin) c.model.dispose(); g.cells = g.cells.filter(c => c.player); g.run.home.mates = 0; const c = g.addCell('dartling', P.x + Math.cos(P.h) * 2.3, P.y + Math.sin(P.h) * 2.3); c.r = .7; g.bite(P, c, 2.3, Math.cos(P.h) * 2.3, Math.sin(P.h) * 2.3); }); await run(p, .25); await S(3); await run(p, .8); await S(4);
// wounded giant
await p.evaluate(() => { const g = __game.game, P = g.player; const c = g.addCell('pufflet', P.x + 4.5, P.y + 1); c.r = 2.4; c.max = 200; c.hp = 70; c.age = 5; for (const a of [2.6, 3.6, 4.4]) c.model.mark(a - c.h, .34); const d = g.addCell('mote', P.x - 4, P.y + 2.5); d.r = 1.2; d.sick = 9; d.age = 5; }); await run(p, 1.6); await S(5);
await b.close(); process.exit();
