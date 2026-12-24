// Feeding beds: rooted, leafy places where algae grows thickly. Each has its own place on the map and its own size, and grazers and hunters gather there.
// These are methods of Game, kept in a file of their own. The numbers are in BED in data.js. Positions are in body lengths, like everything on the big map.
import { BED, RIVALS, GROUNDS, SHORE, SPECIES, STAGE_R, zoneAt } from './data.js';
import { shelters, ROCKS } from './cover.js';

const rand = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot;
const dice = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };   // the same answer every time, so beds stay where they are

// every bed on the map: { id, x, y, size (its radius), rich (0 to 1) }
export const BEDS = (() => {
  const L = BED.fixed.map(([x, y, size], i) => ({ id: 'f' + i, x, y, size })), near = (x, y, at, d) => hyp(x - at[0], y - at[1]) < d;
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const x = (i + .5 + (dice(i, j, 1) - .5) * .6) * BED.apart, y = (j + .5 + (dice(i, j, 2) - .5) * .6) * BED.apart; if (dice(i, j, 3) > BED.chance[zoneAt(x, y)] || hyp(x, y) < 40) continue;
    if ([...Object.values(RIVALS), ...Object.values(GROUNDS)].some(o => near(x, y, o.at, 26)) || near(x, y, SHORE.at, 34) || BED.bare.some(([a, b, d]) => near(x, y, [a, b], d)) || BED.fixed.some(f => near(x, y, f, 24)) || shelters.some(s => near(x, y, [s.x, s.y], ROCKS + BED.size[1]))) continue;
    L.push({ id: `${i},${j}`, x, y, size: BED.size[0] + dice(i, j, 4) * (BED.size[1] - BED.size[0]) });
  }
  for (const b of L) b.rich = Math.max(0, Math.min(1, (b.size - BED.size[0]) / (BED.size[1] - BED.size[0]))); return L;
})();

export const feeding = {
  // beds within a distance of a place on the map, nearest first
  bedsNear(x, y, within = 60) { return BEDS.map(b => ({ ...b, d: hyp(b.x - x, b.y - y) })).filter(b => b.d < within && !this.bedLost(b)).sort((a, b) => a.d - b.d); },
  // your territory has grown over it
  bedLost(b) { if (this.homeless) return false; const S = STAGE_R[this.stage], h = this.homePos(), p = this.bedPos(b); return hyp(p.x - h.x, p.y - h.y) < this.homeR() + b.size * S; },
  bedPos(b) { const S = STAGE_R[this.stage], G = this.run.geo; return { x: this.last.x + (b.x - G.x) * S, y: this.last.y + (b.y - G.y) * S }; },

  /* ---------- every step ---------- */
  beds(dt) {
    this.bedT = (this.bedT || 0) - dt; if (this.bedT > 0) return; this.bedT = .3; const W = this.world, S = STAGE_R[this.stage], near = (p, k, r) => Math.abs(p.x - W.focus.x) < W.halfW * k + r && Math.abs(p.y - W.focus.y) < W.half * k + r;
    for (const b of BEDS) {
      const p = this.bedPos(b), up = this.growing.get(b.id), r = b.size * S, seen = near(p, up ? 1.9 : 1.5, r) && !this.bedLost(b);
      if (up && (!seen || up.S !== S)) { this.clearBed(b.id); if (!seen) continue; } if (seen && !this.growing.has(b.id)) this.growBed(b, p, S);
      if (seen) this.haunt(b, p, r); if (seen && !this.run.bedTold && !this.finale && near(p, .7, 0)) { this.run.bedTold = true; this.emit('bed', b); }
    }
  },
  growBed(b, p, S) {
    const W = this.world, up = { S, plants: [], roots: W.addRoots(p.x, p.y, b.size * S) }, was = this.grazed.get(b.id), n = Math.round(BED.plants[0] + b.rich * (BED.plants[1] - BED.plants[0])); this.growing.set(b.id, up);
    const full = n * BED.buds, have = was ? Math.min(full, was.n + Math.floor((this.time - was.t) / BED.regrow * n)) : full;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + b.x, d = i ? Math.sqrt(i / n) * b.size * .85 * S : 0, q = W.addPlant(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, S * (1.5 + dice(b.x, i, 5) * .9), true); q.bed = b.id; q.buds = BED.buds; up.plants.push(q);
      for (let k = Math.floor(have * i / n); k < Math.floor(have * (i + 1) / n); k++) this.sprout(q);
    }
  },
  clearBed(id) {
    const up = this.growing.get(id); if (!up) return; this.growing.delete(id); this.grazed.set(id, { n: this.pellets.filter(p => p.on?.bed === id).length, t: this.time }); for (const q of up.plants) if (this.world.plants.includes(q)) this.uproot(q); this.world.removeRoots(up.roots);
  },
  uproot(q) { this.pellets = this.pellets.filter(p => p.on !== q); this.world.removePlant(q); },

  /* ---------- algae on leaves ---------- */
  // a new bunch on a leaf that has none
  sprout(q) {
    const used = new Set(this.pellets.filter(p => p.on === q).map(p => p.leaf)); if (used.size >= (q.buds || 0)) return; const free = this.world.tips.map((_, i) => i).filter(i => !used.has(i)); if (!free.length) return;
    const leaf = free[Math.floor(Math.random() * free.length)], at = this.world.leafAt(q, leaf); if (this.addPellet('plant', at.x, at.y, STAGE_R[this.stage] * rand(.24, .34))) Object.assign(this.pellets.at(-1), { on: q, leaf, z: at.z });
  },
  // bunches sway with their leaf until something pulls them off
  leaves(dt) {
    for (const q of this.world.plants) if ((q.t -= dt) <= 0) { q.t = q.bed ? BED.regrow * rand(.7, 1.3) : rand(9, 16); this.sprout(q); }
    for (const p of this.pellets) if (p.on) { const at = this.world.leafAt(p.on, p.leaf); p.x = at.x; p.y = at.y; p.z = at.z; p.vx = p.vy = 0; } else if (p.z) p.z = Math.abs(p.z) < .01 ? 0 : p.z * Math.exp(-dt * 6);
  },

  /* ---------- what lurks there ---------- */
  // big beds always have a hunter or two circling them, small ones sometimes. Beat them and the bed is quiet for a while
  haunt(b, p, r) {
    const S = STAGE_R[this.stage], L = this.cells.filter(c => c.lair === b.id), up = this.growing.get(b.id); for (const c of L) c.den = { x: p.x, y: p.y, r };
    if (up.haunted || this.time < 20 || (this.quiet.get(b.id) || 0) > this.time) return; up.haunted = true; const want = Math.min(3, Math.round(this.level.lurk * (.35 + b.rich * .9) + dice(b.x, b.y, 6) * .6 - .2)), zone = zoneAt(b.x, b.y);
    const kinds = Object.keys(SPECIES).filter(k => { const s = SPECIES[k], q = s.r / S; return s.diet === 'meat' && s.power && (!s.behave || s.behave === 'ambush') && (!s.home || s.home[zone]) && q > 1.05 && q < 1.75; }); if (!kinds.length) return;
    for (let i = L.length; i < want; i++) {
      const k = kinds[Math.floor(Math.random() * kinds.length)], h = SPECIES[k].r, a = Math.atan2(p.y - this.anchor.y, p.x - this.anchor.x) + rand(-.8, .8), c = this.addCell(k, p.x + Math.cos(a) * r * .8, p.y + Math.sin(a) * r * .8); c.lair = b.id; c.den = { x: p.x, y: p.y, r }; c.food = rand(.35, .6); c.ai.dir = a + 1.57;
    }
  },
  // circles its bed when it has nothing to chase, and does not follow you far from it. Returns true while it is on its way back from too far out
  lurk(c, dt) {
    const A = c.ai, D = c.den, dx = c.x - D.x, dy = c.y - D.y, d = hyp(dx, dy); if (d > D.r * BED.leash) c.back = true; else if (d < D.r * 1.2) c.back = false;
    if (c.back && A.state !== 'flee' && A.state !== 'wander') { A.state = 'wander'; A.target = null; A.chase = 0; A.lunge = A.wind = 0; A.tired = rand(3, 5); }
    if (A.state === 'wander' && !A.leave) { const a = Math.atan2(dy, dx), out = d / (D.r * .9) - 1; A.dir = a + Math.PI / 2 + Math.max(-1.3, Math.min(1.5, out * 1.6)); } c.food = Math.min(c.food, .6); return A.state === 'wander' && !A.leave && d > D.r * 1.5;
  },
};
