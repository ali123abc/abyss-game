// The shapes of trims and eye styles, which are only for looks. Names and places are in style.js. cell.js puts them on the body.
import * as THREE from '../vendor/three.module.min.js';
import { Parts, bodyPoint, edge } from './cell.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, { sin, cos, PI, sqrt, sign } = Math;
const pale = (c, k = .5) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString();
// a small frame at the attachment point: u runs outwards, v towards the back, z towards the viewer
function frame(look, a) { const e = edge(look, a), m = Math.hypot(e.x, e.y), x = e.x / m, y = e.y / m, q = a < 0 ? -1 : 1; return { x, y, at: (u, v, z = 0) => V(e.x * .92 + x * u - y * v * q, e.y * .92 + y * u + x * v * q, z) }; }
// a place on the back of the cell. d goes from 0 in the middle to 1 at the edge
const top = (look, a, d) => bodyPoint(look, V(cos(a) * d, sin(a) * d, sqrt(1 - d * d)));
const SPOTS = [[0, .74, 1], [.34, .6, .75], [-.36, .64, .85], [.12, .44, .6], [-.16, .87, .55], [.5, .82, .6], [-.58, .8, .5]];

export const TRIM_SHAPES = {
  pearls(g, look, a) { for (let k = 0; k < 7; k++) { const e = edge(look, a + (k - 3) * .15).multiplyScalar(1.01); g.ball(V(e.x, e.y, .16), .085 - .008 * Math.abs(k - 3), k % 2 ? '#fff8ea' : pale(look.b, .55), undefined, undefined, 9); } },
  threads(g, look, a) { const { at, x, y } = frame(look, a); for (let k = 0; k < 3; k++) { const s = (k - 1) * .16; g.tube(t => at((1.15 - .2 * k) * t, s + .45 * t * t, -.02 + .05 * k), t => .032 * (1 - t * .7), 14, 5, look.b, look.a, t => [-y, x, .2 * t, t * 4 + k * .9]); } },
  curl(g, look, a) {
    const { at, x, y } = frame(look, a), path = t => { if (t < .45) return at(t * 1.1, 0, .08); const w = (t - .45) / .55 * TAU * 1.15, r = .19 * (1 - (t - .45) * .95); return at(.495 + sin(w) * r, .19 - cos(w) * r, .08 + .1 * (t - .45)); };
    g.tube(path, t => .062 * (1 - t * .6), 34, 7, look.b, look.a, t => [-y, x, .05 * t, t * 2]);
  },
  rosette(g, look, a) { const { at, x, y } = frame(look, a), w = [x, y, .015, 0]; for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; g.ball(at(.14 + cos(q) * .13, sin(q) * .13, .2), .1, k % 2 ? look.b : pale(look.b, .35), w, V(1, 1, .55), 9); } g.ball(at(.14, 0, .25), .075, '#ffe58a', w, undefined, 9); },
  leaves(g, look, a) { const { at, x, y } = frame(look, a); for (const [v, l] of [[0, .62], [.42, .48], [-.42, .48]]) g.tube(t => at(l * t, v * t, .05), t => .15 * sin(PI * Math.min(.97, .06 + t * .9)) + .012, 9, 7, look.b, pale(look.a, .15), t => [-y, x, .08 * t, t * 2 + v * 3], .28); },
  fan(g, look, a) { const q = sign(a) || 1; for (let k = 0; k < 5; k++) { const { at, x, y } = frame(look, a + q * (k - 2) * .16), l = .4 - .06 * Math.abs(k - 2); g.tube(t => at(l * t, .1 * t, .03), t => .12 * sqrt(1 - t * .55), 6, 8, look.b, pale(look.b, .45), t => [-y, x, .07 * t, k * .6], .22); g.ball(at(l, .1, .03), .085, pale(look.b, .45), [-y, x, .07, k * .6], V(1, 1, .3), 8); } },
  freckles(g, look, a) { for (const [da, d, s] of SPOTS) g.ball(top(look, a + da, d), .075 * s, look.b, undefined, V(1, 1, .6), 8); },
  bright(g, look, a) { const lit = new THREE.Color(look.b).lerp(new THREE.Color('#ffffff'), .3).multiplyScalar(7); SPOTS.slice(0, 5).forEach(([da, d, s]) => { const p = top(look, a + da * .9, d); g.ball(p, .1 * s, lit, undefined, V(1, 1, .7), 9); }); },
};

/* ---------- eyes ---------- */
// the white of the eye and the part that looks around. es = its style, ec = the colour of the ring round the pupil, lid = the eyelid's colour
export function eyeShapes(es = 0, ec = '', lid = '#888888') {
  const white = new Parts(), pupil = new Parts(), ink = '#1b1230', iris = ec || (es === 4 ? '#ffd25e' : es === 1 || es === 2 ? '#ffe58a' : '');
  white.ball(V(), 1, es === 6 ? ec || '#2a1c44' : '#fffdf4', undefined, undefined, 16);
  if (es === 6) { pupil.ball(V(-.26, .3, .86), .24, '#ffffff', undefined, V(1, 1, .5), 9).ball(V(.28, -.26, .9), .11, '#ffffff', undefined, V(1, 1, .5), 7); return { white: white.build(), pupil: pupil.build() }; }
  if (iris) pupil.ball(V(0, 0, .64), .74, iris, undefined, V(1, 1, .54), 16);
  const dot = (x, y, r, sx, sy) => pupil.ball(V(x, y, .76), r, ink, undefined, V(sx, sy, .62 * .5 / r), 14);
  if (es === 1) dot(0, 0, .6, .34, 1.05); else if (es === 2) dot(0, 0, .6, 1.08, .42);
  else if (es === 3) { dot(0, 0, .27, 1, 1); for (let k = 0; k < 5; k++) { const q = PI / 2 + k / 5 * TAU; pupil.tube(t => V(cos(q) * .6 * t, sin(q) * .6 * t, .98 - .16 * t * t), t => .19 * (1 - t) + .02, 5, 7, ink, ink); } }
  else if (es === 4) { pupil.tube(t => V(cos(t * TAU) * .46, sin(t * TAU) * .46, .93), () => .1, 24, 7, ink, ink); dot(0, 0, .2, 1, 1); }
  else dot(0, 0, iris ? .46 : .56, 1, 1);
  pupil.ball(V(-.2, .24, 1.05), .16, '#ffffff', undefined, V(1, 1, .6), 8);
  if (es === 5) white.tube(t => { const q = PI * (.02 + .96 * t); return V(cos(q) * .98, .34 + sin(q) * .1, .52 * sin(q)); }, () => .2, 14, 8, lid, lid).ball(V(0, .42, .1), 1, lid, undefined, V(1.02, .68, 1.12), 16);
  return { white: white.build(), pupil: pupil.build() };
}
