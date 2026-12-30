// Feeding grounds: who holds each one, the guardian that has to be beaten, the mates that look after yours, and how much family they can feed.
// These are methods of Game, kept in a file of their own. Places, names and numbers are in GROUND and GROUNDS in data.js.
//
// What the game remembers about a ground (run.grounds[id]):
//   state    'wild' (a big creature holds it), 'rival' (the champion of the colony `owner` does), 'free' (nobody does) or 'yours'
//   hp       health of the guardian, from 0 to 1        hold     how firmly you hold it, from 0 to 100: raiders bring it down
//   keepers  the mates that live there                  claim    how far your coral has taken root on free ground, from 0 to 1
import { BRANCH, SEA, GROUND, GROUNDS, RIVALS, HOSTILE, ALLY, HOME, STAGE_R, PARTS, cellStats } from './data.js';
import { familyCell } from './family.js';

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, weight = r => Math.pow(r, 1.5);
const CARRIES = Object.fromEntries(Object.entries(PARTS).filter(p => p[1].from).map(([k, p]) => [p.from, k]));

export const territory = {
  held(id) { return !!id && this.run?.grounds?.[id]?.state === 'yours'; },
  // an ally lets you feed on its grounds too
  shared(id) { const q = id && this.run?.grounds?.[id], o = q?.state === 'rival' && this.run.rivals[q.owner]; return !!o && o.state === 'rival' && o.mood >= ALLY; },
  reach() { return Object.keys(GROUNDS).filter(id => this.held(id) || this.shared(id)).length; },

  /* ---------- how large the family can be ---------- */
  room() { return this.homeless ? 0 : HOME.mates[this.run.home.level - 1] + 2 * Object.values(this.run.rivals).filter(q => q.state === 'taken').length + (this.held('stone') ? 2 : 0) + this.works.room; },
  // in mates fed, for what your kind can eat. kind is a change of the sea, if you want to know what a ground gives during it
  worth(id, kind = this.sea) { const D = GROUNDS[id], P = cellStats(familyCell(this.run)); return (P.plant ? D.algae * this.tide('algae', id, kind) : 0) + (P.meat ? D.prey * this.tide('prey', id, kind) : 0); },
  homeFood(kind = this.sea) { const P = cellStats(familyCell(this.run)); return Math.max(0, this.homeBase() * Math.max(P.plant || !P.meat ? this.tide('algae', null, kind) : 0, P.meat ? this.tide('prey', null, kind) : 0) + this.builtFood(kind)); },
  food(kind = this.sea) { let n = this.homeFood(kind); for (const id in GROUNDS) if (this.held(id)) n += this.worth(id, kind); else if (this.shared(id)) n += Math.floor(this.worth(id, kind) / 2); return Math.floor(n + .001); },
  mateCap() { return Math.min(this.room(), this.food()); },

  /* ---------- every step ---------- */
  grounds(dt) {
    const W = this.world, P = this.player, S = STAGE_R[this.stage], R = this.run; let inside = null;
    if (!R.heard && R.home.level >= GROUND.hear) { R.heard = true; this.emit('heard'); }
    if (this.held('fall')) R.dnaBit = (R.dnaBit || 0) + dt / 8;   // turned into whole DNA with the next bite, or by an outpost
    for (const id in GROUNDS) {
      const q = R.grounds[id], D = GROUNDS[id], p = this.reefPos(id), rr = this.reefR(id), mine = q.state === 'yours', under = this.raid?.at === id && this.raid.here;
      if (mine) { if (!q.keepers.length && !this.minder(id)) this.sendKeeper(id); if (!under) q.hold = Math.min(100, q.hold + dt * 2); }
      const folk = this.cells.filter(c => c.guard === id || c.post === id);
      if (!this.sees(p, rr)) { if (W.reefs[id]) W.clearReef(id); for (const c of folk) { if (c.guard) q.hp = c.hp / c.max; this.vanish(c); } q.hp = Math.min(1, q.hp + dt / GROUND.heal); q.claim = 0; continue; }
      if (P && hyp(P.x - p.x, P.y - p.y) < rr) inside = id;
      if (!W.reefs[id]) { const L = q.state === 'rival' ? RIVALS[q.owner] : D; W.setReef(GROUND.level, id, mine ? undefined : L.coral, mine ? '#ff9e85' : L.line, mine ? undefined : L.coral[0]); W.reefs[id].grow = .6; W.reefs[id].pulse = 0; }
      W.placeReef(id, dt, p.x, p.y, S, rr, mine ? q.hold / 100 : 1);
      if (!q.met && P && Math.abs(p.x - P.x) < W.halfW * .9 + rr && Math.abs(p.y - P.y) < W.half * .9 + rr) { q.met = true; R.dna += 10; this.emit('metground', id); }
      if (mine) { for (const k of q.keepers) if (!folk.some(c => c.keep === k)) { const a = rand(0, 6.28), o = this.roomFor(p.x + Math.cos(a) * rr * .4, p.y + Math.sin(a) * rr * .4, S); this.addKin(o.x, o.y, { post: id, keep: k, gene: k.gene }); } for (const c of folk) c.hp = Math.min(c.max, c.hp + c.max * .03 * dt); continue; }
      if (q.state === 'free') { q.claim = clamp((q.claim || 0) + (inside === id ? dt : -dt) / GROUND.root, 0, 1); if (q.claim >= 1) this.takeGround(id); continue; }
      let c = folk[0]; if (c && c.stage !== this.stage) { q.hp = c.hp / c.max; this.vanish(c); c = null; }   // it grows as you do
      if (!c) c = this.addGuardian(id, p, rr);
      if (!this.foeOf(c)) c.hp = Math.min(c.max, c.hp + c.max * dt / GROUND.heal);
    }
    if (inside !== this.ground) { this.ground = inside; this.emit('ground', inside); }
    if (this.stage === 4 && this.full) this.checkCall();
  },
  // the way to the shore opens when you are fully grown, your family has spread far enough and it has lived through enough changes of the sea
  checkCall() {
    const R = this.run; if (R.called || R.won || this.stage < 4 || !this.full) return; const have = this.reach();
    if (have < GROUND.finish) { if (R.toldGrounds !== have) { R.toldGrounds = have; this.emit('needgrounds', have); } return; }
    if (R.sea.lived < SEA.finish) { if (R.toldSeas !== R.sea.lived) { R.toldSeas = R.sea.lived; this.emit('needseas', R.sea.lived); } return; }
    R.called = true; this.emit('called');
  },

  /* ---------- guardians ---------- */
  addGuardian(id, p, rr) {
    const q = this.run.grounds[id], D = GROUNDS[id], S = STAGE_R[this.stage], r = S * GROUND.size, o = this.open(p.x + rr * .35, p.y, r), n = q.state === 'rival' && RIVALS[q.owner];
    const c = n ? this.addMember(this.design(q.owner), o.x, o.y, { champ: q.owner, glow: n.glow, ...this.lessons(q.owner) }) : this.addCell(D.guard, o.x, o.y);
    Object.assign(c, { guard: id, name: n ? `${n.name} champion` : D.title, r, tough: c.tough * GROUND.tough, stage: this.stage, brave: 1.6 }); c.max = 10 * weight(r) * c.tough; c.hp = c.max * clamp(q.hp, .2, 1); return c;
  },
  // whoever a guardian will fight: you, or the mates you brought, while you are on its ground. A colony that is not hostile lets you pass unless you hurt its champion
  foeOf(c) {
    if (this.mate?.dance || (c.champ && this.run.rivals[c.champ].mood > HOSTILE && c.hp >= c.max * .98)) return null;
    const p = this.reefPos(c.guard), rr = this.reefR(c.guard); let foe = null, bd = 1e9;
    for (const o of this.cells) { if (!(o.player || (o.kin && o.follow)) || o.hp <= 0 || o.safe > 0 || this.pals(c, o) || hyp(o.x - p.x, o.y - p.y) > rr) continue; const d = hyp(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; foe = o; } }
    return foe;
  },
  guardThink(c) {
    const A = c.ai, S = STAGE_R[this.stage], p = this.reefPos(c.guard), rr = this.reefR(c.guard), d = hyp(c.x - p.x, c.y - p.y), foe = this.foeOf(c), worn = A.tired > 0; A.t = rand(.2, .35); c.food = .5; if (worn && !c.worn && foe) this.emit('worn', c); c.worn = worn;
    if (d > rr) A.back = true; else if (d < rr * .6) A.back = false;
    const near = foe && hyp(foe.x - c.x, foe.y - c.y) - foe.r - c.r;
    if (foe && !A.back && !worn && (c.behave !== 'ambush' || near < S * 6 || c.hp < c.max)) { if (A.target !== foe) { A.chase = 0; A.curve = rand(-.4, .4); } A.state = 'hunt'; A.target = foe; return true; }
    A.target = null; if (c.behave === 'ambush' && !worn && !A.back) { A.state = 'wander'; return true; }   // lies still until you come close
    A.beat = (A.beat ?? rand(0, 6.28)) + .06; A.state = 'follow'; A.goal = { x: p.x + Math.cos(A.beat) * rr * .4, y: p.y + Math.sin(A.beat) * rr * .4 }; return true;
  },

  /* ---------- winning and losing a ground ---------- */
  // c is the guardian you beat, if there was one
  takeGround(id, c) {
    const R = this.run, q = R.grounds[id], p = this.reefPos(id), rr = this.reefR(id), W = this.world, S = STAGE_R[this.stage], g = c ? GROUND.dna + GROUND.perStage * this.stage : 0; Object.assign(q, { state: 'yours', owner: null, hp: 1, hold: 100, claim: 0, keepers: [] }); R.dna += g;
    W.clearReef(id); W.shake = 1; for (let k = 0; k < 3; k++) W.addRing(p.x, p.y, rr * (.5 + k * .3), k % 2 ? '#fff3c4' : '#ff9e85', .9 + k * .4); W.burst(p.x, p.y, '#ffd0c0', 50, S * 9, S * .5, 1.8);
    const L = this.locked(), part = L.includes(CARRIES[c?.key]) ? CARRIES[c.key] : L[Math.floor(Math.random() * L.length)]; if (c && part && !this.orbs.some(o => o.part === part)) this.addOrb(part, c.x, c.y);
    if (!this.minder(id)) this.sendKeeper(id); this.emit('wonground', { id, g, keeper: !!q.keepers.length, minder: this.minder(id) });
  },
  // A mate moves to a ground to look after it, but home always keeps one. One that came with you stays there, or else one swims over from home. Set `only` to take none but a mate that is with you
  sendKeeper(id, only) {
    const R = this.run, q = R.grounds[id], H = R.home; if (H.mates < 2 || this.mate || q.keepers.length >= GROUND.keepers) return false; const kin = this.syncKin().filter(k => !k.up), at = k => this.cells.find(c => c.kid === k.id), k = kin.find(k => at(k)?.follow) || (!only && kin.at(-1)); if (!k) return false;
    const c = at(k), keep = { gene: k.gene }; R.kin.splice(R.kin.indexOf(k), 1); H.mates--; q.keepers.push(keep);
    if (c?.follow && this.sees(this.reefPos(id), this.reefR(id))) { Object.assign(c, { post: id, keep, follow: false, kid: null, arriving: true, safe: 30 }); c.ai.t = 0; } else if (c) this.vanish(c); return true;
  },
  // G on your own ground: leave one of the mates that came with you
  canLeave() { return this.held(this.ground) && this.run.grounds[this.ground].keepers.length < GROUND.keepers && this.run.home.mates > 1 && this.cells.some(c => c.follow && c.kid && !c.young); },
  leaveMate() { if (!this.canLeave() || !this.sendKeeper(this.ground, true)) return false; this.emit('leftmate', { id: this.ground, n: this.run.grounds[this.ground].keepers.length }); return true; },
  // raiders take a ground: their champion moves in, and your keepers swim home if there is room for them
  loseGround(id, by) {
    const R = this.run, q = R.grounds[id]; for (const k of q.keepers) if (R.home.mates < this.room()) { R.kin.push({ id: R.kid = (R.kid || 0) + 1, gene: k.gene }); R.home.mates++; }
    for (const c of this.cells.filter(c => c.post === id)) this.vanish(c); Object.assign(q, { state: 'rival', owner: by, hp: 1, hold: 100, keepers: [], met: true }); this.world.clearReef(id); this.endRaid(); this.emit('lostground', { id, by });
  },
  // with its reef gone, a colony lets go of its grounds
  freeGrounds(owner) { for (const id in GROUNDS) { const q = this.run.grounds[id]; if (q.state !== 'rival' || q.owner !== owner) continue; Object.assign(q, { state: 'free', owner: null, claim: 0 }); for (const c of this.cells.filter(c => c.guard === id)) this.vanish(c); this.world.clearReef(id); } },

  /* ---------- attacks ---------- */
  // hostile colonies go for your reef or for one of your grounds
  pickTarget() { const L = ['home', 'home']; for (const id in GROUNDS) if (this.held(id)) for (let i = 0; i < (GROUNDS[id].open ? 3 : 2); i++) L.push(id); return L[Math.floor(Math.random() * L.length)]; },
  raidPlace() { const at = this.raid?.at; return !at || at === 'home' ? { p: this.homePos(), R: this.homeR() } : { p: this.reefPos(at), R: this.reefR(at) }; },
  // nobody came to help, so the keepers fight alone. Each one makes it likelier that they win
  fightAlone() { const Q = this.raid, n = this.run.grounds[Q.at].keepers.length, odds = clamp(.15 + .3 * n + (this.minder(Q.at) ? BRANCH.odds : 0) - .08 * (Q.n - 2), .05, .95); if (Math.random() < odds) { this.endRaid(); this.emit('heldground', Q.at); } else this.loseGround(Q.at, Q.id); },
};
