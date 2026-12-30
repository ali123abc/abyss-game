// Generations: how traits pass from parent to young, how mutations happen, and the record of the family.
// Nothing here draws or moves anything. A "gene" is one small change to a design, such as a stronger part or a longer body.
import { copyTrims } from './style.js';
import { SEAS, PARTS, SLOTS, SIZES, MAXG, cellStats, single, isMouth, mouthOf } from './data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = l => l[Math.floor(Math.random() * l.length)];
export const copyCell = c => ({ ...copyTrims(c), parts: c.parts.map(p => ({ ...p })) });
const weighted = (l, w) => { let t = Math.random() * l.reduce((s, o) => s + w(o), 0); for (const o of l) if ((t -= w(o)) <= 0) return o; return l[l.length - 1]; };

/* ---------- numbers to tune ---------- */
export const GUIDE_COST = 30;                                   // DNA to choose what kind of part the surprise changes
export const ODDS = { strong: 40, extra: 25, shape: 20, back: 10, new: 5 };
export const GROW = 60;                                         // seconds a newborn at the reef takes to grow up
const TIDE = .6, FRESH = 1 / 3, SETTLED = 3;                               // how many newborns get a difference of their own, generations until a part is a family trait, and (TIDE) how often a change of the sea shapes the surprise
export const GROUPS = ['Mouths', 'Movement', 'Defence', 'Abilities', 'Senses'];
// what counts as a lot of something in one generation, and what the game says when that caused the surprise
const LOTS = { Mouths: 40, Movement: 16, Defence: 5, Abilities: 5, Senses: 45 };
const WHY = { Mouths: 'You ate well in this life.', Movement: 'You dashed your way through this life.', Defence: 'You took a lot of knocks in this life.', Abilities: 'You relied on your powers in this life.', Senses: 'You spent a long time in the dark.' };

/* ---------- genes ---------- */
const SHAPES = {
  long: { text: 'Longer body', group: 'Movement', go: c => { c.len += .15; } }, round: { text: 'Shorter body', group: 'Defence', go: c => { c.len -= .15; } },
  broad: { text: 'Broader body', group: 'Defence', go: c => { for (const k of ['fw', 'mw', 'bw']) c[k] = (c[k] || 1) + .12; } }, slim: { text: 'Slimmer body', group: 'Movement', go: c => { for (const k of ['fw', 'mw', 'bw']) c[k] = (c[k] || 1) - .12; } },
};
const shaped = (cell, t) => { const c = copyCell(cell); SHAPES[t].go(c); const ok = (k, v = 1) => { const [a, b] = SIZES[k === 'len' ? 'len' : 'wide']; return v >= a - 1e-9 && v <= b + 1e-9; }; return ok('len', c.len) && ['fw', 'mw', 'bw'].every(k => ok(k, c[k])) ? c : null; };
const groupOf = g => g.k === 'shape' ? SHAPES[g.t].group : PARTS[g.t].group;
// a free place on the outline, close to where this part works best
export function freeSpot(cell, t) {
  let a = PARTS[t].at; const eye = q => q === 'eye' || q === 'stalk', near = a => cell.parts.some(p => Math.abs(Math.abs(p.a) - a) < (eye(t) && eye(p.t) ? .5 : .26));
  for (let k = 1; k < 24 && near(a); k++) a = clamp(PARTS[t].at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3, 0, Math.PI); return a < .11 ? 0 : a > Math.PI - .11 ? Math.PI : a;
}
// can this gene still change this design?
export function fits(g, cell, slots) {
  const has = cell.parts.some(p => p.t === g.t), room = cell.parts.length < slots; if (g.k !== 'strong' && isMouth(g.t)) return g.k !== 'extra' && !has;   // another kind of mouth takes the place of the old one
  return g.k === 'strong' ? cell.parts.some(p => p.t === g.t && (p.g || 0) < MAXG) : g.k === 'shape' ? !!shaped(cell, g.t) : g.k === 'extra' ? has && room : g.k === 'new' ? !has && room : room;
}
// the young that carries this gene. `at` is the part that changed, or -1
export function express(cell, g) {
  let c = copyCell(cell), at = -1;
  if (g.k === 'shape') c = shaped(cell, g.t) || c;
  else if (g.k === 'strong') { c.parts.forEach((p, i) => { if (p.t === g.t && (p.g || 0) < MAXG && (at < 0 || (p.g || 0) < (c.parts[at].g || 0))) at = i; }); if (at >= 0) c.parts[at].g = Math.min(MAXG, (c.parts[at].g || 0) + (g.n || 1)); }
  else if (isMouth(g.t)) { const i = mouthOf(c); if (g.k !== 'extra' && c.parts[i]?.t !== g.t) { const p = { t: g.t, a: i < 0 ? 0 : c.parts[i].a, gift: true, ...(g.k === 'back' && g.part?.g && { g: g.part.g }) }; if (i < 0) at = c.parts.push(p) - 1; else c.parts[at = i] = p; } }
  else { const p = g.k === 'back' ? { t: g.t, ...g.part } : { t: g.t }; p.a = freeSpot(c, g.t); if (single(p)) delete p.solo; p.gift = true; at = c.parts.push(p) - 1; }
  return { cell: c, at };
}
const swaps = g => (g.k === 'new' || g.k === 'back') && isMouth(g.t);   // changes what the cell eats with
const low = s => s[0].toLowerCase() + s.slice(1);
export const geneName = g => g.k === 'shape' ? SHAPES[g.t].text : { strong: g.n > 1 ? 'Much stronger ' : 'Stronger ', extra: 'Extra ', new: isMouth(g.t) ? 'New mouth: ' : 'New: ', back: 'Throwback: ' }[g.k] + low(PARTS[g.t].name);
export const stepName = g => geneName(g).replace('mouth: ', '').replace(': ', ' ');   // the same, inside a sentence
// what the change does, in words. shape changes are always a trade
export function geneNote(g, cell) {
  if (g.k !== 'shape') return g.k === 'strong' ? PARTS[g.t].more : swaps(g) && mouthOf(cell) >= 0 ? `${PARTS[g.t].text} It takes the place of the ${low(PARTS[cell.parts[mouthOf(cell)].t].name)}.` : PARTS[g.t].text;
  const a = cellStats(cell), b = cellStats(express(cell, g).cell), up = [], down = [];
  for (const [n, f] of [['speed', s => s.speed], ['turning', s => s.turn], ['health', s => s.tough]]) { const d = Math.round((f(b) / f(a) - 1) * 100); if (d) (d > 0 ? up : down).push(`${n} ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}%`); }
  const s = [...up, ...down].join(', '); return s ? s[0].toUpperCase() + s.slice(1) + '.' : '';
}
const strongest = (cell, w) => { const l = [...new Set(cell.parts.filter(p => (p.g || 0) < MAXG).map(p => p.t))]; return l.length ? { k: 'strong', t: weighted(l, w) } : null; };
const extra = (cell, w, l = [...new Set(cell.parts.map(p => p.t))].filter(t => !isMouth(t))) => l.length ? { k: 'extra', t: weighted(l, w) } : null;
const one = () => 1, shapes = cell => Object.keys(SHAPES).filter(t => shaped(cell, t));

// the small difference that makes a reef mate its own cell
export function kinGene(cell, slots) {
  const q = Math.random(), s = shapes(cell); let g = q < .45 ? strongest(cell, one) : q < .7 ? extra(cell, one) : s.length ? { k: 'shape', t: any(s) } : null;
  if (!g || !fits(g, cell, slots)) g = strongest(cell, one) || (s.length ? { k: 'shape', t: any(s) } : null); return g || { k: 'shape', t: 'long' };
}
// strangers from far away carry something rarer
export function strangerGene(cell, slots, unlocked) {
  const known = unlocked.filter(t => PARTS[t] && !cell.parts.some(p => p.t === t)), far = Object.keys(PARTS).filter(t => !unlocked.includes(t)), pool = Math.random() < .5 && far.length ? far : known.length ? known : far;
  if (cell.parts.length < slots && pool.length && Math.random() < .65) return { k: 'new', t: any(pool) }; const g = strongest(cell, one); return g ? { ...g, n: 2 } : kinGene(cell, slots);
}

/* ---------- the reef ---------- */
// the design your relatives share. It is your own, unless you are carrying on as one of them
export const familyCell = run => run.base || run.cell;
// newborns copy a mate that is still alive, so what helps mates survive spreads. Some get a fresh difference, or small reefs would all become the same
export function newbornGene(cell, slots, living) { const l = living.filter(g => fits(g, cell, slots)); return l.length && Math.random() > FRESH ? { ...any(l) } : kinGene(cell, slots); }
// parts carried for long enough become family traits. Returns the names of the new ones
export function establish(run) {
  const made = []; for (const p of run.cell.parts) if (p.n >= SETTLED && !isMouth(p.t) && !run.traits.some(q => q.t === p.t)) { const { n, ...part } = p; run.traits.push(part); made.push(PARTS[p.t].name); } return made;
}
// how a relative looks: the family design, its own difference, and every family trait even if you no longer carry it
export function relative(run, gene) { const c = gene ? express(familyCell(run), gene).cell : copyCell(familyCell(run)); for (const q of run.traits) if (!c.parts.some(p => p.t === q.t)) c.parts.push({ ...q, a: freeSpot(c, q.t) }); return c; }
// you died: a relative carries on, with the family design and its own difference in place of any you had borrowed before.
// with nobody left, a last egg hatches with your own design
export function carryOn(run, slots) {
  const grown = run.kin.filter(q => !q.up), heir = grown.length ? any(grown) : run.kin.length ? any(run.kin) : null; if (!heir) return { egg: true };
  const base = familyCell(run), gene = fits(heir.gene, base, slots) && !swaps(heir.gene) ? heir.gene : kinGene(base, slots), { cell, at } = express(base, gene); run.base = copyCell(base); if (cell.parts[at]?.gift) { delete cell.parts[at].gift; cell.parts[at].n = 1; } run.cell = cell;
  run.kin.splice(run.kin.indexOf(heir), 1); run.home.mates = Math.max(0, run.home.mates - 1); const e = lineage(run); e.on = { n: (e.on?.n || 0) + 1, gene: { ...gene } }; return { id: heir.id, gene };
}

/* ---------- a birth ---------- */
export const slotsNow = run => SLOTS[Math.min(4, run.stage + (run.ready ? 1 : 0))];
export const amountOf = (run, group) => Math.min(2, (run.life[group] || 0) / LOTS[group]);
// the surprise: what kind it is depends on the odds, and which part on how you lived or on the group you paid for
export function mutate(run, group = null, avoid = []) {
  const cell = run.cell, slots = slotsNow(run), lean = n => .35 + amountOf(run, n), w = t => lean(PARTS[t].group), taken = g => avoid.some(o => geneName(o) === geneName(g)), inGroup = t => !group || PARTS[t].group === group;
  const own = [...new Set(cell.parts.map(p => p.t))].filter(inGroup), make = {
    strong: () => { const l = own.filter(t => cell.parts.some(p => p.t === t && (p.g || 0) < MAXG)); return l.length && { k: 'strong', t: weighted(l, w) }; },
    extra: () => { const l = own.filter(t => !isMouth(t)); return l.length && { k: 'extra', t: weighted(l, w) }; },
    shape: () => { const l = group ? [] : shapes(cell); return l.length && { k: 'shape', t: weighted(l, t => lean(SHAPES[t].group)) }; },
    back: () => { const l = run.dormant.filter(p => PARTS[p.t] && inGroup(p.t)); if (!l.length) return null; const part = weighted(l, p => w(p.t)); return { k: 'back', t: part.t, part }; },
    new: () => { const l = Object.keys(PARTS).filter(t => !run.unlocked.includes(t) && inGroup(t)); return l.length && { k: 'new', t: weighted(l, w) }; },
    known: () => { const l = Object.keys(PARTS).filter(t => inGroup(t) && !cell.parts.some(p => p.t === t)); return l.length && { k: 'new', t: weighted(l, w) }; },
  };
  // young born during a change of the sea often have something that helps with it
  const sea = run.sea?.phase === 'on' && !group && Math.random() < TIDE && SEAS[run.sea.kind], apt = !sea ? [] : [...sea.parts.map(t => own.includes(t) ? cell.parts.some(p => p.t === t && (p.g || 0) < MAXG) ? { k: 'strong', t } : { k: 'extra', t } : { k: 'new', t }), ...sea.shapes.map(t => ({ k: 'shape', t }))].filter(g => fits(g, cell, slots) && !taken(g));
  if (apt.length) return { ...any(apt), why: `${sea.born}. This will help.` };
  let g = null; for (let i = 0; i < 40 && !g; i++) { const kind = i < 3 && group === 'Mouths' && Math.random() < .35 ? 'known' : i < 12 ? weighted(Object.keys(ODDS), k => ODDS[k]) : any(['strong', 'extra', 'shape', 'known']), q = make[kind]() || make.strong(); if (q && fits(q, cell, slots) && (i > 25 || !taken(q))) g = q; }
  g = g || kinGene(cell, slots); const from = groupOf(g); return { ...g, why: group ? 'You guided this change.' : g.k === 'back' ? 'An old family trait has come back.' : amountOf(run, from) >= .6 ? WHY[from] : 'Pure chance.' };
}
// three young: one like you, one like your mate, and a surprise that stays in its egg until you hatch or guide it.
// it is remembered until one of them is chosen, so leaving and coming back does not roll again
export function makeClutch(run, mate) {
  const cell = run.cell, slots = slotsNow(run), old = run.clutch; let m = mate && fits(mate, cell, slots) ? mate : kinGene(cell, slots);
  const fav = t => 1 + 200 * Math.pow((run.used[t] || 0) / (1 + Math.max(0, ...Object.values(run.used))), 3); let you = old && fits(old.you, cell, slots) ? old.you : null;
  for (let i = 0; i < 12 && (!you || geneName(you) === geneName(m)); i++) you = strongest(cell, i < 6 ? fav : one) || kinGene(cell, slots);
  const egg = old?.egg && fits(old.egg, cell, slots) ? old.egg : null; return run.clutch = { you: { k: you.k, t: you.t, why: you.k === 'strong' && (run.used[you.t] || 0) > 2 ? 'You relied on this part in this life.' : 'It takes after its parent.' }, mate: { ...m, why: 'It came from the mate you chose.' }, egg };
}
export const openEgg = (run, group) => { const c = run.clutch; if (!c.egg) c.egg = mutate(run, group, [c.you, c.mate]); return c.egg; };
export function guideEgg(run, group) { if (run.clutch.egg || run.dna < GUIDE_COST) return null; run.dna -= GUIDE_COST; return openEgg(run, group); }

// the chosen young, ready for the creator: every part it was born with is marked as inherited
export function youngFrom(run, gene) {
  const { cell } = express(run.cell, gene); cell.parts.forEach((p, i) => { p.n = (p.n || 0) + 1; p.id = i; }); return cell;
}
// the young has been shaped and hatches: it becomes the family's new design
export function settle(run, pick, cell) {
  const c = run.clutch, genes = { you: c.you, mate: c.mate, egg: openEgg(run) }, gene = genes[pick], born = youngFrom(run, gene), kept = new Set(cell.parts.filter(p => p.id != null).map(p => p.id));
  if (gene.k === 'back') { const i = run.dormant.findIndex(p => p.t === gene.t); if (i >= 0) run.dormant.splice(i, 1); }
  for (const p of born.parts) if (!kept.has(p.id) && !p.gift) run.dormant.unshift({ t: p.t, a: p.a, ...(p.g && { g: p.g }), ...(p.s && { s: p.s }) }); run.dormant.length = Math.min(6, run.dormant.length);
  if (swaps(gene)) { const { a, g, s, t } = run.cell.parts[mouthOf(run.cell)] || {}; if (t) run.dormant.unshift({ t, a, ...(g && { g }), ...(s && { s }) }); run.dormant.length = Math.min(6, run.dormant.length); }   // the old mouth may come back one day
  if (!run.unlocked.includes(gene.t) && gene.k === 'new') run.unlocked.push(gene.t);
  for (const p of cell.parts) { delete p.id; delete p.gift; } run.cell = cell; run.base = null; run.clutch = null; run.life = {}; run.used = {};
  const plain = ({ why, part, ...g }) => g, others = Object.keys(genes).filter(k => k !== pick);
  return { how: { ...plain(gene), why: gene.why }, sibs: others.map(k => plain(genes[k])) };
}
export const NEXT = (run, stage) => stage < 4 ? 99 : run.next < 1 ? 2 : run.next + 1;   // the growth, in bars, at which the next young can be had
export const lineage = run => run.tree[run.tree.length - 1];
export const record = (run, stage, diet, how, sibs) => { run.tree.push({ gen: lineage(run).gen + 1, ...(run.as && { as: run.as }), stage, diet, cell: copyCell(run.cell), how, sibs }); if (run.tree.length > 200) run.tree.splice(1, 1); };
