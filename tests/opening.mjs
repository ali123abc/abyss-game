// Plays the start of the game by itself until it has a home, to see how long that takes and what goes wrong on the way. Run by hand:
// GAME=$PWD node tests/opening.mjs plant normal careful 6     (diet, challenge, careful or careless, how many games)
import { open } from './shot.mjs'; const [, , diet = 'plant', level = 'normal', skill = 'careful', games = 6] = process.argv;
const { b, p } = await open(900, 560); await p.evaluate(() => __game.stop());
for (let n = 0; n < games; n++) console.log(diet, level, skill, JSON.stringify(await p.evaluate(async ([diet, level, skill]) => {
  const { wayRound } = await import('./js/coral.js'), { SITES } = await import('./js/data.js'), G = __game, g = G.game, out = { home: 0, site: '', found: [], strong: 0, deaths: {}, roamers: 0, noticed: 0, lost: 0, gaveup: 0, uprooted: 0, light: 0, hidden: 0 }; let t = 0, dead = false, dir = Math.random() * 6.28, h = dir, rx = 0, ry = 0, den = null, turnT = 0;
  G.settings.level = level; G.play(G.newRun(diet)); const emit = g.emit; g.emit = (n, d) => { if (n === 'dead') { out.deaths[d] = (out.deaths[d] || 0) + 1; dead = true; } if (n === 'roamer') out.roamers++; if (n === 'noticed') out.noticed++; if (n === 'lost') out.lost++; if (n === 'gaveupchase') out.gaveup++; if (n === 'uprooted') out.uprooted++; if (n === 'light') out.light++; if (n === 'foundsite') out.found.push(`${d} ${Math.round(t)}`); };
  while (t < 1500 && g.homeless) {
    t += 1 / 30; const P = g.player; if (!out.strong && g.strong) out.strong = Math.round(t); if (g.hidden >= 1) out.hidden += 1 / 30;
    if (P && Math.round(t * 30) % 8 === 0) {
      let tx, ty, best = g.world.half * 1.1, T = null; for (const q of g.pellets) if (q.kind === 'plant' ? P.plant : P.meat) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < best) { best = d; T = q; } } if (P.power) for (const c of g.cells) if (c !== P && c.r < P.r * 1.05 && !c.spikes) { const d = Math.hypot(c.x - P.x, c.y - P.y) * 1.2; if (d < best) { best = d; T = c; } }
      const way = g.guide(), at = way && g.sitePos(way); if ((turnT -= 8 / 30) < 0) { turnT = 14; dir += (Math.random() - .5) * 1.4; } if (Math.hypot(g.run.geo.x, g.run.geo.y) > 62) dir = Math.atan2(-g.run.geo.y, -g.run.geo.x) + .6; tx = Math.cos(dir); ty = Math.sin(dir); if (at) { tx = at.x - P.x; ty = at.y - P.y; }
      if (T && (g.run.hunger < 75 || !g.strong || best < P.r * 5)) { tx = T.x - P.x; ty = T.y - P.y; } if (g.canSettle()) g.settle();
      if (g.rooting) { const H = g.homePos(), d = Math.hypot(P.x - H.x, P.y - H.y); if (d > g.ref * 7) { tx = H.x - P.x; ty = H.y - P.y; } else if (!T) { tx = -(P.y - H.y); ty = P.x - H.x; } }
      let thr = null, td = P.r * 5; for (const c of g.cells) if (c.ai.target === P && c.ai.state === 'hunt' && !c.roam) { const d = Math.hypot(c.x - P.x, c.y - P.y) - c.r - P.r; if (d < td) { td = d; thr = c; } } if (thr) { tx = P.x - thr.x; ty = P.y - thr.y; }
      const big = g.roamer, near = big && Math.hypot(big.x - P.x, big.y - P.y) - big.r; if (big && (big.ai.target === P || (skill === 'careful' && near < g.ref * 13))) { const D = [...g.dens].sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (skill === 'careful' && D && Math.hypot(D.x - P.x, D.y - P.y) < g.ref * 22) { tx = D.x - P.x; ty = D.y - P.y; if (Math.hypot(tx, ty) < D.r * .5) tx = ty = 0; } else { tx = P.x - big.x; ty = P.y - big.y; } }
      const m = Math.hypot(tx, ty); rx = m ? tx / m : 0; ry = m ? ty / m : 0;
    }
    if (P) { const a = wayRound(P, Math.atan2(ry, rx), g.solid), m = Math.hypot(rx, ry); g.input.x = Math.cos(a) * m; g.input.y = Math.sin(a) * m; } g.update(1 / 30); G.world.frame(1 / 30, g.anchor.x, g.anchor.y, g.viewHalf()); if (dead) { dead = false; g.revive(); }
  }
  g.emit = emit; out.home = Math.round(t); out.site = g.homeless ? '' : g.run.home.site; out.hidden = Math.round(out.hidden); out.dna = g.run.dna; out.growth = Math.round(g.run.growth); return out;
}, [diet, level, skill]))); await b.close(); process.exit();
