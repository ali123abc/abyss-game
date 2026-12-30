// The screen where you shape your home reef: seen from above, with things to build and place, coral to move, and colours to choose. The game waits while it is open.
// Whatever you change is changed in the real reef straight away. The rules are in shape.js.
import * as THREE from '../vendor/three.module.min.js';
import { HOME, STAGE_R } from './data.js';
import { coralPlan } from './coral.js';
import { reefGeometry, limbMaterial, HOMECORAL } from './cell.js';
import { BUILDS, DECOR, KINDS, USES, USE_AT, CORALS, FORMS, LINES, roomAt, decorAt, built, count, totals, clash, others, nearest, bankAt, bankThing, itemThing, homePlan, loadShape } from './shape.js';
import { Structure } from './structures.js';

const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TABS = ['Build', 'Decorate', 'Coral', 'Colours'], TURN = Math.PI / 8, copy = o => JSON.parse(JSON.stringify(o));

export class Shaper {
  constructor(world, sound) {
    this.world = world; this.sound = sound; this.tab = 'Build'; this.pics = {}; this.touches = new Map();
    for (const t of TABS) { const b = el('button', 'tab', t); b.onclick = () => { this.tab = t; this.shelf(); sound.play('click'); }; $('#shtabs').append(b); }
    const cv = $('#view'); cv.addEventListener('pointerdown', e => this.open && this.down(e)); addEventListener('pointermove', e => this.open && this.move(e)); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => this.open && this.up(e, n === 'pointercancel'));
    cv.addEventListener('wheel', e => { if (this.open) { e.preventDefault(); this.zoomBy(Math.exp(-clamp(e.deltaY, -80, 80) * .003), e.clientX, e.clientY); } }, { passive: false });
    const on = (id, f) => { $(id).onclick = () => { sound.unlock(); f(); }; };
    on('#shdone', () => this.finish(true)); on('#shcancel', () => this.finish(false)); on('#shundo', () => this.undo()); on('#shin', () => this.zoomBy(1.3)); on('#shout', () => this.zoomBy(1 / 1.3)); on('#shleftturn', () => this.turn(1)); on('#shrightturn', () => this.turn(-1)); on('#shaway', () => this.putAway());
    addEventListener('keydown', e => {
      if (!this.open) return; const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code]; if (step && this.sel) { e.preventDefault(); this.nudge(step[0] * .5, step[1] * .5); }
      if (e.code === 'KeyQ') this.turn(1); if (e.code === 'KeyE') this.turn(-1); if (e.code === 'Delete' || e.code === 'Backspace') this.putAway(); if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); this.undo(); }
    });
    const ring = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color() }, uW: { value: .1 }, uF: { value: .15 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uW,uF; void main(){ float d=length(v), e=fwidth(d)*1.5; float o=smoothstep(1.,1.-e,d)*max(smoothstep(1.-uW-e,1.-uW,d),uF); gl_FragColor=vec4(uC,o); }' })); m.renderOrder = 70; m.visible = false; return m; };
    this.rings = Array.from({ length: 8 }, ring);
  }
  get S() { return this.game.run.home.shape; }
  get level() { return this.game.run.home.level; }
  get run() { return this.game.run; }

  start(game, done) {
    this.game = game; this.done = done; this.open = true; this.sel = null; this.drag = null; this.past = []; this.first = this.snap(); this.zoom = 1; this.pan = { x: 0, y: 0 }; for (const m of this.rings) this.world.scene.add(m); this.shelf(); this.info(); this.say('');
  }
  finish(keep) {
    if (!this.open) return; if (!keep && this.past.length) this.restore(this.first); this.open = false; this.sel = this.drag = null; this.touches.clear(); for (const m of this.rings) m.removeFromParent(); $('#view').style.cursor = ''; this.done(keep && this.past.length > 0);
  }

  /* ---------- remembering ---------- */
  snap() { return copy({ shape: this.S, dna: this.run.dna }); }
  restore(q) { const was = this.S; this.run.home.shape = loadShape(copy(q.shape)); this.run.dna = q.dna; this.sel = null; const S = this.S; if (was.coral !== S.coral || was.form !== S.form || was.line !== S.line) this.game.drawReef(); else this.game.arrange(); this.shelf(); this.info(); }
  keep(q = this.snap()) { this.past.push(q); if (this.past.length > 80) this.past.shift(); }
  undo() { const q = this.past.pop(); if (!q) return; this.drag = null; this.restore(q); this.sound.play('remove'); }
  changed() { this.game.arrange(); this.shelf(); this.info(); }
  say(t) { const e = $('#shmsg'); e.textContent = t; e.classList.toggle('on', !!t); clearTimeout(this.sayT); if (t) this.sayT = setTimeout(() => e.classList.remove('on'), 3000); }
  no(t) { this.say(t); this.sound.play('no'); }

  /* ---------- the things in the reef ---------- */
  // what is chosen: { item } or { bank: number }
  base(sel) { return sel.item || coralPlan(this.level, 'home').find(o => o.k === sel.bank); }
  at(sel) { if (sel.item) return sel.item; const q = bankAt(this.base(sel), this.S.moved); return { x: q.x, y: q.y, a: q.a }; }
  make(sel) { return sel.item ? itemThing(sel.item) : bankThing(this.base(sel)); }
  rest(sel) { return others(this.S, this.level, sel.item, sel.bank); }
  wrong(sel, x, y, a) { return clash(this.make(sel)(x, y, a), this.level, this.rest(sel)); }
  set(sel, x, y, a) { if (sel.item) Object.assign(sel.item, { x, y, a }); else this.S.moved[sel.bank] = [x, y, a]; }
  size(sel) { if (sel.item) return KINDS[sel.item.t].r; const o = this.base(sel), f = bankAt(o).from; return Math.max(...o.lobes.map(l => hyp(l.x - f.x, l.y - f.y) + l.r)); }
  // why nothing more of this kind can be had, or null
  lacks(t) {
    const S = this.S, D = KINDS[t], free = S.store.some(o => o.t === t), does = BUILDS[t];
    if (does ? built(S) >= roomAt(this.level) : S.items.length - built(S) >= decorAt(this.level)) return this.level < HOME.size.length ? `Your reef has no room for more ${does ? 'buildings' : 'decorations'}. Expand it, or put something away.` : `Your reef has no room for more ${does ? 'buildings' : 'decorations'}. Put something away first.`;
    if (does && count(S, t) >= D.most) return `A reef can have ${D.most} of these at most.`; if (!free && this.run.dna < D.cost) return `You need ${D.cost - this.run.dna} more DNA for that.`; return null;
  }
  // takes one from the store, or pays for a new one
  take(t) { const S = this.S, i = S.store.findIndex(o => o.t === t); if (i >= 0) return S.store.splice(i, 1)[0]; this.run.dna -= KINDS[t].cost; return t === 'statue' ? { t, look: copy(this.run.cell) } : { t }; }
  add(t, x, y) {
    const why = this.lacks(t); if (why) { this.no(why); return false; } const probe = { t }, p = nearest(itemThing(probe), this.level, others(this.S, this.level), x, y); if (!p) { this.no('There is no space for it. Move or put away something first.'); return false; }
    this.keep(); const o = { ...this.take(t), x: p[0], y: p[1], a: 0 }; this.S.items.push(o); this.sel = { item: o }; this.changed(); this.sound.play('place'); return true;
  }
  addBank(k, x, y) {
    const o = coralPlan(this.level, 'home').find(o => o.k === k), p = nearest(bankThing(o), this.level, others(this.S, this.level), x, y, 0, 60, [0, .8, 1.6, 2.4]); if (!p) { this.no('There is no space for it. Move or put away something first.'); return false; }
    this.keep(); this.S.away = this.S.away.filter(q => q !== k); this.S.moved[k] = p; this.sel = { bank: k }; this.changed(); this.sound.play('place'); return true;
  }
  putAway() { const q = this.sel; if (!q || this.drag) return; this.keep(); if (q.item) { this.S.items = this.S.items.filter(o => o !== q.item); this.S.store.push(q.item.look ? { t: q.item.t, look: q.item.look } : { t: q.item.t }); } else { this.S.away.push(q.bank); delete this.S.moved[q.bank]; } this.sel = null; this.changed(); this.sound.play('remove'); }
  turn(d) { const q = this.sel; if (!q || this.drag) return; const p = { ...this.at(q) }; for (let i = 1; i <= 16; i++) { const a = p.a + d * TURN * i, why = this.wrong(q, p.x, p.y, a); if (why) continue; this.keep(); this.set(q, p.x, p.y, a); this.changed(); this.sound.play('click'); return; } this.no('It cannot turn here. Move it somewhere with more room.'); }
  nudge(dx, dy) { const q = this.sel; if (!q || this.drag) return; const p = { ...this.at(q) }, why = this.wrong(q, p.x + dx, p.y + dy, p.a); if (why) { this.no(why); return; } this.keep(); this.set(q, p.x + dx, p.y + dy, p.a); this.changed(); }

  /* ---------- pointing and dragging ---------- */
  where(e) { const w = this.world.toWorld(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), h = this.game.homePos(), S = STAGE_R[this.game.stage]; return { x: (w.x - h.x) / S, y: (w.y - h.y) / S }; }
  pick(p) {
    let best = null, bd = 1e9; const near = this.px * 14; for (const o of this.S.items) { const d = hyp(o.x - p.x, o.y - p.y) - Math.max(KINDS[o.t].r, near); if (d < 0 && d < bd) { bd = d; best = { item: o }; } } if (best) return best;
    for (const o of homePlan(this.level, this.S)) for (const l of o.lobes) if (hyp(l.x - p.x, l.y - p.y) < l.r) return { bank: o.k }; return null;
  }
  grab(sel, p, e) { const q = this.at(sel); this.drag = { sel, id: e.pointerId, from: { x: q.x, y: q.y, a: q.a }, dx: q.x - p.x, dy: q.y - p.y, snap: this.snap(), x: e.clientX, y: e.clientY, moved: false }; }
  down(e) {
    this.sound.unlock(); this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.touches.size === 2) { this.drop(true); const [a, b] = [...this.touches.values()]; this.pinch = hyp(a.x - b.x, a.y - b.y); return; }
    const p = this.where(e), hit = this.pick(p); this.sel = hit; this.info(); if (hit) this.grab(hit, p, e); else this.slide = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  move(e) {
    if (this.touches.has(e.pointerId)) this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.touches.size === 2) { const [a, b] = [...this.touches.values()], d = hyp(a.x - b.x, a.y - b.y); this.zoomBy(d / Math.max(1, this.pinch), (a.x + b.x) / 2, (a.y + b.y) / 2); this.pinch = d; return; }
    const c = this.card; if (c && c.id === e.pointerId) { // dragging something new out of the shelf and into the water
      const r = $('#shleft').getBoundingClientRect(), out = e.clientX > r.right || e.clientY < r.top || e.clientX < r.left; if (out && !c.used) { c.used = true; const p = this.where(e); if (c.add(p.x, p.y)) { this.grab(this.sel, this.at(this.sel), e); this.drag.dx = this.drag.dy = 0; this.drag.snap = null; this.drag.moved = true; } } }
    const D = this.drag; if (D && D.id === e.pointerId) {
      if (!D.moved && hyp(e.clientX - D.x, e.clientY - D.y) < 5) return; D.moved = true; const p = this.where(e), x = p.x + D.dx, y = p.y + D.dy; D.why = this.wrong(D.sel, x, y, D.from.a); if (!D.why) D.good = [x, y]; this.set(D.sel, x, y, D.from.a); this.game.arrange(); return;
    }
    const s = this.slide; if (s && s.id === e.pointerId) { this.pan.x -= (e.clientX - s.x) * this.px; this.pan.y += (e.clientY - s.y) * this.px; s.x = e.clientX; s.y = e.clientY; this.hold(); return; }
    if (e.pointerType === 'mouse' && e.target === $('#view')) $('#view').style.cursor = this.pick(this.where(e)) ? 'grab' : '';
  }
  up(e, lost) { this.touches.delete(e.pointerId); if (this.card?.id === e.pointerId) { const c = this.card; setTimeout(() => { if (this.card === c) this.card = null; }); } if (this.slide?.id === e.pointerId) this.slide = null; if (this.drag?.id === e.pointerId) this.drop(lost); }
  // let go: it stays if it fits, slides to the nearest place that does, or goes back
  drop(lost) {
    const D = this.drag; if (!D) return; this.drag = null; if (!D.moved) return; const q = this.at(D.sel); let p = [q.x, q.y, D.from.a];
    if (lost) p = [D.from.x, D.from.y, D.from.a]; else if (D.why) { const n = nearest(this.make(D.sel), this.level, this.rest(D.sel), q.x, q.y, D.from.a, 3); if (n) p = n; else { p = [D.from.x, D.from.y, D.from.a]; this.no(D.why); } }
    this.set(D.sel, ...p); if (D.snap && hyp(p[0] - D.from.x, p[1] - D.from.y) > 1e-6) this.keep(D.snap); else if (D.snap && !D.sel.item && !D.snap.shape.moved[D.sel.bank]) delete this.S.moved[D.sel.bank]; this.changed(); if (!lost) this.sound.play('place');
  }

  /* ---------- the view ---------- */
  // the part of the screen that is not covered by panels
  free() {
    const w = innerWidth, h = innerHeight, l = $('#shleft').getBoundingClientRect(), r = $('#shright').getBoundingClientRect(), tall = q => q.height > h * .8; if (!tall(l)) return { x0: 0, x1: w, y0: Math.max(70, r.bottom), y1: l.top - 54 };
    return tall(r) ? { x0: l.right, x1: r.left, y0: 70, y1: h - 116 } : { x0: l.right, x1: w, y0: r.bottom, y1: h - 56 };   // on a phone held sideways the buttons are in a bar at the top
  }
  hold() { const m = HOME.size[this.level - 1] * (1 - 1 / this.zoom) + 1; this.pan.x = clamp(this.pan.x, -m, m); this.pan.y = clamp(this.pan.y, -m, m); }
  zoomBy(k, x, y) { const was = this.zoom; this.zoom = clamp(was * k, 1, 5); if (x != null) { const f = this.free(), g = this.px * (1 - was / this.zoom); this.pan.x += (x - (f.x0 + f.x1) / 2) * g; this.pan.y -= (y - (f.y0 + f.y1) / 2) * g; } this.hold(); }
  frame(dt) {
    const g = this.game, W = this.world, S = STAGE_R[g.stage], h = g.homePos(), R = HOME.size[this.level - 1], f = this.free(), w = Math.max(120, f.x1 - f.x0), t = Math.max(120, f.y1 - f.y0), H = innerHeight;
    this.px = 2 * R * 1.07 / Math.min(w, t) / this.zoom; const half = this.px * H / 2, cx = (f.x0 + f.x1) / 2 - innerWidth / 2, cy = (f.y0 + f.y1) / 2 - H / 2, asp = innerWidth / H;   // px: body lengths to one pixel
    const D = half; W.frame(dt, h.x + (this.pan.x - cx * this.px) * S, h.y + (this.pan.y + cy * this.px) * S, D * S / (asp < 1 ? 1 + (1 - asp) * .7 : 1), this.fresh); this.fresh = false; W.placeReef('home', dt, h.x, h.y, S, g.homeR(), g.run.home.hp / 100); W.reef.g.visible = true; if (!g.weeds) g.weedsOn(h, S); g.animate(dt * .3); this.marks(h, S);
  }
  marks(h, S) {
    let n = 0; const put = (x, y, r, c, w, fill) => { const m = this.rings[n++]; if (!m) return; m.visible = true; m.position.set(h.x + x * S, h.y + y * S, 0); m.scale.setScalar(r * S); m.material.uniforms.uC.value.set(c); m.material.uniforms.uW.value = w; m.material.uniforms.uF.value = fill; };
    if (this.sel) { const p = this.at(this.sel), D = this.sel.item && BUILDS[this.sel.item.t], bad = this.drag?.moved && this.drag.why, c = bad ? '#ff5a4a' : this.drag?.moved ? '#a6e34d' : '#ffd76a', r = this.size(this.sel); if (D?.reach) put(p.x, p.y, (this.sel.item.t === 'thorns' ? D.r : 0) + D.reach, c, .012, .06); put(p.x, p.y, r * 1.12, c, .07, .16); } for (; n < this.rings.length; n++) this.rings[n].visible = false;
  }

  /* ---------- panels ---------- */
  picture(t) { const id = t + this.S.coral + (t === 'statue' ? JSON.stringify(this.run.cell) : ''); if (!this.pics[id]) { const m = new Structure({ t, look: this.run.cell }, CORALS[this.S.coral].coral), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60), d = KINDS[t].r * 4.5; m.update(1); sc.add(m.g); cam.position.set(0, -d * .5, d * .87 - .6); cam.lookAt(0, 0, -.6); this.pics[id] = this.world.shoot(sc, cam, 168); m.dispose(); } const c = document.createElement('canvas'); c.width = c.height = 168; c.getContext('2d').drawImage(this.pics[id], 0, 0); return c; }
  bankPicture(k) { const id = `bank${k}${this.S.coral}${this.S.form}`; if (!this.pics[id]) { const o = coralPlan(this.level, 'home').find(o => o.k === k), f = bankAt(o).from, m = new THREE.Mesh(reefGeometry([o], CORALS[this.S.coral].coral || HOMECORAL, this.S.form), limbMaterial({ rigid: true })), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 90), d = this.size({ bank: k }) * 4.4; sc.add(m); cam.position.set(f.x, f.y - d * .4, d * .92); cam.lookAt(f.x, f.y, 0); this.pics[id] = this.world.shoot(sc, cam, 168); m.geometry.dispose(); m.material.dispose(); } const c = document.createElement('canvas'); c.width = c.height = 168; c.getContext('2d').drawImage(this.pics[id], 0, 0); return c; }
  // something on the shelf: click it to put it in a free spot, or drag it into the water
  cardFor(pic, name, lines, price, dull, add) {
    const b = el('button', 'part' + (dull ? ' poor' : '')); b.append(pic, el('strong', '', name)); const s = el('span'); lines.forEach(([c, t]) => s.append(el('i', c, t))); b.append(s, el('em', '', price));
    b.onpointerdown = e => { this.card = { id: e.pointerId, add }; b.setPointerCapture?.(e.pointerId); b.releasePointerCapture?.(e.pointerId); }; b.onclick = () => { if (this.card?.used) { this.card = null; return; } this.card = null; add(this.pan.x, this.pan.y); }; b.ondragstart = () => false; return b;
  }
  shelf() {
    const box = $('#shshelf'), S = this.S, at = box.scrollTop, aside = box.scrollLeft, same = this.shown === this.tab; this.shown = this.tab; [...$('#shtabs').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === this.tab)); const L = [];
    if (this.tab === 'Build' || this.tab === 'Decorate') for (const [t, D] of Object.entries(this.tab === 'Build' ? BUILDS : DECOR)) { const n = S.store.filter(o => o.t === t).length; const c = this.cardFor(this.picture(t), D.name, D.good ? [['good', D.good], ['bad', D.bad]] : t === 'statue' ? [['', 'Your cell as it is now, carved in stone.']] : [], n ? `${n} put away, free` : `${D.cost} DNA`, !!this.lacks(t), (x, y) => this.add(t, x, y)); c.dataset.t = t; L.push(c); }
    if (this.tab === 'Coral') {
      L.push(el('p', 'note', 'Drag any bank of coral in your reef to move it. You can also turn it or put it away.')); const away = S.away.filter(k => k < coralPlan(this.level, 'home').length); for (const k of away) { const c = this.cardFor(this.bankPicture(k), 'Bank of coral', [], 'Put away, free', false, (x, y) => this.addBank(k, x, y)); c.dataset.bank = k; L.push(c); }
      const box = el('div', 'sw'); box.append(el('h3', '', 'How it grows')); ['A mix', ...FORMS].forEach((name, i) => { const b = el('button', 'pat', name); b.setAttribute('aria-pressed', S.form === i - 1); b.onclick = () => this.look({ form: i - 1 }); box.append(b); }); L.push(box);
      if (Object.keys(S.moved).length || away.length) { const b = el('button', 'pat', 'Put all coral back where it grew'); b.id = 'shback'; b.onclick = () => this.back(); L.push(b); }
    }
    if (this.tab === 'Colours') {
      const a = el('div', 'sw reefs'); a.append(el('h3', '', 'Coral')); for (const [k, D] of Object.entries(CORALS)) { const b = el('button', 'pat', D.name), i = el('i'); (D.coral || HOMECORAL).forEach(c => { const q = el('b'); q.style.background = `linear-gradient(${c[1]},${c[0]})`; i.append(q); }); b.prepend(i); b.dataset.coral = k; b.setAttribute('aria-pressed', S.coral === k); b.onclick = () => this.look({ coral: k }); a.append(b); }
      const c = el('div', 'sw'); c.append(el('h3', '', 'Heart and border')); const own = el('button', 'pat', 'To match'); own.setAttribute('aria-pressed', !S.line); own.onclick = () => this.look({ line: null }); c.append(own); for (const l of LINES) { const b = el('button', 'dot'); b.style.background = l; b.setAttribute('aria-label', `Colour ${LINES.indexOf(l) + 1}`); b.setAttribute('aria-pressed', S.line === l); b.onclick = () => this.look({ line: l }); c.append(b); } L.push(a, c, el('p', 'note', 'Colours are free to change at any time.'));
    }
    box.replaceChildren(...L); box.scrollTop = same ? at : 0; box.scrollLeft = same ? aside : 0;
  }
  look(q) { if (Object.keys(q).every(k => this.S[k] === q[k])) return; this.keep(); Object.assign(this.S, q); this.game.drawReef(); this.shelf(); this.info(); this.sound.play('click'); }
  // everything you built that would be in the way of the coral's old places is put away
  back() { this.keep(); const S = this.S; S.moved = {}; S.away = []; const plan = homePlan(this.level, S); let n = 0; S.items = S.items.filter(o => { if (!clash(o, this.level, plan)) return true; S.store.push(o.look ? { t: o.t, look: o.look } : { t: o.t }); n++; return false; }); this.sel = null; this.changed(); this.sound.play('place'); if (n) this.say(`${n === 1 ? 'One thing was' : `${n} things were`} in the way and ${n === 1 ? 'is' : 'are'} on the shelf again.`); }
  info() {
    const S = this.S, g = this.game, T = totals(S), q = this.sel, item = q?.item, D = item && KINDS[item.t]; $('#shdna').textContent = this.run.dna; $('#shroom').textContent = `Buildings ${built(S)} of ${roomAt(this.level)}, decorations ${S.items.length - built(S)} of ${decorAt(this.level)}`; $('#shundo').disabled = !this.past.length; $('#shpicked').hidden = !q; if (q) $('#shpicked span').textContent = D ? D.name : 'Bank of coral';
    const row = (k, v, c) => { const d = el('div', c || ''); d.append(el('dt', '', k), el('dd', '', v)); return d; }, pct = (v, more, less) => Math.abs(v - 1) < .01 ? 'As usual' : v > 1 ? `${Math.round((v - 1) * 100)}% ${more}` : `${Math.round((1 - v) * 100)}% ${less}`;
    const n = { feed: 0, raise: 0, guard: 0 }; for (const o of S.items) if (BUILDS[o.t]) n[BUILDS[o.t].use]++; const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0], U = USES[T.use || best]; const site = g.homeSite, L = el('dl'); g.worksOf = null;
    L.append(row('Food for', `${g.food()} mates`), row('Room for', `${g.room()} mates`), row('Young grow up', pct(T.grow * (site?.grow || 1), 'faster', 'slower')), row('Hunters visit', pct(T.visit * (site?.visit || 1), 'more', 'less')), row('Raiders come', pct(T.raid * (site?.raid || 1), 'more', 'less')));
    const s = el('div', 'special' + (T.use ? ' on' : '')); s.append(el('strong', '', T.use ? U.name : 'No speciality yet'), el('span', '', T.use ? U.gives : n[best] ? `${USE_AT - n[best]} more for ${U.what} makes this a ${U.name.toLowerCase()}. ${U.gives}` : `Build ${USE_AT} things with the same purpose to give your reef one.`)); $('#shinfo').replaceChildren(el('h3', '', site?.name || 'Your reef'), L, s);
  }
}
