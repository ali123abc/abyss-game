// The big map: all the places in the drop, who holds them and what each one is worth. The game waits while it is open.
import { BRANCHES, SEA, SEAS, LESSONS, RIVALS, GROUND, GROUNDS, HOME, SHORE, STAGE_R, ZONES, standing } from './data.js';
import { stepName } from './family.js';
import { USES } from './shape.js';
import { journey, suggest } from './goals.js';
import { GOLIATH } from './goliath.js';

const NS = 'http://www.w3.org/2000/svg', $ = s => document.querySelector(s), SCALE = .325;
const make = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
const at = ([x, y]) => [50 + x * SCALE, 50 - y * SCALE];
const PLACES = ['home', ...Object.keys(RIVALS), ...Object.keys(GROUNDS), 'goliath'];
const mates = n => `${n} mate${n === 1 ? '' : 's'}`;

/** What a place is to you: home, yours, allied, hostile, wary, wild, free, or unknown before you have seen it. */
export function status(game, id) {
  const R = game.run; if (id === 'home') return 'home'; if (id === 'goliath') return 'goliath'; if (RIVALS[id]) return R.rivals[id].met ? standing(R.rivals[id]) : 'unknown';
  const q = R.grounds[id]; if (q.state === 'yours') return 'yours'; if (!q.met) return 'unknown'; return q.state === 'rival' ? standing(R.rivals[q.owner]) : q.state;
}
// how a change of the sea, coming or already here, alters the food a place gives you. Nothing if it makes no difference
export function seaFood(game, id) {
  const kind = game.seaSoon; if (!kind || RIVALS[id] || id === 'goliath') return null; const f = k => id === 'home' ? game.homeFood(k) : game.worth(id, k), a = f(null), b = f(kind), x = Math.round(a), y = Math.round(b); if (Math.abs(a - b) < .05) return null;
  return [`${SEAS[kind].name}${game.sea ? '' : ', coming soon'}`, x === y ? `A little ${b < a ? 'less' : 'more'} food than usual` : `Food for ${y} instead of ${x}`, b < a];
}
// the branch of your family that lives at a rival reef, or how to start one there
function branchLine(game, id) {
  const b = game.run.branches[id], D = BRANCHES[id]; if (!b) return [['A branch here', game.friendly(id) ? `With three mates at home you can settle one. ${D.note}` : 'Take this reef or make them your ally, and part of your family can live here.']];
  return [[`Your ${D.name}`, !game.settledAt(id) ? 'In hiding until this reef is friendly again' : `Split off at generation ${b.gen}${b.log.length ? `. Since then: ${[...new Set(b.log.map(g => stepName(g)))].slice(-3).join(', ').toLowerCase()}` : ''}`]];
}
/** Everything the panel says about a place. */
export function describe(game, id) {
  const R = game.run, s = status(game, id), D = GROUNDS[id], q = R.grounds[id], under = game.raid?.at === id, lines = [];
  if (id === 'home') return { title: game.homeSite?.name || 'Your home reef', state: under ? 'Under attack' : `Level ${R.home.level}, ${mates(R.home.mates)}`, lines: [['Food', `Feeds ${mates(Math.floor(game.homeFood(null) + .001))} of your kind`], ...(seaFood(game, id) ? [seaFood(game, id)] : []), ['Nesting room', `${mates(HOME.mates[R.home.level - 1] + game.works.room)}`], ...(game.works.use ? [['Speciality', `${USES[game.works.use].name}. ${USES[game.works.use].gives}`]] : []), ...(game.homeSite ? [['Benefit', game.homeSite.good], ['Catch', game.homeSite.bad]] : [])] };
  if (id === 'goliath') return { title: 'Goliath', state: R.goliath.hp < .99 ? 'Wounded, and healing' : 'Roaming here now', lines: [['How to beat it', `Bring a pack of ${GOLIATH.pack}, counting you. Swim into its side and hold on together. When it shudders, dash away, then go back in.`], ['Your family', `${mates(R.home.mates)} at home${R.home.mates + 1 < GOLIATH.pack ? '. You need more first' : ', which is enough'}`], ['Reward', `${GOLIATH.dna + GOLIATH.perStage * game.stage} DNA and a feast`]] };
  if (RIVALS[id]) return s === 'unknown' ? { title: 'Unknown', state: 'Not visited yet', lines: [['', 'Swim there to find out who lives here.']] } : { title: `${RIVALS[id].name} reef`, state: { yours: 'Your outpost', allied: 'Your ally', hostile: 'Hostile', wary: 'Wary of you' }[s], lines: s === 'yours' ? [['Benefit', 'Room for two more mates, and DNA'], ...branchLine(game, id)] : [['About them', RIVALS[id].note], ['Reef level', String(R.rivals[id].level)], ...(R.rivals[id].learned?.length ? [['Learned from you', R.rivals[id].learned.map(k => LESSONS[k].text).join('; ')]] : []), ...branchLine(game, id), ...(game.struggling(id) ? [['Right now', 'Going hungry. A gift counts double.']] : [])] };
  if (s === 'unknown') return { title: 'Unknown feeding ground', state: 'Not visited yet', lines: [['Region', ZONES[D.zone].name], ['', 'Swim there to see what it is worth.']] };
  const n = Math.floor(game.worth(id, null) + .001), now = seaFood(game, id), owner = RIVALS[q.owner]?.name; lines.push(['Food', `Algae for ${D.algae}, prey for ${D.prey}. ${s === 'allied' ? `Your ally shares enough for ${mates(Math.floor(n / 2))}` : `Feeds ${mates(n)} of your kind`}`], ...(now ? [[now[0], now[1]]] : []), ['Benefit', D.gain], ['Catch', D.risk]);
  if (s === 'yours') lines.push(['Looked after by', [q.keepers.length && mates(q.keepers.length), game.minder(id) && `your ${BRANCHES[game.minder(id)].name}`].filter(Boolean).join(' and ') || 'Nobody yet']); else if (s === 'wild') lines.push(['Guardian', `${D.title}. ${D.tip}`]); else if (owner && s !== 'allied') lines.push(['Guardian', `The ${owner} champion`]);
  return { title: D.name, state: under ? `Under attack by ${RIVALS[game.raid.id].name}` : { yours: 'Yours', wild: 'Held by a guardian', free: 'Nobody holds it. Swim in to claim it', allied: `Shared by your ally ${owner}`, hostile: `Held by ${owner}, who are hostile`, wary: `Held by ${owner}, who are wary of you` }[s], lines };
}

export class Atlas {
  constructor() {
    const svg = this.svg = $('#atlasmap'); this.marks = {}; this.pick = 'home';
    for (const [k, d] of [['shallows', 'M50 50 0 0H100z'], ['vents', 'M50 50 100 0V100z'], ['deep', 'M50 50 100 100H0z'], ['forest', 'M50 50 0 100V0z']]) svg.append(make('path', { d, class: 'zone ' + k }));
    svg.append(make('rect', { x: 26, y: 26, width: 48, height: 48, rx: 17, class: 'zone open' })); const [sx, sy] = at([SHORE.at[0], 138]); this.shore = make('text', { x: sx, y: sy, class: 'shore' }, 'The shore'); svg.append(this.shore);
    for (const id of PLACES) {
      const D = RIVALS[id] || GROUNDS[id], [x, y] = at(D ? D.at : [0, 0]), half = D ? D.name.length * .95 : 4, g = make('g', { class: 'place', transform: `translate(${x} ${y})`, role: 'button', tabindex: 0 });
      g.append(make('circle', { r: 7.5, class: 'touch' }), make('circle', { r: GROUNDS[id] ? 3.4 : 4.6, class: 'dot' }), make('text', { y: 1.5, class: 'sign' }), make('text', { x: Math.max(half + 1 - x, Math.min(99 - half - x, 0)), y: 9, class: 'label' })); g.addEventListener('click', () => this.choose(id)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.choose(id); } }); svg.append(g); this.marks[id] = g;
    }
    this.me = make('path', { d: 'M0-3.4 2.4 2.6 0 1.2-2.4 2.6z', class: 'me' }); svg.append(this.me);
    $('#atlasgo').addEventListener('click', () => { const R = this.game.run; R.mark = R.mark === this.pick ? null : this.pick; this.draw(); });
  }
  open(game) { this.game = game; const raid = game.raid?.at; if (raid) this.pick = raid; else if (game.ground) this.pick = game.ground; else if (game.run.mark) this.pick = game.run.mark; else if (!game.seaSoon && game.reach() < GROUND.finish) this.pick = suggest(game) || 'home'; this.draw(); }
  choose(id) { this.pick = id; this.draw(); }
  draw() {
    const game = this.game, R = game.run, G = R.geo, P = game.player, [x, y] = at([Math.max(-140, Math.min(140, G.x)), Math.max(-140, Math.min(140, G.y))]); this.me.setAttribute('transform', `translate(${x} ${y}) rotate(${90 - (P?.h || 0) * 180 / Math.PI})`);
    { const [hx, hy] = at(R.home.at || [0, 0]); this.marks.home.setAttribute('transform', `translate(${hx} ${hy})`); }
    const big = R.goliath, beast = this.marks.goliath; beast.style.display = big.on ? '' : 'none'; if (!big.on) { if (this.pick === 'goliath') this.pick = 'home'; if (R.mark === 'goliath') R.mark = null; } else { const S = STAGE_R[game.stage], p = game.goliathPos(), [bx, by] = at([G.x + (p.x - game.last.x) / S, G.y + (p.y - game.last.y) / S]); beast.setAttribute('transform', `translate(${bx} ${by})`); }
    for (const id of PLACES) {
      const g = this.marks[id], s = status(game, id), n = id === 'home' ? 'Home' : id === 'goliath' ? 'Goliath' : (RIVALS[id] || GROUNDS[id]).name, under = game.raid?.at === id; g.dataset.s = s; g.classList.toggle('chosen', id === this.pick); g.classList.toggle('under', under); g.classList.toggle('poorer', s !== 'unknown' && !!seaFood(game, id)?.[2]); g.classList.toggle('marked', R.mark === id); g.setAttribute('aria-label', s === 'unknown' ? 'Not visited yet' : `${n}, ${describe(game, id).state}`);
      g.querySelector('.sign').textContent = under ? '!' : s === 'unknown' ? '?' : ''; g.querySelector('.label').textContent = s === 'unknown' ? '' : n; g.style.setProperty('--c', id === 'home' ? '#ff9e85' : id === 'goliath' ? '#ffb27a' : (RIVALS[GROUNDS[id] ? R.grounds[id].owner : id] || GROUNDS[id]).line);
    }
    const d = describe(game, this.pick), box = $('#atlasinfo'), list = document.createElement('dl'); for (const [k, v] of d.lines) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; if (k) list.append(a); else b.className = 'wide'; list.append(b); }
    const h = document.createElement('h3'), s = document.createElement('p'); h.textContent = d.title; s.textContent = d.state; box.replaceChildren(h, s, list);
    const go = $('#atlasgo'); go.textContent = R.mark === this.pick ? 'Stop pointing there' : 'Point me there';
    $('#atlassum').textContent = `Your family: ${mates(R.home.mates)} at home. There is food for ${game.food()} and room for ${game.room()}.`; const kind = game.seaSoon, D = SEAS[kind], e = $('#atlassea'); e.hidden = !D; if (D) e.textContent = `${D.name} ${game.sea ? 'is here' : `in ${Math.ceil(R.sea.t)} seconds`}. ${D.note} ${game.sea ? '' : `There will be food for ${game.food(kind)}. `}Your kind copes ${(v => v < .25 ? 'badly' : v < .6 ? 'fairly well' : 'very well')(game.suited(kind))} with it. What helps: ${D.helps[0].toLowerCase()}${D.helps.slice(1)}`; $('#atlasgoal').replaceChildren(...journey(game).map(({ what, how, done }) => { const e = document.createElement('li'); e.classList.toggle('done', done); e.textContent = done || !how ? what : `${what}: ${how.toLowerCase()}`; return e; })); this.shore.classList.toggle('on', !!(R.called || R.won));
  }
}
