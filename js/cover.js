// Rock shelters and hiding. A shelter is a ring of boulders with two ways in, too narrow for a giant. Inside one, or keeping still among weeds, nothing can see you.
// Where the shelters stand is worked out once from SHELTERS in data.js, so they are always in the same places. Everything here is in body lengths.
import { HOME, SHELTERS, SITES, START, RIVALS, GROUNDS, STAGE_R } from './data.js';

const hyp = Math.hypot;
export const ROOM = 2.7, ROCKS = 5.4;   // the hiding place in the middle, and how far the boulders reach
const chance = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** The boulders of one kind of shelter, facing right: two curved banks with a way through at each end. */
export function boulders(kind) {
  const rnd = chance(kind * 91 + 5), out = [];
  for (const side of [1, -1]) for (let i = 0; i < 4; i++) { const a = side * (Math.PI / 2) + (i - 1.5) * .46, r = 1.08 + rnd() * .27; out.push({ x: Math.cos(a) * 4.05, y: Math.sin(a) * 4.05, r }); }
  return out;
}
/** Every shelter on the map: { id, x, y, turn, kind, lobes }. */
export const shelters = (() => {
  const rnd = chance(SHELTERS.seed), list = [], add = (x, y) => { const kind = list.length % 3, turn = rnd() * 6.283, co = Math.cos(turn), si = Math.sin(turn); list.push({ id: list.length, x, y, turn, kind, lobes: boulders(kind).map(l => ({ x: l.x * co - l.y * si, y: l.x * si + l.y * co, r: l.r })) }); };
  for (const [x, y] of SHELTERS.at) add(x, y);
  const clear = (x, y) => hyp(x, y) > 14 && Object.values(SITES).every(s => hyp(x - s.at[0], y - s.at[1]) > 17) && Object.values({ ...RIVALS, ...GROUNDS }).every(s => hyp(x - s.at[0], y - s.at[1]) > HOME.size[4] + 8) && list.every(s => hyp(x - s.x, y - s.y) > SHELTERS.apart);
  for (let i = 0; i < 4000 && list.length < SHELTERS.count; i++) { const x = (rnd() * 2 - 1) * SHELTERS.reach, y = (rnd() * 2 - 1) * SHELTERS.reach; if (clear(x, y)) add(x, y); }
  return list;
})();

export const cover = {
  mapPos(x, y) { const S = STAGE_R[this.stage], G = this.run.geo; return { x: this.last.x + (x - G.x) * S, y: this.last.y + (y - G.y) * S }; }, // from the big map to the water around you
  // puts the shelters near the camera into the world, and adds their boulders to what is solid. Your reef grows over any that are in its way
  gatherShelters() {
    const S = STAGE_R[this.stage], W = this.world, H = this.run.home, [hx, hy] = H.at || [0, 0], home = this.homeless ? 0 : HOME.size[H.level - 1] + ROCKS; this.dens = [];
    for (const s of shelters) {
      const p = this.mapPos(s.x, s.y), here = hyp(s.x - hx, s.y - hy) > home && this.sees(p, ROCKS * S); if (!here) { W.dropShelter(s.id); continue; }
      W.placeShelter(s, p.x, p.y, S); this.dens.push({ x: p.x, y: p.y, r: ROOM * S }); for (const l of s.lobes) this.solid.push({ x: p.x + l.x * S, y: p.y + l.y * S, r: l.r * S }); this.bulk.push({ x: p.x, y: p.y, r: ROCKS * S });
    }
  },
  // before you have a home, your next egg lies in the shelter nearest to where you died, or where you began if that is nearer
  eggPlace() { const G = this.run.geo, d = (x, y) => hyp(x - G.x, y - G.y); let best = START.at; for (const s of shelters) if (d(s.x, s.y) < d(...best)) best = [s.x, s.y]; return best; },
  // the kind of cover at a place: 'rocks', 'weeds' or nothing
  coverAt(x, y) {
    if (this.dens?.some(d => hyp(x - d.x, y - d.y) < d.r)) return 'rocks'; const S = STAGE_R[this.stage];
    return this.world.plants.some(p => p.r > S * 1.9 && hyp(x - p.x, y - p.y) < p.r * .62) ? 'weeds' : null;
  },
  hiddenAt(x, y) { return !!this.coverAt(x, y); },
  // rocks hide you at once. Weeds only hide you while you keep still
  hide(dt) {
    const P = this.player; if (!P || !this.run) { this.hidden = 0; return; } const c = this.coverAt(P.x, P.y), ok = c === 'rocks' || (c === 'weeds' && P.effort < .45 && !(P.dash > 0));
    this.cover_ = c; const was = this.hidden || 0; this.hidden = Math.max(0, Math.min(1, was + (ok ? dt * 2.5 : -dt * 4))); if (was < 1 && this.hidden === 1) this.emit('hidden', c);
  },
  // whether a hunter has lost sight of you: you are hidden, and it is not right on top of you
  loses(c) { const P = this.player; return !!P && this.hidden >= 1 && !c.guard && !c.clan && hyp(P.x - c.x, P.y - c.y) > (c.r + P.r) * (c.roam ? 1.15 : 1.9); },
};
