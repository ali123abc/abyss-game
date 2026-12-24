// Ties everything together: menus, HUD, input, saving and the main loop.
import { World } from './world.js';
import { Game } from './game.js';
import { Sound } from './audio.js';
import { Editor } from './editor.js';
import { Gallery } from './gallery.js';
import { Shaper } from './shaper.js';
import { Birth } from './birth.js';
import { makeClutch, youngFrom, slotsNow, lineage, geneName, stepName } from './family.js';
import { Intro } from './intro.js';
import { Awakening } from './awakening.js';
import { Atlas } from './atlas.js';
import { nextGoal, journey } from './goals.js';
import { felt } from './powers.js';
import { drawGoliath, goliathMood, goliathEvents } from './goliath-hud.js';
import { Score, SHORE_MUSIC, ARRIVE, SHORE_END } from './score.js';
import { wildlife, newSeed } from './species.js';
import { BRANCHES, SEA, SEAS, LESSONS, SITES, START, SHORE, ENDING, RIVALS, GROUNDS, GROUND, newRivals, standing, HOSTILE, giftCost, HOME, ZONES, SPECIES, PARTS, CHALLENGE, START_PARTS, STAGE_NEED, STAGE_NAME, startCell, upgradeSave, freshFamily, ABILITIES, abilityKeys } from './data.js';

const $ = s => document.querySelector(s), KEY = 'firstdrop.save.v1', SET = 'firstdrop.settings.v1', GAL = 'firstdrop.gallery.v1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const settings = { sfx: .7, music: .5, glow: true, zoom: 1.25, steer: 'auto', level: 'normal', goals: true, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, ...store.get(SET) };
const sound = new Sound(); sound.set(settings);
const world = new World($('#view')); world.glow = settings.glow;
let mode = 'menu', back = 'menu', memory = null;   // memory keeps progress if the browser blocks storage

/* ---------- screens ---------- */
function show(id) { document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; }); $('#hud').classList.toggle('on', mode !== 'menu'); if (id && id !== 'editor') $('#' + id).querySelector('button.main, button')?.focus({ preventScroll: true }); }
function setMode(m, id) { mode = m; document.body.dataset.mode = m; show(id); }
const validSave = s => { try { return upgradeSave(s); } catch { return null; } };
const loadSave = () => validSave(store.get(KEY)) || memory;
// the gallery is kept separately, so it survives starting a new game
const found = { seen: [], done: [], ...store.get(GAL) }; if (!Array.isArray(found.seen)) found.seen = []; if (!Array.isArray(found.done)) found.done = [];
function remember(run) { let n = 0; for (const k of run?.seen || []) if (!found.seen.includes(k) && SPECIES[k] && !SPECIES[k].wild) { found.seen.push(k); n++; } if (n) store.set(GAL, found); }
function save() { if (game.run) { memory = game.run; store.set(KEY, game.run); remember(game.run); } }
function menu() { save(); game.run = null; const s = loadSave(); wildlife(s?.wild || newSeed()); game.demo(); setMode('menu', 'menu'); $('#continue').hidden = !s; if (s) $('#continue small').textContent = `${STAGE_NAME[s.stage]}, generation ${lineage(s).gen}`; $('#continue').classList.toggle('main', !!s); $('#new').classList.toggle('main', !s); show('menu'); }
function play(run) { game.level = CHALLENGE[settings.level] || CHALLENGE.normal; game.start(run); enter(run); }
// a new game opens with the hatching scene, played over the game that is already waiting underneath
let intro = null;
function begin(run) { game.level = CHALLENGE[settings.level] || CHALLENGE.normal; game.start(run); hideTip(); setMode('intro'); document.activeElement?.blur(); intro = new Intro({ world, game, sound, calm: !settings.shake, onDone() { awaken(run); } }); }
// then the ocean itself: how large it is, and what lives in it
function awaken(run) { game.empty(); setMode('intro'); $('#hud').classList.remove('on'); intro = new Awakening({ world, game, sound, calm: !settings.shake, onDone() { intro = null; enter(run); save(); toast('Survive', 'You are the smallest thing in the ocean. Find somewhere to call home.'); } }); }
function enter(run) { hideTip(); hud(true); setMode('play'); document.activeElement?.blur(); if (!run.taught) hint(0); if (run.ready) events.ready(); }
function pause() { if (mode !== 'play') return; save(); const r = game.run; $('#sum').textContent = `${STAGE_NAME[r.stage]} stage. ${r.eaten} meals, ${r.kills} cells beaten, ${r.seen.length} of ${Object.keys(SPECIES).length} species found.`; $('#journey').replaceChildren(...steps()); $('#rivals').replaceChildren(...Object.keys(RIVALS).map(id => { const q = r.rivals[id], e = document.createElement('div'); e.dataset.s = q.met ? standing(q) : ''; const i = document.createElement('i'), a = document.createElement('b'), s = document.createElement('span'); i.style.background = q.met ? RIVALS[id].line : '#4a6a72'; a.textContent = q.met ? RIVALS[id].name : 'Unknown colony'; s.textContent = !q.met ? 'Not found yet' : { yours: 'Your outpost', allied: 'Ally', hostile: 'Hostile', wary: 'Wary' }[standing(q)] + (q.state === 'taken' ? '' : `, reef level ${q.level}`); e.append(i, a, s); return e; })); setMode('pause', 'pause'); }
// the big map opens once your reef is large enough to look further
const atlas = new Atlas(); function openMap() { if (mode !== 'play' || !game.player || game.mate?.dance) return; if (!game.run.heard) { toast('Your map is still small', `It opens when your reef reaches level ${GROUND.hear}.`); return; } save(); atlas.open(game); setMode('map', 'atlas'); }
function resume() { setMode('play'); document.activeElement?.blur(); }
const newRun = diet => ({ diet, stage: 0, growth: 0, dna: 0, tree: [{ gen: 1, stage: 0, diet, cell: startCell(diet) }], ...freshFamily(), home: { level: 0, mates: 0 }, rivals: newRivals(), hunger: 85, energy: 100, hp: 1, cell: startCell(diet), unlocked: [...START_PARTS], ready: false, lit: false, found: [], search: 0, geo: { x: START.at[0], y: START.at[1] }, zones: ['open'], seen: [], eaten: 0, kills: 0, deaths: 0, time: 0, won: false, taught: false });
// the same, but with the first home already claimed. Only the checks use this
const settledRun = diet => ({ ...newRun(diet), home: { level: 1, mates: 2 }, geo: { x: 3, y: 0 } });

/* ---------- messages from the simulation ---------- */
// how a sound should reach you: from the left or right, and quieter when far away
const heard = o => o && isFinite(o.x) ? { pan: (o.x - world.focus.x) / world.halfW * .8, near: Math.max(.25, Math.min(1, 1.25 - Math.hypot(o.x - world.focus.x, o.y - world.focus.y) / world.halfW * .7)), size: o.r ? o.r / game.ref : 1 } : undefined;
const floating = (x, y, text, cls) => { const p = world.toScreen(x, y), e = document.createElement('b'); e.className = 'float ' + cls; e.textContent = text; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; $('#marks').append(e); setTimeout(() => e.remove(), 1100); };
const events = {
  eat(p) { sound.play('eat', heard({ ...p, r: 0 })); bump('#dna'); if (hintAt === 1) hint(2); },
  bite(o) { sound.play('bite', heard(o)); if (o.r > game.player.r * .5) stir(.35); }, ouch() { sound.play('ouch'); stir(.5); }, pop(o) { sound.play('pop', heard(o)); }, tired() { sound.play('tired'); bump('#energy'); },
  dash() { sound.play('dash'); if (hintAt === 2) hint(3); },
  hit() { const e = $('#hurt'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); if (!settings.shake) world.shake = 0; },
  kill(k) { bump('#dna'); floating(k.x, k.y, `+${k.g} DNA`, ''); },
  discover(s) { if (mode !== 'play') return; sound.play('discover'); if (game.homeless) { meet(s); return; } toast(s.name, s.note, 'minor'); },
  dead(by) { sound.play('dead'); save(); $('#dead h2').textContent = game.homeless ? 'You are not the last' : 'The family lives on'; $('#deadby').textContent = by === 'hunger' ? 'You ran out of food.' : by === 'poison' ? 'The water there was poisonous.' : by ? `${/^[AEIOU]/i.test(by) ? 'An' : 'A'} ${by} got you.` : 'The drop got the better of you.'; const h = game.heir, left = game.run.home.mates; $('#heir').textContent = game.homeless ? 'You were alone, but another egg with your design is about to hatch among the rocks nearby.' : h.egg ? 'No relatives are left, but one last egg is about to hatch with your design.' : `A relative from your reef carries on the family, with a difference of its own: ${low(geneName(h.gene))}.`; $('#again').textContent = game.homeless ? 'Hatch again' : h.egg ? 'Hatch the last egg' : 'Carry on'; $('#deadcost').textContent = `You keep your DNA and lose some growth.${h.egg ? '' : left ? ` ${left} mate${left === 1 ? '' : 's'} left at the reef.` : ' That was your last relative.'}`; setMode('dead'); setTimeout(() => { if (mode === 'dead') show('dead'); }, 900); },
  bed() { sound.play('discover'); toast('A feeding bed', 'Algae grows thickly on these leaves. Others come here to eat, and hunters know it.'); },
  light() { sound.play('call'); save(); toast('Something is glowing, far away', 'Follow the soft light at the edge of the screen.'); },
  // the search for a home
  foundsite(id) { sound.play('zone'); save(); const n = game.run.found.length; toast(`You found ${SITES[id].name}`, n === 1 ? 'An old, empty reef. It could be a home. See what else is out there before you choose.' : `${n} of ${Object.keys(SITES).length} places found.`); },
  tooweak() { sound.play('no'); toast('You are too weak to settle', 'Eat until your growth bar is nearly full, then come back.'); },
  toosoon() { sound.play('no'); toast('Look further before you choose', 'Find one more place, so you know what the ocean has to offer.'); },
  rooting() { sound.play('grow'); toast('Your coral is taking root', 'Stay close, and stay alive.', 'now'); }, waking() { sound.play('tend'); },
  uprooted() { sound.play('no'); toast('Your coral did not take root', 'You were away for too long. Come back and try again.'); },
  challenge({ name, n }) { sound.play('horn'); toast('Something else wants this place', n > 1 ? `${n} ${name}s are coming. Hold on!` : `A ${name} is coming. Hold on!`, 'now'); },
  // giant hunters, and hiding from them
  roamer(c) { sound.play('growl', heard(c)); if (!game.run.warned) { game.run.warned = true; toast('Something huge is coming', 'Hide among rocks, or keep still in the weeds.', 'now'); } },
  wary(c) { sound.play('tend'); }, noticed(c) { sound.play('growl', heard(c)); stir(.5); if (!game.run.chased) { game.run.chased = true; toast('It has seen you!', 'You cannot outswim it for long. Get between the rocks.', 'now'); } },
  lost() { if (game.homeless && mode === 'play') { sound.play('love'); if (!game.run.lostIt) { game.run.lostIt = true; toast('It has lost you', 'Wait until it swims away.', 'now'); } } }, gaveupchase() { sound.play('tend'); },
  hidden(kind) { if (game.homeless && !game.run.hid) { game.run.hid = true; toast('You are hidden', kind === 'weeds' ? 'Weeds hide you while you keep still.' : 'Nothing can see you between the rocks.', 'minor'); } },
  home() { sound.play('grow'); save(); toast(`${game.homeSite?.name || 'This reef'} is your home`, 'You struggled for this. Two cells like you are coming to join you, and DNA you spend here makes the reef grow.'); hideTip(); },
  needhome() { sound.play('discover'); if (game.homeless) { toast('Fully grown, but you have no home', game.run.found.length ? 'Settle in one of the places you found, or look for another. Then you can have young.' : 'Look for an old, empty reef. Then you can have young.'); return; } toast('Fully grown, but your home is too small', `Bring ${HOME.cost[game.run.home.level - 1]} DNA back to your reef and expand it.`); },
  surge() { sound.play('surge'); }, outgrown(s) { if (s && mode === 'play') toast(`You have outgrown the ${s.name}`, s.diet === 'meat' ? 'It was a danger to you. Now you are the bigger one.' : 'It was bigger than you. Not any more.'); },
  poor(n) { sound.play('no'); toast('Not enough DNA', `You need ${n} more to expand the reef.`); }, reef(l) { sound.play('grow'); save(); toast('Your territory has grown', `Level ${l}. It has room for ${game.room()} mates, and food for ${game.food()}.`); }, born(seen) { if (seen) sound.play('born'); }, lostmate(young) { toast(young ? 'You lost a newborn' : 'You lost a mate', 'Another will hatch at the reef before long.'); }, lostelder() { toast('Your elder has died', 'It lived a long life.'); }, grown({ gene, seen }) { if (!seen) return; sound.play('born'); toast('A newborn has grown up', `${geneName(gene)}. It can now have young and join a rally.`); }, prowl(name) { sound.play('horn'); toast('Defend your newborns!', `A ${low(name)} is coming for them.`, 'now'); }, guarded(n) { sound.play('tend'); toast('Your newborns are safe', `The hunter is beaten. ${n} DNA.`); }, drivenoff() { sound.play('tend'); toast('Your newborns are safe', 'The hunter has given up.'); }, swallow() { sound.play('bite'); }, swallowed() { sound.play('swallow'); },
  met(id) { sound.play('discover'); toast(`${RIVALS[id].name} colony`, RIVALS[id].note); save(); },
  border(id) { if (!id) return; const q = game.run.rivals[id], n = RIVALS[id].name; if (q.state === 'taken') toast('Your outpost', `You heal here, and it sends you DNA.${branchHint(id)}`); else if (q.met) toast(`${n} territory`, { hostile: 'They will attack on sight. Break the heart of the reef to take it.', wary: 'They are watching you. A gift would help.', allied: `You are welcome here, and you heal.${branchHint(id)}` }[standing(q)]); },
  heard() { sound.play('call'); toast('Your map is open', `${touch ? 'Tap the small map' : 'Press M'} to see the feeding grounds. Claim ${GROUND.finish} of them, and you are ready for the shore.`); save(); },
  metground(id) { sound.play('discover'); save(); },
  ground(id) {
    if (!id) return; const D = GROUNDS[id], q = game.run.grounds[id], who = RIVALS[q.owner]?.name; if (game.held(id)) toast(D.name, 'This ground is yours, and you heal here.'); else if (game.shared(id)) toast(D.name, `Your ally ${who} shares this ground with you.`); else if (q.state === 'free') toast(`${D.name} is free`, 'Stay a moment and your coral takes root.');
    else if (q.state === 'wild') { sound.play('horn'); toast(`${D.name}: ${D.title}`, `${D.tip} Beat it to claim this ground.`); } else if (game.run.rivals[q.owner].mood <= HOSTILE) { sound.play('horn'); toast(`${D.name}: ${who} champion`, 'Let it wear itself out, then strike. Beat it to claim this ground.'); } else toast(`${D.name}, held by ${who}`, 'Make them an ally to share it, or beat their champion to take it. They will not like that.');
  },
  worn(c) { sound.play('tend'); floating(c.x, c.y + c.r, 'Worn out!', 'weak'); },
  wonground({ id, g, keeper, minder }) { sound.play('grow'); if (game.run.mark === id) game.run.mark = null; save(); const D = GROUNDS[id], n = game.worth(id); toast(`${D.name} is yours`, `${g ? `+${g} DNA. ` : ''}It feeds ${n || 'no'} more of your family. ${D.gain}`); setTimeout(() => { if (mode === 'play') toast(minder ? `Your ${BRANCHES[minder].name} will look after it` : keeper ? 'A mate is staying to look after it' : 'Nobody is looking after it yet', keeper || minder ? 'Bring more mates and leave them here to make it safer.' : 'A mate will come when home can spare one.'); }, 4600); },
  leftmate({ id, n }) { sound.play('love'); save(); toast(`${n} mates now look after ${GROUNDS[id].name}`, n < GROUND.keepers ? 'It is harder to take from you.' : 'That is as many as can live here.'); }, lostkeeper(id) { toast(`${GROUNDS[id].name} lost a mate`, 'Another will come when home can spare one.'); },
  heldground(at) { sound.play('grow'); hideTip(); save(); toast(`Your mates held ${GROUNDS[at].name}`, 'They beat the attack without you.'); }, lostground({ id, by }) { sound.play('dead'); hideTip(); save(); toast(`${RIVALS[by].name} took ${GROUNDS[id].name}`, 'Your mates there swam home if there was room. Beat the champion to win it back.'); },
  needgrounds(have) { sound.play('discover'); toast('Fully grown, but your family is not ready', `Hold or share ${GROUND.finish} feeding grounds before you leave for the shore. You have ${have}.`); },
  seasoon(kind) { const D = SEAS[kind]; sound.play('call'); save(); toast(D.soon, `${D.name} in one minute. ${D.note}`); },
  seahere(kind) { const D = SEAS[kind], n = game.food(), m = game.run.home.mates; sound.play('zone'); save(); toast(`${D.name}`, m > Math.max(SEA.floor, n) ? `There is food for ${n}, but you have ${m} mates at home.` : 'Your family has enough food to come through this.'); },
  starving({ food }) { sound.play('horn'); toast('Your family is short of food', `There is only enough for ${food}. Win or share more ground, or some will leave.`); },
  moved({ gene, kind }) { sound.play('no'); save(); const n = game.run.home.mates; toast('A mate has left to look for food', `${geneName(gene)}. It was the least suited to the ${low(SEAS[kind].name)}. ${n} remain${n === 1 ? 's' : ''}.`); },
  seaover({ kind, lost, lived }) { sound.play('grow'); save(); toast(`You came through: ${low(SEAS[kind].name)}`, lost ? `The food is coming back, and so will your family.` : lived === 1 ? 'Everyone stayed. The sea will change again.' : 'Everyone stayed.'); },
  needseas(lived) { sound.play('discover'); toast('Fully grown, and your family has spread', `One more thing: live through ${SEA.finish - lived} more change${SEA.finish - lived === 1 ? '' : 's'} of the sea before you leave for the shore.`); },
  branched({ id, g }) { sound.play('grow'); save(); const D = BRANCHES[id]; toast(`Your ${D.name} has begun`, `Two mates have settled here. ${D.note}${g ? ` First change: ${low(stepName(g))}.` : ''}`); setTimeout(() => { if (mode === 'play' && !game.run.as) toast('You can play as your branch', `${touch ? 'Tap Play as the ' + D.name : 'Press T here'} to swap. It will change a little with each new generation.`); }, 4800); },
  swapped(as) { sound.play('grow'); save(); toast(as ? `You are now your ${BRANCHES[as].name}` : 'You are your main line again', as ? 'Young you have now shape this branch. Swap back here or at home.' : abilities()); },
  warned(id) { sound.play('horn'); toast(`${RIVALS[id].name} did not like that`, 'Hurt them again and they will turn hostile.'); }, angered(id) { sound.play('horn'); toast(`${RIVALS[id].name} is now hostile`, 'They will attack on sight and may raid your reef.'); }, shielded() { warn('Guards protect the heart. Beat them first.'); },
  gaveup({ id, owner }) { sound.play('discover'); save(); const seen = game.run.grounds[id].met || game.run.heard; if (seen) toast(`${RIVALS[owner].name} has left ${GROUNDS[id].name}`, 'There was too little food. Swim there to claim it.'); },
  learned({ id, how }) { save(); setTimeout(() => { if (mode === 'play') { sound.play('horn'); toast(`${RIVALS[id].name} has learned from you`, `They now have ${LESSONS[how].text}.`.replace('have to', 'know how to')); } }, 9000); },
  canshape() { toast('Shape your reef', `${touch ? 'Tap Shape reef' : 'Press B'} at home to move the coral, build and decorate. Two gifts are waiting for you.`); }, putaway(n) { setTimeout(() => { if (mode === 'play') toast(n === 1 ? 'One thing no longer fits' : `${n} things no longer fit`, 'Nothing is lost. Shape your reef to place it again.'); }, 4600); }, stung(c) { sound.play('pop', heard(c)); },
  gift({ id, ally, kind }) { sound.play(ally ? 'grow' : 'gift'); save(); toast(ally ? `${RIVALS[id].name} is now your ally` : `${RIVALS[id].name} likes that`, ally ? 'They will send help when your reef is raided.' : kind ? 'They are going hungry, so it meant twice as much.' : 'Keep it up and they will become allies.'); }, favour(id) { sound.play('gift'); toast(`${RIVALS[id].name} is grateful`, 'You beat a hunter in their territory.'); },
  captured({ id, g }) { sound.play('grow'); save(); toast(`You captured the ${RIVALS[id].name} reef`, `+${g} DNA. It is now your outpost, with room for 2 more mates. Its feeding grounds are free to claim.`); }, united() { setTimeout(() => { sound.play('grow'); toast('The drop is united', 'Every colony is yours or your ally. +200 DNA'); }, 4500); },
  rally(on) { sound.play(on ? 'horn' : 'click'); toast(on ? 'Your mates are following you' : 'Your mates are heading home', on ? 'They fight what you fight. Your reef is less protected.' : 'They will guard the reef.'); },
  raid({ id, at }) { sound.play('horn'); tip(at === 'home' ? `${RIVALS[id].name} raiders are coming for your reef. Get home!` : `${RIVALS[id].name} raiders are heading for ${GROUNDS[at].name}. Follow the red arrow to help.`); }, raidhere({ id, at }) { sound.play('horn'); hideTip(); toast(`${RIVALS[id].name} is attacking`, at === 'home' ? 'Defend the heart of your reef.' : `Defend the heart of ${GROUNDS[at].name}.`, 'now'); },
  repelled(g) { sound.play('grow'); hideTip(); save(); toast('Raid beaten', `+${g} DNA`); if (game.run.ready) events.ready(); }, retreat() { hideTip(); toast('The raiders gave up', 'You are safe for now.'); }, heldoff() { hideTip(); toast('Your mates beat the raid without you', 'One of them was lost.'); },
  sacked({ id, lost, drop }) { sound.play('dead'); hideTip(); save(); toast('Your reef was raided', `${id ? RIVALS[id].name : 'They'} took ${lost} DNA${drop ? ', and the reef shrank a level' : ''}.`); },
  ready() { sound.play('grow'); tip(`Fully grown. Swim up to a mate you like and ${touch ? 'tap Call mate' : 'press F'}.`); save(); },
  brood() { sound.play('tend'); bump('#growth'); toast('You can have young', `Swim up to a mate you like and ${touch ? 'tap Call mate' : 'press F'}. Each one has something different to pass on.`); save(); }, notyet() { sound.play('no'); toast('Too soon for young', 'You can have young at half growth, and again when fully grown.'); },
  rock() { if (!game.run.rocked) { game.run.rocked = true; toast('A meteor fragment fell nearby', 'Follow the yellow arrow and ram it to crack it open.'); } },
  zone(z) { sound.play('zone'); toast(z.name, z.fresh ? `${z.note} +15 DNA` : z.note); bump('#map'); save(); },
  visitor(name) { sound.play('tend'); toast(`${/^[AEIOU]/.test(name) ? 'An' : 'A'} ${name} is coming into your home`, 'Drive it off, or keep clear until it goes.'); },
  event(kind) { toast({ bloom: 'Algae bloom', fall: 'Something big has died', herd: 'A herd is passing' }[kind], { bloom: 'A cloud of food has opened up nearby.', fall: 'Meat is scattered nearby.', herd: 'Follow them, or watch who does.' }[kind]); },
  poison() { warn('Poisoned water! Get out.'); }, leech() { warn('A leech has latched on. Dash to shake it off.'); }, tend() { sound.play('tend'); }, buzz() { sound.play('zap'); },
  latched() { sound.play('bite', { near: .8, size: 1 }); if (!game.run.gripTip) { game.run.gripTip = true; toast('You have latched on', 'Pull away or dash to tear a piece off.'); } }, torn(o) { sound.play('crack'); sound.play('bite', heard(o)); stir(.45); }, gripped() { sound.play('ouch'); warn('It has hold of you! Dash to break free.'); }, freed() { sound.play('dash'); },
  bump() { sound.play('bump'); }, crack() { sound.play('crack'); }, block() { sound.play('block'); },
  clash(c) { stir(.25); // tell the player why a hit did or did not count
    const t = { spikes: 'Clash!', pricked: c.mine ? 'Spikes!' : '', shell: c.mine ? 'Shell' : 'Blocked', cracked: c.mine ? 'Shell cracked!' : 'Your shell cracked!', weak: 'Weak spot!' }[c.kind]; if (c.kind !== 'weak') sound.play(c.kind === 'cracked' ? 'crack' : 'block', heard(c)); if (t) floating(c.x, c.y, t, c.kind);
    if (c.mine && c.kind !== 'weak' && c.kind !== 'cracked' && !game.run.armourTip) { game.run.armourTip = true; toast('That side is protected', 'Swim round and hit the pink glowing weak spot.'); }
  },
  spotted({ name, x, y }) { sound.play('tend'); floating(x, y, '!', 'cracked'); toast('Your scout has seen something', `${/^[AEIOU]/.test(name) ? 'An' : 'A'} ${name} is nearby.`); },
  stolen(n) { sound.play('no'); bump('#dna'); toast(`A Snatcher took ${n} DNA`, 'Catch it before it gets away to win back double.', 'now'); }, gotback(n) { sound.play('gift'); toast('Got it back', `+${n} DNA`); }, zap() { sound.play('zap'); }, toxin() { sound.play('toxin'); }, plume() { sound.play('tend'); }, quills() { sound.play('place'); }, decoy() { sound.play('pop'); toast('Your false head snapped off', 'Get away while they are busy with it.', 'now'); }, love() { sound.play('love'); },
  part({ key, fresh }) { sound.play('part'); save(); toast(fresh ? `New part: ${PARTS[key].name}` : '+15 DNA', fresh ? `${PARTS[key].text} You can add it when you next have young.` : 'You already had that part.'); },
  birth(gene) { save(); hideTip(); makeClutch(game.run, gene); save(); nursery(); },
  called() { sound.play('call'); anthemReady(); save(); toast(...ENDING.call); },
  win() { save(); hideTip(); const R = game.run; found.done.unshift({ diet: R.diet, cell: JSON.parse(JSON.stringify(R.cell)), note: `${span(R.time)}, ${R.seen.length} species found` }); found.done.length = Math.min(24, found.done.length); store.set(GAL, found); anthemReady(); anthem.on = anthem.over = false; anthemT = 0; sound.play('wave'); finaleT = 0; finaleI = -1; setMode('finale'); $('#hud').classList.remove('on'); $('#lines').hidden = false; $('#lines p').textContent = ''; },
};
const branchHint = id => game.settledAt(id) ? ` Your ${BRANCHES[id].name} lives here.` : game.canBranch() ? ` ${touch ? 'Tap Settle a branch' : 'Press G'} to start a branch of your family here.` : game.mayBranch(id) ? ' With three grown mates at home you can settle a branch here.' : '';
Object.assign(events, goliathEvents({ sound, toast: (...a) => toast(...a), save, stir: n => stir(n), game: () => game, touch: matchMedia('(pointer: coarse)').matches }));
const game = new Game(world, (n, d) => events[n]?.(d));

const editor = new Editor(world, sound), gallery = new Gallery(world, sound), shaper = new Shaper(world, sound);
const birth = new Birth(world, sound); birth.changed = save;
// choosing one of the three young, then shaping it in the creator
function nursery() {
  $('#toast').classList.remove('on'); mode = 'birth'; birth.start(game.run, pick => {
    const R = game.run; if (!pick) { save(); resume(); if (R.ready) events.ready(); return; }
    const g = R.clutch[pick], young = { ...R, cell: youngFrom(R, g), unlocked: g.k === 'new' && !R.unlocked.includes(g.t) ? [...R.unlocked, g.t] : R.unlocked }, gen = lineage(R).gen + 1; setMode('edit', 'editor');
    editor.start(young, ok => {
      if (!ok) { nursery(); return; } R.dna = young.dna; game.calm = !settings.shake; const up = game.hatch(pick, young.cell); sound.play('grow'); save(); resume(); toast(up ? `You are now a ${STAGE_NAME[game.stage]}` : `Generation ${gen} has hatched`, news(game.settledTraits) || (up ? 'Cells that scared you may now be prey.' : grew(game.adapted) || abilities())); if (R.ready) events.ready();
    }, { title: R.ready ? `Generation ${gen}, becoming a ${STAGE_NAME[R.stage + 1]}` : `Generation ${gen}`, slots: slotsNow(R), cancel: 'Back to the three' });
  }); setMode('birth', 'birth');
}
// colours and patterns are free to change at the reef
function recolour() { if (mode !== 'play' || !game.atHome || !game.player || game.mate?.dance || game.raid?.here) return; save(); const copy = { ...game.run }; setMode('edit', 'editor'); editor.start(copy, ok => { if (ok) { game.recolour(copy.cell); sound.play('grow'); save(); } resume(); }, { title: 'New look', ok: 'Keep this look', colour: true }); }
// shaping the home reef: coral, buildings, decorations and colours
// the pointer is forgotten afterwards, so the cell stays home instead of swimming after the Done button
function shapeReef() {
  if (mode !== 'play' || !game.canShape()) return; if (game.threats().length) { toast('Not while something is hunting you', 'Get away from it first.'); return; }
  save(); hideTip(); $('#toast').classList.remove('on'); game.run.shapeTip = true; setMode('shape', 'shape'); shaper.start(game, changed => { ptr = null; game.landClear(); if (changed) { sound.play('grow'); const h = game.homePos(); world.addRing(h.x, h.y, game.homeR(), '#ffd0c0', 1.1); } save(); resume(); });
}
const span = t => { const m = Math.max(1, Math.round(t / 60)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} minute${m === 1 ? '' : 's'}`; };
const openGallery = () => { back = mode; remember(game.run); const R = game.run || loadSave(); gallery.open({ seen: [...found.seen, ...(R?.seen || [])], done: found.done, run: R, named: save }); show('gallery'); }, closeGallery = () => { gallery.close(); show(back === 'pause' ? 'pause' : 'menu'); };
// the ending: a few lines while your cell drifts into the light, then the story of the run
// the music for the shore is written out in score.js. It holds back the usual music until it has finished, and lands its big moment as the lines end
let anthem = null, anthemT = 0;
const anthemReady = () => { anthem ||= new Score(sound, 1, SHORE_MUSIC); anthem.prepare(); };
function playAnthem(dt) {
  if (!anthem || (mode !== 'finale' && mode !== 'win')) { if (anthem?.on) { anthem.stop(1.5); anthem.on = false; sound.next = 0; } return; } if (anthem.over) return;
  if (!anthem.on) { if (!anthem.bank?.size) { anthemT += dt; return; } anthem.on = true; }   // with no recordings, the usual shore music plays
  sound.next = Infinity; const was = anthemT; anthemT += dt; anthem.between(was, anthemT); if (anthemT > SHORE_END) { anthem.over = true; anthem.on = false; sound.next = 0; }
}
let finaleT = 0, finaleI = -1; const LINE = 4.6;
function finale(dt) {
  finaleT += dt; const i = Math.floor((finaleT - 1.2) / LINE), P = game.player, s = game.shorePos(), e = $('#lines p'); if (i !== finaleI) { finaleI = i; e.classList.remove('on'); if (i >= ENDING.lines.length) return epilogue(); if (i > 0) sound.play('wave'); setTimeout(() => { if (mode === 'finale') { e.textContent = ENDING.lines[Math.max(0, i)] || ''; e.classList.add('on'); } }, i > 0 ? 450 : 0); }
  const dx = s.x - P.x + Math.sin(finaleT * .5) * P.r * 3, dy = s.y + game.ref * 3 - P.y, d = Math.hypot(dx, dy) || 1, k = Math.min(.45, d / (P.r * 6)); game.input.x = dx / d * k; game.input.y = dy / d * k; game.run.hunger = 100;
}
function epilogue() {
  if (mode !== 'finale') return; if (anthem && anthemT < ARRIVE - .3) { anthem.stop(.4); anthemT = ARRIVE - .05; }   /* skipped: go straight to the big moment */ $('#lines').hidden = true; const R = game.run, q = Object.values(R.rivals), a = q.filter(v => v.state !== 'taken' && standing(v) === 'allied').length, c = q.filter(v => v.state === 'taken').length;
  $('#wintitle').textContent = ENDING.title; $('#wintext').textContent = ENDING.text; gallery.jobs = []; $('#winline').replaceChildren(...gallery.line(R.tree));
  $('#winstats').replaceChildren(...[[span(R.time), 'in the water'], [R.eaten, 'meals'], [R.kills, 'cells beaten'], [`${R.seen.length} of ${Object.keys(SPECIES).length}`, 'species found'], [a, a === 1 ? 'ally' : 'allies'], [c, c === 1 ? 'reef captured' : 'reefs captured']].map(([n, t]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = n; d.append(b, t); return d; }));
  setMode('win', 'win');
}
const leaveEnding = () => { gallery.close(); game.endFinale(); save(); };
const low = s => s[0].toLowerCase() + s.slice(1), listed = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
// said when parts have been in the family long enough to stay
const news = l => l?.length ? `Now ${l.length > 1 ? 'family traits' : 'a family trait'}: ${low(listed(l))}. Every mate will have ${l.length > 1 ? 'them' : 'it'}.` : '';
const grew = l => l?.length ? `Your ${BRANCHES[l[0].id].name} has changed too: ${low(stepName(l[0].g))}.` : '';
const abilities = () => { const DOES = { toxin: 'releases poison', zap: 'sends out a shock', plume: 'releases your scent' }, l = abilityKeys(game.run.cell).map((t, i) => t && `${'EQ'[i]} ${DOES[t]}.`); if (game.player?.skirt) l.push(touch ? 'Tap Hold to swim without turning.' : 'Hold X to swim without turning.'); return l.filter(Boolean).join(' ') || 'Good luck out there.'; };
const ability = i => { const t = abilityKeys(game.run.cell)[i]; if (t) game.input[t] = true; };   // 0 is E, 1 is Q
function callMate() { if (mode === 'play' && game.callMate()) { sound.play('love'); tip('A mate is on the way. Swim to the pink arrow.'); } }
function useReef() { if (game.homeless) game.settle(); else if (game.canLeave()) game.leaveMate(); else if (game.canBranch()) game.settleBranch(); else if (game.inside) game.gift(); else game.growReef(); }
const tip = t => { $('#tip').textContent = t; $('#tip').classList.add('on'); }, hideTip = () => $('#tip').classList.remove('on');
let warnT; function warn(t) { const e = $('#warnbar'); e.textContent = t; e.classList.add('on'); clearTimeout(warnT); warnT = setTimeout(() => e.classList.remove('on'), 500); }
// Messages wait their turn, so one that tells you what to do is never wiped out by the next. News about a species is only shown when nothing else is ('minor'), and danger is shown at once ('now')
let toastT, toastAt = -1e9; const waiting = [];
function toast(a, b, when) {
  let busy = performance.now() - toastAt < 2600; if (busy && when === 'minor') return;
  if (busy && when === 'now') { if (shown[2] !== 'now') waiting.unshift(shown.slice(0, 2)); busy = false; } if (busy) { if (waiting.length < 4 && !waiting.some(w => w[0] === a)) waiting.push([a, b]); return; }
  toastAt = performance.now(); clearTimeout(nextT); nextT = setTimeout(nextToast, 2650); shown = [a, b, when]; showToast(a, b);
}
let nextT, shown; function nextToast() { const w = waiting.shift(); if (w && mode !== 'menu') toast(...w); }
function showToast(a, b) { const e = $('#toast'); e.replaceChildren(Object.assign(document.createElement('strong'), { textContent: a }), Object.assign(document.createElement('span'), { textContent: b })); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }
const touch = matchMedia('(pointer: coarse)').matches; let hintAt = -1, hintT;
function hint(i) {
  hintAt = i; clearTimeout(hintT); const food = game.run?.diet === 'meat' ? 'red meat, or bite smaller cells with your jaws' : 'green algae';
  const text = [touch ? 'Drag anywhere to swim.' : 'Move the mouse to swim, or use WASD. Scroll to zoom.', `Swim into ${food}.`, touch ? 'Tap Dash to escape or ram.' : 'Click or press Space to dash. It escapes danger and rams other cells.', game.homeless ? 'Hide between rocks when something big comes. Weeds hide you too, if you keep still.' : 'This coral reef is home. Spend DNA here to expand it. Avoid bigger cells with jaws.'][i];
  $('#hint').textContent = text || ''; $('#hint').classList.toggle('on', !!text); if (i === 0) hintT = setTimeout(() => hint(1), 4500); if (i === 3) hintT = setTimeout(() => { hint(9); if (game.run) game.run.taught = true; }, 6500);
}
function bump(s) { const e = $(s); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }

/* ---------- HUD ---------- */
// the line that says what comes next (see goals.js). Working it out a few times a second is enough
const KEYS = touch ? { map: 'Tap the small map', mate: 'tap Call mate', reef: 'Tap Expand reef' } : { map: 'Press M', mate: 'press F', reef: 'Press G' };
let next = null, nextAt = 0;
function showGoal(force) {
  if (!force && Math.abs(game.time - nextAt) < .15) return; nextAt = game.time; next = settings.goals ? nextGoal(game, KEYS, next?.at) : null; const e = $('#goal'); e.hidden = !next; if (!next) return;
  const was = e.dataset.say, text = [next.say, next.how, next.rest || ''], id = text.join('|'); if (e.dataset.id === id) return; e.dataset.id = id; e.dataset.say = next.say;
  e.replaceChildren(...['strong', 'span', 'small'].flatMap((t, i) => text[i] ? [Object.assign(document.createElement(t), { textContent: text[i] })] : [])); if (was && was !== next.say) bump('#goal');
}
// the whole journey as a list, for the pause screen
const steps = () => journey(game).map(({ what, how, done }) => { const e = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); e.classList.toggle('done', done); b.textContent = what; s.textContent = done ? 'Done' : how; e.append(b, s); return e; });
for (const id in SITES) { const [x, y] = SITES[id].at, d = Math.hypot(x, y), k = 42 * (1 - Math.exp(-d / 110)) / d, e = document.createElementNS('http://www.w3.org/2000/svg', 'g'), h = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.id = 'm-' + id; e.classList.add('reef', 'site'); e.setAttribute('transform', `translate(${50 + x * k} ${50 - y * k})`); h.setAttribute('d', 'M-6 1 0-6 6 1V6H-6z'); h.style.setProperty('--c', SITES[id].line); e.append(h); $('#here').before(e); }
const pips = $('#pips'); STAGE_NEED.forEach(() => pips.append(document.createElement('i')));
const arrows = Array.from({ length: 8 }, (_, i) => { const e = document.createElement('div'); e.className = 'arrow' + (i === 7 ? ' mark' : i === 4 ? ' gold' : i === 5 ? ' pink' : i === 6 ? ' home' : ''); e.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M34 20 12 6q6 14 0 28z"/></svg>'; $('#marks').append(e); return e; });
const bars = Array.from({ length: 8 }, () => { const e = document.createElement('div'); e.className = 'hp'; e.append(document.createElement('i')); $('#marks').append(e); return e; });
const tags = Array.from({ length: 3 }, () => { const e = document.createElement('div'); e.className = 'gene'; $('#marks').append(e); return e; });
const notes = Array.from({ length: 2 }, (_, i) => { const e = document.createElement('div'); e.className = 'gene ' + (i ? 'danger' : 'elder'); e.textContent = i ? 'After your newborns' : 'Elder'; $('#marks').append(e); return e; });
// the first time you meet a kind of cell, a label says what it means to you
const labels = Array.from({ length: 3 }, () => { const e = document.createElement('div'); e.className = 'gene'; $('#marks').append(e); return e; }), met = [];
function meet(s) {
  const key = Object.keys(SPECIES).find(k => SPECIES[k] === s), P = game.player, c = game.cells.filter(c => c.key === key).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (!c) return;
  const hunts = c.diet === 'meat' && c.power && c.r > P.r * (c.brave ? .4 : .8), food = P.meat && c.r < P.r * 1.05, says = hunts ? 'hunts you' : c.behave === 'leech' ? 'drains you' : c.behave === 'thief' ? 'steals DNA' : c.behave === 'tend' ? 'heals you' : c.spikes ? 'hurts to touch' : food ? 'you can eat it' : 'harmless';
  met.push({ c, text: `${s.name}: ${says}`, danger: hunts || says === 'drains you' || says === 'hurts to touch', until: game.time + 5 }); if (met.length > labels.length) met.shift();
}
const eye = document.createElement('div'); eye.className = 'gene eye'; $('#marks').append(eye); const veil = document.createElement('div'); veil.className = 'gene veil'; veil.textContent = 'Hidden'; $('#marks').append(veil);
const ripples = Array.from({ length: 6 }, () => { const e = document.createElement('div'); e.className = 'ripple'; e.innerHTML = '<i></i><i></i>'; $('#marks').append(e); return e; });   // what Ripple whiskers feel
let hudT = 0; for (const id in { ...RIVALS, ...GROUNDS }) { const D = RIVALS[id] || GROUNDS[id], [x, y] = D.at, d = Math.hypot(x, y), k = 42 * (1 - Math.exp(-d / 110)) / d, e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.id = 'm-' + id; e.classList.add('reef'); if (GROUNDS[id]) e.classList.add('ground'); e.setAttribute('transform', `translate(${50 + x * k} ${50 - y * k})`); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', GROUNDS[id] ? 5 : 7); c.style.setProperty('--c', D.line); e.append(c); $('#here').before(e); }
function hud(force) {
  const R = game.run, P = game.player; if (!R) return;
  const Q0 = game.inside && R.rivals[game.inside]; let n = 0; for (const c of game.cells) if (!c.player && !c.guard && c.wound > 0 && n < bars.length && mode === 'play') { const p = world.toScreen(c.x, c.y + c.r * 1.35), b = bars[n++]; b.style.transform = `translate(${p.x}px,${p.y}px)`; b.style.opacity = 1; b.firstChild.style.transform = `scaleX(${Math.max(0, c.hp / c.max)})`; } if (mode === 'play') { const hearts = []; if (game.claim > 0 && game.homeless) hearts.push([game.homePos(), game.claim * 100]); if (game.raid?.here) hearts.push([game.raidPlace().p, game.raid.at === 'home' ? R.home.hp : R.grounds[game.raid.at].hold]); if (game.ground && R.grounds[game.ground].claim > 0) hearts.push([game.reefPos(game.ground), R.grounds[game.ground].claim * 100]); if (Q0 && Q0.hp < 99 && Q0.state === 'rival') hearts.push([game.reefPos(game.inside), Q0.hp]); const boss = game.ground && !game.held(game.ground) && game.cells.find(c => c.guard); if (boss) hearts.push([{ x: boss.x, y: boss.y + boss.r * .6 }, boss.hp / boss.max * 100]); for (const [h, v] of hearts) if (n < bars.length) { const p = world.toScreen(h.x, h.y + game.ref * 1.9), b = bars[n++]; b.style.transform = `translate(${p.x}px,${p.y}px) scale(1.9)`; b.style.opacity = 1; b.firstChild.style.transform = `scaleX(${Math.max(0, v / 100)})`; } } for (; n < bars.length; n++) bars[n].style.opacity = 0;
  const T = mode === 'play' ? game.threats().slice(0, 4) : []; if (mode === 'play') { T[4] = R.called && !R.won ? game.shorePos() : game.orbs[0] || game.rocks[0]; T[5] = game.mate && !game.mate.leave ? game.mate : null; const way = game.guide(); T[6] = game.atHome ? null : !game.homeless ? game.homePos() : way && way !== game.prospect ? game.sitePos(way) : null; arrows[6].classList.toggle('light', game.homeless && way === R.lit); const goal = game.raid && game.raid.at !== 'home' ? game.raid.at : R.mark || next?.to; T[7] = !goal || goal === 'home' ? null : game.reefPos(goal); arrows[7].classList.toggle('under', !!game.raid && game.raid.at === goal); } arrows.forEach((e, i) => { const c = T[i]; e.style.opacity = 0; if (!c) return; const p = world.toScreen(c.x, c.y), m = 34, w = innerWidth, h = innerHeight; if (p.x > 0 && p.x < w && p.y > 0 && p.y < h) return; const a = Math.atan2(p.y - h / 2, p.x - w / 2), k = Math.min((w / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (h / 2 - m) / Math.abs(Math.sin(a) || 1e-6)); e.style.transform = `translate(${w / 2 + Math.cos(a) * k - 20}px,${h / 2 + Math.sin(a) * k - 20}px) rotate(${a}rad)`; e.style.opacity = 1; });
  const F = mode === 'play' ? felt(game) : []; ripples.forEach((e, i) => { const c = F[i]; e.style.opacity = c ? .35 + .65 * c.near : 0; if (!c) return; const p = world.toScreen(c.x, c.y), w = innerWidth, h = innerHeight, a = Math.atan2(p.y - h / 2, p.x - w / 2), k = Math.min((w / 2 - 12) / Math.abs(Math.cos(a) || 1e-6), (h / 2 - 12) / Math.abs(Math.sin(a) || 1e-6)); e.classList.toggle('danger', c.danger); e.style.transform = `translate(${w / 2 + Math.cos(a) * k}px,${h / 2 + Math.sin(a) * k}px) scale(${.7 + .6 * c.near})`; });
  // when you can have young, nearby mates show what they would pass on
  const S = mode === 'play' && game.due && !game.mate ? game.suitors().slice(0, 3) : []; tags.forEach((e, i) => { const c = S[i]; e.style.opacity = c ? 1 : 0; if (!c) return; const p = world.toScreen(c.x, c.y - c.r * 1.5); e.textContent = geneName(c.gene); e.classList.toggle('near', i === 0); e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,0)`; });
  // your old self, and a hunter that is after the newborns
  notes.forEach((e, i) => { const c = mode === 'play' && P ? game.cells.find(c => i ? c.prowl : c.elder && Math.hypot(c.x - P.x, c.y - P.y) < P.r * 7) : null; e.style.opacity = c ? 1 : 0; if (!c) return; const p = world.toScreen(c.x, c.y - c.r * 1.5); e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,0)`; });
  while (met[0] && (met[0].until < game.time || met[0].until > game.time + 6)) met.shift(); labels.forEach((e, i) => { const m = mode === 'play' && P ? met[i] : null, c = m?.c; e.style.opacity = c && game.cells.includes(c) ? 1 : 0; if (!c) return; const p = world.toScreen(c.x, c.y - c.r * 1.4); e.textContent = m.text; e.classList.toggle('danger', m.danger); e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,0)`; });
  // what a giant hunter knows about you, and whether you are hidden
  { const c = mode === 'play' && P && game.roamer, sees = c && c.ai.state === 'hunt' && c.ai.target === P, q = c && (sees ? 1 : c.roam.wary); eye.style.opacity = c && (sees || q > .1) ? 1 : 0; if (c) { const p = world.toScreen(c.x, c.y + c.r * 1.25), m = 40, x = Math.max(m, Math.min(innerWidth - m, p.x)), y = Math.max(m + 150, Math.min(innerHeight - m, p.y)); eye.textContent = sees ? '!' : '?'; eye.classList.toggle('danger', sees); eye.style.setProperty('--v', q); eye.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
    veil.style.opacity = mode === 'play' && P && game.hidden >= 1 && (game.homeless || game.threats().length) ? 1 : 0; if (P) { const p = world.toScreen(P.x, P.y - P.r * 1.7); veil.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,0)`; } }
  drawGoliath(game, world, mode === 'play');
  if (!force && (hudT = (hudT + 1) % 4)) return;
  const set = (id, v) => { const e = $(id); e.style.setProperty('--v', v); e.classList.toggle('low', v < .3); e.setAttribute('aria-valuenow', Math.round(v * 100)); };
  set('#health', P ? Math.max(0, P.hp / P.max) : 0); set('#hunger', R.hunger / 100); set('#energy', R.energy / 100); $('#dna b').textContent = R.dna;
  $('#stage').firstChild.data = R.won ? 'Giant of the drop' : STAGE_NAME[R.stage]; $('#gen').textContent = `Generation ${lineage(R).gen}`; [...pips.children].forEach((e, i) => { e.style.setProperty('--v', i < R.stage ? 1 : i > R.stage ? 0 : Math.min(1, R.growth / STAGE_NEED[i])); e.classList.toggle('now', i === R.stage); });
  const H = R.home, cost = HOME.cost[H.level - 1]; for (const id in SITES) { const e = $('#m-' + id); e.classList.toggle('met', !H.level ? !!R.found?.includes(id) : H.site === id); e.classList.toggle('mine', !!H.level); }
  const wants = [...(game.travelled ? [] : ['Find one more place before you choose.']), ...(game.strong ? [] : ['Eat until your growth bar is nearly full, to be strong enough to settle.'])], sign = game.prospect + wants.length + game.strong, D0 = game.homeless && game.prospect && !game.rooting ? SITES[game.prospect] : null, card = $('#site'); card.hidden = !D0; if (D0 && card.dataset.id !== sign) { card.dataset.id = sign; card.replaceChildren(...[['strong', D0.name], ['span', D0.good, 'good'], ['span', D0.bad, 'bad'], ...wants.map(w => ['em', w])].map(([t, x, c]) => Object.assign(document.createElement(t), { textContent: x, className: c || '' }))); }
  showGoal(force);
  $('#home').textContent = !H.level ? 'No home yet' : `Reef level ${H.level}, ${H.mates} mate${H.mates === 1 ? '' : 's'}`; const Q = game.inside && R.rivals[game.inside], gift = Q && !['yours', 'allied'].includes(standing(Q)) ? giftCost(Q.level) : 0, price = gift || (game.atHome && cost) || 0, leave = game.canLeave(), branch = !leave && game.canBranch(); $('#reefbtn').hidden = !price && !leave && !branch; if (branch) $('#reefbtn span').textContent = 'Settle a branch here'; if (price) $('#reefbtn span').textContent = gift ? `Offer gift, ${gift} DNA` : `Expand reef, ${cost} DNA`; if (leave) $('#reefbtn span').textContent = 'Leave a mate here'; if (game.canSettle()) { $('#reefbtn').hidden = false; $('#reefbtn span').textContent = 'Make this home'; } $('#reefbtn').classList.toggle('ready', leave || branch || game.canSettle() || (!!price && R.dna >= price)); $('#mapkey').hidden = !R.heard || touch;
  const to = game.swapTo(); $('#swapbtn').hidden = !to; if (to) $('#swapbtn span').textContent = to === 'main' ? 'Back to your main line' : `Play as the ${BRANCHES[to].name}`;
  $('#rallybtn').hidden = !(game.follow || (game.atHome && H.mates > 0)); $('#rallybtn span').textContent = game.follow ? 'Send mates home' : 'Rally mates';
  const G = R.geo, dot = (e, x, y) => { const d = Math.hypot(x, y), k = 42 * (1 - Math.exp(-d / 110)) / (d || 1); e.setAttribute('transform', `translate(${50 + x * k} ${50 - y * k})`); }; dot($('#here'), G.x, G.y); dot($('#m-shore'), ...SHORE.at); $('#m-shore').classList.toggle('met', !!(R.called || R.won)); for (const id in RIVALS) { const e = $('#m-' + id), q = R.rivals[id]; e.classList.toggle('met', q.met); e.dataset.s = standing(q); } for (const id in GROUNDS) { const e = $('#m-' + id), q = R.grounds?.[id]; e.classList.toggle('met', !!q && (q.met || !!R.heard)); e.dataset.s = game.held(id) ? 'yours' : game.shared(id) ? 'allied' : 'wild'; e.classList.toggle('under', game.raid?.at === id); } for (const z in ZONES) { const e = $('#z-' + z); e.classList.toggle('known', R.zones.includes(z)); e.classList.toggle('now', game.zone === z); } $('#place').textContent = Q ? (Q.state === 'taken' ? 'Your outpost' : `${RIVALS[game.inside].name}, ${standing(Q)}`) : game.ground ? `${GROUNDS[game.ground].name}, ${game.held(game.ground) ? 'yours' : game.shared(game.ground) ? 'shared' : R.grounds[game.ground].state === 'free' ? 'free' : 'guarded'}` : game.site ? game.site.name : ZONES[game.zone].name;
  const q = R.sea, D = SEAS[game.seaSoon], sb = $('#sea'); sb.hidden = !D; if (D) { const s = Math.max(0, Math.ceil(q.t)), clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, txt = q.phase === 'on' ? `${D.name}, ${clock} left` : `${D.name} in ${clock}`; if (sb.textContent !== txt) sb.textContent = txt; sb.dataset.phase = q.phase; }
  $('#info').textContent = P ? `${P.plant && P.meat ? 'Eats algae and meat' : P.meat ? 'Meat eater' : 'Algae eater'}` : ''; $('#matebtn').hidden = !game.due || (!!game.mate && !game.mate.leave); $('#lookbtn').hidden = !game.atHome || !!game.raid?.here; $('#shapebtn').hidden = !game.canShape(); const K = P ? abilityKeys(R.cell) : []; ['#ebtn', '#qbtn'].forEach((id, i) => { const b = $(id); b.hidden = !K[i]; if (K[i]) b.firstChild.textContent = ABILITIES[K[i]]; }); $('#holdbtn').hidden = !P?.skirt; $('#holdbtn').setAttribute('aria-pressed', !!game.input.hold);
}

/* ---------- input ---------- */
// Whichever you used last steers. Once keys are in use, the mouse has to be moved on purpose, with no key held, to take over again.
const held = new Set(); let ptr = null, useKeys = false, keysAt = 0, drag0 = null;
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (e.target.id === 'line' && e.code !== 'Escape') return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'intro') intro.skip(); else if (mode === 'finale') epilogue(); else if (mode === 'shape') shaper.finish(true); else if (mode === 'map') resume(); else if (!$('#settings').hidden) closeSettings(); else if (!$('#gallery').hidden) closeGallery(); else if (mode === 'pause') resume(); return; }
  if (e.code === 'KeyM' && !e.repeat) { if (mode === 'map') resume(); else openMap(); return; }
  if (mode !== 'play') return; sound.unlock(); if (MOVE[e.code]) { held.add(e.code); useKeys = true; keysAt = performance.now(); drag0 = null; e.preventDefault(); } if (e.code === 'Space' || e.code === 'ShiftLeft') { e.preventDefault(); if (!e.repeat) game.input.dash = true; }
  if (!e.repeat) { if (e.code === 'KeyF') callMate(); if (e.code === 'KeyG') useReef(); if (e.code === 'KeyC') recolour(); if (e.code === 'KeyB') shapeReef(); if (e.code === 'KeyT') game.swap(); if (e.code === 'KeyR') game.rally(); if (e.code === 'KeyE') ability(0); if (e.code === 'KeyQ') ability(1); if (e.code === 'KeyX') hold('key', true); }
});
// a Ripple skirt lets you swim without turning while X, the right mouse button or the left trigger is held, or after tapping Hold
const holds = {}; const hold = (who, v) => { holds[who] = v; game.input.hold = Object.values(holds).some(Boolean); };
addEventListener('keyup', e => { if (e.code === 'KeyX') hold('key', false); if (held.delete(e.code)) keysAt = performance.now(); }); addEventListener('blur', () => { held.clear(); hold('key', false); hold('mouse', false); pause(); });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) hold('mouse', false); });
const cv = $('#view');
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && ptr && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) < 1) return; if (e.pointerType !== 'mouse' && !ptr) return; const at = { x: e.clientX, y: e.clientY };
  if (e.pointerType === 'mouse' && useKeys) { if (settings.steer === 'keys' || held.size || performance.now() - keysAt < 700) { drag0 = null; ptr = at; return; } drag0 = drag0 && performance.now() - drag0.t < 600 ? drag0 : { ...at, t: performance.now() }; if (Math.hypot(at.x - drag0.x, at.y - drag0.y) < 90) { ptr = at; return; } useKeys = false; drag0 = null; }
  ptr = at; });
cv.addEventListener('pointerdown', e => { sound.unlock(); if (mode !== 'play') return; ptr = { x: e.clientX, y: e.clientY }; if (e.pointerType !== 'mouse') useKeys = false; if (e.pointerType === 'mouse') { if (e.button === 2 && game.player?.skirt) hold('mouse', true); else game.input.dash = true; } else cv.setPointerCapture?.(e.pointerId); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerType !== 'mouse') ptr = null; });
$('#dashbtn').addEventListener('pointerdown', e => { e.preventDefault(); game.input.dash = true; });
cv.addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); }); ['#ebtn', '#qbtn'].forEach((id, i) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); ability(i); })); $('#holdbtn').addEventListener('pointerdown', e => { e.preventDefault(); hold('tap', !holds.tap); }); $('#reefbtn').addEventListener('click', e => { e.currentTarget.blur(); useReef(); }); $('#swapbtn').addEventListener('click', e => { e.currentTarget.blur(); game.swap(); }); $('#rallybtn').addEventListener('click', e => { e.currentTarget.blur(); game.rally(); }); $('#matebtn').addEventListener('click', e => { e.currentTarget.blur(); callMate(); }); $('#lookbtn').addEventListener('click', e => { e.currentTarget.blur(); recolour(); }); $('#shapebtn').addEventListener('click', e => { e.currentTarget.blur(); shapeReef(); });
// zoom: wheel, + and - keys, pinch, or the slider in settings
let zoomT; function zoom(v) { settings.zoom = game.zoom = Math.max(.7, Math.min(2, v)); $('#s-zoom').value = 270 - settings.zoom * 100; clearTimeout(zoomT); zoomT = setTimeout(() => store.set(SET, settings), 400); }
cv.addEventListener('wheel', e => { if (mode !== 'play') return; e.preventDefault(); zoom(settings.zoom * (1 + Math.max(-1, Math.min(1, e.deltaY / 60)) * .07)); }, { passive: false });
addEventListener('keydown', e => { if (mode === 'play' && ['Equal', 'NumpadAdd'].includes(e.code)) zoom(settings.zoom * .9); if (mode === 'play' && ['Minus', 'NumpadSubtract'].includes(e.code)) zoom(settings.zoom * 1.1); });
const fingers = new Map(); let pinch = 0; const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) pinch = spread(); });
cv.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2 && mode === 'play') { const d = spread(); zoom(settings.zoom * pinch / Math.max(1, d)); pinch = d; ptr = null; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => fingers.delete(e.pointerId));
// game controllers: stick or d-pad to swim, face buttons and shoulders for everything else
const padWas = {}; let padOn = false;
function pad() {
  let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p?.connected); } catch { /* not allowed here */ } if (!g) return null; const b = i => !!g.buttons[i]?.pressed, hit = (i, f) => { if (b(i) && !padWas[i]) f(); padWas[i] = b(i); };
  if (mode === 'play') { hit(0, () => { game.input.dash = true; }); hit(7, () => { game.input.dash = true; }); hit(1, callMate); hit(2, useReef); hit(3, () => game.rally()); hit(4, () => ability(0)); hit(5, () => ability(1)); if (b(6) !== !!holds.pad) hold('pad', b(6)); hit(8, openMap); hit(9, pause); } else if (mode === 'map') { hit(8, resume); hit(9, resume); hit(1, resume); } else if (mode === 'pause') hit(9, resume); else if (mode === 'intro') hit(9, () => intro.skip()); else hit(9, () => {});
  let x = (b(15) ? 1 : 0) - (b(14) ? 1 : 0) || g.axes[0] || 0, y = (b(12) ? 1 : 0) - (b(13) ? 1 : 0) || -(g.axes[1] || 0); const m = Math.hypot(x, y); return m > .22 ? { x: x / Math.max(1, m), y: y / Math.max(1, m) } : { x: 0, y: 0 };
}
function steer() {
  const I = game.input, P = game.player; if (!P) return;
  const g = pad(); if (g && (g.x || g.y)) { padOn = true; useKeys = true; keysAt = performance.now(); } if (padOn && g && !held.size && useKeys) { I.x = g.x; I.y = g.y; return; } if (held.size || !useKeys) padOn = false;
  if (settings.steer === 'keys' && !touch) useKeys = true; if (useKeys && settings.steer !== 'mouse') { let x = 0, y = 0; for (const k of held) { x += MOVE[k][0]; y += MOVE[k][1]; } const m = Math.hypot(x, y) || 1; I.x = x / m; I.y = y / m; return; }
  if (!ptr) { I.x = I.y = 0; return; } const w = world.toWorld(ptr.x / innerWidth * 2 - 1, 1 - ptr.y / innerHeight * 2), dx = w.x - P.x, dy = w.y - P.y, d = Math.hypot(dx, dy), k = Math.max(0, Math.min(1, (d - P.r * .5) / (P.r * 2.2))); I.x = dx / (d || 1) * k; I.y = dy / (d || 1) * k;
}

/* ---------- buttons and settings ---------- */
const on = (id, f) => $(id).addEventListener('click', () => { sound.unlock(); sound.play('click'); f(); });
on('#continue', () => { const s = loadSave(); if (s) play(s); }); on('#new', () => { for (const d of ['plant', 'meat']) { const b = $('#pick-' + d); if (!b.querySelector('canvas')) b.prepend(world.portrait(startCell(d), 320)); } $('#warn').hidden = !loadSave(); show('pick'); });
on('#pick-plant', () => begin(newRun('plant'))); on('#pick-meat', () => begin(newRun('meat'))); on('#pickback', () => show('menu'));
on('#resume', resume); on('#mapbtn', openMap); on('#atlasdone', resume); on('#pausebtn', pause); on('#restart', () => show('pick')); on('#tomenu', menu); on('#again', () => { game.revive(); save(); hideTip(); resume(); if (game.run.ready) events.ready(); }); on('#deadmenu', () => { const [x, y] = game.homeless ? game.eggPlace() : game.run.home.at || [0, 0]; game.run.geo = { x: x + (game.homeless ? 0 : 3), y }; menu(); }); on('#roam', () => { leaveEnding(); resume(); }); on('#winmenu', () => { leaveEnding(); menu(); }); on('#skip', () => intro ? intro.skip() : epilogue()); on('#gal1', openGallery); on('#gal2', openGallery); on('#galdone', closeGallery);
$('#restart').addEventListener('click', () => { for (const d of ['plant', 'meat']) { const b = $('#pick-' + d); if (!b.querySelector('canvas')) b.prepend(world.portrait(startCell(d), 320)); } $('#warn').hidden = false; });
$('#pickback').addEventListener('click', () => { if (mode === 'pause') show('pause'); });
const openSettings = () => { back = mode; show('settings'); }, closeSettings = () => { store.set(SET, settings); show(back === 'pause' ? 'pause' : 'menu'); };
for (const k in CHALLENGE) $('#s-level').append(new Option(CHALLENGE[k].name, k)); $('#s-level').value = settings.level; $('#s-level').onchange = e => { settings.level = e.target.value; game.level = CHALLENGE[settings.level]; };
$('#s-steer').value = settings.steer; $('#s-steer').onchange = e => { settings.steer = e.target.value; useKeys = settings.steer === 'keys'; };
on('#set1', openSettings); on('#set2', openSettings); on('#setdone', closeSettings);
$('#s-zoom').oninput = e => zoom((270 - e.target.value) / 100); zoom(+settings.zoom || 1.25);
for (const k of ['sfx', 'music']) { const e = $('#s-' + k); e.value = settings[k] * 100; e.oninput = () => { settings[k] = e.value / 100; sound.set(settings); }; } for (const k of ['glow', 'shake', 'goals']) { const e = $('#s-' + k); e.checked = settings[k]; e.onchange = () => { settings[k] = e.checked; world.glow = settings.glow; }; }

/* ---------- main loop ---------- */
// tell the music where we are and how much danger there is
let chased = 0, growlT = 0;
// how much of a fight this is: blows raise it, and it cools once they stop. The music follows it.
let fight = 0, blowT = 0; const stir = n => { fight = Math.min(1, fight + n); blowT = 2.5; };
function tune(dt) {
  const P = game.player, T = mode === 'play' ? game.threats() : [], near = T.reduce((m, c) => Math.max(m, Math.min(1, 1.5 - Math.hypot(c.x - P.x, c.y - P.y) / (P.r * 11))), 0); growlT -= dt;
  if (T.length > chased && growlT < 0 && T.some(c => c.r > P.r * .9)) { growlT = 5; sound.play('growl', heard(T.reduce((a, b) => b.r > a.r ? b : a))); } chased = T.length;
  if (mode !== 'play' && mode !== 'pause') fight = 0; else if (mode === 'play' && (blowT -= dt) < 0) fight = Math.max(0, fight - dt / 4);
  sound.mood({ fight: mode === 'play' ? Math.max(fight, game.raid?.here ? .8 : 0) : 0 });
  const beast = goliathMood(game, mode === 'play'); sound.mood(beast); if (beast.goliath) sound.mood({ fight: Math.max(sound.want.fight, .35 + .6 * beast.pack) });   // the fight with a goliath has its own theme
  const shore = mode === 'finale' || mode === 'win' || (mode === 'play' && !!world.shore);
  sound.mood({ theme: mode === 'edit' || mode === 'birth' || mode === 'shape' ? 'editor' : shore ? 'shore' : mode === 'menu' ? 'open' : beast.goliath ? 'goliath' : game.zone, stage: mode === 'menu' ? 1 : mode === 'finale' || mode === 'win' ? 4 : game.stage, danger: mode !== 'play' ? 0 : Math.max(near, game.raid?.here ? .7 : 0, P && P.hp < P.max * .3 ? .5 : 0), quiet: mode === 'pause' || mode === 'map' || mode === 'dead' ? 1 : 0, swim: mode === 'play' && P ? Math.min(1, P.effort * .8) : 0 });
}
let raised = false; const sharp = world.ratio; let halted = false, last = 0, slow = 0, fast = 0, saveT = 0, drift = 0;
function step(dt, draw = true) {
  if (intro) { pad(); intro?.step(dt, draw); return; } playAnthem(dt);
  gallery.frame(); tune(dt);
  if (mode === 'edit') { editor.frame(dt); if (draw) world.render(); return; }
  if (mode === 'birth') { birth.frame(dt); if (draw) world.render(); return; }
  if (mode === 'shape') { shaper.frame(dt); if (draw) world.render(); return; }
  if (mode === 'finale') { game.update(dt); if (mode === 'finale') finale(dt); } else if (mode === 'play') { steer(); game.update(dt); if ((saveT += dt) > 5) { saveT = 0; save(); } } else if (mode === 'menu' || mode === 'dead') game.update(dt * (mode === 'dead' ? .5 : 1));
  if (mode === 'menu') { drift += dt; game.anchor.x += Math.cos(drift * .07) * dt * .9; game.anchor.y += Math.sin(drift * .05) * dt * .5; }
  const still = mode === 'pause' || mode === 'win' || mode === 'map'; world.frame(still ? dt * .15 : dt, game.anchor.x + (game.player?.vx || 0) * .34, game.anchor.y + (game.player?.vy || 0) * .34, game.viewHalf() * (game.mate?.dance ? .5 : game.finale ? 1.45 : 1)); if (still) game.animate(dt * .3); if (mode !== 'menu' && mode !== 'finale') hud(); if (draw) world.render();
}
function loop(t) {
  if (halted) return; requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw > .5 || raw <= 0) return; step(Math.min(raw, .05));
  // lower the resolution if this computer struggles
  if (raw > .024) { slow++; fast = 0; } else { slow = Math.max(0, slow - .5); fast++; } if (fast > 1200 && world.ratio < sharp && !raised) { raised = true; fast = 0; world.ratio = Math.min(sharp, world.ratio / .8); world.resize(); }   // and give some sharpness back, once, if it copes
  if (slow > 50) { slow = 0; if (world.ratio > .8) { world.ratio = Math.max(.75, world.ratio * .8); world.resize(); } else if (world.glow && !game.lowSet) { game.lowSet = true; world.glow = false; } }
}
addEventListener('resize', () => world.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('pagehide', save);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); pause(); toast('Graphics paused', 'The browser stopped the 3D view. Reload the page to carry on from your save.'); });
menu(); world.warmUp(); $('#boot').remove();
const hot = window.claude?.hot; hot?.snapshot?.(() => { save(); return { run: game.run }; }); hot?.ready?.(d => { const s = validSave(d?.run); if (s) { play(s); pause(); } });
window.__game = { sound, gallery, found, finish: epilogue, game, editor, birth, shaper, settings, world, step, get mode() { return mode; }, play, begin, newRun, settledRun, get intro() { return intro; }, stop: () => { halted = true; }, setPtr: p => { ptr = p; useKeys = false; } };
requestAnimationFrame(t => { last = t; loop(t); });
