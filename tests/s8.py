from lib import F
d=F('js/data.js'); r=d.r
r("/* ---------- the player's cell ---------- */",'''/* ---------- the ending ----------
   Everything the ending says and where it happens. Add, remove or reword lines freely: each one is shown in turn. */
export const SHORE = { at: [62, 152], reach: 11, size: 34 };   // place on the map and size, in body lengths
export const ENDING = {
  call: ['The tide is turning', 'Follow the gold arrow up through the shallows to the shore.'],
  lines: ['The water is thin here, and warm.', 'You began as a speck in a single drop.', 'Now the whole pool moves aside to let you pass.', 'Beyond the light there is something new to stand on.'],
  title: 'You reached the shore', text: 'The tide pool is yours. What comes next is waiting above the waterline.',
};

/* ---------- the player's cell ---------- */''')
r("  if (!Array.isArray(s.cell.parts) ||","  if (!Array.isArray(s.forms) || !s.forms.length) s.forms = [{ stage: s.stage, diet: s.diet, cell: JSON.parse(JSON.stringify(s.cell)) }];\n  if (!Array.isArray(s.cell.parts) ||")
d.save()

w=F('js/world.js'); r=w.r
r("  clearReef(id = 'home')",'''  // the shore: a bank of pale sand with waves sliding over it, and sunlight pouring in
  setShore(on) {
    if (!on) { if (this.shore) { this.shore.removeFromParent(); this.shore.geometry.dispose(); this.shore.material.dispose(); this.shore = null; } return; } if (this.shore) return;
    const m = this.shore = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA; float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float d=length(v), y=v.y-.12+.1*sin(v.x*3.+.6)+.05*sin(v.x*8.+uT*.15)+(n(v*7.)-.5)*.06;
          float sand=smoothstep(-.32,.3,y), rip=n(vec2(v.x*9.+n(v*5.)*3.,v.y*46.)); vec3 c=mix(vec3(.93,.76,.5),vec3(1.,.93,.75),rip)*(.86+.14*n(v*60.));
          float foam=0.; for(float i=0.;i<3.;i++){ float p=fract(uT*.07+i/3.), e=y-(.42-p*.55)+(n(vec2(v.x*11.+i*7.,uT*.25))-.5)*.05; foam+=(smoothstep(.02,0.,abs(e))*.8+smoothstep(.1,0.,e)*step(0.,e)*.16)*sin(p*3.1416); }
          float sun=pow(max(0.,1.-length((v-vec2(.05,.55))*vec2(.8,1.))),2.); c+=vec3(1.,.9,.6)*sun*.35; float o=max(sand*.92,foam*.75)+sun*.3;
          c=mix(c,vec3(1.),clamp(foam,0.,1.)*.8); gl_FragColor=vec4(c,clamp(o,0.,1.)*smoothstep(1.,.55,d)*uA); ${END} }` })); m.renderOrder = -15; this.scene.add(m);
  }
  placeShore(dt, x, y, R) { const m = this.shore; if (!m) return; const u = m.material.uniforms.uA; u.value = Math.min(1, u.value + dt * .6); m.position.set(x, y, -R * .03); m.scale.setScalar(R); }
  clearReef(id = 'home')''')
w.save()

g=F('js/game.js'); r=g.r
r("import { RIVALS,","import { SHORE, RIVALS,")
r("this.zone = 'open'; this.world.setZone(ZONES.open, true); }","this.zone = 'open'; this.world.setShore(false); this.finale = 0; this.world.setZone(ZONES.open, true); }")
r("else if (this.full && !R.won) { R.won = true; this.emit('win'); }","else if (this.full && !R.won && !R.called) { R.called = true; this.emit('called'); }")
r("  /* ---------- rival colonies ---------- */",'''  /* ---------- the ending ---------- */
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

  /* ---------- rival colonies ---------- */''')
r("    this.colonies(dt); this.raids(dt, seen);","    this.colonies(dt); if (!this.finale) this.raids(dt, seen); this.ending(dt);")
r("P.model.kick(9);","P.model.kick(9); (R.forms = R.forms || []); { const f = { stage: this.stage, diet: P.diet, cell: JSON.parse(JSON.stringify(R.cell)) }, l = R.forms[R.forms.length - 1]; if (l && l.stage === f.stage) R.forms[R.forms.length - 1] = f; else R.forms.push(f); }")
g.save()

m=F('js/main.js'); r=m.r
r("import { RIVALS,","import { Gallery } from './gallery.js';\nimport { SHORE, ENDING, RIVALS,")
r("SET = 'firstdrop.settings.v1';","SET = 'firstdrop.settings.v1', GAL = 'firstdrop.gallery.v1';")
r("function save() { if (game.run) { memory = game.run; store.set(KEY, game.run); } }",'''// the gallery is kept separately, so it survives starting a new game
const found = { seen: [], done: [], ...store.get(GAL) }; if (!Array.isArray(found.seen)) found.seen = []; if (!Array.isArray(found.done)) found.done = [];
function remember(run) { let n = 0; for (const k of run?.seen || []) if (!found.seen.includes(k) && SPECIES[k]) { found.seen.push(k); n++; } if (n) store.set(GAL, found); }
function save() { if (game.run) { memory = game.run; store.set(KEY, game.run); remember(game.run); } }''')
r("dna: 0, home: { level: 1, mates: 2 }","dna: 0, forms: [{ stage: 0, diet, cell: startCell(diet) }], home: { level: 1, mates: 2 }")
# located sounds
r("const events = {","// how a sound should reach you: from the left or right, and quieter when far away\nconst heard = o => o && isFinite(o.x) ? { pan: (o.x - world.focus.x) / world.halfW * .8, near: Math.max(.25, Math.min(1, 1.25 - Math.hypot(o.x - world.focus.x, o.y - world.focus.y) / world.halfW * .7)), size: o.r ? o.r / game.ref : 1 } : undefined;\nconst events = {")
r("  eat() { sound.play('eat');","  eat(p) { sound.play('eat', heard({ ...p, r: 0 }));")
r("bite() { sound.play('bite'); }, ouch()","bite(o) { sound.play('bite', heard(o)); }, ouch()")
r("pop() { sound.play('pop'); }, tired()","pop(o) { sound.play('pop', heard(o)); }, tired()")
r("  win() { sound.play('grow'); save(); setMode('win', 'win'); },",'''  called() { sound.play('call'); save(); toast(...ENDING.call); },
  win() { save(); hideTip(); const R = game.run; found.done.unshift({ diet: R.diet, cell: JSON.parse(JSON.stringify(R.cell)), note: `${span(R.time)}, ${R.seen.length} species found` }); found.done.length = Math.min(24, found.done.length); store.set(GAL, found); sound.play('call'); sound.play('wave'); finaleT = 0; finaleI = -1; setMode('finale'); $('#hud').classList.remove('on'); $('#lines').hidden = false; $('#lines p').textContent = ''; },''')
r("const editor = new Editor(world, sound);",'''const editor = new Editor(world, sound), gallery = new Gallery(world, sound);
const span = t => { const m = Math.max(1, Math.round(t / 60)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} minute${m === 1 ? '' : 's'}`; };
const openGallery = () => { back = mode; remember(game.run); gallery.open({ seen: found.seen, done: found.done, forms: (game.run || loadSave())?.forms }); show('gallery'); }, closeGallery = () => { gallery.close(); show(back === 'pause' ? 'pause' : 'menu'); };
// the ending: a few lines while your cell drifts into the light, then the story of the run
let finaleT = 0, finaleI = -1; const LINE = 4.6;
function finale(dt) {
  finaleT += dt; const i = Math.floor((finaleT - 1.2) / LINE), P = game.player, s = game.shorePos(), e = $('#lines p'); if (i !== finaleI) { finaleI = i; e.classList.remove('on'); if (i >= ENDING.lines.length) return epilogue(); if (i > 0) sound.play('wave'); setTimeout(() => { if (mode === 'finale') { e.textContent = ENDING.lines[Math.max(0, i)] || ''; e.classList.add('on'); } }, i > 0 ? 450 : 0); }
  const dx = s.x - P.x + Math.sin(finaleT * .5) * P.r * 3, dy = s.y + game.ref * 3 - P.y, d = Math.hypot(dx, dy) || 1, k = Math.min(.45, d / (P.r * 6)); game.input.x = dx / d * k; game.input.y = dy / d * k; game.run.hunger = 100;
}
function epilogue() {
  if (mode !== 'finale') return; $('#lines').hidden = true; const R = game.run, q = Object.values(R.rivals), a = q.filter(v => v.state !== 'taken' && standing(v) === 'allied').length, c = q.filter(v => v.state === 'taken').length;
  $('#wintitle').textContent = ENDING.title; $('#wintext').textContent = ENDING.text; gallery.jobs = []; $('#winline').replaceChildren(...gallery.line(R.forms));
  $('#winstats').replaceChildren(...[[span(R.time), 'in the water'], [R.eaten, 'meals'], [R.kills, 'cells beaten'], [`${R.seen.length} of ${Object.keys(SPECIES).length}`, 'species found'], [a, a === 1 ? 'ally' : 'allies'], [c, c === 1 ? 'reef captured' : 'reefs captured']].map(([n, t]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = n; d.append(b, t); return d; }));
  sound.play('grow'); setMode('win', 'win');
}
const leaveEnding = () => { gallery.close(); game.endFinale(); save(); };''')
r("on('#roam', resume); on('#winmenu', menu);","on('#roam', () => { leaveEnding(); resume(); }); on('#winmenu', () => { leaveEnding(); menu(); }); on('#skip', epilogue); on('#gal1', openGallery); on('#gal2', openGallery); on('#galdone', closeGallery);")
r("else if (!$('#settings').hidden) closeSettings();","else if (mode === 'finale') epilogue(); else if (!$('#settings').hidden) closeSettings(); else if (!$('#gallery').hidden) closeGallery();")
r("T[4] = game.orbs[0] || game.rocks[0];","T[4] = R.called && !R.won ? game.shorePos() : game.orbs[0] || game.rocks[0];")
r("dot($('#here'), G.x, G.y);","dot($('#here'), G.x, G.y); dot($('#m-shore'), ...SHORE.at); $('#m-shore').classList.toggle('met', !!(R.called || R.won));")
r("  if (mode === 'edit') {",'''  gallery.frame(); tune(dt);
  if (mode === 'edit') {''')
r("  if (mode === 'play') { steer();","  if (mode === 'finale') { game.update(dt); if (mode === 'finale') finale(dt); } else if (mode === 'play') { steer();")
r("game.viewHalf() * (game.mate?.dance ? .5 : 1)","game.viewHalf() * (game.mate?.dance ? .5 : game.finale ? 1.45 : 1)")
r("if (mode !== 'menu') hud(); if (draw)","if (mode !== 'menu' && mode !== 'finale') hud(); if (draw)")
r("let halted = false,",'''// tell the music where we are and how much danger there is
let chased = 0, growlT = 0;
function tune(dt) {
  const P = game.player, T = mode === 'play' ? game.threats() : [], near = T.reduce((m, c) => Math.max(m, Math.min(1, 1.5 - Math.hypot(c.x - P.x, c.y - P.y) / (P.r * 11))), 0); growlT -= dt;
  if (T.length > chased && growlT < 0 && T.some(c => c.r > P.r * .9)) { growlT = 5; sound.play('growl', heard(T.reduce((a, b) => b.r > a.r ? b : a))); } chased = T.length;
  const shore = mode === 'finale' || mode === 'win' || (mode === 'play' && !!world.shore);
  sound.mood({ theme: mode === 'edit' ? 'editor' : shore ? 'shore' : mode === 'menu' ? 'open' : game.zone, stage: mode === 'menu' ? 1 : mode === 'finale' || mode === 'win' ? 4 : game.stage, danger: mode !== 'play' ? 0 : Math.max(near, game.raid?.here ? .7 : 0, P && P.hp < P.max * .3 ? .5 : 0), quiet: mode === 'pause' || mode === 'dead' ? 1 : 0, swim: mode === 'play' && P ? Math.min(1, P.effort * .8) : 0 });
}
let halted = false,''')
r("window.__game = { game,","window.__game = { sound, gallery, found, finish: epilogue, game,")
m.save()

# emit positions
g=F('js/game.js')
import re
i=g.s.index("this.emit('bite')"); print(g.s[max(0,i-500):i+60]); print('----')
for k in re.finditer(r"this\.emit\('pop'\)", g.s): print(g.s[max(0,k.start()-160):k.end()]); print('--')

h=F('index.html'); r=h.r
r('<button id="set1">Settings</button>','<button id="gal1">Gallery</button><button id="set1">Settings</button>')
r('<button id="set2">Settings</button>','<button id="gal2">Gallery</button><button id="set2">Settings</button>')
h.cut('<section class="screen" id="win"','<section class="screen" id="settings"','''<div id="lines" hidden><p aria-live="polite"></p><button id="skip">Skip</button></div>
<section class="screen" id="win" hidden><h2 id="wintitle"></h2><p id="wintext"></p><div id="winline" class="line"></div><div id="winstats"></div><div class="btns two"><button class="main" id="roam">Keep swimming</button><button id="winmenu">Main menu</button></div></section>
<section class="screen" id="gallery" hidden><h2>Gallery</h2><div id="galtabs"></div><p id="galnote"></p><div id="gallist"></div><button class="main" id="galdone">Done</button></section>
''')
r('<g id="here">','<g id="m-shore" class="reef"><circle r="6" style="--c:#ffe27a"/></g><g id="here">')
r("then raid or befriend four rival colonies.","then raid or befriend four rival colonies, and at last swim for the shore. A gallery keeps every species you find.")
h.save()
c=F('css/style.css'); c.s+='''
/* gallery and ending */
#gallery{justify-content:flex-start;overflow:hidden;gap:12px}#galtabs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;flex:none}#galnote{font-weight:600}
#gallist{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px;width:min(1040px,100%);overflow-y:auto;flex:1 1 0;min-height:0;align-content:start;padding:2px}
.spec{display:flex;flex-direction:column;align-items:center;gap:2px;background:var(--panel);border-radius:22px;padding:10px 12px 14px;text-align:center}.spec strong{font-size:18px;line-height:1.2}.spec span{font:500 15px/1.3 Nunito,sans-serif}.spec em{font:700 14px Nunito,sans-serif;color:var(--sun);margin-top:auto;padding-top:4px}
.pic{width:112px;height:112px}.pic canvas{width:100%;height:100%;display:block;animation:in .3s}.unknown .pic canvas{filter:brightness(0) opacity(.5)}.unknown strong{opacity:.8}
.line{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px}.line .spec{background:none;padding:0;width:112px}.line span{display:none}.line .spec strong{font-size:16px}
#winstats{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 26px;font-weight:600}#winstats b{display:block;font:600 24px/1.1 Fredoka,sans-serif;color:var(--sun)}
.btns.two{grid-template-columns:1fr 1fr;width:min(420px,100%)}.btns.two button{padding-inline:12px}
#lines{position:fixed;inset:auto 0 0;padding:0 24px 9vh;display:grid;justify-items:center;gap:22px;text-align:center;pointer-events:none;background:linear-gradient(transparent,#04222bb0)}#lines p{font:600 clamp(22px,3.6vw,34px)/1.3 Fredoka,sans-serif;text-shadow:0 2px 16px #04222b,0 0 4px #04222b;opacity:0;transition:opacity .45s;min-height:2.6em;display:grid;align-items:end;text-wrap:balance}#lines p.on{opacity:1}#lines button{pointer-events:auto;font-size:16px;min-height:44px;background:#04303a99}
#m-shore.met circle{animation:ready 1s infinite alternate}
@media(max-width:620px){.pic{width:92px;height:92px}#gallist{grid-template-columns:1fr 1fr;gap:8px}.line .spec{width:84px}.line .pic{width:80px;height:80px}.line .spec strong{font-size:14px}}
@media(max-height:560px){#menu .btns{grid-template-columns:1fr 1fr;width:min(480px,100%);gap:8px}}
'''; c.save()
