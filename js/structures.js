// The shapes of everything you can build in your reef (see shape.js). Each stands on a small rock, lower than the cells swim unless it is solid.
import * as THREE from '../vendor/three.module.min.js';
import { Parts, HOMECORAL, limbMaterial, CellModel } from './cell.js';
import { KINDS } from './shape.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, { sin, cos, PI, sqrt, max } = Math;
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const rnd = i => { const s = sin(i * 57.3 + 4.1) * 9431; return s - Math.floor(s); };
// a flat, knobbly rock to stand on. z = how high its top is
const rock = (g, r, z, tone = '#4a4560') => { g.ball(V(0, 0, z - r * .36), r * .86, tone, undefined, V(1, 1, .42), 20); for (let k = 0; k < 11; k++) { const a = k * TAU / 11 + rnd(k) * .3, q = r * (.18 + rnd(k + 9) * .07); g.ball(V(cos(a) * (r - q), sin(a) * (r - q), z - .3 - q * .5 + rnd(k + 4) * .12), q, mix(tone, k % 2 ? '#8a7f9c' : '#2c2a44', .3), undefined, V(1, 1, .8), 9); } };
const ring = (g, r, z, w, c0, c1, n = 40) => g.tube(t => V(cos(t * TAU) * r, sin(t * TAU) * r, z), t => w * (1 + .18 * sin(t * TAU * 9)), n, 8, c0, c1);

// C = the coral colours of the reef: [dark, pale] pairs
const SHAPES = {
  garden(g, C, r) { // a planted bowl. The leaves with the algae on them are real plants, added by homestead.js
    rock(g, r, -1.3, '#4d4a3c'); ring(g, r * .8, -1.12, .2, C[0][0], C[0][1]); g.ball(V(0, 0, -1.5), r * .72, '#2f5a34', undefined, V(1, 1, .4), 18);
    for (let k = 0; k < 22; k++) { const a = k * 2.4, d = sqrt((k + .5) / 22) * r * .62, x = cos(a) * d, y = sin(a) * d; g.tube(t => V(x + cos(a) * .22 * t, y + sin(a) * .22 * t, -1.25 + .5 * t), t => .1 * sin(PI * max(.05, t * .92)), 6, 6, '#3f8f3f', '#b6ef62', t => [-sin(a), cos(a), .06 * t, t * 2 + k], .5); }
    for (let k = 0; k < 7; k++) { const a = k * TAU / 7; g.ball(V(cos(a) * r * .8, sin(a) * r * .8, -.98), .17, C[1][1], undefined, undefined, 9); }
  },
  net(g, C, r) { // a web between four curling posts, with scraps caught in it
    rock(g, r * .75, -1.5); const P = [0, 1, 2, 3, 4].map(k => { const a = k * TAU / 5 + .3; return V(cos(a) * r * .86, sin(a) * r * .86, -.75); });
    P.forEach((p, k) => { g.tube(t => V(p.x * (.55 + .45 * t), p.y * (.55 + .45 * t), -1.6 + .85 * t), t => .15 * (1.1 - t * .45), 9, 8, C[k % C.length][0], C[k % C.length][1]); g.ball(p, .15, C[k % C.length][1], undefined, undefined, 9); });
    const line = (a, b, w = .022) => g.tube(t => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t - .12 * sin(PI * t)), () => w, 6, 5, '#e8e4d0', '#fffbe8');
    const mid = V(0, 0, -1); P.forEach((p, k) => { line(p, mid); const q = P[(k + 1) % 5]; for (const f of [1, .74, .48, .24]) line(mid.clone().lerp(p, f), mid.clone().lerp(q, f)); });
    for (let k = 0; k < 6; k++) { const a = k * 2.4 + .5, d = r * (.2 + .09 * k); g.ball(V(cos(a) * d, sin(a) * d, -.9), .12 + rnd(k) * .06, k % 2 ? '#e8455a' : '#ff8d86', undefined, V(1.2, .9, .8), 8); }
  },
  nest(g, C, r) { // a soft round cradle woven from fronds, with a lining
    rock(g, r * .92, -1.55, '#5a4a52'); for (let j = 0; j < 5; j++) { const q = r * (.78 + .035 * sin(j * 2)); g.tube(t => { const a = t * TAU + j * 1.3; return V(cos(a) * (q + .13 * sin(a * 7 + j * 1.9)), sin(a) * (q + .13 * sin(a * 7 + j * 1.9)), -1.25 + .13 * sin(a * 7 + j * 1.2 + 1) + j * .05); }, () => .13, 90, 7, C[j % C.length][0], C[(j + 1) % C.length][1]); }
    g.ball(V(0, 0, -1.72), r * .72, mix(C[1][1], '#fff4e0', .4), undefined, V(1, 1, .28), 22);
    for (let k = 0; k < 16; k++) { const a = k * TAU / 16, x = cos(a), y = sin(a); g.tube(t => V(x * (r * .84 + .3 * t), y * (r * .84 + .3 * t), -1.1 + .35 * sin(t * 2.2)), t => .075 * (1.1 - t * .7), 7, 6, C[2][0], C[2][1], t => [-y, x, .09 * t, t * 2 + k]); }
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + .4, q = .24 + rnd(k) * .08; g.ball(V(cos(a) * r * .36, sin(a) * r * .36, -1.2), q, k % 2 ? '#7fd8c8' : '#a8e8b0', undefined, V(1.25, .9, 1), 14); for (let j = 0; j < 7; j++) { const b = j * 2.4 + k, d = q * .16 * sqrt(j) * 2; g.ball(V(cos(a) * r * .36 + cos(b) * d, sin(a) * r * .36 + sin(b) * d * .7, -1.2 + sqrt(max(0, q * q - d * d)) * .98), q * .13, '#2f8f86', undefined, undefined, 6); } }
  },
  thicket(g, C, r) { // the roots. The tall weed is a real plant, so that it hides you like any other
    rock(g, r * .8, -1.6, '#3c4a40'); for (let k = 0; k < 10; k++) { const a = k * TAU / 10, x = cos(a), y = sin(a); g.tube(t => V(x * r * .92 * t - y * .2 * sin(t * 5), y * r * .92 * t + x * .2 * sin(t * 5), -1.25 - .25 * t), t => .13 * (1.05 - t * .8), 12, 7, '#4a3524', '#7a6a35'); }
    for (let k = 0; k < 14; k++) { const a = k * 2.4 + .4, d = r * .85 * sqrt((k + 1) / 15), x = cos(a), y = sin(a); g.tube(t => V(x * d + x * .5 * t, y * d + y * .5 * t, -1.35 + .75 * t), t => .13 * sin(PI * max(.06, t * .93)), 8, 6, '#1f6b45', k % 3 ? '#79c24a' : C[2][1], t => [-y, x, .1 * t, t * 2 + k], .3); }
  },
  spring(g, C, r) { // terraces round a glowing pool
    rock(g, r, -1.5, '#6a5a58'); for (let j = 0; j < 3; j++) ring(g, r * (.86 - j * .2), -1.35 + j * .14, .15, mix('#c8a078', C[0][0], .35), '#ffeccc', 44); g.ball(V(0, 0, -1.2), r * .42, '#ff9a5a', undefined, V(1, 1, .3), 18); g.ball(V(0, 0, -1.12), r * .28, '#ffe59a', undefined, V(1, 1, .4), 14);
    for (let k = 0; k < 9; k++) { const a = k * 2.4, d = r * (.12 + .035 * k); g.ball(V(cos(a) * d, sin(a) * d, -.85 + rnd(k) * .3), .06 + rnd(k + 3) * .05, '#fff8e0', [0, 1, .06, k], undefined, 7); }
  },
  thorns(g, C, r) { // a dark ball of coral with pale points on every side
    rock(g, r * .8, -.75, '#3a3150'); g.ball(V(0, 0, -.25), r * .62, mix(C[0][0], '#2a1838', .55), undefined, undefined, 18);
    const n = 46; for (let k = 0; k < n; k++) { const z = 1 - (k + .5) / n * 1.25, a = k * 2.39996, q = sqrt(max(0, 1 - z * z)), d = V(cos(a) * q, sin(a) * q, z), l = .42 + .16 * rnd(k); g.tube(t => d.clone().multiplyScalar(r * (.52 + l * t)).add(V(0, 0, -.25)), t => .1 * (1 - t) + .006, 4, 6, C[0][0], '#fffaf0'); }
  },
  anemone(g, C, r) { // a thick stalk with a crown of waving arms
    rock(g, r * .75, -1.1); g.tube(t => V(0, 0, -1.2 + 1.15 * t), t => r * (.62 - .16 * sin(t * PI)), 10, 18, mix(C[3 % C.length][0], '#3a1838', .3), C[3 % C.length][0]); g.ball(V(0, 0, -.08), r * .55, C[3 % C.length][1], undefined, V(1, 1, .3), 16); g.ball(V(0, 0, .05), r * .17, '#5a1a4a', undefined, V(1, 1, .4), 10);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 11; k++) { const a = (k + j * .33) * TAU / 11, x = cos(a), y = sin(a), l = r * (.36 + .1 * j), b = r * (.24 + .13 * j), tip = k % 2 ? '#fff27a' : C[1][1]; g.tube(t => V(x * (b + l * sin(t * 1.6)), y * (b + l * sin(t * 1.6)), .05 + (.75 - j * .2) * sin(t * 2.1)), t => .085 * (1.1 - t * .45), 9, 7, C[3 % C.length][0], tip, t => [-y, x, .16 * t, t * 2.2 + k + j]); const e = V(x * (b + l), y * (b + l), .05 + (.75 - j * .2) * sin(2.1)); g.ball(e, .095, tip, [-y, x, .16, 2.2 + k + j], undefined, 8); }
  },
  lantern(g, C, r) { // three bowed stems, each with a lamp
    rock(g, r, -.9, '#4a4560'); [[0, .5, .2], [2.1, .3, .17], [4.2, .15, .14]].forEach(([a, h, q], k) => { const x = cos(a) * r * .4, y = sin(a) * r * .4; g.tube(t => V(x * t * (1.6 - t * .4), y * t * (1.6 - t * .4), -.8 + (h + .6) * t), t => .12 * (1.1 - t * .5), 12, 8, C[4 % C.length][0], C[4 % C.length][1]); const p = V(x * 1.2, y * 1.2, h - .1); g.ball(p, q * 1.25, '#ffd76a', [0, 1, .03, k], undefined, 16); g.ball(p.clone().add(V(0, 0, q * .75)), q * .85, '#fffbe0', [0, 1, .03, k], undefined, 12); for (let j = 0; j < 6; j++) { const b = j * TAU / 6; g.tube(t => V(p.x + cos(b) * q * 1.33 * sin(t * PI), p.y + sin(b) * q * 1.33 * sin(t * PI), p.z - q * 1.33 * cos(t * PI)), () => .035, 10, 5, C[4 % C.length][0], C[4 % C.length][0], () => [0, 1, .03, k]); } });
  },

  star(g, C, r) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5, x = cos(a), y = sin(a); g.tube(t => V(x * r * t, y * r * t, -1.2 + .12 * sin(t * 2.6)), t => r * .27 * (1.05 - t * .72), 12, 9, C[0][0], C[0][1], undefined, .7); for (let j = 1; j < 6; j++) g.ball(V(x * r * j * .16, y * r * j * .16, -1.03 + .06 * sin(j * .5) - j * .018), r * .06 * (1.2 - j * .11), '#fffaf0', undefined, undefined, 7); } g.ball(V(0, 0, -1.18), r * .32, C[0][0], undefined, V(1, 1, .8), 14); },
  fan(g, C, r) { // a lacy fan lying in the current
    const c = C[1]; g.ball(V(-r * .8, 0, -1.4), r * .24, '#4a4560', undefined, V(1, 1, .7), 10); for (let k = 0; k < 11; k++) { const a = (k / 10 - .5) * 2.1, L = r * (1.6 + .16 * cos(k * 3)); g.tube(t => V(-r * .8 + cos(a) * L * t, sin(a) * L * t, -1.35 + .5 * t), t => .055 * (1.2 - t * .5), 12, 6, c[0], c[1], t => [0, 1, .07 * t, t * 2]); }
    for (let j = 2; j < 8; j++) g.tube(t => { const a = (t - .5) * 2.1, L = r * 1.6 * j / 7.6; return V(-r * .8 + cos(a) * L, sin(a) * L, -1.35 + .5 * j / 7.6); }, () => .034, 26, 5, c[0], c[0], () => [0, 1, .07 * j / 7.6, j * .26]);
  },
  shell(g, C, r) { g.tube(t => { const a = t * TAU * 2.6, d = r * (.08 + .62 * t * t + .1 * t); return V(cos(a) * d, sin(a) * d, -1.05 - .25 * t); }, t => r * (.07 + .25 * t * t), 90, 11, '#fff4e0', mix(C[0][0], '#ffd0b0', .45)); g.ball(V(0, 0, -.98), r * .12, '#fffaf0', undefined, undefined, 9); for (let k = 0; k < 15; k++) { const t = .35 + k * .043, a = t * TAU * 2.6, d = r * (.08 + .62 * t * t + .1 * t); g.ball(V(cos(a) * d, sin(a) * d, -1.05 - .25 * t + r * (.07 + .25 * t * t)), r * .055, C[2][0], undefined, undefined, 7); } },
  clam(g, C, r) { // open, with a pearl
    for (const s of [1, -1]) for (let k = 0; k < 9; k++) { const a = (k / 8 - .5) * 2.7; g.tube(t => V(-r * .5 + cos(a) * r * 1.25 * t, sin(a) * r * .95 * t, -1.35 + s * (s > 0 ? .95 * t - .2 * t * t : .12 * t)), t => r * .19 * (.3 + sin(t * 2.4) * .8), 9, 7, s > 0 ? C[3 % C.length][0] : mix(C[3 % C.length][0], '#ffffff', .2), '#fff0f6', undefined, .55); if (s > 0) break; }
    for (let k = 0; k < 9; k++) { const a = (k / 8 - .5) * 2.7; g.ball(V(-r * .5 + cos(a) * r * 1.15, sin(a) * r * .88, -1.2), r * .15, '#fff0f6', undefined, V(1, 1, .7), 9); } g.ball(V(-r * .05, 0, -1.2), r * .5, '#ff9fb8', undefined, V(1.1, 1, .35), 16); g.ball(V(0, 0, -.86), r * .27, '#fffdf6', undefined, undefined, 18); g.ball(V(-.06, .07, -.68), r * .1, '#ffffff', undefined, undefined, 8);
  },
  bulbs(g, C, r) { for (let k = 0; k < 9; k++) { const a = k * 2.4, d = r * .27 * sqrt(k), x = cos(a) * d, y = sin(a) * d, h = .75 - .05 * k, q = r * (.24 - k * .011); g.tube(t => V(x * (.5 + .5 * t), y * (.5 + .5 * t), -1.6 + h * t), t => .05, 6, 6, '#2f6d58', '#98d8b8', t => [1, 0, .07 * t, t + k]); g.ball(V(x, y, -1.6 + h), q, k % 2 ? '#7dffe0' : '#c8fff0', [1, 0, .07, 1 + k], undefined, 12); g.ball(V(x - q * .25, y + q * .25, -1.6 + h + q * .75), q * .34, '#ffffff', [1, 0, .07, 1 + k], undefined, 7); } },
  crystal(g, C, r) { g.ball(V(0, 0, -1.6), r * .7, '#4a4560', undefined, V(1, 1, .4), 12); [[0, 0, 1.15, .27], [1, .5, .8, .2], [2.3, .52, .95, .22], [3.6, .46, .7, .19], [4.9, .54, .85, .2], [5.7, .75, .5, .14]].forEach(([a, d, h, w], k) => { const x = cos(a) * d * r, y = sin(a) * d * r, c = C[(k + 3) % C.length]; g.tube(t => V(x * (1 + .55 * t), y * (1 + .55 * t), -1.6 + h * t), t => r * w * (t < .7 ? 1 : max(.02, (1 - t) / .3)), 10, 6, c[0], '#ffffff'); }); },
  bubbles(g, C, r) { g.tube(t => V(0, 0, -1.75 + .8 * t), t => r * (.75 - .42 * t), 8, 14, '#4a4055', '#9a8a94'); ring(g, r * .36, -.95, .1, '#c8b0a0', '#f4e0d0', 24); g.ball(V(0, 0, -1), r * .28, '#1a2a3a', undefined, V(1, 1, .3), 12); for (let k = 0; k < 7; k++) { const a = k * TAU / 7; g.ball(V(cos(a) * r * .72, sin(a) * r * .72, -1.65), r * .18, '#6a5a66', undefined, V(1, 1, .7), 8); } },
  statue(g, C, r) { g.tube(t => V(0, 0, -1.9 + .45 * t), t => r * (1 - .12 * t), 5, 30, '#4f5560', '#8a919c'); g.ball(V(0, 0, -1.5), r * .87, '#7d8590', undefined, V(1, 1, .12), 26); ring(g, r * .9, -1.44, .07, C[0][0], C[0][1], 50); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + .2; g.ball(V(cos(a) * r * .9, sin(a) * r * .9, -1.4), .1, '#ffe27a', undefined, undefined, 8); } },
};

const made = new Map();   // one mesh of each kind in each set of colours is enough, however many stand in the reef
export function structureGeometry(t, coral) { const C = coral || HOMECORAL, id = t + JSON.stringify(C); if (!made.has(id)) { if (made.size > 60) made.clear(); const g = new Parts(); SHAPES[t](g, C, KINDS[t].r); made.set(id, g.build()); } return made.get(id); }

// one cell carved in stone: the same body, surface, parts and trims, without its colours
const stony = look => ({ ...look, a: '#c4ccd4', b: '#8d97a4', c: '#a8b0ba', pat: 0, op: 1, skin: look.skin > 1 ? look.skin : 0, ec: null, parts: look.parts.map(p => ({ ...p })) });

const carve = m => { const C = m.geo.limbs.attributes.color; if (!m.geo.own) return; for (let i = 0; i < C.count; i++) { const k = .25 + .55 * (C.getX(i) * .3 + C.getY(i) * .55 + C.getZ(i) * .15); C.setXYZ(i, k * .92, k * .97, k * 1.04); } C.needsUpdate = true; m.eyeMat.uniforms.uFog.value = .72; };
/** Something you built, as an object to put in the scene, in body lengths. */
export class Structure {
  constructor(o, coral) {
    this.o = o; this.g = new THREE.Group(); this.mat = limbMaterial({ rigid: true }); this.mat.uniforms.uFog.value = .05; this.g.add(new THREE.Mesh(structureGeometry(o.t, coral), this.mat));
    if (o.t === 'statue' && o.look) { const m = this.cell = new CellModel(stony(o.look)); m.still = true; carve(m); this.g.add(m.group); }
    this.place(); this.up = 1;
  }
  place() { this.g.position.set(this.o.x || 0, this.o.y || 0, 0); this.g.rotation.z = this.o.a || 0; }
  // k = how far it has risen from below, dull = how blunt it is
  update(time, k = 1, dull = 0, flash = 0) { this.mat.uniforms.uPhase.value = time * 1.3 + (this.o.x || 0); this.mat.uniforms.uFog.value = .05 + dull * .45; this.mat.uniforms.uFlash.value = flash; const s = 1 - dull * .14; this.g.scale.set(s, s, s * Math.max(.05, k)); this.g.position.z = -2.2 * (1 - k); if (this.cell) { this.cell.blink = 9; this.cell.update(0, KINDS.statue.r * .62, 0, 0, 0, 0, 0); this.cell.group.position.z = -.95; } }
  dispose() { this.g.removeFromParent(); this.mat.dispose(); this.cell?.dispose(); }
}
