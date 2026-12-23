import { open } from './shot.mjs'; const { b, p } = await open(900, 560); await p.evaluate(() => __game.stop());
for (const [stage, wander] of [[0,0],[0,1],[1,1],[2,1],[3,1],[4,1]]) console.log(JSON.stringify(await p.evaluate(([stage, wander]) => { const G = __game, g = G.game, out = []; const old = g.emit;
  for (let k = 0; k < 6; k++) { G.play({ ...G.settledRun('plant'), stage }); let hits = 0, dead = 0, th = 0, t = 0, h = 0; g.emit = (n, d) => { if (n === 'hit') hits++; if (n === 'dead') dead = d; };
    while (t < 120 && !dead) { t += 1 / 30; g.run.hunger = 90; h += (Math.random() - .5) * .3; g.input.x = Math.cos(h) * wander; g.input.y = Math.sin(h) * wander; g.update(1 / 30); G.world.frame(1 / 30, g.anchor.x, g.anchor.y, g.viewHalf()); if (g.threats().length) th++; } out.push(`${Math.round(t)}s hits${hits} hunted${Math.round(th / 30)}s ${dead || 'alive'}`); }
  g.emit = old; return [stage, wander, ...out]; }, [stage, wander]))); await b.close(); process.exit();
