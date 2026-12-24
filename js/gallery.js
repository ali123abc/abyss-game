// The gallery: every species met so far, and your own family tree.
import { RIVALS, BRANCHES, SPECIES, ZONES, STAGE_NAME, PARTS } from './data.js';
import { express, geneName, stepName } from './family.js';

const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
// where to look for a species that has not been found yet
export function clue(s) {
  const best = Object.entries(s.home || {}).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] >= 1.8) return `Look in: ${ZONES[best[0]].name.toLowerCase()}`;
  if (s.behave === 'goliath') return 'Marked on your map once your reef has grown'; return s.home ? 'Wanders between places' : s.r < 1.5 ? 'Common among small cells' : s.r < 4 ? 'Seen once you have grown a little' : 'Seen once you are large';
}
const diet = s => s.diet === 'meat' ? 'Eats meat' : 'Eats algae';
const VIEW = ['Species', 'Family tree', 'Reached the shore'];

export class Gallery {
  constructor(world, sound) { this.world = world; this.sound = sound; this.tab = VIEW[0]; this.pics = new Map(); this.jobs = []; for (const v of VIEW) { const b = el('button', 'tab', v); b.dataset.v = v; b.onclick = () => { this.tab = v; sound.play('click'); this.draw(); }; $('#galtabs').append(b); } }
  open(data) { this.data = data; this.draw(); }
  close() { this.jobs = []; }
  // portraits are drawn one at a time so that opening the gallery never stalls
  pic(look, key) { const box = el('div', 'pic'); if (this.pics.has(key)) box.append(this.copy(this.pics.get(key))); else this.jobs.push([box, look, key]); return box; }
  copy(c) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); k.setAttribute('aria-hidden', 'true'); return k; }
  frame() { const j = this.jobs.shift(); if (!j) return; const [box, look, key] = j; if (!this.pics.has(key)) { if (this.pics.size > 80) this.pics.clear(); this.pics.set(key, this.world.portrait(look, 180)); } box.append(this.copy(this.pics.get(key))); }
  form(f, title, note) { const c = el('div', 'spec'); c.append(this.pic(f.cell, JSON.stringify(f.cell)), el('strong', '', title), el('span', '', note)); return c; }
  line(forms) { return forms.map(f => this.form(f, `Generation ${f.gen}`, f.diet === 'meat' ? 'Meat eater' : 'Algae eater')); }
  // one row for each generation: the young you chose, with the two you did not beside it
  family(R) {
    return [...R.tree.map((f, i) => {
      const row = el('div', 'gen'), me = this.form(f, `Generation ${f.gen}`, `${f.as ? `${BRANCHES[f.as].name}, ` : ''}${STAGE_NAME[f.stage]}, ${f.diet === 'meat' ? 'meat eater' : 'algae eater'}`), how = el('div', 'how'), last = R.tree.slice(0, i).findLast(q => q.as === f.as);
      if (f.how) how.append(el('strong', '', geneName(f.how)), el('span', '', f.how.why)); else how.append(el('strong', '', i ? 'An ancestor' : 'The first cell'), el('span', '', i ? 'It lived before your family kept records.' : 'It all began here.')); if (f.on) how.append(el('span', 'on', `${f.on.n > 1 ? `Carried on by ${f.on.n} relatives. The last brought` : 'Carried on by a relative, which brought'}: ${geneName(f.on.gene).toLowerCase()}.`)); row.append(me, how);
      if (f.sibs?.length && last) { const s = el('div', 'sibs'); for (const g of f.sibs) { const { cell } = express(last.cell, g), c = el('div', 'sib'); c.append(this.pic(cell, JSON.stringify(cell)), el('span', '', geneName(g))); s.append(c); } row.append(s); } return row;
    }), ...Object.entries(R.branches || {}).map(([id, b]) => {
      const row = el('div', 'gen'), cell = R.as === id ? R.cell : b.cell, how = el('div', 'how'); how.append(el('strong', '', `Split off at generation ${b.gen}`), el('span', '', b.log.length ? `Since then: ${b.log.map(g => stepName(g)).join(', ').toLowerCase()}.` : BRANCHES[id].note));
      row.append(this.form({ cell }, BRANCHES[id].name, R.as === id ? 'You are playing it now' : `Lives at the ${RIVALS[id].name} reef`), how); return row;
    })];
  }
  draw() {
    this.jobs = []; const D = this.data, list = $('#gallist'); for (const b of $('#galtabs').children) b.setAttribute('aria-pressed', b.dataset.v === this.tab); let out = [], note = '';
    if (this.tab === VIEW[0]) {
      const all = Object.entries(SPECIES).sort((a, b) => a[1].r - b[1].r); note = `${all.filter(([k]) => D.seen.includes(k)).length} of ${all.length} found, smallest first.`;
      out = all.map(([k, s]) => { const known = D.seen.includes(k), c = el('div', 'spec' + (known ? '' : ' unknown')); c.append(this.pic(s.look, k), el('strong', '', known ? s.name : 'Unknown'), el('span', '', known ? s.note : clue(s))); if (known) c.append(el('em', '', diet(s) + (s.wild ? '. Only in this sea' : ''))); return c; });
    } else if (this.tab === VIEW[1]) { out = D.run ? this.family(D.run) : []; note = out.length ? 'Your family, from the first cell down to you.' + (D.run.traits.length ? ` Family traits: ${D.run.traits.map(p => PARTS[p.t].name.toLowerCase()).join(', ')}.` : '') : 'Start a game and your family will appear here.'; }
    else { out = D.done.map(f => this.form(f, f.diet === 'meat' ? 'Meat eater' : 'Algae eater', f.note)); note = out.length ? 'Cells of yours that finished the journey.' : 'Cells that finish the journey will be kept here.'; }
    $('#galnote').textContent = note; list.replaceChildren(...out); const tree = this.tab === VIEW[1] && out.length > 0; list.classList.toggle('tree', tree); $('#linebox').hidden = !tree; list.scrollTop = tree ? list.scrollHeight : 0; if (tree) { const i = $('#line'); i.value = D.run.line || ''; i.oninput = () => { D.run.line = i.value.trim(); D.named?.(); }; }
  }
}
