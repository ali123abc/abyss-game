// Goliaths: cells so large that it takes a whole pack to bring one down. You swim into its side and hold on, your mates do the same,
// and with enough of you on it at once it is pinned and starts to lose. With fewer it heals and nothing you do hurts it.
// These are methods of Game, kept in a file of their own. The numbers to tune are in GOLIATH.
//
// What the game remembers (run.goliath):
//   on     whether one is out there now        at    which of the haunts it is at        lap    how far round its haunt it has swum
//   hp     its health, from 0 to 1             wait  seconds until the next one comes    beaten how many you have brought down
import { SPECIES, STAGE_R } from './data.js';

const rand = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), angle = a => Math.atan2(Math.sin(a), Math.cos(a));

export const GOLIATH = {
  pack: 5,                 // how many have to hold on at once, counting you
  size: 5.2,               // compared with your growth stage
  hear: 3,                 // the reef level at which the first one appears
  haunts: [[60, 72], [62, -62], [-66, -66], [-70, 60]], // where they live, in body lengths on the big map. One at a time, the nearest to home first
  roam: 7, lap: 240,       // how wide a circle it swims there, and how many seconds that takes
  drift: .5, drag: 1.7, leash: 13, // its speed in body lengths a second when left alone, and when it is dragging you along, and how far it goes
  down: 26, more: .2,      // seconds of five holding on to bring it down, and how much quicker each extra cell makes it
  heal: .015, grace: 5,   // how much it heals a second when it is not pinned, and how long before that starts
  gap: [5.5, 8], first: 6, // seconds between its attacks, and before the first. They pass half as fast until it is pinned
  warn: 1.45, worn: 3.2, weary: 1.7, // seconds of warning before an attack, seconds it is worn out if it missed you, and how much more your bites hurt then
  hit: .24, mate: .36,     // health an attack takes from you (before the challenge level), and from a mate
  arc: 1.15, reach: 2.2,   // how much of its side a sweep covers, and how far out it reaches
  surge: 7,                // how fast mates rush in, in body lengths a second
  rest: .045,              // health a mate gets back a second while it waits to go in again
  back: 420,               // seconds until another one comes
  dna: 120, perStage: 30, feast: 34,
};

/** What a save remembers about goliaths, put right if anything is missing or broken. */
export function loadGoliath(q) {
  const n = (v, d, a, b) => Number.isFinite(v) ? clamp(v, a, b) : d; q = q && typeof q === 'object' ? q : {};
  return { on: q.on === true, at: Math.round(n(q.at, -1, -1, GOLIATH.haunts.length - 1)), lap: n(q.lap, 0, 0, 1), hp: n(q.hp, 1, .02, 1), wait: n(q.wait, 0, 0, GOLIATH.back), beaten: Math.round(n(q.beaten, 0, 0, 1e6)) };
}

export const goliaths = {
  get goliath() { return this.cells.find(c => c.goliath); },
  // where it is on the big map, whether or not it is in view
  goliathPos() { const q = this.run.goliath, c = this.goliath, [x, y] = GOLIATH.haunts[Math.max(0, q.at)], a = q.lap * Math.PI * 2; return c ? { x: c.x, y: c.y } : this.mapPos(x + Math.cos(a) * GOLIATH.roam, y + Math.sin(a) * GOLIATH.roam); },
  // you, and the grown mates that are following you
  goliathPack() { const P = this.player, S = STAGE_R[this.stage]; return P ? [P, ...this.cells.filter(k => k.kin && k.follow && !k.post && !k.young && !k.elder && !k.guest && k.hp > 0 && hyp(k.x - P.x, k.y - P.y) < S * 24)] : []; },
  // the goliath, if you are close enough for it to matter: how many are with you, how many hold on, and what it is about to do
  goliathNear() {
    const c = this.goliath, P = this.player; if (!c || !P) return null; const S = STAGE_R[this.stage], far = hyp(c.x - P.x, c.y - P.y) - c.r, b = c.goliath; if (far > S * 13 && !b.fight) return null;
    return { c, need: GOLIATH.pack, pack: this.goliathPack().length, on: b.on, fight: b.fight, holding: !!P.hang, warn: b.warn, worn: b.worn > 0, health: clamp(c.hp / c.max, 0, 1), near: clamp(1 - far / (S * 13), 0, 1) };
  },

  /* ---------- coming and going ---------- */
  giants(dt) {
    const R = this.run, P = this.player; if (!R) return; const q = R.goliath ||= loadGoliath(), S = STAGE_R[this.stage]; let c = this.goliath; this.goliathCamera(c, dt);
    if (this.homeless || this.finale || this.hush || (!q.on && !q.beaten && R.home.level < GOLIATH.hear)) { if (c) this.goliathLeaves(c); return; }
    if (!q.on) { if ((q.wait -= dt) > 0) return; const [hx, hy] = R.home.at || [0, 0], far = ([x, y]) => hyp(x - hx, y - hy), L = GOLIATH.haunts.map((h, i) => i).filter(i => i !== q.at).sort((a, b) => far(GOLIATH.haunts[a]) - far(GOLIATH.haunts[b])); Object.assign(q, { on: true, hp: 1, wait: 0, lap: Math.random(), at: q.beaten ? L[Math.floor(Math.random() * L.length)] : L[0] }); this.emit('goliath', !q.beaten); }
    if (!c || !c.goliath.fight) q.lap = (q.lap + dt / GOLIATH.lap) % 1;
    if (c && (c.goliath.stage !== this.stage || !this.sees(c, c.r * 2))) { this.goliathLeaves(c); c = null; }
    if (!c) { q.hp = Math.min(1, q.hp + GOLIATH.heal * dt); if (!this.sees(this.goliathPos(), S * GOLIATH.size * 1.6)) return; c = this.addGoliath(); }
    this.goliathFight(c, dt, S, P); if (this.cells.includes(c)) q.hp = clamp(c.hp / c.max, .02, 1);
  },
  addGoliath() {
    const q = this.run.goliath, S = STAGE_R[this.stage], r = S * GOLIATH.size, p = this.goliathPos(), c = this.addCell('goliath', p.x, p.y); if (c.look !== SPECIES.goliath.look) { c.look = SPECIES.goliath.look; c.model.rebuild(c.look); }
    Object.assign(c, { r, max: 1000, hp: 1000 * q.hp, turn: .55, age: 1, h: (q.lap + .25) * Math.PI * 2, weak: null, armour: [], goliath: { stage: this.stage, on: 0, fight: false, calm: 0, next: GOLIATH.first, warn: null, worn: 0, idle: 0, beat: 0, whirl: 0 } }); return c;
  },
  // the view pulls back and leans towards it, so that you can see the whole fight
  goliathCamera(c, dt) { const P = this.player, want = c?.goliath.fight && P ? 1 : 0, v = this.wide = (this.wide || 0) + (want - (this.wide || 0)) * (1 - Math.exp(-dt * 1.6)); if (c && P && v > .01) { this.anchor.x += (c.x - P.x) * .6 * v; this.anchor.y += (c.y - P.y) * .6 * v; } },
  goliathLeaves(c) { this.letGoAll(); this.run.goliath.hp = clamp(c.hp / c.max, .02, 1); this.vanish(c); },

  /* ---------- holding on ---------- */
  // how far out a cell of this size sits when it holds on to this side
  hideAt(c, side, r) { return this.bodyReach(c, side) + r * .7; },
  holdFast(k, c) { const side = angle(Math.atan2(k.y - c.y, k.x - c.x) - c.h); k.hang = { on: c, side, t: 0, out: 0 }; k.grip = null; k.model.kick(5); k.model.open = 1; this.world.burst(k.x, k.y, c.look.b, 8, k.r * 2, k.r * .16, .5); if (k.player) { k.cool = .4; this.emit('goliathhold'); } },
  letGoOf(k, push = 5) { const c = k.hang?.on; if (!c) return; k.hang = null; k.slip = this.time + .5; const a = Math.atan2(k.y - c.y, k.x - c.x), v = k.r * push; k.vx = c.vx + Math.cos(a) * v; k.vy = c.vy + Math.sin(a) * v; k.ai.t = 0; if (!k.player) k.safe = 0; },
  letGoAll() { for (const k of this.cells) if (k.hang) this.letGoOf(k); },

  goliathFight(c, dt, S, P) {
    const b = c.goliath, G = GOLIATH, I = this.input; b.worn = Math.max(0, b.worn - dt);
    // you: swim into its side to hold on. Dash, or steer away, to let go
    if (P) {
      const a = Math.atan2(P.y - c.y, P.x - c.x), side = angle(a - c.h), d = hyp(P.x - c.x, P.y - c.y), reach = this.hideAt(c, side, P.r), m = hyp(I.x, I.y), away = m > .3 ? (I.x * Math.cos(a) + I.y * Math.sin(a)) / m : 0, busy = !!this.mate;
      if (P.hang) { P.hang.out = away > .25 ? P.hang.out + dt : 0; if (busy || P.dash > 0 || P.hang.out > .12) { const dash = P.dash > 0, to = away > 0 ? Math.atan2(I.y, I.x) : a; this.letGoOf(P); if (dash) { const v = hyp(P.vx, P.vy) + P.speed * Math.pow(P.r, .85) * P.dashPow; P.h = to; P.vx = Math.cos(to) * v; P.vy = Math.sin(to) * v; } } }
      else if (!busy && d < reach * 1.04 && away < -.25 && !(P.slip > this.time)) this.holdFast(P, c);
      if (P.hang) { b.fight = true; b.calm = 0; b.lone = (b.lone || 0) + dt; if (b.lone > 1.2 && !b.told) { b.told = true; this.emit('goliathpack', this.goliathPack().length); } }
    }
    // your mates do as you do. They go in when you do, and let go soon after you
    b.charge = !!P && (!!P.hang || (b.fight && !b.warn && hyp(P.x - c.x, P.y - c.y) < c.r * 1.4 + S * 6 && (I.x * (c.x - P.x) + I.y * (c.y - P.y)) > .3 * hyp(c.x - P.x, c.y - P.y)));
    const pack = this.goliathPack(), crew = pack.filter(k => !k.player); for (const k of this.cells) if (k.hang && !k.player && !crew.includes(k)) this.letGoOf(k);
    crew.forEach((k, i) => {
      k.spot = angle((P.hang?.side ?? b.side ?? 0) + (i % 2 ? -1 : 1) * Math.ceil((i + 1) / 2) * Math.PI * 2 / (crew.length + 1)); if (P.hang) b.side = P.hang.side; const side = angle(Math.atan2(k.y - c.y, k.x - c.x) - c.h), d = hyp(k.x - c.x, k.y - c.y);
      if (k.hang) { k.hang.out = b.charge ? 0 : k.hang.out + dt; if (k.hang.out > .12 + .1 * (i % 4) || (k.dodge && b.warn?.kind === 'sweep' && b.warn.t < k.dodge) || k.hp < k.max * .25) this.letGoOf(k); }
      else { if (b.charge && this.goliathReady(k) && k.ai.goal && !(k.dodge && b.warn) && !(k.slip > this.time)) { const gx = k.ai.goal.x - k.x, gy = k.ai.goal.y - k.y, gd = hyp(gx, gy) || .01, e = 1 - Math.exp(-dt * 4), v = S * G.surge * Math.min(1, gd / S); k.vx += (gx / gd * v - k.vx) * e; k.vy += (gy / gd * v - k.vy) * e; } if (b.fight) k.hp = Math.min(k.max, k.hp + k.max * G.rest * dt); if (this.goliathReady(k) && b.charge && d < this.hideAt(c, side, k.r) * 1.08 && !this.cells.some(o => o.hang && Math.abs(angle(o.hang.side - side)) < .42) && !(k.slip > this.time) && !(k.dodge && b.warn)) this.holdFast(k, c); }
    });
    if (!P || hyp(P.x - c.x, P.y - c.y) - c.r > S * 15) { b.calm += dt; if (b.fight && (b.calm > 4 || !P)) this.goliathCalm(c); }
    const on = b.on = this.cells.filter(k => k.hang).length;

    this.goliathSwims(c, dt, S); if (b.fight) this.goliathStrikes(c, dt, S, P);
    // everyone holding on moves with it, facing in. Nothing else hunts them there
    for (const k of this.cells) { const h = k.hang; if (!h) continue; h.t += dt; const a = c.h + h.side, R = this.hideAt(c, h.side, k.r) * (1 + .012 * Math.sin(this.time * 17 + k.r * 9)), e = 1 - Math.exp(-dt * (6 + h.t * 40)); k.x += (c.x + Math.cos(a) * R - k.x) * e; k.y += (c.y + Math.sin(a) * R - k.y) * e; k.vx = c.vx; k.vy = c.vy; k.h += angle(a + Math.PI - k.h) * (1 - Math.exp(-dt * 12)); k.spin = 0; k.effort = 1; k.safe = Math.max(k.safe || 0, .2); k.model.open = Math.max(k.model.open, .35 + .2 * Math.sin(this.time * 15 + k.r * 5)); }
    // and everything else is pushed aside
    for (const k of this.cells) if (k !== c && !k.hang) { const dx = k.x - c.x, dy = k.y - c.y, d = hyp(dx, dy) || .01; if (d > (c.r + k.r) * 1.7) continue; const R = this.bodyReach(c, angle(Math.atan2(dy, dx) - c.h)) + k.r * .7; if (d >= R) continue; const nx = dx / d, ny = dy / d, v = (k.vx - c.vx) * nx + (k.vy - c.vy) * ny; k.x = c.x + nx * R; k.y = c.y + ny * R; if (v < 0) { k.vx -= nx * v; k.vy -= ny * v; } }
    if (!b.fight) { c.hp = Math.min(c.max, c.hp + c.max * G.heal * dt); return; }
    for (const k of this.cells) if (k !== c && !k.player && !k.kin && !k.clan && !k.guard && k.behave !== 'tend' && hyp(k.x - c.x, k.y - c.y) < c.r + S * 11) { k.ai.state = 'flee'; k.ai.from = c; k.ai.target = null; k.ai.hold = 1; k.ai.wind = k.ai.lunge = 0; }   // everything else keeps well away

    if (on >= G.pack && P?.hang) {
      if (!b.pinned) { b.pinned = true; this.emit('goliathpinned', c); this.world.addRing(c.x, c.y, c.r * 1.6, '#ffe27a', .7); } b.idle = 0; c.hp -= c.max * dt / G.down * (1 + G.more * (on - G.pack)) * (b.worn > 0 ? G.weary : 1);
      if ((b.beat -= dt) <= 0) { b.beat = .32; const L = this.cells.filter(k => k.hang), k = L[Math.floor(Math.random() * L.length)], x = (k.x * 2 + c.x) / 3, y = (k.y * 2 + c.y) / 3; k.model.kick(3); c.model.dent(k.hang.side, -.8); this.world.burst(x, y, '#ff6a78', 7, S * 2.6, S * .2, .7); c.model.flash = Math.max(c.model.flash, .16); if (Math.random() < .3) c.model.mark(k.hang.side, .16); this.emit('goliathbite', k); }
      if (c.hp <= 0) this.goliathFalls(c, S, P);
    } else { if (b.pinned) { b.pinned = false; this.emit('goliathloose'); } if ((b.idle += dt) > G.grace) c.hp = Math.min(c.max, c.hp + c.max * G.heal * dt); }
  },
  goliathCalm(c) { Object.assign(c.goliath, { fight: false, warn: null, pinned: false, calm: 0, next: GOLIATH.first, lone: 0, told: false, whirl: 0 }); this.letGoAll(); this.emit('goliathcalm'); },
  // a mate that is badly hurt waits until it has some health back
  goliathReady(k) { const f = k.hp / k.max; if (f < .3) k.tender = true; else if (f > .55) k.tender = false; return !k.tender; },
  // while the fight is on, mates that follow you ring the goliath and go in when you do. True if there is something to do here
  swarmThink(k) {
    const c = this.goliath, b = c?.goliath, P = this.player; if (!b?.fight || !P || k.young || k.elder || k.guest || k.post || !k.follow) return false; const S = STAGE_R[this.stage], A = k.ai; if (!P.hang && hyp(P.x - c.x, P.y - c.y) - c.r > S * 9) return false;
    const now = Math.atan2(k.y - c.y, k.x - c.x), off = angle(c.h + (k.spot || 0) - now), go = b.charge && this.goliathReady(k) && !(k.dodge && b.warn), near = Math.abs(off) < .45, a = now + clamp(off, -.7, .7), R = c.r * 1.05 + S * (go && near ? -1.5 : go ? 2 : 3);
    A.t = .12; A.target = null; A.wind = A.lunge = 0; A.state = 'follow'; A.goal = { x: c.x + Math.cos(a) * R, y: c.y + Math.sin(a) * R }; return true;
  },

  /* ---------- what it does ---------- */
  goliathSwims(c, dt, S) {
    const b = c.goliath, q = this.run.goliath, G = GOLIATH, [hx, hy] = G.haunts[q.at], a = q.lap * Math.PI * 2, p = this.mapPos(hx + Math.cos(a) * G.roam, hy + Math.sin(a) * G.roam), home = Math.atan2(p.y - c.y, p.x - c.x), far = hyp(p.x - c.x, p.y - c.y), held = clamp(b.on / G.pack, 0, 1);
    if (b.whirl) { const w = b.whirl * Math.min(1, dt * 5); c.h += w; b.whirl -= w; if (Math.abs(b.whirl) < .02) b.whirl = 0; }
    let to = home, v = S * G.drift * clamp(far / (S * 3), .35, 1.6); if (b.fight) { if (far < S * G.leash) to = c.h + Math.sin(this.time * .37) * .5; v = S * G.drag * (1 - .92 * held) * (b.worn > 0 || b.warn ? .25 : 1); }
    this.swim(c, to, v, dt, c.turn * (1 - .7 * held), 1.2); c.effort += ((b.fight ? 1 : .3) - c.effort) * Math.min(1, dt * 2); if (b.warn) c.h += Math.sin(this.time * 46) * dt * (b.warn.kind === 'shake' ? .9 : .35);
  },
  goliathStrikes(c, dt, S, P) {
    const b = c.goliath, G = GOLIATH, ease = { Calm: 1.35, Fierce: .75 }[this.level.name] || 1, w = b.warn;
    if (!w) {
      if (!b.on || (b.next -= dt * (b.pinned ? 1 : .5)) > 0) return; const kind = b.last === 'shake' && Math.random() < .75 ? 'sweep' : 'shake', L = this.cells.filter(k => k.hang), k = P?.hang && Math.random() < .7 ? P : L[Math.floor(Math.random() * L.length)]; b.last = kind; b.warn = { kind, side: k.hang.side, t: G.warn * ease, all: G.warn * ease, beat: 0, yours: !!P?.hang && (kind === 'shake' || Math.abs(angle(P.hang.side - k.hang.side)) < G.arc) };
      for (const m of this.cells) if (m.kin) m.dodge = kind === 'sweep' && Math.abs(angle((m.hang?.side ?? m.spot ?? 9) - k.hang.side)) < G.arc + .2 && Math.random() < .8 ? rand(.3, .8) : 0;   // most mates on that side see a sweep coming. A shake they leave to you
      c.model.kick(-5); this.emit('goliathwarn', { kind, c, yours: b.warn.yours }); return;
    }
    w.t -= dt; c.model.flash = Math.max(c.model.flash, .12 + .14 * Math.sin(this.time * 26));
    if ((w.beat -= dt) <= 0) { w.beat = .2; const a = c.h + w.side; if (w.kind === 'shake') this.world.addRing(c.x, c.y, c.r * (1.9 - .7 * w.t / w.all), '#ff7a5a', .35); else for (let i = -2; i <= 2; i++) { const q = a + i / 2 * G.arc * .85, R = this.bodyReach(c, angle(q - c.h)) + S * 1.2; this.world.burst(c.x + Math.cos(q) * R, c.y + Math.sin(q) * R, '#ff7a5a', 4, S * 1.8, S * .3, .45); } }
    if (w.t > 0) return;
    b.warn = null; b.worn = 0; b.next = rand(...G.gap) * ease; let hits = 0, you = false; b.whirl = w.kind === 'shake' ? (Math.random() < .5 ? 1 : -1) * 1.5 : Math.sign(w.side || 1) * .9; c.model.kick(9); this.world.shake = Math.max(this.world.shake, .9); this.world.addRing(c.x, c.y, c.r * 1.9, '#ffffff', .5);
    for (const k of [P, ...this.cells.filter(k => k.kin)]) {
      if (!k || k.hp <= 0 || (k.player && this.mate)) continue; const dx = k.x - c.x, dy = k.y - c.y, d = hyp(dx, dy) || .01, side = angle(Math.atan2(dy, dx) - c.h); if (w.kind === 'shake' ? !k.hang : Math.abs(angle(side - w.side)) > G.arc || d > this.hideAt(c, side, k.r) + S * G.reach) continue;
      this.letGoOf(k); k.safe = 0; hits++; you ||= !!k.player; this.hurt(k, k.max * (k.player ? G.hit * this.level.dmg * this.mercy : G.mate), c); k.vx = c.vx + dx / d * S * 13; k.vy = c.vy + dy / d * S * 13; k.reel = .5; k.slip = this.time + 2.5; k.model.kick(-6);
    }
    for (const m of this.cells) if (m.kin) m.dodge = 0; if (!you) b.worn = G.worn; this.emit('goliathstrike', { hits, you, c });
  },
  goliathFalls(c, S, P) {
    const R = this.run, q = R.goliath, g = GOLIATH.dna + GOLIATH.perStage * this.stage, W = this.world; this.letGoAll(); Object.assign(q, { on: false, hp: 1, wait: GOLIATH.back, beaten: q.beaten + 1 }); if (R.mark === 'goliath') R.mark = null; R.dna += g; c.hp = 0; c.by = P;
    const kinds = P.plant && P.meat ? ['meat', 'plant'] : [P.meat ? 'meat' : 'plant']; for (let i = 0; i < GOLIATH.feast; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * c.r; this.addPellet(kinds[i % kinds.length], c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, S * rand(.26, .4), Math.cos(a) * S * 3, Math.sin(a) * S * 3); }
    for (let i = 0; i < 4; i++) W.addRing(c.x, c.y, c.r * (1 + i * .5), i % 2 ? '#fff3c4' : '#ff9e85', .8 + i * .35); W.burst(c.x, c.y, '#ffe9a0', 60, c.r * 2.4, S * .5, 2); W.shake = 1.2; for (const k of this.cells) if (k.kin && k.follow) { k.hp = Math.min(k.max, k.hp + k.max * .5); k.model.kick(6); }
    const L = this.locked(); if (L.length) this.addOrb(L[Math.floor(Math.random() * L.length)], c.x, c.y); this.die(c); this.emit('goliathdown', { g, first: q.beaten === 1 });
  },
};
