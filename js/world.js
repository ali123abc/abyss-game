// Everything that makes the water look like water: background, drifting life, particles, plants, camera, glow.
import * as THREE from '../vendor/three.module.min.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { WATER, SPECIES } from './data.js';
import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';
import { heartGeometry, HOMECORAL, reefGeometry, shelterGeometry, stoneMaterial, CellModel, Parts, limbMaterial, waterColor, partAnchor } from './cell.js';
import { coralPlan } from './coral.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const FOV = 38, TILT = .3;

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 4000);
    this.focus = V(); this.half = 8; this.off = new THREE.Vector2(); this.time = 0; this.shake = 0; this.glow = true; this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.water = WATER[0].map(c => new THREE.Color(c)); this.waterTo = this.water.map(c => c.clone());
    this.makeBackground(); this.makeDrift(); this.makePellets(); this.makeSparks(); this.clouds = []; this.plants = []; this.roots = []; this.rings = []; this.ghosts = []; this.streams = []; this.reefs = {}; this.dark = 0; this.darkTo = 0; this.makeDark(); this.giants = [];
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.pass = new RenderPass(this.scene, this.cam); this.composer.addPass(this.pass);
    // the glow spreads any broken pixel into a black block, so broken pixels are replaced before it runs
    this.composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, uPx: this.pxU = { value: new THREE.Vector2(.001, .001) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'varying vec2 v; uniform sampler2D tDiffuse; uniform vec2 uPx; bool ok(vec3 c){ return c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r<64.&&c.g<64.&&c.b<64.; } void main(){ vec3 c=texture2D(tDiffuse,v).rgb; if(!ok(c)){ vec3 s=vec3(0.); float n=0.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec3 q=texture2D(tDiffuse,v+vec2(x,y)*uPx).rgb; if(ok(q)){ s+=q; n+=1.; } } c=n>0.?s/n:vec3(.02,.1,.14); } gl_FragColor=vec4(c,1.); }' })); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .38, .7, .82);
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); this.resize();
    const keys = ['gulper', 'mantle', 'leviathan', 'veil'];   // distant shapes in the background, always clear so that nobody takes them for real cells
    for (let i = 0; i < 4; i++) { const m = new CellModel({ ...SPECIES[keys[i]].look, op: 0, skin: 0 }, .87 + i * .02); this.scene.add(m.group); this.giants.push({ m, x: (Math.random() - .5) * 3, y: (Math.random() - .5) * 3, a: Math.random() * 6.28, r: .28 + i * .07, z: -1.1 - i * .35 }); }
  }
  makeBackground() {
    this.bgU = { uOff: { value: this.off }, uT: { value: 0 }, uAsp: { value: 1 }, uC0: { value: this.water[0] }, uC1: { value: this.water[1] }, uC2: { value: this.water[2] } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.bgU,
      vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: `varying vec2 v; uniform vec2 uOff; uniform float uT,uAsp; uniform vec3 uC0,uC1,uC2;
        float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fb(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17; }
        void main(){ vec2 u=vec2(v.x*uAsp,v.y), p=u+uOff*.18;
          float d=clamp(length(u-vec2(-.75*uAsp,.95))/(1.2+uAsp),0.,1.);
          vec3 c=mix(uC0,uC1,smoothstep(-.05,.5,d)); c=mix(c,uC2,smoothstep(.4,1.05,d));
          float a=fb(p*1.1+uT*.02); c=mix(c,uC2*.85,smoothstep(.5,.78,a)*.55);
          float b=fb(p*1.9+9.-uT*.015); c+=uC0*smoothstep(.52,.85,b)*.22;
          vec2 q=p*2.4+vec2(fb(p*2.+uT*.05),fb(p*2.+5.-uT*.06))*1.3; float k=pow(1.-abs(sin(q.x*2.2+uT*.12)*sin(q.y*2.2-uT*.1)),7.);
          c+=uC0*k*.09*(1.-d);
          vec2 s=u-vec2(-.9*uAsp,1.5); float an=atan(s.x,-s.y); float ray=n(vec2(an*9.+uT*.05,uT*.07))*n(vec2(an*21.-uT*.08,3.));
          c+=uC0*ray*.55*smoothstep(1.,.1,d);
          c*=1.-.42*pow(length(v*vec2(.75,.8)),2.6); gl_FragColor=vec4(c,1.); ${END} }` }));
    m.frustumCulled = false; m.renderOrder = -100; this.scene.add(m); this.bg = m;
  }
  makeDrift() {
    this.driftU = { uOff: { value: this.off }, uT: this.bgU.uT, uAsp: this.bgU.uAsp, uRes: { value: 800 }, uC0: this.bgU.uC0 };
    const mk = (list, order) => {
      const g = new THREE.BufferGeometry(), p = [], s = [];
      for (const [count, kind, par, size] of list) for (let i = 0; i < count; i++) { p.push(Math.random(), Math.random(), par * (.8 + Math.random() * .4)); s.push(size * (.5 + Math.random()), kind, Math.random() * 6.28); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3));
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.driftU,
        vertexShader: `attribute vec3 aS; uniform vec2 uOff; uniform float uT,uAsp,uRes; varying vec2 k; varying float a;
          void main(){ vec2 R=vec2(uAsp*2.+1.,3.); vec2 dr=vec2(sin(uT*.13+aS.z*3.),cos(uT*.11+aS.z*5.))*.08+vec2(0.,aS.y==2.?uT*.05:0.);
            vec2 q=mod(position.xy*R+dr-uOff*position.z,R)-R*.5; gl_Position=vec4(q.x/uAsp,q.y,0.,1.); gl_PointSize=aS.x*uRes; k=aS.yz; a=.6+.4*sin(uT*.8+aS.z*9.); }`,
        fragmentShader: `uniform vec3 uC0; varying vec2 k; varying float a;
          void main(){ vec2 p=gl_PointCoord*2.-1.; float c=cos(k.y),s=sin(k.y); vec2 q=mat2(c,-s,s,c)*p; float d=length(p),o=0.; vec3 col=mix(uC0,vec3(1.),.4);
            if(k.x<.5) o=smoothstep(1.,.0,d)*.55*a;
            else if(k.x<1.5) o=smoothstep(1.,.75,d)*(.05+.07*smoothstep(.5,1.,d))*a;
            else if(k.x<2.5){ o=smoothstep(1.,.9,d)*smoothstep(.62,.95,d)*.5+smoothstep(.24,.1,length(p-vec2(-.4,-.42)))*.6; }
            else { float e=length(q*vec2(1.,3.6)); float rib=.5+.5*sin(q.x*32.); o=smoothstep(1.,.86,e)*(.16+.22*rib*step(e,.8)+.35*smoothstep(.76,.92,e)); }
            if(o<.003)discard; gl_FragColor=vec4(col,o); ${END} }` }));
      m.frustumCulled = false; m.renderOrder = order; this.scene.add(m); return m;
    };
    this.back = mk([[60, 1, .3, .11], [90, 0, .5, .012], [10, 3, .45, .13], [12, 2, .55, .03]], -90);
    this.fore = mk([[60, 0, 1, .01], [9, 1, 1.7, .34], [8, 2, 1.25, .045]], 100);
  }
  // darkness of the deep, with a pool of light around the player, and lights that shine through it
  makeDark() {
    this.darkU = { uD: { value: 0 }, uP: { value: new THREE.Vector2() }, uR: { value: .8 }, uAsp: this.bgU.uAsp, uT: this.bgU.uT };
    const m = this.darkM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.darkU, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform float uD,uR,uAsp,uT; uniform vec2 uP; void main(){ vec2 d=(v-uP)*vec2(uAsp,1.); float a=atan(d.y,d.x),l=length(d)/(uR*(1.+.03*sin(a*5.+uT)+.02*sin(a*9.-uT*1.4))); gl_FragColor=vec4(.004,.012,.05,smoothstep(.45,1.25,l)*.93*uD); ${END} }` })); m.frustumCulled = false; m.renderOrder = 60; m.visible = false; this.scene.add(m);
    const n = this.glowMax = 90, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); this.glowU = { uPx: { value: 1 } };
    this.glows = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.glowU, vertexShader: 'attribute vec4 aC; uniform float uPx; varying vec3 c; void main(){ c=aC.rgb; vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=aC.a*uPx/-p.z; }', fragmentShader: `varying vec3 c; void main(){ float d=length(gl_PointCoord*2.-1.); float o=pow(max(0.,1.-d),2.2); gl_FragColor=vec4(c*o,o); ${END} }` })); this.glows.frustumCulled = false; this.glows.renderOrder = 61; this.scene.add(this.glows); this.glowN = 0; this.gc = new THREE.Color();
  }
  light(x, y, r, color, k) { const i = this.glowN; if (i >= this.glowMax || k < .02) return; this.glowN++; const A = this.glows.geometry.attributes; this.gc.set(color); A.position.setXYZ(i, x, y, r * .1); A.aC.setXYZW(i, this.gc.r * k, this.gc.g * k, this.gc.b * k, r); }
  // pink pulsing rings that point out weak spots
  spot(x, y, r, k) {
    this.spots = this.spots || []; const i = this.spotN = (this.spotN || 0) + 1; if (i > 10) return;
    if (!this.spots[i - 1]) { const m = new THREE.Mesh(this.spotGeo = this.spotGeo || new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: this.bgU.uT, uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA; void main(){ float d=length(v), R=.72+.12*sin(uT*5.), ring=smoothstep(.13,.05,abs(d-R)), core=smoothstep(R,.0,d)*.4, edge=smoothstep(.22,.1,abs(d-R)); gl_FragColor=vec4(mix(vec3(.35,.0,.16),vec3(1.,.36,.62),max(ring,core*2.)),max(max(ring,core),edge*.55)*uA); ${END} }` })); m.renderOrder = 46; this.scene.add(m); this.spots.push(m); }
    const m = this.spots[i - 1]; m.position.set(x, y, 0); m.scale.setScalar(r); m.material.uniforms.uA.value = k; m.visible = true;
  }
  spotsDone() { (this.spots || []).forEach((m, i) => { if (i >= (this.spotN || 0)) m.visible = false; }); this.spotN = 0; }
  lightsDone() { const g = this.glows.geometry; g.setDrawRange(0, this.glowN); g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true; this.glowN = 0; }
  // a river of moving water
  addStream(x, y, a, L, w) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uA: { value: 0 }, uC0: this.bgU.uC0, uK: { value: L / w } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA,uK; uniform vec3 uC0; float h(float n){ return fract(sin(n*127.1)*43758.5); }
        void main(){ float wy=v.y+sin(v.x*4.-uT)*.06, r=floor((wy+1.)*13.), f=fract((wy+1.)*13.), sp=.55+h(r)*.7, q=v.x*uK*.32-uT*sp+h(r+9.)*7.; float s=smoothstep(.0,.75,fract(q))*smoothstep(1.,.93,fract(q))*step(.3,h(floor(q)+r*17.)); s*=smoothstep(0.,.5,f)*smoothstep(1.,.5,f);
          float e=smoothstep(1.,.45,abs(v.y))*smoothstep(1.,.75,abs(v.x)); gl_FragColor=vec4(mix(uC0,vec3(1.),.45),(s*.45+.08)*e*uA); ${END} }` }));
    m.position.set(x, y, -.02 * w); m.rotation.z = a; m.scale.set(L, w, 1); m.renderOrder = -10; this.scene.add(m); const o = { x, y, a, L, w, r: L, m, age: 0 }; this.streams.push(o); return o;
  }
  removeStream(o) { o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.dispose(); this.streams.splice(this.streams.indexOf(o), 1); }
  makePellets() {
    const leaf = new Parts(), meat = new Parts();
    leaf.ball(V(0, 0, 0), .72, '#59c93c', [1, 0, .05, 0], V(1, .92, .8), 12); leaf.ball(V(.1, .12, .32), .36, '#c8f56a', [1, 0, .05, 0], undefined, 10);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; leaf.ball(V(Math.cos(a) * .66, Math.sin(a) * .66, .08), .34, k % 2 ? '#8fe04c' : '#3fa838', [Math.cos(a), Math.sin(a), .07, k], undefined, 8); }
    meat.ball(V(), .74, '#e8455a', [1, 0, .05, 0], V(1.15, .85, .8)); meat.ball(V(.45, .3, .16), .42, '#ff8d86', [0, 1, .06, 1], undefined, 10); meat.ball(V(-.45, -.25, .14), .4, '#c42a50', [0, 1, .06, 2], undefined, 10); meat.ball(V(-.05, .14, .52), .22, '#ffd2c4', undefined, undefined, 8);
    this.pelletMat = limbMaterial(); this.pel = {};
    for (const [k, p] of [['plant', leaf], ['meat', meat]]) { const m = new THREE.InstancedMesh(p.build(), this.pelletMat, 220); m.frustumCulled = false; m.count = 0; this.scene.add(m); this.pel[k] = m; }
    this.dummy = new THREE.Object3D();
    const fr = new Parts(); this.tips = [];   // tips: where a bunch of algae sits on each leaf, and how that leaf sways
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * 6.283 + Math.random() * .4, L = .9 + Math.random() * .9, bend = (Math.random() - .5) * 1.2, px = Math.cos(a), py = Math.sin(a);
      fr.tube(t => V(px * L * t - py * bend * t * t, py * L * t + px * bend * t * t, -.5 + .5 * t), t => .11 * (1 - t * .55) * (1 + .35 * Math.sin(t * 22)) * Math.sqrt(1 - Math.pow(t, 8) * .999), 26, 7, '#1d6f4e', k % 3 ? '#9be35a' : '#ffd66b', t => [-py, px, .13 * t, t * 3 + k], .7); this.tips.push({ x: px * L * .8 - py * bend * .64, y: py * L * .8 + px * bend * .64, z: -.1, sx: -py * .104, sy: px * .104, ph: 2.4 + k });
    }
    fr.ball(V(0, 0, -.4), .3, '#1d6f4e'); this.frond = fr.build(); this.makeRoots();
  }
  // the floor of a feeding bed: thick roots winding out from the middle, with broad leaves between them
  makeRoots() {
    const g = new Parts(), R = (a, b) => a + Math.random() * (b - a);
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * 6.283 + R(-.2, .2), L = R(.75, 1.1), w = R(2, 4), h = R(.06, .13), px = Math.cos(a), py = Math.sin(a), at = t => { const s = Math.sin(t * w + k) * h * t * 2; return V(px * L * t - py * s, py * L * t + px * s, -.12 + .05 * Math.sin(t * 5 + k)); };
      g.tube(at, t => .06 * (1 - t * .8) * (1 + .2 * Math.sin(t * 30)), 30, 8, '#4a3524', '#7a6a35');
      for (let j = 1; j < 5; j++) { const o = at(j * .2 + .08), b = a + (j % 2 ? 1 : -1) * R(.6, 1.1), l = R(.2, .32), c = Math.cos(b), d = Math.sin(b); g.tube(t => V(o.x + c * l * t, o.y + d * l * t, o.z + .1 * t), t => .075 * Math.pow(Math.sin(Math.PI * Math.min(.985, Math.max(.03, t))), .7), 12, 8, '#1f6b45', j % 2 ? '#79c24a' : '#4fa85a', t => [-d, c, .03 * t, t * 2 + k + j], .18); }
    }
    this.rootsMesh = g.build();
  }
  addRoots(x, y, r) { const mat = limbMaterial(); mat.uniforms.uFog.value = .3; const m = new THREE.Mesh(this.rootsMesh, mat); m.position.set(x, y, -r * .16 - 1.2 * r / 6); m.rotation.z = x + y; m.scale.setScalar(.01); this.scene.add(m); const o = { m, r, s: 0 }; this.roots.push(o); return o; }
  removeRoots(o) { o.m.removeFromParent(); o.m.material.dispose(); this.roots.splice(this.roots.indexOf(o), 1); }
  // where a bunch of algae hangs, on leaf i of a plant
  leafAt(p, i) { const T = this.tips[i], c = Math.cos(p.turn), s = Math.sin(p.turn), k = Math.sin(this.time * 1.4 + p.x - T.ph), x = T.x + T.sx * k, y = T.y + T.sy * k, R = p.r * Math.max(.2, p.s); return { x: p.x + (x * c - y * s) * R, y: p.y + (x * s + y * c) * R, z: p.m.position.z + T.z * R + p.r * .12 }; }
  addPlant(x, y, r, high) { const mat = limbMaterial(); mat.uniforms.uFog.value = .18; const m = new THREE.Mesh(this.frond, mat); m.position.set(x, y, -r * (high ? .5 : .75)); const turn = m.rotation.z = Math.random() * 6.28; m.scale.setScalar(.01); this.scene.add(m); const p = { x, y, r, m, turn, s: 0, t: Math.random() * 9 }; this.plants.push(p); return p; }
  removePlant(p) { p.m.removeFromParent(); p.m.material.dispose(); this.plants.splice(this.plants.indexOf(p), 1); }
  makeSparks() {
    const n = this.sn = 1000; this.sp = new Float32Array(n * 3); this.sc = new Float32Array(n * 4); this.sv = new Float32Array(n * 5); this.si = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.sc, 4)); g.setAttribute('aR', this.sr = new THREE.BufferAttribute(new Float32Array(n), 1));
    this.sparkU = { uPx: { value: 1 } };
    this.sparks = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.sparkU,
      vertexShader: 'attribute vec4 aC; attribute float aR; uniform float uPx; varying vec4 c; void main(){ c=aC; vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=aR*uPx/-p.z; }',
      fragmentShader: `varying vec4 c; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); float o=smoothstep(1.,.7,d)*(.5+.5*d); o+=smoothstep(.3,.1,length(p-vec2(-.35,-.35)))*.5; if(o*c.a<.01)discard; gl_FragColor=vec4(c.rgb,o*c.a); ${END} }` }));
    this.sparks.frustumCulled = false; this.sparks.renderOrder = 50; this.scene.add(this.sparks);
  }
  burst(x, y, color, n, speed, size, life = .8) {
    const c = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const i = this.si = (this.si + 1) % this.sn, a = Math.random() * 6.283, v = speed * (.25 + Math.random());
      this.sp.set([x, y, .3 * size], i * 3); this.sv.set([Math.cos(a) * v, Math.sin(a) * v, (Math.random() - .3) * v, life * (.6 + Math.random() * .6), life], i * 5);
      this.sc.set([c.r, c.g, c.b, .9], i * 4); this.sr.array[i] = size * (.5 + Math.random());
    }
  }
  addCloud(x, y, r, wild) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uA: { value: 0 }, uS: { value: Math.random() * 50 }, uC1: { value: new THREE.Color(wild ? '#c8e600' : '#dd7cff') }, uC2: { value: new THREE.Color(wild ? '#ffd9a0' : '#f9d2ff') } },
      vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA,uS; uniform vec3 uC1,uC2; void main(){ float a=atan(v.y,v.x),d=length(v); float w=sin(a*3.+uS+uT)*.08+sin(a*5.-uT*1.3+uS)*.06; float o=smoothstep(.92+w,.2,d)*(.7+.3*sin(d*14.-uT*3.+a*2.)); gl_FragColor=vec4(mix(uC1,uC2,d),o*uA*.7); ${END} }` }));
    m.position.set(x, y, r * .2); m.scale.setScalar(r); m.renderOrder = 40; this.scene.add(m); const c = { x, y, r, m, life: wild ? 1e9 : 4, age: 0, wild }; this.clouds.push(c); return c;
  }
  // expanding shockwave used by dashes, bites, shocks and evolution
  addRing(x, y, r, color, life = .5, jag = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uK: { value: 0 }, uJ: { value: jag }, uT: this.bgU.uT, uC: { value: new THREE.Color(color) } },
      vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uK,uJ,uT; uniform vec3 uC; float h(float n){ return fract(sin(n*91.3)*4375.5); }
        void main(){ float a=atan(v.y,v.x),d=length(v); float R=mix(.15,.88,1.-pow(1.-uK,2.5)); float o=smoothstep(.12*(1.-uK)+.02,0.,abs(d-R));
          if(uJ>.5){ float s=floor(uT*22.); for(float i=0.;i<7.;i++){ float b=6.283*h(i+s)-3.1416; float w=(h(floor(d*9.)+i*7.+s)-.5)*.5; float e=abs(atan(sin(a-b-w),cos(a-b-w)))*d; o+=smoothstep(.035,.0,e)*step(d,R)*1.3; } }
          gl_FragColor=vec4(uC*(1.+uJ),clamp(o*(1.-uK),0.,1.)); ${END} }` }));
    m.position.set(x, y, 0); m.scale.setScalar(r); m.renderOrder = 45; this.scene.add(m); this.rings.push({ m, t: 0, life });
  }
  // blood or poison left hanging in the water
  drip(x, y, color, size, life = 2.6) { const c = this.gc.set(color), i = this.si = (this.si + 1) % this.sn, a = Math.random() * 6.283; this.sp.set([x, y, -.1 * size], i * 3); this.sv.set([Math.cos(a) * size * .5, Math.sin(a) * size * .5, 0, life, life], i * 5); this.sc.set([c.r, c.g, c.b, .8], i * 4); this.sr.array[i] = size * (.6 + Math.random() * .8); }
  /* the home reef and the edge of its territory */
  get reef() { return this.reefs.home; }
  setReef(level, id = 'home', coral, line = '#ff9e85', heart = ['#ff7f6b', '#ffe3d6'], form = -1) {
    // each bank is a mesh of its own, so that banks off the screen cost nothing. A reef that grows keeps the banks it had, and new ones are built one a frame, so that nothing stutters
    const old = this.reefs[id], look = JSON.stringify([coral || 0, form]), keep = old?.look === look ? old.banks : null; if (keep) old.banks = []; this.clearReef(id);
    const C = new THREE.Color(line), plan = coralPlan(level, id), g = new THREE.Group(), m = new THREE.Group(); m.material = limbMaterial({ rigid: true }); m.material.uniforms.uFog.value = .06; g.add(m); const s = new THREE.Group(); g.add(s);   // s holds what you built (homestead.js)
    const banks = (keep || []).filter(b => { if (b.k < plan.length) return true; b.geometry.dispose(); return false; }), todo = plan.slice(banks.length), from = banks.length; for (const b of banks) { b.material = m.material; m.add(b); } const h = new THREE.Mesh(heartGeometry(...heart), limbMaterial({ rigid: true })); g.add(h);
    const e = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uP: { value: 0 }, uC: { value: C } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy*1.06; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uP; uniform vec3 uC; void main(){ float d=length(v),a=atan(v.y,v.x+1e-5); float w=d+.006*sin(a*18.+uT*.8); float line=smoothstep(.014,.003,abs(w-.985))*(.55+.45*smoothstep(-.2,.3,sin(a*46.+uT*.5))); float in_=smoothstep(1.,.96,w)*(.035+.12*smoothstep(.72,1.,w)); gl_FragColor=vec4(mix(uC,vec3(1.,.95,.85),uP),min(1.,line*.8+in_+uP*smoothstep(1.,.9,w)*.35)); ${END} }` })); e.renderOrder = -20; g.add(e);
    const q = this.reefs[id] = { plan, banks, todo, from, coral, form, look, g, m, e, h, s, grow: 0, pulse: 1, hit: 0 }; this.scene.add(g); if (id === 'home' && !from) while (todo.length) this.buildBank(q);
  }
  // the old, empty reef you find at the start: grey and still. Its colour comes back as k goes from 0 to 1
  setOldReef(k, [dark, pale] = ['#6b7880', '#a9b5b8']) {
    const mix = (c, old) => '#' + new THREE.Color(old).lerp(new THREE.Color(c), k).getHexString();
    this.setReef(1, 'home', HOMECORAL.map(([a, b]) => [mix(a, dark), mix(b, pale)]), mix('#ff9e85', '#8fa9b0'), [mix('#ff7f6b', '#5f6b74'), mix('#ffe3d6', '#a3afb3')]); Object.assign(this.reefs.home, { grow: 1, pulse: 0, still: true });
  }
  /* rock shelters: boulders with moss and hanging weed over the way in */
  placeShelter(s, x, y, S) {
    let m = (this.dens ??= {})[s.id]; if (!m) { const geo = (this.denGeo ??= [])[s.kind] ??= shelterGeometry(s.kind); m = this.dens[s.id] = new THREE.Mesh(geo, this.denMat ??= stoneMaterial()); m.rotation.z = s.turn; this.scene.add(m); }
    [x, y, S] = this.swelled(x, y, S); m.position.set(x, y, 0); m.scale.setScalar(S); this.denMat.uniforms.uT.value = this.time;
  }
  dropShelter(id) { const m = this.dens?.[id]; if (m) { m.removeFromParent(); delete this.dens[id]; } }
  clearShelters() { for (const id in this.dens || {}) this.dropShelter(id); }
  buildBank(q) { const o = q.todo.shift(), b = new THREE.Mesh(reefGeometry([o], q.coral, q.form), q.m.material); b.k = o.k; q.banks.push(b); q.m.add(b); this.placeBank(q, b); }
  // banks of the home reef can be moved, turned or put away. at = where each one stands (see bankAt in shape.js), and plan = what is solid now
  placeBanks(q, at, plan) { q.at = at; q.plan = plan; for (const b of q.banks) this.placeBank(q, b); }
  placeBank(q, b) { const p = q.at?.[b.k]; if (!q.at) return; b.visible = !!p; if (!p) return; const c = Math.cos(p.a), s = Math.sin(p.a); b.rotation.z = p.a; b.position.x = p.x - (p.from.x * c - p.from.y * s); b.position.y = p.y - (p.from.x * s + p.from.y * c); }
  // the shore: a bank of pale sand with waves sliding over it, and sunlight pouring in
  setShore(on) {
    if (!on) { if (this.shore) { this.shore.removeFromParent(); this.shore.geometry.dispose(); this.shore.material.dispose(); this.shore = null; } return; } if (this.shore) return;
    const m = this.shore = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA; float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float d=length(v), y=v.y-.12+.1*sin(v.x*3.+.6)+.05*sin(v.x*8.+uT*.15)+(n(v*7.)-.5)*.06;
          float sand=smoothstep(-.32,.3,y), rip=n(vec2(v.x*9.+n(v*5.)*3.,v.y*46.)); vec3 c=mix(vec3(.6,.4,.2),vec3(.82,.6,.34),rip)*(.84+.16*n(v*60.));
          float foam=0.; for(float i=0.;i<3.;i++){ float p=fract(uT*.07+i/3.), e=y-(.42-p*.55)+(n(vec2(v.x*11.+i*7.,uT*.25))-.5)*.05; foam+=(smoothstep(.02,0.,abs(e))*.8+smoothstep(.1,0.,e)*step(0.,e)*.16)*sin(p*3.1416); }
          float sun=pow(max(0.,1.-length((v-vec2(.05,.55))*vec2(.8,1.))),2.); c+=vec3(1.,.8,.45)*sun*.3; float o=max(sand*.92,foam*.75)+sun*.2;
          c=mix(c,vec3(1.),clamp(foam,0.,1.)*.75); gl_FragColor=vec4(c,clamp(o,0.,1.)*smoothstep(1.,.55,d)*uA); ${END} }` })); m.renderOrder = -15; this.scene.add(m);
  }
  placeShore(dt, x, y, R) { const m = this.shore; if (!m) return; [x, y, R] = this.swelled(x, y, R); const u = m.material.uniforms.uA; u.value = Math.min(1, u.value + dt * .6); m.position.set(x, y, -R * .03); m.scale.setScalar(R); }
  clearReef(id = 'home') { const q = this.reefs[id]; if (!q) return; q.g.removeFromParent(); for (const b of q.banks) b.geometry.dispose(); q.m.material.dispose(); for (const m of [q.e, q.h]) { m.geometry.dispose(); m.material.dispose(); } delete this.reefs[id]; }
  // while you grow up, the places on the map are drawn at their old size around you (growth.js)
  swelled(x, y, s) { const w = this.swell; return w ? [w.x + (x - w.x) * w.k, w.y + (y - w.y) * w.k, s * w.k] : [x, y, s]; }
  placeReef(id, dt, x, y, S, R, health = 1) {
    const q = this.reefs[id]; if (!q) return; [x, y, S] = this.swelled(x, y, S); R *= this.swell?.k ?? 1; q.grow = Math.min(1, q.grow + dt * .8); q.pulse = Math.max(0, q.pulse - dt * .7); q.hit = Math.max(0, q.hit - dt * 4); const k = 1 - Math.pow(1 - q.grow, 3), n = this.bgU.uT.value, beat = q.still ? 0 : Math.pow(Math.max(0, Math.sin(n * (health < .5 ? 5 : 2.4))), 6);
    q.g.position.set(x, y, 0); q.up = k; if (q.todo.length) this.buildBank(q); q.m.scale.setScalar(S); q.s.scale.setScalar(S); for (const b of q.banks) { const u = b.k < q.from ? 1 : k; b.scale.z = .2 + .8 * u; b.position.z = -2.4 * (1 - u); } /* new coral rises from below */ q.m.material.uniforms.uPhase.value = n * 1.2; q.e.scale.setScalar(R * 1.06 * (.8 + .2 * k)); q.e.position.z = -S; q.e.material.uniforms.uP.value = q.pulse;
    q.h.scale.setScalar(S * 1.25 * (1 + beat * .07 - q.hit * .1) * (.75 + .25 * health)); q.h.rotation.z = n * .1; q.h.material.uniforms.uPhase.value = n * 2; q.h.material.uniforms.uFlash.value = q.hit;
  }
  addGhost(model, r, x, y, h) { this.ghosts.push({ model, r, x, y, h, t: 0 }); }
  makeRock() {
    if (!this.rockGeo) { const g = new Parts(); for (let k = 0; k < 9; k++) { const a = k * 2.4, q = k ? .5 : 0; g.ball(V(Math.cos(a) * q, Math.sin(a) * q, Math.sin(k * 3.1) * .25), k ? .48 : .75, ['#4a3d57', '#5d4b63', '#3a3049'][k % 3], undefined, V(1, .8 + (k % 3) * .15, .85), 7); } for (let k = 0; k < 8; k++) { const a = k * .785 + .3; g.ball(V(Math.cos(a) * .72, Math.sin(a) * .72, .42), .13, '#ffe27a', [0, 0, 0, 0], undefined, 8); } g.ball(V(.05, .1, .78), .22, '#fff0a8'); this.rockGeo = g.build(); }
    const m = new THREE.Mesh(this.rockGeo, limbMaterial({ rigid: true })); this.scene.add(m); return m;
  }
  makeOrb(part, look) {
    const g = new THREE.Group(), b = new CellModel({ len: 1, taper: 0, a: '#fff3b0', b: '#ffb93f', pat: 0, parts: [], bare: false }), q = { t: part, a: 0 }, p = new CellModel({ ...look, parts: [q], bare: true }), c = partAnchor(look, q); p.group.position.set(-c.x * .55 - .1, -c.y * .55, 0); p.group.scale.setScalar(.55); b.limbs.visible = false; b.mm.uniforms.uFade.value = .5; g.add(p.group, b.group); this.scene.add(g); return { g, b, p, dispose() { b.dispose(); p.dispose(); g.removeFromParent(); } };
  }
  // draw one of every short-lived effect up front and keep its material, so nothing stutters the first time it appears
  warmUp() {
    this.denGeo = [0, 1, 2].map(shelterGeometry); this.placeShelter({ id: 'warm', kind: 0, turn: 0 }, 0, 0, 1);
    this.setReef(1, 'warm'); this.setShore(true); this.spot(0, 0, 1, 1); this.addStream(0, 0, 0, 1, 1); this.addCloud(0, 0, 1); this.addRing(0, 0, 1, '#fff'); const p = this.addPlant(0, 0, 1), rock = this.makeRock(), q = this.reefs.warm, list = [q.m, q.e, q.h, this.shore, this.streams.pop().m, this.clouds.pop().m, this.rings.pop().m, p.m, rock]; this.plants.length = 0; this.shore = null; delete this.reefs.warm;
    this.darkM.visible = true; this.composer.render(); if (!this.glow) this.renderer.render(this.scene, this.cam); this.dropShelter('warm'); q.g.removeFromParent(); for (const m of list) m.removeFromParent(); this.warm = list; this.spotN = 0; this.spotsDone();
  }
  setStage(s, now) { this.stage = s; this.tint(now); }
  setZone(z, now) { this.zone = z; this.shade(now); }
  // a change of the sea colours the water everywhere: { pal, k = how strongly, dark }, or null when it is over
  setSea(sea, now) { this.sea = sea; this.shade(now); }
  shade(now) { this.darkTo = Math.max(this.zone?.dark || 0, this.sea?.dark || 0); if (now) this.dark = this.darkTo; this.tint(now); }
  // water colour comes mostly from the zone, with a hint of the growth stage
  tint(now) { WATER[this.stage || 0].forEach((c, i) => { this.waterTo[i].set(c); if (this.zone?.pal) this.waterTo[i].lerp(new THREE.Color(this.zone.pal[i]), .82); if (this.sea) this.waterTo[i].lerp(new THREE.Color(this.sea.pal[i]), this.sea.k); if (now) this.water[i].copy(this.waterTo[i]); }); }
  resize() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h); this.pxU.value.set(1 / (w * this.ratio), 1 / (h * this.ratio));
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.bgU.uAsp.value = w / h; this.driftU.uRes.value = h * this.ratio; this.glowU.uPx.value = this.sparkU.uPx.value = h * this.ratio / Math.tan(FOV * Math.PI / 360);
  }
  get halfW() { return this.half * this.cam.aspect; }
  // follow a point; half = half the visible height in world units
  frame(dt, x, y, half, snap) {
    if (this.cam.aspect < 1) half *= 1 + (1 - this.cam.aspect) * .7;
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.6), ox = this.focus.x, oy = this.focus.y;
    this.half += (half - this.half) * (snap ? 1 : 1 - Math.exp(-dt * 3)); this.focus.x += (x - ox) * k; this.focus.y += (y - oy) * k;
    if (!snap) { this.off.x += (this.focus.x - ox) / this.half; this.off.y += (this.focus.y - oy) / this.half; }
    this.time += dt; this.bgU.uT.value = this.time; this.shake = Math.max(0, this.shake - dt * 2.5);
    const D = this.half / Math.tan(FOV * Math.PI / 360), s = this.shake * this.shake * this.half * .06, sx = Math.sin(this.time * 71) * s, sy = Math.cos(this.time * 83) * s;
    this.cam.position.set(this.focus.x + sx, this.focus.y - D * TILT + sy, D * .955); this.cam.lookAt(this.focus.x + sx, this.focus.y + sy, 0); this.cam.near = D * .1; this.cam.far = D * 6; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    for (let i = 0; i < 3; i++) this.water[i].lerp(this.waterTo[i], Math.min(1, dt * .8)); waterColor.value.copy(this.water[1]).lerp(this.water[2], .35);
    const H = this.half;
    for (const g of this.giants) {
      g.a += Math.sin(this.time * .1 + g.z * 9) * dt * .1; g.x += (Math.cos(g.a) * .06) * dt; g.y += Math.sin(g.a) * .06 * dt; const R = 2.2 * Math.max(1, this.cam.aspect);
      if (!snap) { g.x -= (this.focus.x - ox) / H * .55; g.y -= (this.focus.y - oy) / H * .55; }
      if (Math.abs(g.x) > R * 1.5) g.x = -Math.sign(g.x) * R * 1.45; if (Math.abs(g.y) > 3.4) g.y = -Math.sign(g.y) * 3.3;
      g.m.update(dt, g.r * H, this.focus.x + g.x * H, this.focus.y + g.y * H, g.z * H, g.a, .15);
    }
    for (const o of this.roots) { o.s = Math.min(1, o.s + dt * .8); o.m.scale.setScalar(o.r * o.s); o.m.material.uniforms.uPhase.value = this.time * 1.2 + o.r; }
    for (const p of this.plants) { p.s = Math.min(1, p.s + dt * .6); p.m.scale.setScalar(p.r * p.s); p.m.material.uniforms.uPhase.value = this.time * 1.4 + p.x; }
    for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i]; c.life -= dt; c.age += dt; c.m.material.uniforms.uA.value = Math.min(c.wild ? .85 : 1, c.life * .7, c.age * 3); c.m.scale.setScalar(c.r * (c.wild ? 1.08 + .05 * Math.sin(this.time + c.x) : 1.25 - c.life * .08)); if (c.life <= 0) { c.m.removeFromParent(); c.m.geometry.dispose(); c.m.material.dispose(); this.clouds.splice(i, 1); } }
    for (const o of this.streams) { o.age += dt; o.m.material.uniforms.uA.value = Math.min(1, o.age); }
    this.dark += (this.darkTo - this.dark) * Math.min(1, dt * 1.2); this.darkU.uD.value = this.dark; this.darkM.visible = this.dark > .02;
    for (let i = this.rings.length - 1; i >= 0; i--) { const q = this.rings[i]; q.t += dt; q.m.material.uniforms.uK.value = Math.min(1, q.t / q.life); if (q.t >= q.life) { q.m.removeFromParent(); q.m.geometry.dispose(); q.m.material.dispose(); this.rings.splice(i, 1); } }
    for (let i = this.ghosts.length - 1; i >= 0; i--) { const q = this.ghosts[i], k = (q.t += dt) / .45; if (k >= 1) { q.model.dispose(); this.ghosts.splice(i, 1); continue; } q.model.mm.uniforms.uFade.value = (1 - k) * (1 - k); q.model.update(dt, q.r * (1 + k * .55), q.x, q.y, 0, q.h, 0); q.model.limbs.scale.setScalar(1 - k); for (const e of [...q.model.eyes, ...q.model.jaws]) { e.position.multiplyScalar(1 + k); e.scale.multiplyScalar(1 - k * .8); } }
    for (let i = 0; i < this.sn; i++) { const v = i * 5; if (this.sv[v + 3] <= 0) { this.sc[i * 4 + 3] = 0; continue; } this.sv[v + 3] -= dt; const f = Math.exp(-dt * 2.6); for (let a = 0; a < 3; a++) { this.sp[i * 3 + a] += this.sv[v + a] * dt; this.sv[v + a] *= f; } this.sc[i * 4 + 3] = Math.max(0, Math.min(.9, this.sv[v + 3] / this.sv[v + 4] * 1.4)); }
    for (const a of ['position', 'aC', 'aR']) this.sparks.geometry.attributes[a].needsUpdate = true;
  }
  drawPellets(list) {
    this.pelletMat.uniforms.uPhase.value = this.time * 2; const n = { plant: 0, meat: 0 }, d = this.dummy;
    for (const p of list) { if (n[p.kind] >= 220) continue; d.position.set(p.x, p.y, (p.z || 0) + Math.sin(this.time + p.spin * 9) * p.r * .3); d.rotation.set(Math.sin(this.time * .7 + p.spin) * .4, 0, p.spin + this.time * .3); d.scale.setScalar(p.r * Math.min(1, p.age * 3)); d.updateMatrix(); this.pel[p.kind].setMatrixAt(n[p.kind]++, d.matrix); }
    for (const k in n) { this.pel[k].count = n[k]; this.pel[k].instanceMatrix.needsUpdate = true; }
  }
  // swap between the open water and the editor's own small scene
  use(scene, cam) { this.now = scene ? [scene, cam] : null; this.pass.scene = scene || this.scene; this.pass.camera = cam || this.cam; (scene || this.scene).add(this.bg, this.back, this.fore); this.fore.visible = !scene; }
  render() { if (this.glow) this.composer.render(); else this.renderer.render(...(this.now || [this.scene, this.cam])); }
  toWorld(nx, ny) { const a = V(nx, ny, .5).unproject(this.cam).sub(this.cam.position), t = -this.cam.position.z / a.z; return { x: this.cam.position.x + a.x * t, y: this.cam.position.y + a.y * t }; }
  toScreen(x, y) { const p = V(x, y, 0).project(this.cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }
  // picture of a single cell for menus
  portrait(look, size = 260, part) {
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(33, 1, .1, 50), m = new CellModel(look);
    m.blink = 9; m.phase = 2; m.update(0, 1, .3, .16, 0, part ? 0 : .5, .2); m.lx = .15; m.ly = -.1; m.blink = 9; m.update(.0001, 1, .3, .16, 0, part ? 0 : .5, .2, .3, -.2); sc.add(m.group); if (part) { const c = partAnchor(look, look.parts[0] || look.trims[0]), o = part; cam.position.set(c.x + .3 + o.x, c.y + .16 + o.y - o.d * .3, o.d); cam.lookAt(c.x + .3 + o.x, c.y + .16 + o.y, 0); m.group.rotation.z = 0; } else { cam.position.set(-.05, -1.7, 6.2); cam.lookAt(-.05, 0, 0); }
    const c = this.shoot(sc, cam, size); m.dispose(); return c;
  }
  // a picture of a small scene, with nothing behind it
  shoot(sc, cam, size) {
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), R = this.renderer, old = R.getClearColor(new THREE.Color()), oa = R.getClearAlpha(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam);
    const px = new Uint8Array(size * size * 4); R.readRenderTargetPixels(rt, 0, 0, size, size, px); R.setRenderTarget(null); R.setClearColor(old, oa);
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), im = x.createImageData(size, size), lut = Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 1 / 2.2) * 255);
    for (let r = 0; r < size; r++) for (let q = 0; q < size; q++) { const s = ((size - 1 - r) * size + q) * 4, o = (r * size + q) * 4, a = px[s + 3]; for (let k = 0; k < 3; k++) im.data[o + k] = lut[a ? Math.min(255, Math.round(px[s + k] * 255 / a)) : 0]; im.data[o + 3] = a; }
    x.putImageData(im, 0, 0); rt.dispose(); c.setAttribute('aria-hidden', 'true'); return c;
  }
}
