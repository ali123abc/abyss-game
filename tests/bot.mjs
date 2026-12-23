import { open } from './shot.mjs';
const { b, p } = await open(900, 560); await p.evaluate(() => __game.stop());
for (const diet of ['plant', 'meat', 'meat', 'plant']) {
  const r = await p.evaluate(diet => { const G = __game, g = G.game, log = []; let t = 0, t0 = 0, dl = 0, minHunger = 100, worst = 0; const killers = {};
    G.play(G.settledRun(diet)); const emit = g.emit; g.emit = (n, d) => { if (n === 'grow') { g._grow = 1; } else if (n === 'dead') { killers[d] = (killers[d] || 0) + 1; dl++; g._dead = 1; } else if (n === 'win') g._win = 1; };
    g._win = 0; let h = 0; const c0 = performance.now(); let steps = 0;
    while (t < 2400 && !g._win) { t += 1 / 30; steps++; const P = g.player;
      if (P) { let tx = 0, ty = 0, best = 1e9, T = null; const V = G.world.half;
        for (const q of g.pellets) if (q.kind === diet || P.omni) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < best && d < V * 1.5) { best = d; T = q; } }
        if (diet === 'meat') for (const c of g.cells) if (c !== P && c.r < P.r * 1.05 && !c.spikes) { const d = Math.hypot(c.x - P.x, c.y - P.y) * 1.3; if (d < best) { best = d; T = c; } }
        if (T) { tx = T.x - P.x; ty = T.y - P.y; } else { tx = Math.cos(h += .01); ty = Math.sin(h); }
        let thr = null, td = P.r * 4; for (const c of g.cells) if (c !== P && ((c.power && c.r > P.r * .9 && c.ai.target === P) || c.spikes)) { const d = Math.hypot(c.x - P.x, c.y - P.y) - c.r - P.r, k = c.spikes ? P.r * .5 : td; if (d < k) { td = d; thr = c; } }
        if (thr) { tx = P.x - thr.x + tx * .1; ty = P.y - thr.y + ty * .1; if (td < P.r * 1.2 && Math.random() < .03) g.input.dash = true; }
        const m = Math.hypot(tx, ty) || 1; g.input.x = tx / m; g.input.y = ty / m; minHunger = Math.min(minHunger, g.run.hunger); }
      const s0 = performance.now(); g.update(1 / 30); G.world.frame(1 / 30, g.anchor.x, g.anchor.y, g.viewHalf()); worst = Math.max(worst, performance.now() - s0);
      if (g._dead) { g._dead = 0; g.revive(); } if (g._grow) { g._grow = 0; log.push(`stage${g.stage} ${Math.round(t - t0)}s deaths${dl} minfood${Math.round(minHunger)}`); t0 = t; dl = 0; minHunger = 100; g.evolve(g.choices()[0]); } }
    log.push(`end stage${g.stage} ${Math.round(t - t0)}s deaths${dl} win${g._win}`); g.emit = emit; return { diet, log, killers, kills: g.run.kills, dna: g.run.dna, seen: g.run.seen.length, muts: g.run.muts, ms: ((performance.now() - c0) / steps).toFixed(2), worst: worst.toFixed(1), n: g.cells.length, nan: g.cells.some(c => !isFinite(c.x + c.hp)) }; }, diet); console.log(JSON.stringify(r)); }
await b.close(); process.exit();
