// Branches: part of your family that settles at a friendly rival reef, adapts to the region there, and can be played.
// These are methods of Game, kept in a file of their own. Names, tastes and numbers are in BRANCH and BRANCHES in data.js.
//
// What the game remembers (run.branches[id], where id is the rival whose reef it lives at):
//   cell   its design now        gen   the generation it split off from        log   every step it has taken since
// run.as is the branch you are playing, or null for your main line. Your main line then waits in run.main, and mates at home still take after it.
import { BRANCH, BRANCHES, RIVALS, GROUNDS, ALLY, STAGE_R, MAXG, zoneAt, cellStats } from './data.js';
import { relative, express, fits, slotsNow, lineage, familyCell, copyCell } from './family.js';

const rand = (a, b) => a + Math.random() * (b - a), any = l => l[Math.floor(Math.random() * l.length)];
const dietOf = (cell, was) => { const s = cellStats(cell); return s.meat === s.plant ? was : s.meat ? 'meat' : 'plant'; };

// one step towards what a region favours: a part it likes, or a stronger or second one. Nothing if there is no room for more
export function adapt(run, id) {
  const b = run.branches[id], slots = slotsNow(run), has = t => b.cell.parts.some(p => p.t === t), L = BRANCHES[id].favours, ok = l => l.filter(g => fits(g, b.cell, slots));
  const g = any(ok(L.filter(t => !has(t)).map(t => ({ k: 'new', t })))) || any(ok(L.map(t => ({ k: 'strong', t })))) || any(ok(L.map(t => ({ k: 'extra', t })))); if (!g) return null;
  const { cell, at } = express(b.cell, g); if (cell.parts[at]?.gift) { delete cell.parts[at].gift; cell.parts[at].n = 1; } b.cell = cell; b.log.push(g); return g;
}
// what a branch member passes on when you mate with it: what the branch is good at, and best of all something you do not have
export function speciality(run, id) {
  const b = run.branches[id], slots = slotsNow(run), have = BRANCHES[id].favours.filter(t => b.cell.parts.some(p => p.t === t)), ok = l => l.filter(g => fits(g, run.cell, slots));
  return any(ok(have.map(t => ({ k: 'new', t })))) || any(ok(have.map(t => ({ k: 'strong', t, n: Math.max(1, Math.min(MAXG, ...b.cell.parts.filter(p => p.t === t).map(p => p.g || 0))) })))) || null;
}
// the branch keeps your main colour, pattern and family traits, and takes its second colour from its region
const dress = (cell, id) => ({ ...cell, b: BRANCHES[id].tint });

export const branching = {
  friendly(id) { const q = this.run.rivals[id]; return !!q && (q.state === 'taken' || q.mood >= ALLY); },
  // a branch counts while its reef is in friendly hands. If you fall out with an ally it goes into hiding until you make up
  settledAt(id) { return !!id && !!this.run?.branches?.[id] && this.friendly(id); },
  // the branch that looks after a feeding ground, if one lives in the same region
  minder(ground) { const z = GROUNDS[ground]?.zone; return Object.keys(BRANCHES).find(id => this.settledAt(id) && zoneAt(...RIVALS[id].at) === z) || null; },

  /* ---------- settling ---------- */
  movers() { const l = this.syncKin().filter(k => !k.up), out = k => this.cells.some(c => c.kid === k.id && c.follow); return [...l.filter(out), ...l.filter(k => !out(k))].slice(0, BRANCH.mates); },
  mayBranch(id) { return !!id && !this.run.as && !this.run.branches[id] && this.friendly(id); },
  canBranch() { const id = this.inside; return this.mayBranch(id) && !this.mate && !this.raid?.here && this.run.home.mates > BRANCH.mates && this.movers().length === BRANCH.mates; },
  settleBranch() {
    if (!this.canBranch()) return false; const id = this.inside, R = this.run, p = this.reefPos(id), S = STAGE_R[this.stage];
    for (const k of this.movers()) { const c = this.cells.find(c => c.kid === k.id); if (c) this.vanish(c); R.kin.splice(R.kin.indexOf(k), 1); R.home.mates--; }
    R.branches[id] = { cell: dress(relative(R), id), gen: lineage(R).gen, log: [] }; const g = adapt(R, id);
    // your own mates can come home from the grounds that the branch will look after
    for (const at in GROUNDS) if (this.held(at) && this.minder(at) === id) { const q = R.grounds[at]; while (q.keepers.length && R.home.mates < this.room()) { const k = q.keepers.pop(); R.kin.push({ id: R.kid = (R.kid || 0) + 1, gene: k.gene }); R.home.mates++; for (const c of this.cells.filter(c => c.keep === k)) this.vanish(c); } }
    for (let i = 0; i < 3; i++) this.world.addRing(p.x, p.y, this.reefR(id) * (.4 + i * .3), i % 2 ? '#fff3c4' : '#ff9e85', 1 + i * .3); this.world.burst(p.x, p.y, '#ffd0c0', 40, S * 8, S * .4, 1.6); this.emit('branched', { id, g }); return true;
  },

  /* ---------- every step ---------- */
  branches(dt) {
    const R = this.run, S = STAGE_R[this.stage];
    for (const c of this.cells.filter(c => c.branch && !this.settledAt(c.branch))) this.vanish(c);
    const fill = (id, at, p, rr, n) => { const folk = this.cells.filter(c => c.branch === id && c.post === at); if (!this.sees(p, rr)) { for (const c of folk) this.vanish(c); return; } const b = R.branches[id]; b.wait = Math.max(0, (b.wait || 0) - dt);
      for (let i = folk.length; i < n && !b.wait; i++) { const a = rand(0, 6.28), d = rand(.25, .6) * rr; this.addPale(b.cell, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, { post: at, branch: id, name: BRANCHES[id].name, gene: speciality(R, id) }); }
      for (const c of folk) { c.food = Math.max(c.food, .4); c.hp = Math.min(c.max, c.hp + c.max * .02 * dt); } };
    for (const id in R.branches) if (this.settledAt(id)) { R.dnaBit = (R.dnaBit || 0) + dt / BRANCH.dna; fill(id, id, this.reefPos(id), this.reefR(id), BRANCH.members); }
    for (const at in GROUNDS) { const id = this.held(at) && !R.grounds[at].keepers.length && this.minder(at); if (id) fill(id, at, this.reefPos(at), this.reefR(at), 1); }
  },
  // every new generation of yours, each branch you are not playing takes a step of its own
  branchesGrow() { const R = this.run, out = []; for (const id in R.branches) if (id !== R.as && this.settledAt(id)) { for (const q of R.traits) if (R.branches[id].cell.parts.length < slotsNow(R) && !R.branches[id].cell.parts.some(p => p.t === q.t)) R.branches[id].cell.parts.push({ ...q }); const g = adapt(R, id); if (g) out.push({ id, g }); } for (const c of this.cells.filter(c => c.branch)) this.vanish(c); return out; },

  /* ---------- playing as a branch ---------- */
  // whose life you could step into here: a branch at its own reef, or your main line at home and at the reef of the branch you are playing
  swapTo() { const R = this.run; if (!R || !this.player || this.homeless || this.mate || this.finale || this.raid?.here) return null; if (R.as) { if (this.atHome || this.inside === R.as) return 'main'; } return this.settledAt(this.inside) ? this.inside : null; },
  swap() {
    const to = this.swapTo(), R = this.run; if (!to) return false; if (R.as) this.leaveBranch();
    if (to !== 'main') { R.main = { cell: R.cell, base: R.base, diet: R.diet }; R.base = copyCell(R.main.base || R.main.cell); R.cell = copyCell(R.branches[to].cell); R.as = to; }
    R.diet = dietOf(R.cell, R.diet); R.clutch = null; R.life = {}; R.used = {}; for (const c of this.cells.filter(c => c.branch)) this.vanish(c);
    this.remake(false); const { x, y, r } = this.player; this.world.addRing(x, y, r * 6, '#fff3c4', 1); this.world.burst(x, y, '#ff9fcb', 30, r * 5, r * .4, 1.2); this.emit('swapped', R.as); return true;
  },
  // puts the main line back in charge, and leaves the branch as you shaped it
  leaveBranch() { const R = this.run; if (!R.as) return; R.branches[R.as].cell = copyCell(R.cell); Object.assign(R, { cell: R.main.cell, base: R.main.base, diet: R.main.diet, main: null, as: null, clutch: null }); },
};
