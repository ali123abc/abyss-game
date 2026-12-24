// Before you have a home, giant hunters cross the ocean. You see one coming and choose: hide, flee, or risk going on.
// It notices you more easily when you are close, in front of it, or swimming hard, and not at all while you are hidden. Numbers are in ROAM in data.js.
// These are methods of Game, kept in a file of their own.
import { ROAM, SPECIES, STAGE_R } from './data.js';

const rand = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), weight = r => Math.pow(r, 1.5);

export const roamers = {
  get roamer() { return this.cells.find(c => c.roam); },
  roaming(dt) {
    const c = this.roamer, P = this.player; if (!this.homeless) { if (c) { c.roam = null; c.gone = 1; this.vanish(c); } return; }
    if (c || !P || this.rooting || this.run.time < ROAM.first) return;   // what comes for your reef is enough on its own
    this.roamT = (this.roamT ?? 0) - dt * (this.site?.roam || 1); if (this.roamT > 0) return; this.roamT = rand(...ROAM.gap) * this.level.roam; this.addRoamer();
  },
  addRoamer() {
    const S = STAGE_R[this.stage], W = this.world, P = this.player, a = rand(0, 6.283), kinds = ROAM.kinds, key = kinds[Math.floor(Math.random() * kinds.length)], r = S * rand(...ROAM.size), far = hyp(W.halfW, W.half) + r * 1.5;
    const c = this.addCell(key, P.x + Math.cos(a) * far, P.y + Math.sin(a) * far), k = Math.pow(r / P.r, .25);
    Object.assign(c, { r, max: 10 * weight(r) * SPECIES[key].tough, roam: { pass: ROAM.passes, wary: 0, seek: 0 }, speed: P.speed * ROAM.speed / k, food: .5, school: 0, turn: 2.6 }); c.hp = c.max; this.passBy(c); c.h = Math.atan2(c.ai.goal.y - c.y, c.ai.goal.x - c.x); this.emit('roamer', c); return c;
  },
  // the next place it swims to: past you rather than at you, and then away for good
  passBy(c) {
    const P = this.player, S = STAGE_R[this.stage], q = c.roam, a = Math.atan2(P.y - c.y, P.x - c.x), side = Math.random() < .5 ? 1 : -1; if (q.pass-- <= 0) { q.going = true; c.ai.goal = { x: c.x - Math.cos(a) * S * 80, y: c.y - Math.sin(a) * S * 80 }; return; }
    const d = hyp(P.x - c.x, P.y - c.y) + S * 10, off = side * rand(...ROAM.miss) * S; c.ai.goal = { x: c.x + Math.cos(a) * d - Math.sin(a) * off, y: c.y + Math.sin(a) * d + Math.cos(a) * off };
  },
  // how strongly it notices you just now, from 0
  notices(c) {
    const P = this.player; if (!P || P.safe > 0 || this.hidden > .5) return 0; const S = STAGE_R[this.stage], d = hyp(P.x - c.x, P.y - c.y) - c.r, ahead = Math.cos(Math.atan2(P.y - c.y, P.x - c.x) - c.h), reach = S * ROAM.sight * (ahead > .2 ? 1 : .5) * (P.effort < .3 ? .6 : 1);
    return clamp(1.25 - d / reach, 0, 1);
  },
  roamThink(c) {
    const q = c.roam, A = c.ai, P = this.player, S = STAGE_R[this.stage], step = .2; A.t = step; c.food = .5; A.hold = 0; if (!P) { A.state = 'wander'; A.target = null; return true; }
    if (A.state === 'hunt' && A.target === P) {
      if (this.loses(c)) { A.target = null; A.state = 'follow'; q.wary = 0; q.seek = 4; q.at = { x: P.x, y: P.y }; q.going = false; A.wind = A.lunge = 0; this.emit('lost', c); return true; }
      if ((A.chase || 0) < ROAM.chase * this.level.roamChase) return true; A.target = null; q.wary = 0; q.pass = 0; this.passBy(c); A.state = 'follow'; this.emit('gaveupchase', c); return true;
    }
    if (q.seek > 0) { q.seek -= step; const a = this.time * 1.1, R = c.r + S * 4; A.state = 'follow'; A.goal = { x: q.at.x + Math.cos(a) * R, y: q.at.y + Math.sin(a) * R }; if (q.seek <= 0) { q.pass = 0; this.passBy(c); } if (this.hidden > .5) return true; }   // searches where it last saw you, then leaves
    const n = this.notices(c), was = q.wary; q.wary = clamp(q.wary + (n > 0 ? n * step * ROAM.wary * this.level.roamEye : -step * .4), 0, 1); if (was < .15 && q.wary >= .15) this.emit('wary', c);
    if (q.wary >= 1 && !(A.tired > 0)) { A.state = 'hunt'; A.target = P; A.chase = 0; A.curve = 0; A.rest = .6; this.emit('noticed', c); return true; }
    // on its way it swallows whatever small thing it meets
    if (!q.prey?.hp || q.prey.hp <= 0 || !this.cells.includes(q.prey)) q.prey = q.fed > this.time ? null : this.cells.find(o => o !== c && !o.player && !o.roam && o.r < c.r * .6 && !(o.spikes > .3) && hyp(o.x - c.x, o.y - c.y) < c.r + S * 5);
    if (q.prey && !(A.chase > 3)) { if (A.target !== q.prey) A.chase = 0; A.state = 'hunt'; A.target = q.prey; q.fed = this.time + 7; return true; }
    q.prey = null; A.target = null; A.state = 'follow'; if (!A.goal || hyp(A.goal.x - c.x, A.goal.y - c.y) < c.r + S * 2) this.passBy(c); if (q.going && !this.sees(c, c.r)) A.goal = { x: c.x + Math.cos(c.h) * S * 60, y: c.y + Math.sin(c.h) * S * 60 }; return true;
  },
};
