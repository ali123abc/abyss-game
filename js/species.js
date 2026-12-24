// How solid and textured the wild cells are, and the species that each new game invents for itself.
import { SPECIES, RIVALS, ZONES } from './data.js';
import { forgetShapes } from './cell.js';

// the surfaces a body can have, by the number the shader knows them by
export const SKINS = { jelly: 0, smooth: 1, pebbled: 2, ridged: 3, velvet: 4, shell: 5, lattice: 6 };

/* ---------- the species that are in every game ----------
   op = how solid the body is, from 0 (clear) to 1 (nothing shows through). ss = how fine the skin's detail is.
   Species that are not listed stay clear: Mote, Veil, Glimmer and Splitter. */
const DRESS = {
  dartling: { op: .55, skin: 'smooth' }, nipper: { op: 1, skin: 'smooth' }, pufflet: { op: .5, skin: 'velvet' }, thornback: { op: 1, skin: 'pebbled' }, razorfin: { op: 1, skin: 'ridged' }, gulper: { op: .6, skin: 'pebbled' },
  mantle: { op: 1, skin: 'velvet' }, ironbloom: { op: 1, skin: 'shell' }, dreadmaw: { op: 1, skin: 'ridged', ss: 1.2 }, leviathan: { op: 1, skin: 'pebbled', ss: 1.5 }, leech: { op: 1, skin: 'ridged' }, tender: { op: .6, skin: 'smooth' },
  needler: { op: 1, skin: 'shell' }, cinder: { op: 1, skin: 'pebbled', ss: 1.2 }, lurker: { op: 1, skin: 'velvet' }, sparkeel: { op: .55, skin: 'ridged' }, lantern: { op: 1, skin: 'smooth' }, ramhorn: { op: 1, skin: 'shell' }, snatcher: { op: .5, skin: 'smooth' }, colossus: { op: .75, skin: 'lattice', ss: 1.3 }, goliath: { op: 1, skin: 'pebbled', ss: 2 },
};
const COLONIES = { sunspear: { op: .5, skin: 'ridged' }, thornweed: { op: 1, skin: 'pebbled' }, emberjaw: { op: 1, skin: 'ridged' }, nightglass: { op: .6, skin: 'lattice' } };
const dress = (look, d) => look && Object.assign(look, d, { skin: SKINS[d.skin] });
for (const k in DRESS) dress(SPECIES[k]?.look, DRESS[k]); for (const k in COLONIES) dress(RIVALS[k]?.cell, COLONIES[k]);

/* ---------- invented species ---------- */
// the same seed always gives the same species, so a saved game only has to remember one number
export function dice(seed) {
  let s = seed | 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.in = (a, b) => a + f() * (b - a); f.whole = (a, b) => Math.floor(f.in(a, b + 1)); f.pick = L => L[Math.floor(f() * L.length)]; f.odds = p => f() < p;
  f.shuffle = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return f;
}
export function hsl(h, s, l) { h = ((h % 1) + 1) % 1; const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }

// colours: the start of the name, then hue, strength and lightness of the main colour, and of the markings. warn = suits a hunter, calm = suits a grazer
const COLOURS = [
  { n: 'Ember', a: [.04, .9, .56], b: [.98, .75, .2], warn: 1 }, { n: 'Rust', a: [.05, .62, .44], b: [.03, .55, .17], warn: 1 }, { n: 'Plum', a: [.86, .48, .42], b: [.8, .6, .16], warn: 1 }, { n: 'Coal', a: [.7, .16, .27], b: [.03, .9, .55], warn: 1 }, { n: 'Blood', a: [.985, .72, .44], b: [.12, .75, .72], warn: 1 }, { n: 'Wasp', a: [.135, .92, .56], b: [.72, .35, .13], warn: 1 }, { n: 'Venom', a: [.24, .75, .48], b: [.76, .6, .22], warn: 1 }, { n: 'Ink', a: [.64, .6, .3], b: [.5, .8, .66], warn: 1 },
  { n: 'Chalk', a: [.11, .4, .87], b: [.06, .35, .5], calm: 1 }, { n: 'Moss', a: [.23, .42, .45], b: [.3, .5, .19], calm: 1 }, { n: 'Honey', a: [.115, .85, .6], b: [.06, .7, .34], calm: 1 }, { n: 'Coral', a: [.02, .85, .71], b: [.95, .6, .42], calm: 1 }, { n: 'Pearl', a: [.92, .5, .88], b: [.82, .4, .58], calm: 1 }, { n: 'Clay', a: [.06, .42, .6], b: [.04, .45, .3], calm: 1 }, { n: 'Lilac', a: [.76, .6, .76], b: [.72, .5, .42], calm: 1 }, { n: 'Sky', a: [.56, .75, .72], b: [.62, .65, .38], calm: 1 }, { n: 'Mint', a: [.43, .55, .72], b: [.48, .7, .27], calm: 1 }, { n: 'Rose', a: [.94, .72, .72], b: [.97, .65, .4], calm: 1 }, { n: 'Sand', a: [.12, .5, .72], b: [.08, .45, .38], calm: 1 },
];
const SHAPES = [
  { len: [.95, 1.1] }, { len: [1.15, 1.4], taper: [.1, .3] }, { len: [1.5, 1.95], taper: [-.1, .2] }, { len: [1.2, 1.5], taper: [-.32, -.18] },
  { len: [1, 1.2], sq: [3.2, 5] }, { len: [1.3, 1.6], sq: [1.25, 1.45] },
  { len: [1.4, 1.75], mw: [.62, .75], bw: [1.05, 1.2] }, { len: [1.4, 1.75], curve: [.16, .24] }, { len: [1, 1.15], lump: [.11, .16], freq: [3, 5] }, { len: [1, 1.15], lump: [.06, .1], freq: [7, 12] },
];
// what marks a species out. Each one shows on the body, so a careful player can tell what a stranger will do. ends = the second half of the name
const PLANT = {
  shoal: { ends: ['ling', 'mite', 'fry'], most: 2, note: 'Swims in shoals.', do(s, l) { s.school = 1; s.speed *= 1.35; s.tough *= .8; l.tails = 1; } },
  spiny: { ends: ['burr', 'thistle', 'prickle'], least: 1.2, note: 'Hurts to touch.', do(s, l, d) { s.spikes = .9; s.tough *= 1.15; s.speed *= .85; l.spikes = d.whole(7, 11); } },
  shelled: { ends: ['back', 'shield', 'dome'], least: 1.2, note: 'Hard shell on its sides.', do(s, l) { s.tough *= 1.35; s.speed *= .85; l.plates = [.75, 1.5]; l.skin = SKINS.shell; l.op = 1; } },
  petal: { ends: ['bloom', 'petal', 'skirt'], note: 'Drifts on broad flaps.', do(s, l, d) { s.speed *= .8; l.petals = d.whole(6, 10); } },
  soft: { ends: ['puff', 'bun', 'pudding'], note: 'Soft, slow and full of meat.', do(s, l, d) { s.speed *= .85; l.cilia = d.whole(18, 28); l.skin = SKINS.velvet; } },
  warty: { ends: ['toad', 'knob', 'wart'], note: 'Lumpy, and tougher than it looks.', do(s, l, d) { s.tough *= 1.25; l.warts = d.whole(9, 16); l.tails = 1; } },
  budding: { ends: ['bud', 'twin', 'pod'], least: 1.2, most: 3, note: 'Splits in two when beaten.', do(s, l) { s.split = 1; s.tough *= .9; l.lump = .09; l.freq = 2; l.cilia = 14; } },
  watcher: { ends: ['gazer', 'peeper', 'snail'], note: 'Sees you coming.', do(s, l) { s.speed *= 1.15; l.stalks = 1; l.tails = 1; } },
};
const MEAT = {
  swift: { ends: ['dart', 'lash', 'streak'], note: 'Fast but fragile.', do(s, l) { s.speed *= 1.16; s.tough *= .75; l.tails = 2; l.fins = 2; } },
  shelled: { ends: ['helm', 'crusher', 'guard'], least: 1.2, note: 'Hard shell in front, soft behind.', do(s, l) { s.tough *= 1.15; s.speed *= .88; l.plates = [.7]; l.skin = SKINS.shell; l.op = 1; l.tails = 1; } },
  ram: { ends: ['ram', 'horn', 'bull'], least: 1.2, note: 'Charges in a straight line.', do(s, l) { s.charge = 1; s.speed *= .9; l.horns = 1; l.tails = 1; } },
  pack: { ends: ['wolf', 'jackal', 'swarm'], most: 1.5, note: 'Hunts in a pack.', do(s, l) { s.school = 1; s.power *= .75; s.tough *= .7; s.brave = 1.6; l.tails = 1; l.crest = 5; } },
  reach: { ends: ['reaver', 'grasper', 'claw'], note: 'Feels for prey with two long arms.', do(s, l) { l.arms = 1; l.tails = 1; } },
  crest: { ends: ['ridge', 'fang', 'drake'], note: 'A steady, patient hunter.', do(s, l, d) { l.crest = d.whole(5, 8); l.fins = 4; l.tails = 1; s.speed *= .96; } },
  ambush: { ends: ['trap', 'creep', 'stalker'], least: 1.2, zone: 'forest', note: 'Lies still, then lunges.', do(s, l) { s.behave = 'ambush'; s.speed *= 1.1; l.warts = 12; l.fins = 2; } },
};
export const SIZE_STEPS = [.65, 1.05, 1.7, 2.7, 4.3, 6.8, 10.5];   // one grazer and one hunter near each of these sizes, so every growth stage meets some
const CLEAR = 1 / 5, CLOUDY = 1 / 4;   // the share of invented species that are clear and cloudy. The rest are solid

/** The species of one game: { key: species }, in the same form as SPECIES in data.js. */
export function invent(seed) {
  const d = dice(seed), out = {}, taken = new Set(Object.values(SPECIES).map(s => s.name)), warn = d.shuffle(COLOURS.filter(c => c.warn)), calm = d.shuffle(COLOURS.filter(c => c.calm)), bag = L => { let q = []; return ok => { let i = q.findIndex(ok); if (i < 0) { q = q.concat(d.shuffle(L)); i = q.findIndex(ok); } return q.splice(i, 1)[0]; }; };
  const shape = bag(SHAPES), traits = { plant: bag(Object.values(PLANT)), meat: bag(Object.values(MEAT)) }, zones = Object.keys(ZONES).filter(z => z !== 'open');
  SIZE_STEPS.forEach((size, i) => { for (const diet of ['plant', 'meat']) {
    const meat = diet === 'meat', r = +(size * d.in(.9, 1.12)).toFixed(2), T = traits[diet](t => r >= (t.least || 0) && r <= (t.most || 99)), col = (meat ? warn : calm)[i % (meat ? warn : calm).length], S = shape(() => true), solid = d(), turn = d.in(-.02, .02), tone = ([h, s, l], k = 1) => hsl(h + turn, s, Math.max(.08, Math.min(.92, l + d.in(-.04, .04) * k)));
    const look = { len: 1, taper: 0 }; for (const k in S) look[k] = k === 'freq' ? d.whole(...S[k]) : +d.in(...S[k]).toFixed(3); if (look.curve && d.odds(.5)) look.curve *= -1;
    Object.assign(look, { a: tone(col.a), b: tone(col.b), pat: d.pick(meat ? [2, 2, 7, 3, 6, 4] : [0, 1, 1, 3, 4, 5, 6]), ps: +d.in(.75, 1.25).toFixed(2), op: solid < CLEAR ? 0 : solid < CLEAR + CLOUDY ? +d.in(.4, .6).toFixed(2) : 1, ss: +(d.in(.85, 1.15) * (1 + r * .05)).toFixed(2) });
    look.skin = look.op ? d.pick([1, 1, 2, 3, 4, 6]) : 0; look.eyes = d.pick(r > 5 ? [2, 3, 4] : [1, 2, 2, 3]); look.eye = +((r < 1.3 ? .29 : r < 3 ? .22 : r < 6 ? .17 : .13) * (look.eyes === 1 ? 1.3 : 1) * d.in(.92, 1.12)).toFixed(3); look.mouth = meat ? 'jaw' : 'filter'; if (meat) look.jaw = +d.in(.9, 1.4).toFixed(2);
    const s = { r, diet, speed: meat ? d.in(3.4, 3.8) : d.in(2.3, 2.8), tough: meat ? .95 : 1, power: meat ? (r < 1.3 ? .8 : 1) : 0, w: meat ? .7 : 1.05, wild: 1 }; T.do(s, look, d); if (look.crest && look.eyes === 3) look.eyes = 2;
    // about half keep to one part of the sea, and are only passing visitors in open water
    const z = T.zone || (d.odds(.5) ? d.pick(zones) : null); if (z) s.home = { [z]: 1.6, open: .5 }; s.speed = +s.speed.toFixed(2); s.tough = +s.tough.toFixed(2);
    let name; for (const e of d.shuffle(T.ends)) { name = col.n + e; if (!taken.has(name)) break; } taken.add(name);
    out[`w${seed}-${i}${meat ? 'm' : 'p'}`] = { name, note: `${T.note} ${meat ? 'Eats meat.' : 'Harmless algae eater.'}`, ...s, look };
  } });
  return out;
}

let now = null;
/** Put the invented species of one game into SPECIES, in place of those of the game before. */
export function wildlife(seed) {
  if (seed === now) return; const old = []; for (const k in SPECIES) if (SPECIES[k].wild) { old.push(...variants(k)); delete SPECIES[k]; } forgetShapes(old); kinds.clear(); Object.assign(SPECIES, invent(seed)); now = seed;
}
export const newSeed = () => 1 + Math.floor(Math.random() * 1e9);

/* ---------- no two quite alike ---------- */
const kinds = new Map(), VARY = 4;
const shift = (hex, dh, dl) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, c = M - m, h = !c ? 0 : M === r ? ((g - b) / c) / 6 : M === g ? (2 + (b - r) / c) / 6 : (4 + (r - g) / c) / 6; return hsl(h + dh, c ? c / (1 - Math.abs(2 * l - 1)) : 0, Math.max(.05, Math.min(.94, l + dl))); };
/** A few versions of a species' look: the same animal, with slightly different colours and markings. The first is the one in the gallery. */
export function variants(key) {
  let L = kinds.get(key); if (!L) { const l = SPECIES[key].look, d = dice([...key].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7)); L = [l]; for (let i = 1; i < VARY; i++) { const h = d.in(-.035, .035), v = d.in(-.06, .06); L.push({ ...l, a: shift(l.a, h, v), b: shift(l.b, h, v * .6), ps: +((l.ps || 1) * d.in(.8, 1.25)).toFixed(2) }); } kinds.set(key, L); } return L;
}
