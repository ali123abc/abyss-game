// How cells knock into each other: weight, bounce, spin, and what happens when hard parts meet.
// These are methods of Game, kept in a file of their own. The numbers to tune are at the top.
import { edge } from './cell.js';

const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), angle = a => Math.atan2(Math.sin(a), Math.cos(a));

export const BOUNCE = { clash: .9, shell: .65, mixed: .45, soft: .3, friend: 0 };   // how much of the speed comes back, by what touches what
const GRIT = { clash: .1, shell: .15, mixed: .25, soft: .35, friend: .05 };         // how much a glancing touch drags and so turns the other cell
export const TIP = .36;            // how far a spike stands out, in body radii
const SLACK = .3;                  // spikes this close to the line between two cells still meet
const POP = 4;                     // a clash springs the two apart this much faster than they met, in radii of the smaller one a second
const REEL = { time: .16, more: .3 }; // seconds off balance after a clash, and how many more for the lighter one
const HEAVY = .12;                 // how much weight each piece of shell adds
const SPIN = 4.5;                  // the fastest a knock can turn a cell, in radians a second
const REST = 1.2;                  // touches slower than this, in radii a second, do not bounce

/** The outline of a body as distances from its middle, one for each direction. */
const N = 48, STEP = Math.PI * 2 / N;
export function outline(look) {
  const pts = [], out = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, e = edge(look, a); pts.push({ q: Math.atan2(e.y, e.x), d: hyp(e.x, e.y), a }); } pts.sort((m, n) => m.q - n.q);
  for (let i = 0, k = 0; i < N; i++) {
    const q = -Math.PI + i * STEP; while (k < pts.length && pts[k].q < q) k++; const n = pts[k % pts.length], m = pts[(k + pts.length - 1) % pts.length], w = angle(n.q - m.q), f = w > 1e-6 ? clamp(angle(q - m.q) / w, 0, 1) : 0;
    out.push({ d: clamp(m.d + (n.d - m.d) * f, .55, 1.6), a: angle(m.a + angle(n.a - m.a) * f) });
  }
  return out;
}
const read = (shape, q) => { const t = ((q + Math.PI) / STEP % N + N) % N, i = Math.floor(t), f = t - i, m = shape[i % N], n = shape[(i + 1) % N]; return { d: m.d + (n.d - m.d) * f, a: angle(m.a + angle(n.a - m.a) * f), lean: Math.atan2((n.d - m.d) / STEP, m.d) }; };

export const mass = c => c.r * c.r * (1 + HEAVY * Math.min(5, c.armour?.filter(p => p.k === 'plate' && p.t <= 0).length || 0));

/** Two bodies meet at a point. (nx, ny) points from a to b; ra and rb are how far the point is from each middle, along (dx, dy).
 *  Changes their speed and spin, and returns how hard they met. */
export function knock(a, b, nx, ny, dx, dy, ra, rb, bounce, grit, pop = 0) {
  const ma = mass(a), mb = mass(b), Ia = .5 * ma * a.r * a.r, Ib = .5 * mb * b.r * b.r, ax = dx * ra, ay = dy * ra, bx = -dx * rb, by = -dy * rb, wa = a.spin || 0, wb = b.spin || 0;
  const vx = b.vx - wb * by - a.vx + wa * ay, vy = b.vy + wb * bx - a.vy - wa * ax, vn = vx * nx + vy * ny, hit = Math.max(0, -vn);
  const ka = ax * ny - ay * nx, kb = bx * ny - by * nx, K = 1 / ma + 1 / mb + ka * ka / Ia + kb * kb / Ib;
  const e = hit > REST * Math.min(a.r, b.r) ? bounce : 0, want = hit * e + pop; if (want - vn <= 0) return 0; const j = (want - vn) / K;
  const tx = -ny, ty = nx, vt = vx * tx + vy * ty, qa = ax * ty - ay * tx, qb = bx * ty - by * tx, jt = clamp(-vt / (1 / ma + 1 / mb + qa * qa / Ia + qb * qb / Ib), -j * grit, j * grit), px = nx * j + tx * jt, py = ny * j + ty * jt;
  a.vx -= px / ma; a.vy -= py / ma; b.vx += px / mb; b.vy += py / mb;
  a.spin = clamp(wa - (ax * py - ay * px) / Ia, -Math.max(SPIN, Math.abs(wa)), Math.max(SPIN, Math.abs(wa))); b.spin = clamp(wb + (bx * py - by * px) / Ib, -Math.max(SPIN, Math.abs(wb)), Math.max(SPIN, Math.abs(wb)));
  return hit;
}

export const physics = {
  shape(c) { return c.shape && c.shapeOf === c.look ? c.shape : (c.shapeOf = c.look, c.shape = outline(c.look)); },
  // how far the body reaches towards a side (an angle from where it faces)
  bodyReach(c, q) { return c.r * read(this.shape(c), q).d; },
  // parts are placed along the outline, so on a long body a side and a place on the outline are not the same angle
  place(c, q) { return read(this.shape(c), q).a; },
  // the spike on this side, if there is one. slack also counts spikes a little to either side
  spikeAt(c, q, slack = 0) { if (c.guard && c.ai.tired > 0) return null; const a = this.place(c, q); return c.armour.find(p => p.k === 'spike' && p.t <= 0 && Math.abs(angle(a - p.a)) < p.w + slack) || null; },
  // everything about how two cells face each other
  facing(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || .01, to = Math.atan2(dy, dx), qa = angle(to - a.h), qb = angle(to + Math.PI - b.h), friends = this.pals(a, b) || (a.key && a.key === b.key);
    const A = read(this.shape(a), qa), B = read(this.shape(b), qb), ra = a.r * A.d, rb = b.r * B.d; let sa = this.spikeAt(a, qa), sb = this.spikeAt(b, qb);
    if (sa && !sb) sb = this.spikeAt(b, qb, SLACK); else if (sb && !sa) sa = this.spikeAt(a, qa, SLACK); else if (!sa && !friends) { const m = this.spikeAt(a, qa, SLACK / 2), n = m && this.spikeAt(b, qb, SLACK / 2); if (n) { sa = m; sb = n; } }
    const clash = !friends && !!sa && !!sb, shellA = !sa && this.cover(a, qa)?.k === 'plate', shellB = !sb && this.cover(b, qb)?.k === 'plate';
    // spikes hold each other, and shell, at arm's length. They sink into anything soft
    const ta = sa && !friends ? a.r * TIP * (clash || shellB ? 1 : .3) : 0, tb = sb && !friends ? b.r * TIP * (clash || shellA ? 1 : .3) : 0;
    return { dx: dx / d, dy: dy / d, d, ra, rb, body: ra + rb, solid: ra + rb + Math.max(ta, tb) + Math.min(ta, tb) * .5, lean: [to - A.lean, to - B.lean], friends, clash, hard: (sa || shellA ? 1 : 0) + (sb || shellB ? 1 : 0), qa, qb };
  },
  collide() {
    const L = this.cells;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], far = (a.r + b.r) * 2; if (a.goliath || b.goliath || a.hang || b.hang) continue; if (Math.abs(b.x - a.x) > far || Math.abs(b.y - a.y) > far || a.ai.on === b || b.ai.on === a) continue;
      if (a.grip?.on === b || b.grip?.on === a) { const [p, q] = a.grip?.on === b ? [b, a] : [a, b], d = hyp(p.x - q.x, p.y - q.y) || .01; this.bite(p, q, d, q.x - p.x, q.y - p.y); if (L[i] !== a) { i--; break; } if (L[j] !== b) j--; continue; }   // jaws are holding these two together
      const F = this.facing(a, b); if (F.d > F.solid * 1.3) continue;
      if (!F.clash) { this.bite(a, b, F.d, b.x - a.x, b.y - a.y); if (L[j] !== b) { j--; continue; } this.bite(b, a, F.d, a.x - b.x, a.y - b.y); if (L[i] !== a) { i--; break; } if (a.grip || b.grip) continue; }
      if (F.d >= F.solid) continue; this.touch(a, b, F);
    }
  },
  touch(a, b, F) {
    const kind = F.friends ? 'friend' : F.clash ? 'clash' : F.hard > 1 ? 'shell' : F.hard ? 'mixed' : 'soft', small = Math.min(a.r, b.r);
    // the way they push apart: straight between the middles, turned a little by the slope of each outline
    let nx = F.dx + .5 * (Math.cos(F.lean[0]) + Math.cos(F.lean[1])), ny = F.dy + .5 * (Math.sin(F.lean[0]) + Math.sin(F.lean[1])); const m = hyp(nx, ny) || 1; nx /= m; ny /= m;
    const ma = mass(a), mb = mass(b), u = mb / (ma + mb), over = Math.max(0, F.body - F.d), q = over * (F.hard || F.friends ? 1 : .7) + Math.min(F.solid - Math.max(F.d, F.body), small * .07);   // spikes turning to face each other ease the two apart instead of jumping
    a.x -= F.dx * q * u; a.y -= F.dy * q * u; b.x += F.dx * q * (1 - u); b.y += F.dy * q * (1 - u);
    const fresh = F.clash && !(a.parry > this.time && b.parry > this.time), hit = knock(a, b, nx, ny, F.dx, F.dy, F.ra, F.rb, BOUNCE[kind], GRIT[kind], fresh ? POP * small : 0);
    if (hit > small * 1.5) { const s = clamp(hit / small * .55, 0, 5.5); a.model.dent(F.qa, s * (F.hard ? .7 : 1) * (.4 + u)); b.model.dent(F.qb, s * (F.hard ? .7 : 1) * (1.4 - u)); }
    if (F.friends) return; if (fresh) { this.parry(a, b, F, u); return; } if (F.clash) return;
    const force = clamp(.7 + hit / small * .07, .7, 1.3); this.sting(a, b, force); this.sting(b, a, force); this.ram(a, b, F.dx, F.dy); this.ram(b, a, -F.dx, -F.dy);
    if (hit > small * 4 && (a.player || b.player) && !(this.knockT > this.time)) { this.knockT = this.time + .4; this.emit('bump'); }
  },
  // spike against spike: nobody is hurt, both are thrown back and off balance for a moment
  parry(a, b, F, u) {
    const x = a.x + F.dx * (F.ra + (F.d - F.body) / 2), y = a.y + F.dy * (F.ra + (F.d - F.body) / 2), s = Math.min(a.r, b.r);
    for (const [c, share] of [[a, u], [b, 1 - u]]) {
      c.parry = this.time + .3; c.reel = REEL.time + REEL.more * share; c.touch = Math.max(c.touch, .3); c.cool = Math.max(c.cool, .3); if (c.dash > 0) c.dash = 0; c.model.kick(-3 * share - 1);
      if (!c.player) { const A = c.ai; if (A.lunge > 0 && c.charge) A.stun = 1.3; A.wind = A.lunge = 0; A.rest = Math.max(A.rest || 0, .9); }
      if (c.player) this.used(3, 'spike', 'horn');
    }
    this.world.burst(x, y, '#fff6c8', 14, s * 5, s * .13, .4); this.world.burst(x, y, '#ffffff', 6, s * 2.4, s * .2, .25); this.world.addRing(x, y, s * 1.1, '#fff3c0', .3); this.clash(a, b, 'spikes');
  },
  // pushes two cells apart by weight: the light one goes further. recoil is how much of its share the first one feels
  shove(a, b, nx, ny, v, recoil = 1) { const ma = mass(a), mb = mass(b), u = mb / (ma + mb); a.vx -= nx * v * u * recoil; a.vy -= ny * v * u * recoil; b.vx += nx * v * (1 - u); b.vy += ny * v * (1 - u); },
};
