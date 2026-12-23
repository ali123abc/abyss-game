from lib import F
import re
# ---------- shaders: safe maths, bite marks ----------
f=F('js/cell.js')
f.r("d=dot(N,L)*.5+.5, f=pow(1.-max(dot(N,E),0.),2.5);","d=dot(N,L)*.5+.5, f=pow(clamp(1.-dot(N,E),.0001,1.),2.5);")
f.r("float nv=max(dot(N,E),0.), f","float nv=clamp(dot(N,E),0.,.9999), f")
f.r("uA*pow(max(-dot(N,L),0.),1.5)","uA*pow(max(-dot(N,L),.0001),1.5)")
f.s=f.s.replace("pow(max(dot(N,H),0.)","pow(max(dot(N,H),.0001)")
f.s=f.s.replace("vN=normalize(mat3(modelMatrix)*n);","vN=mat3(modelMatrix)*n; vN/=max(length(vN),1e-6);").replace("vN=normalize(mat3(modelMatrix)*normal);","vN=mat3(modelMatrix)*normal; vN/=max(length(vN),1e-6);")
f.s=f.s.replace("vec3 N=normalize(vN), E","vec3 N=vN/max(length(vN),1e-5), E")
f.r("uFade: { value: 1 }, uWater","uFade: { value: 1 }, uBites: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, 0)) }, uWater")
f.r("uniform float uPat,uThick,uFlash,uFog,uFade; varying","uniform float uPat,uThick,uFlash,uFog,uFade; uniform vec3 uBites[5]; varying")
f.r("p=bend(p); vO=position;","p=bend(p); vO=position;")
f.r("        float nv=clamp","        float wound=0.; for(int i=0;i<5;i++){ vec3 b=uBites[i]; if(b.z<.01) continue; vec2 q=vO.xy-b.xy; float a=atan(q.y,q.x+1e-5); float w=length(q)/(b.z*(1.+.13*sin(a*7.+b.x*9.)+.07*sin(a*13.))); if(w<.78) discard; wound=max(wound,1.-smoothstep(.8,1.25,w)); }\n        float nv=clamp")
f.r("        c=mix(c,vec3(1.,.93,.88),uFlash*.7);","        c=mix(c,vec3(.5,.02,.06)+f*vec3(.5,.1,.1),wound*.92); a=max(a,wound*.95);\n        c=mix(c,vec3(1.,.93,.88),uFlash*.7);")
f.r("  setFog(v) {",r'''  // teeth marks: chunks missing from the outline that close up again as the cell heals
  mark(angle, size) { const e = edge(this.look, angle), B = this.bites, near = B.find(b => Math.hypot(b.x - e.x, b.y - e.y) < .3); if (near) { near.s = Math.min(.42, near.s + size * .35); return; } if (B.length >= 5) B.shift(); B.push({ x: e.x * .97, y: e.y * .97, s: size, now: 0 }); }
  heal(health, dt) { const B = this.bites, U = this.mm.uniforms.uBites.value, want = Math.min(1, (1 - health) * 2.6); for (let i = 0; i < 5; i++) { const b = B[i]; if (!b) { U[i].z = 0; continue; } b.now += (b.s * want - b.now) * Math.min(1, dt * (want * b.s > b.now ? 14 : 1.5)); U[i].set(b.x, b.y, b.now); } if (want < .06 && B.length) B.length = 0; }
  setFog(v) {''')
f.r("this.mood = 0; this.moodNow = 0;","this.mood = 0; this.moodNow = 0; this.bites = [];")
# coral for the home reef
f.s+=r'''
const CORAL = [['#ff7f6b', '#ffd0b0'], ['#ff9fcb', '#ffe3f0'], ['#ffb347', '#fff0b8'], ['#a97bff', '#e6d2ff'], ['#46d6b8', '#d4fff0']];
export function reefGeometry(level) {
  const g = new Parts(), rnd = i => { const s = Math.sin(i * 57.3 + 4.1) * 9431; return s - Math.floor(s); };
  const branch = (p, a, len, w, depth, c, id) => { const q = V(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len, p.z + len * .28); g.tube(t => V(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t + Math.sin(t * 3.14) * len * .1), t => w * (1 - t * .35), 5, 7, c[0], depth ? c[0] : c[1]); if (!depth) { g.ball(q, w * .85, c[1], undefined, undefined, 8); return; } for (const s of [-1, 1]) branch(q, a + s * (.38 + rnd(id + s) * .3), len * .74, w * .68, depth - 1, c, id * 2 + s); };
  const n = 4 + level * 3;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996, R = .5 + Math.sqrt(k) * 1.15, x = Math.cos(a) * R, y = Math.sin(a) * R, c = CORAL[k % 5], kind = k % 4;
    if (kind === 0) for (let j = 0; j < 4; j++) branch(V(x, y, -1.7), a + j * 1.57 + rnd(k) * .8, .8, .19, 2, c, k * 7 + j);
    else if (kind === 1) { g.ball(V(x, y, -1.6), .85, c[0], undefined, V(1, 1, .75), 14); for (let j = 0; j < 14; j++) { const b = j * 2.4, q = Math.sqrt(j / 14) * .72; g.ball(V(x + Math.cos(b) * q, y + Math.sin(b) * q, -1.6 + .6 * Math.sqrt(1 - q * q)), .13, c[1], undefined, undefined, 6); } }
    else if (kind === 2) for (let j = 0; j < 6; j++) { const b = j * 1.05 + rnd(k), q = j ? .5 : 0, h = .8 + rnd(k * 9 + j) * .6; g.tube(t => V(x + Math.cos(b) * q * (1 + t * .5), y + Math.sin(b) * q * (1 + t * .5), -2 + h * t), t => .22 + .1 * t * t, 6, 9, c[0], c[1]); g.ball(V(x + Math.cos(b) * q * 1.5, y + Math.sin(b) * q * 1.5, -2 + h), .22, '#4a1a3a', undefined, V(1, 1, .3), 8); }
    else for (let j = 0; j < 11; j++) { const b = j * .571 + rnd(k), L = .9 + rnd(k + j) * .5; g.tube(t => V(x + Math.cos(b) * L * t, y + Math.sin(b) * L * t, -1.9 + 1.1 * Math.sin(t * 1.9)), t => .1 * (1 - t * .5), 9, 6, c[0], c[1], t => [-Math.sin(b), Math.cos(b), .14 * t, t * 2 + j]); }
  }
  return g.build();
}
'''
f.save()

f=F('js/world.js')
f.r("import { CellModel, Parts,","import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';\nimport { reefGeometry, CellModel, Parts,")
f.r("this.composer.addPass(this.pass);",r'''this.composer.addPass(this.pass);
    // the glow spreads any broken pixel into a black block, so broken pixels are replaced before it runs
    this.composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, uPx: this.pxU = { value: new THREE.Vector2(.001, .001) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'varying vec2 v; uniform sampler2D tDiffuse; uniform vec2 uPx; bool ok(vec3 c){ return c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r<64.&&c.g<64.&&c.b<64.; } void main(){ vec3 c=texture2D(tDiffuse,v).rgb; if(!ok(c)){ vec3 s=vec3(0.); float n=0.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec3 q=texture2D(tDiffuse,v+vec2(x,y)*uPx).rgb; if(ok(q)){ s+=q; n+=1.; } } c=n>0.?s/n:vec3(.02,.1,.14); } gl_FragColor=vec4(c,1.); }' }));''')
f.r("this.composer.setSize(w, h);","this.composer.setSize(w, h); this.pxU.value.set(1 / (w * this.ratio), 1 / (h * this.ratio));")
f.r("const n = this.sn = 500;","const n = this.sn = 1000;")
f.r("  addGhost(model",r'''  // blood or poison left hanging in the water
  drip(x, y, color, size, life = 2.6) { const c = this.gc.set(color), i = this.si = (this.si + 1) % this.sn, a = Math.random() * 6.283; this.sp.set([x, y, -.1 * size], i * 3); this.sv.set([Math.cos(a) * size * .5, Math.sin(a) * size * .5, 0, life, life], i * 5); this.sc.set([c.r, c.g, c.b, .8], i * 4); this.sr.array[i] = size * (.6 + Math.random() * .8); }
  /* the home reef and the edge of its territory */
  setReef(level) {
    this.clearReef(); if (!level) return; const g = new THREE.Group(), m = new THREE.Mesh(reefGeometry(level), limbMaterial({ rigid: true })); m.material.uniforms.uFog.value = .06; g.add(m);
    const e = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uP: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy*1.06; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uP; void main(){ float d=length(v),a=atan(v.y,v.x+1e-5); float w=d+.006*sin(a*18.+uT*.8); float line=smoothstep(.014,.003,abs(w-.985))*(.55+.45*smoothstep(-.2,.3,sin(a*46.+uT*.5))); float in_=smoothstep(1.,.96,w)*(.035+.12*smoothstep(.72,1.,w)); gl_FragColor=vec4(mix(vec3(1.,.62,.52),vec3(1.,.95,.85),uP),min(1.,line*.8+in_+uP*smoothstep(1.,.9,w)*.35)); ${END} }` })); e.renderOrder = -20; g.add(e);
    this.reef = { g, m, e, grow: 0, pulse: 1 }; this.scene.add(g);
  }
  clearReef() { if (this.reef) { this.reef.g.removeFromParent(); for (const m of [this.reef.m, this.reef.e]) { m.geometry.dispose(); m.material.dispose(); } this.reef = null; } }
  placeReef(dt, x, y, S, R) { const q = this.reef; if (!q) return; q.grow = Math.min(1, q.grow + dt * .8); q.pulse = Math.max(0, q.pulse - dt * .7); const k = 1 - Math.pow(1 - q.grow, 3), n = this.bgU.uT.value; q.g.position.set(x, y, 0); q.m.scale.setScalar(S * (.35 + .65 * k) * 1.15); q.m.material.uniforms.uPhase.value = n * 1.2; q.e.scale.setScalar(R * 1.06 * (.8 + .2 * k)); q.e.position.z = -S; q.e.material.uniforms.uP.value = q.pulse; }
  addGhost(model''')
f.save()

f=F('js/data.js')
f.r("[26, 50, 70, 90, 115]","[40, 85, 130, 175, 220]")
f.r("export const ZONES = {","export const HOME = { size: [9, 12.5, 16.5, 21, 26], mates: [2, 3, 5, 7, 9], cost: [40, 110, 220, 360] }; // territory radius in body lengths, mates it can support, DNA to reach the next level\nexport const ZONES = {")
f.r("  if (!Array.isArray(s.cell.parts)","  if (!s.home) s.home = { level: Math.min(5, s.stage + 1), mates: HOME.mates[Math.min(4, s.stage)] };\n  if (!Array.isArray(s.cell.parts)")
f.save()

f=F('js/audio.js')
f.r("discover: () =>","swallow: () => { this.tone(380 * r, 90, .3, 'sine', .5); this.tone(120, 210 * r, .16, 'sine', .4, .24); }, born: () => [660, 880].forEach((f, i) => this.tone(f, f * 1.2, .2, 'sine', .22, i * .1)),\n      discover: () =>")
f.save()

g=F('js/game.js')
r=g.r
r("import { ZONES,","import { HOME, ZONES,")
r("this.divisions = 0;","this.divisions = 0; for (const s of this.eaten || []) s.model.dispose(); this.eaten = []; this.world.clearReef(); this.bornT = 25;")
r("this.zone = zoneAt(save.geo.x","this.world.setReef(save.home.level); this.zone = zoneAt(save.geo.x")
r("Math.round(26 * crowd) - this.cells.length","Math.round(16 * crowd) - this.cells.filter(c => !c.kin).length")
r("i < 30 * crowd * Z.greens","i < 21 * crowd * Z.greens")
r("< 10 * Z.meat && Math.random() < .5 * Z.meat","< 6 * Z.meat && Math.random() < .3 * Z.meat")
r("3 + Math.floor(rand(0, 2)) : 1","2 + Math.floor(rand(0, 2)) : 1")
r("hunters > 7","hunters > 5")
r("this.cells.length < 34","this.cells.length < 20")
r("this.pellets.length < 60","this.pellets.length < 36")
r("i < 9; i++) { const c = this.addCell(key","i < 6; i++) { const c = this.addCell(key")
r("this.cells.length > 42","this.cells.length > 28")
r("scatter('plant', 34, 6)","scatter('plant', 24, 6)"); r("scatter('meat', 24, 3)","scatter('meat', 15, 3)")
r("this.eventT = rand(45, 70)","this.eventT = rand(60, 95)")
r("if (!c.player && (far(c, 2.3)","if (!c.player && !c.kin && (far(c, 2.3)")
r("if (first && this.player && hyp(p.x - this.player.x","if (this.run && s.diet === 'meat' && s.r > S && this.inHome(p.x, p.y, 1.1)) return;\n    if (first && this.player && hyp(p.x - this.player.x")
# home
r("  // a well-fed cell pinches in two",r'''  /* ---------- home territory ---------- */
  homeR() { return HOME.size[this.run.home.level - 1] * STAGE_R[this.stage]; }
  homePos() { const S = STAGE_R[this.stage], G = this.run.geo; return { x: this.last.x - G.x * S, y: this.last.y - G.y * S }; }
  inHome(x, y, k = 1) { if (!this.run) return false; const h = this.homePos(); return hyp(x - h.x, y - h.y) < this.homeR() * k; }
  get full() { return this.run.growth >= STAGE_NEED[this.stage]; }
  // growing up needs a full growth bar and a territory big enough for the next size
  checkReady() { const R = this.run; if (this.stage < 4 && !R.ready && this.full) { if (R.home.level >= this.stage + 2) { R.ready = true; this.emit('ready'); } else if (!R.told) { R.told = true; this.emit('needhome'); } } }
  growReef() { const R = this.run, H = R.home, c = HOME.cost[H.level - 1]; if (!c || !this.player || !this.inHome(this.player.x, this.player.y)) return false; if (R.dna < c) { this.emit('poor', c - R.dna); return false; } R.dna -= c; H.level++; H.mates = Math.min(HOME.mates[H.level - 1], H.mates + 1); this.bornT = 12; this.world.setReef(H.level); const h = this.homePos(); this.world.addRing(h.x, h.y, this.homeR(), '#ffd0c0', 1.3); this.world.burst(h.x, h.y, '#ffb09a', 40, this.homeR() * .8, this.ref * .4, 1.6); this.emit('reef', H.level); this.checkReady(); return true; }
  addKin(x, y) { const c = this.run.cell, P = this.ref, r = STAGE_R[this.stage] * rand(.78, .95), s = cellStats(c), pale = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .72 + 255 * .28).toString(16).padStart(2, '0')).join('');
    const k = { ...s, kin: true, key: 'kin', name: 'mate', r, x, y, vx: 0, vy: 0, h: rand(0, 6.28), cool: 0, touch: 0, dash: 0, age: 0, effort: .3, turn: 4, speed: Math.min(5, s.speed * .9), tough: s.tough * 1.1, power: Math.max(.6, s.power), spikes: 0, toxin: 0, school: 0, food: .6, wound: 0, diet: s.meat && !s.plant ? 'meat' : 'plant', look: { ...c, a: pale(c.a), b: pale(c.b), parts: c.parts.map(p => ({ ...p })) }, ai: { state: 'wander', t: 0, dir: rand(0, 6.28), tired: 0 } };
    k.max = k.hp = 10 * weight(r) * k.tough; k.model = new CellModel(k.look); this.world.scene.add(k.model.group); this.cells.push(k); return k; }
  colony(dt) {
    const H = this.run.home, W = this.world, h = this.homePos(), R = this.homeR(), P = this.player, seen = Math.abs(h.x - W.focus.x) < W.halfW * 1.6 + R && Math.abs(h.y - W.focus.y) < W.half * 1.6 + R, S = STAGE_R[this.stage]; W.placeReef(dt, h.x, h.y, S, R); W.reef.g.visible = seen;
    const kin = this.cells.filter(c => c.kin); if (!seen) { for (const c of kin) { c.model.dispose(); this.cells.splice(this.cells.indexOf(c), 1); } } else for (let i = kin.length + (this.mate?.kin ? 1 : 0); i < H.mates; i++) { const a = rand(0, 6.28), d = rand(.15, .5) * R; this.addKin(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); }
    if (H.mates < HOME.mates[H.level - 1] && (this.bornT -= dt) <= 0) { this.bornT = 40; H.mates++; if (seen) { const a = rand(0, 6.28), k = this.addKin(h.x + Math.cos(a) * S * 2, h.y + Math.sin(a) * S * 2); k.model.kick(8); W.addRing(k.x, k.y, S * 2.2, '#ffc2de', .8); W.burst(k.x, k.y, '#ffe3f0', 14, S * 3, S * .3, 1); } this.emit('born', seen); }
    this.atHome = !!P && hyp(P.x - h.x, P.y - h.y) < R; if (this.atHome && P.wound2 !== this.time) P.hp = Math.min(P.max, P.hp + P.max * .035 * dt);
    for (const c of kin) { c.hp = Math.min(c.max, c.hp + c.max * .03 * dt); c.food = Math.max(c.food, .35); }
  }
  // mates graze near the reef and gang up on hunters that come too close
  kinThink(c) { const h = this.homePos(), R = this.homeR(), A = c.ai; let foe = null, bd = 1e9; for (const o of this.cells) if (!o.kin && !o.player && o.diet === 'meat' && (o.power || o.behave) && o.r < c.r * 2.6 && !(o.fog > .4) && hyp(o.x - h.x, o.y - h.y) < R * 1.1) { const d = hyp(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; foe = o; } } if (foe && c.hp > c.max * .35) { A.state = 'hunt'; A.target = foe; A.t = .3; return true; } if (hyp(c.x - h.x, c.y - h.y) > R * .85) { A.state = 'wander'; A.target = null; A.dir = Math.atan2(h.y - c.y, h.x - c.x) + rand(-.4, .4); A.t = .6; return true; } return false; }

  // a well-fed cell pinches in two''')
r("    if (!this.run) return; const S = STAGE_R[this.stage], R = this.run;","    if (!this.run) return; const S = STAGE_R[this.stage], R = this.run; this.colony(dt);")
r("    if (A.t <= 0 && A.hold <= 0) {","    if (c.kin && A.t <= 0 && this.kinThink(c)) { /* decided */ }\n    else if (A.t <= 0 && A.hold <= 0) {")
r("if (c.food > .9 && c.age > 28 && !c.behave","if (c.food > .9 && c.age > 28 && !c.behave && !c.kin")
r("if (c.diet === 'meat' && c.power && o.behave !== 'tend'","if (c.diet === 'meat' && c.power && !(c.kin && o.player) && o.behave !== 'tend'")
r("const v = d * (o === P ? .85 : 1); if (v < pd)","const v = d * (o === P ? .85 : 1) * (o.hp < o.max * .55 ? .55 : 1); if (v < pd)")
r("(c.food < .55 ||","(c.food < (o.hp < o.max * .55 ? .8 : .55) ||")
r("const d = hyp(o.x - c.x, o.y - c.y) - o.r - c.r; if (d > see) continue;","const d = hyp(o.x - c.x, o.y - c.y) - o.r - c.r; if (d > see * (c.diet === 'meat' && o.hp < o.max * .55 ? 1.5 : 1)) continue;")
r("for (const c of this.cells) if (c.key && !R.seen","for (const c of this.cells) if (c.key && !c.kin && !R.seen")
r("if (c !== P && hyp(c.x - P.x, c.y - P.y) < R + c.r * .6)","if (c !== P && !c.kin && hyp(c.x - P.x, c.y - P.y) < R + c.r * .6)")
r("if (!c.player && !c.immune && hyp","if (!c.player && !c.kin && !c.immune && hyp")
r("  hurt(c, dmg, by, soft) {","  hurt(c, dmg, by, soft) {\n    if (c.kin && (by?.player || by?.kin)) return;")
r("if (!a.power || a.cool > 0 || (a.key && a.key === b.key)","if (!a.power || a.cool > 0 || (a.player && b.kin) || (a.key && a.key === b.key)")
r("  sting(a, b) { if (","  sting(a, b) { if ((a.player && b.kin) || (a.kin && b.player)) return; if (")
r("  ram(a, b, nx, ny) { if (!a.player ||","  ram(a, b, nx, ny) { if (!a.player || b.kin ||")
# swallow + marks + trails
r("a.model.kick(3.5); b.model.kick(-4);",r'''a.model.kick(3.5);
    if (b.r < a.r * .62 && !(b.spikes > .3) && !b.kin && !b.player && b.power !== a.power + 9) { this.swallow(a, b); return; }
    b.model.kick(-4); b.model.mark(Math.atan2(-dy, -dx) - b.h, clamp(.3 * a.r / b.r, .15, .36));''')
r("  // the player's spikes and plates",r'''  // small prey goes down whole: dragged into the mouth, then seen dissolving inside
  swallow(a, b) {
    this.cells.splice(this.cells.indexOf(b), 1); b.hp = 0; b.model.mood = 1; b.model.moodNow = 1; a.cool = .55; a.model.open = 1.3; this.eaten.push({ model: b.model, by: a, r: b.r, x: b.x, y: b.y, h: b.h, t: 0, key: b.key, n: clamp(Math.round(2 + b.r / this.ref * 2.6), 2, 6) }); if (a.player) this.emit('swallow');
  }
  digest(dt) {
    for (const s of [...this.eaten]) {
      s.t += dt; const a = s.by, done = () => { s.model.dispose(); this.eaten.splice(this.eaten.indexOf(s), 1); }; if (!this.cells.includes(a) && !(a.player && this.player === a)) { done(); continue; }
      const co = Math.cos(a.h), si = Math.sin(a.h), G = .42;
      if (s.t < G) { const k = s.t / G, e = k * k * (3 - 2 * k), mx = a.x + co * a.r * 1.05, my = a.y + si * a.r * 1.05; a.model.open = 1.1; const w = Math.sin(s.t * 60) * .35 * (1 - k); s.model.update(dt, s.r + (Math.min(s.r, a.r * .36) - s.r) * e, s.x + (mx - s.x) * e, s.y + (my - s.y) * e, 0, s.h + w, 1.4, -1, 0); s.model.group.scale.x *= 1 + .45 * Math.sin(k * 3.14); s.model.group.scale.y *= 1 - .3 * Math.sin(k * 3.14); continue; }
      if (!s.down) { s.down = true; a.model.gulp(); a.model.kick(5); this.world.burst(a.x + co * a.r, a.y + si * a.r, '#ff6a78', 9, a.r * 1.8, a.r * .16, .6); if (a.player) { this.emit('swallowed'); const g = Math.max(2, Math.round(4 * s.r / this.ref * ZONES[this.zone].dna)); this.run.dna += g; this.run.kills++; this.emit('kill', { x: a.x, y: a.y, g }); const q = CARRIES[s.key]; if (q && !this.run.unlocked.includes(q) && !this.orbs.some(o => o.part === q)) this.addOrb(q, a.x - co * a.r * 3, a.y - si * a.r * 3); this.eat({ kind: 'meat', x: a.x + co * a.r, y: a.y + si * a.r, r: a.r * .22 }, s.n * .8); } else { a.food = Math.min(1, a.food + .3); a.hp = Math.min(a.max, a.hp + a.max * .1); } }
      const k = Math.min(1, (s.t - G) / 2.6), back = .75 - 1.0 * Math.min(1, (s.t - G) * 1.6), q = Math.min(s.r, a.r * .36) * (1 - k * .75); s.model.mm.uniforms.uFade.value = 1 - k; s.model.update(dt, q, a.x + co * a.r * back, a.y + si * a.r * back, a.r * .12, a.h + Math.PI * .5 + Math.sin(s.t * 5) * .4 * (1 - k), .4 * (1 - k)); s.model.group.position.z = a.r * .15; if (k >= 1) done();
    }
  }
  // wounded cells bleed, poisoned cells leave a sickly trail; hunters notice blood from further away
  trails(dt) { for (const c of this.cells) { const f = c.hp / c.max; c.model.heal(f, dt); c.sick = Math.max(0, (c.sick || 0) - dt); if (f > .62 && !c.sick) continue; if ((c.dripT = (c.dripT || 0) - dt) > 0) continue; c.dripT = c.sick ? .13 : .1 + f * .28; const a = c.h + Math.PI + rand(-.6, .6); this.world.drip(c.x + Math.cos(a) * c.r * .8, c.y + Math.sin(a) * c.r * .8, c.sick ? '#c6f03a' : c.puff ? '#ff9a3c' : '#d81f3f', c.r * (c.sick ? .3 : .2 + .16 * (1 - f)), 2.8); } }
  // the player's spikes and plates''')
r("this.places(dt); this.collide(); this.feed(dt);","this.places(dt); this.collide(); this.digest(dt); this.trails(dt); this.feed(dt);")
r("c.ai.state = 'flee'; c.ai.from = cl; c.ai.hold = 1; }\n","c.sick = 5; c.ai.state = 'flee'; c.ai.from = cl; c.ai.hold = 1; }\n")
r("c.model.flash = Math.max(c.model.flash, .3); if (c.player)","c.model.flash = Math.max(c.model.flash, .3); c.sick = 3; if (c.player)")
r("if (c.puff) this.vents","if (c.kin) { this.run.home.mates = Math.max(1, this.run.home.mates - 1); this.emit('lostmate'); }\n    if (c.puff) this.vents")
# player killed by something huge is swallowed too
r("c.hp = 0; this.world.addGhost(c.model, c.r, c.x, c.y, c.h);","c.hp = 0; const big = c.player && c.by && c.by.r > c.r * 1.7 && c.by.diet === 'meat' && this.cells.includes(c.by); if (big) this.eaten.push({ model: c.model, by: c.by, r: c.r, x: c.x, y: c.y, h: c.h, t: 0, n: 2 }); else this.world.addGhost(c.model, c.r, c.x, c.y, c.h);")
# eat multiplier, readiness
r("  eat(p) {","  eat(p, mul = 1) {")
r("v = clamp(p.r / (P.r * .22), .3, 1.4), g","v = clamp(p.r / (P.r * .22), .3, 1.4) * mul, g")
r("(p.kind === 'meat' ? 2 : 1) * ZONES","(p.kind === 'meat' ? 2 : 1) * mul * ZONES")
g.cut("    if (R.growth >= STAGE_NEED[this.stage] && !R.won && !R.ready)","  }\n\n  /* ---------- evolving","    if (this.stage < 4) { R.growth = Math.min(R.growth, STAGE_NEED[this.stage]); this.checkReady(); } else if (this.full && !R.won) { R.won = true; this.emit('win'); }\n")
r("R.slips = 0;","R.slips = 0; R.told = false;")
r("    this.world.setStage(this.stage); this.world.addRing(x, y, r * 6","    for (const c of this.cells.filter(c => c.kin)) { c.model.dispose(); this.cells.splice(this.cells.indexOf(c), 1); } if (up) this.world.reef.grow = .3;\n    this.world.setStage(this.stage); this.world.addRing(x, y, r * 6")
# respawn at home
r("  revive() { const R = this.run, a = this.anchor;","  revive() { const R = this.run, a = this.homePos(); a.x += STAGE_R[this.stage] * 3; this.last = { x: a.x, y: a.y }; R.geo = { x: 3, y: 0 }; this.anchor.x = a.x; this.anchor.y = a.y; this.world.frame(0, a.x, a.y, this.viewHalf(), true);")
# mates at home become the partner
r("const p = this.ring(), c = this.run.cell; this.mate = {","const near = this.cells.filter(c => c.kin && hyp(c.x - P.x, c.y - P.y) < P.r * 14).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0]; if (near) { this.cells.splice(this.cells.indexOf(near), 1); this.mate = { x: near.x, y: near.y, h: near.h, vx: 0, vy: 0, r: near.r, eff: 1, dance: 0, t: 0, model: near.model, kin: true }; return true; }\n    const p = this.ring(), c = this.run.cell; this.mate = {")
g.save()

m=F('js/main.js'); r=m.r
r("import { ZONES,","import { HOME, ZONES,")
r("  ready() { sound","  needhome() { sound.play('discover'); toast('Fully grown, but your home is too small', `Bring ${HOME.cost[game.run.home.level - 1]} DNA back to your reef and expand it.`); },\n  poor(n) { sound.play('no'); toast('Not enough DNA', `You need ${n} more to expand the reef.`); }, reef(l) { sound.play('grow'); save(); toast('Your territory has grown', `Level ${l}. It can now support ${HOME.mates[l - 1]} mates.`); }, born(seen) { if (seen) sound.play('born'); }, lostmate() { toast('You lost a mate', 'Another will hatch at the reef before long.'); }, swallow() { sound.play('bite'); }, swallowed() { sound.play('swallow'); },\n  ready() { sound")
r("dna: 0, hunger","dna: 0, home: { level: 1, mates: 2 }, hunger")
r("if (e.code === 'KeyF') callMate();","if (e.code === 'KeyF') callMate(); if (e.code === 'KeyG') game.growReef();")
r("$('#matebtn').addEventListener","$('#reefbtn').addEventListener('click', e => { e.currentTarget.blur(); game.growReef(); }); $('#matebtn').addEventListener")
r("Array.from({ length: 6 }, (_, i)","Array.from({ length: 7 }, (_, i)"); r("i === 5 ? ' pink' : ''","i === 5 ? ' pink' : i === 6 ? ' home' : ''")
r("game.mate && !game.mate.leave ? game.mate : null; }","game.mate && !game.mate.leave ? game.mate : null; T[6] = game.atHome ? null : game.homePos(); }")
r("  const G = R.geo, gd","  const H = R.home, cost = HOME.cost[H.level - 1]; $('#home').textContent = `Reef level ${H.level}, ${H.mates} mate${H.mates === 1 ? '' : 's'}`; $('#reefbtn').hidden = !(game.atHome && cost); if (cost) $('#reefbtn span').textContent = `Expand reef, ${cost} DNA`; $('#reefbtn').classList.toggle('ready', R.dna >= cost);\n  const G = R.geo, gd")
r("'They pause just before they lunge.'","'x'") if False else None
r("Avoid bigger cells with jaws.","This coral reef is home. Spend DNA here to expand it. Avoid bigger cells with jaws.")
r("They pause just before they lunge.","")
r("1100); },","1100); },") if False else None
m.save()
h=F('index.html')
h.r('<span id="place"></span></div>','<span id="place"></span><span id="home"></span></div>')
h.r('<button id="matebtn">','<button id="reefbtn" hidden><span></span> <kbd>G</kbd></button><button id="matebtn">')
h.r("but lose some growth.","but lose some growth. You will hatch at your reef.")
h.r("as you grow through five sizes.","as you grow through five sizes. A coral reef is your home: expand it to raise more mates.")
h.save()
c=F('css/style.css')
c.s+='''
#home{display:block;margin-top:4px;color:#ffc9ba;font-size:14px}.home path{fill:#ffd0c0}#acts #reefbtn.ready{background:var(--coral);color:#3a0d0a}#map{width:112px;text-align:left}#map #place{display:block;margin-top:4px}
'''
c.save()
