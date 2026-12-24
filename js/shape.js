// Shaping your home reef: what can be built, what each thing does, and the rules for where it may stand. Nothing here draws or changes the game, so all of it can be checked on its own.
// Places are measured in body lengths from the heart of the reef, like the coral in coral.js.
//
// What the game remembers (run.home.shape):
//   items  what stands in the reef: { t = kind, x, y, a = which way it is turned, look = the cell an ancestor stone shows }
//   store  things put away, free to place again: { t, look }        away   banks of coral put away, by number
//   moved  banks of coral that are not where they grew: { number: [x, y, turn] }
//   coral  one of CORALS       form   one of FORMS, or -1 for a mix       line  the colour of the heart and border, or null for the one that goes with the coral
import { HOME } from './data.js';
import { cleanStyle } from './style.js';
import { coralPlan, GAP, HEART } from './coral.js';

const hyp = Math.hypot, TAU = Math.PI * 2;

/* What you can build. cost = DNA, r = size in body lengths, solid = nothing swims through it, most = how many a reef can have, use = what it counts towards (see USES), reach = how far it works
   food = mates it feeds (algae and meat eaters separately), room = mates it gives space, grow = how much sooner your young grow up, visit and raid = how often hostile visitors and raids come, compared with usual */
export const BUILDS = {
  garden: { name: 'Algae garden', use: 'feed', cost: 40, r: 1.9, most: 3, algae: 1, visit: 1.25, good: 'Feeds one more algae eater, and grows algae you can eat.', bad: 'The food draws hunters, so more come to visit.' },
  net: { name: 'Drift net', use: 'feed', cost: 40, r: 1.6, most: 3, prey: 1, visit: 1.25, good: 'Feeds one more meat eater, and catches scraps of meat.', bad: 'The smell draws hunters, so more come to visit.' },
  nest: { name: 'Nursery', use: 'raise', cost: 60, r: 2.4, most: 2, room: 1, grow: .5, good: 'Room for one more mate, and your young grow up faster.', bad: 'It takes up a lot of space.' },
  thicket: { name: 'Weed thicket', use: 'raise', cost: 25, r: 2, most: 4, good: 'Hunters lose sight of you in here while you keep still.', bad: 'No use against raiders.' },
  spring: { name: 'Warm spring', use: 'raise', cost: 50, r: 1.3, most: 2, reach: 4, heal: .05, good: 'You and your mates heal faster beside it.', bad: 'It only works close by.' },
  thorns: { name: 'Thorn coral', use: 'guard', cost: 35, r: 1.1, solid: true, most: 6, reach: .9, hits: 4, blunt: 14, hurt: .1, good: 'Hurts enemies that brush past it.', bad: 'Goes blunt for a while after four hits.' },
  anemone: { name: 'Stinging anemone', use: 'guard', cost: 70, r: 1.2, solid: true, most: 3, reach: 5, every: 1.8, hurt: .07, eats: 1, good: 'Stings any enemy that swims close.', bad: 'Eats as much as one of your mates.' },
  lantern: { name: 'Lantern coral', use: 'guard', cost: 45, r: .8, solid: true, most: 2, reach: 9, visit: .6, raid: 1.2, good: 'Lights your reef in the dark, and fewer hunters visit.', bad: 'Raiders find you more easily.' },
};
// Things that are only there to be looked at. The cell swims over them
export const DECOR = {
  star: { name: 'Sea star', cost: 5, r: .8 }, fan: { name: 'Sea fan', cost: 8, r: 1 }, shell: { name: 'Spiral shell', cost: 8, r: .9 }, clam: { name: 'Pearl clam', cost: 12, r: 1.1 },
  bulbs: { name: 'Glow bulbs', cost: 10, r: .8 }, crystal: { name: 'Crystals', cost: 12, r: .9 }, bubbles: { name: 'Bubble vent', cost: 10, r: .7 }, statue: { name: 'Ancestor stone', cost: 30, r: 1.3 },
};
export const KINDS = { ...BUILDS, ...DECOR };
// three of a kind give the whole reef a speciality
export const USES = {
  feed: { name: 'Garden reef', what: 'feeding', gives: 'Feeds one more mate.' }, raise: { name: 'Nursery reef', what: 'raising young', gives: 'Mates hatch a third sooner.' }, guard: { name: 'Fortress reef', what: 'defence', gives: 'Thorns and stings hurt half as much again.' },
};
export const USE_AT = 3;
// how many things that do something, and how many decorations, a reef has room for at each level
export const ROOMS = [2, 3, 5, 7, 9], DECORS = [5, 8, 12, 17, 24], roomAt = level => ROOMS[Math.min(level, ROOMS.length) - 1] || 0, decorAt = level => DECORS[Math.min(level, DECORS.length) - 1] || 0;
export const CORALS = {
  sunrise: { name: 'Sunrise', line: '#ff9e85', coral: null },   // null: the colours every home starts with
  lagoon: { name: 'Lagoon', line: '#7ff0e4', coral: [['#1f9fc4', '#b8f4ff'], ['#2fc4a0', '#d0ffe8'], ['#3d6fe0', '#b8d0ff'], ['#7fd4e8', '#ffffff'], ['#18808a', '#8ff0d8']] },
  ember: { name: 'Ember', line: '#ffb04a', coral: [['#c93a2a', '#ffb07a'], ['#ff7a2a', '#ffe08a'], ['#8a1f3a', '#ff7a8a'], ['#e8a02a', '#fff0b0'], ['#6a2a3a', '#ff9a6a']] },
  meadow: { name: 'Meadow', line: '#c8f56a', coral: [['#5fae4a', '#d6ff9a'], ['#ffd25e', '#fff6c4'], ['#2f9d68', '#a8f0c0'], ['#ff9fcb', '#ffe3f0'], ['#9acc3a', '#f0ffb8']] },
  moon: { name: 'Moonlight', line: '#a8c0ff', coral: [['#4a5ad0', '#c0d0ff'], ['#7a4ad8', '#e0c8ff'], ['#2a7ab0', '#a8ecff'], ['#9aa8d8', '#ffffff'], ['#a04ac0', '#ffc8f4']] },
  candy: { name: 'Candy', line: '#ff9fdc', coral: [['#ff5fa8', '#ffd6ea'], ['#5fd0ff', '#e4f8ff'], ['#ffe05f', '#fffbe0'], ['#b07aff', '#efe0ff'], ['#5fe8b0', '#e0fff2']] },
  gold: { name: 'Old gold', line: '#ffd76a', coral: [['#c98a1f', '#ffe9a0'], ['#8a5a2a', '#e8c07a'], ['#e8b84a', '#fff6d0'], ['#a86a4a', '#ffd8b8'], ['#6a5a2a', '#d8cc80']] },
  bone: { name: 'Bone', line: '#fff4dc', coral: [['#d8ccb8', '#ffffff'], ['#b8a898', '#f4ece0'], ['#e8dcc8', '#ffffff'], ['#a89ca8', '#e8e0ec'], ['#c8bca0', '#fffaf0']] },
};
export const FORMS = ['Antlers', 'Buttons', 'Tubes', 'Soft fingers'];
export const LINES = ['#ff9e85', '#ffd76a', '#c8f56a', '#7ff0e4', '#7fb8ff', '#b79bff', '#ff9fdc', '#fff4dc'];

// a new home comes with two small things to place, so that there is something to try at once
export const newShape = () => ({ items: [], store: [{ t: 'clam' }, { t: 'fan' }], moved: {}, away: [], coral: 'sunrise', form: -1, line: null });
const nums = (...a) => a.every(Number.isFinite), goodLook = c => Array.isArray(c?.parts) && c.parts.every(p => p?.t && Number.isFinite(p.a)) && !!cleanStyle(c);
/** What a save remembers about the shape of the reef, with anything missing or broken put right. */
export function loadShape(q) {
  const S = newShape(); if (!q || typeof q !== 'object') return S; const thing = o => KINDS[o?.t] && (o.t !== 'statue' || goodLook(o.look)), list = (l, ok) => Array.isArray(l) ? l.filter(ok) : [];
  S.items = list(q.items, o => thing(o) && nums(o.x, o.y)).map(o => ({ ...o, a: Number.isFinite(o.a) ? o.a : 0 })); if (Array.isArray(q.store)) S.store = list(q.store, thing); S.away = [...new Set(list(q.away, k => Number.isInteger(k) && k >= 0))];
  S.moved = Object.fromEntries(Object.entries(q.moved || {}).filter(([k, v]) => /^\d+$/.test(k) && Array.isArray(v) && v.length === 3 && nums(...v)).map(([k, v]) => [k, [...v]]));
  if (CORALS[q.coral]) S.coral = q.coral; if (FORMS[q.form]) S.form = q.form; if (/^#[0-9a-f]{6}$/i.test(q.line)) S.line = q.line; return S;
}

/* ---------- where things stand ---------- */
const middle = o => ({ x: o.lobes.reduce((t, l) => t + l.x, 0) / o.lobes.length, y: o.lobes.reduce((t, l) => t + l.y, 0) / o.lobes.length });
/** Where bank k stands: its middle, how far it is turned, and the middle of where it first grew. */
export function bankAt(o, moved) { const from = middle(o), m = moved?.[o.k]; return { from, x: m ? m[0] : from.x, y: m ? m[1] : from.y, a: m ? m[2] : 0 }; }
const placed = (o, x, y, a) => { const f = middle(o), c = Math.cos(a), s = Math.sin(a); return o.lobes.map(l => ({ x: x + (l.x - f.x) * c - (l.y - f.y) * s, y: y + (l.x - f.x) * s + (l.y - f.y) * c, r: l.r })); };
/** The coral of the home reef the way you have arranged it, in the same form as coralPlan. */
export function homePlan(level, S) { return coralPlan(level, 'home').filter(o => !S?.away.includes(o.k)).map(o => { const q = bankAt(o, S?.moved); return S?.moved[o.k] ? { ...o, lobes: placed(o, q.x, q.y, q.a) } : o; }); }

const LOW = 0, SOFT = 1, SOLID = 2;   // decorations lie low, some things can be swum through, and the rest is solid
const rounds = o => o.lobes ? o.lobes.map(l => ({ ...l, w: SOLID })) : [{ x: o.x, y: o.y, r: KINDS[o.t].r, w: KINDS[o.t].solid ? SOLID : BUILDS[o.t] ? SOFT : LOW }];
// the least room between two things. Between two solid ones a full-grown cell has to fit, so nobody is ever shut in or out
const room = (a, b) => a.w === SOLID && b.w === SOLID ? GAP : a.w === LOW && b.w === LOW ? -.5 * Math.min(a.r, b.r) : a.w === LOW || b.w === LOW ? -.15 : 0;
export const heart = { x: 0, y: 0, r: HEART, w: SOLID };
/** Why something cannot stand here, in words for the player, or null if it can. `o` is an item, or a bank with its lobes in place. `rest` is what stands there already. */
export function clash(o, level, rest) {
  const edge = HOME.size[level - 1], L = rounds(o); for (const p of L) if (!(hyp(p.x, p.y) + p.r < edge)) return 'That is outside your territory.';
  for (const p of L) { const n = p.w === SOLID ? GAP : .4; if (hyp(p.x, p.y) - p.r - HEART < n - 1e-3) return 'Too close to the heart of the reef.'; }
  for (const q of rest) for (const b of rounds(q)) for (const p of L) if (hyp(p.x - b.x, p.y - b.y) - p.r - b.r < room(p, b) - 1e-3) return p.w === SOLID && b.w === SOLID ? 'Leave a way through for your family.' : 'Something is already there.'; return null;
}
/** Everything standing in the reef except one thing: an item, or a bank by number. */
export const others = (S, level, item, bank) => [...homePlan(level, S).filter(o => o.k !== bank), ...S.items.filter(o => o !== item)];
/** The nearest place to (x, y) where something fits, no further than `far`, or null. `at(x, y, a)` gives the thing as it would stand there. */
export function nearest(at, level, rest, x, y, a = 0, far = 60, turns = [0]) {
  for (let d = 0; d <= far; d += .5) { const n = d ? Math.ceil(d * TAU / .7) : 1; for (let i = 0; i < n; i++) { const b = i / n * TAU + d, px = x + Math.cos(b) * d, py = y + Math.sin(b) * d; if (hyp(px, py) > HOME.size[level - 1]) continue; for (const t of turns) if (!clash(at(px, py, a + t), level, rest)) return [px, py, a + t]; } } return null;
}
export const bankThing = o => (x, y, a) => ({ k: o.k, lobes: placed(o, x, y, a) });
export const itemThing = o => (x, y, a) => ({ ...o, x, y, a });

/** After the reef has grown or shrunk: keep whatever still fits, find new coral another spot if its own is taken, and put the rest away. `was` is the level before. Returns how many things were put away. */
export function refit(S, level, was = level) {
  const plan = coralPlan(level, 'home'), old = was ? coralPlan(Math.min(was, level), 'home').length : 0, stand = []; let gone = 0;
  const bank = o => { if (S.away.includes(o.k)) return; const q = bankAt(o, S.moved), T = bankThing(o); if (!clash(T(q.x, q.y, q.a), level, stand)) { stand.push(T(q.x, q.y, q.a)); return; } const p = nearest(T, level, stand, q.x, q.y, q.a, 60, [0, .8, 1.6, 2.4]); if (p) { S.moved[o.k] = p; stand.push(T(...p)); } else { delete S.moved[o.k]; S.away.push(o.k); gone++; } };
  for (const o of plan.slice(0, old)) bank(o); let build = 0, decor = 0;
  S.items = S.items.filter(o => { const does = !!BUILDS[o.t]; if ((does ? build < roomAt(level) : decor < decorAt(level)) && !clash(o, level, stand)) { does ? build++ : decor++; stand.push(o); return true; } S.store.push(o.look ? { t: o.t, look: o.look } : { t: o.t }); gone++; return false; });
  for (const o of plan.slice(old)) bank(o); return gone;
}

/* ---------- what it all adds up to ---------- */
export const count = (S, t) => S.items.filter(o => o.t === t).length;
export const built = S => S.items.filter(o => BUILDS[o.t]).length;
/** What the things in the reef do together. algae and prey = mates fed, by what they eat. */
export function totals(S) {
  const T = { algae: 0, prey: 0, eats: 0, room: 0, grow: 1, visit: 1, raid: 1, hurt: 1, hatch: 1, guards: 0, use: null }, n = { feed: 0, raise: 0, guard: 0 };
  for (const o of S?.items || []) { const D = BUILDS[o.t]; if (!D) continue; n[D.use]++; for (const k of ['algae', 'prey', 'eats', 'room', 'grow']) T[k] += D[k] || 0; T.visit *= D.visit || 1; T.raid *= D.raid || 1; if (D.hurt) T.guards++; }
  const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (n[top] >= USE_AT) { T.use = top; if (top === 'feed') T[T.algae >= T.prey ? 'algae' : 'prey']++; if (top === 'raise') T.hatch = 1.5; if (top === 'guard') T.hurt = 1.5; } return T;
}
