// What the newer parts do in play: Whirl crown, Ripple skirt, Hinged quills, Breakaway tail, Scent plume and Ripple whiskers.
// game.js calls these at the right moments. How the parts look is in models.js; their prices and words are in data.js.
import { STAGE_R, PARTS, FLAT, grown } from './data.js';
import { CellModel } from './cell.js';

const hyp = Math.hypot, angle = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a);

/* ---------- numbers to tune ---------- */
const WHIRL = { reach: 3, more: 1, pull: 5, poison: .45 };   // distances are in your own radii
const SKIRT = { speed: .62, more: .1, soft: 1.3 };              // sideways speed, and how much more a bite in the frill hurts
const QUILL = { up: 4, near: .35 };                             // seconds they stay raised, and how close a bite must land
const DECOY = { back: 30, busy: 5 };                            // seconds to grow back, and to keep hunters busy
const PLUME = { cost: 25, time: 6, reach: 7, more: 1.5 };
const FEEL = { reach: 1.35, more: .4, most: 6 };                // in half-screens

/* ---------- hooks ---------- */
export function clear(game) { for (const b of game.baits || []) b.model.dispose(); game.baits = []; game.scent = null; }
// notes which parts of a cell can change while it swims, and where its frill is
export function fit(c) { c.tricks = c.armour.filter(p => p.part); c.frill = (c.look.parts || []).filter(p => p.t === 'skirt'); for (const p of c.tricks) { delete p.part.up; delete p.part.off; } }
export function tick(game, dt) {
  for (const c of game.cells) for (const p of c.tricks || []) {
    if (p.k === 'spike') { if (p.left > 0 && (p.left -= dt) <= 0) { p.t = FLAT; show(c, p, 'up', false); game.gap(c); } }
    else if (p.part.off?.[p.side] && p.t <= 0) { p.hp = 1; show(c, p, 'off', false); game.gap(c); c.model.kick(3); }
  }
  baits(game, dt); const P = game.player; if (!P || !game.run || game.mate?.dance) return; if (P.whirl) whirl(game, P, dt); if (game.scent) plume(game, P, dt); if (P.whisker) game.used(dt / 12, 'whisker');
}
// redraws a cell whose quills or tail have changed
function show(c, p, key, on) { p.part[key] = { ...p.part[key], [p.side]: on }; c.model.rebuild(c.look); }

/* ---------- Whirl crown ---------- */
function whirl(game, P, dt) {
  const R = P.r * (WHIRL.reach + WHIRL.more * Math.min(3, P.whirl));
  for (const p of game.pellets) { if (p.kind !== 'plant') continue; const dx = P.x - p.x, dy = P.y - p.y, d = hyp(dx, dy); if (d > R || d < P.r) continue; p.on = null; const k = P.r * WHIRL.pull * (1.2 - d / R) * dt / d; p.vx += dx * k; p.vy += dy * k; }
  for (const c of game.world.clouds) { if (!c.wild) continue; const dx = P.x - c.x, dy = P.y - c.y, d = hyp(dx, dy); if (d > R + c.r || d < c.r * .5) continue; const k = P.r * WHIRL.poison * dt / d; c.x += dx * k; c.y += dy * k; c.m.position.x = c.x; c.m.position.y = c.y; }
}

/* ---------- Ripple skirt ---------- */
// swims any way without turning, so the same side keeps facing the danger
export function glide(game, P, to, v, dt) {
  const s = to == null ? 0 : v * Math.min(.95, SKIRT.speed + SKIRT.more * P.skirt), k = 1 - Math.exp(-dt * P.accel * .7 * (P.reel > 0 ? .1 : 1)), x = Math.cos(to || 0) * s, y = Math.sin(to || 0) * s; P.vx += (x - P.vx) * k; P.vy += (y - P.vy) * k;
  P.spin = (P.spin || 0) * Math.exp(-dt * 8); P.h += P.spin * dt; P.model.slip = 0; if (s) game.used(dt / 6, 'skirt');
}
export const softness = (c, q) => c.frill?.some(p => { const d = a => Math.abs(angle(q - a)) < .85; return d(p.a) || (!p.solo && d(-p.a)); }) ? SKIRT.soft : 1;

/* ---------- Hinged quills ---------- */
export function raise(game, c, q) {
  for (const p of c.tricks || []) if (p.k === 'spike' && Math.abs(angle(q - p.a)) < p.w + QUILL.near) { const fresh = !(p.left > 0); p.t = 0; p.left = QUILL.up * grown(p.part); if (!fresh) continue; show(c, p, 'up', true); game.gap(c); c.model.kick(5); if (c.player) { game.used(3, 'quill'); game.emit('quills'); } }
}

/* ---------- Breakaway tail ---------- */
// how far round a hunter has to go to reach the nearest false head, or null if there is none
export function decoyAt(c, q) { let best = null; for (const p of c.tricks || []) if (p.k === 'decoy' && p.t <= 0) { const d = angle(p.a - q); if (best == null || Math.abs(d) < Math.abs(best)) best = d; } return best; }
// a deep lunge from behind can land past the false head. It goes for the tail all the same. q is the side the attacker is on
export const tail = (c, q) => c.tricks?.find(p => p.k === 'decoy' && p.t <= 0 && Math.abs(angle(q - p.a)) < p.w);
export function snap(game, by, c, p) {
  p.t = DECOY.back / grown(p.part); show(c, p, 'off', true); game.gap(c); c.model.kick(-6); const a = c.h + p.a, x = c.x + Math.cos(a) * c.r * 1.5, y = c.y + Math.sin(a) * c.r * 1.5;
  const model = new CellModel({ len: 1.1, taper: .1, lump: 0, freq: 6, a: '#ffb09a', b: '#e8604a', pat: 0, parts: [{ t: 'eye', a: .7 }, { t: 'flagellum', a: Math.PI, s: .7 }] }); game.world.scene.add(model.group);
  const b = { x, y, vx: Math.cos(a) * c.r * 2, vy: Math.sin(a) * c.r * 2, h: a, r: c.r * .36, left: DECOY.busy, model, kind: 'bait' }; game.baits.push(b); game.world.burst(x, y, '#fff3d6', 12, c.r * 2, c.r * .16, .6);
  for (const o of game.cells) { if (o.player || o.behave || game.pals(o, c) || !(o === by || o.ai.target === c) || hyp(o.x - c.x, o.y - c.y) > c.r * 9 + o.r) continue; Object.assign(o.ai, { target: null, state: 'graze', food: b, t: DECOY.busy, hold: DECOY.busy, tired: DECOY.busy + 3, wind: 0, lunge: 0, chase: 0 }); b.fed = true; }
  if (c.player) { game.used(4, 'decoy'); game.emit('decoy'); }
}
function baits(game, dt) {
  for (const b of [...game.baits]) {
    const eater = game.cells.find(c => c.ai.food === b && c.ai.state === 'graze'); b.x += b.vx * dt; b.y += b.vy * dt; const f = Math.exp(-dt * 2); b.vx *= f; b.vy *= f; b.h += Math.sin(game.time * 14) * dt * 3; b.left -= dt;
    if (eater && hyp(eater.x - b.x, eater.y - b.y) < eater.r * 1.1 + b.r) { eater.model.open = .8; if ((b.crumb = (b.crumb || 0) - dt) <= 0) { b.crumb = .4; game.world.burst(b.x, b.y, '#ff9a86', 4, b.r * 5, b.r * .4, .5); } }
    b.model.update(dt, b.r * clamp(b.left / DECOY.busy + .35, .35, 1), b.x, b.y, 0, b.h, 1);
    if (b.left <= 0) { b.gone = true; game.world.burst(b.x, b.y, '#ff9a86', 10, b.r * 6, b.r * .5, .7); b.model.dispose(); game.baits.splice(game.baits.indexOf(b), 1); for (const c of game.cells) if (c.ai.food === b) { c.food = Math.min(1, (c.food ?? 0) + .4); c.ai.food = null; if (c.ai.state === 'graze') c.ai.state = 'wander'; c.ai.t = c.ai.hold = 0; } }
  }
}

/* ---------- Scent plume ---------- */
export function act(game, P) {
  const I = game.input; if (!I.plume) return; I.plume = false; if (!P.plume || game.scent || !game.spend(PLUME.cost)) return;
  game.scent = { left: PLUME.time, beat: 0, R: P.r * (PLUME.reach + PLUME.more * Math.min(3, P.plume)) }; P.model.kick(5); game.lived('Abilities'); game.used(4, 'plume'); game.emit('plume');
  // one hunter within reach catches the scent as well
  const near = c => hyp(c.x - P.x, c.y - P.y), h = game.cells.filter(c => !c.player && !c.behave && !c.kin && !c.clan && c.power && c.diet === 'meat' && c.r > P.r * .8 && c.r < P.r * 2.2 && c.ai.state !== 'hunt' && near(c) < game.scent.R * 1.4).sort((a, b) => near(a) - near(b))[0]; if (h && !(P.safe > 0)) { h.food = Math.min(h.food, .3); Object.assign(h.ai, { state: 'hunt', target: P, tired: 0, chase: 0, curve: rand(-.5, .5) }); }
}
function plume(game, P, dt) {
  const S = game.scent; S.left -= dt; if ((S.beat -= dt) <= 0) { S.beat = .7; game.world.addRing(P.x, P.y, S.R * .75, '#ffb3e6', 1.1); game.world.burst(P.x, P.y, '#ffd6f2', 5, P.r * 3, P.r * .2, 1.2); }
  for (const c of game.cells) if (small(c, P) && hyp(c.x - P.x, c.y - P.y) < S.R && !(c.ai.state === 'flee' && c.ai.hold > 0)) Object.assign(c.ai, { state: 'follow', goal: { x: P.x, y: P.y }, target: null, t: .3, scented: true });
  if (S.left <= 0) { game.scent = null; for (const c of game.cells) if (c.ai.scented) { c.ai.scented = false; if (c.ai.state === 'follow') { c.ai.state = 'wander'; c.ai.t = 0; } } }
}
const small = (c, P) => !c.player && !c.kin && !c.clan && !c.behave && c.r < P.r * .8;

/* ---------- Ripple whiskers ---------- */
// cells moving just out of sight, nearest first. Anything lying still goes unnoticed
export function felt(game) {
  const P = game.player, W = game.world; if (!P?.whisker) return []; const far = FEEL.reach + FEEL.more * Math.min(3, P.whisker), S = STAGE_R[game.stage], out = [];
  for (const c of game.cells) { if (c.player || game.pals(P, c) || hyp(c.vx, c.vy) < S * .5) continue; const k = Math.max(Math.abs(c.x - W.focus.x) / W.halfW, Math.abs(c.y - W.focus.y) / W.half); if (k < 1 || k > far) continue; out.push({ x: c.x, y: c.y, near: clamp((far - k) / (far - 1), 0, 1), danger: c.diet === 'meat' && !!c.power && c.r > P.r * .8 }); }
  return out.sort((a, b) => b.near - a.near).slice(0, FEEL.most);
}

/* ---------- finding them ---------- */
// what a meteor holds. Some parts are only found in one place, and turn up more often there
export function meteorPart(game) { const L = game.locked().filter(t => !PARTS[t].zone || PARTS[t].zone === game.zone), pool = L.flatMap(t => PARTS[t].zone ? [t, t, t] : [t]); return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null; }
