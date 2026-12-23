from lib import F
f=F('js/game.js')
f.r("import { SPECIES,","import { ZONES, zoneAt, SPECIES,")
f.r("this.endMate(); this.rockT = 14; }",r'''this.endMate(); this.rockT = 14; while (this.world.streams.length) this.world.removeStream(this.world.streams[0]); for (const c of this.world.clouds) c.life = 0; this.vents = []; this.eventT = 40; this.divisions = 0; this.zone = 'open'; this.world.setZone(ZONES.open, true); }
  // position on the big map, measured in body lengths so that it keeps its meaning as you grow
  geo(x, y) { const G = this.run?.geo, L = this.last, S = STAGE_R[this.stage]; return G && L ? { x: G.x + (x - L.x) / S, y: G.y + (y - L.y) / S } : { x: 0, y: 0 }; }
  zoneOf(x, y) { const g = this.geo(x, y); return zoneAt(g.x, g.y); }''')
f.r("this.spawnPlayer(0, 0); if","this.last = { x: 0, y: 0 }; this.zone = zoneAt(save.geo.x, save.geo.y); this.world.setZone(ZONES[this.zone], true); this.spawnPlayer(0, 0); if")
f.r("    add(Math.round(25 * crowd) - this.cells.length);\n","    const Z = ZONES[this.zone]; add(Math.round(26 * crowd) - this.cells.length);\n")
f.r("i < 30 * crowd &&","i < 30 * crowd * Z.greens &&")
f.r("if (this.pellets.length - greens < 10 && Math.random() < .5)","if (this.pellets.length - greens < 10 * Z.meat && Math.random() < .5 * Z.meat)")
f.r("for (let i = W.plants.length; i < 6; i++) { const p = this.ring(first); W.addPlant(p.x, p.y, S * rand(2, 3.4)); }",r'''for (let i = W.plants.length; i < Z.plants; i++) { const p = this.ring(first), weeds = this.zoneOf(p.x, p.y) === 'forest'; W.addPlant(p.x, p.y, S * (weeds ? rand(3, 5.5) : rand(2, 3.4))); }
    for (const o of [...W.streams]) if (far(o, 1.6) || o.w < S * 3) W.removeStream(o);
    if (this.run) for (let i = W.streams.length; i < Z.currents; i++) { const p = this.ring(first); W.addStream(p.x, p.y, rand(0, 6.28), S * rand(16, 24), S * rand(4, 6)); }
    for (const v of [...this.vents]) if (v.life < 0 || far(v, 2.2) || v.r < S * 1.5) { v.life = 0; this.vents.splice(this.vents.indexOf(v), 1); }
    if (this.run) for (let i = this.vents.length; i < 7; i++) { const p = this.ring(first); if (this.zoneOf(p.x, p.y) === 'vents' && !(first && hyp(p.x, p.y) < S * 9) && !this.vents.some(v => hyp(v.x - p.x, v.y - p.y) < S * 9)) this.vents.push(W.addCloud(p.x, p.y, S * rand(3, 5), true)); }''')
f.r("const S = this.ref, opts = [];","const S = this.ref, opts = [], p = this.ring(first), zn = this.zoneOf(p.x, p.y), Z = ZONES[zn];")
f.r("q = s.r / S; if (q < .38 || q > (s.diet === 'meat' ? 2.15 : 2.7)) continue;","q = s.r / S, lim = s.scale || [.38, s.diet === 'meat' ? 2.15 : 2.7]; if (q < lim[0] || q > lim[1]) continue; if (s.home && !s.home[zn]) continue; if (s.behave === 'leech' && (!this.stage || this.cells.filter(c => c.key === k).length > 1)) continue; if ((s.behave === 'tend' || k === 'colossus') && this.cells.some(c => c.key === k)) continue;")
f.r("opts.push([k, s.w * (q","opts.push([k, s.w * (s.home?.[zn] || 1) * (s.diet === 'meat' ? Z.hunters : 1) * (q")
f.r("if (!key) return; const s = SPECIES[key], p = this.ring(first);","if (!key) return; const s = SPECIES[key];")
f.r("    this.collide(); this.feed(dt);\n","    this.places(dt); this.collide(); this.feed(dt);\n")
f.r("for (const cl of this.world.clouds) for (const c of this.cells) if (!c.player &&","for (const cl of this.world.clouds) if (cl.wild) this.poison(cl, dt); else for (const c of this.cells) if (!c.player && !c.immune &&")
f.r("  animate(dt) {",r'''  poison(cl, dt) {
    if (cl.life <= 0) return; for (const c of this.cells) { if (c.immune || hyp(c.x - cl.x, c.y - cl.y) > cl.r * .82 + c.r * .3 || c.safe > 0) continue; c.hp -= c.max * dt * (c.player ? .11 / (1 + (c.toxin || 0)) : .05); c.model.flash = Math.max(c.model.flash, .3); if (c.player) { c.killer = 'poison'; this.emit('poison'); } else { c.by = null; c.ai.state = 'flee'; c.ai.from = cl; c.ai.hold = 1; } }
  }

  /* ---------- zones, currents and natural events ---------- */
  places(dt) {
    const W = this.world, P = this.player, sc = Math.pow(this.ref, .85);
    for (const o of W.streams) { const co = Math.cos(o.a), si = Math.sin(o.a), push = (c, k) => { const dx = c.x - o.x, dy = c.y - o.y, u = (dx * co + dy * si) / o.L, v = (-dx * si + dy * co) / o.w; if (Math.abs(u) > 1 || Math.abs(v) > 1) return; const f = (1 - v * v) * (1 - u * u * u * u) * k * dt; c.x += co * f; c.y += si * f; }; for (const c of this.cells) push(c, sc * 3.6 * Math.min(1, this.ref / c.r + .2)); for (const p of this.pellets) push(p, sc * 3); }
    if (!this.run) return; const S = STAGE_R[this.stage], R = this.run;
    if (P) { R.geo.x += (P.x - this.last.x) / S; R.geo.y += (P.y - this.last.y) / S; this.last.x = P.x; this.last.y = P.y; }
    const z = zoneAt(R.geo.x, R.geo.y); if (z !== this.zone) { this.zone = z; W.setZone(ZONES[z]); const fresh = !R.zones.includes(z); if (fresh) { R.zones.push(z); R.dna += 15; } this.emit('zone', { ...ZONES[z], fresh }); }
    if (P && !this.mate && (this.eventT -= dt) <= 0) { this.eventT = rand(45, 70); this.happening(); }
  }
  happening(kind = ['bloom', 'fall', 'herd'][Math.floor(Math.random() * 3)]) {
    const S = STAGE_R[this.stage], q = this.ring(), P = this.player, x = P.x + (q.x - P.x) * .8, y = P.y + (q.y - P.y) * .8;
    if (kind === 'herd') { const L = Object.keys(SPECIES).filter(k => { const s = SPECIES[k]; return s.school && s.diet === 'plant' && s.r > S * .3 && s.r < S * 1.5 && !s.home; }); if (!L.length) kind = 'bloom'; else { const key = L[Math.floor(Math.random() * L.length)], a = Math.atan2(P.y - y, P.x - x) + rand(-.4, .4); for (let i = 0; i < 9; i++) { const c = this.addCell(key, x + rand(-4, 4) * S, y + rand(-4, 4) * S); c.ai.dir = c.h = a; c.food = .98; } } }
    const scatter = (kind, n, R) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * S * R; this.addPellet(kind, x + Math.cos(a) * d, y + Math.sin(a) * d, S * rand(.25, .4)); } };
    if (kind === 'bloom') scatter('plant', 34, 6); if (kind === 'fall') scatter('meat', 24, 3); this.emit('event', kind);
  }
  // a well-fed cell pinches in two
  divide(c) { const a = c.h + Math.PI / 2, k = this.addCell(c.key, c.x + Math.cos(a) * c.r * .7, c.y + Math.sin(a) * c.r * .7); Object.assign(k, { r: c.r, max: c.max, hp: c.hp, age: .35, h: c.h, vx: Math.cos(a) * c.r * 2, vy: Math.sin(a) * c.r * 2 }); k.food = c.food = .35; c.vx -= k.vx; c.vy -= k.vy; k.ai.dir = c.ai.dir; c.model.kick(8); k.model.kick(8); this.world.addRing(c.x, c.y, c.r * 1.8, c.look.a, .6); this.divisions++; }
  glow(dt) { // camouflage, and everything that shines in the dark
    const W = this.world, D = W.dark, P = this.player;
    for (const c of this.cells) {
      if (c.behave === 'ambush') { const hide = c.ai.state === 'wander' && !(c.ai.tired > 0) ? .74 : 0; c.fog = (c.fog || 0) + (hide - (c.fog || 0)) * Math.min(1, dt * (hide ? 1.2 : 9)); c.model.setFog(c.fog); }
      if (c.glow) { const q = c.lure ? 1.5 : 0; W.light(c.x + Math.cos(c.h) * c.r * q, c.y + Math.sin(c.h) * c.r * q, c.r * (c.lure ? 1.3 : 3.2), c.glow, (.25 + .75 * D) * (.75 + .25 * Math.sin(this.time * 2 + c.age)) * (c.lure ? 1 : .55)); }
    }
    for (const o of this.orbs) W.light(o.x, o.y, o.r * 5, '#ffd75c', .5 + .3 * D); for (const o of this.rocks) W.light(o.x, o.y, o.r * 4, '#ffcf5c', .3 + .5 * D);
    if (D > .3) for (const p of this.pellets.slice(0, 45)) W.light(p.x, p.y, p.r * 3.4, p.kind === 'meat' ? '#ff5a6e' : '#8dff5a', .55 * D);
    if (P) { const q = W.toScreen(P.x, P.y); W.darkU.uP.value.set(q.x / innerWidth * 2 - 1, 1 - q.y / innerHeight * 2); W.darkU.uR.value = .85 * P.view * P.view; } W.lightsDone();
  }
  animate(dt) {''')
f.r("    this.hunted = this.player ?","    this.glow(dt);\n    this.hunted = this.player ?")
f.r("P.speed * sc * m * (this.run.hunger <= 0 ? .75 : 1)","P.speed * sc * m * (this.run.hunger <= 0 ? .75 : 1) * ((P.stun = Math.max(0, (P.stun || 0) - dt)) > 0 ? .3 : 1)")
f.r("    if (A.t <= 0 && A.hold <= 0) {","    if (c.food >= 1 && c.age > 12 && !c.behave && this.cells.length < 34) this.divide(c);\n    if (c.behave === 'leech' && this.leech(c, dt, sc)) return; if (c.behave === 'tend' && this.tend(c, dt, sc)) return;\n    if (A.t <= 0 && A.hold <= 0) {")
f.r("const see = c.r * 3.5 + this.ref * 3.2;","const see = (c.r * 3.5 + this.ref * 3.2) * (c.behave === 'ambush' ? .62 : 1);")
f.r("if (o.diet === 'meat' && o.power && o.r","if (o.diet === 'meat' && o.power && !(o.fog > .4) && o.r")
f.r("if (c.diet === 'meat' && (c.food","if (c.diet === 'meat' && c.power && o.behave !== 'tend' && (c.food")
f.r("(o === P && c.r > P.r * .8)","(o === P && c.r > P.r * (c.brave ? .4 : .8))")
f.r("o.r < c.r * 1.2 &&","o.r < c.r * (c.brave || 1.2) &&")
f.r("let to = A.dir, eff = .3 + .14 * Math.sin(this.time * 1.3 + c.r * 40);","let to = A.dir, eff = c.behave === 'ambush' && A.tired <= 0 ? .03 : .3 + .14 * Math.sin(this.time * 1.3 + c.r * 40);")
f.r("if (A.chase > 9)","if (A.chase > (c.behave === 'ambush' ? 3.5 : 9))")
f.r("if (A.wind <= 0) { A.lunge = .5;","if (c.shock) c.model.flash = .5 + .5 * Math.sin(this.time * 60); if (A.wind <= 0 && c.shock) { const R = (c.r + o.r) * 2.1; A.lunge = .3; this.world.addRing(c.x, c.y, R, '#ffe95c', .5, 1); c.model.kick(6); if (d < R && o.hp > 0 && !(o.safe > 0)) { this.hurt(o, o.player ? o.max * .1 * this.level.dmg : weight(c.r) * 2, c); if (o.player) o.stun = 1.1; else o.ai.stun = 1.2; } if (this.player) this.emit('buzz'); } else if (A.wind <= 0) { A.lunge = .5;")
f.r("A.wind = o === P ? .38 : .15;","A.wind = c.shock ? .6 : o === P ? .38 : .15;")
f.r("  /* ---------- touching, biting, eating",r'''  // latches onto something bigger and drinks from it
  leech(c, dt, sc) {
    const A = c.ai, T = A.on;
    if (T) {
      A.time -= dt; if (T.hp <= 0 || A.time <= 0 || !this.cells.includes(T) || (T.player && (T.dash > 0 || T.safe > 0 || this.mate?.dance))) { A.on = null; A.tired = rand(5, 9); A.state = 'wander'; A.dir = c.h + Math.PI; c.vx = -Math.cos(c.h) * c.r * 9; c.vy = -Math.sin(c.h) * c.r * 9; this.world.burst(c.x, c.y, '#ff8fb0', 6, c.r * 4, c.r * .4, .5); return true; }
      const a = T.h + A.ang, R = T.r * .95 + c.r * .7; c.x = T.x + Math.cos(a) * R; c.y = T.y + Math.sin(a) * R; c.vx = c.vy = 0; c.h = a + Math.PI; c.effort = 1; c.model.open = .6; c.food = 1; T.hp -= T.max * .028 * dt * (T.player ? this.level.dmg : 1); if (T.player) { T.killer = 'Leech'; this.emit('leech'); } return true;
    }
    if (A.tired > 0) return false; let best = null, bd = this.ref * 6; for (const o of this.cells) if (o !== c && !o.behave && o.r > c.r * 1.3 && !(o.safe > 0)) { const d = hyp(o.x - c.x, o.y - c.y) - o.r; if (d < bd) { bd = d; best = o; } } if (!best) return false;
    A.state = 'hunt'; A.target = best; c.h = turnTo(c.h, Math.atan2(best.y - c.y, best.x - c.x), dt * 6); const v = c.speed * sc * .95; c.vx += (Math.cos(c.h) * v - c.vx) * dt * 4; c.vy += (Math.sin(c.h) * v - c.vy) * dt * 4; c.effort = 1; if (bd < c.r * 1.3) { A.on = best; A.time = best.player ? 14 : 6; A.ang = Math.atan2(c.y - best.y, c.x - best.x) - best.h; A.state = 'wander'; A.target = null; } return true;
  }
  // finds the hurt and heals them; nobody hunts it
  tend(c, dt, sc) {
    const A = c.ai; if (A.state === 'flee' && A.hold > 0) return false; let best = null, bd = this.ref * 8; for (const o of this.cells) if (o !== c && o.hp < o.max * .85) { const d = (hyp(o.x - c.x, o.y - c.y) - o.r) * (o.player ? .4 : 1); if (d < bd) { bd = d; best = o; } } if (!best) return false;
    A.state = 'tend'; A.target = null; const dx = best.x - c.x, dy = best.y - c.y, d = hyp(dx, dy), near = d < best.r + c.r * 2.2, v = near ? 0 : c.speed * sc * 1.15; c.h = turnTo(c.h, Math.atan2(dy, dx), dt * 6); c.vx += (Math.cos(c.h) * v + best.vx * (near ? 1 : 0) - c.vx) * dt * 5; c.vy += (Math.sin(c.h) * v + best.vy * (near ? 1 : 0) - c.vy) * dt * 5; c.effort = .8;
    if (near) { best.hp = Math.min(best.max, best.hp + best.max * .07 * dt); c.model.open = .7; if ((A.puff = (A.puff || 0) - dt) <= 0) { A.puff = .35; this.world.burst((c.x + best.x) / 2, (c.y + best.y) / 2, '#ff9fcb', 4, this.ref * 1.4, this.ref * .2, .8); if (best.player) this.emit('tend'); } } return true;
  }

  /* ---------- touching, biting, eating''')
f.r("      const d = hyp(dx, dy) || .01; this.bite(a, b","      if (a.ai.on === b || b.ai.on === a) continue; const d = hyp(dx, dy) || .01; this.bite(a, b")
f.r("    if (c.player) { this.player = null;","    if (c.puff) this.vents.push(Object.assign(this.world.addCloud(c.x, c.y, c.r * 2, true), { life: 9 }));\n    if (c.player) { this.player = null;")
f.r("const g = Math.max(2, Math.round(4 * c.r / this.ref));","const g = Math.max(2, Math.round(4 * c.r / this.ref * ZONES[this.zone].dna));")
f.r("    if (this.pellets.some(p => p.gone))","    for (const p of this.pellets) if (p.kind === 'meat' && p.life <= 0 && !p.gone) { p.kind = 'plant'; p.life = 1e9; p.age = 0; } // uneaten meat feeds new algae\n    if (this.pellets.some(p => p.gone))")
f.r("R.dna += p.kind === 'meat' ? 2 : 1;","R.dnaBit = (R.dnaBit || 0) + (p.kind === 'meat' ? 2 : 1) * ZONES[this.zone].dna; const bit = Math.floor(R.dnaBit + 1e-6); R.dna += bit; R.dnaBit -= bit;")
f.r("this.rockT = 38;","this.rockT = this.zone === 'deep' ? 26 : 38;")
f.save()

f=F('js/main.js')
f.r("import { SPECIES,","import { ZONES, SPECIES,")
f.r("of 12 species found","of ${Object.keys(SPECIES).length} species found")
f.r("ready: false, seen","ready: false, geo: { x: 0, y: 0 }, zones: ['open'], seen")
f.r("  crack() {",r'''  zone(z) { sound.play('zone'); toast(z.name, z.fresh ? `${z.note} +15 DNA` : z.note); bump('#map'); save(); },
  event(kind) { toast({ bloom: 'Algae bloom', fall: 'Something big has died', herd: 'A herd is passing' }[kind], { bloom: 'A cloud of food has opened up nearby.', fall: 'Meat is scattered nearby.', herd: 'Follow them, or watch who does.' }[kind]); },
  poison() { warn('Poisoned water! Get out.'); }, leech() { warn('A leech has latched on. Dash to shake it off.'); }, tend() { sound.play('tend'); }, buzz() { sound.play('zap'); },
  crack() {''')
f.r("by === 'hunger' ? 'You ran out of food.'","by === 'hunger' ? 'You ran out of food.' : by === 'poison' ? 'The water there was poisonous.'")
f.r("let toastT;","let warnT; function warn(t) { const e = $('#warnbar'); e.textContent = t; e.classList.add('on'); clearTimeout(warnT); warnT = setTimeout(() => e.classList.remove('on'), 500); }\nlet toastT;")
f.r("  $('#info').textContent = P ?",r'''  const G = R.geo, gd = Math.hypot(G.x, G.y), gk = 42 * (1 - Math.exp(-gd / 110)) / (gd || 1); $('#here').setAttribute('transform', `translate(${50 + G.x * gk} ${50 - G.y * gk})`); for (const z in ZONES) { const e = $('#z-' + z); e.classList.toggle('known', R.zones.includes(z)); e.classList.toggle('now', game.zone === z); } $('#place').textContent = ZONES[game.zone].name;
  $('#info').textContent = P ?''')
f.save()

f=F('index.html')
f.r('<div id="growth">','''<div id="map"><svg viewBox="0 0 100 100" role="img" aria-label="Map of the drop"><path id="z-shallows" d="M50 50 14.6 14.6A50 50 0 0 1 85.4 14.6z"/><path id="z-vents" d="M50 50 85.4 14.6A50 50 0 0 1 85.4 85.4z"/><path id="z-deep" d="M50 50 85.4 85.4A50 50 0 0 1 14.6 85.4z"/><path id="z-forest" d="M50 50 14.6 85.4A50 50 0 0 1 14.6 14.6z"/><circle id="z-open" cx="50" cy="50" r="21"/><g id="here"><circle r="6"/></g></svg><span id="place"></span></div>
  <div id="growth">''')
f.r('<div id="tip" role="status"></div>','<div id="tip" role="status"></div><div id="warnbar"></div>')
f.r("You steer a tiny cell through a glowing tide pool,","You steer a tiny cell through five zones of a glowing tide pool, from sunny shallows to the dark deep;")
f.save()
f=F('css/style.css')
f.r("#growth,#info,#marks,#acts,#tip)","#growth,#info,#marks,#acts,#tip,#map,#warnbar)")
f.s+='''
#map{position:absolute;left:20px;top:62px;width:92px;text-align:center;font-weight:700;font-size:14px;line-height:1.15;text-shadow:0 1px 6px #04222b}#map svg{display:block;width:92px;overflow:visible;filter:drop-shadow(0 2px 6px #04222b88)}#map path,#map>svg>circle{fill:#0a3a44;stroke:#04222b;stroke-width:2;transition:fill .5s}
#z-shallows.known{fill:#f3d978!important}#z-forest.known{fill:#4d9e55!important}#z-vents.known{fill:#c9604f!important}#z-deep.known{fill:#2d4db0!important}#z-open.known{fill:#2aa79a!important}#map .now{stroke:#fff!important;stroke-width:3!important}#here circle{fill:#fff;stroke:#04222b;stroke-width:2.5}
#warnbar{position:absolute;left:50%;top:30%;transform:translateX(-50%);font:600 clamp(20px,3vw,28px) Fredoka,sans-serif;color:#ffe27a;text-shadow:0 2px 12px #04222b,0 0 4px #04222b;opacity:0;transition:opacity .2s;text-align:center;width:max-content;max-width:90vw}#warnbar.on{opacity:1}
@media(max-width:620px){#map{width:68px;top:58px;font-size:13px;left:14px}#map svg{width:68px}#growth{left:auto;right:14px;transform:none;width:62vw}}
'''
f.save()
