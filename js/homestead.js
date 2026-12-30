// Your home reef the way you have shaped it: draws it, and makes everything you built do its work.
// These are methods of Game, kept in a file of their own. What can be built, and all the numbers, are in shape.js; the shapes are in structures.js; the screen is shaper.js.
import { HOME, STAGE_R, HOSTILE, cellStats } from './data.js';
import { familyCell } from './family.js';
import { CORALS, KINDS, BUILDS, homePlan, bankAt, totals, refit, loadShape } from './shape.js';
import { coralPlan } from './coral.js';
import { Structure } from './structures.js';

const rand = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot;
const paler = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');

export const homestead = {
  get reefShape() { return this.run?.home.shape; },
  // what everything built adds up to. Worked out again only when something has changed
  get works() { const S = this.reefShape; if (this.worksOf !== S?.items || this.worksN !== S?.items.length) { this.worksOf = S?.items; this.worksN = S?.items.length; this.sum = totals(this.homeless ? null : S); } return this.sum; },
  // mates your buildings feed, less those that the anemones eat for
  builtFood(kind) { const T = this.works, P = cellStats(familyCell(this.run)); return (P.plant ? T.algae * this.tide('algae', null, kind) : 0) + (P.meat ? T.prey * this.tide('prey', null, kind) : 0) - T.eats; },

  /* ---------- drawing it ---------- */
  loadHome(save) { save.home.shape = loadShape(save.home.shape); if (save.home.level) refit(save.home.shape, save.home.level); },
  drawReef() {
    const H = this.run.home, S = H.shape, C = CORALS[S.coral], line = S.line || C.line, plain = line === '#ff9e85'; this.world.setReef(H.level, 'home', C.coral || undefined, line, plain ? undefined : [line, paler(line, .7)], S.form); this.arrange();
  },
  // puts every bank and building where it belongs. Things that were not there before rise from below
  arrange() {
    const W = this.world, q = W.reefs.home, H = this.run.home, S = H.shape; if (!q || this.homeless) return; const at = {}; for (const o of coralPlan(H.level, 'home')) at[o.k] = S.away.includes(o.k) ? null : bankAt(o, S.moved); W.placeBanks(q, at, homePlan(H.level, S));
    const old = this.stands || new Map(), coral = CORALS[S.coral].coral, tint = S.coral; this.stands = new Map(); q.s.clear();
    for (const o of S.items) { let m = old.get(o); if (m && m.tint !== tint) { m.dispose(); m = null; } if (!m) { m = new Structure(o, coral); m.tint = tint; m.up = old.size || this.time > 1 ? 0 : 1; m.hits = 0; m.t = 0; m.dull = 0; m.flash = 0; } else old.delete(o); m.place(); q.s.add(m.g); this.stands.set(o, m); }
    for (const m of old.values()) m.dispose(); this.weedsOff(); this.worksOf = null;
  },
  raze() { this.weedsAt = undefined; for (const m of this.stands?.values() || []) m.dispose(); this.stands = new Map(); this.weeds = null; this.worksOf = null; },
  // the reef has a new level: what no longer fits is put away
  regrown(was) { const H = this.run.home, n = refit(H.shape, H.level, was); this.drawReef(); if (n) this.emit('putaway', n); },
  // everything solid that you built, for gatherCoral
  solidBuilt(p, S) { return [...this.stands || []].filter(([o]) => BUILDS[o.t]?.solid).map(([o]) => ({ x: p.x + o.x * S, y: p.y + o.y * S, r: KINDS[o.t].r * S })); },
  animateHome(dt) { const n = this.world.time; for (const m of this.stands?.values() || []) { m.up = Math.min(1, m.up + dt * 1.6); m.flash = Math.max(0, m.flash - dt * 3); m.dull += ((m.blunt > this.time ? 1 : 0) - m.dull) * Math.min(1, dt * 5); m.update(n, 1 - Math.pow(1 - m.up, 3), m.dull, m.flash); } },

  /* ---------- the living plants in gardens and thickets ---------- */
  weedsOff() { for (const q of this.weeds?.plants || []) if (this.world.plants.includes(q)) this.uproot(q); if (this.weeds) this.weedsAt = this.time; this.weeds = null; },
  // algae has only grown back on them if you were away for a while
  weedsOn(h, S) {
    const ripe = this.time - (this.weedsAt ?? -99) > 45, up = this.weeds = { S, plants: [] }, add = (o, x, y, r, buds, z) => { const q = this.world.addPlant(h.x + (o.x + x) * S, h.y + (o.y + y) * S, r * S, true); q.bed = 'home'; q.buds = buds; q.m.position.z = -z * S; q.turn = q.m.rotation.z = (o.a || 0) + r; if (!ripe) q.s = 1; up.plants.push(q); return q; };
    for (const o of this.reefShape.items) { if (o.t === 'garden') { const q = add(o, 0, 0, 1.8, 6, .25); if (ripe) for (let i = 0; i < 4; i++) this.sprout(q); } if (o.t === 'thicket') { add(o, 0, 0, 3, 0, .5); add(o, .5, .4, 2.2, 0, .2); } }
  },

  /* ---------- every step ---------- */
  // whoever the thorns and stings are for
  intruder(c) { return !c.player && !c.kin && !c.helper && !c.goliath && c.hp > 0 && !(c.safe > 0) && (c.raider || c.prowl || (c.clan ? this.run.rivals[c.clan].mood <= HOSTILE : c.diet === 'meat' && (c.power || c.behave === 'leech' || c.loot))); },
  homestead(dt) {
    const h = this.homePos(), S = STAGE_R[this.stage], P = this.player, T = this.works, items = this.reefShape.items; if (!this.sees(h, this.homeR())) { if (this.weeds) this.weedsOff(); return; }
    if (this.surge) { this.weedsOff(); return; }   // while you grow up the reef is drawn at its old size, so its plants wait until it has spread out
    if (!this.weeds || this.weeds.S !== S) { this.weedsOff(); this.weedsOn(h, S); }
    for (const [o, m] of this.stands) {
      const D = BUILDS[o.t]; if (!D) { if (o.t === 'bubbles' && (m.t -= dt) <= 0) { m.t = rand(.2, .5); this.world.burst(h.x + o.x * S, h.y + o.y * S, '#e8fffb', 1, S * .7, S * .16, 2.2); } continue; }
      const x = h.x + o.x * S, y = h.y + o.y * S; m.t -= dt;
      if (o.t === 'net') { if (m.t <= 0) { m.t = rand(11, 17); if (this.pellets.filter(p => p.kind === 'meat' && hyp(p.x - x, p.y - y) < S * 2.5).length < 3) { const a = rand(0, 6.28), d = rand(.2, 1.1) * S; this.addPellet('meat', x + Math.cos(a) * d, y + Math.sin(a) * d, S * rand(.22, .3)); } } }
      else if (o.t === 'spring') {
        for (const c of this.cells) if ((c.player || c.kin) && c.hp > 0 && c.hp < c.max && hyp(c.x - x, c.y - y) < D.reach * S) c.hp = Math.min(c.max, c.hp + c.max * D.heal * dt);
        if (m.t <= 0) { m.t = .5; this.world.burst(x, y, '#ffe9b0', 2, S * .9, S * .14, 1.8); }
      } else if (o.t === 'thorns') {
        if (m.blunt > this.time) continue; for (const c of this.cells) if (hyp(c.x - x, c.y - y) < (D.r + D.reach) * S + c.r && !(c.pricked > this.time) && this.intruder(c)) { c.pricked = this.time + .7; m.flash = 1; this.wound(c, D.hurt * T.hurt, x, y); if (++m.hits >= D.hits) { m.hits = 0; m.blunt = this.time + D.blunt; break; } }
      } else if (o.t === 'anemone' && m.t <= 0) {
        let foe = null, bd = D.reach * S; for (const c of this.cells) { const d = hyp(c.x - x, c.y - y) - c.r; if (d < bd && this.intruder(c)) { bd = d; foe = c; } } m.t = foe ? D.every : .25;
        if (foe) { m.flash = 1; for (let i = 1; i < 6; i++) this.world.burst(x + (foe.x - x) * i / 6, y + (foe.y - y) * i / 6, '#fff27a', 2, S * .5, S * .16, .4); this.wound(foe, D.hurt * T.hurt, x, y); foe.ai.stun = Math.max(foe.ai.stun || 0, foe.steady ? .1 : .35); }
      }
    }
    if (P && this.atHome && !this.run.shapeTip && this.run.taught && !this.raid && !this.mate && (this.shapeT = (this.shapeT || 0) + dt) > 14) { this.run.shapeTip = true; this.emit('canshape'); }
  },
  // hurt by something you built. Thorns and stings wound the weak and the strong alike, and drive wild hunters off
  wound(c, k, x, y) { this.hurt(c, c.max * k, null); this.emit('stung', c); if (!c.raider && c.hp < c.max * .5) { c.visit = 0; c.ai.state = 'flee'; c.ai.from = { x, y }; c.ai.target = null; c.ai.hold = 2; } },
  homeLights() { const items = this.stands; if (!items?.size || this.homeless) return; const at = this.homePos(), W = this.world, D = W.dark; if (!this.sees(at, this.homeR())) return; const [hx, hy, S] = W.swelled(at.x, at.y, STAGE_R[this.stage]); for (const [o] of items) { const x = hx + o.x * S, y = hy + o.y * S; if (o.t === 'lantern') W.light(x, y, S * BUILDS.lantern.reach, '#ffd98a', .16 + .5 * D); if (o.t === 'bulbs') W.light(x, y, S * 2.6, '#7dffe0', .1 + .4 * D); if (o.t === 'spring') W.light(x, y, S * 3, '#ffb06a', .1 + .25 * D); if (o.t === 'clam') W.light(x, y, S * 1.3, '#ffffff', .12 + .2 * D); } },
  // where newborns keep to: a nursery if there is one, or else the heart of the reef
  cradle(c) { const N = this.reefShape.items.filter(o => o.t === 'nest'), h = this.homePos(), S = STAGE_R[this.stage]; if (!N.length) return h; const o = N[(c.kid || 0) % N.length]; return { x: h.x + o.x * S, y: h.y + o.y * S, r: S * 1.1 }; },

  canShape() { return !!this.player && !this.homeless && this.atHome && !this.mate && !this.raid?.here && !this.finale && !this.surge; },
  // where you come back must be open water, wherever you have put your coral
  landClear() { const P = this.player; if (!P || this.homeless) return; this.gatherCoral(); const o = this.open(P.x, P.y, P.r * 1.05); P.x = o.x; P.y = o.y; },
};
