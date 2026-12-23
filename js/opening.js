// Chapter 1, The Awakening: a slow approach to a rock on the seabed, and the first cell hatching out of it.
// Self-contained. It needs a renderer and a cell design, and tells its owner when to show words and when it is over.
// Here z is up and the camera ends directly over the cell, framed the way the game frames it, so the game can fade in on top.
import * as THREE from '../vendor/three.module.min.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { WATER, SPECIES } from './data.js';
import { CellModel, Parts, waterColor } from './cell.js';

/* ---------- the script: when things happen, in seconds ---------- */
export const LENGTH = 43;
export const LINES = [[3, 7.5, 'Four billion years ago'], [36.5, 41.5, 'You are the first.']];
const STIR = 11.2, SHADOW = [12.6, 19.4], BEAT = 18.6, PUSHES = [20.6, 22.9, 25], HATCH = 27.2, WAKE = 29.8, LEAVE = 33.4;
const FOV = 38, TILT = .3, ROCK = V(0, 0, .72), SIZE = 1.3;

/* ---------- small helpers ---------- */
function V(x = 0, y = 0, z = 0) { return new THREE.Vector3(x, y, z); }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const row = (b, c) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * .15;
// a smooth path through timed points: keys are [time, x, y, z]
function track(keys) {
  const slope = (i, c) => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i + 1)]; return i === 0 || i === keys.length - 1 ? 0 : (b[c] - a[c]) / (b[0] - a[0]); };
  return t => {
    const last = keys.length - 1; if (t <= keys[0][0]) return V(...keys[0].slice(1)); if (t >= keys[last][0]) return V(...keys[last].slice(1));
    let i = 0; while (keys[i + 1][0] < t) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], s = (t - a[0]) / h, q = s * s, c = q * s;
    return V(...[1, 2, 3].map(n => a[n] * (2 * c - 3 * q + 1) + slope(i, n) * h * (c - 2 * q + s) + b[n] * (3 * q - 2 * c) + slope(i + 1, n) * h * (c - q)));
  };
}

const eyePath = track([[0, -7, -25, 4.2], [8, -4.4, -15.5, 2.7], [15, -1.6, -8.4, 1.9], [20.5, -.5, -5.7, 1.9], [27, .45, -4.7, 2.35], [30, .5, -4.3, 2.65], [34, .1, -4.9, 3.1], [40, 0, -6, 8]]);
const aimPath = track([[0, -1.5, 0, 2.4], [8, -.6, 0, 1.5], [15, 0, 0, 1], [27, 0, 0, .95], [30, 0, 0, 1.15], [34, 0, 0, 1.5], [40, .3, .6, 7]]);
const cellPath = track([[0, 0, .1, .72], [HATCH, 0, .1, .72], [HATCH + 1.6, 0, .02, .95], [LEAVE - .6, 0, -.05, 1.02], [LEAVE + .6, .1, -.45, 1.45], [35.6, 1.25, -.9, 2.7], [37.6, 1.7, .5, 5], [39.8, .6, 1.5, 7.6], [LENGTH, 0, 1.9, 9]]);

/* ---------- shapes ---------- */
const groundAt = (x, y) => { const d = Math.hypot(x, y), far = ease(3, 26, d); return (fbm(x * .16 + 5, y * .16, 1) - .45) * 2.6 * far + (noise(x * .7, y * .7, 4) - .5) * .22 * ease(.8, 4, d) + Math.pow(Math.max(0, d - 26) / 30, 1.6) * 9 * fbm(x * .06, y * .06 + 9, 2); };

// boulders are cut by random flat planes and then roughened, which gives believable stone
function boulder(rnd, flat = .85) {
  const cuts = Array.from({ length: 17 }, () => { const z = rnd() * 2 - 1, a = rnd() * 6.283, q = Math.sqrt(1 - z * z); return { n: V(q * Math.cos(a), q * Math.sin(a), z), h: .8 + rnd() * .3 }; }), o = rnd() * 50;
  return d => { let s = Math.exp(-15 * 1.14); for (const c of cuts) { const k = d.dot(c.n); if (k > .25) s += Math.exp(-15 * c.h / k); } return (-Math.log(s) / 15) * (1 + (fbm(d.x * 2.2 + o, d.y * 2.2, d.z * 2.2) - .5) * .28) * (1 - (1 - flat) * d.z * d.z); };
}
function stoneGeometry(radius, detail = 14) {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, C = new Float32Array(P.count * 3), N = g.attributes.normal, d = V();
  const at = v => v.clone().multiplyScalar(radius(v));
  for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).normalize(); const p = at(d), n = normalAt(at, d); P.setXYZ(i, p.x, p.y, p.z); N.setXYZ(i, n.x, n.y, n.z); C.fill(1, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
function normalAt(at, d) { const u = V().crossVectors(Math.abs(d.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), d).normalize(), v = V().crossVectors(d, u), e = .02, p = at(d); return at(d.clone().addScaledVector(u, e).normalize()).sub(p).cross(at(d.clone().addScaledVector(v, e).normalize()).sub(p)).normalize(); }

// The hatching rock is one boulder already divided into pieces that fit together exactly, like eggshell.
function shellPieces(rnd) {
  const radius = boulder(random(21), .9), seeds = [], N = 19;
  for (let i = 0; i < N; i++) { const z = 1 - (i + .5) / N * 2, q = Math.sqrt(1 - z * z), a = i * 2.39996 + rnd() * .5; seeds.push(V(q * Math.cos(a) + (rnd() - .5) * .3, q * Math.sin(a) + (rnd() - .5) * .3, z + (rnd() - .5) * .2).normalize()); }
  const warp = d => V(d.x + (noise(d.x * 3.4, d.y * 3.4, d.z * 3.4) - .5) * .42 + (noise(d.x * 11, d.y * 11, d.z * 11) - .5) * .1, d.y + (noise(d.x * 3.4 + 20, d.y * 3.4, d.z * 3.4) - .5) * .42 + (noise(d.x * 11 + 9, d.y * 11, d.z * 11) - .5) * .1, d.z + (noise(d.x * 3.4, d.y * 3.4 + 40, d.z * 3.4) - .5) * .42).normalize();
  const outer = d => d.clone().multiplyScalar(radius(d) * SIZE), source = V(.2, -.75, .62).normalize();
  return seeds.map(s => {
    const u = V().crossVectors(Math.abs(s.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), s).normalize(), v = V().crossVectors(s, u);
    const border = a => { const t = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); let best = 1.4, who = -1; seeds.forEach((o, j) => { if (o === s) return; const k = t.dot(o); if (k > 1e-4) { const r = Math.atan((1 - s.dot(o)) / k); if (r < best) { best = r; who = j; } } }); return { a, r: best, who, t }; };
    // follow the outline, adding a point exactly at every corner so neighbouring pieces leave no hole
    const line = []; for (let i = 0; i < 110; i++) { const a = border(i / 110 * 6.28319), b = border((i + 1) / 110 * 6.28319); line.push(a); if (a.who !== b.who) { let lo = a.a, hi = b.a; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (border(m).who === a.who) lo = m; else hi = m; } line.push(border(lo)); } } line.push(line[0]);
    const pos = [], nor = [], own = [], col = [], edge = [], idx = [], W = line.length, RINGS = 12, WALL = 4;
    const add = (p, n, c, e, t) => { pos.push(p.x, p.y, p.z); own.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c, c, c); edge.push(e, t); };
    const grid = (base, rows, flip) => { for (let i = 0; i < rows; i++) for (let j = 0; j < W - 1; j++) { const a = base + i * W + j, b = a + W; if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); } };
    const inner = p => p.clone().multiplyScalar(.8 + .05 * noise(p.x * 5, p.y * 5, p.z * 5));
    for (const side of [0, 1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= RINGS; i++) for (const q of line) { const f = i / RINGS, r = q.r * f, d = warp(s.clone().multiplyScalar(Math.cos(r)).addScaledVector(q.t, Math.sin(r))), p = outer(d), n = normalAt(outer, d); if (side) add(inner(p), n.negate(), .5, 9, 9); else add(p, n, 1, q.r - r, d.angleTo(source) / 2.6 + noise(d.x * 4, d.y * 4, d.z * 4) * .18); }
      grid(base, RINGS, !!side);
    }
    const base = pos.length / 3; for (let i = 0; i <= WALL; i++) for (const q of line) { const d = warp(s.clone().multiplyScalar(Math.cos(q.r)).addScaledVector(q.t, Math.sin(q.r))), p = outer(d), f = i / WALL, n = p.clone().sub(outer(warp(s))).projectOnPlane(d).normalize(); add(p.clone().lerp(inner(p), f), n, mix(.85, .5, f), 9, 9); } grid(base, WALL, true);
    const c = outer(warp(s)).multiplyScalar(.9); for (let i = 0; i < pos.length; i += 3) { pos[i] -= c.x; pos[i + 1] -= c.y; pos[i + 2] -= c.z; }
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('aO', f(own, 3)); g.setAttribute('color', f(col, 3)); g.setAttribute('aE', f(edge, 2)); g.setIndex(idx);
    return { g, c, dir: warp(s) };
  });
}

/* ---------- shaders ---------- */
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const NOISE = `
  float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.);
    return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }`;
// the colour of open water in any direction; distant things fade into exactly this
const SEA = `uniform vec3 uDeep,uMid,uHigh; vec3 sea(vec3 d){ vec3 c=mix(uDeep,uMid,smoothstep(-.35,.75,d.z)); return c+uHigh*pow(max(dot(d,normalize(vec3(-.35,.62,.7))),0.),5.)*.7; }
  uniform float uEnd,uAsp; uniform vec2 uRes; uniform vec3 uG0,uG1,uG2;
  vec3 water(vec3 dir,float t){ vec3 c=sea(dir); if(uEnd<=0.) return c; vec2 v=gl_FragCoord.xy/uRes*2.-1., u=vec2(v.x*uAsp,v.y); float r=clamp(length(u-vec2(-.75*uAsp,.95))/(1.2+uAsp),0.,1.); vec3 g=mix(mix(uG0,uG1,smoothstep(-.05,.5,r)),uG2,smoothstep(.4,1.05,r));
    g=mix(g,uG2*.85,smoothstep(.45,.8,n3(vec3(u*1.6,t*.05)))*.45); g+=uG0*smoothstep(.5,.85,n3(vec3(u*1.7+5.,t*.06)))*.09; g*=1.-.42*pow(length(v*vec2(.75,.8)),2.6); return mix(c,g,uEnd); }`;

export class Opening {
  /**
   * renderer: a THREE.WebGLRenderer to draw with (its settings are put back by dispose)
   * cell: the design that hatches, as made by startCell()
   * sound: the game's Sound, or null
   * half: how much water the last frame shows above and below the cell, in cell radii
   * onLine(text): show these words, or hide them when empty.  onEnd(): the scene is over
   */
  constructor({ renderer, cell, sound = null, half = 9.5, calm = false, onLine = () => {}, onEnd = () => {} }) {
    Object.assign(this, { renderer, sound, calm, onLine, onEnd }); this.half = half; this.t = 0; this.done = false; this.line = ''; this.cue = 0;
    this.kept = { exposure: renderer.toneMappingExposure, mapping: renderer.toneMapping, water: waterColor.value.clone() };
    renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 400); this.cam.up.set(0, 0, 1);
    const color = c => ({ value: new THREE.Color(c) });
    this.u = { uT: { value: 0 }, uDeep: color('#000'), uMid: color('#000'), uHigh: color('#000'), uFog: { value: .05 }, uKey: { value: 1 }, uLamp: { value: V() }, uLampC: color('#ffc46b'), uGlow: { value: 0 }, uCrack: { value: 0 }, uSeam: { value: 0 }, uLeak: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uEnd: { value: 0 }, uAsp: { value: 1 }, uPx: { value: 1 }, uG0: color(WATER[0][0]), uG1: color(WATER[0][1]), uG2: color(WATER[0][2]), uRocks: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
    this.makeWater(); this.makeSeabed(); this.makeRock(); this.makeCell(cell); this.makeOthers(); this.makeDust(); this.makeCues();
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .8, .8); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.scene.traverse(o => { o.frustumCulled = false; });
  }

  /* ---------- building the scene ---------- */
  material(kind = {}) {
    const defines = {}; for (const k in kind) defines[k] = 1;
    return new THREE.ShaderMaterial({ defines, uniforms: this.u, side: kind.SHELL || kind.SWAY ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: `attribute vec3 color; varying vec3 vP,vN,vC,vO; uniform float uT;
        #ifdef SHELL
          attribute vec3 aO; attribute vec2 aE; varying vec2 vE;
        #endif
        #ifdef SWAY
          attribute vec4 aW;
        #endif
        void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
        #ifdef SWAY
          p.xy+=aW.xy*sin(uT*.9-aW.w+instanceMatrix[3].x)*aW.z;
        #endif
        #ifdef USE_INSTANCING
          p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
        #endif
          vec4 w=modelMatrix*p; vP=vO=w.xyz; vN=mat3(modelMatrix)*n; vC=color;
        #ifdef SHELL
          vO=aO; vE=aE;
        #endif
          gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vP,vN,vC,vO; uniform float uT,uFog,uKey,uGlow,uCrack,uSeam,uLeak; uniform vec3 uLamp,uLampC; uniform vec4 uRocks[16]; ${NOISE} ${SEA}
        #ifdef SHELL
          varying vec2 vE;
        #endif
        float rough(vec3 p){
        #ifdef GROUND
          float r=sin(p.x*2.2+p.y*7.+n3(p*.7)*7.)*.5+.5; return n3(p*3.)*.5+r*.34+n3(p*17.)*.2;
        #else
          return n3(p*4.)*.55+n3(p*11.)*.3+n3(p*27.)*.17;
        #endif
        }
        float caustic(vec2 p){ p+=vec2(n3(vec3(p*.8,uT*.22)),n3(vec3(p*.8+9.,uT*.2)))*1.5; return pow(1.-abs(sin(p.x*1.7+uT*.13)*sin(p.y*1.7-uT*.11)),6.); }
        void main(){ vec3 N=normalize(vN), E=cameraPosition-vP; float far=length(E); E/=far;
        #ifdef SWAY
          if(!gl_FrontFacing) N=-N;
        #endif
        #ifndef SWAY
          float e=.02, a=rough(vO); vec3 g=vec3(rough(vO+vec3(e,0.,0.)),rough(vO+vec3(0.,e,0.)),rough(vO+vec3(0.,0.,e)))-a; g/=e; g-=N*dot(g,N); N=normalize(N-g*.085*exp(-far*.05));
        #else
          float a=.5;
        #endif
        #ifdef GROUND
          vec3 c=mix(vec3(.20,.17,.15),vec3(.46,.40,.33),a)*vC;
        #elif defined(SWAY)
          vec3 c=vC;
        #else
          vec3 c=mix(vec3(.10,.105,.115),vec3(.36,.33,.31),smoothstep(.2,.85,a))*vC; c=mix(c,vec3(.34,.17,.10),smoothstep(.56,.8,n3(vO*2.3+4.))*.45);
          c=mix(c,vec3(.45,.40,.33),smoothstep(.55,.95,N.z+(a-.5)*.7)*.75*step(.9,vC.x));
        #endif
          float open=1.;
        #ifdef GROUND
          for(int i=0;i<16;i++){ vec4 r=uRocks[i]; if(r.w<=0.) continue; float d=length(vP.xy-r.xy)/r.w; open*=1.-.78*smoothstep(1.55,.75,d); }
        #endif
          vec3 L=normalize(vec3(-.45,.6,.75)); float d=max(dot(N,L),0.), light=caustic(vP.xy*.9+vP.z*.4);
          vec3 lit=(mix(uDeep,uMid,N.z*.5+.5)*2.9+vec3(.02,.03,.04))*open+(uMid*1.4+uHigh*1.1)*d*(.55+light*1.5)*uKey*mix(.4,1.,open);
          lit+=uHigh*pow(1.-max(dot(N,E),0.),3.)*max(N.z*.5+.6,0.)*.45*uKey;
          vec3 to=uLamp-vP; float q=length(to); to/=max(q,.001); float wrap=.15;
        #ifdef SHELL
          wrap=.02;
        #endif
          float lamp=uGlow*(max(dot(N,to),0.)*.85+wrap)*2.3/(1.+q*q*1.5);
        #ifndef SHELL
          lamp*=uLeak;
        #endif
          lit+=uLampC*lamp;
          c*=lit;
        #ifdef SHELL
          float grow=smoothstep(0.,.12,uCrack-vE.y), w=.012+.022*uCrack*n3(vO*9.); float line=grow*smoothstep(w,w*.35,vE.x), halo=grow*exp(-vE.x*13.);
          c=mix(c,vec3(.01),line*.8*uSeam); c+=uLampC*(line*2.2+halo*.16)*uGlow*uSeam;
        #endif
          float f=1.-exp(-pow(far*uFog,1.4)); c=mix(c,water(-E,uT),f); gl_FragColor=vec4(clamp(c,0.,30.),1.); ${END} }` });
  }
  makeWater() {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...this.u, uInv: this.inv = { value: new THREE.Matrix4() } },
      vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: `varying vec2 v; uniform mat4 uInv; uniform float uT; ${NOISE} ${SEA}
        void main(){ vec4 p=uInv*vec4(v,1.,1.); gl_FragColor=vec4(water(normalize(p.xyz/p.w-cameraPosition),uT),1.); ${END} }` })); quad.renderOrder = -100; this.scene.add(quad);
    // slow shafts of light from far above
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'varying vec2 v; varying float s; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); s=modelMatrix[3].x; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec2 v; varying float s; uniform float uT,uKey,uEnd; uniform vec3 uHigh; ${NOISE} void main(){ float x=abs(v.x*2.-1.), k=n3(vec3(v.x*5.+s,uT*.12,s)); float o=smoothstep(1.,0.,x)*smoothstep(0.,.3,v.y)*k*(.6+.4*sin(uT*.21+s)); gl_FragColor=vec4(uHigh*o*.42*uKey*(1.-uEnd),1.); ${END} }` });
    for (const [x, y, w] of [[-9, 9, 5], [-4, 14, 3.4], [2.2, 6, 2.6], [7, 17, 6], [14, 12, 4], [-17, 20, 7]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 34), mat); m.position.set(x, y, 15); m.rotation.set(Math.PI / 2, .3, 0, 'YXZ'); m.renderOrder = 20; this.scene.add(m); }
  }
  makeSeabed() {
    const rings = 120, around = 150, p = [], c = [], idx = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= around; j++) { const r = 95 * Math.pow(i / rings, 2.3), a = j / around * 6.28319, x = Math.cos(a) * r, y = Math.sin(a) * r; p.push(x, y, groundAt(x, y)); const k = .8 + .35 * noise(x * .4, y * .4, 8); c.push(k, k, k); if (i < rings && j < around) { const q = i * (around + 1) + j, m = q + around + 1; idx.push(q, m, q + 1, q + 1, m, m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); this.scene.add(new THREE.Mesh(g, this.material({ GROUND: 1 })));
    const rnd = random(5), dummy = new THREE.Object3D(), clear = (x, y) => Math.hypot(x, y) > 2.4 && !(y < -1 && Math.abs(x - y * .27) < 2.2);   // keep the camera's way open
    // ordinary rocks around the one that matters. A few large ones are placed by hand to frame the approach
    const spots = [[-8.2, -13.5, 1.9], [.6, -17.5, 1.25], [4.4, -3.4, 1.15], [-4.3, 2.6, 1.7], [3.7, 4.2, 1.45], [-7.5, -3.5, 1.2], [8.5, 3, 2.9], [-10.5, 8, 3.4], [2, 12, 2.4], [6.2, -9, 1.5], [-3, -6.5, .0]].filter(s => s[2]);
    spots.forEach((s, i) => this.u.uRocks.value[i + 1].set(s[0], s[1], 0, s[2])); this.u.uRocks.value[0].set(0, 0, 0, SIZE);
    while (spots.length < 230) { const a = rnd() * 6.283, d = 1.7 + Math.pow(rnd(), .8) * 26, x = Math.cos(a) * d, y = Math.sin(a) * d, r = .05 + Math.pow(rnd(), 5) * .8 + d * .006; if (r < .16 || clear(x, y)) spots.push([x, y, r]); }
    const kinds = 6; for (let k = 0; k < kinds; k++) { const mine = spots.filter((_, i) => i % kinds === k), m = new THREE.InstancedMesh(stoneGeometry(boulder(rnd, .75), 9), this.material(), mine.length); mine.forEach(([x, y, r], i) => { dummy.position.set(x, y, groundAt(x, y) + r * .22); dummy.rotation.set((rnd() - .5) * .5, (rnd() - .5) * .5, rnd() * 6.28); dummy.scale.set(r * (.9 + rnd() * .3), r * (.8 + rnd() * .3), r * (.7 + rnd() * .35)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); this.scene.add(m); }
    // the first simple growths: soft fronds, and clusters of little tubes
    const fronds = new Parts(), tubes = new Parts();
    for (let k = 0; k < 8; k++) { const a = k * 2.4, l = .7 + rnd() * .7, x = Math.cos(a), y = Math.sin(a), b = .2 + rnd() * .3; fronds.tube(t => V(x * (.08 + b * t * t), y * (.08 + b * t * t), l * t), t => .035 * (1 - t * .75) * (1 + .3 * Math.sin(t * 26)), 14, 5, '#1c3a2c', k % 3 ? '#5f8f4a' : '#96713f', t => [y, -x, .16 * t * t, t * 2 + k * .4], .6); }
    for (let k = 0; k < 9; k++) { const a = k * 2.4, q = Math.sqrt(k) * .1, h = .22 + rnd() * .35, x = Math.cos(a) * q, y = Math.sin(a) * q; tubes.tube(t => V(x * (1 + t * .7), y * (1 + t * .7), h * t), t => .05 + .025 * t * t, 6, 8, '#3a1d2c', '#b4675c', t => [1, 0, .01 * t, k]); }
    for (const [part, n, big] of [[fronds, 90, .95], [tubes, 46, 1]]) { const m = new THREE.InstancedMesh(part.build(), this.material({ SWAY: 1 }), n); for (let i = 0; i < n;) { const near = spots[Math.floor(rnd() * 60)], a = rnd() * 6.283, d = near[2] * (.8 + rnd() * .7), x = near[0] + Math.cos(a) * d, y = near[1] + Math.sin(a) * d; if (!clear(x, y)) continue; const s = big * (.5 + rnd() * .8); dummy.position.set(x, y, groundAt(x, y) - .03); dummy.rotation.set(0, 0, rnd() * 6.28); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i++, dummy.matrix); } this.scene.add(m); }
    // two smoking chimneys in the distance
    this.vents = [[-8.6, 9.5, 4.2], [10.5, 14, 5.6]]; for (const [x, y, h] of this.vents) { const s = new Parts(), z = groundAt(x, y) - .4, w = h * .16; for (const [ox, oy, f] of [[0, 0, 1], [w * 1.3, .3, .62], [-w, -.5, .42]]) s.tube(t => V(x + ox + Math.sin(t * 5 + h) * .18, y + oy, z + h * f * t), t => w * (1 - t * .62) * (1 + .22 * Math.sin(t * 23 + ox) + .14 * Math.sin(t * 51)), 40, 14, '#ffffff', '#ffffff'); this.scene.add(new THREE.Mesh(s.build(), this.material())); }
  }
  makeRock() {
    const rnd = random(77), mat = this.material({ SHELL: 1 }); this.rock = new THREE.Group(); this.scene.add(this.rock); let order = 0;
    this.pieces = shellPieces(rnd).map(({ g, c, dir }) => {
      const m = new THREE.Mesh(g, mat); this.rock.add(m); const home = c.clone().add(ROCK), p = { m, dir, home, stays: dir.z < -.02 }; if (p.stays) return p;
      // decide where this piece comes to rest before the scene starts, so it always lands properly
      const out = V(dir.x, dir.y, 0); if (out.length() < .45) out.set(Math.cos(order * 2.2 + .6), Math.sin(order * 2.2 + .6) + .35, 0); out.normalize(); if (out.y < -.3 && Math.abs(out.x) < .75) { out.x = (out.x < 0 ? -1 : 1) * .95; out.normalize(); }
      p.axis = V(-out.y, out.x, 0); p.turn = 1.9 + dir.z * .9 + rnd() * .4; p.end = V(ROCK.x, ROCK.y).addScaledVector(out, SIZE * 1.42 + rnd() * .75 + dir.z * .3); p.start = HATCH + (1 - dir.z) * .4 + rnd() * .35; p.fall = 1.9 + rnd() * .6 + dir.z * .3;
      const q = new THREE.Quaternion().setFromAxisAngle(p.axis, p.turn), P = g.attributes.position, v = V(); let low = 9; for (let i = 0; i < P.count; i += 3) low = Math.min(low, v.fromBufferAttribute(P, i).applyQuaternion(q).z); p.end.z = groundAt(p.end.x, p.end.y) - low - .05; p.lands = p.start + p.fall * .94; order++; return p;
    });
    // the light inside
    const sprite = (order, body, test) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: test, blending: THREE.AdditiveBlending, uniforms: { ...this.u, uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*c; }', fragmentShader: `varying vec2 v; uniform float uA,uT; uniform vec3 uLampC; ${NOISE} void main(){ float d=length(v),a=atan(v.y,v.x+1e-5); float o=${body}; gl_FragColor=vec4(uLampC*o*uA,1.); ${END} }` })); m.renderOrder = order; this.scene.add(m); return m; };
    this.core = sprite(1, 'pow(max(0.,1.-d),2.4)', true); this.core.scale.setScalar(1.5);
    this.rays = sprite(30, 'pow(max(0.,1.-d),2.)*(.25+1.3*pow(n3(vec3(cos(a)*3.4,sin(a)*3.4,uT*.3)),2.5))', false); this.rays.scale.setScalar(5);
  }
  makeCell(look) { this.cell = new CellModel(look); this.nest = new THREE.Group(); this.nest.add(this.cell.group); this.scene.add(this.nest); this.cell.group.traverse(o => { o.renderOrder = 5; }); this.cell.limbs.renderOrder = 4; this.heading = -Math.PI / 2; }
  makeOthers() {
    this.giant = new CellModel(SPECIES.leviathan.look, 1); this.giant.group.visible = false; this.shadowC = { value: new THREE.Color() }; for (const m of [this.giant.lm, this.giant.mm, this.giant.eyeMat]) m.uniforms.uWater = this.shadowC;   // a dark shape, not lost in the haze
    this.scene.add(this.giant.group);
    // neighbours that come into view once the cell reaches open water
    this.others = [['mote', -6, 4.6, 7.8, .3], ['mote', -4.8, 5.4, 7.2, -.2], ['mote', 6.4, -.6, 7.4, 2.8], ['dartling', 7.6, 4.8, 6.6, 2.6], ['dartling', 8.6, 5.6, 6.2, 2.6], ['dartling', 8.9, 4.2, 6.4, 2.7], ['pufflet', -7.8, -1.2, 5.6, .5], ['thornback', 4.6, 7.4, 4.4, -1.9]].map(([k, x, y, z, a]) => { const m = new CellModel(SPECIES[k].look, .5); m.group.visible = false; this.scene.add(m.group); return { m, x, y, z, a, r: SPECIES[k].r * .5 }; });
  }
  // silt, bubbles, smoke and drifting specks. Each one's whole life is worked out in the shader from the clock
  makeDust() {
    const pos = [], vel = [], birth = [], kind = [], rnd = random(9);
    const add = (p, v, b, life, size, k) => { pos.push(p.x, p.y, p.z); vel.push(v.x, v.y, v.z); birth.push(b, life); kind.push(size, k, rnd()); };
    const silt = (x, y, t, n, power, spread) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, s = spread * (.6 + rnd() * .5), q = power * (.3 + rnd()); add(V(x + Math.cos(a) * s, y + Math.sin(a) * s, groundAt(x, y) + .05), V(Math.cos(a) * q, Math.sin(a) * q, q * (.25 + rnd() * .5)), t + rnd() * .25, 3 + rnd() * 4, .35 + rnd() * .55, 0); } };
    const bubbles = (p, t, n, spread, over) => { for (let i = 0; i < n; i++) add(V(p.x + (rnd() - .5) * spread, p.y + (rnd() - .5) * spread, p.z), V((rnd() - .5) * .3, (rnd() - .5) * .3, .7 + rnd() * .8), t + rnd() * over, 3 + rnd() * 3, .02 + rnd() * rnd() * .075, 1); };
    silt(0, 0, STIR, 26, .3, SIZE); silt(0, 0, BEAT + .5, 20, .3, SIZE); PUSHES.forEach((t, i) => { silt(0, 0, t, 34, .5 + i * .15, SIZE); bubbles(V(.1, -.8, 1.3), t, 7 + i * 6, .6, .8); }); silt(0, 0, HATCH, 60, 1, SIZE); bubbles(V(0, 0, 1.2), HATCH, 90, 1.3, 2.2); bubbles(V(0, -.2, 1.4), LEAVE, 24, .5, 1.2);
    for (const p of this.pieces) if (!p.stays) silt(p.end.x, p.end.y, p.lands, 20, .55, .3);
    for (let i = 0; i < 26; i++) add(V((rnd() - .5) * 1.2, (rnd() - .5) * 1.2, 1.1), V((rnd() - .5) * 1.4, (rnd() - .5) * 1.4, .5 + rnd()), HATCH + rnd() * 1.5, 4 + rnd() * 4, .03 + rnd() * .04, 4);
    for (const [x, y, h] of this.vents) for (let i = 0; i < 46; i++) add(V(x, y, groundAt(x, y) + h * .93), V(.25 + rnd() * .3, (rnd() - .5) * .4, 1.1 + rnd() * .5), rnd() * 9, 9, .9 + rnd() * .8, 2);
    for (let i = 0; i < 700; i++) add(V(rnd() * 24, rnd() * 24, rnd() * 16), V((rnd() - .5) * .16, (rnd() - .5) * .16, -.05 - rnd() * .1), 0, 1, .012 + rnd() * rnd() * .05, 3);
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(pos, 3)); g.setAttribute('aV', f(vel, 3)); g.setAttribute('aB', f(birth, 2)); g.setAttribute('aK', f(kind, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec3 aV,aK; attribute vec2 aB; uniform float uT,uPx,uGlow,uFog; uniform vec3 uLamp; varying float a,k,r,lit;
        void main(){ k=aK.y; r=aK.z; float age=uT-aB.x,size=aK.x; vec3 p=position; a=0.;
          if(k<.5){ float s=clamp(age/aB.y,0.,1.); p+=aV*(1.-exp(-1.3*max(age,0.)))/1.3*1.6; size*=.5+s*2.2; a=smoothstep(0.,.05,s)*pow(1.-s,1.6)*.3; }
          else if(k<1.5){ float s=age/aB.y; p+=vec3(aV.xy*(1.-exp(-2.*max(age,0.)))+vec2(sin(age*5.+r*40.),cos(age*4.+r*30.))*.05,aV.z*max(age,0.)); a=step(0.,s)*step(s,1.)*smoothstep(1.,.8,s)*.8; }
          else if(k<2.5){ age=mod(uT+aB.x,aB.y); float s=age/aB.y; p+=aV*age*(1.-.35*s); size*=.4+s*2.6; a=smoothstep(0.,.08,s)*pow(1.-s,1.4)*.42; }
          else if(k<3.5){ vec3 b=vec3(24.,24.,16.); p=mod(position+aV*uT+vec3(sin(uT*.2+r*20.),cos(uT*.17+r*30.),0.)*.3-cameraPosition,b)-b*.5+cameraPosition; a=.5+.3*sin(uT*.6+r*50.); }
          else { float s=age/aB.y; p+=aV*(1.-exp(-1.1*max(age,0.)))+vec3(sin(age*1.3+r*20.),cos(age+r*30.),0.)*.12*age*.4; a=step(0.,s)*smoothstep(0.,.05,s)*smoothstep(1.,.4,s)*(.6+.4*sin(age*6.+r*30.)); }
          vec4 q=viewMatrix*vec4(p,1.); float d=-q.z; vec3 to=uLamp-p; lit=uGlow/(1.+dot(to,to)*1.2); a*=exp(-pow(d*uFog,1.4))*smoothstep(.25,1.2,d); if(a<.002) d=-1.; gl_Position=d<0.?vec4(0.,0.,9.,1.):projectionMatrix*q; gl_PointSize=min(size*uPx/max(d,.1),420.); }`,
      fragmentShader: `uniform vec3 uDeep,uMid,uHigh,uLampC; varying float a,k,r,lit; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p),o; vec3 c;
          if(k<.5){ o=pow(max(0.,1.-d),1.5); c=vec3(.5,.44,.37)*(uMid*1.7+uHigh*.5+.02)+uLampC*lit*.5; }
          else if(k<1.5){ o=smoothstep(1.,.88,d)*smoothstep(.55,.95,d)*.7+smoothstep(.3,.1,length(p-vec2(-.35,-.38))); c=uHigh*1.4+uMid+.12+uLampC*lit*.8; }
          else if(k<2.5){ o=pow(max(0.,1.-d),1.4); c=uMid*.28; }
          else if(k<3.5){ o=pow(max(0.,1.-d),1.2); c=uMid*1.6+uHigh*.9+.05+uLampC*lit*1.3; }
          else { o=pow(max(0.,1.-d),2.)*1.4; c=uLampC*1.6; }
          o*=a; if(o<.003) discard; gl_FragColor=vec4(c,o); ${END} }` })); m.renderOrder = 25; this.scene.add(m);
  }

  /* ---------- sound ---------- */
  makeCues() {
    const S = this.sound, list = this.cues = []; if (!S) return; const at = (t, f) => list.push([t, f]), size = s => ({ near: 1, size: s });
    const low = (note, len, vol) => S.on && S.pad(440 * Math.pow(2, (note - 69) / 12), len, S.ac.currentTime + .02, vol);
    // a soft swell of pure tones, with none of the buzz of a synth pad
    const hum = (note, len, vol) => { if (!S.on) return; const f = 440 * Math.pow(2, (note - 69) / 12), t = S.ac.currentTime + .02; [[1, 1], [2, .3], [3, .08]].forEach(([k, v]) => S.osc('sine', f * k, t, len, S.env(vol * v, t, len * .45, len, S.duck))); };
    const bell = (note, vol, wait = 0) => S.on && S.voice('glass', 440 * Math.pow(2, (note - 69) / 12), S.ac.currentTime + .02 + wait, vol, 0, Math.random() - .5);
    // deep water: slow waves with quiet between them, a few far-off notes, and one distant call. Nothing here may hold steady, or it sounds like a machine
    for (let t = .2; t < 34; t += 5.4) { at(t, () => this.waves(.085, 1.1)); at(t + 2.3, () => this.waves(.006, .9)); }
    at(1.4, () => { hum(38, 4.5, .035); bell(50, .05); }); at(3.1, () => bell(57, .04)); at(4.3, () => S.bubbles()); at(5.8, () => { hum(45, 4, .025); bell(62, .04); }); at(7.1, () => S.tone(196, 138, 2.4, 'sine', .07)); at(9.2, () => { hum(41, 4, .03); bell(65, .035); }); at(10.5, () => S.bubbles());
    at(STIR, () => { S.play('block', size(9)); S.puff(.25, 300, 120, .8); }); at(12.4, () => { low(25, 9, .08); low(31, 8, .04); }); at(14.6, () => { S.play('growl', { near: .45, size: 14 }); S.puff(.15, 160, 70, 3, 0, 'lowpass'); }); at(15.6, () => S.play('growl', { near: .45, size: 20 }));
    for (let t = BEAT, gap = 1.25; t < HATCH - .3; t += gap, gap = Math.max(.56, gap * .93)) { const v = .28 + .3 * (t - BEAT) / (HATCH - BEAT); at(t, () => S.on && S.drum(S.ac.currentTime + .02, v)); at(t + .2, () => S.on && S.drum(S.ac.currentTime + .02, v * .6)); }
    at(19.2, () => { low(38, 9, .06); low(45, 9, .04); }); PUSHES.forEach((t, i) => { at(t, () => { S.play('crack', size(5 - i)); S.tone(90, 38, .5, 'sine', .5); }); at(t + .16, () => S.play('crack', size(1.6))); at(t + .5, () => S.play('crack', size(.8))); at(t + .9, () => S.bubbles()); });
    at(24.6, () => { low(50, 5, .05); low(54, 5, .04); low(57, 5, .04); });
    at(HATCH, () => { S.play('crack', size(6)); S.play('pop', size(2)); S.puff(.45, 200, 1300, 1.6); [38, 50, 57, 62, 66].forEach((n, i) => low(n, 9, .13 - i * .012)); }); at(HATCH + .4, () => { S.bubbles(); [62, 66, 69, 74, 78].forEach((n, i) => bell(n, .17, i * .19)); });
    for (const p of this.pieces) if (!p.stays) at(p.lands, () => { S.tone(120, 45, .22, 'sine', .3); S.puff(.16, 500, 120, .4); });
    at(WAKE, () => bell(81, .07)); at(WAKE + .35, () => S.play('tend')); at(31.6, () => S.play('tend')); at(LEAVE, () => { S.play('dash', { near: .5 }); S.bubbles(); }); at(LEAVE + .4, () => S.play('love')); at(36.4, () => S.play('discover'));
    // the game's own music takes over as the cell reaches open water
    at(35.2, () => this.score());
    list.sort((a, b) => a[0] - b[0]);
  }
  // hands over to the game's own music and its usual water sound (.16 is the level set in audio.js)
  score() { const S = this.sound; S.mood({ theme: 'open', quiet: 0, danger: 0, stage: 0, swim: .15 }); this.waves(.16, 1.5); if (S.on) { S.step = 0; S.theme = null; S.next = S.ac.currentTime + .1; } }
  waves(level, slowness) { const S = this.sound; if (S?.on) S.sea.g.gain.setTargetAtTime(level, S.ac.currentTime, slowness); }
  hush() { const S = this.sound; if (S) { S.mood({ quiet: 0, danger: 0, swim: 0 }); S.next = Infinity; if (S.on) S.sea.g.gain.cancelScheduledValues(0); this.waves(0, .05); } }   // holds back the score until its cue

  /* ---------- playing ---------- */
  start() { this.t = 0; this.cue = 0; this.done = false; this.hush(); this.pose(0); }
  // call once a frame with the seconds that have passed
  update(dt) {
    dt = Math.min(dt, .1); const before = this.t; this.t += dt; while (this.cue < this.cues.length && this.cues[this.cue][0] <= this.t) { const [when, play] = this.cues[this.cue++]; if (when > before - .3) play(); }
    this.pose(dt); const said = LINES.find(l => this.t >= l[0] && this.t < l[1])?.[2] || ''; if (said !== this.line) this.onLine(this.line = said);
    if (this.t >= LENGTH && !this.done) { this.done = true; this.onEnd(); }
  }
  // jump straight to the last moment
  skip() { if (this.done) return; const S = this.sound; if (this.t < 35.2 && S) this.score(); this.cue = this.cues.length; if (this.line) this.onLine(this.line = ''); this.t = LENGTH - .05; for (let i = 0; i < 40; i++) this.pose(1 / 30); }

  // everything visible follows from the clock
  pose(dt) {
    const t = this.t, u = this.u, end = ease(34, 40.5, t), sea = (key, a, b, c) => u[key].value.set(a).lerp(this.tmp.set(b), ease(2, 18, t)).lerp(this.tmp.set(c), end); this.tmp ||= new THREE.Color();
    u.uT.value = t; sea('uDeep', '#010509', '#06202b', WATER[0][2]); sea('uMid', '#04141f', '#105664', WATER[0][1]); sea('uHigh', '#0a3444', '#3aa9b2', WATER[0][0]); u.uEnd.value = end; u.uFog.value = mix(mix(.062, .043, ease(3, 18, t)), .11, end);
    const shade = ease(SHADOW[0], SHADOW[0] + 2.4, t) * (1 - ease(SHADOW[1] - 2.4, SHADOW[1], t)); u.uKey.value = 1 - shade * .72;
    this.renderer.toneMappingExposure = mix(1.4, 1.1, end) * ease(.4, 4.5, t);

    // how hard the rock is shaking, and how far it has opened
    const kick = (at, len) => t < at ? 0 : Math.exp(-(t - at) / len), stir = kick(STIR, .35) * .5 + kick(STIR + .7, .25) * .3 + kick(BEAT + .5, .4) * .6 + PUSHES.reduce((s, p) => s + kick(p, .32), 0) + kick(HATCH, .4), J = (this.calm ? .25 : 1) * .022 * Math.min(1.3, stir);
    this.rock.position.set(Math.sin(t * 61) * J, Math.sin(t * 47 + 1) * J, Math.abs(Math.sin(t * 53)) * J * .8); this.rock.rotation.set(Math.sin(t * 41) * J * .6, Math.sin(t * 37) * J * .6, 0);
    const open = PUSHES.reduce((s, p, i) => s + ease(p, p + .35, t) * [.018, .03, .05][i] * (1 - .35 * ease(p + .35, p + 1.6, t)), 0); u.uCrack.value = PUSHES.reduce((s, p, i) => s + ease(p - .1, p + 1.1, t) * [.42, .38, .6][i], 0);
    for (const p of this.pieces) {
      const m = p.m; if (p.stays) { m.position.copy(p.home).addScaledVector(p.dir, open * .25); continue; }
      const k = clamp((t - p.start) / p.fall), go = 1 - Math.pow(1 - k, 1.8), drop = k * k * (1.9 - .9 * k); m.position.copy(p.home).addScaledVector(p.dir, open); m.position.x = mix(m.position.x, p.end.x, go); m.position.y = mix(m.position.y, p.end.y, go); m.position.z = mix(m.position.z, p.end.z, drop) + Math.sin(Math.PI * Math.min(1, k * 1.15)) * .42 * (k < .87 ? 1 : 0); m.quaternion.setFromAxisAngle(p.axis, p.turn * (k * k * (3 - 2 * k)));
    }

    // the light within beats like a heart, floods out at the hatch, then settles to the glow of a living thing
    let beat = 0; for (let b = BEAT, gap = 1.25; b < HATCH && b <= t; b += gap, gap = Math.max(.56, gap * .93)) beat = Math.max(kick(b, .22), kick(b + .2, .2) * .7);
    const burst = kick(HATCH + .25, 1.1) * ease(HATCH - .1, HATCH + .25, t), glow = ease(BEAT, 24, t) * (.75 + beat * .8) * (1 - ease(HATCH, HATCH + .4, t)) + burst * 1.05 + ease(HATCH, HATCH + .5, t) * .55 * (1 - .75 * end);
    const at = cellPath(t); u.uGlow.value = glow; u.uSeam.value = 1 - ease(HATCH + .3, WAKE - .3, t); u.uLeak.value = mix(.12, 1, Math.max(u.uCrack.value * .25, ease(HATCH, HATCH + .8, t))); u.uLamp.value.copy(at); u.uLamp.value.z += .1; this.core.position.copy(at); this.core.material.uniforms.uA.value = glow * (.6 - .5 * ease(HATCH + .8, WAKE, t)); this.rays.position.copy(at); this.rays.material.uniforms.uA.value = burst * .5 + PUSHES.reduce((s, p) => s + kick(p, .35), 0) * .09;

    this.moveCamera(t, at, end); this.moveCell(dt, t, at, end); this.moveOthers(dt, t);
  }
  moveCell(dt, t, at, end) {
    const C = this.cell, next = cellPath(t + .12), vx = next.x - at.x, vy = next.y - at.y, speed = next.distanceTo(at) / .12, free = ease(LEAVE, LEAVE + 1, t);
    if (free > 0 && Math.hypot(vx, vy) > .003) { const want = Math.atan2(vy, vx), d = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading)); this.heading += d * (1 - Math.exp(-dt * 3 * free)); } if (t < LEAVE - .1) this.heading = -Math.PI / 2 + .35 * Math.sin((t - WAKE) * 1.5) * ease(WAKE + .4, WAKE + 1, t) * (1 - ease(LEAVE - .7, LEAVE - .1, t));
    for (const p of [...PUSHES, HATCH, WAKE + 1.9, LEAVE]) if (t >= p && t - dt < p) C.kick(p === LEAVE ? -2.6 : 2.2);
    if (t < WAKE) C.blink = -.1; else if (t < WAKE + .5) C.blink = Math.sin((t - WAKE) * 25) > .2 ? 1 : -.1; else if (C.blink < -.13) C.blink = 1.8 + Math.random() * 2;   // eyes shut until it wakes
    const gaze = Math.sin((t - WAKE) * 1.5 + .5), r = mix(.38, .5, ease(HATCH, LEAVE + 1, t)); C.update(dt, r, 0, 0, 0, this.heading, t < HATCH ? .1 : t < LEAVE ? .16 : Math.min(1, .25 + speed * .3), 1, free ? 0 : gaze);
    const shut = C.blink < 0, facing = ease(WAKE, WAKE + .4, t) * (1 - free); for (const e of C.eyes) { const q = e.userData; if (t < LEAVE) e.scale.set(q.s * (shut ? .16 : 1.15), q.s * (shut ? .95 : 1.15), q.s * (shut ? .7 : 1.15)); q.pu.rotation.y += .5 * facing; }   // lids close top to bottom as seen from the front
    this.nest.position.copy(at); this.nest.rotation.set(.8 * ease(HATCH, WAKE, t) * (1 - ease(LEAVE + .8, 38, t)), 0, 0); C.setFog(.1 * (1 - ease(HATCH, WAKE, t)));
    this.u.uLampC.value.set('#ffb75e').lerp(this.tmp.set(C.look.a), ease(HATCH + .5, LEAVE, t) * .6); waterColor.value.copy(this.u.uMid.value).lerp(this.u.uDeep.value, .35);
  }
  moveCamera(t, cell, end) {
    const cam = this.cam, eye = eyePath(t), aim = aimPath(t), D = this.half * .5 * (cam.aspect < 1 ? 1 + (1 - cam.aspect) * .7 : 1) / Math.tan(FOV * Math.PI / 360), k = ease(LEAVE + .3, 41, t);
    if (cam.aspect < 1.25) eye.sub(aim).multiplyScalar(1 + (1.25 - cam.aspect) * .85).add(aim);
    eye.lerp(V(cell.x, cell.y - D * TILT, cell.z + D * .955), k); aim.lerp(cell, ease(LEAVE, 37.5, t)); eye.x += Math.sin(t * .31) * .12 * (1 - end); eye.z += Math.sin(t * .43) * .07 * (1 - end); eye.z = Math.max(eye.z, groundAt(eye.x, eye.y) + .7);
    cam.position.copy(eye); cam.lookAt(aim); cam.updateMatrixWorld(); this.inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
  }
  moveOthers(dt, t) {
    const g = this.giant, k = (t - SHADOW[0]) / (SHADOW[1] - SHADOW[0]); g.group.visible = k > 0 && k < 1;
    if (g.group.visible) { this.shadowC.value.copy(this.u.uDeep.value).lerp(this.u.uMid.value, .12); g.setFog(.97); g.update(dt, 2.7, mix(-19, 17, k), 13, 4.3 + Math.sin(k * 3) * .6, -.02, .25); g.group.rotation.x = .75; }
    for (const o of this.others) { const m = o.m; m.group.visible = t > LEAVE; if (!m.group.visible) continue; const s = t - 41, x = o.x + Math.cos(o.a) * s * .45, y = o.y + Math.sin(o.a) * s * .45; m.setFog(mix(.96, .3 + (9 - o.z) * .11, ease(LEAVE + 1, 41, t))); m.update(dt, o.r, x, y, o.z + Math.sin(t * .6 + o.x) * .15, o.a + Math.sin(t * .5 + o.y) * .2, .35); }
  }

  resize(w, h, ratio) { this.w = w; this.h = h; this.ratio = ratio; this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.u.uAsp.value = w / h; this.u.uRes.value.set(w * ratio, h * ratio); this.u.uPx.value = h * ratio / Math.tan(FOV * Math.PI / 360); }
  render() { this.composer.render(); }
  dispose() {
    for (const m of [this.cell, this.giant, ...this.others.map(o => o.m)]) m.dispose(); this.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); o.material?.dispose(); });
    for (const p of this.composer.passes) p.dispose?.(); this.composer.dispose(); this.renderer.toneMappingExposure = this.kept.exposure; this.renderer.toneMapping = this.kept.mapping; waterColor.value.copy(this.kept.water);
  }
}
