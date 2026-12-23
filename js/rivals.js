// How rival colonies change: they go hungry in a bad sea like you do, and they learn from the fights they lose to you.
// These are methods of Game, kept in a file of their own. What they can learn is in LESSONS in data.js.
import { SEAS, LESSONS, RIVALS, GROUNDS, SEA, zoneAt, armourOf } from './data.js';
import { freeSpot } from './family.js';

export const rivalry = {
  // a colony goes hungry when the change makes food scarce where it lives
  struggling(id) { const D = SEAS[this.sea], z = D && zoneAt(...RIVALS[id].at); return !!D && this.run.rivals[id].state === 'rival' && Math.min(D.algae[z] ?? 1, D.prey[z] ?? 1) < .9; },
  // halfway through a change, one hungry colony may leave a ground it can no longer feed itself on
  giveUp() {
    const R = this.run, L = Object.keys(GROUNDS).filter(id => { const q = R.grounds[id]; return q.state === 'rival' && this.ground !== id && this.raid?.at !== id && this.struggling(q.owner); }); if (!L.length || Math.random() > SEA.giveUp) return;
    const id = L[Math.floor(Math.random() * L.length)], q = R.grounds[id], owner = q.owner; Object.assign(q, { state: 'free', owner: null, claim: 0, hp: 1 }); for (const c of this.cells.filter(c => c.guard === id)) this.vanish(c); this.world.clearReef(id); this.emit('gaveup', { id, owner });
  },

  // how you hurt a colony is remembered until it loses a fight to you
  felt(id, how, n) { const q = this.run.rivals[id]; if (q.state !== 'rival') return; const f = q.felt = q.felt || {}; f[how] = (f[how] || 0) + n; },
  // then it finds one answer to whatever hurt it most, up to three in all
  learn(id) {
    const q = this.run.rivals[id]; if (!q || q.state !== 'rival') return; const known = q.learned = q.learned || [], f = q.felt || {}, how = Object.keys(f).filter(k => LESSONS[k] && !known.includes(k) && !(k === 'poison' && RIVALS[id].immune)).sort((a, b) => f[b] - f[a])[0]; q.felt = {};
    if (!how || known.length >= 3) return; known.push(how); this.emit('learned', { id, how });
  },
  // what a member of the colony looks like now, with everything it has learned. It always keeps a weak spot
  design(id) {
    const c = RIVALS[id].cell, q = this.run.rivals[id], d = { ...c, parts: c.parts.slice(0, 3 + q.level * 2) };
    for (const how of q.learned || []) { const t = LESSONS[how]?.part; if (!t) continue; const p = { t, a: freeSpot(d, t) }, more = { ...d, parts: [...d.parts, p] }; if (openSide(more) > .5) d.parts = more.parts; }
    return d;
  },
  lessons(id) { const L = this.run.rivals[id].learned || []; return { immune: RIVALS[id].immune || L.includes('poison'), steady: L.includes('shock') }; },
};
// the width of the widest stretch without armour, as an angle
export function openSide(design) {
  const A = armourOf(design); let best = 0, run = 0; for (let i = 0; i < 256; i++) { const a = i * Math.PI / 64, hit = A.some(p => Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))) < p.w); run = hit ? 0 : run + 1; best = Math.max(best, Math.min(run, 128)); } return best * Math.PI / 64;
}
