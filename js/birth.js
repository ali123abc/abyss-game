// The birth screen: three young side by side, one of which carries the family on.
import * as THREE from '../vendor/three.module.min.js';
import { STAGE_NAME, sides } from './data.js';
import { CellModel, partAnchor } from './cell.js';
import { GROUPS, GUIDE_COST, express, geneName, geneNote, guideEgg, openEgg, lineage } from './family.js';

const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const WHO = { you: 'Takes after you', mate: 'Takes after your mate', egg: 'The surprise' }, FOV = 30, TILT = -.5;

export class Birth {
  constructor(world, sound) { this.world = world; this.sound = sound; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 100); this.cam.position.z = 10; this.cam.updateMatrixWorld(); this.young = []; $('#notnow').onclick = () => { if (this.open) this.finish(null); }; }
  start(run, done) {
    this.run = run; this.done = done; this.open = true; this.t = 0; const gen = lineage(run).gen + 1;
    $('#birthtitle').textContent = `Generation ${gen}`; $('#birthnote').textContent = run.ready ? `Choose one of the three to grow into a ${STAGE_NAME[run.stage + 1]}. The other two will join your reef.` : 'Choose one of the three to carry your family on. The other two will join your reef.';
    this.young = Object.keys(WHO).map(k => { const box = el('div', 'young'), stage = el('div', 'nest'), text = el('div', 'about'), rings = [0, 1].map(() => { const m = el('div', 'mark'); stage.append(m); return m; }); box.append(stage, text); const pivot = new THREE.Group(); pivot.rotation.x = TILT; this.scene.add(pivot); return { k, box, stage, text, rings, pivot, wob: Math.random() * 6 }; });
    $('#young').replaceChildren(...this.young.map(y => y.box)); for (const y of this.young) this.fill(y); this.world.use(this.scene, this.cam);
  }
  // draws one of the three: its model, and what is different about it
  fill(y) {
    const R = this.run, g = R.clutch[y.k]; y.model?.dispose(); y.at = null; y.text.replaceChildren(el('span', 'who', WHO[y.k])); y.box.classList.toggle('egg', !g);
    if (!g) {
      y.model = new CellModel({ len: 1.05, taper: .06, lump: 0, freq: 6, a: '#fff6dc', b: R.cell.a, pat: 1, parts: [] });
      const hatch = el('button', 'main', 'Hatch it'), row = el('div', 'guide'); hatch.onclick = () => { openEgg(R); this.hatch(y); };
      for (const n of GROUPS) { const b = el('button', '', n); b.disabled = R.dna < GUIDE_COST; b.onclick = () => { if (guideEgg(R, n)) this.hatch(y); }; row.append(b); }
      y.text.append(el('strong', '', 'Still in its egg'), el('p', '', 'It will have a mutation shaped by the life you led.'), hatch, el('p', 'or', R.dna < GUIDE_COST ? `With ${GUIDE_COST} DNA you could choose what changes.` : `Or spend ${GUIDE_COST} of your ${R.dna} DNA to choose what changes:`), row);
    } else {
      const { cell, at } = express(R.cell, g); y.model = new CellModel(cell); y.cell = cell; y.at = at >= 0 ? cell.parts[at] : null;
      const pick = el('button', 'main', 'Choose'); pick.onclick = () => this.finish(y.k); y.text.append(el('strong', '', geneName(g)), el('p', '', geneNote(g, R.cell)), el('p', 'why', g.why), pick);
    }
    y.model.still = true; y.pivot.add(y.model.group);
  }
  hatch(y) { this.sound.play('born'); this.fill(y); y.model.kick(9); y.model.flash = 1; y.text.querySelector('button').focus({ preventScroll: true }); this.changed?.(); }
  finish(pick) { if (!this.open) return; this.open = false; for (const y of this.young) { y.model.dispose(); y.pivot.removeFromParent(); } this.young = []; this.world.use(null); this.done(pick); }
  frame(dt) {
    const w = innerWidth, h = innerHeight, c = this.cam; this.t += dt; this.world.time += dt; this.world.bgU.uT.value = this.world.time; c.aspect = w / h; c.updateProjectionMatrix(); const unit = 2 * c.position.z * Math.tan(FOV / 2 * Math.PI / 180) / h;
    for (const y of this.young) {
      const b = y.stage.getBoundingClientRect(), size = Math.min(b.width * .235, b.height * .3) * unit, egg = !this.run.clutch[y.k]; y.wob += dt;
      y.pivot.position.set((b.left + b.width * (egg ? .5 : .57) - w / 2) * unit, (h / 2 - b.top - b.height / 2) * unit, 0);
      if (egg && (y.beat = (y.beat ?? 1) - dt) < 0) { y.beat = 1.1 + Math.random(); y.model.kick(4.5); }
      y.model.update(dt, size * (egg ? 1.15 : 1), 0, 0, 0, egg ? Math.sin(y.wob * 3) * .12 : .35 + Math.sin(y.wob * .5) * .25, .3, 1, Math.sin(y.wob * .6) * .6); y.pivot.updateMatrixWorld(true);
      y.rings.forEach((m, i) => { const on = y.at && i < sides(y.at).length; m.style.opacity = on ? 1 : 0; if (!on) return; const v = partAnchor(y.cell, y.at, sides(y.at)[i]); if (!['eye', 'stalk'].includes(y.at.t)) v.multiplyScalar(1.14); v.applyMatrix4(y.model.group.matrixWorld).project(c); m.style.transform = `translate(${(v.x + 1) / 2 * w - b.left}px,${(1 - v.y) / 2 * h - b.top}px)`; });
    }
  }
}
