// An automatic player swims around by itself in every zone, at every size, looking for anything that breaks.
import { test, expect } from './game.js';

for (const diet of ['plant', 'meat']) test(`eight minutes of play as a ${diet} eater without anything breaking`, async ({ game, page }) => {
  await game.jump({}, diet);
  const seen = await page.evaluate(async diet => {
    const { STAGE_R, HOME } = await import(new URL('js/data.js', location.href)), G = __game, g = G.game, out = { zones: [], bad: [], deaths: 0, eaten: 0, most: 0 }, bad = t => { if (!out.bad.includes(t)) out.bad.push(t); };
    const places = [[3, 0], [0, 110], [-110, 0], [0, -110], [110, 0]];
    for (let n = 0; n < 10; n++) {
      const stage = n % 5, [x, y] = places[(n + Math.floor(n / 5)) % 5]; G.play({ ...G.settledRun(diet), taught: true, stage, geo: { x, y }, home: { level: Math.min(5, stage + 1), mates: HOME.mates[stage], hp: 100 } });
      for (let i = 0; i < 48 * 30; i++) {
        const P = g.player; if (P && i % 10 === 0) { // head for the nearest thing it can eat
          let best = 1e9, T = null; for (const q of g.pellets) if (q.kind === 'plant' ? P.plant : P.meat) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < best) { best = d; T = q; } } if (P.power) for (const c of g.cells) if (c !== P && !c.kin && c.r < P.r) { const d = Math.hypot(c.x - P.x, c.y - P.y); if (d < best) { best = d; T = c; } }
          const a = T ? Math.atan2(T.y - P.y, T.x - P.x) : i / 200; window.goal = { x: Math.cos(a), y: Math.sin(a) }; if (i % 90 === 0) g.input.dash = true;
        }
        if (window.goal) { const w = G.world.toScreen(g.anchor.x + goal.x * g.ref * 6, g.anchor.y + goal.y * g.ref * 6); G.setPtr(w); } G.step(1 / 30, i % 480 === 479);
        if (!out.zones.includes(g.zone)) out.zones.push(g.zone);
        if (G.mode === 'dead') { out.deaths++; g.revive(); document.querySelector('#again').click(); } else if (G.mode !== 'play') bad('unexpected screen: ' + G.mode);
        for (const c of g.cells) if (!Number.isFinite(c.x + c.y + c.hp + c.r)) bad('a cell has a broken position or health: ' + (c.key || 'player'));
        for (const k of ['dna', 'hunger', 'energy', 'growth']) if (!Number.isFinite(g.run[k]) || g.run[k] < 0) bad(`${k} went wrong: ${g.run[k]}`); out.most = Math.max(out.most, g.cells.length);
      }
      out.eaten += g.run.eaten;
    }
    return out;
  }, diet);
  console.log(diet, JSON.stringify(seen)); expect(seen.bad).toEqual([]); expect(seen.eaten).toBeGreaterThan(20); expect(seen.zones.length, 'visits all five zones').toBe(5); expect(seen.most, 'the water does not fill up without limit').toBeLessThan(90);
});
