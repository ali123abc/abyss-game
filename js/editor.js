// The cell editor: a rotatable 3D cell, a shelf of parts, body and colour controls, live statistics.
import * as THREE from '../vendor/three.module.min.js';
import { PARTS, SLOTS, SWATCHES, PATTERNS, SPECIES, cellStats, slotsUsed, single, sides, costOf, worth, sizeOf, grown, SIZES, ZONES, ABILITIES, abilityKeys, isMouth, mouthOf } from './data.js';
import { CellModel, partAnchor, bodyPoint, edge } from './cell.js';
import { copyCell as copy } from './family.js';
import { SURFACES, EYES, TRIMS, MOST } from './style.js';

const $ = s => document.querySelector(s);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const low = s => s[0].toLowerCase() + s.slice(1);
const TABS = ['Mouths', 'Movement', 'Defence', 'Abilities', 'Senses', 'Body', 'Colour', 'Looks', 'Trims'], LOOKS = ['Colour', 'Looks', 'Trims'];   // the last three cost nothing and change nothing but how a cell looks
const TRIM = 1000, isTrim = i => i >= TRIM;   // trims are held apart from the parts that do something. Their places in the list are counted from here
const FIXED = ['plate', 'horn', 'toxin', 'beak', 'eye'];   // parts that keep their own colours
const VIEW = { flagellum: { x: .65, y: 0, d: 4.6 }, cilia: { x: -.2, y: 0, d: 2.4 }, jaw: { x: -.15, y: -.16, d: 2.6 }, filter: { x: -.2, y: -.16, d: 2 }, proboscis: { x: .1, y: -.16, d: 2.9 }, plate: { x: -.32, y: -.16, d: 2.8 }, eye: { x: -.3, y: -.16, d: 1.6 }, stalk: { x: -.45, y: -.16, d: 2.6 }, zap: { x: -.05, y: -.16, d: 2 }, toxin: { x: -.25, y: -.16, d: 1.8 }, spike: { x: -.05, y: -.16, d: 2.2 }, jet: { x: -.15, y: -.16, d: 2.6 }, beak: { x: -.05, y: -.16, d: 2.4 }, horn: { x: -.05, y: -.16, d: 2.7 }, fin: { x: -.1, y: -.1, d: 2.9 }, feeler: { x: .15, y: -.05, d: 3.6 }, lamp: { x: 0, y: -.16, d: 2.1 }, whirl: { x: .02, y: -.16, d: 2.9 }, skirt: { x: -.75, y: 0, d: 5.4 }, quill: { x: -.05, y: 0, d: 3.6 }, decoy: { x: .3, y: -.12, d: 3.7 }, plume: { x: .15, y: .02, d: 3.3 }, whisker: { x: 0, y: 0, d: 4 } };
// how far each part sticks out, so that it can be grabbed anywhere along its length
const REACH = { flagellum: 1.5, proboscis: .75, feeler: 1.05, fin: .6, spike: .5, horn: .55, jet: .4, zap: .5, jaw: .45, beak: .5, lamp: .45, stalk: .25, filter: .3, cilia: .25, toxin: .2, plate: .1, eye: 0, whirl: .55, skirt: .15, quill: .4, decoy: 1.15, plume: .95, whisker: .85 };
const SIZE = [.65, 1.45], TURN = .8, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const DEF = { fw: 1, mw: 1, bw: 1, ps: 1, pc: .75, op: 0, ss: 1 };
const reach = t => REACH[t] ?? TRIMS[t]?.reach ?? 0;

export class Editor {
  constructor(world, sound) {
    this.world = world; this.sound = sound; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 100); this.pivot = new THREE.Group(); this.scene.add(this.pivot); this.tab = 'Mouths'; this.thumbs = {}; this.sel = -1; this.ray = new THREE.Raycaster();
    for (const t of TABS) { const b = el('button', 'tab', t); b.dataset.t = t; b.onclick = () => { this.tab = t; this.shelf(); sound.play('click'); }; $('#tabs').append(b); }
    const cv = $('#view'); this.marks = [0, 1].map(() => { const m = el('div', 'mark'); $('#editor').append(m); return m; });
    cv.addEventListener('pointerdown', e => this.open && this.down(e)); addEventListener('pointermove', e => this.open && this.move(e)); addEventListener('pointerup', e => this.open && this.up(e)); addEventListener('pointercancel', () => this.open && this.up(null));
    cv.addEventListener('dblclick', () => { if (this.open) this.view(); });
    // the grip at a part's tip resizes and turns it; the round handles on the body reshape it
    this.grip = el('div', 'handle grip'); this.grip.onpointerdown = e => this.hold(e, { grip: true }); this.shape = ['len', 'fw', 'fw', 'mw', 'mw', 'bw', 'bw'].map((k, i) => { const h = el('div', 'handle'); h.onpointerdown = e => this.hold(e, { shape: k, side: i % 2 ? 1 : -1 }); return h; }); $('#editor').append(this.grip, ...this.shape); this.ghost = el('div', 'ghost'); document.body.append(this.ghost);
    $('#redo').onclick = () => this.step(this.next, this.past); $('#resetview').onclick = () => this.view(); $('#solo').onclick = () => this.solo();
    for (const [id, k] of [['#psize', 's'], ['#pturn', 'r']]) { const i = $(id); i.onpointerdown = i.onkeydown = () => { if (!i.held) { i.held = true; this.save(); } }; i.oninput = () => { const p = this.at(this.sel); if (!p) return; p[k] = +i.value; this.changed(); }; i.onchange = () => { i.held = false; }; }
    { const i = $('#pcol'); i.onfocus = i.onchange = () => { i.held = false; }; i.oninput = () => { const p = this.at(this.sel); if (!p) return; if (!i.held) { i.held = true; this.save(); } p.c = i.value; this.changed(); }; }
    cv.addEventListener('wheel', e => { if (this.open) this.zoom = Math.max(.65, Math.min(1.5, this.zoom * (1 + Math.sign(e.deltaY) * .08))); }, { passive: true });
    $('#undo').onclick = () => this.step(this.past, this.next);
    $('#removepart').onclick = () => this.remove(this.sel); $('#hatch').onclick = () => this.finish(true); $('#cancel').onclick = () => this.finish(false);
    addEventListener('keydown', e => { if (!this.open) return; if ((e.code === 'Delete' || e.code === 'Backspace') && this.sel >= 0) this.remove(this.sel); if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.code === 'KeyY')) { e.preventDefault(); $(e.code === 'KeyY' || e.shiftKey ? '#redo' : '#undo').click(); } const p = this.at(this.sel); if (p && !/INPUT/.test(e.target.tagName) && ['ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); if (!e.repeat) this.save(); this.put(p, p.a + (e.code === 'ArrowLeft' ? .05 : -.05), true); this.changed(); } });
  }
  // colour: only colours and patterns can be changed
  start(run, done, { title, slots, cancel = 'Leave unchanged', ok = 'Hatch this cell', colour = false } = {}) {
    this.run = run; this.done = done; this.cell = copy(run.cell); this.cell.trims ||= []; this.dna = run.dna; this.past = []; this.next = []; this.sel = -1; this.view(); this.t = 0; this.drag = null; this.open = true; this.slots = slots ?? SLOTS[run.stage]; this.colour = colour; this.tab = colour ? 'Colour' : this.tab; document.querySelectorAll('.tab[data-t]').forEach(b => { b.hidden = colour && !LOOKS.includes(b.dataset.t); }); $('#cancel').textContent = cancel; $('#hatch').textContent = ok; $('#edtop p').hidden = colour;
    this.model = new CellModel(copy(this.cell)); this.model.still = true; this.pivot.add(this.model.group); this.world.use(this.scene, this.cam); $('#edtitle').textContent = title || 'Redesign your cell'; this.shelf(); this.changed(true);
  }
  finish(ok) { if (!this.open) return; if (ok && !this.cell.parts.some(p => PARTS[p.t].group === 'Mouths')) { this.say('Your cell needs a mouth, or it will starve.'); return; } this.open = false; this.drag = null; this.hot = null; $('#view').style.cursor = ''; this.ghost.classList.remove('on'); this.model.dispose(); this.world.use(null); if (ok) { this.run.cell = this.cell; this.run.dna = this.dna; } this.done(ok); }
  view() { this.yaw = .5; this.tilt = -.3; this.zoom = 1; }
  save(s = { cell: copy(this.cell), dna: this.dna }) { this.past.push(s); this.next = []; if (this.past.length > 60) this.past.shift(); }
  step(from, to) { const s = from.pop(); if (!s) return; to.push({ cell: copy(this.cell), dna: this.dna }); this.cell = s.cell; this.dna = s.dna; this.sel = -1; this.changed(); this.shelf(); this.sound.play('remove'); }
  say(t) { const e = $('#edmsg'); e.textContent = t; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), 3200); this.sound.play('no'); }

  /* ---------- changing the design ---------- */
  // the part or trim at a place in the list
  at(i) { return isTrim(i) ? this.cell.trims[i - TRIM] : this.cell.parts[i]; }
  // move a part to an angle; pairs mirror themselves, and parts near the middle settle on the centre line
  put(p, a, fine) { a = wrap(a); const m = Math.abs(a), k = fine ? .02 : .11; p.a = m < k ? 0 : m > Math.PI - k ? Math.PI : p.solo || isMouth(p.t) ? a : m; }
  solo() { const p = this.at(this.sel); if (!p || single(p)) return; if (isTrim(this.sel)) { this.save(); p.solo = !p.solo; if (!p.solo) { delete p.solo; p.a = Math.abs(p.a); } this.changed(); this.sound.play('place'); return; } const q = { ...p, solo: !p.solo, a: Math.abs(p.a) }, d = costOf(q) - costOf(p), diff = d < 0 && p.n ? -Math.floor(-d / 2) : d; if (diff > this.dna) { this.say(`You need ${diff - this.dna} more DNA for the pair.`); return; } this.save(); this.dna -= diff; if (!q.solo) delete q.solo; this.cell.parts[this.sel] = q; this.changed(); this.sound.play('place'); }
  // a cell has one mouth: choosing another swaps it for the old one, which is sold
  old(t, c = this.cell) { return isMouth(t) ? c.parts[mouthOf(c)] : null; }
  price(t) { const o = this.old(t); return PARTS[t].cost - (o ? worth(o) : 0); }
  can(t) { if (TRIMS[t]) { if (this.cell.trims.length < MOST) return true; this.say(`${MOST} trims is the most a cell can wear. Take one off first.`); return false; } const o = this.old(t); if (o?.t === t) { this.say('Your cell already has this mouth.'); return false; } if (this.dna < this.price(t)) { this.say(`You need ${this.price(t) - this.dna} more DNA for that.`); return false; } if (!o && slotsUsed(this.cell) >= this.slots) { this.say('No room left. Remove a part, or grow to fit more.'); return false; } return true; }
  add(t, a) { if (!this.can(t)) return -1; this.save(); if (this.old(t)) { const i = mouthOf(this.cell); this.dna -= this.price(t); this.cell.parts[i] = { t, a: this.cell.parts[i].a }; this.sel = i; this.changed(); this.model.kick(4); this.sound.play('place'); return i; } if (a == null) { a = PARTS[t].at; for (let k = 1; k < 12 && this.cell.parts.some(p => Math.abs(p.a - a) < .26); k++) a = Math.max(0, Math.min(Math.PI, PARTS[t].at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3));  } this.dna -= PARTS[t].cost; const p = { t, a }; this.put(p, a); this.cell.parts.push(p); this.sel = this.cell.parts.length - 1; this.changed(); this.model.kick(4); this.sound.play('place'); return this.sel; }
  addTrim(t) { if (!this.can(t)) return; this.save(); const at = TRIMS[t].at; let a = at; for (let k = 1; k < 12 && this.cell.trims.some(p => Math.abs(p.a - a) < .3); k++) a = clamp(at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .34, .2, Math.PI); const p = { t, a }; this.put(p, a); this.sel = TRIM + this.cell.trims.push(p) - 1; this.changed(); this.model.kick(4); this.sound.play('place'); }
  remove(i) { const p = this.at(i); if (!p) return; this.save(); if (isTrim(i)) this.cell.trims.splice(i - TRIM, 1); else { this.dna += worth(p); this.cell.parts.splice(i, 1); } this.sel = -1; this.changed(); this.model.kick(-4); this.sound.play('remove'); }
  changed(first) {
    if (!first) this.model.rebuild(copy(this.cell)); $('#eddna').textContent = this.dna; $('#edslots').textContent = `${slotsUsed(this.cell)} of ${this.slots} parts`; $('#undo').disabled = !this.past.length; $('#redo').disabled = !this.next.length; this.stats(); if (this.tab === 'Abilities' && this.keys?.isConnected) this.drawKeys();
    document.querySelectorAll('#shelf .part:not(.trim)').forEach(b => { const t = b.dataset.p, mine = this.old(t)?.t === t; b.classList.toggle('poor', !mine && this.price(t) > this.dna); if (isMouth(t) && b.lastChild.tagName === 'EM') b.lastChild.textContent = mine ? 'Your mouth now' : `${PARTS[t].cost} DNA`; }); const s = this.at(this.sel), trim = isTrim(this.sel); $('#picked').hidden = !s; $('#edhelp').hidden = !!s || this.colour; if (s) { $('#picked > span').textContent = `${(PARTS[s.t] || TRIMS[s.t]).name}${sides(s).length > 1 ? ' pair' : ''}${s.g ? `, strength ${s.g}` : ''}`; $('#picked > span').title = s.n ? 'Inherited, so it sells for half' : ''; $('#psize').value = s.s || 1; $('#pturn').value = s.r || 0; $('#solo').hidden = single(s) || isMouth(s.t); $('#solo').textContent = s.solo ? 'Make a pair' : 'One side only'; $('#removepart').textContent = trim ? 'Take off' : `Sell, +${worth(s)}`; $('#pcolour').hidden = FIXED.includes(s.t); $('#pcol').value = s.c || this.cell.c || this.cell.b; $('#bin').textContent = trim ? 'Drop here to take off' : 'Drop here to sell'; }
  }
  stats() {
    const now = cellStats(this.cell), was = cellStats(this.run.cell), rows = [['Speed', s => (s.speed - 3) / 4.5], ['Agility', s => (s.turn * s.accel - 6) / 60], ['Health', s => s.tough / 3.2], ['Attack', s => s.power * .4 + s.spikes * .06 + s.toxin * .1 + s.zap * .14 + s.plume * .06], ['Defence', s => s.plates * .17 + s.spikes * .05 + s.quill * .09 + s.decoy * .09], ['Sight', s => (s.view - .75) / .75 + s.whisker * .06]];
    const box = $('#stats'); box.replaceChildren(...rows.map(([n, f]) => { const r = el('div', 'stat'), v = Math.max(.03, Math.min(1, f(now))), o = Math.max(.03, Math.min(1, f(was))); r.append(el('span', '', n)); const b = el('i'); b.style.setProperty('--v', v); b.style.setProperty('--o', o); r.append(b, el('em', v > o + .005 ? 'up' : v < o - .005 ? 'down' : '', v > o + .005 ? '▲' : v < o - .005 ? '▼' : '')); return r; }));
    $('#diet').textContent = now.plant && now.meat ? 'Eats algae and meat' : now.meat ? 'Eats meat' : now.plant ? 'Eats algae' : 'Cannot eat anything';
  }
  lucky(kind) { const b = el('button', 'lucky', 'Surprise me'), R = (a, z) => a + Math.random() * (z - a), P = l => l[Math.floor(Math.random() * l.length)]; b.onclick = () => { this.save(); Object.assign(this.cell, kind === 'Looks' ? { skin: P(SURFACES)[1], op: R(.35, 1), ss: R(.6, 1.7), es: Math.floor(R(0, EYES.length)), ec: P(SWATCHES) } : kind ? { a: P(SWATCHES), b: P(SWATCHES), c: P(SWATCHES), pat: P(PATTERNS)[1], ps: R(.6, 1.7), pc: R(.5, 1.1) } : { len: R(.9, 1.7), fw: R(.75, 1.35), mw: R(.75, 1.35), bw: R(.75, 1.3), taper: R(-.2, .25), lump: Math.random() < .4 ? R(.02, .09) : 0, freq: Math.round(R(3, 10)) }); this.changed(); this.shelf(); this.model.kick(5); this.sound.play('place'); }; return b; }
  thumb(t) { const at = [{ t, a: 0 }], trim = TRIMS[t]; if (!this.thumbs[t]) this.thumbs[t] = this.world.portrait({ ...this.run.cell, len: 1.1, taper: 0, lump: 0, parts: trim ? [] : at, trims: trim ? at : [], bare: true }, 150, VIEW[t] || { x: trim.reach ? trim.reach * .5 - .3 : -.62, y: -.16, d: 2 + trim.reach * 1.4 }); const c = el('canvas'); c.width = c.height = 150; c.getContext('2d').drawImage(this.thumbs[t], 0, 0); return c; }
  shelf() {
    document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === this.tab)); const box = $('#shelf'); box.replaceChildren(); box.scrollTop = 0;
    const sl = (n, k, a, b, st) => { const l = el('label', 'slide', n), i = el('input'); i.type = 'range'; i.id = 'b-' + k; i.min = a; i.max = b; i.step = st; i.value = this.cell[k] ?? DEF[k] ?? 1; i.onpointerdown = i.onkeydown = () => { if (!i.held) { i.held = true; this.save(); } }; i.oninput = () => { this.cell[k] = +i.value; if (k === 'freq' && !this.cell.lump) { this.cell.lump = .05; $('#b-lump').value = .05; } this.changed(); }; i.onchange = () => { i.held = false; this.model.kick(3); }; l.append(i); return l; };
    if (this.tab === 'Body') {
      box.append(el('p', 'note', 'Pull the round handles on your cell to shape it, or use the sliders.'), sl('Length', 'len', ...SIZES.len, .01), sl('Front width', 'fw', ...SIZES.wide, .01), sl('Middle width', 'mw', ...SIZES.wide, .01), sl('Back width', 'bw', ...SIZES.wide, .01), sl('Front to back', 'taper', -.35, .4, .01), sl('Bumps', 'lump', 0, .11, .005), sl('Bump count', 'freq', 3, 11, 1), el('p', 'note', 'Long, narrow cells swim faster. Round, wide cells are tougher. Shape changes are free.'), this.lucky(false)); return;
    }
    if (this.tab === 'Colour') {
      const row = (n, k) => { const w = el('div', 'sw'); w.append(el('h3', '', n)); for (const c of SWATCHES) { const b = el('button', 'dot'); b.style.background = c; b.setAttribute('aria-label', `${n} ${c}`); b.setAttribute('aria-pressed', (this.cell[k] || this.cell.b) === c); b.onclick = () => { this.save(); this.cell[k] = c; this.changed(); this.shelf(); this.model.kick(3); this.sound.play('place'); }; w.append(b); }
        const any = el('label', 'dot any'), i = el('input'); i.type = 'color'; i.value = this.cell[k] || this.cell.b; i.setAttribute('aria-label', `${n}, any colour`); i.onfocus = () => { i.held = false; }; i.oninput = () => { if (!i.held) { i.held = true; this.save(); } this.cell[k] = i.value; this.changed(); }; any.append(i); w.append(any); return w; };
      const w = el('div', 'sw pats'); w.append(el('h3', '', 'Pattern')); for (const [n, v] of PATTERNS) { const b = el('button', 'pat', n); b.setAttribute('aria-pressed', this.cell.pat === v); b.onclick = () => { this.save(); this.cell.pat = v; this.changed(); this.shelf(); this.sound.play('place'); }; w.append(b); } box.append(row('Main colour', 'a'), row('Second colour', 'b'), row('Parts colour', 'c'), w, sl('Pattern size', 'ps', .5, 2, .05), sl('Pattern strength', 'pc', .1, 1.2, .05), this.lucky('Colour')); return;
    }
    if (this.tab === 'Looks') {
      const pick = (n, k, list, more) => { const w = el('div', 'sw pats'); w.append(el('h3', '', n)); for (const [name, v] of list) { const b = el('button', 'pat', name); b.dataset[k] = v; b.setAttribute('aria-pressed', (this.cell[k] || 0) === v); b.onclick = () => { this.save(); this.cell[k] = v; more?.(v); this.changed(); this.shelf(); this.model.kick(3); this.sound.play('place'); }; w.append(b); } return w; };
      const eye = el('div', 'sw'); eye.append(el('h3', '', 'Eye colour')); for (const c of ['', ...SWATCHES]) { const b = el('button', 'dot' + (c ? '' : ' none')); b.style.background = c || '#fffdf4'; b.setAttribute('aria-label', c ? `Eye colour ${c}` : 'Usual eye colour'); b.setAttribute('aria-pressed', (this.cell.ec || '') === c); b.onclick = () => { this.save(); this.cell.ec = c; this.changed(); this.shelf(); this.sound.play('place'); }; eye.append(b); }
      box.append(el('p', 'note', 'Looks are free and never change how strong your cell is.'), pick('Surface', 'skin', SURFACES, v => { if (!v) this.cell.op = 0; else if (!(this.cell.op >= .4)) this.cell.op = .8; }), sl('See-through to solid', 'op', 0, 1, .02), sl('Large to fine detail', 'ss', .6, 1.8, .05), pick('Eyes', 'es', EYES.map((n, i) => [n, i])), eye, this.lucky('Looks')); return;
    }
    if (this.tab === 'Trims') {
      box.append(el('p', 'note', `Trims are free, just for show, and use no part spaces. A cell can wear ${MOST}.`));
      for (const [k, p] of Object.entries(TRIMS)) { const b = el('button', 'part trim'); b.dataset.p = k; b.append(this.thumb(k), el('strong', '', p.name), el('span', '', p.text)); this.offer(b, k, () => this.addTrim(k)); box.append(b); } this.changed(true); return;
    }
    if (this.tab === 'Mouths') box.append(el('p', 'note', 'A cell has one mouth. Choosing another replaces it, and can change what you eat.'));
    if (this.tab === 'Abilities') { this.keys = el('div', 'sw keys'); box.append(this.keys); this.drawKeys(); }
    for (const [k, p] of Object.entries(PARTS)) if (p.group === this.tab) {
      const have = this.run.unlocked.includes(k), b = el('button', 'part' + (have ? '' : ' locked')); b.dataset.p = k; b.append(this.thumb(k), el('strong', '', have ? p.name : 'Undiscovered'), el('span', '', have ? p.text : p.zone ? `Crack open a meteor in the ${low(ZONES[p.zone].name)}.` : `Crack open a meteor, or beat a ${SPECIES[p.from].name}.`)); if (have) b.append(el('em', '', `${p.cost} DNA`)); b.disabled = !have;
      this.offer(b, k, () => this.add(k)); box.append(b);
    } this.changed(true);
  }

  // something on the shelf can be clicked, or dragged onto the cell
  offer(b, t, add) { b.addEventListener('pointerdown', e => { if (e.button === 0) this.drag = { t, id: e.pointerId, x: e.clientX, y: e.clientY, from: 'shelf' }; }); b.onclick = () => { if (this.skipClick) { this.skipClick = false; return; } add(); }; }

  // a cell can use two abilities, one on each key. With only one there is nothing to choose
  drawKeys() {
    const box = this.keys, own = Object.keys(ABILITIES).filter(t => this.cell.parts.some(p => p.t === t)), at = abilityKeys(this.cell); box.replaceChildren(); if (!own.length) { box.append(el('p', 'note', 'Abilities go on the E and Q keys. You can use two at a time.')); return; }
    ['E', 'Q'].forEach((key, i) => { const row = el('div', 'keyrow'); row.append(el('kbd', '', key)); for (const t of own) { const b = el('button', 'pat', ABILITIES[t]); b.dataset.key = key + t; b.setAttribute('aria-pressed', at[i] === t); b.setAttribute('aria-label', `${PARTS[t].name} on ${key}`); b.onclick = () => { if (at[i] === t) return; this.save(); const now = [...at]; if (now[1 - i] === t) now[1 - i] = at[i]; now[i] = t; this.cell.keys = now; this.drawKeys(); this.changed(); this.sound.play('click'); }; row.append(b); } box.append(row); });
    if (own.length > 2) box.append(el('p', 'note', 'Only two can be used at a time.'));
  }

  /* ---------- turning and dragging ----------
     Whatever is held follows the pointer straight away and always stays on the cell. Parts are only sold in the bin. */
  local(e) { const g = this.model.group; this.ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.cam); const inv = g.matrixWorld.clone().invert(), o = this.ray.ray.origin.clone().applyMatrix4(inv), d = this.ray.ray.direction.clone().transformDirection(inv), t = -o.z / d.z; return { x: o.x + d.x * t, y: o.y + d.y * t }; }
  // the place on the outline nearest to a point
  nearest(q) { let a = 0, b = 1e9; const d = a => { const e = edge(this.cell, a); return Math.hypot(e.x - q.x, e.y - q.y); }; for (let i = 0; i < 96; i++) { const k = d(i / 48 * Math.PI); if (k < b) { b = k; a = i / 48 * Math.PI; } } for (let h = .04; h > .002; h /= 2) for (const s of [-h, h]) { const k = d(a + s); if (k < b) { b = k; a += s; } } return { a: wrap(a), d: b }; }
  project(v) { v.applyMatrix4(this.model.group.matrixWorld).project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  root(p, s) { const v = partAnchor(this.cell, p, s); return p.t === 'stalk' ? edge(this.cell, p.a * s) : v; }
  tip(p, s) { const e = edge(this.cell, p.a * s), a = Math.atan2(e.y, e.x) + (p.r || 0) * s, L = Math.max(.32, reach(p.t) || .3) * sizeOf(p) + .16; return new THREE.Vector3(e.x + Math.cos(a) * L, e.y + Math.sin(a) * L, 0); }
  screen(p, side) { return this.project(this.root(p, side)); }
  pick(e) {
    let best = null, bd = e.pointerType === 'touch' ? 34 : 22; const look = (p, i) => { for (const s of sides(p)) { const a = this.project(this.root(p, s)), b = reach(p.t) > .2 ? this.project(this.tip(p, s)) : a, dx = b.x - a.x, dy = b.y - a.y, t = clamp(((e.clientX - a.x) * dx + (e.clientY - a.y) * dy) / (dx * dx + dy * dy || 1), 0, .85), d = Math.hypot(a.x + dx * t - e.clientX, a.y + dy * t - e.clientY) - (['eye', 'stalk', 'plate'].includes(p.t) ? 8 : 0); if (d < bd) { bd = d; best = { i, s }; } } }; if (!this.colour) this.cell.parts.forEach(look); this.cell.trims.forEach((p, i) => look(p, TRIM + i)); return best;
  }
  hold(e, d) { if (!this.open || this.drag) return; e.preventDefault(); e.stopPropagation(); this.drag = { ...d, id: e.pointerId, x: e.clientX, y: e.clientY, was: { cell: copy(this.cell), dna: this.dna } }; }
  down(e) {
    if (this.drag || e.button) return; const k = this.pick(e); this.sel = k ? k.i : -1; this.changed(true); if (!k) { this.drag = { turn: true, id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    const p = this.at(k.i), q = this.local(e), at = edge(this.cell, p.a * k.s); this.hold(e, { i: k.i, s: k.s, from: 'cell', ox: at.x - q.x, oy: at.y - q.y }); this.sound.play('click');
  }
  overBin(e) { const b = $('#bin').getBoundingClientRect(); return e.clientX > b.left - 12 && e.clientX < b.right + 12 && e.clientY > b.top - 12 && e.clientY < b.bottom + 12; }
  move(e) {
    const D = this.drag; if (!D) { if (e.pointerType === 'mouse') { this.hot = e.target === $('#view') ? this.pick(e) : null; $('#view').style.cursor = this.hot ? 'grab' : ''; } return; } if (D.id !== undefined && e.pointerId !== D.id) return; const dx = e.clientX - D.x, dy = e.clientY - D.y;
    if (D.turn) { this.yaw += dx * .009; this.tilt = clamp(this.tilt + dy * .007, -1.25, .5); D.x = e.clientX; D.y = e.clientY; return; }
    if (!D.on) { if (Math.hypot(dx, dy) < (D.from === 'shelf' ? 6 : 2)) return; if (D.from === 'shelf') { if (!this.can(D.t)) { this.drag = null; this.skipClick = true; return; } this.skipClick = true; D.base = copy(this.cell); this.ghost.replaceChildren(this.thumb(D.t)); } D.on = true; document.body.classList.add('dragging'); $('#view').style.cursor = 'grabbing'; }
    const q = this.local(e), p = this.at(D.from === 'shelf' ? this.sel : D.i ?? this.sel);
    if (D.grip) { const s = D.side || 1, at = edge(this.cell, p.a * s), L = Math.max(.32, reach(p.t) || .3), vx = q.x - at.x, vy = q.y - at.y; p.s = Math.round(clamp((Math.hypot(vx, vy) - .16) / L / grown(p), ...SIZE) * 50) / 50; const t = wrap(Math.atan2(vy, vx) - Math.atan2(at.y, at.x)) * s; p.r = Math.abs(t) < .07 ? 0 : clamp(t, -TURN, TURN); this.changed(); return; }
    if (D.shape) { const c = this.cell; if (D.shape === 'len') c.len = clamp(((q.x - .3) / (1 + (c.taper ? 0 : 0))) ** 2, .85, 1.75); else { const x = { fw: .6, mw: 0, bw: -.6 }[D.shape], was = bodyPoint(c, new THREE.Vector3(x, Math.sqrt(1 - x * x), 0)).y; c[D.shape] = clamp((c[D.shape] || 1) * (1 + (clamp((Math.abs(q.y) - .16) / Math.max(.2, was), .5, 1.8) - 1) * .8), .7, 1.4); } this.changed(); const i = $('#b-' + D.shape); if (i) i.value = c[D.shape]; return; }
    if (D.from === 'shelf') {
      const n = this.nearest(q), onto = n.d < .75 || Math.hypot(q.x, q.y) < .8; this.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; this.ghost.classList.toggle('on', !onto || e.target?.closest?.('#left')); const allow = onto && !document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#left,#right');
      if (!allow) { this.ghost.classList.add('on'); if (D.live) { D.live = false; this.cell = copy(D.base); this.sel = -1; this.changed(); } return; } if (!D.live) { D.live = true; if (this.old(D.t)) this.cell.parts.splice(mouthOf(this.cell), 1); const trim = !!TRIMS[D.t]; this.sel = (trim ? TRIM : 0) + this.cell[trim ? 'trims' : 'parts'].push({ t: D.t, a: 0 }) - 1; } const L = this.at(this.sel); this.put(L, n.a); this.changed(); return;
    }
    D.bin = this.overBin(e); $('#bin').classList.toggle('hot', D.bin); const n = this.nearest({ x: q.x + D.ox, y: q.y + D.oy }), a = p.a; this.put(p, n.a); if (Math.abs(p.a - a) > .002) this.changed();
  }
  up(e) {
    const D = this.drag; if (e && D && D.id !== undefined && e.pointerId !== D.id) return; this.drag = null; document.body.classList.remove('dragging'); this.ghost.classList.remove('on'); $('#bin').classList.remove('hot'); $('#view').style.cursor = ''; setTimeout(() => { this.skipClick = false; }, 0); if (!D?.on) return;
    if (D.from === 'shelf') { if (D.live && e) { this.save({ cell: D.base, dna: this.dna }); const o = this.old(D.t, D.base); if (PARTS[D.t]) this.dna -= PARTS[D.t].cost - (o ? worth(o) : 0); this.model.kick(4); this.sound.play('place'); } else { this.cell = D.base; this.sel = -1; } this.changed(); return; }
    if (D.bin) { this.cell = D.was.cell; this.remove(D.i); return; } this.save(D.was); this.changed(); this.model.kick(2); this.sound.play('place');
  }

  frame(dt) {
    const w = innerWidth, h = innerHeight, narrow = w < 980 && h > 480, c = this.cam; this.t += dt; this.world.time += dt; this.world.bgU.uT.value = this.world.time;
    const D = (narrow ? 9.6 : 9.2) * this.zoom * Math.max(1, (narrow ? 1 : 1.25) / (w / h) * (narrow ? .75 : 1.15)) * (narrow ? Math.max(1, h * .42 / Math.max(90, $('#left').offsetTop - 220)) : 1); c.aspect = w / h; c.position.set(0, 0, D); c.lookAt(0, 0, 0);
    // leave room for the panels
    const L = narrow ? 0 : $('#left').offsetWidth, R = narrow ? 0 : $('#right').offsetWidth, B = narrow ? h - $('#left').offsetTop + 100 : 0, T = narrow ? 135 : 0; c.setViewOffset(w, h, (R - L) / 2, (B - T) / 2, w, h); c.updateProjectionMatrix();
    this.pivot.rotation.x = this.tilt; this.model.update(dt, 1, 0, 0, 0, this.yaw, .3, 1, Math.sin(this.t * .6) * .6); this.scene.updateMatrixWorld();
    const p = this.at(this.sel), hot = !p && this.hot && this.at(this.hot.i), at = (h, v, on) => { h.style.display = on ? '' : 'none'; if (on) { const q = this.project(v); h.style.transform = `translate(${q.x}px,${q.y}px)`; } };
    this.marks.forEach((m, k) => { const f = p || hot, on = f && k < sides(f).length; m.style.opacity = on ? p ? 1 : .55 : 0; if (on) { const q = this.screen(f, sides(f)[k]); m.style.transform = `translate(${q.x}px,${q.y}px)`; } });
    at(this.grip, p && this.tip(p, 1), !!p && !(this.drag?.on && !this.drag.grip)); const body = this.tab === 'Body' && !p; this.shape.forEach((h, i) => { const k = ['len', 'fw', 'fw', 'mw', 'mw', 'bw', 'bw'][i], x = { len: 1, fw: .6, mw: 0, bw: -.6 }[k], v = body && bodyPoint(this.cell, new THREE.Vector3(x, Math.sqrt(1 - x * x) * (i % 2 ? 1 : -1), 0)); if (v) { if (k === 'len') v.x += .3; else v.y += Math.sign(v.y) * .16; } at(h, v, body); });
  }
}
