// The cell editor: a rotatable 3D cell, a shelf of parts, body and colour controls, live statistics.
import * as THREE from '../vendor/three.module.min.js';
import { PARTS, SLOTS, SWATCHES, PATTERNS, SPECIES, STAGE_NAME, cellStats, slotsUsed, single } from './data.js';
import { CellModel, partAnchor } from './cell.js';

const $ = s => document.querySelector(s), copy = c => ({ ...c, parts: c.parts.map(p => ({ ...p })) });
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const TABS = ['Mouths', 'Movement', 'Defence', 'Abilities', 'Senses', 'Body', 'Colour'];
const VIEW = { flagellum: { x: .65, y: 0, d: 4.6 }, cilia: { x: -.2, y: 0, d: 2.4 }, jaw: { x: -.15, y: -.16, d: 2.6 }, filter: { x: -.2, y: -.16, d: 2 }, proboscis: { x: .1, y: -.16, d: 2.9 }, plate: { x: -.32, y: -.16, d: 2.8 }, eye: { x: -.3, y: -.16, d: 1.6 }, stalk: { x: -.45, y: -.16, d: 2.6 }, zap: { x: -.05, y: -.16, d: 2 }, toxin: { x: -.25, y: -.16, d: 1.8 }, spike: { x: -.05, y: -.16, d: 2.2 }, jet: { x: -.15, y: -.16, d: 2.6 } };

export class Editor {
  constructor(world, sound) {
    this.world = world; this.sound = sound; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 100); this.pivot = new THREE.Group(); this.scene.add(this.pivot); this.tab = 'Mouths'; this.thumbs = {}; this.sel = -1; this.ray = new THREE.Raycaster();
    for (const t of TABS) { const b = el('button', 'tab', t); b.dataset.t = t; b.onclick = () => { this.tab = t; this.shelf(); sound.play('click'); }; $('#tabs').append(b); }
    const cv = $('#view'); this.marks = [0, 1].map(() => { const m = el('div', 'mark'); $('#editor').append(m); return m; });
    cv.addEventListener('pointerdown', e => this.open && this.down(e)); addEventListener('pointermove', e => this.open && this.move(e)); addEventListener('pointerup', e => this.open && this.up(e)); addEventListener('pointercancel', () => { this.drag = null; });
    cv.addEventListener('wheel', e => { if (this.open) this.zoom = Math.max(.65, Math.min(1.5, this.zoom * (1 + Math.sign(e.deltaY) * .08))); }, { passive: true });
    $('#undo').onclick = () => { const s = this.past.pop(); if (!s) return; this.cell = s.cell; this.dna = s.dna; this.sel = -1; this.changed(); this.shelf(); sound.play('remove'); };
    $('#removepart').onclick = () => this.remove(this.sel); $('#hatch').onclick = () => this.finish(true); $('#cancel').onclick = () => this.finish(false);
    addEventListener('keydown', e => { if (!this.open) return; if ((e.code === 'Delete' || e.code === 'Backspace') && this.sel >= 0) this.remove(this.sel); if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); $('#undo').click(); } });
  }
  start(run, done) {
    this.run = run; this.done = done; this.cell = copy(run.cell); this.dna = run.dna; this.past = []; this.sel = -1; this.yaw = .5; this.tilt = -.45; this.zoom = 1; this.t = 0; this.drag = null; this.open = true; this.slots = SLOTS[Math.min(4, run.stage + (run.ready ? 1 : 0))];
    this.model = new CellModel(copy(this.cell)); this.pivot.add(this.model.group); this.world.use(this.scene, this.cam); $('#edtitle').textContent = run.ready ? `Becoming a ${STAGE_NAME[run.stage + 1]}` : 'Redesign your cell'; this.shelf(); this.changed(true);
  }
  finish(ok) { if (!this.open) return; if (ok && !this.cell.parts.some(p => PARTS[p.t].group === 'Mouths')) { this.say('Your cell needs a mouth, or it will starve.'); return; } this.open = false; this.model.dispose(); this.world.use(null); if (ok) { this.run.cell = this.cell; this.run.dna = this.dna; } this.done(ok); }
  save() { this.past.push({ cell: copy(this.cell), dna: this.dna }); if (this.past.length > 60) this.past.shift(); }
  say(t) { const e = $('#edmsg'); e.textContent = t; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), 3200); this.sound.play('no'); }

  /* ---------- changing the design ---------- */
  snap(a) { a = Math.abs(a); return a < .14 ? 0 : a > 3 ? Math.PI : a; }
  can(t) { if (this.dna < PARTS[t].cost) { this.say(`You need ${PARTS[t].cost - this.dna} more DNA for that.`); return false; } if (slotsUsed(this.cell) >= this.slots) { this.say('No room left. Remove a part, or grow to fit more.'); return false; } return true; }
  add(t, a) { if (!this.can(t)) return -1; this.save(); if (a == null) { a = PARTS[t].at; for (let k = 1; k < 12 && this.cell.parts.some(p => Math.abs(p.a - a) < .26); k++) a = Math.max(0, Math.min(Math.PI, PARTS[t].at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3)); a = this.snap(a); } this.dna -= PARTS[t].cost; this.cell.parts.push({ t, a }); this.sel = this.cell.parts.length - 1; this.changed(); this.model.kick(4); this.sound.play('place'); return this.sel; }
  remove(i) { const p = this.cell.parts[i]; if (!p) return; this.save(); this.dna += PARTS[p.t].cost; this.cell.parts.splice(i, 1); this.sel = -1; this.changed(); this.model.kick(-4); this.sound.play('remove'); }
  changed(first) {
    if (!first) this.model.rebuild(copy(this.cell)); $('#eddna').textContent = this.dna; $('#edslots').textContent = `${slotsUsed(this.cell)} of ${this.slots} parts`; $('#undo').disabled = !this.past.length; this.stats();
    document.querySelectorAll('#shelf .part').forEach(b => b.classList.toggle('poor', PARTS[b.dataset.p].cost > this.dna)); const s = this.cell.parts[this.sel]; $('#picked').hidden = !s; if (s) $('#picked span').textContent = `${PARTS[s.t].name}${single(s) ? '' : ' pair'}`;
  }
  stats() {
    const now = cellStats(this.cell), was = cellStats(this.run.cell), rows = [['Speed', s => (s.speed - 3) / 4.5], ['Agility', s => (s.turn * s.accel - 6) / 60], ['Health', s => s.tough / 3.2], ['Attack', s => s.power * .4 + s.spikes * .06 + s.toxin * .1 + s.zap * .14], ['Defence', s => s.plates * .17 + s.spikes * .05], ['Sight', s => (s.view - .75) / .75]];
    const box = $('#stats'); box.replaceChildren(...rows.map(([n, f]) => { const r = el('div', 'stat'), v = Math.max(.03, Math.min(1, f(now))), o = Math.max(.03, Math.min(1, f(was))); r.append(el('span', '', n)); const b = el('i'); b.style.setProperty('--v', v); b.style.setProperty('--o', o); r.append(b, el('em', v > o + .005 ? 'up' : v < o - .005 ? 'down' : '', v > o + .005 ? '▲' : v < o - .005 ? '▼' : '')); return r; }));
    $('#diet').textContent = now.plant && now.meat ? 'Eats algae and meat' : now.meat ? 'Eats meat' : now.plant ? 'Eats algae' : 'Cannot eat anything';
  }
  thumb(t) { if (!this.thumbs[t]) this.thumbs[t] = this.world.portrait({ ...this.run.cell, len: 1.1, taper: 0, lump: 0, parts: [{ t, a: 0 }], bare: true }, 150, VIEW[t]); const c = el('canvas'); c.width = c.height = 150; c.getContext('2d').drawImage(this.thumbs[t], 0, 0); return c; }
  shelf() {
    document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === this.tab)); const box = $('#shelf'); box.replaceChildren(); box.scrollTop = 0;
    if (this.tab === 'Body') {
      const sl = (n, k, a, b, st) => { const l = el('label', 'slide', n), i = el('input'); i.type = 'range'; i.id = 'b-' + k; i.min = a; i.max = b; i.step = st; i.value = this.cell[k]; i.onpointerdown = i.onkeydown = () => { if (!i.held) { i.held = true; this.save(); } }; i.oninput = () => { this.cell[k] = +i.value; if (k === 'freq' && !this.cell.lump) { this.cell.lump = .05; $('#b-lump').value = .05; } this.changed(); }; i.onchange = () => { i.held = false; this.model.kick(3); }; l.append(i); return l; };
      box.append(sl('Length', 'len', .85, 1.75, .01), sl('Front to back', 'taper', -.35, .4, .01), sl('Bumps', 'lump', 0, .11, .005), sl('Bump count', 'freq', 3, 11, 1), el('p', 'note', 'Long cells swim faster. Round cells turn faster and take more damage. Shape changes are free.')); return;
    }
    if (this.tab === 'Colour') {
      const row = (n, k) => { const w = el('div', 'sw'); w.append(el('h3', '', n)); for (const c of SWATCHES) { const b = el('button', 'dot'); b.style.background = c; b.setAttribute('aria-label', `${n} ${c}`); b.setAttribute('aria-pressed', this.cell[k] === c); b.onclick = () => { this.save(); this.cell[k] = c; this.thumbs = {}; this.changed(); this.shelf(); this.model.kick(3); this.sound.play('place'); }; w.append(b); } return w; };
      const w = el('div', 'sw pats'); w.append(el('h3', '', 'Pattern')); for (const [n, v] of PATTERNS) { const b = el('button', 'pat', n); b.setAttribute('aria-pressed', this.cell.pat === v); b.onclick = () => { this.save(); this.cell.pat = v; this.changed(); this.shelf(); this.sound.play('place'); }; w.append(b); } box.append(row('Main colour', 'a'), row('Second colour', 'b'), w); return;
    }
    for (const [k, p] of Object.entries(PARTS)) if (p.group === this.tab) {
      const have = this.run.unlocked.includes(k), b = el('button', 'part' + (have ? '' : ' locked')); b.dataset.p = k; b.append(this.thumb(k), el('strong', '', have ? p.name : 'Undiscovered'), el('span', '', have ? p.text : `Crack open a meteor, or beat a ${SPECIES[p.from].name}.`)); if (have) b.append(el('em', '', `${p.cost} DNA`)); b.disabled = !have;
      b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { this.drag = { t: k, x: e.clientX, y: e.clientY, from: 'shelf' }; } }); b.onclick = () => { if (this.skipClick) { this.skipClick = false; return; } this.add(k); }; b.classList.toggle('poor', p.cost > this.dna); box.append(b);
    }
  }

  /* ---------- rotating and dragging ---------- */
  local(e) { const g = this.model.group; this.ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.cam); const inv = g.matrixWorld.clone().invert(), o = this.ray.ray.origin.clone().applyMatrix4(inv), d = this.ray.ray.direction.clone().transformDirection(inv), t = -o.z / d.z, c = this.cell, s = 1 / Math.sqrt(c.len); return { x: (o.x + d.x * t) / (c.len * s), y: (o.y + d.y * t) / s }; }
  screen(p, side) { const v = partAnchor(this.cell, p, side); if (p.t !== 'eye' && p.t !== 'stalk') v.multiplyScalar(1.14); v.applyMatrix4(this.model.group.matrixWorld).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  down(e) {
    let best = -1, bd = e.pointerType === 'mouse' ? 34 : 46; this.cell.parts.forEach((p, i) => { for (const s of single(p) ? [1] : [1, -1]) { const q = this.screen(p, s), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < bd) { bd = d; best = i; } } }); this.sel = best; this.changed(true);
    this.drag = best >= 0 ? { i: best, x: e.clientX, y: e.clientY, from: 'cell' } : { turn: true, x: e.clientX, y: e.clientY };
  }
  move(e) {
    const D = this.drag; if (!D) return; const dx = e.clientX - D.x, dy = e.clientY - D.y;
    if (D.turn) { this.yaw += dx * .009; this.tilt = Math.max(-1.25, Math.min(.5, this.tilt + dy * .007)); D.x = e.clientX; D.y = e.clientY; return; }
    if (!D.on && Math.hypot(dx, dy) < 7) return; const q = this.local(e), rho = Math.hypot(q.x, q.y), near = rho < 1.6 && isFinite(rho);
    if (!D.on) { if (D.from === 'shelf') { if (!this.can(D.t)) { this.drag = null; this.skipClick = true; return; } this.skipClick = true; } else this.save(); D.on = true; }
    if (D.from === 'shelf' && D.i == null) { if (!near) return; D.i = this.add(D.t, this.snap(Math.atan2(q.y, q.x))); if (D.i < 0) this.drag = null; return; }
    const p = this.cell.parts[D.i]; if (!p) return; D.off = !near; document.body.classList.toggle('dropoff', D.off); if (near) { const a = this.snap(Math.atan2(q.y, q.x)); if (Math.abs(a - p.a) > .015) { p.a = a; this.changed(); } }
  }
  up() { const D = this.drag; this.drag = null; document.body.classList.remove('dropoff'); setTimeout(() => { this.skipClick = false; }, 0); if (!D?.on || D.i == null) return; if (D.off) { const s = this.past.pop(); this.cell = s.cell; this.dna = s.dna; if (D.from === 'cell') this.remove(D.i); else { this.sel = -1; this.changed(); this.sound.play('remove'); } } else { this.model.kick(3); this.sound.play('place'); } }

  frame(dt) {
    const w = innerWidth, h = innerHeight, narrow = w < 980, c = this.cam; this.t += dt; this.world.time += dt; this.world.bgU.uT.value = this.world.time;
    const D = (narrow ? 9.6 : 9.2) * this.zoom * Math.max(1, (narrow ? 1 : 1.25) / (w / h) * (narrow ? .75 : 1.15)) * (narrow ? Math.max(1, h * .42 / Math.max(90, $('#left').offsetTop - 220)) : 1); c.aspect = w / h; c.position.set(0, 0, D); c.lookAt(0, 0, 0);
    // leave room for the panels
    const L = narrow ? 0 : $('#left').offsetWidth, R = narrow ? 0 : $('#right').offsetWidth, B = narrow ? h - $('#left').offsetTop + 100 : 0, T = narrow ? 120 : 0; c.setViewOffset(w, h, (R - L) / 2, (B - T) / 2, w, h); c.updateProjectionMatrix();
    this.pivot.rotation.x = this.tilt; this.model.update(dt, 1, 0, 0, 0, this.yaw, .3, 1, Math.sin(this.t * .6) * .6); this.scene.updateMatrixWorld();
    const p = this.cell.parts[this.sel]; this.marks.forEach((m, k) => { const on = p && (k === 0 || !single(p)); m.style.opacity = on ? 1 : 0; if (on) { const q = this.screen(p, k ? -1 : 1); m.style.transform = `translate(${q.x}px,${q.y}px)`; } });
  }
}
