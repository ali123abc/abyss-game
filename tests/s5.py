from lib import F
f=F('js/data.js'); r=f.r
r("export const ZONES = {",r'''const P = (...a) => a.map(([t, x]) => ({ t, a: x }));
// rival colonies: each gains parts from its design as its reef levels up. mood below -20 attacks on sight, 60 or more is an ally
export const RIVALS = {
  sunspear: { name: 'Sunspear', note: 'Gentle grazers. They would rather trade than fight.', at: [6, 112], mood: 10, line: '#fff0a0', coral: [['#ffd84d', '#fff6c4'], ['#ffb03b', '#ffe9b0'], ['#fff1a8', '#ffffff']],
    cell: { len: 1.35, taper: .05, lump: 0, freq: 6, a: '#fff2a0', b: '#f09a1f', pat: 2, parts: P(['filter', 0], ['flagellum', Math.PI], ['eye', .75], ['spike', 1.3], ['cilia', 2], ['spike', 2.4], ['jaw', .4], ['flagellum', 2.7], ['stalk', 1], ['plate', 1.7]) } },
  thornweed: { name: 'Thornweed', note: 'They leave you alone if you leave them alone.', at: [-114, 8], mood: -5, line: '#b8f27a', coral: [['#5fae4a', '#d6ff9a'], ['#2f7d58', '#a8f0c0'], ['#8a6b3a', '#e6cf8a']],
    cell: { len: 1.05, taper: .1, lump: .05, freq: 7, a: '#b5e86a', b: '#2c6b3c', pat: 3, parts: P(['jaw', 0], ['flagellum', Math.PI], ['eye', .8], ['spike', 1.5], ['spike', 2.1], ['plate', 1.1], ['spike', 2.6], ['toxin', 2.35], ['plate', 1.8], ['cilia', 1.3]) } },
  emberjaw: { name: 'Emberjaw', note: 'Raiders. They will come for your reef.', at: [114, -6], mood: -60, immune: 1, line: '#ff6a4a', coral: [['#c93a2a', '#ffb07a'], ['#7a1f2e', '#ff7a5a'], ['#ff7a2a', '#ffe08a']],
    cell: { len: 1.25, taper: .3, lump: 0, freq: 6, a: '#ff9a5a', b: '#8a1420', pat: 2, parts: P(['jaw', 0], ['flagellum', 2.8], ['eye', .75], ['spike', 1.6], ['jaw', .55], ['jet', Math.PI], ['spike', 2.2], ['plate', 1.2], ['flagellum', 2.4], ['spike', 1.2]) } },
  nightglass: { name: 'Nightglass', note: 'Silent, armoured, and at home in the dark.', at: [-8, -116], mood: -30, line: '#8ab0ff', glow: '#7a9cff', coral: [['#3a4fc9', '#a8c4ff'], ['#6a3ac9', '#dcb8ff'], ['#1f8aa8', '#a0f4ff']],
    cell: { len: 1.5, taper: .12, lump: 0, freq: 6, a: '#8fa8ff', b: '#251a66', pat: 3, parts: P(['jaw', 0], ['flagellum', Math.PI], ['stalk', .8], ['plate', 1.4], ['spike', 2], ['plate', 2.2], ['zap', 1.1], ['flagellum', 2.7], ['spike', 1.7], ['cilia', 2.5]) } },
};
export const HOSTILE = -20, ALLY = 60, giftCost = level => 30 + level * 15;
export const newRivals = () => Object.fromEntries(Object.keys(RIVALS).map(k => [k, { level: k === 'sunspear' ? 1 : 2, guards: k === 'sunspear' ? 3 : 4, hp: 100, mood: RIVALS[k].mood, state: 'rival', met: false }]));
export const standing = s => s.state === 'taken' ? 'yours' : s.mood >= ALLY ? 'allied' : s.mood <= HOSTILE ? 'hostile' : 'wary';
export const ZONES = {''')
r("  if (!Array.isArray(s.cell.parts)","  const fresh = newRivals(); if (!s.rivals) s.rivals = fresh; for (const k in fresh) if (!s.rivals[k] || !isFinite(s.rivals[k].level + s.rivals[k].guards + s.rivals[k].mood)) s.rivals[k] = fresh[k];\n  if (!Array.isArray(s.cell.parts)")
f.save()

f=F('js/cell.js'); r=f.r
r("export function reefGeometry(level) {","export function heartGeometry(c0, c1) { const g = new Parts(); g.ball(V(), .62, c0, [0, 1, .03, 0], V(1, 1, .85), 18); for (let k = 0; k < 9; k++) { const a = k * .698, x = Math.cos(a), y = Math.sin(a); g.ball(V(x * .62, y * .62, .1), .24, k % 2 ? c1 : c0, [x, y, .05, k], undefined, 9); g.tube(t => V(x * (.5 + .55 * t), y * (.5 + .55 * t), -.1 - .3 * t), t => .13 * (1 - t * .6), 6, 6, c0, c1, t => [-y, x, .09 * t, t * 2 + k]); } g.ball(V(-.12, .16, .5), .26, c1, [0, 1, .03, 0], undefined, 12); return g.build(); }\nexport function reefGeometry(level, CORAL = HOMECORAL) {")
r("const CORAL = [[","const HOMECORAL = [[")
r("c = CORAL[k % 5]","c = CORAL[k % CORAL.length]")
f.save()

f=F('js/world.js'); r=f.r
r("import { reefGeometry,","import { heartGeometry, reefGeometry,")
r("this.streams = [];","this.streams = []; this.reefs = {};")
r("  setReef(level) {\n    this.clearReef(); if (!level) return;","  get reef() { return this.reefs.home; }\n  setReef(level, id = 'home', coral, line = '#ff9e85', heart = ['#ff7f6b', '#ffe3d6']) {\n    this.clearReef(id); const C = new THREE.Color(line);")
r("new THREE.Mesh(reefGeometry(level), limb","new THREE.Mesh(reefGeometry(level, coral), limb")
r("g.add(m);\n    const e","g.add(m); const h = new THREE.Mesh(heartGeometry(...heart), limbMaterial({ rigid: true })); g.add(h);\n    const e")
r("uP: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy*1.06;","uP: { value: 0 }, uC: { value: C } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy*1.06;")
r("uniform float uT,uP; void main(){ float d=length(v),a","uniform float uT,uP; uniform vec3 uC; void main(){ float d=length(v),a")
r("mix(vec3(1.,.62,.52),vec3(1.,.95,.85),uP)","mix(uC,vec3(1.,.95,.85),uP)")
r("this.reef = { g, m, e, grow: 0, pulse: 1 };","this.reefs[id] = { g, m, e, h, grow: 0, pulse: 1, hit: 0 };")
f.cut("  clearReef() {","  addGhost(model",r'''  clearReef(id = 'home') { const q = this.reefs[id]; if (!q) return; q.g.removeFromParent(); for (const m of [q.m, q.e, q.h]) { m.geometry.dispose(); m.material.dispose(); } delete this.reefs[id]; }
  placeReef(id, dt, x, y, S, R, health = 1) {
    const q = this.reefs[id]; if (!q) return; q.grow = Math.min(1, q.grow + dt * .8); q.pulse = Math.max(0, q.pulse - dt * .7); q.hit = Math.max(0, q.hit - dt * 4); const k = 1 - Math.pow(1 - q.grow, 3), n = this.bgU.uT.value, beat = Math.pow(Math.max(0, Math.sin(n * (health < .5 ? 5 : 2.4))), 6);
    q.g.position.set(x, y, 0); q.m.scale.setScalar(S * (.35 + .65 * k) * 1.15); q.m.material.uniforms.uPhase.value = n * 1.2; q.e.scale.setScalar(R * 1.06 * (.8 + .2 * k)); q.e.position.z = -S; q.e.material.uniforms.uP.value = q.pulse;
    q.h.scale.setScalar(S * 1.25 * (1 + beat * .07 - q.hit * .1) * (.75 + .25 * health)); q.h.position.z = id === 'home' ? -S * .9 : 0; q.h.rotation.z = n * .1; q.h.material.uniforms.uPhase.value = n * 2; q.h.material.uniforms.uFlash.value = q.hit;
  }
''')
f.save()

f=F('js/audio.js'); f.r("discover: () =>","horn: () => { [147, 147, 196].forEach((f, i) => this.tone(f, f * .98, i === 2 ? .8 : .28, 'sawtooth', .2, i * .3)); }, gift: () => [523, 659, 880].forEach((f, i) => this.tone(f, f, .5, 'sine', .22, i * .12)),\n      discover: () =>"); f.save()

g=F('js/game.js'); r=g.r
r("import { HOME,","import { RIVALS, HOSTILE, ALLY, giftCost, HOME,")
r("this.world.clearReef(); this.bornT = 25;","for (const id of Object.keys(this.world.reefs)) this.world.clearReef(id); this.bornT = 25; this.raid = null; this.raidT = 170; this.inside = null; this.follow = false; this.reefT = 0;")
r("&& !c.kin && (far(c, 2.3)","&& !c.kin && !c.clan && (far(c, 2.3)")
r("this.cells.filter(c => !c.kin).length","this.cells.filter(c => !c.kin && !c.clan).length")
r("this.homeR() + S * 20) continue;","this.homeR() + S * 20 || this.inReef(p.x, p.y, S * 16)) continue;")
r("this.zoneOf(p.x, p.y) === 'vents' && !(first","this.zoneOf(p.x, p.y) === 'vents' && !this.inReef(p.x, p.y, S * 6) && !(first")
# sides
r("if ((a.player && b.kin) || (a.kin && b.player)) return; if (","if (this.pals(a, b)) return; if (")
r("(a.player && b.kin) || (a.key && a.key === b.key)","this.pals(a, b) || (a.key && a.key === b.key)")
r("if (!a.player || b.kin ||","if (!a.player || this.pals(a, b) ||")
r("if (c.kin && (by?.player || by?.kin)) return;","if (by && this.pals(c, by)) return; if (c.clan && (by?.player || by?.kin)) this.offend(c.clan, c, by);")
r("!(b.spikes > .3) && !b.kin && !b.player","!(b.spikes > .3) && !b.kin && !b.clan && !b.player")
r("if (c !== P && !c.kin && hyp(c.x - P.x, c.y - P.y) < R + c.r * .6)","if (c !== P && !this.pals(P, c) && hyp(c.x - P.x, c.y - P.y) < R + c.r * .6)")
r("if (!c.player && !c.kin && !c.immune","if (!c.player && !(P && this.pals(P, c)) && !c.immune")
r("if (c.key && !c.kin && !R.seen","if (c.key && !c.kin && !c.clan && !R.seen")
r("!c.behave && !c.kin","!c.behave && !c.kin && !c.clan")
r("if (c.kin && A.t <= 0 && this.kinThink(c))","if (A.t <= 0 && ((c.kin && this.kinThink(c)) || (c.clan && this.clanThink(c))))")
r("if (c.diet === 'meat' && c.power && !(c.kin && o.player)","if (c.diet === 'meat' && c.power && !(c.kin && o.player) && !c.clan")
# movement states
r("    let to = A.dir, eff = c.behave","    if (A.state === 'follow' || A.state === 'heart') { const q = A.goal, d = hyp(q.x - c.x, q.y - c.y); A.dir = Math.atan2(q.y - c.y, q.x - c.x); if (A.state === 'heart' && d < c.r + this.ref * 1.5) { if (c.cool <= 0) { c.cool = 1; c.model.open = 1; c.model.kick(3); this.hitHeart(A.id, c.kin ? 3 : 2.2, c); } } }\n    let to = A.dir, eff = A.state === 'heart' ? .9 : A.state === 'follow' ? clamp(hyp(A.goal.x - c.x, A.goal.y - c.y) / (this.ref * 5), .25, 1.5) : c.behave")
# colony
r("if (this.run && s.diet === 'meat' && s.r > S && this.inHome(p.x, p.y, 1.1)) return;","if (this.run && s.diet === 'meat' && s.r > S && (this.inHome(p.x, p.y, 1.1) || this.inReef(p.x, p.y))) return;")
r("this.world.setReef(H.level); const h","this.world.setReef(H.level); H.hp = 100; const h")
r("H.mates = Math.min(HOME.mates[H.level - 1], H.mates + 1)","H.mates = Math.min(this.mateCap(), H.mates + 1)")
g.cut("  addKin(x, y) {","  colony(dt) {",r'''  // a cell built from an editor-style design: your mates, or members of a rival colony
  addMember(design, x, y, extra) {
    const s = cellStats(design), k = { ...s, r: STAGE_R[this.stage] * rand(.78, .95), x, y, vx: 0, vy: 0, h: rand(0, 6.28), cool: 0, touch: 0, dash: 0, age: 0, effort: .3, turn: 4, speed: Math.min(5, s.speed * .9), tough: s.tough * 1.1, power: Math.max(.6, s.power), spikes: 0, toxin: 0, school: 0, food: .6, wound: 0, diet: s.meat && !s.plant ? 'meat' : 'plant', look: { ...design, parts: design.parts.map(p => ({ ...p })) }, ai: { state: 'wander', t: 0, dir: rand(0, 6.28), tired: 0 }, ...extra };
    k.max = k.hp = 10 * weight(k.r) * k.tough; k.model = new CellModel(k.look); this.world.scene.add(k.model.group); this.cells.push(k); return k;
  }
  addKin(x, y, extra) { const c = this.run.cell, pale = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .72 + 255 * .28).toString(16).padStart(2, '0')).join(''); return this.addMember({ ...c, a: pale(c.a), b: pale(c.b) }, x, y, { kin: true, key: 'kin', name: 'mate', ...extra }); }
  mateCap() { return HOME.mates[this.run.home.level - 1] + 2 * Object.values(this.run.rivals).filter(q => q.state === 'taken').length; }
''')
g.cut("  colony(dt) {","  // mates graze near the reef",r'''  colony(dt) {
    const H = this.run.home, W = this.world, h = this.homePos(), R = this.homeR(), P = this.player, seen = this.sees(h, R), S = STAGE_R[this.stage]; H.hp = Math.min(100, (H.hp ?? 100) + (this.raid?.here ? 0 : dt * 2)); W.placeReef('home', dt, h.x, h.y, S, R, H.hp / 100); W.reef.g.visible = seen;
    const kin = this.cells.filter(c => c.kin && !c.post); for (const c of kin) if (!seen && !c.follow && (Math.abs(c.x - W.focus.x) > W.halfW * 1.3 || Math.abs(c.y - W.focus.y) > W.half * 1.3)) this.vanish(c);
    if (seen) for (let i = kin.length + (this.mate?.kin ? 1 : 0); i < H.mates; i++) { const a = rand(0, 6.28), d = rand(.2, .5) * R; this.addKin(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); }
    if (H.mates < this.mateCap() && (this.bornT -= dt) <= 0) { this.bornT = 40; H.mates++; if (seen) { const a = rand(0, 6.28), k = this.addKin(h.x + Math.cos(a) * S * 2, h.y + Math.sin(a) * S * 2); k.model.kick(8); W.addRing(k.x, k.y, S * 2.2, '#ffc2de', .8); W.burst(k.x, k.y, '#ffe3f0', 14, S * 3, S * .3, 1); } this.emit('born', seen); }
    this.atHome = !!P && hyp(P.x - h.x, P.y - h.y) < R; const own = this.inside && this.run.rivals[this.inside], safe = this.atHome || (own && (own.state === 'taken' || own.mood >= ALLY)); if (safe && P) P.hp = Math.min(P.max, P.hp + P.max * .035 * dt);
    for (const c of kin) { c.hp = Math.min(c.max, c.hp + c.max * .03 * dt); c.food = Math.max(c.food, .35); }
    this.colonies(dt); this.raids(dt, seen);
  }
  sees(p, R) { const W = this.world; return Math.abs(p.x - W.focus.x) < W.halfW * 1.6 + R && Math.abs(p.y - W.focus.y) < W.half * 1.6 + R; }
  vanish(c) { c.model.dispose(); this.cells.splice(this.cells.indexOf(c), 1); }

  /* ---------- rival colonies ---------- */
  reefPos(id) { const S = STAGE_R[this.stage], G = this.run.geo, [x, y] = RIVALS[id].at; return { x: this.last.x + (x - G.x) * S, y: this.last.y + (y - G.y) * S }; }
  reefR(id) { return HOME.size[this.run.rivals[id].level - 1] * STAGE_R[this.stage]; }
  inReef(x, y, pad = 0) { return !!this.run && Object.keys(RIVALS).some(id => { const p = this.reefPos(id); return hyp(x - p.x, y - p.y) < this.reefR(id) + pad; }); }
  pals(a, b) { const us = c => c.player || c.kin || (c.clan && this.run && (this.run.rivals[c.clan].mood >= ALLY) && !c.raider); return (us(a) && us(b)) || (!!a.clan && a.clan === b.clan); }
  design(id) { const c = RIVALS[id].cell; return { ...c, parts: c.parts.slice(0, 3 + this.run.rivals[id].level * 2) }; }
  addGuard(id, x, y, extra) { const n = RIVALS[id], q = this.run.rivals[id], c = this.addMember(this.design(id), x, y, { clan: id, key: 'clan-' + id, name: n.name, immune: n.immune, glow: n.glow, ...extra }); c.r *= 1 + q.level * .035; c.max = c.hp = 10 * weight(c.r) * c.tough; return c; }
  offend(id, c, by) { const q = this.run.rivals[id]; if (q.state !== 'rival' || (by.kin && !by.follow)) return; const was = q.mood; if (this.time - (this.lastHurt || -9) > 1.2) { this.lastHurt = this.time; q.mood = Math.max(-100, q.mood - (c.raider ? 2 : 14)); } if (was > HOSTILE && !c.raider) { q.mood = Math.min(q.mood, HOSTILE - 5); this.emit('angered', id); } }
  colonies(dt) {
    const W = this.world, P = this.player, S = STAGE_R[this.stage], R = this.run; let inside = null; if ((this.reefT -= dt) <= 0) this.reefT = 1;
    for (const id in RIVALS) {
      const q = R.rivals[id], D = RIVALS[id], p = this.reefPos(id), rr = this.reefR(id), seen = this.sees(p, rr), mine = q.state === 'taken', cap = 2 + q.level; if (P && hyp(P.x - p.x, P.y - p.y) < rr) inside = id;
      if (mine) { R.dnaBit = (R.dnaBit || 0) + dt / 7; if (R.dnaBit >= 1) { R.dna += Math.floor(R.dnaBit); R.dnaBit %= 1; } } else { // rivals slowly grow and recover while you are elsewhere
        q.age = (q.age || 0) + dt; if (q.age > 260 && inside !== id) { q.age = 0; if (q.level < Math.min(5, this.stage + 2)) { q.level++; W.clearReef(id); } } if (inside !== id) { q.hp = Math.min(100, q.hp + dt * 1.2); q.regen = (q.regen || 0) + dt; if (q.regen > 40 && q.guards < cap) { q.regen = 0; q.guards++; } } }
      const folk = this.cells.filter(c => mine ? c.post === id : c.clan === id && !c.raider && !c.helper);
      if (!seen) { if (W.reefs[id]) W.clearReef(id); for (const c of folk) this.vanish(c); continue; }
      if (!W.reefs[id]) { W.setReef(q.level, id, D.coral, mine ? '#ff9e85' : D.line, mine ? ['#ff7f6b', '#ffe3d6'] : D.coral[0]); W.reefs[id].grow = .6; W.reefs[id].pulse = 0; }
      W.placeReef(id, dt, p.x, p.y, S, rr, q.hp / 100); if (!q.met && P && Math.abs(p.x - P.x) < W.halfW * .9 + rr && Math.abs(p.y - P.y) < W.half * .9 + rr) { q.met = true; R.dna += 10; this.emit('met', id); }
      for (let i = folk.length; i < (mine ? 2 : q.guards); i++) { const a = rand(0, 6.28), d = rand(.2, .6) * rr, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; mine ? this.addKin(x, y, { post: id }) : this.addGuard(id, x, y); }
      for (const c of folk) { c.food = Math.max(c.food, .4); if (inside !== id) c.hp = Math.min(c.max, c.hp + c.max * .02 * dt); }
      if (P && !mine) this.touchHeart(id, p, S);
    }
    if (inside !== this.inside) { this.inside = inside; this.emit('border', inside); }
  }
  // the heart of a rival reef is solid; bite it or ram it to break their hold
  touchHeart(id, p, S) { const P = this.player, q = this.run.rivals[id], dx = P.x - p.x, dy = P.y - p.y, d = hyp(dx, dy) || .01, lim = P.r + S * 1.1; if (d > lim * 1.08) return; const nx = dx / d, ny = dy / d, v = -(P.vx * nx + P.vy * ny); if (d < lim) { P.x = p.x + nx * lim; P.y = p.y + ny * lim; if (v > 0) { P.vx += nx * v * 1.4; P.vy += ny * v * 1.4; } } if (q.mood >= ALLY) return;
    if (P.dash > 0 && P.cool <= 0 && v > 0) { P.cool = .5; P.model.kick(-6); this.hitHeart(id, 9, P); } else if (P.power && P.cool <= 0 && P.mouths.some(m => m.t !== 'filter' && Math.cos(Math.atan2(-ny, -nx) - P.h - m.a) > .5)) { P.cool = .5; P.model.open = 1; P.model.kick(3.5); this.hitHeart(id, 6 * P.power, P); } }
  hitHeart(id, n, by) {
    const W = this.world, home = id === 'home', q = home ? this.run.home : this.run.rivals[id], p = home ? this.homePos() : this.reefPos(id), S = STAGE_R[this.stage]; if (!home && (q.state === 'taken' || q.mood >= ALLY)) return;
    if (!home) { if (this.cells.some(c => c.clan === id && !c.raider)) { n *= .2; if (by.player) this.emit('shielded'); } if (q.mood > HOSTILE - 5) { if (q.mood > HOSTILE) this.emit('angered', id); q.mood = HOSTILE - 20; } }
    q.hp -= n; if (W.reefs[id]) W.reefs[id].hit = 1; const a = Math.atan2(by.y - p.y, by.x - p.x); W.burst(p.x + Math.cos(a) * S, p.y + Math.sin(a) * S, home ? '#ff9e85' : RIVALS[id].line, 6, S * 2.4, S * .2, .6); if (by.player) { this.emit('crack'); W.shake = Math.max(W.shake, .5); }
    if (q.hp > 0) return; if (home) this.loseRaid(); else this.capture(id);
  }
  capture(id) {
    const q = this.run.rivals[id], p = this.reefPos(id), S = STAGE_R[this.stage], W = this.world, g = 50 + q.level * 25; q.state = 'taken'; q.hp = 100; q.guards = 0; this.run.dna += g; for (const c of this.cells) if (c.clan === id) { c.ai.state = 'flee'; c.ai.from = p; c.ai.hold = 9; }
    for (const c of this.cells.filter(c => c.clan === id)) this.vanish(c); W.clearReef(id); W.shake = 1; for (let k = 0; k < 3; k++) W.addRing(p.x, p.y, this.reefR(id) * (.5 + k * .3), k % 2 ? '#fff3c4' : '#ff9e85', .9 + k * .4); W.burst(p.x, p.y, '#ffd0c0', 60, S * 9, S * .5, 1.8); const L = this.locked(); if (L.length) this.addOrb(L[Math.floor(Math.random() * L.length)], p.x + S * 3, p.y); this.emit('captured', { id, g }); this.settled();
  }
  // G inside a rival reef: a present improves their opinion of you
  gift() { const id = this.inside, q = id && this.run.rivals[id]; if (!q || q.state === 'taken' || q.mood >= ALLY) return false; const c = giftCost(q.level); if (this.run.dna < c) { this.emit('poor', c - this.run.dna); return false; } this.run.dna -= c; q.mood = Math.min(100, q.mood + 32); q.truce = this.time + 12; const p = this.reefPos(id), S = this.ref; this.world.addRing(p.x, p.y, S * 5, '#ffc2de', 1); for (const c of this.cells) if (c.clan === id) { this.world.burst(c.x, c.y, '#ff9fcb', 5, S * 1.5, S * .25, 1); c.ai.state = 'wander'; c.ai.target = null; } this.emit('gift', { id, ally: q.mood >= ALLY }); if (q.mood >= ALLY) this.settled(); return true; }
  settled() { const R = this.run; if (!R.united && Object.values(R.rivals).every(q => q.state === 'taken' || q.mood >= ALLY)) { R.united = true; R.dna += 200; this.emit('united'); } }
  rally() { const list = this.cells.filter(c => c.kin && !c.post); if (!list.length) return false; this.follow = !this.follow; for (const c of list) { c.follow = this.follow; c.ai.t = 0; c.model.kick(4); } this.emit('rally', this.follow); return true; }

  /* ---------- raids on your reef ---------- */
  raids(dt, seen) {
    const R = this.run, Q = this.raid, P = this.player, S = STAGE_R[this.stage]; if (!P) return;
    if (!Q) { if (this.stage < 1 || this.inside || (this.raidT -= dt) > 0) return; const foes = Object.keys(RIVALS).filter(id => { const q = R.rivals[id]; return q.state === 'rival' && q.mood <= HOSTILE; }); this.raidT = rand(200, 280); if (!foes.length) return; const id = foes[Math.floor(Math.random() * foes.length)]; this.raid = { id, n: Math.min(5, 1 + R.rivals[id].level), t: 55, here: false }; this.emit('raid', id); return; }
    Q.t -= dt; const mob = this.cells.filter(c => c.raider);
    if (!Q.here) { if (seen && Q.t < 47) { Q.here = true; Q.t = 100; const h = this.homePos(), [x, y] = RIVALS[Q.id].at, a = Math.atan2(y, x); for (let i = 0; i < Q.n; i++) this.addGuard(Q.id, h.x + Math.cos(a + (i - Q.n / 2) * .16) * this.homeR() * 1.35, h.y + Math.sin(a + (i - Q.n / 2) * .16) * this.homeR() * 1.35, { raider: true }); for (const id in RIVALS) if (R.rivals[id].state === 'rival' && R.rivals[id].mood >= ALLY) for (let i = 0; i < 2; i++) this.addGuard(id, h.x + rand(-5, 5) * S, h.y + rand(-5, 5) * S, { helper: true }); this.emit('raidhere', Q.id); }
      else if (Q.t <= 0) { const guards = R.home.mates - this.cells.filter(c => c.follow).length; if (guards + R.home.level * .5 >= Q.n * 1.15) { R.home.mates = Math.max(1, R.home.mates - 1); this.endRaid(); this.emit('heldoff'); } else this.loseRaid(); } return; }
    if (!mob.length) { const g = 12 * Q.n; R.dna += g; this.endRaid(); this.emit('repelled', g); } else if (Q.t <= 0) { this.endRaid(); this.emit('retreat'); } else if (!seen) { Q.here = false; Q.n = mob.length; Q.t = Math.min(Q.t, 20); for (const c of this.cells.filter(c => c.raider || c.helper)) this.vanish(c); }
  }
  endRaid() { this.raid = null; for (const c of this.cells.filter(c => c.raider || c.helper)) { c.raider ? (c.ai.state = 'flee', c.ai.from = this.homePos(), c.ai.hold = 99, c.gone = this.time + 6) : this.vanish(c); } }
  loseRaid() { const R = this.run, H = R.home, lost = Math.min(90, Math.floor(R.dna * .25)), id = this.raid?.id, drop = H.level > this.stage + 1; R.dna -= lost; H.hp = 60; H.mates = Math.max(1, H.mates - 1); if (drop) { H.level--; this.world.setReef(H.level); } H.mates = Math.min(H.mates, this.mateCap()); this.world.shake = 1; this.endRaid(); this.emit('sacked', { id, lost, drop }); }
  // how members of a rival colony behave: guard, raid, or live and let live
  clanThink(c) {
    const A = c.ai, id = c.clan, q = this.run.rivals[id], P = this.player, S = this.ref, home = c.raider || c.helper, p = home ? this.homePos() : this.reefPos(id), rr = home ? this.homeR() : this.reefR(id), calm = q.truce > this.time; if (c.gone) { if (this.time > c.gone) { this.vanish(c); return true; } A.state = 'flee'; A.from = this.homePos(); A.hold = 0; A.t = .5; return true; }
    const angry = c.raider || (q.mood <= HOSTILE && !calm); let foe = null, bd = 1e9, onP = 0; for (const o of this.cells) if (o !== c && o.clan === id && o.ai.target === P) onP++;
    for (const o of this.cells) { if (o === c || o.hp <= 0 || this.pals(c, o) || o.behave) continue; const us = o.player || o.kin; if (us ? !angry || (o.player && (o.safe > 0 || onP >= 3)) : !(o.raider || (o.clan && c.helper) || (o.diet === 'meat' && o.power && !o.clan && o.r < c.r * 1.9 && !(o.fog > .4)))) continue; if (!home && hyp(o.x - p.x, o.y - p.y) > rr * 1.12) continue; const d = hyp(o.x - c.x, o.y - c.y) * (o.player ? .8 : 1); if (d < bd) { bd = d; foe = o; } }
    A.t = rand(.25, .4); if (foe && bd < rr * 1.6 && !(c.raider && bd > S * 7)) { A.state = 'hunt'; A.target = foe; if (A.chase > 7) A.chase = 0; return true; }
    A.target = null; if (c.raider) { A.state = 'heart'; A.id = 'home'; A.goal = p; return true; }
    if (hyp(c.x - p.x, c.y - p.y) > rr * .8) { A.state = 'wander'; A.dir = Math.atan2(p.y - c.y, p.x - c.x) + rand(-.4, .4); A.t = .6; return true; } return false;
  }

''')
g.cut("  kinThink(c) {","  // a well-fed cell pinches in two",r'''  kinThink(c) {
    const P = this.player, A = c.ai, out = c.follow && P, h = c.post ? this.reefPos(c.post) : this.homePos(), R = c.post ? this.reefR(c.post) : this.homeR(), mid = out ? P : h, reach = out ? this.ref * 7.5 : R * 1.1; let foe = null, bd = 1e9;
    for (const o of this.cells) if (!o.player && !this.pals(c, o) && (o.clan ? o.raider || (out && this.run.rivals[o.clan].mood <= HOSTILE) : o.diet === 'meat' && (o.power || o.behave) && o.r < c.r * (out ? 1.7 : 2.6)) && !(o.fog > .4) && hyp(o.x - mid.x, o.y - mid.y) < reach) { const d = hyp(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; foe = o; } }
    A.t = rand(.25, .4); if (foe && c.hp > c.max * (out ? .25 : .35)) { A.state = 'hunt'; A.target = foe; return true; } A.target = null;
    if (out) { const q = this.inside && this.run.rivals[this.inside]; if (q && q.state === 'rival' && q.mood <= HOSTILE) { A.state = 'heart'; A.id = this.inside; A.goal = this.reefPos(this.inside); return true; } if (hyp(c.x - P.x, c.y - P.y) > this.ref * 3) { A.state = 'follow'; A.goal = P; return true; } A.state = 'wander'; A.dir = P.h + rand(-.5, .5); return true; }
    if (hyp(c.x - h.x, c.y - h.y) > R * .85) { A.state = 'wander'; A.dir = Math.atan2(h.y - c.y, h.x - c.x) + rand(-.4, .4); A.t = .6; return true; } return false;
  }

''')
r("if (c.kin) { this.run.home.mates =","if (c.clan && this.run) { const q = this.run.rivals[c.clan]; if (!c.helper) q.guards = Math.max(0, q.guards - (c.raider ? 0 : 1)); }\n    if (c.kin && !c.post) { this.run.home.mates =")
# predators beaten inside a rival reef win favour
r("this.run.kills++; this.emit('kill', { x: c.x, y: c.y, g }); const q","this.run.kills++; this.emit('kill', { x: c.x, y: c.y, g }); if (!c.clan && c.diet === 'meat') this.favour(); const q")
r("  gift() {","  favour() { const q = this.inside && this.run.rivals[this.inside]; if (q && q.state === 'rival' && q.mood > HOSTILE && q.mood < ALLY) { q.mood = Math.min(ALLY, q.mood + 7); this.emit('favour', this.inside); if (q.mood >= ALLY) { this.emit('gift', { id: this.inside, ally: true }); this.settled(); } } }\n  gift() {")
# evolve keeps followers
r("for (const c of this.cells.filter(c => c.kin)) { c.model.dispose(); this.cells.splice(this.cells.indexOf(c), 1); }","const crew = this.cells.filter(c => c.follow).length; for (const c of this.cells.filter(c => c.kin || c.clan)) this.vanish(c); for (let i = 0; i < crew; i++) this.addKin(x + rand(-4, 4) * r, y + rand(-4, 4) * r, { follow: true });\n   ")
r("  revive() { const R = this.run,","  revive() { this.follow = false; for (const c of this.cells) c.follow = false; const R = this.run,")
r("c.kin && hyp(c.x - P.x, c.y - P.y) < P.r * 14","c.kin && !c.post && hyp(c.x - P.x, c.y - P.y) < P.r * 14")
r("if (P && !this.mate && (this.eventT","if (P && !this.mate && !this.raid && (this.eventT")
g.save()

m=F('js/main.js'); r=m.r
r("import { HOME,","import { RIVALS, newRivals, standing, giftCost, HOME,")
r("home: { level: 1, mates: 2 }","home: { level: 1, mates: 2 }, rivals: newRivals()"); r("geo: { x: 0, y: 0 }, zones","geo: { x: 3, y: 0 }, zones")
r("  ready() { sound","""  met(id) { sound.play('discover'); toast(`${RIVALS[id].name} colony`, RIVALS[id].note); save(); },
  border(id) { if (!id) return; const q = game.run.rivals[id], n = RIVALS[id].name; if (q.state === 'taken') toast('Your outpost', 'You heal here, and it sends you DNA.'); else if (q.met) toast(`${n} territory`, { hostile: 'They will attack on sight. Break the heart of the reef to take it.', wary: 'They are watching you. A gift would help.', allied: 'You are welcome here, and you heal.' }[standing(q)]); },
  angered(id) { sound.play('horn'); toast(`${RIVALS[id].name} is now hostile`, 'They will attack on sight and may raid your reef.'); }, shielded() { warn('Guards protect the heart. Beat them first.'); },
  gift({ id, ally }) { sound.play(ally ? 'grow' : 'gift'); save(); toast(ally ? `${RIVALS[id].name} is now your ally` : `${RIVALS[id].name} likes that`, ally ? 'They will send help when your reef is raided.' : 'Keep it up and they will become allies.'); }, favour(id) { sound.play('gift'); toast(`${RIVALS[id].name} is grateful`, 'You beat a hunter in their territory.'); },
  captured({ id, g }) { sound.play('grow'); save(); toast(`You captured the ${RIVALS[id].name} reef`, `+${g} DNA. It is now your outpost and supports 2 more mates.`); }, united() { setTimeout(() => { sound.play('grow'); toast('The drop is united', 'Every colony is yours or your ally. +200 DNA'); }, 4500); },
  rally(on) { sound.play(on ? 'horn' : 'click'); toast(on ? 'Your mates are following you' : 'Your mates are heading home', on ? 'They fight what you fight. Your reef is less protected.' : 'They will guard the reef.'); },
  raid(id) { sound.play('horn'); tip(`${RIVALS[id].name} raiders are coming for your reef. Get home!`); }, raidhere(id) { sound.play('horn'); hideTip(); toast(`${RIVALS[id].name} is attacking`, 'Defend the heart of your reef.'); },
  repelled(g) { sound.play('grow'); hideTip(); save(); toast('Raid beaten', `+${g} DNA`); if (game.run.ready) events.ready(); }, retreat() { hideTip(); toast('The raiders gave up', 'Your reef is safe for now.'); }, heldoff() { hideTip(); toast('Your mates beat the raid without you', 'One of them was lost.'); },
  sacked({ id, lost, drop }) { sound.play('dead'); hideTip(); save(); toast('Your reef was raided', `${id ? RIVALS[id].name : 'They'} took ${lost} DNA${drop ? ', and the reef shrank a level' : ''}.`); },
  ready() { sound""")
r("if (e.code === 'KeyG') game.growReef();","if (e.code === 'KeyG') useReef(); if (e.code === 'KeyR') game.rally();")
r("const tip = t =>","function useReef() { if (game.inside) game.gift(); else game.growReef(); }\nconst tip = t =>")
r("e.currentTarget.blur(); game.growReef(); });","e.currentTarget.blur(); useReef(); }); $('#rallybtn').addEventListener('click', e => { e.currentTarget.blur(); game.rally(); });")
r("$('#reefbtn').hidden = !(game.atHome && cost); if (cost) $('#reefbtn span').textContent = `Expand reef, ${cost} DNA`; $('#reefbtn').classList.toggle('ready', R.dna >= cost);",r'''const Q = game.inside && R.rivals[game.inside], gift = Q && !['yours', 'allied'].includes(standing(Q)) ? giftCost(Q.level) : 0, price = gift || (game.atHome && cost) || 0; $('#reefbtn').hidden = !price; if (price) $('#reefbtn span').textContent = gift ? `Offer gift, ${gift} DNA` : `Expand reef, ${cost} DNA`; $('#reefbtn').classList.toggle('ready', !!price && R.dna >= price);
  $('#rallybtn').hidden = !(game.follow || (game.atHome && H.mates > 0)); $('#rallybtn span').textContent = game.follow ? 'Send mates home' : 'Rally mates';''')
r("  const G = R.geo, gd = Math.hypot(G.x, G.y), gk = 42 * (1 - Math.exp(-gd / 110)) / (gd || 1); $('#here').setAttribute('transform', `translate(${50 + G.x * gk} ${50 - G.y * gk})`);",r'''  const G = R.geo, dot = (e, x, y) => { const d = Math.hypot(x, y), k = 42 * (1 - Math.exp(-d / 110)) / (d || 1); e.setAttribute('transform', `translate(${50 + x * k} ${50 - y * k})`); }; dot($('#here'), G.x, G.y); for (const id in RIVALS) { const e = $('#m-' + id), q = R.rivals[id]; e.classList.toggle('met', q.met); e.dataset.s = standing(q); }''')
r("$('#place').textContent = ZONES[game.zone].name;","$('#place').textContent = Q ? (Q.state === 'taken' ? 'Your outpost' : `${RIVALS[game.inside].name}, ${standing(Q)}`) : ZONES[game.zone].name;")
r("let hudT = 0;","let hudT = 0; for (const id in RIVALS) { const [x, y] = RIVALS[id].at, d = Math.hypot(x, y), k = 42 * (1 - Math.exp(-d / 110)) / d, e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.id = 'm-' + id; e.classList.add('reef'); e.setAttribute('transform', `translate(${50 + x * k} ${50 - y * k})`); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 7); c.setAttribute('fill', RIVALS[id].line); e.append(c); $('#here').before(e); }")
r("for (; n < bars.length; n++) bars[n].style.opacity = 0;","if (mode === 'play') { const hearts = []; if (game.raid?.here) hearts.push([game.homePos(), R.home.hp]); if (Q0 && Q0.hp < 99 && Q0.state === 'rival') hearts.push([game.reefPos(game.inside), Q0.hp]); for (const [h, v] of hearts) if (n < bars.length) { const p = world.toScreen(h.x, h.y + game.ref * 1.9), b = bars[n++]; b.style.transform = `translate(${p.x}px,${p.y}px) scale(1.9)`; b.style.opacity = 1; b.firstChild.style.transform = `scaleX(${Math.max(0, v / 100)})`; } } for (; n < bars.length; n++) bars[n].style.opacity = 0;")
r("  let n = 0; for (const c of game.cells)","  const Q0 = game.inside && R.rivals[game.inside]; let n = 0; for (const c of game.cells)")
r("setMode('pause', 'pause'); }","$('#rivals').replaceChildren(...Object.keys(RIVALS).map(id => { const q = r.rivals[id], e = document.createElement('div'); e.dataset.s = q.met ? standing(q) : ''; const i = document.createElement('i'), a = document.createElement('b'), s = document.createElement('span'); i.style.background = q.met ? RIVALS[id].line : '#4a6a72'; a.textContent = q.met ? RIVALS[id].name : 'Unknown colony'; s.textContent = !q.met ? 'Not found yet' : { yours: 'Your outpost', allied: 'Ally', hostile: 'Hostile', wary: 'Wary' }[standing(q)] + (q.state === 'taken' ? '' : `, reef level ${q.level}`); e.append(i, a, s); return e; })); setMode('pause', 'pause'); }")
m.save()
h=F('index.html')
h.r('<button id="matebtn">','<button id="rallybtn" hidden><span></span> <kbd>R</kbd></button><button id="matebtn">')
h.r('<p id="sum"></p>','<p id="sum"></p><div id="rivals"></div>')
h.r("expand it to raise more mates.","expand it to raise more mates, then raid or befriend four rival colonies.")
h.save()
c=F('css/style.css'); c.s+='''
.reef{opacity:0;transition:opacity .5s}.reef.met{opacity:1}#map .reef circle{stroke:#04222b;stroke-width:2;fill:inherit}.reef[data-s=allied] circle{stroke:#ff9fcb!important;stroke-width:4!important}.reef[data-s=yours] circle{fill:#ff9e85!important;stroke:#fff!important;stroke-width:3!important}.reef[data-s=hostile] circle{stroke:#ff3b3b!important;stroke-width:4!important}
#rivals{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:min(520px,100%);text-align:left}#rivals div{display:grid;grid-template-columns:18px 1fr;gap:0 10px;align-items:center;background:var(--panel);border-radius:16px;padding:9px 14px}#rivals i{width:18px;height:18px;border-radius:50%;grid-row:1/3}#rivals b{font:600 17px Fredoka,sans-serif}#rivals span{font-size:14px;font-weight:600;opacity:.9}#rivals [data-s=hostile] span{color:#ff9d8c}#rivals [data-s=allied] span{color:#ffb3d6}@media(max-width:480px){#rivals{grid-template-columns:1fr}}
'''
c.save()
