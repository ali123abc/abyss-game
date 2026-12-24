// Finding a first home. Four places could become one, each good at something and bad at something. You find them, choose one, and hold on while your coral takes root.
// Before that, run.home.at is simply the nearest of the four. Places and numbers are in SITES and START in data.js. These are methods of Game, kept in a file of their own.
import { HOME, SITES, SPECIES, START, STAGE_NEED, STAGE_R, ZONES, GROUND } from './data.js';

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;

export const homes = {
  // the place your home is in, once you have one. A home from before there was a choice has none
  get homeSite() { return this.homeless ? null : SITES[this.run?.home.site] || null; },
  homeBase() { return GROUND.home + (this.homeSite?.food || 0); },   // mates your home can feed in good times
  sitePos(id) { return this.mapPos(...SITES[id].at); },
  nearestSite(list = Object.keys(SITES)) { const G = this.run.geo; return list.map(id => [id, hyp(G.x - SITES[id].at[0], G.y - SITES[id].at[1])]).sort((a, b) => a[1] - b[1])[0]?.[0]; },
  // the kind of water you are in: near one of the four places it has a character of its own
  habitat() {
    const id = this.run && this.nearestSite(), D = SITES[id], G = this.run?.geo, on = D && hyp(G.x - D.at[0], G.y - D.at[1]) < START.around && this.zone === 'open'; const site = on ? D : null; if (site === this.site) return; this.site = site; this.world.setZone(this.localWater(ZONES[this.zone]));
  },
  localWater(Z) { const D = this.site; return D && Z === ZONES.open ? this.siteWater?.by === D ? this.siteWater : (this.siteWater = { ...Z, by: D, ...D.water, pal: D.pal }) : Z; },

  /* ---------- the search ---------- */
  get strong() { const R = this.run; return this.stage > 0 || R.growth >= STAGE_NEED[0] * START.strength; },   // big enough to hold a place of its own
  get travelled() { const R = this.run; return (R.found?.length || 0) >= START.compare || R.time > START.late; },   // has seen enough places to choose between them
  canSettle() { return this.homeless && !!this.prospect && !this.rooting && !!this.player && this.strong && this.travelled; },
  settle() { if (!this.homeless || !this.prospect || this.rooting) return false; if (!this.travelled || !this.strong) { this.emit(this.strong ? 'toosoon' : 'tooweak'); return false; } this.rooting = true; this.claim = .01; this.rival_ = false; this.emit('rooting', this.prospect); return true; },
  // where the arrow points: the light, or a place you have found once you are strong enough to settle
  guide() { const R = this.run; if (!this.homeless) return null; return R.lit && SITES[R.lit] ? R.lit : this.strong && this.travelled && R.found?.length ? this.nearestSite(R.found) : null; },
  journey(dt) {
    const R = this.run, W = this.world, P = this.player, S = STAGE_R[this.stage], id = this.nearestSite(); R.found = R.found || []; this.atHome = false;
    if (R.home.site !== id) { R.home.site = id; R.home.at = [...SITES[id].at]; this.claim = 0; this.rooting = false; W.setOldReef(0, SITES[id].old); }
    const h = this.homePos(), r = HOME.size[0] * S, seen = this.sees(h, r), was = this.claim, near = P ? hyp(P.x - h.x, P.y - h.y) : 1e9;
    if (P && near < r * 1.9 && !R.found.includes(id)) { R.found.push(id); R.search = 0; if (R.lit === id) R.lit = false; R.dna += START.dna; W.addRing(h.x, h.y, r, '#ffe9b0', 1.2); this.emit('foundsite', id); }
    // after a long search without finding anything new, a faint light shows the way to the nearest place you have not seen
    if (P) { R.search = (R.search || 0) + dt; const left = Object.keys(SITES).filter(k => !R.found.includes(k)); if (!R.lit && left.length && !this.rooting && R.eaten >= START.meals && R.search > (this.travelled ? START.lost * 2 : START.lost)) { R.lit = this.nearestSite(left); this.emit('light'); } }
    const close = near < r; this.prospect = close ? id : null;
    if (this.rooting) {
      this.claim = clamp(was + (close ? dt / START.hold : -dt / START.slip), 0, 1); const step = k => Math.floor(k * 5) / 5; if (step(this.claim) !== step(was)) { W.setOldReef(step(this.claim), SITES[id].old); if (this.claim > was) { W.addRing(h.x, h.y, r, '#ffe9b0', 1); this.emit('waking'); } }
      if (this.claim > .3 && !this.rival_ && close) { this.rival_ = true; this.challenge(h, r); }
      if (this.claim <= 0) { this.rooting = false; this.emit('uprooted'); }
    }
    W.placeReef('home', dt, h.x, h.y, S, r); W.reef.g.visible = seen;
    if (seen && (this.glowT -= dt) <= 0) { this.glowT = this.rooting && close ? .45 : 1.3; W.burst(h.x, h.y, '#ffe9b0', this.rooting && close ? 7 : 3, S * 3, S * .22, 2); }
    if (this.claim >= 1) this.settleHere(h);
  },
  // something else wants the place too
  challenge(h, r) {
    const S = STAGE_R[this.stage], a = rand(0, 6.283), D = SITES[this.prospect], keys = D.rival, n = Math.max(1, D.rivals + (this.level.roam > 1.3 ? -1 : 0)); let c;
    for (let i = 0; i < n; i++) { const key = keys[i % keys.length], q = this.open(h.x + Math.cos(a + i * .4) * r * 1.9, h.y + Math.sin(a + i * .4) * r * 1.9); c = this.addCell(key, q.x, q.y); const size = Math.min(1, S * 2.1 / c.r) * (S > 1.5 ? Math.max(1, S * .9 / c.r) : 1); if (size !== 1) { const k = Math.pow(size, 1.5); c.r *= size; c.max *= k; c.hp *= k; } c.food = .1; c.visit = this.time + START.hold; c.ai.dir = a + Math.PI; }
    this.emit('challenge', { name: SPECIES[c.key].name, n });
  },
};
