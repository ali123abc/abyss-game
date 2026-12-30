// Growing up, made to feel big. The camera holds close while you swell, a wave rolls out, and only then does the view open up, so that everything around you shrinks.
// These are methods of Game, kept in a file of their own. Only what you see is staged here: your stage, your strength and your save have already changed when it starts.
import { SPECIES, STAGE_R } from './data.js';
import { openSpot } from './coral.js';

const rand = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, part = (t, from, len) => Math.max(0, Math.min(1, (t - from) / len)), ease = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

// seconds: hold = before you swell, swell = swelling, back = when the camera starts to pull back, open = how long that takes. close = how near the camera comes first (1 is not at all)
export const SURGE = { hold: .5, swell: 1.3, back: 2.5, open: 2.8, close: .8, safe: 9 };
export const GENTLE = { hold: 0, swell: 2.6, back: .6, open: 3, close: 1, safe: 9 };   // for players who turned screen shake off
export const FULL = 1.2;   // a full growth bar makes you this much bigger than you were at the start of the stage
const VIEW = 7.6, NEAR = 1 / FULL;
/** Half the height of the view, for a growth stage and how full its growth bar is (0 to 1). After the first stage it opens up exactly as fast as you grow: you stay as big on the screen as you were when you grew up, and the water around you shrinks. */
export const viewFor = (stage, full) => STAGE_R[stage] * VIEW * (stage ? NEAR * mix(1, FULL, full) : 1);
/** The species you have just outgrown: bigger than you when the last stage began, clearly smaller than you now. Ones you have met come first, then hunters. */
export function outgrown(was, now, seen = [], zone) {
  const a = STAGE_R[was] * 1.05, b = STAGE_R[now] * .92, worth = k => (seen.includes(k) ? 2 : 0) + (SPECIES[k].diet === 'meat' ? 1 : 0);
  return Object.keys(SPECIES).filter(k => { const s = SPECIES[k]; return s.r > a && s.r < b && !s.behave && (!s.home || s.home[zone]); }).sort((p, q) => worth(q) - worth(p) || SPECIES[q].r - SPECIES[p].r)[0] || null;
}
// tiny cells for a growth stage: harmless ones that were nearer your size a stage or two ago
const SMALL = { from: .12, to: .4, group: 5, every: 9 };
export const smallFor = stage => Object.keys(SPECIES).filter(k => { const s = SPECIES[k], q = s.r / STAGE_R[stage]; return s.diet === 'plant' && !s.spikes && !s.behave && !s.home && q > SMALL.from && q < SMALL.to; });

export const growth = {
  /* ---------- the moment you grow up ---------- */
  startSurge(was) {
    const T = this.calm ? GENTLE : SURGE, yard = outgrown(was, this.stage, this.run.seen, this.zone); this.surge = { T, t: 0, was, r: STAGE_R[was] * FULL, half: viewFor(was, 1), yard }; this.player.safe = T.safe; this.swellMap(); this.gatherCoral(); this.passersby(was, yard);
  },
  // your size, and the size of the view, while it plays
  surgeR(to) { const q = this.surge; return mix(q.r, to, ease(part(q.t, q.T.hold, q.T.swell))); },
  surgeHalf(to) { const q = this.surge, T = q.T; return mix(q.half * mix(1, T.close, ease(part(q.t, 0, T.hold + T.swell))), to, ease(part(q.t, T.back, T.open))); },
  // the map is measured in your body lengths, so it grew when you did. Until the view opens up it is drawn at its old size, and then your home spreads out around you
  swellMap() { const q = this.surge, P = this.player; this.world.swell = q && P ? { x: P.x, y: P.y, k: mix(STAGE_R[q.was] / STAGE_R[this.stage], 1, ease(part(q.t, q.T.back, q.T.open))) } : null; },
  // your family is drawn growing along with you
  drawnAt(c) { return this.surge && this.player && !c.player && (c.kin || c.clan) ? Math.min(1, this.player.r / STAGE_R[this.stage]) : 1; },
  // familiar cells swim by to compare yourself with, as wild cells mostly keep out of your home
  passersby(was, yard) {
    const P = this.player, S = STAGE_R[was], tiny = Object.keys(SPECIES).filter(k => { const s = SPECIES[k], q = s.r / S; return s.diet === 'plant' && !s.behave && !s.home && !s.spikes && q > .3 && q < .95; }), a0 = rand(0, 6.28), list = [];
    if (yard) list.push([yard, a0, 5.4], [yard, a0 + 2.9, 6]); for (let i = 0; tiny.length && i < 5; i++) list.push([tiny[i % tiny.length], a0 + 1 + i * 1.2, rand(3.4, 5)]);
    for (const [k, a, d] of list) {
      const r = SPECIES[k].r, p = openSpot(P.x + Math.cos(a) * d * S * 1.15, P.y + Math.sin(a) * d * S * .85, r * 1.2, this.solid), c = this.addCell(k, p.x, p.y);
      Object.assign(c, { r, age: 1, food: .8, visit: this.time + 16, safe: 3 }); c.h = c.ai.dir = a + Math.PI / 2; Object.assign(c.ai, { hold: 2.5, tired: 16 });
    }
  },
  growUp(dt) {
    const q = this.surge, P = this.player; if (!q) return; if (!P) { this.surge = null; this.swellMap(); return; } const T = q.T, W = this.world, S = STAGE_R[this.stage]; q.t += dt;
    if (!q.waved && q.t >= T.hold) { q.waved = true; this.emit('surge'); P.model.kick(this.calm ? 3 : 9); if (!this.calm) { for (let i = 0; i < 3; i++) W.addRing(P.x, P.y, S * (3.5 + i * 2.2), i % 2 ? '#ff9fcb' : '#fff3c4', .8 + i * .35); W.burst(P.x, P.y, '#fff3c4', 26, S * 7, S * .1, 1.1); this.wave(S); } }
    if (!q.fled && q.t >= T.back + T.open * .6) { q.fled = true; for (const c of this.others(P.r)) Object.assign(c.ai, { state: 'flee', from: P, target: null, hold: 2 }); }   // the small ones have seen enough
    if (q.t >= T.back + T.open) { this.surge = null; this.emit('outgrown', q.yard && SPECIES[q.yard]); } this.swellMap();
  },
  others(r) { const P = this.player; return this.cells.filter(c => !c.player && !c.kin && !c.clan && !c.guard && c.r < r && hyp(c.x - P.x, c.y - P.y) < STAGE_R[this.stage] * 9); },
  wave(S) { const P = this.player; for (const c of this.others(S)) { const dx = c.x - P.x, dy = c.y - P.y, d = hyp(dx, dy) || 1, v = S * 3.2 * Math.max(.3, 1 - d / (S * 9)); c.vx += dx / d * v; c.vy += dy / d * v; c.model.kick(3); } },

  /* ---------- the rest of the stage ---------- */
  // now and then a shoal of tiny cells drifts by, and scatters when you come close
  shoals(dt) {
    const P = this.player; if (!P || !this.stage || this.homeless || this.hush || this.finale) return; const S = STAGE_R[this.stage], L = this.cells.filter(c => c.small);
    for (const c of L) if (hyp(c.x - P.x, c.y - P.y) < P.r * 3.2) { Object.assign(c.ai, { state: 'flee', from: P, target: null, hold: .7 }); }
    if ((this.shoalT = (this.shoalT ?? 3) - dt) > 0 || L.length > 2) return; this.shoalT = SMALL.every; const kinds = smallFor(this.stage), p = this.ring(); if (!kinds.length || this.landAt(p.x, p.y, 1.12)) return;
    const k = kinds[Math.floor(Math.random() * kinds.length)], dir = Math.atan2(P.y - p.y, P.x - p.x) + rand(-.4, .4);
    for (let i = 0; i < SMALL.group; i++) { const q = openSpot(p.x + rand(-1.3, 1.3) * S, p.y + rand(-1.3, 1.3) * S, SPECIES[k].r * 1.2, this.solid), c = this.addCell(k, q.x, q.y); c.small = true; c.school = 1; c.food = .5; c.ai.dir = c.h = dir; }
  },
};
