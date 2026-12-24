// Where the coral of a reef stands, and how things move round it.
// One plan is used both to draw the coral and to make it solid, so what you see is what you bump into.
// Everything here is measured in body lengths from the middle of the reef.
const hyp = Math.hypot;
export const HEART = 1.05;        // the heart in the middle is solid too
export const GAP = 3.3;           // the narrowest way through: a full-grown cell is 2.4 across
const COUNT = [3, 5, 8, 12, 17]; // how many outcrops a reef has at each level
const EDGE = [8.6, 11.9, 15.8, 20.2, 25]; // none of the coral reaches past this

const plans = {};
/** The outcrops of a reef: { k, level, lobes: [{ x, y, r }] }. A bigger reef keeps the coral it already had and adds more round it. */
export function coralPlan(level, id = 'home') {
  if (plans[id + level]) return plans[id + level];
  let s = 7; for (const ch of id) s = (s * 31 + ch.charCodeAt(0)) | 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [], all = [];
  const make = (a, d, r, l) => { // a bank of coral: a curving row of mounds, roughly following the edge of the reef
    let x = Math.cos(a) * d, y = Math.sin(a) * d, b = a + 1.571 + (rnd() - .5) * .9; const bend = (rnd() - .35) * .7, n = 3 + Math.floor(rnd() * 2.6), lobes = [];
    for (let i = 0, q = r * .62; i < n; i++) { lobes.push({ x, y, r: q }); const w = i === n - 2 ? r * .55 : r * (.8 + rnd() * .25), step = (q + w) * .68; b += bend; x += Math.cos(b) * step; y += Math.sin(b) * step; q = w; }
    const mx = lobes.reduce((t, l) => t + l.x, 0) / n - Math.cos(a) * d, my = lobes.reduce((t, l) => t + l.y, 0) / n - Math.sin(a) * d; for (const p of lobes) { p.x -= mx; p.y -= my; }
    return { k: out.length, level: l, lobes };
  };
  const room = o => { let g = 1e9; for (const p of o.lobes) { g = Math.min(g, hyp(p.x, p.y) - p.r - HEART); for (const l of all) { if (g < GAP) return g; g = Math.min(g, hyp(l.x - p.x, l.y - p.y) - l.r - p.r); } } return g; };
  const inside = (o, l) => o.lobes.every(p => hyp(p.x, p.y) + p.r < EDGE[l - 1]);
  for (let l = 1; l <= level; l++) while (out.length < COUNT[l - 1]) {
    let best = null, score = -1;
    for (let i = 0; i < 900; i++) {
      const o = l === 1 ? make(1.05 + out.length * 2.094 + (rnd() - .5) * .5, 6.4, 1.2 + rnd() * .35, l) : make(rnd() * 6.283, 5.8 + Math.sqrt(rnd()) * (EDGE[l - 1] - 7.4), 1.15 + rnd() * (.4 + l * .08), l);
      const g = room(o); if (g < GAP || !inside(o, l)) continue; const q = 1 / g; if (q > score) { score = q; best = o; }   // the closest fit that still leaves a way through
      if (l === 1) break;
    }
    if (!best) break; out.push(best); all.push(...best.lobes);
  }
  return plans[id + level] = out;
}

/** Push a round thing out of the coral. Returns the outcrop it touched, or null. `most` limits how far it moves at once, and `bounce` is how springy a hard knock is. */
export function pushOut(c, r, solids, most = 1e9, bounce = 0) {
  let hit = null;
  for (const s of solids) {
    const dx = c.x - s.x, dy = c.y - s.y, R = s.r + r; if (dx > R || dx < -R || dy > R || dy < -R) continue; const d = hyp(dx, dy); if (d >= R) continue;
    const nx = d > 1e-6 ? dx / d : 1, ny = d > 1e-6 ? dy / d : 0, q = Math.min(most, R - d); c.x += nx * q; c.y += ny * q; hit = s;
    const v = c.vx * nx + c.vy * ny; if (v < 0) { const b = bounce && -v > c.r * 3 ? 1 + bounce : 1; if (bounce && !(c.knock?.v > -v)) c.knock = { nx, ny, v: -v }; c.vx -= nx * v * b; c.vy -= ny * v * b; }   // slide along it, or bounce off if it was a hard knock
  }
  return hit;
}

/** The nearest open spot to a place, for anything about to appear there. */
export function openSpot(x, y, pad, solids) { const c = { x, y, vx: 0, vy: 0 }; for (let i = 0; i < 6 && pushOut(c, pad, solids.map(s => ({ ...s, r: s.full ?? s.r }))); i++); return { x: c.x, y: c.y }; }

/** The heading that leads round the coral instead of into it. `goal` is where the cell is going, if anywhere in particular. */
export function wayRound(c, to, solids, goal) {
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a)), far = Math.min(c.r * 5, goal ? hyp(goal.x - c.x, goal.y - c.y) : 1e9), shut = [];
  for (const s of solids) {   // the directions each nearby mound shuts off
    const dx = s.x - c.x, dy = s.y - c.y, d = hyp(dx, dy) || 1e-6, R = s.r + c.r * 1.12; if (d - s.r > far || (goal && hyp(goal.x - s.x, goal.y - s.y) < s.r + c.r * .9)) continue;
    shut.push({ a: Math.atan2(dy, dx), w: d <= R ? 1.6 : Math.asin(R / d) });
  }
  const free = a => shut.every(q => Math.abs(turn(a - q.a)) >= q.w - 1e-3); if (free(to)) { c.way = null; return to; }
  let best = to, score = 1e9;
  for (const q of shut) for (const k of [-1, 1]) { const a = q.a + k * (q.w + .01), n = Math.abs(turn(a - to)) + (c.way == null ? 0 : Math.abs(turn(a - c.way))); if (n < score && free(a)) { score = n; best = a; } }   // of the open directions, the nearest to where it wants to go, and it does not keep changing its mind
  return c.way = best;
}
