// The shapes of the parts whose behaviour is in powers.js. cell.js uses them the same way as its own.
import * as THREE from '../vendor/three.module.min.js';
import { edge } from './cell.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, { sin, cos, PI, pow, min, max } = Math;
// a small frame at the attachment point: u runs outwards, v along the body, z towards the viewer
function frame(look, a) {
  const e = edge(look, a), m = Math.hypot(e.x, e.y), x = e.x / m, y = e.y / m, q = a < 0 ? -1 : 1;
  return { x, y, q, at: (u, v, z = 0) => V(e.x * .92 + x * u - y * v * q, e.y * .92 + y * u + x * v * q, z) };
}
const ring = (g, f, R, r, c0, c1 = c0, wave) => g.tube(t => f(cos(t * TAU) * R, sin(t * TAU) * R), () => r, 26, 7, c0, c1, wave);

export const MODELS = {
  whirl(g, look, a) {
    const { at, x, y } = frame(look, a);
    for (const s of [1, -1]) {
      g.tube(t => at(.42 * t, s * (.1 + .24 * t), .1), t => .1 + .13 * t * t, 9, 12, look.b, '#ffd27a');
      g.ball(at(.41, s * .34, .1), .19, '#7a2440', [x, y, .01, 0], V(.5, 1, 1));
      for (let k = 0; k < 16; k++) { const q = k / 16 * TAU, c = cos(q), d = sin(q); g.tube(t => at(.42 + .16 * t, s * .34 + c * (.22 + .17 * t), .1 + d * (.22 + .17 * t)), t => .026 * (1 - t * .6), 4, 5, '#ffe7a8', '#ffffff', t => [-y, x, .075 * t, q * 2 * s]); }
    }
  },
  skirt(g, look, a) {
    for (const [k, w, c0, c1, z] of [[1.05, .13, look.b, '#9fe8ff', .05], [1.2, .11, '#5fc4f0', '#eafcff', -.02]]) g.tube(t => { const p = edge(look, a + (a < 0 ? -1 : 1) * (t - .5) * 1.75).multiplyScalar(k); p.z = z + .07 * sin(t * 32); return p; }, t => w * pow(sin(PI * min(.985, max(.015, t))), .45), 54, 8, c0, c1, t => { const q = a + (a < 0 ? -1 : 1) * (t - .5) * 1.75; return [cos(q), sin(q), .06 * k * sin(PI * t), t * 13]; }, .3);
  },
  // folded back along the body, until something bites nearby
  quill(g, look, a, part) {
    const q = a < 0 ? -1 : 1, up = part?.up?.[q]; for (let k = 0; k < 9; k++) { const { at, x, y } = frame(look, a + q * (k / 8 - .5) * 1.05), l = (.5 + .28 * sin(k / 8 * PI)) * (up ? 1.15 : 1), out = up ? 1.05 : .55, back = up ? .12 : .8, z = k % 2 ? .2 : 0; g.ball(at(.03, 0, z), .062, look.b, undefined, undefined, 8); for (let j = 0; j < 4; j++) { const f = t => { const s = (j + t) / 4; return at(l * s * out, l * back * s * s, z); }, c = j % 2 ? '#3a2a3f' : '#fff0cf'; g.tube(f, t => .042 * (1 - (j + t) / 4) + .005, 3, 7, c, c, t => [-y * q, x * q, .06 * (j + t) / 4, k * .3]); } }
  },
  // a false head on a string of beads
  decoy(g, look, a, part) {
    const { at, x, y, q } = frame(look, a), w = t => [-y, x, .12 * t, t * 3];
    for (let k = 0; k < (part?.off?.[q] ? 1 : 4); k++) g.ball(at(.05 + k * .19, 0, 0), .15 - k * .018, k % 2 ? '#ffc18a' : look.b, w(k / 5)); ring(g, (c, s) => at(.15, c, s), .13, .028, '#fff3d6');
    if (part?.off?.[q]) return;   // only the stump is left until it grows back
    g.ball(at(.93, 0, 0), .3, '#ff8f7a', w(1), V(1, .95, .85), 18); for (const s of [1, -1]) { g.ball(at(1, s * .15, .19), .125, '#fffdf4', w(1), undefined, 12); g.ball(at(1.03, s * .16, .29), .06, '#1b1230', w(1), undefined, 9); }
    g.tube(t => at(1.2 - .05 * sin(t * PI), (t - .5) * .22, .12), () => .02, 8, 6, '#7a2440', '#7a2440', () => w(1));
  },
  plume(g, look, a) {
    const { at, x, y } = frame(look, a), P = t => at(.95 * t, .28 * t * t, .1 + .12 * t), w = t => [-y, x, .1 * t, t * 3];
    g.tube(P, t => .055 * (1 - t * .6), 16, 7, look.b, '#ffb3e6', w); for (let k = 0; k < 7; k++) for (const s of [1, -1]) { const t0 = .28 + k * .11, p = P(t0), l = .3 * (1 - k * .09), e = at(.95 * t0 + l * .55, .28 * t0 * t0 + s * l, .1 + .12 * t0); g.tube(t => p.clone().lerp(e, t), t => .026 * (1 - t * .4), 3, 6, '#ff9fdc', '#ffd6f2', () => w(t0)); g.ball(e, .042, '#fff27a', w(t0), undefined, 7); }
  },
  whisker(g, look, a) {
    const q = a < 0 ? -1 : 1; for (let k = 0; k < 6; k++) { const { at, x, y } = frame(look, a + q * (k / 5 - .5) * 1.15), l = .95 - .1 * k; g.ball(at(.03, 0, .06), .085, '#ffe27a', undefined, undefined, 10); g.tube(t => at(l * t, -.22 * t * t + .12 * k * t * t, .06 + .08 * t), t => .03 * (1 - t * .75), 14, 6, look.b, '#fffbe0', t => [-y, x, .15 * t, t * 4 + k * .7]); }
  },
};
