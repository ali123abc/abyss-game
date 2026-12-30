// The simulation: survival rules, feeding, fighting, growth and the behaviour of every other cell.
import { BED, DASH, SEAS, loadSea, SITES, ROAM, START, SHORE, RIVALS, GROUND, GROUNDS, loadGrounds, HOSTILE, ALLY, giftCost, HOME, ZONES, zoneAt, SPECIES, PARTS, SLOTS, CHALLENGE, STAGE_R, STAGE_NEED, cellStats, sides, armourOf, FOOD } from './data.js';
import { CellModel } from './cell.js';
import { express, fits, kinGene, strangerGene, slotsNow, settle, record, NEXT, GROW, familyCell, newbornGene, establish, relative, carryOn, copyCell } from './family.js';
import * as powers from './powers.js';
import { STYLE } from './style.js';
import { territory } from './grounds.js';
import { seas } from './seas.js';
import { rivalry } from './rivals.js';
import { feeding } from './beds.js';
import { wildlife, variants, newSeed } from './species.js';
import { branching } from './branches.js';
import { cover } from './cover.js';
import { roamers } from './roamers.js';
import { homes } from './homes.js';
import { physics } from './physics.js';
import { homestead } from './homestead.js';
import { GRIP, gripping } from './grip.js';
import { FULL, growth, viewFor } from './growth.js';
import { goliaths, loadGoliath } from './goliath.js';
import { HEART, pushOut, openSpot, wayRound } from './coral.js';

const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
const turnTo = (h, to, max) => { const d = Math.atan2(Math.sin(to - h), Math.cos(to - h)); return h + clamp(d, -max, max); };
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const CARRIES = Object.fromEntries(Object.entries(PARTS).filter(p => p[1].from).map(([k, p]) => [p.from, k]));
const PACE = .84;   // overall swimming speed
const BITES = { jaw: 1, proboscis: 1, beak: 1 };   // the mouths that can hurt
const weight = r => Math.pow(r, 1.5);

export class Game {
  constructor(world, emit) { this.world = world; this.emit = emit; this.cells = []; this.pellets = []; this.solid = []; this.bulk = []; this.lands = []; this.visitT = 45; this.player = null; this.time = 0; this.stage = 0; this.input = { x: 0, y: 0, dash: false, toxin: false, zap: false }; this.level = CHALLENGE.normal; this.rocks = []; this.orbs = []; this.mate = null; this.zoom = 1.25; this.anchor = { x: 0, y: 0, a: 0 }; }

  /* ---------- setting up ---------- */
  clear() { this.raze(); for (const o of [...this.world.roots]) this.world.removeRoots(o); this.growing = new Map(); this.grazed = new Map(); this.quiet = new Map(); this.bedT = 0; powers.clear(this); for (const c of this.cells) c.model.dispose(); this.cells = []; this.pellets = []; this.solid = []; this.bulk = []; this.lands = []; this.visitT = 45; while (this.world.plants.length) this.world.removePlant(this.world.plants[0]); this.player = null; for (const o of this.rocks) this.dropRock(o); for (const o of this.orbs) o.m.dispose(); this.rocks = []; this.orbs = []; this.endMate(); this.rockT = 14; while (this.world.streams.length) this.world.removeStream(this.world.streams[0]); for (const c of this.world.clouds) c.life = 0; this.vents = []; this.eventT = 40; this.divisions = 0; for (const s of this.eaten || []) s.model.dispose(); this.eaten = []; for (const id of Object.keys(this.world.reefs)) this.world.clearReef(id); this.bornT = 25; this.clashT = this.thiefT = this.spotT = 0; this.raid = null; this.raidT = 170; this.wide = 0; this.inside = null; this.ground = null; this.follow = false; this.reefT = 0; this.claim = this.glowT = 0; this.rooting = this.hush = this.rival_ = false; this.prospect = this.site = null; this.hidden = 0; this.dens = []; this.roamT = 0; this.world.clearShelters(); this.zone = 'open'; this.world.setShore(false); this.finale = 0; this.fit = null; this.surge = null; this.shoalT = 3; this.swellMap(); this.world.setSea(null, true); this.world.setZone(ZONES.open, true); }
  // position on the big map, measured in body lengths so that it keeps its meaning as you grow
  geo(x, y) { const G = this.run?.geo, L = this.last, S = STAGE_R[this.stage]; return G && L ? { x: G.x + (x - L.x) / S, y: G.y + (y - L.y) / S } : { x: 0, y: 0 }; }
  zoneOf(x, y) { const g = this.geo(x, y); return zoneAt(g.x, g.y); }
  dropRock(o) { o.m.removeFromParent(); o.m.material.dispose(); }
  endMate() { this.mate?.model.dispose(); this.mate = null; }
  // nothing in the water but you, until hush is lifted
  empty() { for (const id of [...this.growing.keys()]) this.clearBed(id); this.grazed.clear(); this.bedT = 0; for (const c of [...this.cells]) if (!c.player) this.vanish(c); this.pellets = []; while (this.world.plants.length) this.world.removePlant(this.world.plants[0]); while (this.world.streams.length) this.world.removeStream(this.world.streams[0]); this.hush = true; }
  demo() { this.clear(); this.stage = 1; this.world.setStage(0, true); this.world.frame(0, 0, 0, this.viewHalf(), true); this.populate(true); }
  start(save) {
    this.clear(); this.run = save; wildlife(save.wild ||= newSeed()); save.grounds = loadGrounds(save.grounds, save.rivals); save.sea = loadSea(save.sea); this.loadHome(save); save.goliath = loadGoliath(save.goliath); this.stage = save.stage; this.time = 0; this.world.setStage(this.stage, true);
    this.last = { x: 0, y: 0 }; if (this.homeless) { const id = save.home.site = this.nearestSite(); save.home.at = [...SITES[id].at]; this.world.setOldReef(0, SITES[id].old); } else this.drawReef(); this.world.reef.grow = 1; this.zone = zoneAt(save.geo.x, save.geo.y); this.habitat(); this.world.setZone(this.localWater(ZONES[this.zone]), true); this.paintSea(true); this.spawnPlayer(0, 0); if (!save.taught) this.player.safe = 30; this.player.hp = this.player.max * clamp(save.hp ?? 1, .3, 1); this.world.frame(0, 0, 0, this.viewHalf(), true); this.populate(true); this.landClear();
  }
  spawnPlayer(x, y, heading = 0) {
    const R = this.run, r = this.playerRadius(), P = this.player = { player: true, name: 'you', r, x, y, vx: 0, vy: 0, h: heading, cool: 0, touch: 0, dash: 0, safe: 6, age: 0, effort: 0, ai: {}, look: { ...R.cell, parts: R.cell.parts.map(p => ({ ...p })) } };
    this.applyStats(P); P.hp = P.max; P.model = new CellModel(P.look); this.arm(P); this.world.scene.add(P.model.group); this.cells.push(P);
  }
  applyStats(P) {
    Object.assign(P, cellStats(this.run.cell)); P.mouths = []; P.max = 10 * weight(P.r) * P.tough; P.diet = P.meat && !P.plant ? 'meat' : 'plant';
    for (const p of this.run.cell.parts) for (const q of sides(p)) { if (PARTS[p.t].group === 'Mouths') P.mouths.push({ t: p.t, a: p.a * q }); }
  }
  fullness() { return clamp(this.run.growth / STAGE_NEED[this.stage], 0, 1); }
  playerRadius() { const r = STAGE_R[this.stage] * (1 + (FULL - 1) * this.fullness()); return this.surge ? this.surgeR(r) : r; }
  viewHalf() { const h = viewFor(this.run ? this.stage : 0, this.run ? this.fullness() : 0) * (this.run ? 1 : STAGE_R[this.stage]); return (this.surge ? this.surgeHalf(h) : h) * (this.run ? this.zoom : 1.1) * (this.player ? this.player.view : 1) * (1 + .3 * (this.wide || 0)); }
  get ref() { return this.player ? this.player.r : STAGE_R[this.stage]; }
  addCell(key, x, y) {
    const s = SPECIES[key], L = variants(key), look = L[Math.floor(Math.random() * L.length)], r = s.r * rand(.88, 1.14), c = { ...s, look, key, r, x, y, vx: 0, vy: 0, h: rand(0, 6.28), cool: 0, touch: 0, dash: 0, age: 0, effort: .3, turn: 3.2, food: rand(.2, .9), wound: 0, nerve: rand(.6, 1.4), ai: { state: 'wander', t: rand(0, .3), dir: rand(0, 6.28), tired: 0 } };
    c.max = c.hp = 10 * weight(r) * s.tough; c.power = s.power; c.spikes = s.spikes || (s.look.spikes || s.look.horns ? .7 : 0); this.arm(c); c.model = new CellModel(look); this.world.scene.add(c.model.group); this.cells.push(c); return c;
  }
  addPellet(kind, x, y, r, vx = 0, vy = 0) { return this.pellets.length < 230 && !!this.pellets.push({ kind, x, y, r, vx, vy, age: 0, spin: rand(0, 6.28), life: kind === 'meat' ? 50 : 1e9 }); }

  /* ---------- keeping the water populated around the camera ---------- */
  ring(first) {
    const W = this.world, a = rand(0, 6.283), k = first ? rand(.35, 1.75) : rand(1.2, 1.75), e = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    return { x: W.focus.x + Math.cos(a) * e * k * W.halfW, y: W.focus.y + Math.sin(a) * e * k * W.half };
  }
  populate(first) {
    this.gatherCoral(); if (this.hush) return;   // the scene at the start has the ocean to itself
    const W = this.world, S = STAGE_R[this.stage], far = (o, k) => Math.abs(o.x - W.focus.x) > W.halfW * k + o.r || Math.abs(o.y - W.focus.y) > W.half * k + o.r;
    const crowd = clamp(W.cam.aspect / 1.5, .55, 1.15) * (this.run ? clamp(Math.pow(this.zoom, .8), .85, 1.5) : 1);
    for (let i = this.cells.length - 1; i >= 0; i--) { const c = this.cells[i]; if (!c.player && !c.kin && !c.clan && !c.guard && !c.goliath && (far(c, c.roam ? 2.6 : 2.3) || (c.r < S * (c.small ? .1 : .3) && far(c, 1.05)))) { c.model.dispose(); this.cells.splice(i, 1); } }
    this.pellets = this.pellets.filter(p => p.on || p.life > 0 && !far(p, 2) && !(p.r < S * .09 && far(p, 1)));
    for (const p of [...W.plants]) if (!p.bed && (far(p, 2.4) || (p.r < S * 1.1 && far(p, 1.3)))) this.uproot(p);
    const add = n => { for (let i = 0; i < (first ? n : Math.min(n, 2)); i++) this.spawnWild(first); };
    const Z = this.water(this.zone); add(Math.round((this.homeless ? START.cells : 16) * crowd * (1 - this.landShare())) - this.cells.filter(c => !c.kin && !c.clan && !c.guard && !c.goliath && !c.small).length);
    if (this.run) this.beds(1); const greens = this.pellets.filter(p => p.kind === 'plant' && !p.on).length;
    for (let i = greens; i < BED.loose * crowd * Z.greens && (first || i < greens + 3); i += 3) { // a little algae drifts loose. Most of it grows on leaves, and thickest in the feeding beds (beds.js)
      const p = this.ring(first); for (let k = 0; k < 3; k++) this.addPellet('plant', p.x + rand(-1.7, 1.7) * S, p.y + rand(-1.7, 1.7) * S, S * rand(.24, .36)); }
    if (this.pellets.filter(p => p.kind === 'meat').length < 6 * Z.meat && Math.random() < .3 * Z.meat) { const p = this.ring(first); for (let k = 0; k < 3; k++) this.addPellet('meat', p.x + rand(-S, S), p.y + rand(-S, S), S * rand(.2, .3)); }
    for (let i = W.plants.filter(p => !p.bed).length; i < Z.plants; i++) { const p = this.ring(first), weeds = this.zoneOf(p.x, p.y) === 'forest', q = this.open(p.x, p.y, S); const w = W.addPlant(q.x, q.y, S * (weeds ? rand(3, 5.5) : rand(2, 3.4))); w.buds = weeds ? 2 : 3; if (first) w.s = 1; for (let k = 0; k < w.buds; k++) this.sprout(w); }
    for (const o of [...W.streams]) if (far(o, 1.6) || o.w < S * 3) W.removeStream(o);
    if (this.run) for (let i = W.streams.length; i < Z.currents; i++) { const p = this.ring(first), h = this.homePos(); if (hyp(p.x - h.x, p.y - h.y) < (this.homeR() || HOME.size[0] * S) + S * 20 || this.inReef(p.x, p.y, S * 16)) continue; W.addStream(p.x, p.y, rand(0, 6.28), S * rand(16, 24), S * rand(4, 6)); }
    for (const v of [...this.vents]) if (v.life < 0 || (v.stray && !SEAS[this.sea]?.poison) || far(v, 2.2) || v.r < S * 1.5) { v.life = 0; this.vents.splice(this.vents.indexOf(v), 1); }
    if (this.run) for (let i = this.vents.length; i < 7; i++) { const p = this.ring(first); if ((this.zoneOf(p.x, p.y) === 'vents' || (SEAS[this.sea]?.poison && this.zoneOf(p.x, p.y) === 'open' && this.geo(p.x, p.y).x - (this.run.home.at?.[0] || 0) > 34)) && !this.inReef(p.x, p.y, S * 6) && !(first && hyp(p.x, p.y) < S * 9) && !this.vents.some(v => hyp(v.x - p.x, v.y - p.y) < S * 9)) this.vents.push(Object.assign(W.addCloud(p.x, p.y, S * rand(3, 5), true), { stray: this.zoneOf(p.x, p.y) === 'open' })); }
  }
  spawnWild(first) {
    const S = this.ref, opts = []; let p = this.ring(first); for (let i = 0; i < 8 && this.landAt(p.x, p.y, 1.12); i++) p = this.ring(first); if (this.landAt(p.x, p.y, 1.12)) return; const zn = this.zoneOf(p.x, p.y), Z = this.water(zn); let hunters = 0, big = 0;
    for (const c of this.cells) if (!c.player && c.diet === 'meat') { hunters++; if (c.r > S * 1.15) big++; }
    for (const k in SPECIES) { const s = SPECIES[k], q = s.r / S, lim = s.scale || [.38, s.diet === 'meat' ? 2.15 : 2.7]; if (q < lim[0] || q > lim[1]) continue; if (s.home && !s.home[zn]) continue; if (s.behave === 'leech' && (!this.stage || this.cells.filter(c => c.key === k).length > 1)) continue; if ((s.behave === 'tend' || s.behave === 'thief' || k === 'colossus') && this.cells.some(c => c.key === k)) continue; if (s.diet === 'meat' && (hunters > (this.homeless ? 2 : SEAS[this.sea]?.hunters ? 7 : 5) || (q > 1.15 && big > (this.homeless ? 0 : this.level.big + (this.stage > 0))))) continue; opts.push([k, s.w * (s.home?.[zn] || 1) * (s.diet === 'meat' ? Z.hunters : 1) * (q < .85 ? 1.5 : q < 1.4 ? 1.2 : .7) * (s.diet === 'meat' && q > 1.15 && big < this.level.big && this.time > 12 && !this.homeless ? 5 : 1)]); }
    let t = Math.random() * opts.reduce((a, o) => a + o[1], 0), key = opts[0]?.[0]; for (const o of opts) { t -= o[1]; if (t <= 0) { key = o[0]; break; } }
    if (!key) return; const s = SPECIES[key]; if (this.solid.length) Object.assign(p, openSpot(p.x, p.y, s.r * 1.2, this.coralFor(s)));
    if (first && this.player && hyp(p.x - this.player.x, p.y - this.player.y) < S * 6 + s.r * 2) return;
    const n = s.school && s.r < S * 1.6 && !(this.homeless && s.power) ? 2 + Math.floor(rand(0, 2)) : 1, dir = rand(0, 6.28);
    for (let i = 0; i < n; i++) { const c = this.addCell(key, p.x + rand(-2, 2) * s.r * (n > 1), p.y + rand(-2, 2) * s.r * (n > 1)); c.ai.dir = dir; }
  }

  /* ---------- one step of time ---------- */
  update(dt) {
    this.time += dt; this.popT = (this.popT || 0) - dt; if (this.popT <= 0) { this.popT = .4; this.populate(); }
    const P = this.player, sc = PACE * Math.pow(this.ref, .85) * (SEAS[this.sea]?.slow || 1);
    if (P && !this.mate?.dance) this.drivePlayer(P, dt, sc);
    if (this.mate) this.driveMate(dt, sc); this.finds(dt);
    for (const c of this.cells) if (!c.player) this.think(c, dt, sc);
    for (const c of this.cells) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.cool -= dt; c.touch -= dt; c.dash -= dt; c.age += dt; if (c.reel > 0) c.reel -= dt; if (c.safe > 0) c.safe -= dt; if (c.wound > 0) c.wound -= dt;
    }
    powers.tick(this, dt); this.places(dt); this.gatherCoral(); this.regrow(dt); this.holdOn(dt); this.collide(); this.giants(dt); this.keepOut(); this.digest(dt); this.trails(dt); this.feed(dt);
    for (const cl of this.world.clouds) if (cl.wild) this.poison(cl, dt); else for (const c of this.cells) if (!c.player && !(P && this.pals(P, c)) && !c.immune && hyp(c.x - cl.x, c.y - cl.y) < cl.r + c.r * .5) { this.hurt(c, weight(this.ref) * (6 + 3 * (P?.toxin || 0)) * dt, P, true); c.sick = 5; c.ai.state = 'flee'; c.ai.from = cl; c.ai.hold = 1; }
    if (this.run) { this.beds(dt); this.growUp(dt); this.shoals(dt); } this.leaves(dt);
    for (const c of [...this.cells]) if (c.hp <= 0 && this.cells.includes(c)) this.die(c);   // a copy, as one death can remove other cells too
    this.animate(dt);
    if (this.player && !this.mate?.dance) this.vitals(dt);
  }
  poison(cl, dt) {
    if (cl.life <= 0) return; for (const c of this.cells) { if (c.immune || hyp(c.x - cl.x, c.y - cl.y) > cl.r * .82 + c.r * .3 || c.safe > 0) continue; c.hp -= c.max * dt * (c.player ? .11 / (1 + (c.toxin || 0)) : .05); c.model.flash = Math.max(c.model.flash, .3); c.sick = 3; if (c.player) { c.killer = 'poison'; this.emit('poison'); } else { c.by = null; c.ai.state = 'flee'; c.ai.from = cl; c.ai.hold = 1; } }
  }

  /* ---------- zones, currents and natural events ---------- */
  places(dt) {
    const W = this.world, P = this.player, sc = Math.pow(this.ref, .85);
    for (const o of W.streams) { const co = Math.cos(o.a), si = Math.sin(o.a), push = (c, k) => { const dx = c.x - o.x, dy = c.y - o.y, u = (dx * co + dy * si) / o.L, v = (-dx * si + dy * co) / o.w; if (Math.abs(u) > 1 || Math.abs(v) > 1) return; const f = (1 - v * v) * (1 - u * u * u * u) * k * dt; c.x += co * f; c.y += si * f; }; for (const c of this.cells) if (!c.arriving) push(c, sc * 3.6 * Math.min(1, this.ref / c.r + .2)); for (const p of this.pellets) push(p, sc * 3); }
    if (!this.run) return; const S = STAGE_R[this.stage], R = this.run; this.colony(dt);
    if (P) { R.geo.x += (P.x - this.last.x) / S; R.geo.y += (P.y - this.last.y) / S; this.last.x = P.x; this.last.y = P.y; }
    const z = zoneAt(R.geo.x, R.geo.y); if (z !== this.zone) { this.zone = z; this.site = null; W.setZone(ZONES[z]); const fresh = !R.zones.includes(z); if (fresh) { R.zones.push(z); R.dna += 15; } this.emit('zone', { ...ZONES[z], fresh }); }
    this.habitat(); this.hide(dt); this.roaming(dt); if (P && !this.mate && !this.raid && (this.eventT -= dt) <= 0) { this.eventT = rand(60, 95); this.happening(); }
  }
  happening(kind = this.cells.length > 28 || this.atHome ? 'bloom' : ['bloom', 'fall', 'herd'][Math.floor(Math.random() * 3)]) {   // herds pass by in open water, not through your home
    const S = STAGE_R[this.stage], q = this.ring(), P = this.player, x = P.x + (q.x - P.x) * .8, y = P.y + (q.y - P.y) * .8;
    if (kind === 'herd') { const L = Object.keys(SPECIES).filter(k => { const s = SPECIES[k]; return s.school && s.diet === 'plant' && s.r > S * .3 && s.r < S * 1.5 && !s.home; }); if (!L.length) kind = 'bloom'; else { const key = L[Math.floor(Math.random() * L.length)], a = Math.atan2(P.y - y, P.x - x) + rand(-.4, .4); for (let i = 0; i < 6; i++) { const c = this.addCell(key, x + rand(-4, 4) * S, y + rand(-4, 4) * S); c.ai.dir = c.h = a; c.food = .98; } } }
    const scatter = (kind, n, R) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * S * R; this.addPellet(kind, x + Math.cos(a) * d, y + Math.sin(a) * d, S * rand(.25, .4)); } };
    if (kind === 'bloom') scatter('plant', 24, 6); if (kind === 'fall') scatter('meat', 15, 3); this.emit('event', kind);
  }
  /* ---------- solid coral ---------- */
  // every outcrop and heart of the reefs in view, in the same units as the cells. Any reef in world.reefs is solid, whoever it belongs to
  gatherCoral() {
    const S = STAGE_R[this.stage], L = this.solid = [], B = this.bulk = []; this.lands = []; if (!this.run) return;
    for (const id in this.world.reefs) {
      const q = this.world.reefs[id], p = id === 'home' ? this.homePos() : this.reefPos(id), up = clamp(q.up ?? q.grow, 0, 1); let far = 0; if (!this.sees(p, STAGE_R[this.stage] * 26)) continue;
      this.lands.push({ id, x: p.x, y: p.y, R: id === 'home' ? this.homeR() : this.reefR(id) }); L.push({ x: p.x, y: p.y, r: HEART * S, heart: id }); for (const o of q.plan) for (const l of o.lobes) { L.push({ x: p.x + l.x * S, y: p.y + l.y * S, r: l.r * S * (o.k < q.from ? 1 : up), full: l.r * S }); far = Math.max(far, hyp(l.x, l.y) + l.r); }
      if (id === 'home') for (const s of this.solidBuilt(p, S)) { L.push(s); far = Math.max(far, (hyp(s.x - p.x, s.y - p.y) + s.r) / S); }
      B.push({ x: p.x, y: p.y, r: far * S });
    }
    this.gatherShelters();
  }
  // giants do not fit between the coral, so to them a reef is one big rock
  coralFor(c) { return !c.player && !c.kin && !c.clan && c.r > STAGE_R[this.stage] * 1.6 ? this.bulk : this.solid; }
  keepOut() {
    if (!this.solid.length) return; const P = this.player; const v = P ? hyp(P.vx, P.vy) : 0;
    for (const c of this.cells) if (!c.ai.on && !(c.player && this.mate?.dance)) pushOut(c, c.r * .9, c.player ? this.solid.filter(s => !s.heart || !this.run.rivals[s.heart] || this.run.rivals[s.heart].state === 'taken') : this.coralFor(c), c.r * .25, .4) && c.knock && this.jolt(c);   // touchHeart deals with you and rival hearts
    if (P && v - hyp(P.vx, P.vy) > P.r * 2.2 && !(P.bump > this.time)) { P.bump = this.time + .5; P.model.kick(-3); this.world.burst(P.x + Math.cos(P.h) * P.r, P.y + Math.sin(P.h) * P.r, '#ffe3c0', 7, P.r * 1.8, P.r * .14, .6); this.emit('bump'); }   // a soft knock, never a wound
    for (const p of this.pellets) pushOut(p, p.r, this.solid); for (const o of this.orbs) { o.vx = o.vy = 0; pushOut(o, o.r, this.solid); } for (const o of this.rocks) pushOut(o, o.r, this.solid);
    if (this.mate && !this.mate.dance) pushOut(this.mate, this.mate.r * .9, this.solid, this.mate.r * .25);
  }
  jolt(c) { const k = c.knock; c.knock = null; if (k.v > c.r * 3) c.model.dent(angle(Math.atan2(-k.ny, -k.nx) - c.h), clamp(k.v / c.r * .45, 0, 5)); }
  /* A territory belongs to its colony. Wild cells stay outside it, and leave if they find themselves in one.
     The exceptions: hunters already chasing you, whoever comes for newborns (prowl), raiders, and a guest now and then (visit). Friendly visitors can use `visit` too. */
  landAt(x, y, k = 1) { return this.lands.find(l => hyp(x - l.x, y - l.y) < l.R * k); }
  stranger(c) { return !c.player && !c.kin && !c.clan && !c.guard && !c.prowl && !c.roam && !c.goliath && !(c.visit > this.time); }
  // how much of the water around the camera is somebody's territory, so that the cells kept out do not crowd round the edge
  landShare() { const W = this.world; if (!this.lands.length) return 0; let n = 0; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (this.landAt(W.focus.x + i * .35 * W.halfW, W.focus.y + j * .35 * W.half)) n++; return n / 121; }
  // now and then a hunter wanders in, looks around for a while and goes
  visits(dt) {
    const P = this.player; if (!P || !this.atHome || this.raid || this.finale || this.mate || P.safe > 0 || (this.visitT -= dt * (this.homeSite?.visit || 1) * this.works.visit) > 0) return; this.visitT = this.level.visit * rand(.7, 1.3) / (SEAS[this.sea]?.hunters || 1); if (this.cells.some(c => c.prowl || c.visit > this.time)) return;
    const c = this.hunter(); if (c) { c.visit = this.time + 32; this.emit('visitor', c.name); }
  }
  // an open spot near a place that is not on top of another cell either, or arriving would shove that cell into the coral
  roomFor(x, y, r) {
    let best = null, most = -1e9; for (let i = 0; i < 24; i++) { const p = this.open(x + Math.cos(i * 2.4) * r * i * .3, y + Math.sin(i * 2.4) * r * i * .3, r); let gap = 1e9; for (const c of this.cells) gap = Math.min(gap, hyp(c.x - p.x, c.y - p.y) - c.r - r); if (gap >= 0) return p; if (gap > most) { most = gap; best = p; } }
    return best;
  }
  open(x, y, pad = this.ref) { return openSpot(x, y, pad, this.solid); }
  /* ---------- home territory ---------- */
  get homeless() { return !!this.run && !this.run.home.level; }   // a new game starts alone, with no home until you claim one
  homeR() { return this.homeless ? 0 : HOME.size[this.run.home.level - 1] * STAGE_R[this.stage]; }
  homePos() { const S = STAGE_R[this.stage], G = this.run.geo; const [hx, hy] = this.run.home.at || [0, 0]; return { x: this.last.x + (hx - G.x) * S, y: this.last.y + (hy - G.y) * S }; }
  inHome(x, y, k = 1) { if (!this.run) return false; const h = this.homePos(); return hyp(x - h.x, y - h.y) < this.homeR() * k; }
  get full() { return this.run.growth >= STAGE_NEED[this.stage]; }
  // growing up needs a full growth bar and a territory big enough for the next size
  checkReady() {
    const R = this.run; if (this.homeless) { if (this.full && !R.told) { R.told = R.lit = true; this.emit('needhome'); } return; }   // no young until there is somewhere to raise them
    if (R.growth >= STAGE_NEED[this.stage] * R.next) { R.next = NEXT(R, this.stage); if (!R.brood) { R.brood = true; this.emit('brood'); } }
    if (this.stage < 4 && !R.ready && this.full) { if (R.home.level >= this.stage + 2) { R.ready = true; this.emit('ready'); } else if (!R.told) { R.told = true; this.emit('needhome'); } }
  }
  get due() { return !this.homeless && !!(this.run?.ready || this.run?.brood); }   // young can be had at half growth and again at full growth
  lived(group, n = 1) { const L = this.run?.life; if (L) L[group] = (L[group] || 0) + n; }          // how this life was spent steers the mutations
  used(n, ...types) { const R = this.run; if (R) for (const t of types) if (R.cell.parts.some(p => p.t === t)) R.used[t] = (R.used[t] || 0) + n; }
  growReef() { const R = this.run, H = R.home, c = HOME.cost[H.level - 1]; if (!c || !this.player || !this.inHome(this.player.x, this.player.y)) return false; if (R.dna < c) { this.emit('poor', c - R.dna); return false; } R.dna -= c; H.level++; H.mates = Math.max(H.mates, Math.min(this.mateCap(), H.mates + 1)); this.bornT = 12; this.regrown(H.level - 1); H.hp = 100; const h = this.homePos(); this.world.addRing(h.x, h.y, this.homeR(), '#ffd0c0', 1.3); this.world.burst(h.x, h.y, '#ffb09a', 40, this.homeR() * .8, this.ref * .4, 1.6); this.emit('reef', H.level); this.checkReady(); return true; }
  // a cell built from an editor-style design: your mates, or members of a rival colony
  addMember(design, x, y, extra) {
    ({ x, y } = this.roomFor(x, y, STAGE_R[this.stage]));
    const s = cellStats(design), k = { ...s, r: STAGE_R[this.stage] * rand(.78, .95), x, y, vx: 0, vy: 0, h: rand(0, 6.28), cool: 0, touch: 0, dash: 0, age: 0, effort: .3, turn: 4, speed: Math.min(5, s.speed * .9), tough: s.tough * (extra.kin ? 1.6 : 1.1), power: Math.max(.6, s.power), spikes: s.spikes ? .6 : 0, toxin: 0, school: 0, food: .6, nerve: rand(.7, 1.3), role: ['guard', 'scout', 'forager'][this.cells.filter(c => c.kin).length % 3], wound: 0, diet: s.meat && !s.plant ? 'meat' : 'plant', look: { ...design, parts: design.parts.map(p => ({ ...p })) }, ai: { state: 'wander', t: 0, dir: rand(0, 6.28), tired: 0 }, ...extra };
    this.arm(k); k.max = k.hp = 10 * weight(k.r) * k.tough; k.model = new CellModel(k.look); this.world.scene.add(k.model.group); this.cells.push(k); return k;
  }
  // every reef mate is the family design with one small difference of its own
  addKin(x, y, extra) { return this.addPale(relative(this.run, extra?.gene), x, y, { name: 'mate', ...extra }); }
  addPale(c, x, y, extra) { const pale = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .72 + 255 * .28).toString(16).padStart(2, '0')).join(''); return this.addMember({ ...c, a: pale(c.a), b: pale(c.b) }, x, y, { kin: true, key: 'kin', ...extra }); }
  // newborns start small and soft, and take a minute to reach full size
  raise(c, up) { c.full = c.full || { r: c.r, tough: c.tough }; const k = 1 - up / GROW, f = c.hp / c.max; c.young = up > 0; c.r = c.full.r * (.5 + .5 * k); c.tough = c.full.tough * (.6 + .4 * k); c.max = 10 * weight(c.r) * c.tough; c.hp = f * c.max; }
  // a hunter smells the newborns and comes for them, once after each birth
  prowl() { const c = this.hunter(); if (c) { c.prowl = true; this.emit('prowl', c.name); } }
  // a hungry hunter of a fair size, just outside your reef
  hunter() {
    const h = this.homePos(), R = this.homeR(), S = STAGE_R[this.stage], keys = Object.keys(SPECIES).filter(k => { const s = SPECIES[k]; return s.diet === 'meat' && s.power && !s.behave && !s.split && !s.glow && s.r > S * .6 && s.r < S * 1.3; }); if (!keys.length) return;
    const a = rand(0, 6.28), c = this.addCell(keys[Math.floor(Math.random() * keys.length)], h.x + Math.cos(a) * R * 1.3, h.y + Math.sin(a) * R * 1.3); c.food = .2; c.ai.dir = a + Math.PI; return c;
  }
  prowlThink(c) {
    const A = c.ai; let t = null, bd = 1e9; for (const o of this.cells) if (o.young && o.hp > 0) { const d = hyp(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; t = o; } }
    A.t = .3; if (!t || c.hp < c.max * .3) { c.prowl = false; A.state = 'flee'; A.from = this.homePos(); A.target = null; A.hold = 6; A.tired = 20; if (t) this.emit('drivenoff'); return true; } if (A.target !== t) { A.chase = 0; A.curve = rand(-.5, .5); } A.state = 'hunt'; A.target = t; return true;
  }
  // the reef remembers its mates, so each keeps its difference when you swim away and come back
  syncKin() {
    const R = this.run, L = R.kin, slots = SLOTS[this.stage]; while (L.length > R.home.mates) { const i = L.findIndex(q => !this.cells.some(c => c.kid === q.id)); L.splice(Math.max(0, i), 1); }
    while (L.length < R.home.mates) L.push({ id: R.kid = (R.kid || 0) + 1, gene: newbornGene(familyCell(R), slots, L.map(q => q.gene)) }); return L;
  }
  settleHere(h) {
    const R = this.run, W = this.world, S = STAGE_R[this.stage]; Object.assign(R.home, { level: 1, hp: 100, mates: START.mates }); R.lit = false; this.rooting = false; this.prospect = null; this.claim = 0; R.told = false; this.raidT = 170; this.bornT = 25; this.drawReef(); W.reef.grow = 1; this.paintSea();
    const r = this.homeR(); for (let i = 0; i < 3; i++) W.addRing(h.x, h.y, r * (.5 + i * .35), i % 2 ? '#fff3c4' : '#ff9e85', 1 + i * .4); W.burst(h.x, h.y, '#ffd0c0', 50, r, S * .4, 1.8);
    const a = rand(0, 6.28); this.syncKin().forEach((q, i) => this.addKin(h.x + Math.cos(a + i * .5) * r * 1.5, h.y + Math.sin(a + i * .5) * r * 1.5, { kid: q.id, gene: q.gene, arriving: true, safe: 30 }));   // they swim in from outside, and nothing can hurt them until they have settled
    this.emit('home'); this.checkReady();
  }
  colony(dt) {
    if (this.homeless) { this.journey(dt); if (this.homeless) { this.colonies(dt); return; } }
    const H = this.run.home, W = this.world, h = this.homePos(), R = this.homeR(), P = this.player, seen = this.sees(h, R), S = STAGE_R[this.stage]; H.hp = Math.min(100, (H.hp ?? 100) + (this.raid?.here ? 0 : dt * 2)); W.placeReef('home', dt, h.x, h.y, S, R, H.hp / 100); W.reef.g.visible = seen;
    const kin = this.cells.filter(c => c.kin && !c.post); for (const c of kin) if (!seen && !c.follow && (Math.abs(c.x - W.focus.x) > W.halfW * 1.3 || Math.abs(c.y - W.focus.y) > W.half * 1.3)) this.vanish(c);
    for (const q of this.syncKin()) if (seen && this.mate?.kid !== q.id && !kin.some(c => c.kid === q.id)) { const a = rand(0, 6.28), d = rand(.2, .5) * R; this.addKin(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, { kid: q.id, gene: q.gene }); }
    for (const q of this.run.kin) if (q.up) { q.up = Math.max(0, q.up - dt * (this.held('shelf') ? 2 : 1) * (this.homeSite?.grow || 1) * this.works.grow); const c = this.cells.find(c => c.kid === q.id); if (c) this.raise(c, q.up); if (!q.up) { delete q.up; if (c) { c.model.kick(6); W.addRing(c.x, c.y, S * 2, '#ffc2de', .7); } this.emit('grown', { gene: q.gene, seen: !!c }); } }
    if (this.prowlT > 0 && P && seen && !this.raid && this.cells.some(c => c.young) && (this.prowlT -= dt) <= 0) this.prowl();
    if (this.run.elder && seen && !this.finale && !kin.some(c => c.elder)) { const k = this.addPale(this.run.elder, h.x + rand(-1, 1) * R * .3, h.y + rand(-1, 1) * R * .3, { elder: true, name: 'elder', role: 'guard' }); k.r = S * .98; k.tough *= 1.4; k.max = k.hp = 10 * weight(k.r) * k.tough; }
    if (H.mates < this.mateCap() && (this.bornT -= dt * this.works.hatch) <= 0) { this.bornT = 40; H.mates++; const q = this.syncKin().at(-1); q.up = GROW; if (seen) { const a = rand(0, 6.28), k = this.addKin(h.x + Math.cos(a) * S * 2, h.y + Math.sin(a) * S * 2, { kid: q.id, gene: q.gene }); k.model.kick(8); W.addRing(k.x, k.y, S * 2.2, '#ffc2de', .8); W.burst(k.x, k.y, '#ffe3f0', 14, S * 3, S * .3, 1); } this.emit('born', seen); }
    this.atHome = !!P && hyp(P.x - h.x, P.y - h.y) < R; const own = this.inside && this.run.rivals[this.inside], safe = this.atHome || (own && (own.state === 'taken' || own.mood >= ALLY)) || this.held(this.ground) || this.shared(this.ground); if (safe && P) P.hp = Math.min(P.max, P.hp + P.max * .035 * dt);
    for (const c of kin) { c.hp = Math.min(c.max, c.hp + c.max * .03 * dt); c.food = Math.max(c.food, .35); }
    this.homestead(dt); this.colonies(dt); this.grounds(dt); this.branches(dt); this.seas(dt); if (!this.finale) this.raids(dt); this.visits(dt); this.ending(dt);
  }
  sees(p, R) { const W = this.world; return Math.abs(p.x - W.focus.x) < W.halfW * 1.6 + R && Math.abs(p.y - W.focus.y) < W.half * 1.6 + R; }
  vanish(c) { const i = this.cells.indexOf(c); if (i < 0) return; c.model.dispose(); this.cells.splice(i, 1); }

  /* ---------- the ending ---------- */
  shorePos() { const S = STAGE_R[this.stage], G = this.run.geo; return { x: this.last.x + (SHORE.at[0] - G.x) * S, y: this.last.y + (SHORE.at[1] - G.y) * S }; }
  ending(dt) {
    const R = this.run, P = this.player, W = this.world, S = STAGE_R[this.stage]; if (!R.called && !R.won) return; const p = this.shorePos(), z = SHORE.size * S; if (!this.sees(p, z)) { W.setShore(false); return; } W.setShore(true); W.placeShore(dt, p.x, p.y, z);
    if (!R.won && P && !this.mate && hyp(P.x - p.x, P.y - p.y) < SHORE.reach * S) { R.won = true; this.raid = null; this.finish(p); this.emit('win'); }
  }
  finish(p) { // hunters slip away, and your family comes to see you off
    const P = this.player, S = P.r; this.finale = .01; P.safe = 1e9; P.hp = P.max; for (const c of this.cells) if (c.diet === 'meat' && c.power && !c.player && !c.kin) { c.ai.state = 'flee'; c.ai.from = P; c.ai.target = null; c.ai.hold = 20; c.ai.tired = 40; }
    const have = this.cells.filter(c => c.kin && hyp(c.x - P.x, c.y - P.y) < S * 9); for (let i = have.length; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .45, k = this.addKin(P.x + Math.cos(a) * S * 5, P.y + Math.sin(a) * S * 5, { follow: true }); k.guest = true; }
  }
  endFinale() { this.finale = 0; if (this.player) this.player.safe = 6; for (const c of this.cells.filter(c => c.guest)) this.vanish(c); }

  /* ---------- rival colonies ---------- */
  reefPos(id) { if (id === 'goliath') return this.goliathPos(); const S = STAGE_R[this.stage], G = this.run.geo, [x, y] = (RIVALS[id] || GROUNDS[id]).at; return { x: this.last.x + (x - G.x) * S, y: this.last.y + (y - G.y) * S }; }
  reefR(id) { return HOME.size[(GROUNDS[id] ? GROUND.level : this.run.rivals[id].level) - 1] * STAGE_R[this.stage]; }
  inReef(x, y, pad = 0) { return !!this.run && Object.keys({ ...RIVALS, ...GROUNDS }).some(id => { const p = this.reefPos(id); return hyp(x - p.x, y - p.y) < this.reefR(id) + pad; }); }
  pals(a, b) { const us = c => { const id = c.clan || c.champ; return c.player || c.kin || (id && this.run && this.run.rivals[id].mood >= ALLY && !c.raider); }; return (us(a) && us(b)) || (!!a.clan && a.clan === b.clan); }
  addGuard(id, x, y, extra) { const n = RIVALS[id], q = this.run.rivals[id], c = this.addMember(this.design(id), x, y, { clan: id, key: 'clan-' + id, name: n.name, glow: n.glow, ...this.lessons(id), ...extra }); c.r *= 1 + q.level * .035; c.max = c.hp = 10 * weight(c.r) * c.tough; return c; }
  offend(id, c, by) { const q = this.run.rivals[id]; if (q.state !== 'rival' || (by.kin && !by.follow)) return; const was = q.mood; if (this.time - (this.lastHurt || -9) > 1.2) { this.lastHurt = this.time; q.mood = Math.max(-100, q.mood - (c.raider ? 2 : 14)); } else return; if (was > HOSTILE && !c.raider) this.emit(q.mood <= HOSTILE ? 'angered' : 'warned', id); }
  colonies(dt) {
    const W = this.world, P = this.player, S = STAGE_R[this.stage], R = this.run; let inside = null; if ((this.reefT -= dt) <= 0) this.reefT = 1;
    for (const id in RIVALS) {
      const q = R.rivals[id], D = RIVALS[id], p = this.reefPos(id), rr = this.reefR(id), seen = this.sees(p, rr), mine = q.state === 'taken', cap = 2 + q.level; if (P && hyp(P.x - p.x, P.y - p.y) < rr) inside = id;
      if (mine) { R.dnaBit = (R.dnaBit || 0) + dt / 7; if (R.dnaBit >= 1) { R.dna += Math.floor(R.dnaBit); R.dnaBit %= 1; } } else { // rivals slowly grow and recover while you are elsewhere
        if (inside !== id && q.mood < RIVALS[id].mood) q.mood = Math.min(RIVALS[id].mood, q.mood + dt * .12); q.age = (q.age || 0) + dt; if (q.age > 260 && inside !== id) { q.age = 0; if (q.level < Math.min(5, this.stage + 2)) { q.level++; W.clearReef(id); } } if (inside !== id) { q.hp = Math.min(100, q.hp + dt * 1.2); q.regen = (q.regen || 0) + dt; if (q.regen > 40 && q.guards < cap) { q.regen = 0; q.guards++; } } }
      const folk = this.cells.filter(c => mine ? c.post === id : c.clan === id && !c.raider && !c.helper);
      if (!seen) { if (W.reefs[id]) W.clearReef(id); for (const c of folk) this.vanish(c); continue; }
      if (!W.reefs[id]) { W.setReef(q.level, id, D.coral, mine ? '#ff9e85' : D.line, mine ? ['#ff7f6b', '#ffe3d6'] : D.coral[0]); W.reefs[id].grow = .6; W.reefs[id].pulse = 0; }
      W.placeReef(id, dt, p.x, p.y, S, rr, q.hp / 100); if (!q.met && P && Math.abs(p.x - P.x) < W.halfW * .9 + rr && Math.abs(p.y - P.y) < W.half * .9 + rr) { q.met = true; R.dna += 10; this.emit('met', id); }
      for (let i = folk.length; i < (mine ? (this.settledAt(id) ? 0 : 2) : q.guards); i++) { const a = rand(0, 6.28), d = rand(.2, .6) * rr, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; mine ? this.addKin(x, y, { post: id }) : this.addGuard(id, x, y); }
      for (const c of folk) { c.food = Math.max(c.food, .4); if (inside !== id) c.hp = Math.min(c.max, c.hp + c.max * .02 * dt); }
      if (P && !mine) this.touchHeart(id, p, S);
    }
    if (inside !== this.inside) { this.inside = inside; this.emit('border', inside); }
  }
  // the heart of a rival reef is solid; bite it or ram it to break their hold
  touchHeart(id, p, S) { const P = this.player, q = this.run.rivals[id], dx = P.x - p.x, dy = P.y - p.y, d = hyp(dx, dy) || .01, lim = P.r + S * 1.1; if (d > lim * 1.08) return; const nx = dx / d, ny = dy / d, v = -(P.vx * nx + P.vy * ny); if (d < lim) { P.x = p.x + nx * lim; P.y = p.y + ny * lim; if (v > 0) { P.vx += nx * v * 1.4; P.vy += ny * v * 1.4; } } if (q.mood >= ALLY) return;
    if (P.dash > 0 && P.cool <= 0 && v > 0) { P.cool = .5; P.model.kick(-6); this.hitHeart(id, 9, P); } else if (P.power && P.cool <= 0 && P.mouths.some(m => BITES[m.t] && Math.cos(Math.atan2(-ny, -nx) - P.h - m.a) > .5)) { P.cool = .5; P.model.open = 1; P.model.kick(3.5); this.hitHeart(id, 6 * P.power, P); } }
  hitHeart(id, n, by) {
    if (GROUNDS[id]) { const q = this.run.grounds[id], p = this.reefPos(id), S = STAGE_R[this.stage]; if (q.state !== 'yours') return; q.hold -= n; if (this.world.reefs[id]) this.world.reefs[id].hit = 1; this.world.burst(p.x, p.y, '#ff9e85', 6, S * 2.4, S * .2, .6); if (q.hold <= 0) this.loseGround(id, by.clan); return; }
    const W = this.world, home = id === 'home', q = home ? this.run.home : this.run.rivals[id], p = home ? this.homePos() : this.reefPos(id), S = STAGE_R[this.stage]; if (!home && (q.state === 'taken' || q.mood >= ALLY)) return;
    if (!home) { if (this.cells.some(c => c.clan === id && !c.raider)) { n *= .2; if (by.player) this.emit('shielded'); } if (q.mood > HOSTILE - 5) { if (q.mood > HOSTILE) this.emit('angered', id); q.mood = HOSTILE - 20; } }
    q.hp -= n; if (W.reefs[id]) W.reefs[id].hit = 1; const a = Math.atan2(by.y - p.y, by.x - p.x); W.burst(p.x + Math.cos(a) * S, p.y + Math.sin(a) * S, home ? '#ff9e85' : RIVALS[id].line, 6, S * 2.4, S * .2, .6); if (by.player) { this.emit('crack'); W.shake = Math.max(W.shake, .5); }
    if (q.hp > 0) return; if (home) this.loseRaid(); else this.capture(id);
  }
  capture(id) {
    const q = this.run.rivals[id], p = this.reefPos(id), S = STAGE_R[this.stage], W = this.world, g = 50 + q.level * 25; q.state = 'taken'; q.hp = 100; q.guards = 0; this.run.dna += g; for (const c of this.cells) if (c.clan === id) { c.gone = this.time + 5; c.ai.t = c.ai.hold = 0; }
    W.clearReef(id); W.shake = 1; for (let k = 0; k < 3; k++) W.addRing(p.x, p.y, this.reefR(id) * (.5 + k * .3), k % 2 ? '#fff3c4' : '#ff9e85', .9 + k * .4); W.burst(p.x, p.y, '#ffd0c0', 60, S * 9, S * .5, 1.8); const L = this.locked(); if (L.length) this.addOrb(L[Math.floor(Math.random() * L.length)], p.x + S * 3, p.y); this.freeGrounds(id); this.emit('captured', { id, g }); this.settled();
  }
  // G inside a rival reef: a present improves their opinion of you
  favour() { const q = this.inside && this.run.rivals[this.inside]; if (q && q.state === 'rival' && q.mood > HOSTILE && q.mood < ALLY) { q.mood = Math.min(ALLY, q.mood + 7); this.emit('favour', this.inside); if (q.mood >= ALLY) { this.emit('gift', { id: this.inside, ally: true }); this.settled(); } } }
  gift() { const id = this.inside, q = id && this.run.rivals[id]; if (!q || q.state === 'taken' || q.mood >= ALLY) return false; const c = giftCost(q.level); if (this.run.dna < c) { this.emit('poor', c - this.run.dna); return false; } this.run.dna -= c; const kind = this.struggling(id); q.mood = Math.min(100, q.mood + (kind ? 64 : 32)); q.truce = this.time + 12; const p = this.reefPos(id), S = this.ref; this.world.addRing(p.x, p.y, S * 5, '#ffc2de', 1); for (const c of this.cells) if (c.clan === id) { this.world.burst(c.x, c.y, '#ff9fcb', 5, S * 1.5, S * .25, 1); c.ai.state = 'wander'; c.ai.target = null; } this.emit('gift', { id, ally: q.mood >= ALLY, kind }); if (q.mood >= ALLY) this.settled(); return true; }
  settled() { const R = this.run; if (!R.united && Object.values(R.rivals).every(q => q.state === 'taken' || q.mood >= ALLY)) { R.united = true; R.dna += 200; this.emit('united'); } }
  rally() { const list = this.cells.filter(c => c.kin && !c.post && !c.young && !c.elder); if (!list.length) return false; this.follow = !this.follow; for (const c of list) { c.follow = this.follow; c.ai.t = 0; c.model.kick(4); } this.emit('rally', this.follow); return true; }

  /* ---------- raids on your reef and your grounds ---------- */
  raids(dt) {
    const R = this.run, Q = this.raid, P = this.player, S = STAGE_R[this.stage]; if (!P) return;
    if (!Q) {
      if (this.stage < 1 || this.inside || (this.raidT -= dt * (this.homeSite?.raid || 1) * this.works.raid) > 0) return; const foes = Object.keys(RIVALS).filter(id => { const q = R.rivals[id]; return q.state === 'rival' && q.mood <= HOSTILE; }); this.raidT = rand(200, 280); if (!foes.length) return;
      const id = foes[Math.floor(Math.random() * foes.length)], at = this.pickTarget(), l = R.rivals[id].level; this.raid = at === 'home' ? { id, at, n: Math.min(5, 1 + l), t: 55, here: false } : { id, at, n: Math.min(4, 1 + Math.ceil(l / 2)), t: 90, here: false }; this.emit('raid', { id, at }); return;
    }
    const home = Q.at === 'home', { p: h, R: rr } = this.raidPlace(), seen = this.sees(h, rr); Q.t -= dt; const mob = this.cells.filter(c => c.raider);
    if (!Q.here) {
      if (seen && Q.t < (home ? 47 : 82)) { Q.here = true; Q.t = 100; const [x, y] = RIVALS[Q.id].at, [u, v] = home ? [0, 0] : GROUNDS[Q.at].at, a = Math.atan2(y - v, x - u); for (let i = 0; i < Q.n; i++) this.addGuard(Q.id, h.x + Math.cos(a + (i - Q.n / 2) * .16) * rr * 1.35, h.y + Math.sin(a + (i - Q.n / 2) * .16) * rr * 1.35, { raider: true }); for (const id in RIVALS) if (R.rivals[id].state === 'rival' && R.rivals[id].mood >= ALLY) for (let i = 0; i < 2; i++) this.addGuard(id, h.x + rand(-5, 5) * S, h.y + rand(-5, 5) * S, { helper: true }); this.emit('raidhere', { id: Q.id, at: Q.at }); }
      else if (Q.t <= 0) { if (!home) { this.fightAlone(); return; } const guards = R.home.mates - this.cells.filter(c => c.follow).length + this.works.guards * .5; if (guards + R.home.level * .5 >= Q.n * 1.15) { R.home.mates = Math.max(1, R.home.mates - 1); this.endRaid(); this.emit('heldoff'); } else this.loseRaid(); } return; }
    if (!mob.length) { const g = 12 * Q.n; R.dna += g; this.endRaid(); this.emit('repelled', g); this.learn(Q.id); } else if (Q.t <= 0) { this.endRaid(); this.emit('retreat'); } else if (!seen) { Q.here = false; Q.n = mob.length; Q.t = Math.min(Q.t, 20); for (const c of this.cells.filter(c => c.raider || c.helper)) this.vanish(c); }
  }
  endRaid() { const from = this.raidPlace().p; this.raid = null; for (const c of this.cells.filter(c => c.raider || c.helper)) { c.raider ? (c.ai.state = 'flee', c.ai.from = from, c.ai.hold = 99, c.gone = this.time + 6) : this.vanish(c); } }
  loseRaid() { const R = this.run, H = R.home, lost = Math.min(90, Math.floor(R.dna * .25)), id = this.raid?.id, drop = H.level > this.stage + 1; R.dna -= lost; H.hp = 60; H.mates = Math.max(1, H.mates - 1); if (drop) { H.level--; this.regrown(H.level + 1); } H.mates = Math.min(H.mates, this.room()); this.world.shake = 1; this.endRaid(); this.emit('sacked', { id, lost, drop }); }
  // how members of a rival colony behave: guard, raid, or live and let live
  clanThink(c) {
    const A = c.ai, id = c.clan, q = this.run.rivals[id], P = this.player, S = this.ref, home = c.raider || c.helper, { p, R: rr } = home ? this.raidPlace() : { p: this.reefPos(id), R: this.reefR(id) }, calm = q.truce > this.time; if (c.gone) { if (this.time > c.gone) { this.vanish(c); return true; } A.state = 'flee'; A.from = p; A.target = null; A.t = .5; return true; }
    const angry = c.raider || (q.mood <= HOSTILE && !calm); let foe = null, bd = 1e9, onP = 0; for (const o of this.cells) if (o !== c && o.clan === id && o.ai.target === P) onP++;
    for (const o of this.cells) { if (o === c || o.hp <= 0 || this.pals(c, o) || o.behave) continue; const us = o.player || o.kin; if (us ? !angry || (o.player && (o.safe > 0 || onP >= 3)) : !(o.raider || (o.clan && c.helper) || (o.diet === 'meat' && o.power && !o.clan && o.r < c.r * 1.9 && !(o.fog > .4)))) continue; if (!home && hyp(o.x - p.x, o.y - p.y) > rr * 1.12) continue; const d = hyp(o.x - c.x, o.y - c.y) * (o.player ? .8 : 1); if (d < bd) { bd = d; foe = o; } }
    A.t = rand(.25, .4); if (foe && bd < rr * 1.6 && !(c.raider && bd > S * 7)) { A.state = 'hunt'; A.target = foe; if (A.chase > 7) A.chase = 0; return true; }
    A.target = null; if (c.raider) { A.state = 'heart'; A.id = this.raid?.at || 'home'; A.goal = p; return true; }
    if (hyp(c.x - p.x, c.y - p.y) > rr * .8) { A.state = 'wander'; A.dir = Math.atan2(p.y - c.y, p.x - c.x) + rand(-.4, .4); A.t = .6; return true; } return false;
  }

  // mates graze near the reef and gang up on hunters that come too close
  // each has a job: guards stay close and defend, scouts range ahead and warn, foragers feed. all back off when badly hurt
  kinThink(c) {
    if (c.away) return this.awayThink(c); const P = this.player, A = c.ai, S = this.ref, out = c.follow && P, h = c.post ? this.reefPos(c.post) : this.homePos(), R = c.post ? this.reefR(c.post) : this.homeR(), mid = out ? P : h, role = c.role || 'guard', reach = out ? S * (role === 'forager' ? 5 : 7.5) : R * 1.1, f = c.hp / c.max; A.t = rand(.22, .4);
    if (c.young) { A.target = null; A.beat = (A.beat ?? rand(0, 6.28)) + .03; A.state = 'follow'; const n = this.cradle(c), R2 = n.r || S * 2.4; A.goal = { x: n.x + Math.cos(A.beat) * R2, y: n.y + Math.sin(A.beat) * R2 }; return true; }   // newborns keep close to the heart of the reef, or to a nursery
    if (c.arriving) { if (hyp(c.x - h.x, c.y - h.y) < R * .8) c.arriving = false; else { A.target = null; A.state = 'follow'; A.goal = { x: h.x, y: h.y }; return true; } }
    if (out && this.swarmThink(c)) return true;
    if (f < .3 * c.nerve) A.back = true; else if (f > .65) A.back = false; let foe = null, bd = 1e9, big = null;
    for (const o of this.cells) { if (o.player || this.pals(c, o) || o.fog > .4) continue; const bad = o.guard ? !!out && !!this.foeOf(o) : o.clan ? o.raider || (out && this.run.rivals[o.clan].mood <= HOSTILE) : o.diet === 'meat' && (o.power || o.behave === 'leech' || o.loot); if (!bad) continue; const dm = hyp(o.x - mid.x, o.y - mid.y); if (o.r > c.r * 1.35 && o.power && dm < S * 13 && (!big || o.r > big.r)) big = o; if (dm > reach) continue;
      const after = o.ai.target === P || o.ai.target?.kin, help = this.cells.filter(k => k !== c && k.kin && k.ai.target === o).length; if (o.r > c.r * (out ? 1.25 : 1.9) && !after && help < 1) continue; if (o.r > c.r * 2.6) continue; if (help > 2) continue;   // do not all mob the same target
      const d = hyp(o.x - c.x, o.y - c.y) * (o.ai.target === P ? .5 : 1) * (1 + help * .35); if (d < bd) { bd = d; foe = o; } }
    if (A.back) { A.target = null; const a = foe ? Math.atan2(mid.y - foe.y, mid.x - foe.x) : (out ? P.h : 0) + Math.PI; A.state = 'follow'; A.goal = { x: mid.x + Math.cos(a) * S * 4, y: mid.y + Math.sin(a) * S * 4 }; return true; }
    if (foe) { if (A.target !== foe) A.curve = rand(-.6, .6); A.state = 'hunt'; A.target = foe; A.chase = 0; return true; } A.target = null;
    if (out) {
      const q = this.inside && this.run.rivals[this.inside]; if (q && q.state === 'rival' && q.mood <= HOSTILE) { A.state = 'heart'; A.id = this.inside; A.goal = this.reefPos(this.inside); return true; }
      if (role === 'scout' && big && big.ai.target !== P && (this.spotT || 0) < this.time && hyp(big.x - P.x, big.y - P.y) > S * 4) { this.spotT = this.time + 25; c.model.kick(6); this.emit('spotted', { name: big.name, x: c.x, y: c.y }); }
      if (role === 'forager') { let best = null, b2 = S * 5; for (const p of this.pellets) if (p.kind === c.diet && hyp(p.x - P.x, p.y - P.y) < S * 7) { const d = hyp(p.x - c.x, p.y - c.y); if (d < b2) { b2 = d; best = p; } } if (best) { A.state = 'graze'; A.food = best; c.food = Math.min(c.food, .8); return true; } }
      const crew = this.cells.filter(k => k.kin && k.follow && (k.role || 'guard') === role), n = crew.indexOf(c), s = n % 2 ? -1 : 1, [ang, dist] = role === 'scout' ? [.55, 5.5] : role === 'forager' ? [2.5, 4] : [1.5, 3], a = P.h + s * (ang + Math.floor(n / 2) * .5) + Math.sin(this.time * .5 + c.r * 9) * .35, D = S * (dist + Math.floor(n / 2) * 1.3);
      A.goal = { x: P.x + Math.cos(a) * D + P.vx * .5, y: P.y + Math.sin(a) * D + P.vy * .5 }; A.state = 'follow'; return true;
    }
    if (role === 'guard') { A.beat = A.beat ?? rand(0, 6.28); A.beat += .035; A.state = 'follow'; A.goal = { x: h.x + Math.cos(A.beat) * R * .72, y: h.y + Math.sin(A.beat) * R * .72 }; return true; }   // patrols the edge of the reef
    if (hyp(c.x - h.x, c.y - h.y) > R * .85) { A.state = 'wander'; A.dir = Math.atan2(h.y - c.y, h.x - c.x) + rand(-.4, .4); A.t = .6; return true; } return false;
  }

  // a well-fed cell pinches in two
  divide(c) { const a = c.h + Math.PI / 2, k = this.addCell(c.key, c.x + Math.cos(a) * c.r * .7, c.y + Math.sin(a) * c.r * .7); Object.assign(k, { r: c.r, max: c.max, hp: c.hp, age: .35, h: c.h, vx: Math.cos(a) * c.r * 2, vy: Math.sin(a) * c.r * 2 }); k.food = c.food = .35; c.vx -= k.vx; c.vy -= k.vy; k.ai.dir = c.ai.dir; c.model.kick(8); k.model.kick(8); this.world.addRing(c.x, c.y, c.r * 1.8, c.look.a, .6); this.divisions++; }
  glow(dt) { // camouflage, and everything that shines in the dark
    const W = this.world, D = W.dark, P = this.player;
    for (const c of this.cells) {
      if (c.behave === 'ambush') { const hide = c.ai.state === 'wander' && !(c.ai.tired > 0) ? .74 : 0; c.fog = (c.fog || 0) + (hide - (c.fog || 0)) * Math.min(1, dt * (hide ? 1.2 : 9)); c.model.setFog(c.fog); }
      if (c.glow) { const q = c.lure ? 1.5 : 0; W.light(c.x + Math.cos(c.h) * c.r * q, c.y + Math.sin(c.h) * c.r * q, c.r * (c.lure ? 1.3 : 3.2), c.glow, (.25 + .75 * D) * (.75 + .25 * Math.sin(this.time * 2 + c.age)) * (c.lure ? 1 : .55)); }
    }
    this.homeLights(); for (const o of this.orbs) W.light(o.x, o.y, o.r * 5, '#ffd75c', .5 + .3 * D); for (const o of this.rocks) W.light(o.x, o.y, o.r * 4, '#ffcf5c', .3 + .5 * D);
    if (P && this.run) for (const c of this.cells) if (c.weak != null && !c.player && !(c.fog > .4) && !this.pals(P, c)) { const d = hyp(c.x - P.x, c.y - P.y) - c.r, far = P.r * (5 + 4 * Math.min(2, P.feelers || 0)); if (d < far) { const a = c.h + c.weak; W.spot(c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r, clamp(c.r * .42, P.r * .3, P.r * .9), Math.min(1, (far - d) / P.r)); } }
    W.spotsDone();
    if (D > .3) for (const p of this.pellets.slice(0, 45)) W.light(p.x, p.y, p.r * 3.4, p.kind === 'meat' ? '#ff5a6e' : '#8dff5a', .55 * D);
    if (P) { const q = W.toScreen(P.x, P.y); W.darkU.uP.value.set(q.x / innerWidth * 2 - 1, 1 - q.y / innerHeight * 2); if (P.lamp) W.light(P.x, P.y, P.r * (4 + P.lamp), '#ffe9a8', .16 + .3 * D); W.darkU.uR.value = .95 * (1 + .28 * Math.min(2, P.lamp || 0)) * (this.held('glimmer') ? 1.35 : 1) * P.view * P.view * 7.6 * STAGE_R[this.stage] / W.half; } W.lightsDone();
  }
  animate(dt) {
    const W = this.world;
    for (const c of this.cells) {
      c.model.mood = c.player ? (this.hunted > 0 ? 1 : 0) : c.ai.state === 'flee' ? 1 : c.ai.state === 'hunt' ? -1 : 0;
      const t = c.ai.target && c.ai.target.hp > 0 ? c.ai.target : null, lx = c.player ? this.input.x : t ? t.x - c.x : Math.cos(c.h), ly = c.player ? this.input.y : t ? t.y - c.y : Math.sin(c.h), co = Math.cos(c.h), si = Math.sin(c.h);
      c.model.update(dt, c.r * this.drawnAt(c) * Math.min(1, .15 + c.age * 1.6), c.x, c.y, 0, c.h, c.effort, lx * co + ly * si + .001, -lx * si + ly * co);
    }
    this.glow(dt); this.animateHome(dt);
    this.hunted = this.player ? (this.threats().length ? .5 : Math.max(0, (this.hunted || 0) - dt)) : 0;
    for (const o of this.rocks) { o.m.position.set(o.x, o.y, 0); o.m.rotation.set(Math.sin(this.time * .3) * .5, this.time * .25, this.time * .2 + o.spin); o.m.scale.setScalar(o.r * (1 + o.hit * .12)); o.m.material.uniforms.uFlash.value = o.hit; o.hit = Math.max(0, o.hit - dt * 4); }
    for (const o of this.orbs) { const k = Math.min(1, o.age * 2.5), R = o.r * k * (1 + Math.sin(this.time * 4) * .06); o.m.b.update(dt, 1, 0, 0, 0, this.time * .5, .1); o.m.g.position.set(o.x, o.y, Math.sin(this.time * 2) * o.r * .2); o.m.g.scale.setScalar(R); }
    if (this.mate) { const m = this.mate; m.model.update(dt, m.r, m.x, m.y, 0, m.h, m.eff, 1, 0); }
    W.drawPellets(this.pellets);
  }
  // swimming with weight: turning takes effort to start and stop, the body slides through corners, and each tail beat gives a small push
  swim(c, to, v, dt, turn, accel, sharp = 1) {
    const loose = c.reel > 0 ? .3 : 1; accel *= loose * loose;   // thrown off balance: it drifts and spins for a moment before it can swim properly
    const m = clamp(Math.pow(c.r / this.ref, .6), .65, 2.2), off = to == null ? 0 : angle(to - c.h), rate = turn / Math.pow(m, .6); c.spin = c.spin || 0; const want = clamp(off * 3.4, -rate, rate) * sharp; c.spin += (want - c.spin) * (1 - Math.exp(-dt * 6.5 * loose / m)); c.h += c.spin * dt;
    const co = Math.cos(c.h), si = Math.sin(c.h); let f = c.vx * co + c.vy * si, l = -c.vx * si + c.vy * co; const beat = 1 + .2 * Math.sin(c.model.phase), w = v * beat * (.62 + .38 * Math.max(0, Math.cos(off)));
    f += (w - f) * (1 - Math.exp(-dt * accel * (w > f ? 1 : .55) / m)); l *= Math.exp(-dt * 2.3 * (1 + .45 * Math.min(3, c.fins || 0)) / m); c.vx = co * f - si * l; c.vy = si * f + co * l; c.model.slip = clamp(-l / (c.r * 9), -.35, .35);
  }
  drivePlayer(P, dt, sc) {
    const I = this.input, m = Math.min(1, hyp(I.x, I.y)); P.spent = Math.max(0, (P.spent || 0) - dt); if (!P.spent) this.run.energy = clamp(this.run.energy + dt * DASH.back * (this.run.hunger > 10 ? 1 : DASH.starving), 0, 100);
    if (I.dash) { I.dash = false; if (P.dash < -.25 && this.spend(P.dashCost)) { P.dash = DASH.time; P.spent = DASH.tired; const v = P.speed * sc * P.dashPow, bx = P.x - Math.cos(P.h) * P.r, by = P.y - Math.sin(P.h) * P.r; P.vx = Math.cos(P.h) * v; P.vy = Math.sin(P.h) * v; P.model.kick(5); this.lived('Movement'); this.used(2, 'jet', 'flagellum'); this.emit('dash'); this.world.burst(bx, by, '#e8fffb', 14, P.r * 2.5, P.r * .3); this.world.addRing(bx, by, P.r * 1.5, '#dffff6', .45); } }
    if (I.toxin) { I.toxin = false; if (P.toxin && this.spend(30)) { this.world.addCloud(P.x - Math.cos(P.h) * P.r, P.y - Math.sin(P.h) * P.r, P.r * (2 + .5 * P.toxin)); P.model.kick(-4); this.lived('Abilities'); this.used(4, 'toxin'); this.emit('toxin'); } }
    if (I.zap) { I.zap = false; if (P.zap && this.spend(45)) { const R = P.r * (3.2 + .6 * P.zap); this.world.addRing(P.x, P.y, R, '#fff27a', .55, 1); P.model.kick(5); this.world.shake = Math.max(this.world.shake, .6); this.lived('Abilities'); this.used(4, 'zap'); this.emit('zap'); for (const c of [...this.cells]) if (c !== P && !this.pals(P, c) && hyp(c.x - P.x, c.y - P.y) < R + c.r * .6) { this.how = 'shock'; this.hurt(c, weight(P.r) * 3.2 * P.zap, P); this.how = null; c.ai.stun = c.steady ? .6 : 2.4; c.ai.state = 'wander'; c.ai.target = null; } } }
    powers.act(this, P); const cold = SEAS[this.sea]?.slow, v = P.speed * sc * m * (cold ? 1 + (1 / cold - 1) * this.suited(this.sea) : 1) * (this.run.hunger <= 0 ? .75 : 1) * ((P.stun = Math.max(0, (P.stun || 0) - dt)) > 0 ? .3 : 1), to = m > .05 ? Math.atan2(I.y, I.x) : null;
    if (P.skirt && I.hold && !(P.dash > 0)) powers.glide(this, P, to, v, dt); else this.swim(P, to, P.dash > 0 ? Math.max(v, hyp(P.vx, P.vy)) : v, dt, P.turn * .74, P.accel * .6); P.effort += ((P.dash > 0 ? 1.4 : m) - P.effort) * Math.min(1, dt * 4);
    this.anchor.x = P.x; this.anchor.y = P.y;
  }
  // after repeated deaths in one stage the water quietly eases off
  get mercy() { return 1 / (1 + .22 * Math.max(0, (this.run?.slips || 0) - 1)); }
  spend(n) { if (this.run.energy < n) { this.emit('tired'); return false; } this.run.energy -= n; return true; }
  vitals(dt) {
    const R = this.run, P = this.player; R.time += dt; R.hunger = Math.max(0, R.hunger - dt * this.level.hunger);
    if (R.hunger <= 0) { P.hp -= P.max * .022 * dt; if (P.hp <= 0) { P.killer = 'hunger'; this.die(P); return; } } else if (R.hunger > 35) P.hp = Math.min(P.max, P.hp + P.max * .018 * this.level.heal * dt);
    const to = this.playerRadius(); if (Math.abs(to - P.r) > .001) { const f = P.hp / P.max; P.r += (to - P.r) * Math.min(1, dt * 2.5); P.max = 10 * weight(P.r) * P.tough; P.hp = f * P.max; }
    R.hp = P.hp / P.max; this.used(dt / 12, 'flagellum', 'cilia', 'fin'); if (this.water(this.zone).dark > .5) { this.lived('Senses', dt); this.used(dt / 4, 'eye', 'stalk', 'lamp', 'feeler'); } else this.used(dt / 30, 'eye', 'stalk', 'feeler');
    for (const c of this.cells) if (c.key && !c.kin && !c.clan && !R.seen.includes(c.key) && Math.abs(c.x - P.x) < this.world.halfW * .75 && Math.abs(c.y - P.y) < this.world.half * .75) { R.seen.push(c.key); R.dna += 5; this.emit('discover', SPECIES[c.key]); break; }
  }

  /* ---------- meteors, loose parts and mates ---------- */
  locked() { return Object.keys(PARTS).filter(k => !this.run.unlocked.includes(k)); }
  addRock() { const p = this.ring(), r = this.player.r * 1.25; this.rocks.push({ x: p.x, y: p.y, r, hp: 3, cool: 0, hit: 0, spin: rand(0, 6), m: this.world.makeRock(), vx: rand(-.3, .3), vy: rand(-.3, .3) }); this.emit('rock'); }
  addOrb(part, x, y) { ({ x, y } = this.open(x, y)); this.orbs.push({ part, x, y, r: this.ref * .62, age: 0, m: this.world.makeOrb(part, this.run.cell) }); }
  finds(dt) {
    const P = this.player, W = this.world; if (!this.run || !P) return; const away = o => Math.abs(o.x - W.focus.x) > W.halfW * 4 || Math.abs(o.y - W.focus.y) > W.half * 4;
    if (!this.rocks.length && !this.orbs.length && (this.rockT -= dt) <= 0) { this.rockT = this.zone === 'deep' ? 26 : 38; this.addRock(); }
    for (const o of [...this.rocks]) {
      o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= .995; o.vy *= .995; o.cool -= dt; const dx = P.x - o.x, dy = P.y - o.y, d = hyp(dx, dy) || 1, R = P.r + o.r; if (away(o)) { this.dropRock(o); this.rocks.splice(this.rocks.indexOf(o), 1); continue; } if (d > R) continue;
      const nx = dx / d, ny = dy / d; P.x = o.x + nx * R; P.y = o.y + ny * R; const v = -(P.vx * nx + P.vy * ny); if (v > 0) { P.vx += nx * v * 1.5; P.vy += ny * v * 1.5; o.vx -= nx * v * .12; o.vy -= ny * v * .12; }
      if (o.cool <= 0 && v > P.r) { o.cool = .35; o.hit = 1; o.hp -= P.dash > 0 ? 2 : 1; P.model.kick(-5); this.emit('crack'); W.burst((P.x + o.x) / 2, (P.y + o.y) / 2, '#ffe27a', 10, P.r * 3, P.r * .2, .6); if (o.hp <= 0) { W.burst(o.x, o.y, '#6a5570', 30, P.r * 5, P.r * .4, 1.2); W.burst(o.x, o.y, '#ffe27a', 26, P.r * 4, P.r * .28, 1.2); W.addRing(o.x, o.y, P.r * 4, '#ffe9a0', .7); W.shake = 1; this.dropRock(o); this.rocks.splice(this.rocks.indexOf(o), 1); const found = powers.meteorPart(this); if (found) this.addOrb(found, o.x, o.y); else { this.run.dna += 25; this.emit('kill', { x: o.x, y: o.y, g: 25 }); } this.emit('pop', o); } }
    }
    for (const o of [...this.orbs]) { o.age += dt; const dx = P.x - o.x, dy = P.y - o.y, d = hyp(dx, dy); if (away(o)) { o.m.dispose(); this.orbs.splice(this.orbs.indexOf(o), 1); continue; } if (d < P.r * 3) { o.x += dx * dt * 2.5; o.y += dy * dt * 2.5; } if (o.age > .5 && d < P.r + o.r * .6) { o.m.dispose(); this.orbs.splice(this.orbs.indexOf(o), 1); const fresh = !this.run.unlocked.includes(o.part); if (fresh) this.run.unlocked.push(o.part); else this.run.dna += 15; W.burst(o.x, o.y, '#ffe27a', 24, P.r * 3, P.r * .3, 1); W.addRing(o.x, o.y, P.r * 3, '#ffe27a', .6); P.model.gulp(); this.emit('part', { key: o.part, fresh }); } }
  }
  // reef mates close enough to call, nearest first
  suitors() { const P = this.player; return P ? this.cells.filter(c => c.kin && (!c.post || c.branch) && c.gene && !c.young && hyp(c.x - P.x, c.y - P.y) < P.r * 14).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y)) : []; }
  callMate() {
    const P = this.player; if (!P || this.mate) return false; if (!this.due) { this.emit('notyet'); return false; } const near = this.suitors()[0]; if (near) { this.cells.splice(this.cells.indexOf(near), 1); this.mate = { x: near.x, y: near.y, h: near.h, vx: 0, vy: 0, r: near.r, eff: 1, dance: 0, t: 0, model: near.model, kin: true, kid: near.kid, gene: near.gene }; return true; }
    // nobody nearby: a stranger comes, with a rarer difference
    const p = this.ring(), gene = strangerGene(this.run.cell, slotsNow(this.run), this.run.unlocked), c = express(this.run.cell, gene).cell; this.mate = { x: p.x, y: p.y, h: 0, vx: 0, vy: 0, r: P.r, eff: 1, dance: 0, t: 0, gene, model: new CellModel({ ...c, a: '#ffd9ec', b: c.a }) }; this.world.scene.add(this.mate.model.group); return true;
  }
  driveMate(dt, sc) {
    const m = this.mate, P = this.player; if (!P && !m.leave) { this.endMate(); return; }
    if (m.leave) { m.t += dt; m.h = turnTo(m.h, m.out, dt * 3); m.x += Math.cos(m.h) * m.r * 6 * dt; m.y += Math.sin(m.h) * m.r * 6 * dt; if (m.t > 5) this.endMate(); return; }
    if (m.dance) { // the two cells circle each other, then the young arrive
      m.dance += dt; if (this.solid.length) { const o = this.open(m.cx, m.cy, P.r * 2.4), e = Math.min(1, dt * 3); m.cx += (o.x - m.cx) * e; m.cy += (o.y - m.cy) * e; } const k = m.dance, a = m.a0 + k * 2.2 + k * k * .7, R = P.r * (1.5 - Math.min(.35, k * .15)), cx = m.cx, cy = m.cy; P.x = cx - Math.cos(a) * R; P.y = cy - Math.sin(a) * R; m.x = cx + Math.cos(a) * R; m.y = cy + Math.sin(a) * R; P.vx = P.vy = 0; P.h = turnTo(P.h, a, dt * 9); m.h = turnTo(m.h, a + Math.PI, dt * 9); P.effort = m.eff = .8; P.safe = 5; this.anchor.x = cx; this.anchor.y = cy;
      if ((m.beat = (m.beat || 0) - dt) <= 0) { m.beat = .4; this.world.burst(cx, cy, '#ff9fcb', 7, P.r * 2.4, P.r * .32, 1); this.world.addRing(cx, cy, P.r * 2.6, '#ffc2de', .7); P.model.kick(3); m.model.kick(3); this.emit('love'); }
      if (k > 2.2) { m.dance = 0; m.leave = true; m.t = 0; m.out = m.a0 + 1; this.emit('birth', m.gene); } return;
    }
    const dx = P.x - m.x, dy = P.y - m.y, d = hyp(dx, dy); m.h = turnTo(m.h, wayRound(m, Math.atan2(dy, dx), this.solid, P), dt * 5); const v = P.speed * sc * 1.7; m.x += Math.cos(m.h) * v * dt; m.y += Math.sin(m.h) * v * dt;
    if (d < P.r * 2.6) { m.dance = .001; m.a0 = Math.atan2(m.y - P.y, m.x - P.x); m.cx = (P.x + m.x) / 2; m.cy = (P.y + m.y) / 2; for (const c of this.cells) if (c.ai.target === P) { c.ai.target = null; c.ai.state = 'wander'; c.ai.tired = 6; } }
  }

  /* ---------- behaviour of other cells ---------- */
  think(c, dt, sc) {
    if (c.goliath || c.hang) return;   // goliath.js moves these
    const A = c.ai, P = this.player; A.t -= dt; A.hold = (A.hold || 0) - dt; A.tired -= dt; A.rest = (A.rest || 0) - dt; if (A.stun > 0) { A.stun -= dt; c.vx *= 1 - dt * 5; c.vy *= 1 - dt * 5; c.h += Math.sin(this.time * 40) * dt * 2; c.effort = 0; c.model.flash = Math.max(c.model.flash, .15 + .15 * Math.sin(this.time * 30)); return; } c.food = Math.max(0, c.food - dt * .014); if (c.grip) { Object.assign(A, { wind: 0, lunge: 0, chase: 0 }); this.swim(c, null, 0, dt, c.turn, .4); c.effort = 1; return; }
    if (c.food > .9 && c.age > 28 && !c.behave && !c.kin && !c.clan && !c.guard && this.cells.length < 20) this.divide(c);
    const out = this.lands.length > 0 && this.stranger(c), land = out && this.landAt(c.x, c.y, 1.03); if (land && GROUNDS[land.id] && A.state === 'hunt' && !this.held(land.id)) { A.state = 'wander'; A.target = null; A.tired = Math.max(A.tired, 5); A.lunge = A.wind = 0; }   // land: a wild cell somewhere it does not belong. No hunter follows you onto a guardian's ground
    if (land && !A.on && !c.loot) { /* no special tricks in here, just leave */ } else if (c.behave === 'leech' && this.leech(c, dt, sc)) return; else if (c.behave === 'tend' && this.tend(c, dt, sc)) return; else if (c.behave === 'thief' && this.thief(c, dt, sc)) return;
    if (A.t <= 0 && ((c.roam && this.roamThink(c)) || (c.prowl && this.prowlThink(c)) || (c.kin && this.kinThink(c)) || (c.guard && this.guardThink(c)) || (c.clan && this.clanThink(c)))) { /* decided */ }
    else if (A.t <= 0 && A.hold <= 0) {
      A.t = rand(.2, .35); const see = (c.r * 3.5 + this.ref * 3.2) * (c.behave === 'ambush' ? .42 : 1); let scare = null, sd = 1e9, prey = null, pd = 1e9, cx = 0, cy = 0, n = 0;
      let onPlayer = 0; if (P && c.diet === 'meat') for (const o of this.cells) if (o !== c && o.ai.target === P && o.ai.state === 'hunt') onPlayer++;
      for (const o of this.cells) {
        if (o === c || o.hp <= 0) continue; const d = hyp(o.x - c.x, o.y - c.y) - o.r - c.r; if (d > see * (c.diet === 'meat' && o.hp < o.max * .55 ? 1.5 : 1)) continue;
        if (o.key && o.key === c.key) { if (c.school) { cx += Math.cos(o.h) + (o.x - c.x) / see * 1.5; cy += Math.sin(o.h) + (o.y - c.y) / see * 1.5; n++; } continue; }
        if (o.diet === 'meat' && o.power && !(o.fog > .4) && o.r > c.r * .85 && d < see * .6 && d < sd && !(c.diet === 'meat' && c.r > o.r * .9)) { sd = d; scare = o; }
        if (c.diet === 'meat' && c.power && !(c.kin && o.player) && !c.clan && o.behave !== 'tend' && (c.food < (o.hp < o.max * .55 ? .8 : .55) || (o === P && c.r > P.r * (c.brave ? .4 : .8))) && A.tired <= 0 && o.r < c.r * (c.brave || 1.2) && o.r > c.r * .22 && !(o.spikes > .5 && o !== P && o.r > c.r * .55 && c.food > .15)) {
          if (out && A.target !== o && (land || this.landAt(o.x, o.y))) continue;   // does not start a hunt in somebody's territory, though it may finish one
          if (o.kin && o.safe > 0) continue; if (o === P && (P.safe > 0 || (this.hidden >= 1 && this.loses(c)) || onPlayer >= Math.max(1, Math.round((this.homeless ? 1 : this.stage ? this.level.chasers : this.level.chasers - 1) * this.mercy)))) continue; const v = d * (o === P ? .85 : 1) * (o.hp < o.max * .55 ? .55 : 1); if (v < pd) { pd = v; prey = o; }
        }
      }
      if (scare) { A.state = 'flee'; A.from = scare; A.target = null; }
      else if (prey) { if (A.target !== prey) { A.chase = 0; A.curve = rand(-.5, .5); } A.state = 'hunt'; A.target = prey; }
      else {
        let best = null, bd = see * (c.food < .85 ? 1 : .2);
        if ((c.diet === 'plant' || c.food < .8) && !(A.full > this.time)) for (const p of this.pellets) if (p.kind === c.diet && !(out && this.landAt(p.x, p.y, 1.03))) { const d = hyp(p.x - c.x, p.y - c.y); if (d < bd) { bd = d; best = p; } }
        A.eat = best && best === A.food ? (A.eat || 0) + 1 : 0; if (A.eat > 16) { A.eat = 0; A.full = this.time + 5; best = null; }   // give up on food it cannot reach
        if (best) { A.state = 'graze'; A.target = null; A.food = best; } else { A.state = 'wander'; A.target = null; A.dir += rand(-.5, .5); if (n) A.dir = turnTo(A.dir, Math.atan2(cy, cx), .7); }
      }
    }
    A.leave = false; if (out && A.state !== 'hunt' && A.state !== 'flee') { const l = land || this.landAt(c.x, c.y, 1.12); if (l) { const o = Math.atan2(c.y - l.y, c.x - l.x); if (land) { A.leave = true; A.state = 'wander'; A.dir = o + Math.sin(this.time * .7 + c.age) * .25; } else if (A.state === 'wander' && Math.cos(A.dir - o) < 0) A.dir = turnTo(A.dir, o, dt * 3); } }
    if (c.visit > this.time && this.run) { if (c.hp < c.max * .3) c.visit = 0; else if (A.state === 'wander' && !this.inHome(c.x, c.y, .5)) { const h = this.homePos(); A.dir = turnTo(A.dir, Math.atan2(h.y - c.y, h.x - c.x), dt * 3); } }
    if (A.state === 'follow' || A.state === 'heart') { if (A.state === 'follow' && this.solid.length) A.goal = this.open(A.goal.x, A.goal.y, c.r); const q = A.goal, d = hyp(q.x - c.x, q.y - c.y); A.dir = Math.atan2(q.y - c.y, q.x - c.x); if (A.state === 'heart' && d < c.r + this.ref * 1.5) { if (c.cool <= 0) { c.cool = 1; c.model.open = 1; c.model.kick(3); this.hitHeart(A.id, c.kin ? 3 : 2.2, c); } } }
    let to = A.dir, eff = A.leave ? .75 : A.state === 'heart' ? .9 : A.state === 'follow' ? clamp(hyp(A.goal.x - c.x, A.goal.y - c.y) / (this.ref * 4), .12, c.follow ? 1.5 : c.arriving ? 1 : c.roam ? .62 : .45) : c.behave === 'ambush' && A.tired <= 0 ? .03 : .3 + .14 * Math.sin(this.time * 1.3 + c.r * 40);
    if (A.state === 'flee' && A.from) { to = Math.atan2(c.y - A.from.y, c.x - A.from.x) + Math.sin(this.time * 4 + c.age) * .3; if (c.weak != null && Math.abs(c.weak) < 1.6) { if (!(A.runT > this.time)) { A.run = to; A.runT = this.time + 3.4; } to = A.run; } eff = 1; A.dir = to; /* one with armour behind keeps to its line for a moment, so you can swim round to the front */ if (c.weak != null && Math.abs(c.weak) > 1.6 && A.from.r && c.r > A.from.r * .75 && c.hp > c.max * .4 && !(A.bolt > this.time)) { A.stand = (A.stand || 0) + dt; if (A.stand > 4) { A.stand = 0; A.bolt = this.time + 4; } to = Math.atan2(A.from.y - c.y, A.from.x - c.x); eff = .08; } }   // cells with an armoured face turn it to you, but not for ever: after a while they lose their nerve and bolt, which shows their back
    else if (A.state === 'hunt' && A.target?.hp > 0) {
      if (A.target === P && !c.roam && !(A.lunge > 0) && this.loses(c)) { A.state = 'wander'; A.target = null; A.tired = rand(4, 7); A.wind = 0; A.dir = c.h + rand(-1.5, 1.5); this.emit('lost', c); this.swim(c, A.dir, 0, dt, c.turn, 1.9); return; }
      const o = A.target, d = hyp(o.x - c.x, o.y - c.y), lead = clamp(d / (c.speed * sc * 2), 0, .7); to = Math.atan2(o.y + o.vy * lead - c.y, o.x + o.vx * lead - c.x); eff = 1; const near = c.r + o.r, q = Math.atan2(c.y - o.y, c.x - o.x);
      if (A.lunge > 0 && c.charge) { to = A.lock; eff = 2.6; }
      else if (!(A.wind > 0) && d < near * 4 && !(A.chase > 5) && powers.decoyAt(o, angle(q - o.h)) != null) { const w = powers.decoyAt(o, angle(q - o.h)); if (Math.abs(w) > .3) { const g = q + clamp(w, -.9, .9); to = Math.atan2(o.y + Math.sin(g) * near * 1.35 - c.y, o.x + Math.cos(g) * near * 1.35 - c.x); A.rest = Math.max(A.rest, .1); c.cool = Math.max(c.cool, .15); } }   // goes for the false head, unless that takes too long
      else if (!(A.wind > 0) && o.armour?.length && d < near * 4 && this.cover(o, angle(q - o.h))) { if (o.weak == null) { if (!c.kin && rand(0, 1) < dt * .25) { A.tired = rand(5, 9); A.state = 'wander'; A.target = null; } } else { const turn = angle(o.h + o.weak - q), w = q + clamp(turn, -.9, .9); to = Math.atan2(o.y + Math.sin(w) * near * 1.35 - c.y, o.x + Math.cos(w) * near * 1.35 - c.x); A.rest = Math.max(A.rest, .1); } }   // circle round to the weak spot
      else if (d > near * 2.2) to += (A.curve || 0) * Math.min(1, d / near / 5);   // come in on a curve, so a pack spreads out
      // wind up, then lunge: the pause gives a sharp-eyed player time to dodge
      if (A.wind > 0) { A.wind -= dt; eff = .12; c.model.open = .9; if (c.shock) c.model.flash = .5 + .5 * Math.sin(this.time * 60); if (A.wind <= 0 && c.charge) { A.lunge = 1.05; A.lock = to; c.h = to; c.spin = 0; c.model.kick(7); const w = c.speed * sc * 2.6; c.vx = Math.cos(to) * w; c.vy = Math.sin(to) * w; } else if (A.wind <= 0 && c.shock) { const R = (c.r + o.r) * 2.1; A.lunge = .3; this.world.addRing(c.x, c.y, R, '#ffe95c', .5, 1); c.model.kick(6); if (d < R && o.hp > 0 && !(o.safe > 0)) { this.hurt(o, o.player ? o.max * .1 * this.level.dmg : weight(c.r) * 2, c); if (o.player) o.stun = 1.1; else o.ai.stun = 1.2; } if (this.player) this.emit('buzz'); } else if (A.wind <= 0) { A.lunge = .5; c.model.kick(6); const w = c.speed * sc * Math.pow(c.r / this.ref, .25) * 2.1; c.vx = Math.cos(c.h) * w; c.vy = Math.sin(c.h) * w; } }
      else if (A.lunge > 0) { A.lunge -= dt; if (!c.charge) eff = 2; else if (A.lunge <= 0) { A.stun = 1.3; A.rest = 2.5; if (c.guard) A.tired = 5; } } else if (A.rest <= 0 && d < (c.r + o.r) * (c.charge ? 4 : 2.5)) { A.rest = this.level.lunge * rand(.8, 1.3); A.wind = c.charge ? .7 : c.shock ? .6 : o === P ? .48 : .15; c.model.kick(-4.5); } A.chase = (A.chase || 0) + dt;
      if (!c.roam && A.chase > (c.behave === 'ambush' ? 3.5 : c.champ ? 5 : 7) * (o === P && !c.guard && this.held('tangle') ? .6 : 1)) { A.tired = rand(5, 9); A.state = 'wander'; A.target = null; A.dir = c.h + rand(2, 4); A.chase = 0; }
    } else if (A.state === 'graze' && A.food) { if (A.food.gone) A.t = 0; to = Math.atan2(A.food.y - c.y, A.food.x - c.x); eff = .55; }
    if (c.den && this.lurk(c, dt)) { to = A.dir; eff = .85; }
    // personal space: families, colonies and shoals spread out and do not pile up
    if (c.kin || c.clan || c.school || c.power) { let sx = 0, sy = 0; for (const o of this.cells) { if (o === c || !(c.kin ? o.kin || o.player : c.clan ? o.clan === c.clan : o.key === c.key)) continue; const dx = c.x - o.x, dy = c.y - o.y, R = (c.r + o.r) * (c.kin || c.clan ? 1.9 : 1.35), d = hyp(dx, dy) || .01; if (d < R) { const k = 1 - d / R; sx += dx / d * k; sy += dy / d * k; } }
      const m = hyp(sx, sy); if (m > .02 && !(A.lunge > 0)) { const k = A.state === 'hunt' ? 1.1 : 2.6; to = Math.atan2(Math.sin(to) * eff + sy * k, Math.cos(to) * eff + sx * k); eff = Math.max(eff, Math.min(.7, m * 1.3)); } }
    c.effort += (eff - c.effort) * Math.min(1, dt * 4);
    const v = c.speed * sc * Math.pow(c.r / this.ref, .25) * eff * (P && A.target === P ? .94 : 1); if (this.solid.length && !(A.lunge > 0)) { const goal = A.state === 'hunt' ? A.target : A.state === 'graze' ? A.food : A.state === 'follow' || A.state === 'heart' ? A.goal : null; to = wayRound(c, to, this.coralFor(c), goal); if (A.state === 'wander') A.dir = to; }
    this.swim(c, to, v, dt, c.turn, 1.9, A.state === 'wander' ? .55 : 1);
  }

  // latches onto something bigger and drinks from it
  leech(c, dt, sc) {
    const A = c.ai, T = A.on;
    if (T) {
      A.time -= dt; if (T.hp <= 0 || A.time <= 0 || !this.cells.includes(T) || (T.player && (T.dash > 0 || T.safe > 0 || this.mate?.dance))) { A.on = null; A.tired = rand(5, 9); A.state = 'wander'; A.dir = c.h + Math.PI; c.vx = -Math.cos(c.h) * c.r * 9; c.vy = -Math.sin(c.h) * c.r * 9; this.world.burst(c.x, c.y, '#ff8fb0', 6, c.r * 4, c.r * .4, .5); return true; }
      const a = T.h + A.ang, R = T.r * .95 + c.r * .7; c.x = T.x + Math.cos(a) * R; c.y = T.y + Math.sin(a) * R; c.vx = c.vy = 0; c.h = a + Math.PI; c.effort = 1; c.model.open = .6; c.food = 1; T.hp -= T.max * .028 * dt * (T.player ? this.level.dmg : 1); if (T.player) { T.killer = 'Leech'; this.emit('leech'); } return true;
    }
    if (A.tired > 0) return false; let best = null, bd = this.ref * 6; for (const o of this.cells) if (o !== c && !o.behave && o.r > c.r * 1.3 && !(o.safe > 0)) { const d = hyp(o.x - c.x, o.y - c.y) - o.r; if (d < bd) { bd = d; best = o; } } if (!best) return false;
    A.state = 'hunt'; A.target = best; c.h = turnTo(c.h, wayRound(c, Math.atan2(best.y - c.y, best.x - c.x), this.coralFor(c), best), dt * 6); const v = c.speed * sc * .95; c.vx += (Math.cos(c.h) * v - c.vx) * dt * 4; c.vy += (Math.sin(c.h) * v - c.vy) * dt * 4; c.effort = 1; if (bd < c.r * 1.3) { A.on = best; A.time = best.player ? 14 : 6; A.ang = Math.atan2(c.y - best.y, c.x - best.x) - best.h; A.state = 'wander'; A.target = null; } return true;
  }
  // sneaks up, grabs some DNA and bolts with it
  thief(c, dt, sc) {
    const A = c.ai, P = this.player, R = this.run; if (!P || !R) return false; const dx = P.x - c.x, dy = P.y - c.y, d = hyp(dx, dy) || .01;
    if (c.loot) { c.h = turnTo(c.h, wayRound(c, Math.atan2(-dy, -dx) + Math.sin(this.time * 2.2 + c.age) * .7, this.solid), dt * 5); const v = P.speed * sc * (d < this.ref * 7 ? .97 : .8); c.vx += (Math.cos(c.h) * v - c.vx) * dt * 4; c.vy += (Math.sin(c.h) * v - c.vy) * dt * 4; c.effort = 1; this.world.light(c.x, c.y, c.r * 4, '#ffe27a', .7); return true; }
    if (R.dna < 25 || P.safe > 0 || (this.thiefT || 0) > this.time || A.hold > 0 || d > this.ref * 11) return false;
    const behind = Math.abs(this.side(P, c.x, c.y)) > 1.3, a = P.h + Math.PI, gx = behind ? P.x : P.x + Math.cos(a + .9 * Math.sign(this.side(P, c.x, c.y) || 1)) * P.r * 4, gy = behind ? P.y : P.y + Math.sin(a + .9 * Math.sign(this.side(P, c.x, c.y) || 1)) * P.r * 4;
    c.h = turnTo(c.h, wayRound(c, Math.atan2(gy - c.y, gx - c.x), this.solid, { x: gx, y: gy }), dt * 5); const v = c.speed * sc * 1.05; c.vx += (Math.cos(c.h) * v - c.vx) * dt * 4; c.vy += (Math.sin(c.h) * v - c.vy) * dt * 4; c.effort = .9;
    if (d < P.r + c.r * 1.25) { c.loot = Math.min(60, Math.max(5, Math.round(R.dna * .15))); R.dna -= c.loot; this.thiefT = this.time + 70; P.model.kick(-3); c.model.gulp(); this.world.burst(c.x, c.y, '#ffe27a', 12, P.r * 2, P.r * .2, .7); this.emit('stolen', c.loot); } return true;
  }
  loot(c) { if (!c.loot) return; this.run.dna += c.loot * 2; this.emit('kill', { x: c.x, y: c.y - this.ref, g: c.loot * 2 }); this.emit('gotback', c.loot * 2); c.loot = 0; }
  // finds the hurt and heals them; nobody hunts it
  tend(c, dt, sc) {
    const A = c.ai; if (A.state === 'flee' && A.hold > 0) return false; let best = null, bd = this.ref * 8; for (const o of this.cells) if (o !== c && !o.goliath && o.hp < o.max * .85) { const d = (hyp(o.x - c.x, o.y - c.y) - o.r) * (o.player ? .4 : 1); if (d < bd) { bd = d; best = o; } } if (!best) return false;
    A.state = 'tend'; A.target = null; const dx = best.x - c.x, dy = best.y - c.y, d = hyp(dx, dy), near = d < best.r + c.r * 2.2, v = near ? 0 : c.speed * sc * 1.15; c.h = turnTo(c.h, wayRound(c, Math.atan2(dy, dx), this.solid, best), dt * 6); c.vx += (Math.cos(c.h) * v + best.vx * (near ? 1 : 0) - c.vx) * dt * 5; c.vy += (Math.sin(c.h) * v + best.vy * (near ? 1 : 0) - c.vy) * dt * 5; c.effort = .8;
    if (near) { best.hp = Math.min(best.max, best.hp + best.max * .07 * dt); c.model.open = .7; if ((A.puff = (A.puff || 0) - dt) <= 0) { A.puff = .35; this.world.burst((c.x + best.x) / 2, (c.y + best.y) / 2, '#ff9fcb', 4, this.ref * 1.4, this.ref * .2, .8); if (best.player) this.emit('tend'); } } return true;
  }

  /* ---------- touching, biting, eating ---------- */
  /* Armour works by direction. Spikes hurt whoever bites them, shell takes hits until it cracks, and the rest is a weak spot. */
  arm(c) { c.armour = armourOf(c.look); powers.fit(c); this.gap(c); }
  gap(c) { // the middle of the widest unprotected stretch
    c.weak = null; if (!c.armour.length) return; let best = .06; for (let i = 0; i < 32; i++) { const a = angle(Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 16); let free = 9; for (const p of c.armour) if (p.t <= 0) free = Math.min(free, Math.abs(angle(a - p.a)) - p.w); if (free > best + .02) { best = free; c.weak = a; } }
  }
  cover(c, side) { let hit = null, b = 1; const a = this.place(c, side); for (const p of c.armour) { if (p.t > 0) continue; const k = Math.abs(angle(a - p.a)) / p.w; if (k < b) { b = k; hit = p; } } return hit; }
  side(c, x, y) { return angle(Math.atan2(y - c.y, x - c.x) - c.h); }   // which side of c faces that point
  regrow(dt) { for (const c of this.cells) for (const p of c.armour) if (p.t > 0 && (p.t -= dt) <= 0) { p.hp = 3; this.gap(c); } }
  clash(a, b, kind) { const n = a.player || b.player; if (!n || (this.clashT || 0) > this.time) return; this.clashT = this.time + .45; this.emit('clash', { kind, mine: !!a.player, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: b.r }); }
  // a lands a blow on b with something at the point (x, y). returns true if it did damage. A worn-out guardian drops its guard, and ramming it then hurts most, so that cells without jaws can win too
  strike(a, b, dmg, x, y, crack = 1, armed = false) {
    const worn = b.guard && b.ai.tired > 0, q = this.side(b, x, y), p = worn ? null : this.cover(b, q) || powers.tail(b, this.side(b, a.x, a.y)), mx = (x + b.x) / 2, my = (y + b.y) / 2;
    if (b.player) { this.lived('Defence'); if (p) this.used(3, ...(p.k === 'spike' ? p.part ? [p.part.t] : ['spike', 'horn'] : ['plate'])); }
    if (p?.k === 'decoy') { powers.snap(this, a, b, p); return false; }
    if (p?.k === 'spike') { b.model.kick(-1.5); this.clash(a, b, armed ? 'spikes' : 'pricked'); this.world.burst(x, y, '#ffffff', 5, a.r * 2, a.r * .1, .35); if (!armed) this.prick(b, a); return false; }
    if (p) { p.hp -= crack; b.model.kick(-2); const gone = p.hp <= 0; if (gone) { p.t = 14; this.gap(b); } this.world.burst(x, y, '#f3dfb8', gone ? 22 : 7, a.r * (gone ? 3 : 1.8), a.r * (gone ? .24 : .12), gone ? .9 : .4); this.clash(a, b, gone ? 'cracked' : 'shell'); return false; }
    const back = (Math.abs(q) > 2.2 ? 1.3 : 1) * powers.softness(b, q); if (a.player && b.armour.length) this.clash(a, b, 'weak'); if (a.player) this.used(2, ...(armed ? ['spike', 'horn'] : ['jaw', 'beak', 'proboscis'])); this.hurt(b, dmg * back, a); powers.raise(this, b, q); return true;
  }
  prick(a, b, force = 1) { if (b.touch > 0 || (b.player && b.safe > 0) || this.pals(a, b)) return; b.touch = .6; if (a.player) this.used(2, 'spike'); const dmg = 2.6 * force * weight(Math.min(a.r, b.r * 1.5)) * (a.player ? 1.5 * a.sharp : a.spikes || .6); this.hurt(b, b.player ? Math.min(dmg, b.max * .14 * this.level.dmg) : dmg, a); if (b.player) this.emit('ouch'); }
  bite(a, b, d, dx, dy) {
    if (!a.power || a.cool > 0 || this.pals(a, b) || (a.key && a.key === b.key) || a.grip) return; if (!a.player && a.ai.target !== b) return;
    const to = Math.atan2(dy, dx), M = a.player ? a.mouths.filter(m => BITES[m.t] && Math.cos(to - a.h - m.a) > .55).sort((m, n) => (n.t === 'beak') - (m.t === 'beak'))[0] : { a: 0 }; if (!M || Math.cos(to - a.h - M.a) < .55 || (b.player && b.safe > 0)) return; const F = this.facing(a, b); if (F.clash || d > F.solid + (a.r + b.r) * .1) return;   // spike against spike is a clash, never a bite
    a.cool = a.player ? .42 : .7; a.model.open = 1; a.model.kick(3.5);
    if (b.r < a.r * .62 && !(b.spikes > .3) && !b.kin && !b.clan && !b.player) { this.swallow(a, b); return; }
    const x = a.x + Math.cos(a.h + M.a) * a.r, y = a.y + Math.sin(a.h + M.a) * a.r, whole = 5.2 * weight(a.r) * a.power * (a.player ? 1.2 : 1) * (b.player ? this.level.dmg : 1), dmg = b.player ? Math.min(whole, b.max * this.level.bite * (a.guard ? .75 : 1) * (this.stage ? 1 : .65) * (a.roam ? ROAM.bite : 1) * this.mercy) : whole, holds = b.grip?.on !== a, before = b.hp;
    if (!this.strike(a, b, holds ? dmg * GRIP.first : dmg, x, y, M.t === 'beak' ? 3 : 1)) return; if (b.grip?.on === a) this.letGo(b);   // biting back knocks it loose
    b.model.kick(-4); b.model.mark(this.side(b, x, y), clamp(.3 * a.r / b.r, .15, .36)); this.emit(a.player ? 'bite' : b.player ? 'ouch' : 'far', b); if (!(holds && this.latch(a, b, M.a, before - b.hp))) this.shove(a, b, dx / d, dy / d, Math.min(a.r, b.r) * 3.5);
  }
  // small prey goes down whole: dragged into the mouth, then seen dissolving inside
  swallow(a, b) {
    if (a.player || a.kin) this.loot(b); this.cells.splice(this.cells.indexOf(b), 1); b.hp = 0; b.model.mood = 1; b.model.moodNow = 1; a.cool = .55; a.model.open = 1.3; this.eaten.push({ model: b.model, by: a, r: b.r, x: b.x, y: b.y, h: b.h, t: 0, key: b.key, n: b.small ? .75 : clamp(Math.round(2 + b.r / this.ref * 2.6), 2, 6) }); if (a.player) this.emit('swallow');
  }
  digest(dt) {
    for (const s of [...this.eaten]) {
      s.t += dt; const a = s.by, done = () => { s.model.dispose(); this.eaten.splice(this.eaten.indexOf(s), 1); }; if (!this.cells.includes(a) && !(a.player && this.player === a)) { done(); continue; }
      const co = Math.cos(a.h), si = Math.sin(a.h), G = .42;
      if (s.t < G) { const k = s.t / G, e = k * k * (3 - 2 * k), mx = a.x + co * a.r * 1.05, my = a.y + si * a.r * 1.05; a.model.open = 1.1; const w = Math.sin(s.t * 60) * .35 * (1 - k); s.model.update(dt, s.r + (Math.min(s.r, a.r * .36) - s.r) * e, s.x + (mx - s.x) * e, s.y + (my - s.y) * e, 0, s.h + w, 1.4, -1, 0); s.model.group.scale.x *= 1 + .45 * Math.sin(k * 3.14); s.model.group.scale.y *= 1 - .3 * Math.sin(k * 3.14); continue; }
      if (!s.down) { s.down = true; a.model.gulp(); a.model.kick(5); this.world.burst(a.x + co * a.r, a.y + si * a.r, '#ff6a78', 9, a.r * 1.8, a.r * .16, .6); if (a.player) { this.emit('swallowed'); const g = Math.max(s.n < 1 ? 1 : 2, Math.round(4 * s.r / this.ref * this.water(this.zone).dna)); this.run.dna += g; this.run.kills++; this.emit('kill', { x: a.x, y: a.y, g }); const q = CARRIES[s.key]; if (q && !this.run.unlocked.includes(q) && !this.orbs.some(o => o.part === q)) this.addOrb(q, a.x - co * a.r * 3, a.y - si * a.r * 3); this.eat({ kind: 'meat', x: a.x + co * a.r, y: a.y + si * a.r, r: a.r * .22 }, s.n * .8); } else { a.food = Math.min(1, a.food + .3); a.hp = Math.min(a.max, a.hp + a.max * .1); } }
      const k = Math.min(1, (s.t - G) / 2.6), back = .75 - 1.0 * Math.min(1, (s.t - G) * 1.6), q = Math.min(s.r, a.r * .36) * (1 - k * .75); s.model.mm.uniforms.uFade.value = 1 - k; s.model.update(dt, q, a.x + co * a.r * back, a.y + si * a.r * back, a.r * .12, a.h + Math.PI * .5 + Math.sin(s.t * 5) * .4 * (1 - k), .4 * (1 - k)); s.model.group.position.z = a.r * .15; if (k >= 1) done();
    }
  }
  // wounded cells bleed, poisoned cells leave a sickly trail; hunters notice blood from further away
  trails(dt) { for (const c of this.cells) { const f = c.hp / c.max; c.model.heal(f, dt); c.sick = Math.max(0, (c.sick || 0) - dt); if (f > .62 && !c.sick) continue; if ((c.dripT = (c.dripT || 0) - dt) > 0) continue; c.dripT = c.sick ? .13 : .1 + f * .28; const a = c.h + Math.PI + rand(-.6, .6); this.world.drip(c.x + Math.cos(a) * c.r * .8, c.y + Math.sin(a) * c.r * .8, c.sick ? '#c6f03a' : c.puff ? '#ff9a3c' : '#d81f3f', c.r * (c.sick ? .3 : .2 + .16 * (1 - f)), 2.8); } }
  // spikes only work where they grow, and do nothing against other spikes or shell
  sting(a, b, force) {
    if (!(a.spikes || a.quill) || b.touch > 0 || this.pals(a, b) || (a.key && a.key === b.key) || (b.player && b.safe > 0) || this.cover(a, this.side(a, b.x, b.y))?.k !== 'spike') return;
    if (this.cover(b, this.side(b, a.x, a.y))) { b.touch = .3; if (a.player || b.player) this.clash(a, b, 'spikes'); return; } this.prick(a, b, force);
  }
  // a dash, or the charge of a Ramhorn
  ram(a, b, nx, ny) {
    const charge = a.charge && a.ai.lunge > 0; if (!(a.player ? a.dash > 0 && a.cool <= .2 : charge && a.cool <= 0) || this.pals(a, b) || (a.key && a.key === b.key) || (b.player && b.safe > 0)) return; if (nx * Math.cos(a.h) + ny * Math.sin(a.h) < .5) return;
    a.cool = a.player ? .5 : 1; const armed = this.cover(a, this.side(a, b.x, b.y))?.k === 'spike', horn = a.horn || charge, dmg = (a.player ? DASH.ram : 4.2) * weight(a.r) * (b.guard && b.ai.tired > 0 ? a.player ? DASH.worn : 2.4 : 1) * (horn && armed ? 1.8 : armed ? 1.3 : 1) * (armed && a.player ? a.sharp : 1), hit = this.strike(a, b, b.player ? Math.min(dmg, b.max * .2 * this.level.dmg * this.mercy) : dmg, a.x + nx * a.r, a.y + ny * a.r, horn ? 3 : 2, armed);
    a.model.kick(-6); b.model.kick(-7); this.world.addRing((a.x + b.x) / 2, (a.y + b.y) / 2, a.r * 1.8, '#ffffff', .35); const s = Math.min(a.r, b.r * 1.6); this.shove(a, b, nx, ny, s * (hit ? 11 : 10), hit ? .4 : 1); a.model.dent(this.side(a, b.x, b.y), 3); b.model.dent(this.side(b, a.x, a.y), 5); if (!hit) { a.reel = .22; if (a.dash > 0) a.dash = 0; }
    if (!b.player && hit && !(a.player && b.r > a.r * 1.15)) { b.ai.state = 'flee'; b.ai.from = a; b.ai.hold = 1.4; b.ai.target = null; } if (a.player || b.player) this.world.shake = Math.max(this.world.shake, .5); if (hit) this.emit(a.player ? 'bite' : b.player ? 'ouch' : 'far', b);
  }
  hurt(c, dmg, by, soft) {
    if (c.goliath) return;   // only a whole pack can hurt it
    if ((by && this.pals(c, by)) || (c.kin && c.safe > 0)) return; if ((c.clan || c.champ) && (by?.player || by?.kin)) { this.offend(c.clan || c.champ, c, by); if (by.player) this.felt(c.clan || c.champ, soft ? 'poison' : this.how || (by.dash > 0 ? 'ram' : 'close'), dmg / c.max); }
    if (c.hp <= 0) return; if (c.player && (this.mate?.dance)) return; c.hp -= dmg; c.by = by; if (by?.player) c.wound = 3; if (soft) { c.model.flash = Math.max(c.model.flash, .4); return; } c.model.flash = 1;
    this.world.burst((c.x + (by?.x ?? c.x)) / 2, (c.y + (by?.y ?? c.y)) / 2, c.look.b, 7, c.r * 2.2, c.r * .2, .6);
    if (c.player) { this.world.shake = 1; c.killer = by?.name; this.emit('hit'); }
    else if (by && c.ai.hold <= 0) { const brave = c.power && c.r > by.r * .8; if (brave && !(by.player && by.safe > 0)) { c.ai.state = 'hunt'; c.ai.target = by; c.ai.chase = 0; } else { c.ai.state = 'flee'; c.ai.from = by; c.ai.hold = .8; } }
  }
  die(c) {
    const i = this.cells.indexOf(c); if (i < 0) return; this.cells.splice(i, 1); c.hp = 0; const big = c.player && c.by && c.by.r > c.r * 1.7 && c.by.diet === 'meat' && this.cells.includes(c.by); if (big) this.eaten.push({ model: c.model, by: c.by, r: c.r, x: c.x, y: c.y, h: c.h, t: 0, n: 2 }); else this.world.addGhost(c.model, c.r, c.x, c.y, c.h);
    this.world.burst(c.x, c.y, c.look.a, 26, c.r * 3.2, c.r * .34, 1.1); this.world.burst(c.x, c.y, '#ffffff', 10, c.r * 2, c.r * .18, 1.3);
    if (c.by?.player || c.by?.kin) this.loot(c); if (c.split > 0) for (const s of [1, -1]) { const a = c.h + s * Math.PI / 2, k = this.addCell(c.key, c.x + Math.cos(a) * c.r * .6, c.y + Math.sin(a) * c.r * .6); k.r = c.r * .64; k.max = k.hp = 10 * weight(k.r) * c.tough; Object.assign(k, { split: c.split - 1, age: .35, vx: Math.cos(a) * c.r * 5, vy: Math.sin(a) * c.r * 5 }); k.ai.state = 'flee'; k.ai.from = c.by || c; k.ai.hold = 1.2; k.model.kick(8); }
    const n = c.split > 0 ? 2 : clamp(Math.round(2 + c.r / this.ref * 2.6), 2, 8), pr = clamp(c.r * .28, this.ref * .17, this.ref * .34); for (let k = 0; k < n; k++) { const a = rand(0, 6.28); this.addPellet('meat', c.x + Math.cos(a) * c.r * .4, c.y + Math.sin(a) * c.r * .4, pr * rand(.85, 1.2), Math.cos(a) * c.r * 1.6, Math.sin(a) * c.r * 1.6); }
    if (c.clan && this.run) { const q = this.run.rivals[c.clan]; if (!c.helper) q.guards = Math.max(0, q.guards - (c.raider ? 0 : 1)); }
    if (c.guard && this.run) { if (c.by?.player || c.by?.kin) { this.takeGround(c.guard, c); if (c.champ) this.learn(c.champ); } else this.run.grounds[c.guard].hp = .3; } if (c.branch) { const b = this.run.branches[c.branch]; if (b) b.wait = 20; } else if (c.post && this.held(c.post)) { const q = this.run.grounds[c.post]; q.keepers = q.keepers.filter(k => k !== c.keep); this.emit('lostkeeper', c.post); }
    if (c.elder) { this.run.elder = null; this.emit('lostelder'); } else if (c.kin && !c.post && !c.guest) { this.run.kin = this.run.kin.filter(q => q.id !== c.kid); this.run.home.mates = Math.max(0, this.run.home.mates - 1); this.emit('lostmate', !!c.young); } if (c.prowl && this.cells.some(o => o.young)) { this.run.dna += 15; this.emit('guarded', 15); }
    if (c.lair) this.quiet.set(c.lair, this.time + BED.quiet);
    if (c.puff) this.vents.push(Object.assign(this.world.addCloud(c.x, c.y, c.r * 2, true), { life: 9 }));
    if (c.player) { this.player = null; this.world.shake = 1; this.run.deaths++; this.run.slips = (this.run.slips || 0) + 1; const w = c.by?.clan && !c.by.raider && this.run.rivals[c.by.clan]; if (w) w.truce = this.time + 20; this.passOn(); this.emit('dead', c.killer); }
    else { if (c.by?.player) { const g = Math.max(2, Math.round(4 * c.r / this.ref * this.water(this.zone).dna)); this.run.dna += g; this.run.kills++; this.emit('kill', { x: c.x, y: c.y, g }); if (!c.clan && c.diet === 'meat') this.favour(); const q = CARRIES[c.key]; if (q && !this.run.unlocked.includes(q) && !this.orbs.some(o => o.part === q)) this.addOrb(q, c.x, c.y); } if (this.player && hyp(c.x - this.player.x, c.y - this.player.y) < this.world.halfW) this.emit('pop', c); }
  }
  feed(dt) {
    const f = Math.exp(-dt * 2.2), P = this.player;
    for (const p of this.pellets) {
      p.age += dt; p.life -= dt; if (!p.on) { p.x += (p.vx + Math.sin(this.time * .5 + p.spin) * .12 * p.r) * dt; p.y += (p.vy + Math.cos(this.time * .43 + p.spin) * .12 * p.r) * dt; p.vx *= f; p.vy *= f; } if (p.age < .35) continue;
      for (const c of this.cells) {
        const dx = p.x - c.x, dy = p.y - c.y; if (Math.abs(dx) > c.r * 2 || Math.abs(dy) > c.r * 2) continue; 
        let off = 0; if (c.player) { let best = -2; for (const m of c.mouths) if (m.t === 'proboscis' || (m.t === 'jaw' || m.t === 'beak') === (p.kind === 'meat')) { const q = Math.cos(Math.atan2(dy, dx) - c.h - m.a); if (q > best) { best = q; off = m.a; } } if (best < -1) continue; } else if (c.diet !== p.kind || c.food > .97) continue;
        const mx = dx - Math.cos(c.h + off) * c.r * .7, my = dy - Math.sin(c.h + off) * c.r * .7, d = hyp(mx, my) || .01;
        if (c.player && d < c.r * 1.2) { p.on = null; p.vx -= mx / d * c.r * 14 * dt; p.vy -= my / d * c.r * 14 * dt; c.model.open = Math.max(c.model.open, .7); }
        if (d < c.r * .55 + p.r * .6) { p.gone = true; p.life = 0; c.model.gulp(); if (c.player) this.eat(p); else { c.food = Math.min(1, c.food + clamp(p.r / c.r, .05, .4)); if (c.follow && this.run) this.run.dnaBit = (this.run.dnaBit || 0) + .34; if (!c.goliath) c.hp = Math.min(c.max, c.hp + c.max * .08); } break; }
      }
    }
    for (const p of this.pellets) if (p.kind === 'meat' && p.life <= 0 && !p.gone) { p.kind = 'plant'; p.life = 1e9; p.age = 0; } // uneaten meat feeds new algae
    if (this.pellets.some(p => p.gone)) this.pellets = this.pellets.filter(p => !p.gone);
  }
  eat(p, mul = 1) {
    const R = this.run, P = this.player, v = clamp(p.r / (P.r * .22), .3, 1.4) * mul * (p.kind === 'plant' ? P.graze : 1), F = FOOD[p.kind], g = v * F.growth; R.hunger = Math.min(100, R.hunger + 7 * v); if (!R.ready) R.growth += g; R.dnaBit = (R.dnaBit || 0) + F.dna * mul * this.water(this.zone).dna; const bit = Math.floor(R.dnaBit + 1e-6); R.dna += bit; R.dnaBit -= bit; R.eaten++; this.lived('Mouths'); this.used(1, ...(p.kind === 'plant' ? ['filter', 'proboscis', 'whirl'] : ['jaw', 'beak', 'proboscis'])); P.hp = Math.min(P.max, P.hp + P.max * F.heal * this.level.heal);
    this.world.burst(p.x, p.y, p.kind === 'meat' ? '#ff8d86' : '#c8f56a', 8, P.r * 1.6, P.r * .15, .5); this.emit('eat', p);
    if (this.stage < 4) { R.growth = Math.min(R.growth, STAGE_NEED[this.stage]); this.checkReady(); } else { this.checkReady(); this.checkCall(); }
  }

  /* ---------- evolving and coming back ---------- */
  // the young you chose (pick is 'you', 'mate' or 'egg') hatches as the new design of the whole family
  hatch(pick, cell) {
    const R = this.run, was = this.stage, up = R.ready && this.stage < 4, elder = copyCell(R.cell), { how, sibs } = settle(R, pick, cell); if (R.as) R.base = copyCell(R.main.base || R.main.cell); else R.elder = elder; this.settledTraits = R.as ? [] : establish(R); this.prowlT = this.level.prowl ? 14 : 0; if (up) { R.stage = ++this.stage; R.growth = 0; R.ready = false; R.slips = 0; R.told = false; R.hunger = 100; R.energy = 100; R.next = .5; } R.brood = false;
    const s = cellStats(R.cell); if (s.meat !== s.plant) R.diet = s.meat ? 'meat' : 'plant'; record(R, this.stage, R.diet, how, sibs);
    // the two you did not choose join the reef, in place of mates that carried something else if it is full
    const H = R.home, slots = SLOTS[this.stage]; for (const gene of sibs) { if (H.mates < this.mateCap()) H.mates++; else { const i = R.kin.findIndex(q => !q.up); if (i < 0) continue; R.kin.splice(i, 1); } R.kin.push({ id: R.kid = (R.kid || 0) + 1, gene, up: GROW }); }
    for (const q of R.kin) { if (!fits(q.gene, familyCell(R), slots)) q.gene = kinGene(familyCell(R), slots); } this.adapted = this.branchesGrow();
    this.remake(up); if (up) this.startSurge(was); const { x, y, r } = this.player;
    this.world.setStage(this.stage); this.world.addRing(x, y, r * 6, '#fff3c4', 1); this.world.addRing(x, y, r * 4, '#ff9fcb', .7); this.world.burst(x, y, '#fff3c4', 40, r * 6, r * .5, 1.4); this.world.burst(x, y, '#ff8a70', 24, r * 4, r * .4, 1.2); return up;
  }
  // swaps the bodies of you and your mates for the current design, where you are. Rival colonies are redrawn at your new size when you grow, but a raid carries on
  remake(heal) {
    const o = this.player, { x, y, h, r, hp, max } = o; this.cells.splice(this.cells.indexOf(o), 1); o.model.dispose(); this.spawnPlayer(x, y, h); const P = this.player; Object.assign(P, { r, age: .1, safe: 5 }); P.max = 10 * weight(r) * P.tough; P.hp = heal ? P.max : P.max * hp / max; P.model.kick(9);
    for (const c of this.cells) if (c.ai.target === o) { c.ai.target = null; c.ai.state = 'wander'; c.ai.tired = 5; }
    const crew = this.cells.filter(c => c.follow).length; for (const c of this.cells.filter(c => c.kin || (heal && c.clan && !c.raider && !c.helper))) this.vanish(c); this.syncKin().filter(q => !q.up).slice(-crew || 1e9).forEach(q => { if (this.mate?.kid !== q.id) this.addKin(x + rand(-4, 4) * r, y + rand(-4, 4) * r, { follow: true, kid: q.id, gene: q.gene }); });
  }
  // new colours or pattern, chosen at the reef. Only looks change: whatever was chasing you still is, and you are no safer than before
  recolour(cell) { const R = this.run; for (const k of ['a', 'b', 'c', 'pat', 'ps', 'pc', ...STYLE]) if (cell[k] != null) { R.cell[k] = cell[k]; if (R.base && !(R.as && k === 'b')) R.base[k] = cell[k]; if (k !== 'b') for (const o of [R.main?.cell, R.main?.base, ...Object.values(R.branches).map(b => b.cell)]) if (o) o[k] = cell[k]; } Object.assign(R.tree.at(-1).cell, R.cell, { parts: R.tree.at(-1).cell.parts });
    const { safe, cool, dash, age } = this.player, after = this.cells.filter(c => c.ai.target === this.player).map(c => [c, { ...c.ai }]); this.remake(false); const P = this.player; Object.assign(P, { safe, cool, dash, age }); for (const [c, ai] of after) if (this.cells.includes(c)) Object.assign(c.ai, ai, { target: P });
  }
  // everything death costs is settled at once, so closing the game on that screen changes nothing
  passOn() {
    const R = this.run; this.leaveBranch(); if (!R.ready) R.growth *= .75; R.hunger = 80; R.energy = 100; R.hp = 1; this.heir = carryOn(R, SLOTS[this.stage]); if (this.heir.egg) this.bornT = Math.min(this.bornT, 12);
    const body = this.heir.id && this.cells.find(c => c.kid === this.heir.id); if (body) this.vanish(body); for (const q of R.kin) if (!fits(q.gene, familyCell(R), SLOTS[this.stage])) q.gene = kinGene(familyCell(R), SLOTS[this.stage]);
  }
  revive() { this.follow = false; for (const c of this.cells) c.follow = false; const R = this.run, a = this.homePos(), S0 = STAGE_R[this.stage], [hx, hy] = R.home.at || [0, 0], [gx, gy] = this.homeless ? this.eggPlace() : [hx + 3, hy]; a.x += (gx - hx) * S0; a.y += (gy - hy) * S0; this.rooting = false; this.claim = 0; this.prospect = null; this.roamT = 12; if (this.roamer) this.vanish(this.roamer); this.last = { x: a.x, y: a.y }; R.geo = { x: gx, y: gy }; this.anchor.x = a.x; this.anchor.y = a.y; this.world.frame(0, a.x, a.y, this.viewHalf(), true); this.spawnPlayer(a.x, a.y, rand(0, 6.28)); this.landClear(); const S = this.player.r; for (const c of this.cells) if (!c.player && c.diet === 'meat' && hyp(c.x - a.x, c.y - a.y) < S * 7 + c.r) { const q = Math.atan2(c.y - a.y, c.x - a.x); c.x = a.x + Math.cos(q) * (S * 7 + c.r); c.y = a.y + Math.sin(q) * (S * 7 + c.r); c.ai.target = null; c.ai.tired = 5; } }
  // hunters chasing the player that are outside the view
  threats() { const P = this.player; return P ? this.cells.filter(c => c.ai.state === 'hunt' && c.ai.target === P) : []; }
}

for (const part of [territory, seas, rivalry, branching, feeding, cover, roamers, homes, physics, gripping, homestead, growth, goliaths]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(part));
