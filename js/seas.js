// The changing seas: when the water changes, what that does to the food and the wild cells, and how a hungry family shrinks and recovers.
// These are methods of Game, kept in a file of their own. The changes themselves and all numbers are in SEA and SEAS in data.js.
import { SEA, SEAS, GROUND, GROUNDS, ZONES, STAGE_R, cellStats } from './data.js';
import { relative, familyCell } from './family.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;

// before you have a home the ocean is colder and darker. The colour comes back when you settle
const ALONE = { pal: ['#4f9fae', '#125874', '#04203a'], k: .5, dark: .3 };

export const seas = {
  // the change that is happening now, if there is one, and the one that is coming or happening
  get sea() { const q = this.run?.sea; return q?.phase === 'on' ? q.kind : null; },
  get seaSoon() { const q = this.run?.sea; return q && q.phase !== 'calm' ? q.kind : null; },
  // how well a design copes with a change, from 0 to 1
  suited(kind, cell = this.run.cell) {
    const warm = this.held(SEAS[kind].warm), f = this.fit?.get(cell); if (f && f.kind === kind && f.warm === warm) return f.v;
    const v = clamp(SEAS[kind].suits(cellStats(cell), cell) + (warm ? .5 : 0), 0, 1); (this.fit ||= new WeakMap()).set(cell, { kind, warm, v }); return v;
  },
  // how much of the usual food a place gives your family during a change. id is a feeding ground, or nothing for home
  tide(what, id, kind) {
    if (!kind) return 1; const D = SEAS[kind]; let k = D[what][id ? GROUNDS[id].zone : 'open'] ?? 1; if (id && D.worst === id) k *= .5; return k < 1 ? 1 - (1 - k) * (1 - .5 * this.suited(kind, familyCell(this.run))) : k;
  },
  // a region as it is now: the usual one, or what the change has made of it. Everything wild follows from this
  water(zone) {
    const Z = zone === this.zone ? this.localWater(ZONES[zone]) : ZONES[zone], D = SEAS[this.sea]; if (!D) return Z; if (this.wet?.of === Z && this.wet.by === D) return this.wet;
    return this.wet = { ...Z, of: Z, by: D, greens: Z.greens * (D.algae[zone] ?? 1), meat: Z.meat * (D.prey[zone] ?? 1), hunters: Z.hunters * (D.hunters || 1), dark: Math.max(Z.dark, D.dark || 0), dna: Z.dna * (zone === 'deep' ? 1 : D.dna || 1) };
  },
  // the water takes on the colour of the change: a hint of it while it is coming
  paintSea(now) { if (this.homeless) { this.world.setSea(ALONE, now); return; } const q = this.run?.sea, D = SEAS[this.seaSoon]; this.world.setSea(D && { pal: D.pal, k: D.tint * (q.phase === 'on' ? 1 : .4), dark: q.phase === 'on' ? D.dark || 0 : 0 }, now); },

  /* ---------- every step ---------- */
  seas(dt) {
    const R = this.run, q = R.sea; if (this.homeless || this.finale || R.won) { if (R.won && q.phase !== 'calm') { q.phase = 'calm'; q.kind = null; this.paintSea(); } return; }
    if (!q.begun) { if (this.stage < SEA.from && !Object.keys(GROUNDS).some(id => this.held(id))) return; q.begun = true; q.t = SEA.first; }
    // with everything else done, the last change you need does not keep you waiting
    if (q.phase === 'calm' && q.lived < SEA.finish && this.stage === 4 && this.full && this.reach() >= GROUND.finish) q.t = Math.min(q.t, 15);
    const was = q.t; q.t -= dt; if (q.phase === 'on') { this.hunger(dt); if (was > SEA.last / 2 && q.t <= SEA.last / 2) this.giveUp(); } if (q.phase === 'calm' && q.lost > 0) { if (R.home.mates >= this.mateCap()) q.lost = 0; else this.bornT = Math.min(this.bornT, SEA.back); }
    if (q.t > 0) return;
    if (q.phase === 'calm') { if (this.raid) return; const all = Object.keys(SEAS).filter(k => k !== q.last), fresh = all.filter(k => !q.met.includes(k)), L = fresh.length ? fresh : all; q.kind = L[Math.floor(Math.random() * L.length)]; q.phase = 'warn'; q.t = SEA.warn; this.paintSea(); this.emit('seasoon', q.kind); }
    else if (q.phase === 'warn') { q.phase = 'on'; q.t = SEA.last; q.wait = SEA.patience; q.told = false; q.lost = 0; if (!q.met.includes(q.kind)) q.met.push(q.kind); this.paintSea(); this.world.shake = Math.max(this.world.shake, .4); this.emit('seahere', q.kind); }
    else { const kind = q.kind; q.phase = 'calm'; q.last = kind; q.kind = null; q.t = SEA.calm; q.lived++; this.paintSea(); this.emit('seaover', { kind, lost: q.lost, lived: q.lived }); if (this.stage === 4 && this.full) this.checkCall(); }
  },
  // with too little food, mates wait for a while and then leave one by one, until there is enough for those who stay
  hunger(dt) {
    const R = this.run, q = R.sea, H = R.home, enough = Math.max(SEA.floor, this.food()); if (H.mates <= enough) { q.wait = Math.max(q.wait, SEA.leave); return; }
    if (!q.told) { q.told = true; this.emit('starving', { food: enough, mates: H.mates }); }
    if (this.mate || (q.wait -= dt) > 0) return; q.wait = SEA.leave; const k = this.leastSuited(q.kind); if (k) this.moveAway(k);
  },
  // newborns copy the mates that are still here, so whoever stays shapes the family. Mates that are with you are the last to go
  leastSuited(kind) { const grown = this.syncKin().filter(k => !k.up), home = grown.filter(k => !this.cells.some(c => c.kid === k.id && c.follow)); let worst = null, low = 1e9; for (const k of home.length ? home : grown) { const cell = relative(this.run, k.gene), v = SEAS[kind].suits(cellStats(cell), cell); if (v < low) { low = v; worst = k; } } return worst; },
  moveAway(k) {
    const R = this.run; R.kin.splice(R.kin.indexOf(k), 1); R.home.mates--; R.sea.lost++; this.bornT = Math.max(this.bornT, SEA.back); const c = this.cells.find(c => c.kid === k.id), seen = !!c;
    if (c) { c.kid = null; c.follow = false; c.post = 'away'; c.away = this.time + 14; c.ai.t = 0; } this.emit('moved', { gene: k.gene, seen, kind: R.sea.kind });
  },
  // a mate that has left swims out of sight
  awayThink(c) {
    const h = this.homePos(), a = Math.atan2(c.y - h.y, c.x - h.x), S = STAGE_R[this.stage], R = this.homeR(); if (this.time > c.away || !this.sees(c, 0) || hyp(c.x - h.x, c.y - h.y) > R * 2.2) { this.vanish(c); return true; }
    c.ai.t = .4; c.ai.target = null; c.ai.state = 'follow'; c.ai.goal = { x: c.x + Math.cos(a) * S * 8, y: c.y + Math.sin(a) * S * 8 }; return true;
  },
};
