// What to do next. The game never forces it: a short line on screen says what comes next, and the pause screen and the map list the whole journey.
// Everything here only reads the game, and changes nothing.
import { GROUND, GROUNDS, HOME, HOSTILE, RIVALS, SEA, SEAS, SITES, STAGE_NAME } from './data.js';

const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`, a = s => `${/^[AEIOU]/.test(s) ? 'an' : 'a'} ${s}`;
// how many feeding grounds it is good to have at each growth stage, so that you are not left without them at the end
const PACE = [0, 0, 1, 2, GROUND.finish];

/** The feeding ground that is the best one to go for next: near home, and not too hard to win. */
export function suggest(game) {
  const R = game.run, home = R.home.at || [0, 0], cost = id => {
    const q = R.grounds[id], D = GROUNDS[id], far = Math.hypot(D.at[0] - home[0], D.at[1] - home[1]), owner = R.rivals[q.owner];
    return far + (q.state === 'rival' ? owner.mood <= HOSTILE ? 70 : 110 : q.state === 'free' ? -40 : 0) + (game.worth(id, null) < 1 ? 40 : 0);   // a champion is harder, and beating one turns a colony that was not hostile against you
  };
  return Object.keys(GROUNDS).filter(id => fresh(game, id)).sort((x, y) => cost(x) - cost(y))[0] || null;
}

const fresh = (game, id) => !!GROUNDS[id] && !game.held(id) && !game.shared(id);
// the ground you are at. A fight often takes you outside it, so once you are there (was) it counts until you have clearly swum away, and the line does not keep changing
function beside(game, was) {
  if (fresh(game, game.ground)) return game.ground; const P = game.player; if (!P) return null;
  return Object.keys(GROUNDS).find(id => { const p = game.reefPos(id); return Math.hypot(p.x - P.x, p.y - P.y) < game.reefR(id) * (id === was ? 3.2 : 1.2) && fresh(game, id); }) || null;
}
function claim(game, keys, here) {
  const R = game.run, have = game.reach(), open = id => fresh(game, id), say = have ? 'Claim another feeding ground' : 'Claim a feeding ground';
  if (here) {
    const q = R.grounds[here], D = GROUNDS[here], who = RIVALS[q.owner]?.name; if (q.state === 'free') return { say, how: 'Stay inside it while your coral takes root.' };
    if (q.state === 'wild') return { say: `Beat ${D.title}`, how: D.tip }; return { say: `Beat the ${who} champion`, how: R.rivals[q.owner].mood <= HOSTILE ? 'Let it wear itself out, then strike.' : `Or give gifts at the ${who} reef until they are your ally and share this ground.` };
  }
  if (R.mark && !open(R.mark)) return { say, how: `${keys.map} to choose one.` };   // you asked the arrow to point somewhere else
  const to = R.mark || suggest(game); if (!to) return { say, how: `${keys.map} to choose one.` };
  return { say, how: `Follow the blue arrow to ${R.grounds[to].met ? GROUNDS[to].name : 'find one'}.`, to };
}

/** What comes next: say = the goal, how = what to do for it, rest = what the ending still needs, to = a place to point at. Nothing once you have reached the shore.
 *  at = the feeding ground you are busy with: pass it back in as `was` the next time.
 *  keys = how to open the map, call a mate and use the reef, in words that fit keyboard or touch. */
export function nextGoal(game, keys, was) {
  const R = game.run, H = R.home, n = Object.keys(SITES).length; if (R.won) return null;
  if (game.homeless) return game.rooting ? { say: 'Stay by the reef', how: 'Your coral is taking root.' } : { say: 'Survive and find a home', how: `${R.found?.length || 0} of ${n} places found` };
  if (R.called) return { say: 'Swim to the shore', how: 'Follow the gold arrow.' };
  const have = game.reach(), rest = R.heard ? `To reach the shore: ${Math.min(have, GROUND.finish)} of ${many(GROUND.finish, 'feeding ground')}, ${Math.min(R.sea.lived, SEA.finish)} of ${many(SEA.finish, 'sea change')}` : '';
  const here = beside(game, was);
  if (game.raid) return { at: here, say: game.raid.at === 'home' ? 'Defend your reef' : `Defend ${GROUNDS[game.raid.at].name}`, how: game.raid.here ? 'Beat the raiders.' : game.raid.at === 'home' ? 'Raiders are on their way.' : 'Follow the red arrow.', rest };
  const big = game.goliathNear?.(); if (big) return { at: here, say: big.fight ? 'Bring down the goliath' : 'A goliath', how: big.pack < big.need ? `It takes a pack of ${big.need}. You are ${big.pack}.` : big.warn?.yours && big.holding ? 'Let go!' : big.holding ? 'Hold on, and let go when it shudders.' : 'Swim into its side and hold on.', rest };
  if (R.ready) return { say: `Become ${a(STAGE_NAME[game.stage + 1])}`, how: `Swim up to a mate and ${keys.mate} to have young.`, rest };
  if (R.heard && have < GROUND.finish && here) return { ...claim(game, keys, here), at: here, rest };   // you are at one already
  // each growth stage needs a larger reef
  const need = game.stage + 2, cost = HOME.cost[H.level - 1], small = game.stage < 4 && H.level < need;
  if (small && (game.full || R.dna >= cost)) return { say: `Expand your reef to level ${H.level + 1}`, how: R.dna < cost ? `It costs ${cost} DNA. Eat to earn more.` : game.atHome ? `You have enough DNA. ${keys.reef}.` : `You have enough DNA. Swim home and ${keys.reef[0].toLowerCase()}${keys.reef.slice(1)}.`, rest };
  if (R.heard && have < PACE[game.stage]) return { ...claim(game, keys), rest };
  if (!game.full) return { say: game.stage < 4 ? `Eat to grow into ${a(STAGE_NAME[game.stage + 1])}` : 'Eat to reach your full size', how: small ? `You also need reef level ${H.level + 1}, for ${cost} DNA.` : '', rest };
  if (R.sea.lived < SEA.finish) { const q = R.sea, left = SEA.finish - R.sea.lived; return { say: `Live through ${left === 1 ? 'one more change' : `${left} changes`} of the sea`, how: q.phase === 'on' ? `Keep your family fed until the ${SEAS[q.kind].name.toLowerCase()} has passed.` : 'The sea changes by itself. Stay alive until it does.', rest }; }
  return { say: 'The shore is about to open', how: '', rest };
}

/** The whole journey, in order: what each step is, how far along it is, and whether it is done. */
export function journey(game) {
  const R = game.run, home = !game.homeless, over = !!(R.called || R.won), have = Math.min(game.reach(), GROUND.finish), lived = Math.min(R.sea.lived, SEA.finish), grown = over || (game.stage === 4 && game.full);
  return [
    ['Find a home', home ? '' : `${R.found?.length || 0} of ${Object.keys(SITES).length} places found`, home],
    ['Grow to your full size', grown ? '' : `Size ${game.stage + 1} of ${STAGE_NAME.length}`, grown],
    [`Expand your reef to level ${HOME.size.length}`, over || R.home.level >= HOME.size.length ? '' : R.home.level ? `Level ${R.home.level} now` : 'Needs a home', over || R.home.level >= HOME.size.length],
    [`Hold or share ${GROUND.finish} feeding grounds`, over ? '' : `${have} of ${GROUND.finish}`, over || have >= GROUND.finish],
    [`Live through ${SEA.finish} changes of the sea`, over ? '' : `${lived} of ${SEA.finish}`, over || lived >= SEA.finish],
    ['Swim to the shore', '', !!R.won],
  ].map(([what, how, done]) => ({ what, how, done }));
}
