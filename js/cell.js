// Builds and animates every cell in the game from a small "look" description.
import { boulders } from './cover.js';
import * as THREE from '../vendor/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// bodies curve into turns and ripple as they swim; every shader and attached eye uses the same maths
// uSpine holds how far each joint of the trailing spine has swung sideways; the head leans into the turn
const BEND = `uniform float uBend,uSwim,uPhase,uSpine[6];
  float spine(float x){ if(x>=.2) return uBend*(x-.2)*(x-.2); float t=min((.2-x)/.62,4.999); int i=int(t); float f=t-float(i),a=uSpine[i>0?i-1:0],b=uSpine[i],c=uSpine[i+1],d=uSpine[i<4?i+2:5]; return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a))); }
  uniform vec3 uDent;   // a push on one side: its direction, and how deep. That side goes in and the rest swells
  vec3 bend(vec3 p){ float l=length(p.xy),k=max(0.,dot(p.xy,uDent.xy)); vec2 across=p.xy-uDent.xy*dot(p.xy,uDent.xy); p.xy+=across*uDent.z*.4-uDent.xy*uDent.z*k*k/max(l,.2); p.y+=spine(p.x)+uSwim*sin(p.x*1.9+uPhase*.8)*(.3+max(0.,.4-p.x)*.62); return p; }`;
import { sides, sizeOf } from './data.js';
import { MODELS } from './models.js';
import { TRIM_SHAPES, eyeShapes } from './trims.js';
const LIGHT = 'vec3 L=normalize(vec3(-.45,.6,.75));';
export const waterColor = { value: new THREE.Color('#17998f') };

/* ---------- body outline ---------- */
const hump = (x, at) => Math.exp(-(((x - at) / .38) ** 2));
export const girth = (l, x) => l.fw || l.mw || l.bw ? 1 + ((l.fw || 1) - 1) * hump(x, .6) + ((l.mw || 1) - 1) * hump(x, 0) + ((l.bw || 1) - 1) * hump(x, -.6) : 1;   // front, middle and back width
export function bodyPoint(look, d) {
  const a = Math.atan2(d.y, d.x), flat = 1 - Math.abs(d.z);
  let q = 1; if (look.sq) { const m = Math.hypot(d.x, d.y); if (m > 1e-4) q = 1 + (m / Math.pow(Math.pow(Math.abs(d.x), look.sq) + Math.pow(Math.abs(d.y), look.sq), 1 / look.sq) - 1) * flat; }   // above 2 is boxy, below 2 is pointed
  const k = q * (1 + (look.taper || 0) * d.x) * (1 + (look.lump || 0) * Math.sin((look.freq || 1) * a) * flat) * girth(look, d.x);
  const s = 1 / Math.sqrt(look.len);
  const x = d.x * q * look.len * s; return V(x * (1 + (look.lump || 0) * Math.sin((look.freq || 1) * a) * flat), d.y * k * s + (look.curve || 0) * (x * x - .4), d.z * .74 * k * s);
}
export const edge = (look, a) => bodyPoint(look, V(Math.cos(a), Math.sin(a), 0));

/* ---------- geometry builder: many small parts merged into one mesh ---------- */
export class Parts {
  constructor() { this.p = []; this.n = []; this.c = []; this.w = []; this.i = []; }
  // wave(t) -> [dirX, dirY, amount, phase]
  tube(path, rad, segs, sides, c0, c1, wave = () => [0, 0, 0, 0], flat = 1) {
    const base = this.p.length / 3, A = new THREE.Color(c0), B = new THREE.Color(c1), C = new THREE.Color();
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, p = path(t), T = path(Math.min(1, t + .01)).sub(path(Math.max(0, t - .01))).normalize();
      const up = Math.abs(T.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), S = V().crossVectors(up, T).normalize(), U = V().crossVectors(T, S);
      const r = rad(t), w = wave(t); C.lerpColors(A, B, t);
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * Math.PI * 2, n = S.clone().multiplyScalar(Math.cos(a)).addScaledVector(U, Math.sin(a) * flat);
        this.p.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
        n.normalize(); this.n.push(n.x, n.y, n.z); this.c.push(C.r, C.g, C.b); this.w.push(...w);
        if (s < segs && k < sides) { const q = base + s * (sides + 1) + k, m = q + sides + 1; this.i.push(q, q + 1, m, m, q + 1, m + 1); }
      }
    }
    return this;
  }
  ball(c, r, col, wave = [0, 0, 0, 0], sq = V(1, 1, 1), det = 12) {
    const g = new THREE.SphereGeometry(1, det, Math.round(det * .7)), P = g.attributes.position, base = this.p.length / 3, C = new THREE.Color(col);
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k), y = P.getY(k), z = P.getZ(k), n = V(x / sq.x, y / sq.y, z / sq.z).normalize();
      this.p.push(c.x + x * r * sq.x, c.y + y * r * sq.y, c.z + z * r * sq.z);
      this.n.push(n.x, n.y, n.z); this.c.push(C.r, C.g, C.b); this.w.push(...wave);
    }
    for (const k of g.index.array) this.i.push(base + k);
    g.dispose(); return this;
  }
  // turn and resize everything added since a given point, around the place it is attached
  adjust(from, o, turn, size) {
    const c = Math.cos(turn), s = Math.sin(turn); for (let i = from; i < this.p.length; i += 3) { const x = (this.p[i] - o.x) * size, y = (this.p[i + 1] - o.y) * size; this.p[i] = o.x + x * c - y * s; this.p[i + 1] = o.y + x * s + y * c; this.p[i + 2] *= size; const n = this.n[i], m = this.n[i + 1]; this.n[i] = n * c - m * s; this.n[i + 1] = n * s + m * c; const k = i / 3 * 4, u = this.w[k], v = this.w[k + 1]; this.w[k] = u * c - v * s; this.w[k + 1] = u * s + v * c; this.w[k + 2] *= size; }
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('color', f(this.c, 3)); g.setAttribute('aW', f(this.w, 4)); g.setIndex(this.i);
    return g;
  }
}

/* ---------- materials ---------- */
export function limbMaterial(extra = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uPhase: { value: 0 }, uBend: { value: 0 }, uSpine: { value: [0, 0, 0, 0, 0, 0] }, uDent: { value: new THREE.Vector3(1, 0, 0) }, uSwim: { value: 0 }, uFlash: { value: 0 }, uFog: { value: 0 }, uWater: waterColor }, defines: extra.rigid ? { RIGID: 1 } : {}, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aW; attribute vec3 color; ${BEND} varying vec3 vN,vC,vP;
      void main(){ vec3 p=position; float ph=uPhase-aW.w;
      #ifdef USE_INSTANCING
        ph+=instanceMatrix[3].x*1.7;
      #endif
        p.xy+=aW.xy*sin(ph)*aW.z;
      #ifndef RIGID
        p=bend(p);
      #endif
        vec4 q=vec4(p,1.); vec3 n=normal;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
      #endif
        vN=mat3(modelMatrix)*n; vN/=max(length(vN),1e-6); vC=color; vec4 w=modelMatrix*q; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uFlash,uFog; uniform vec3 uWater; varying vec3 vN,vC,vP;
      void main(){ ${LIGHT} vec3 N=vN/max(length(vN),1e-5), E=normalize(cameraPosition-vP); if(dot(N,E)<0.)N=-N;
        float d=dot(N,L)*.5+.5, f=pow(clamp(1.-dot(N,E),.0001,1.),2.5); vec3 H=normalize(L+E);
        vec3 c=vC*(.3+.85*d*d)+mix(vC,vec3(1.),.4)*f*.5+pow(max(dot(N,H),.0001),50.)*.55;
        c=mix(c,vec3(1.,.95,.9),uFlash*.75); c=mix(c,uWater,uFog); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// op: how solid a body is, from 0 (clear jelly) to 1 (nothing shows through). skin: its surface, see SKINS in species.js. ss: how fine the skin's detail is
function membraneMaterial(look) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uA: { value: new THREE.Color(look.a) }, uB: { value: new THREE.Color(look.b) }, uPat: { value: look.pat || 0 }, uPS: { value: 1 }, uPC: { value: .75 }, uThick: { value: look.thick || 0 }, uOp: { value: 0 }, uSkin: { value: 0 }, uSS: { value: 1 },
      uPhase: { value: 0 }, uBend: { value: 0 }, uSpine: { value: [0, 0, 0, 0, 0, 0] }, uDent: { value: new THREE.Vector3(1, 0, 0) }, uSwim: { value: 0 }, uGulp: { value: -9 }, uFlash: { value: 0 }, uFog: { value: 0 }, uFade: { value: 1 }, uBites: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, 0)) }, uWater: waterColor },
    vertexShader: `${BEND} uniform float uGulp; varying vec3 vN,vP,vO;
      void main(){ vec3 p=position; p+=normal*(sin(p.x*3.+uPhase*.6)*.02+sin(p.y*4.-uPhase*.47)*.018); float gu=(p.x-uGulp)*3.6; p+=normal*.17*exp(-gu*gu); p=bend(p); vO=position;
        vN=mat3(modelMatrix)*normal; vN/=max(length(vN),1e-6); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform mat4 modelMatrix; uniform float uOp,uSkin,uSS; uniform vec3 uA,uB,uWater; uniform float uPat,uPS,uPC,uThick,uFlash,uFog,uFade; uniform vec3 uBites[5]; varying vec3 vN,vP,vO;
      vec2 h(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
      float cells(vec2 p){ vec2 i=floor(p),f=fract(p); float m=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); m=min(m,length(g+h(i+g)*.8+.1-f)); } return m; }
      vec3 stud(vec2 p){ vec2 i=floor(p),f=fract(p),b=vec2(0.); float m=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),d=g+h(i+g)*.7+.15-f; float l=length(d); if(l<m){ m=l; b=d; } } return vec3(b,m); }   // direction and distance to the nearest stud
      void main(){ ${LIGHT} vec3 N=vN/max(length(vN),1e-5); float solid=smoothstep(.15,.85,uOp),ao=1.,gloss=.3,sheen=0.;
        if(uSkin>1.5){ vec2 g=vec2(0.),u=vO.xy*uSS;
          if(uSkin<2.5){ vec3 q=stud(u*4.6); g=-q.xy*1.5*smoothstep(.75,.45,q.z); ao=1.-.42*smoothstep(.36,.62,q.z); gloss=.22; }
          else if(uSkin<3.5){ float w=u.x*13.+u.y*u.y*3.; g=vec2(cos(w),u.y*.46*cos(w))*.55; ao=.84+.16*sin(w); gloss=.3; }
          else if(uSkin<4.5){ vec3 q=stud(u*15.); g=-q.xy*.5; ao=.93; gloss=0.; sheen=1.; }
          else if(uSkin<5.5){ vec2 v=u-vec2(-.95,0.); float l=max(length(v),.01),w=l*11.; g=v/l*cos(w)*.3; ao=.87+.13*sin(w); gloss=1.1; }
          else { vec2 q=u*6.; q.x+=.5*mod(floor(q.y),2.); q=fract(q)-.5; float l=length(q); g=q*1.4*smoothstep(.12,.3,l)*smoothstep(.48,.34,l); ao=1.-.55*smoothstep(.3,.14,l); gloss=.7; }
          vec3 t=mat3(modelMatrix)*vec3(g,0.); N+=t/max(length(modelMatrix[0].xyz),1e-4)*(.35+.65*solid); N/=max(length(N),1e-4); ao=mix(1.,ao,.4+.6*solid); }
        vec3 E=normalize(cameraPosition-vP), H=normalize(L+E);
        float wound=0.; for(int i=0;i<5;i++){ vec3 b=uBites[i]; if(b.z<.01) continue; vec2 q=vO.xy-b.xy; float a=atan(q.y,q.x+1e-5); float w=length(q)/(b.z*(1.+.13*sin(a*7.+b.x*9.)+.07*sin(a*13.))); if(w<.78) discard; wound=max(wound,1.-smoothstep(.8,1.25,w)); }
        float nv=clamp(dot(N,E),0.,.9999), f=pow(1.-nv,1.7), d=dot(N,L)*.5+.5, m=0.;
        vec2 o=vO.xy*uPS; if(uPat<.5) m=0.; else if(uPat<1.5) m=1.-smoothstep(.2,.32,cells(o*2.6+4.));
        else if(uPat<2.5) m=smoothstep(.1,.45,sin(o.x*9.+abs(o.y)*5.));
        else if(uPat<3.5) m=smoothstep(.05,.0,abs(cells(o*2.2)-.42)-.03);
        else if(uPat<4.5) m=smoothstep(.7,-.8,vO.x*uPS); else if(uPat<5.5) m=1.-smoothstep(.2,.36,cells(o*6.+2.));
        else if(uPat<6.5) m=smoothstep(.0,.4,sin(atan(o.y,o.x+1e-4)*3.+length(o)*9.)); else if(uPat<7.5) m=smoothstep(.15,.5,sin(o.x*11.+sin(abs(o.y)*7.)*1.6)*(.4+abs(o.y)));
        else if(uPat<8.5) m=smoothstep(.02,.1,sin(o.x*4.6+sin(o.y*3.4)*1.3)*cos(o.y*5.+sin(o.x*3.1)*1.1)-.1);
        else if(uPat<9.5) m=smoothstep(-.1,.25,sin((o.x+abs(o.y)*.9)*12.)-.25);
        else { vec2 q=vec2(o.x*1.5+.25,abs(o.y)*1.5-.62); q.x-=clamp(floor(q.x+.5),-2.,2.); float r=length(q); m=max(smoothstep(.4,.36,r)*smoothstep(.27,.31,r),smoothstep(.15,.11,r)); }
        m*=smoothstep(.1,.5,vO.z+.1)*uPC/.75;
        vec3 c=mix(uA,uB,.25+.6*f); c=mix(c,uB*.85,m*.75);
        c=c*(.42+.9*d*d)+uA*pow(max(-dot(N,L),.0001),1.5)*.35;
        c+=mix(uA,vec3(1.),.55)*pow(1.-nv,4.)*.75;
        c+=pow(max(dot(N,H),.0001),70.)*1.1+smoothstep(.93,.97,dot(N,normalize(vec3(-.5,.62,.6))))*.35;
        vec3 s=mix(uA,uB,m*.88); s=mix(s,uB*.8,f*.3)*ao; s=s*(.26+.92*d*d)+s*f*.22+mix(uA,vec3(1.),.35)*sheen*pow(1.-nv,2.)*.5+pow(max(dot(N,H),.0001),36.)*gloss*.6;
        c=mix(c*ao,s,solid);
        float rim=smoothstep(.2-.05*uThick,.27-.05*uThick,f); c=mix(c,uB*.42+.08,rim*min(uThick,1.2)*.75);
        float a=clamp(mix(.7,.98,f)+m*.2+uThick*.08,0.,1.); a=mix(a,1.,smoothstep(0.,.9,uOp));
        c=mix(c,vec3(.5,.02,.06)+f*vec3(.5,.1,.1),wound*.92); a=max(a,wound*.95);
        c=mix(c,vec3(1.,.93,.88),uFlash*.7); c=mix(c,uWater,uFog); gl_FragColor=vec4(c,a*uFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/* ---------- shared geometry ---------- */
const eyeGeo = new Parts().ball(V(), 1, '#fffdf4', undefined, V(1, 1, 1), 16).build();
const pupilGeo = new Parts().ball(V(0, 0, .72), .56, '#1b1230', undefined, V(1, 1, .62), 14).ball(V(-.2, .24, 1.02), .17, '#ffffff', undefined, V(1, 1, .6), 8).build();
const cache = new Map(), bodies = new Map();
const shapeKey = l => [l.len, l.taper, l.lump, l.freq, l.fw, l.mw, l.bw, l.sq, l.curve].join();
function makeBody(look) {
  const body = new THREE.IcosahedronGeometry(1, look.parts ? 11 : 14), P = body.attributes.position, N = body.attributes.normal, at = d => bodyPoint(look, d.normalize());
  for (let k = 0; k < P.count; k++) {
    const d = V().fromBufferAttribute(P, k).normalize(), p = bodyPoint(look, d);
    const t1 = Math.abs(d.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), u = V().crossVectors(t1, d).normalize(), v = V().crossVectors(d, u), e = .02;
    const n = at(d.clone().addScaledVector(u, e)).sub(p).cross(at(d.clone().addScaledVector(v, e)).sub(p)).normalize();
    P.setXYZ(k, p.x, p.y, p.z); N.setXYZ(k, n.x, n.y, n.z);
  }
  return body;
}
export const eyeAnchor = (look, a) => bodyPoint(look, V(Math.cos(a) * .72, Math.sin(a) * .72, .62).normalize());
// where a part is attached, in the cell's own space
export function partAnchor(look, p, side = 1) { const v = rawAnchor(look, p, side); if (p.t !== 'stalk' || !(p.s || p.r || p.g)) return v; const o = edge(look, p.a * side).multiplyScalar(.9), t = (p.r || 0) * side, z = sizeOf(p), x = (v.x - o.x) * z, y = (v.y - o.y) * z; return V(o.x + x * Math.cos(t) - y * Math.sin(t), o.y + x * Math.sin(t) + y * Math.cos(t), v.z * z); }
function rawAnchor(look, p, side) { const a = p.a * side; if (p.t === 'eye') return eyeAnchor(look, a); if (p.t === 'stalk') { const e = edge(look, a); return V(e.x * 1.18, e.y * 1.18, .62); } return edge(look, a); }

// one builder per kind of part, all placed by their angle around the outline
const BUILD = {
  flagellum(g, look, a, k = 0, L = 1.55, w = .12) { const e = edge(look, a).multiplyScalar(.9), dir = V(Math.cos(a), Math.sin(a) * .8, 0).normalize(); g.tube(t => V(e.x + dir.x * L * t, e.y + dir.y * L * t, -.05), t => w * (1 - t * .82), 18, 7, look.b, look.a, t => [-dir.y, dir.x, .24 * t * (1.1 - t * .2), t * 5.5 + k * .8]); },
  spike(g, look, a, k, l = .42) { const e = edge(look, a), m = Math.hypot(e.x, e.y); g.tube(t => V(e.x * .9 + e.x / m * l * t * 1.2, e.y * .9 + e.y / m * l * t * 1.2, .06), t => .125 * (1 - t) + .006, 5, 8, look.b, '#fff6df'); },
  hair(g, look, a, k) { const e = edge(look, a), m = Math.hypot(e.x, e.y), nx = e.x / m, ny = e.y / m; g.tube(t => V(e.x * .96 + nx * .27 * t, e.y * .96 + ny * .27 * t, 0), t => .032 * (1 - t * .7), 4, 5, look.a, '#ffffff', t => [-ny, nx, .1 * t, k * .75]); },
  cilia(g, look, a) { for (let k = 0; k < 8; k++) BUILD.hair(g, look, a + (k - 3.5) * .11, k); },
  toxin(g, look, a) { const e = edge(look, a); g.ball(V(e.x * .95, e.y * .95, .1), .19, '#a63bff', [e.x, e.y, .03, 0]).ball(V(e.x * 1.12, e.y * 1.12, .17), .08, '#e9b8ff', [e.x, e.y, .03, 0], undefined, 8); },
  zap(g, look, a) { const e = edge(look, a), m = Math.hypot(e.x, e.y), n = V(e.x / m, e.y / m, 0); g.tube(t => V(e.x * .9 + n.x * .34 * t, e.y * .9 + n.y * .34 * t, .05), t => .1 + .035 * Math.sin(t * 25), 14, 8, look.b, '#ffd23f'); g.ball(V(e.x * .9 + n.x * .42, e.y * .9 + n.y * .42, .05), .16, '#fff27a', [n.x, n.y, .03, 0]); },
  jet(g, look, a) { const e = edge(look, a), m = Math.hypot(e.x, e.y), n = V(e.x / m, e.y / m, 0); g.tube(t => V(e.x * .85 + n.x * .42 * t, e.y * .85 + n.y * .42 * t, 0), t => .15 + .12 * t * t + (t > .9 ? .03 : 0), 9, 12, look.b, look.a, t => [n.x, n.y, .04 * t, 0]); g.ball(V(e.x * .85 + n.x * .36, e.y * .85 + n.y * .36, 0), .2, '#1c1230', undefined, V(.8, .8, .9)); },
  plate(g, look, a) { for (let j = -1; j <= 1; j++) { const c = a + j * .26; g.tube(t => edge(look, c + (t - .5) * .36).multiplyScalar(1.03).add(V(0, 0, .02)), t => .15 * Math.pow(Math.sin(Math.PI * Math.min(.98, Math.max(.02, t))), .5), 10, 8, '#f3dfb8', j ? '#c79a6b' : '#e0bb85', undefined, 2.4); } },
  filter(g, look, a) { const e = edge(look, a), c = Math.cos(a), s = Math.sin(a), at = (x, y, z) => V(e.x * .92 + c * x - s * y, e.y * .92 + s * x + c * y, z); g.ball(at(0, 0, .06), .17, '#7a2440', [c, s, .02, 0], V(.9, 1, .8)); for (let k = 0; k < 7; k++) { const q = (k / 6 - .5) * 2.1; g.tube(t => at(Math.cos(q) * .3 * t, Math.sin(q) * (.1 + .28 * t), .06), t => .05 * (1 - t * .3), 5, 6, look.b, look.a, t => [Math.sin(q), Math.cos(q), .06 * t, k * .5]); } },
  proboscis(g, look, a) { const e = edge(look, a), c = Math.cos(a), s = Math.sin(a); g.ball(V(e.x * .9, e.y * .9, .05), .2, look.b, [c, s, .02, 0]); g.tube(t => V(e.x * .9 + c * .75 * t, e.y * .9 + s * .75 * t, .05), t => .12 - .06 * t + .015 * Math.sin(t * 40) + (t > .93 ? .05 : 0), 22, 9, look.b, '#ffd9e6', t => [-s, c, .09 * t, t * 3]); g.ball(V(e.x * .9 + c * .76, e.y * .9 + s * .76, .05), .07, '#5a1230', [-s, c, .09, 3]); },
  jaw(g, look, a, k, z = 1) { const e = edge(look, a); g.ball(V(e.x * .84, e.y * .84, .12), .2 * z, '#4a1026', [1, 0, .01, 0], V(.9, 1.05, .7)); },
  beak(g, look, a, k, z = 1) { const e = edge(look, a); g.ball(V(e.x * .84, e.y * .84, .1), .23 * z, '#5a2a12', [1, 0, .01, 0], V(.9, 1.05, .8)); },
  horn(g, look, a) { const e = edge(look, a), c = Math.cos(a), s = Math.sin(a); for (const q of [1, -1]) g.tube(t => { const x = .05 + .62 * t, y = q * (.16 + .2 * Math.sin(t * 2.2)); return V(e.x * .84 + c * x - s * y, e.y * .84 + s * x + c * y, .3 + .1 * t); }, t => .13 * (1 - t) + .012 + .014 * Math.sin(t * 38) * (1 - t), 18, 9, '#8a5a2c', '#fff0c8'); g.ball(V(e.x * .84, e.y * .84, .26), .2, '#a8743c', undefined, V(.7, 1.3, .7)); },
  fin(g, look, a) { const e = edge(look, a), m = Math.hypot(e.x, e.y), x = e.x / m, y = e.y / m, back = Math.sign(a) || 1; g.tube(t => V(e.x * .88 + x * .7 * t - .42 * t * t, e.y * .88 + y * .7 * t, -.02), t => .24 * Math.sqrt(1 - t * .97) * (.5 + t), 9, 8, look.b, look.a, t => [0, back, .13 * t, t * 2.4], .2); },
  feeler(g, look, a) { const e = edge(look, a), m = Math.hypot(e.x, e.y), x = e.x / m, y = e.y / m, q = Math.sign(a) || 1; g.tube(t => V(e.x * .92 + x * .95 * t + .25 * t * t, e.y * .92 + y * .95 * t + q * .25 * t * t, .1 + .12 * t), t => .045 * (1 - t * .6), 14, 6, look.b, look.a, t => [-y, x, .13 * t, t * 3]); g.ball(V(e.x * .92 + x * .95 + .25, e.y * .92 + y * .95 + q * .25, .22), .085, '#ff9fcb', [-y, x, .13, 3], undefined, 9); },
  lamp(g, look, a) { const e = edge(look, a), m = Math.hypot(e.x, e.y), x = e.x / m, y = e.y / m; g.tube(t => V(e.x * .9 + x * .3 * t, e.y * .9 + y * .3 * t, .08 + .1 * t), t => .06, 5, 7, look.b, look.a); g.ball(V(e.x * .9 + x * .42, e.y * .9 + y * .42, .2), .17, '#fff6c4', [x, y, .03, 0], undefined, 14); g.ball(V(e.x * .9 + x * .42, e.y * .9 + y * .42, .2), .2, '#ffd45c', [x, y, .03, 0], V(1.05, 1.05, .35), 10); },
  stalk(g, look, a) { const e = edge(look, a), q = partAnchor(look, { t: 'stalk', a }); g.tube(t => V(e.x * .75 + (q.x - e.x * .75) * t, e.y * .75 + (q.y - e.y * .75) * t, .2 + .42 * Math.pow(t, .6)), t => .09 - .03 * t, 8, 7, look.b, look.a); },
};
function jawGeometry(look, z) {
  const j = new Parts(), at = t => V((-.08 + .55 * t) * z, (.05 + .22 * Math.sin(t * 2.9)) * z, 0); j.tube(at, t => (.13 * (1 - t) + .008) * z, 9, 8, look.b, '#fff6df');
  for (let k = 1; k < 4; k++) { const { x, y } = at(k / 4.4); j.tube(u => V(x, y - .13 * z * u, 0), u => .04 * z * (1 - u) + .003, 3, 5, '#fff6df', '#ffffff'); } return j.build();
}

function beakGeometry() { return new Parts().tube(t => V(-.1 + .62 * t, .13 * Math.cos(t * 1.7) + .02 - .05 * t, 0), t => .19 * Math.pow(1 - t, .75) + .008, 12, 10, '#c8761c', '#ffe08a').build(); }

function makeGeometry(look) {
  const own = !!look.parts, key = own ? '' : JSON.stringify(look); if (!own && cache.has(key)) return cache.get(key);
  const sk = shapeKey(look) + own; let body = bodies.get(sk); if (!body) { body = makeBody(look); bodies.set(sk, body); if (bodies.size > 60) { const old = [...bodies.keys()].find(k => k.endsWith('true') && k !== sk); if (old) { bodies.get(old).dispose(); bodies.delete(old); } } }
  const g = new Parts(), dark = new THREE.Color(look.b).multiplyScalar(.75), lite = new THREE.Color(look.a), rnd = i => { const s = Math.sin(i * 91.7 + (own ? 46 : look.len * 40)) * 43758; return s - Math.floor(s); }, eyes = [], mouths = [];
  if (!look.bare && !(look.op > .8)) { // organelles seen through the membrane
    g.ball(V(-.22, .05, -.05), .3, lite.clone().lerp(new THREE.Color('#fff'), .35), [1, 0, .02, 0], V(1, .9, .7), 16); g.ball(V(-.18, .09, .1), .13, dark, [1, 0, .02, 0]);
    for (let k = 0; k < 7; k++) { const a = rnd(k) * 6.28, q = .35 + rnd(k + 20) * .28, e = edge(look, a); g.ball(V(e.x * q, e.y * q, -.1 + rnd(k + 9) * .2), .06 + rnd(k + 40) * .06, k % 2 ? lite : dark, [Math.cos(a), Math.sin(a), .03, a], V(1.4, .8, .8), 8); }
  }
  if (own) {
    const skin = look.c ? { ...look, b: look.c } : look; [...look.parts, ...look.trims || []].forEach((p, k) => { const shade = p.c ? { ...look, b: p.c } : skin; for (const s of sides(p)) { const a = p.a * s, from = g.p.length, z = sizeOf(p); (BUILD[p.t] || MODELS[p.t] || TRIM_SHAPES[p.t])?.(g, shade, a, MODELS[p.t] ? p : k); if (z !== 1 || p.r) g.adjust(from, edge(look, a).multiplyScalar(.9), (p.r || 0) * s, z); if (p.t === 'eye' || p.t === 'stalk') eyes.push({ p: partAnchor(look, p, s), s: (p.t === 'eye' ? .26 : .22) * z }); if (p.t === 'jaw' || p.t === 'beak') mouths.push({ a, r: (p.r || 0) * s, z: 1, size: z, beak: p.t === 'beak', c: p.c }); } });
  } else {
    const tails = look.tails || 0, sp = look.spikes || 0, cil = look.cilia || 0, fins = look.fins || 0;
    for (let k = 0; k < tails; k++) BUILD.flagellum(g, look, Math.PI + (tails > 1 ? (k / (tails - 1) - .5) * (tails > 4 ? 2 : .85) : 0), k, tails > 4 ? 1.5 : 1.55, tails > 4 ? .07 : .12);
    for (let k = 0; k < sp; k++) BUILD.spike(g, look, .75 + (k + .5) / sp * (Math.PI * 2 - 1.5), k, sp > 10 ? .34 : .42);
    for (let k = 0; k < cil; k++) BUILD.hair(g, look, .6 + (k + .5) / cil * (Math.PI * 2 - 1.2), k);
    for (let k = 0; k < fins; k++) { const s = k % 2 ? -1 : 1, a = s * (1.35 + Math.floor(k / 2) * .55), e = edge(look, a); g.tube(t => V(e.x * .85 - .5 * t * t, e.y * .85 + s * .62 * t, -.02), t => .26 * Math.sqrt(1 - t * .96) * (.5 + t), 8, 8, look.b, look.a, t => [0, s, .16 * t, t * 2 + k], .22); }
    for (const a of look.plates || []) for (const s of [1, -1]) BUILD.plate(g, look, a * s); if (look.horns) BUILD.horn(g, look, 0);
    for (let k = 0; k < (look.petals || 0); k++) { const n = look.petals, a = .62 + (k + .5) / n * (Math.PI * 2 - 1.24), e = edge(look, a), m = Math.hypot(e.x, e.y), x = e.x / m, y = e.y / m; g.tube(t => V(e.x * .86 + x * .52 * t, e.y * .86 + y * .52 * t, -.04), t => .21 * Math.sin(Math.PI * Math.min(.97, .2 + t * .78)), 7, 8, look.b, look.a, t => [-y, x, .07 * t, k * .9], .3); }   // broad flaps all the way round
    for (let k = 0; k < (look.warts || 0); k++) { const a = rnd(k + 60) * 6.28, q = .15 + rnd(k + 80) * .72, p = bodyPoint(look, V(Math.cos(a) * q, Math.sin(a) * q, Math.sqrt(1 - q * q))); g.ball(p, .07 + rnd(k + 100) * .08, k % 3 ? look.b : lite, [0, 0, 0, 0], V(1, 1, .75), 9); }
    for (let k = 0; k < (look.crest || 0); k++) { const n = look.crest, u = (k + .5) / n, p = bodyPoint(look, V(.34 - u * 1.1, 0, .8).normalize()), z = (.1 + .1 * Math.sin(Math.PI * u)) * 5.5 / Math.max(5, n); g.ball(p, z, k % 2 ? look.b : lite, [0, 0, 0, 0], V(.72, 1.25, .9), 9).tube(t => V(p.x - .12 * t, p.y, p.z + z * .5 + z * 1.5 * t), t => z * .55 * (1 - t) + .006, 4, 7, look.b, lite); }   // a row of knobs and thorns down the back
    if (look.antennae) for (const s of [1, -1]) BUILD.feeler(g, look, s * .42); if (look.arms) for (const s of [1, -1]) BUILD.flagellum(g, look, s * .85, s, 1.05, .085);
    if (look.lure) { g.tube(t => V(.35 + 1.25 * t, .1 * Math.sin(t * 3), .55 + .55 * Math.sin(t * 2.6)), t => .05 - .02 * t, 14, 6, look.b, look.a, t => [0, 1, .1 * t, t * 2]); g.ball(V(1.62, .02, .82), .17, '#b6ff6a', [0, 1, .1, 2]); }
    if (look.mouth === 'jaw') { BUILD.jaw(g, look, 0, 0, look.jaw || 1); mouths.push({ a: 0, z: look.jaw || 1 }); } else BUILD.filter(g, look, 0);
    const n = look.eyes || 1;
    if (look.stalks) for (const s of [1, -1]) { BUILD.stalk(g, look, s * .7); eyes.push({ p: partAnchor(look, { t: 'stalk', a: .7 }, s), s: look.eye * .9 }); }
    else for (let k = 0; k < n; k++) { let y = n === 1 ? 0 : (k % 2 ? -.5 : .5), x = .5 - Math.floor(k / 2) * .42, s = 1; if (n === 3 && k === 2) { y = 0; x = .02; s = .85; } else if (k > 1) { s = .75; y *= 1.05; } eyes.push({ p: bodyPoint(look, V(x, y, .66).normalize()), s: look.eye * s }); }
  }
  const out = { body, limbs: g.build(), eyes, mouths: mouths.map(m => { const e = edge(look, m.a); return { a: m.a + (m.r || 0), size: m.size || 1, x: e.x * .9, y: e.y * .9, beak: m.beak }; }), jaw: mouths.some(m => !m.beak) ? jawGeometry({ ...look, b: mouths.find(m => !m.beak).c || look.c || look.b }, mouths.find(m => !m.beak).z) : null, bill: mouths.some(m => m.beak) ? beakGeometry() : null, eye: own && (look.es || look.ec) ? eyeShapes(look.es, look.ec, look.a) : null, own };
  if (!own) cache.set(key, out); return out;
}

// lets go of the shapes of species that are no longer in the game
export function forgetShapes(looks) { for (const l of looks) { const k = JSON.stringify(l), G = cache.get(k); if (G) { G.limbs.dispose(); G.jaw?.dispose(); cache.delete(k); } const b = shapeKey(l) + false; bodies.get(b)?.dispose(); bodies.delete(b); } }

const letGo = G => { if (G.own) for (const g of [G.limbs, G.jaw, G.bill, G.eye?.white, G.eye?.pupil]) g?.dispose(); };   // each design has its own shapes, so they go with it

/* ---------- a living cell model ---------- */
export class CellModel {
  constructor(look, fog = 0) {
    this.look = look; this.group = new THREE.Group(); this.phase = Math.random() * 20; this.blink = 1 + Math.random() * 4; this.open = 0; this.flash = 0; this.lx = .3; this.ly = 0;
    this.sq = 0; this.sv = 0; this.push = new THREE.Vector3(1, 0, 0); this.pushV = 0; this.bend = 0; this.roll = 0; this.slip = 0; this.lastH = null; this.spine = [0, 0, 0, 0, 0, 0]; this.seg = null; this.group.rotation.order = 'ZYX'; this.gulpAt = -9; this.mood = 0; this.moodNow = 0; this.bites = []; this.eff = 0;
    this.lm = limbMaterial(); this.mm = membraneMaterial(look); this.lm.uniforms.uFog.value = this.mm.uniforms.uFog.value = fog; this.eyeMat = limbMaterial({ rigid: true }); this.eyeMat.uniforms.uFog.value = fog; this.assemble(look);
  }
  assemble(look) {
    const G = this.geo = makeGeometry(look); this.look = look; this.group.clear(); this.body = new THREE.Mesh(G.body, this.mm); this.limbs = new THREE.Mesh(G.limbs, this.lm); this.group.add(this.limbs); if (!look.bare) this.group.add(this.body);
    this.mm.uniforms.uA.value.set(look.a); this.mm.uniforms.uB.value.set(look.b); this.mm.uniforms.uPat.value = look.pat || 0; this.mm.uniforms.uPS.value = look.ps || 1; this.mm.uniforms.uPC.value = look.pc ?? .75; this.mm.uniforms.uOp.value = look.op || 0; this.mm.uniforms.uSkin.value = look.skin || 0; this.mm.uniforms.uSS.value = look.ss || 1; this.mm.depthWrite = look.op > .9;
    this.eyes = G.eyes.map(e => { const o = new THREE.Group(); o.position.copy(e.p); o.scale.setScalar(e.s); const pu = new THREE.Mesh(G.eye?.pupil || pupilGeo, this.eyeMat); o.add(new THREE.Mesh(G.eye?.white || eyeGeo, this.eyeMat), pu); o.userData = { s: e.s, pu, x: e.p.x, y: e.p.y }; this.group.add(o); return o; });
    this.jaws = []; for (const m of G.mouths) for (const s of [1, -1]) { const j = new THREE.Mesh(m.beak ? G.bill : G.jaw, this.eyeMat); j.scale.set(m.size, s * m.size, m.size); j.userData = { ...m, s }; j.position.z = .06; this.group.add(j); this.jaws.push(j); }
    this.group.traverse(o => { o.frustumCulled = false; });
  }
  // change the design without restarting the animation (used live in the editor)
  rebuild(look) { const old = this.geo; this.assemble(look); letGo(old); }
  // teeth marks: chunks missing from the outline that close up again as the cell heals
  mark(angle, size) { const e = edge(this.look, angle), B = this.bites, near = B.find(b => Math.hypot(b.x - e.x, b.y - e.y) < .3); if (near) { near.s = Math.min(.42, near.s + size * .35); return; } if (B.length >= 5) B.shift(); B.push({ x: e.x * .97, y: e.y * .97, s: size, now: 0 }); }
  heal(health, dt) { const B = this.bites, U = this.mm.uniforms.uBites.value, want = Math.min(1, (1 - health) * 2.6); for (let i = 0; i < 5; i++) { const b = B[i]; if (!b) { U[i].z = 0; continue; } b.now += (b.s * want - b.now) * Math.min(1, dt * (want * b.s > b.now ? 14 : 1.5)); U[i].set(b.x, b.y, b.now); } if (want < .06 && B.length) B.length = 0; }
  setFog(v) { for (const m of [this.lm, this.mm, this.eyeMat]) m.uniforms.uFog.value = v; }   // camouflage
  // the spine: each joint is a soft spring chasing the one in front, so the tail trails through turns and swings past
  drag(dt, heading) {
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!this.seg) this.seg = Array.from({ length: 5 }, () => ({ a: heading, v: 0 }));
    const h = Math.min(dt, .04) / 2; for (let n = 0; n < 2; n++) { let lead = heading + this.slip; for (let i = 0; i < 5; i++) { const s = this.seg[i], k = 150 - i * 24, c = 13 - i * 1.7; s.v += (wrap(lead - s.a) * k - s.v * c) * h; s.a += s.v * h; const d = wrap(s.a - lead), m = .3 + i * .06; if (Math.abs(d) > m) { s.a = lead + Math.sign(d) * m; s.v *= .6; } lead = s.a; } }
    let y = 0; for (let i = 0; i < 5; i++) { y -= .62 * Math.sin(Math.max(-1.25, Math.min(1.25, wrap(this.seg[i].a - heading)))); this.spine[i + 1] = y; }
  }
  swing(x) { const s = this.spine; if (x >= .2) return this.bend * (x - .2) * (x - .2); const t = Math.min((.2 - x) / .62, 4.999), i = Math.floor(t), f = t - i, a = s[Math.max(0, i - 1)], b = s[i], c = s[i + 1], d = s[Math.min(5, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  kick(v) { this.sv += v; }                       // squash-and-stretch impulse
  dent(side, v) { if (this.still) return; if (Math.abs(v) > Math.abs(this.pushV) * .6) { this.push.x = Math.cos(side); this.push.y = Math.sin(side); } this.pushV += v; }   // knocked in on one side (or pulled out, if v is below 0), then wobbles back
  gulp() { this.gulpAt = this.look.len * .9; this.open = 1; this.sv += 1.2; }
  // effort: 0..1 swimming, look: local direction the eyes follow
  update(dt, r, x, y, z, heading, effort, lookX = 1, lookY = 0) {
    const g = this.group; this.phase += dt * (2.6 + effort * 9.5); g.position.set(x, y, z); g.rotation.z = heading; this.eff += (Math.min(1.5, effort) - this.eff) * Math.min(1, dt * 5);
    if (dt > 0) { const dh = this.lastH === null ? 0 : Math.atan2(Math.sin(heading - this.lastH), Math.cos(heading - this.lastH)) / dt; this.bend += (Math.max(-.3, Math.min(.3, dh * .11)) - this.bend) * Math.min(1, dt * 6); this.roll += (Math.max(-.42, Math.min(.42, dh * -.15)) - this.roll) * Math.min(1, dt * 5); this.lastH = heading; if (this.still) this.bend = this.roll = 0; else this.drag(dt, heading); }
    g.rotation.x = this.roll;
    const h = Math.min(dt, .033); this.sv += (-this.sq * 190 - this.sv * 11) * h; this.sq = Math.max(-.32, Math.min(.38, this.sq + this.sv * h));
    for (let n = 0; n < 2; n++) { this.pushV += (-this.push.z * 210 - this.pushV * 9) * h / 2; this.push.z = Math.max(-.24, Math.min(.34, this.push.z + this.pushV * h / 2)); }
    const st = this.eff * .06 + Math.sin(this.phase * .5) * .022 + this.sq; g.scale.set(r * (1 + st), r * (1 - st * .8), r * (1 - st * .3));
    this.flash = Math.max(0, this.flash - dt * 4); this.open = Math.max(0, this.open - dt * 3.4); if (this.gulpAt > -8) { this.gulpAt -= dt * 3.4; if (this.gulpAt < -2) this.gulpAt = -9; }
    const sw = this.still ? .008 : .03 + this.eff * .06; for (const m of [this.lm, this.mm]) { const u = m.uniforms; u.uPhase.value = this.phase; u.uFlash.value = this.flash; u.uBend.value = this.bend; u.uSpine.value = this.spine; u.uDent.value = this.push; u.uSwim.value = sw; } this.mm.uniforms.uGulp.value = this.gulpAt; this.eyeMat.uniforms.uFlash.value = this.flash;
    const dy = X => this.swing(X) + sw * Math.sin(X * 1.9 + this.phase * .8) * (.3 + Math.max(0, .4 - X) * .62);
    this.blink -= dt; if (this.blink < -.14) this.blink = 2 + Math.random() * 4; this.moodNow += (this.mood - this.moodNow) * Math.min(1, dt * 7); const q = this.moodNow;
    const m = Math.hypot(lookX, lookY) || 1, k = Math.min(1, dt * 8); this.lx += (lookX / m * .5 - this.lx) * k; this.ly += (lookY / m * .5 - this.ly) * k;
    // mood: +1 scared (wide eyes, small pupils), -1 hunting (narrowed eyes)
    for (const e of this.eyes) { const u = e.userData, big = 1 + Math.max(0, q) * .22; const D = this.push, w = u.x * D.x + u.y * D.y, i = D.z * Math.max(0, w) ** 2 / Math.max(.2, Math.hypot(u.x, u.y)); e.position.x = u.x + (u.x - D.x * w) * D.z * .4 - D.x * i; e.position.y = u.y + dy(u.x) + (u.y - D.y * w) * D.z * .4 - D.y * i; e.scale.set(u.s * big, u.s * big * (this.blink < 0 ? .12 : 1 + Math.min(0, q) * .36), u.s * big); u.pu.rotation.set(-this.ly, this.lx, 0); { const k = 1 - Math.max(0, q) * .2; u.pu.scale.set(k, k, 1); } }
    const a = .12 + Math.max(this.open, .12 + .1 * Math.sin(this.phase * .4) + (q < -.3 ? .25 : 0)) * .8; for (const j of this.jaws) { const u = j.userData; { const D = this.push, w = Math.max(0, u.x * D.x + u.y * D.y) * D.z; j.position.x = u.x - D.x * w; j.position.y = u.y + dy(u.x) - D.y * w; } j.rotation.z = u.a + a * u.s; }
  }
  dispose() { this.group.removeFromParent(); this.lm.dispose(); this.mm.dispose(); this.eyeMat.dispose(); letGo(this.geo); }
}

export const HOMECORAL = [['#ff7f6b', '#ffd0b0'], ['#ff9fcb', '#ffe3f0'], ['#ffb347', '#fff0b8'], ['#a97bff', '#e6d2ff'], ['#46d6b8', '#d4fff0']];
export function heartGeometry(c0, c1) { const g = new Parts(); g.ball(V(), .62, c0, [0, 1, .03, 0], V(1, 1, .85), 18); for (let k = 0; k < 9; k++) { const a = k * .698, x = Math.cos(a), y = Math.sin(a); g.ball(V(x * .62, y * .62, .1), .24, k % 2 ? c1 : c0, [x, y, .05, k], undefined, 9); g.tube(t => V(x * (.5 + .55 * t), y * (.5 + .55 * t), -.1 - .3 * t), t => .13 * (1 - t * .6), 6, 6, c0, c1, t => [-y, x, .09 * t, t * 2 + k]); } g.ball(V(-.12, .16, .5), .26, c1, [0, 1, .03, 0], undefined, 12); return g.build(); }
// The coral of a reef, on the outcrops of its plan (js/coral.js). Each is a mound of rock at swimming height with coral growing on top.
// form: which way the coral grows (see FORMS in shape.js), or -1 for some of each
export function reefGeometry(plan, CORAL = HOMECORAL, form = -1) {
  const g = new Parts(), rnd = i => { const s = Math.sin(i * 57.3 + 4.1) * 9431; return s - Math.floor(s); };
  const branch = (p, a, len, w, depth, c, id) => { const q = V(p.x + Math.cos(a) * len * .7, p.y + Math.sin(a) * len * .7, p.z + len * .6); g.tube(t => V(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t), t => w * (1 - t * .35), 4, 7, c[0], depth ? c[0] : c[1]); if (!depth) { g.ball(q, w * .95, c[1], undefined, undefined, 7); return; } for (const s of [-1, 1]) branch(q, a + s * (.45 + rnd(id + s) * .35), len * .74, w * .7, depth - 1, c, id * 2 + s); };
  for (const o of plan) {
    const main = CORAL[o.k % CORAL.length], base = '#' + new THREE.Color(main[0]).lerp(new THREE.Color('#3a3150'), .8).getHexString(), rim = '#' + new THREE.Color(main[0]).lerp(new THREE.Color('#5b4b6e'), .6).getHexString(), deep = '#' + new THREE.Color(main[0]).lerp(new THREE.Color('#1c2440'), .88).getHexString();
    o.lobes.forEach((l, n) => {
      const id = o.k * 13 + n * 5, H = .5, kind = form < 0 ? (o.k + n) % 4 : form, c = n % 3 === 1 ? CORAL[(o.k + 2) % CORAL.length] : main, top = (x, y) => -.35 + H * l.r * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (l.r * l.r)));
      g.ball(V(l.x, l.y, -.35), l.r * .95, base, undefined, V(1, 1, H), 18); g.ball(V(l.x + Math.cos(id) * .2, l.y + Math.sin(id) * .2, -2.1), l.r * 1.25, deep, undefined, V(1, 1, 1.1), 12);   // the rock it stands on
      for (let j = 0; j < 11; j++) { const a = j * .571 + rnd(id + j) * .3, q = l.r * (.2 + rnd(id + j * 3) * .06); g.ball(V(l.x + Math.cos(a) * (l.r - q), l.y + Math.sin(a) * (l.r - q), -.3 + rnd(j + id) * .2), q, j % 3 ? base : rim, undefined, V(1, 1, .8), 9); }   // a knobbly edge, never past the solid part
      const put = (a, d, f) => { const x = Math.cos(a) * d * l.r, y = Math.sin(a) * d * l.r; f(l.x + x, l.y + y, top(x, y), a); };
      if (kind === 1) for (let j = 0; j < 15; j++) put(j * 2.4 + id, Math.sqrt((j + .5) / 15) * .8, (x, y, z) => { const q = l.r * .2 * (.7 + rnd(id + j) * .7); g.ball(V(x, y, z), q, c[0], undefined, V(1, 1, .8), 9); g.ball(V(x, y, z + q * .55), q * .55, c[1], undefined, undefined, 7); });   // buttons
      else if (kind === 0) { for (let j = 0; j < 6; j++) put(j * 1.05 + rnd(id), j ? .38 : 0, (x, y, z, a) => branch(V(x, y, z - .1), a + rnd(id + j) * .6, l.r * .44, l.r * .12, 2, c, id * 7 + j)); }   // antlers
      else if (kind === 2) { for (let j = 0; j < 12; j++) put(j * 2.4 + id, Math.sqrt((j + .3) / 12) * .74, (x, y, z, a) => { const h = l.r * (.35 + rnd(id * 9 + j) * .35), lx = Math.cos(a) * .16 * l.r, ly = Math.sin(a) * .16 * l.r; g.tube(t => V(x + lx * t, y + ly * t, z - .1 + h * t), t => l.r * (.12 + .05 * t * t), 5, 10, c[0], c[1]); g.ball(V(x + lx, y + ly, z - .1 + h), l.r * .13, '#4a1a3a', undefined, V(1, 1, .3), 8); }); }   // tubes
      else for (let j = 0; j < 26; j++) put(j * 2.4, Math.sqrt((j + .5) / 26) * .72, (x, y, z, a) => { const L = l.r * (.4 + rnd(id + j) * .22); g.tube(t => V(x + Math.cos(a) * L * .55 * t, y + Math.sin(a) * L * .55 * t, z - .05 + L * Math.sin(t * 1.7)), t => l.r * .055 * (1.1 - t * .4), 7, 6, c[0], c[1], t => [-Math.sin(a), Math.cos(a), .1 * t, t * 2 + j]); g.ball(V(x + Math.cos(a) * L * .55, y + Math.sin(a) * L * .55, z - .05 + L * .99), l.r * .055, c[1], [-Math.sin(a), Math.cos(a), .1, 2 + j], undefined, 6); });   // soft fingers
    });
  }
  return g.build();
}

// boulders round a hiding place, mossy on top, with weed leaning in over it
export function shelterGeometry(kind) {
  const g = new Parts(), rnd = i => { const s = Math.sin(i * 41.7 + kind * 9.1) * 7351; return s - Math.floor(s); }, stone = ['#6f7a84', '#7d8488', '#646f7e'], moss = ['#5f9a58', '#83b35c', '#4a8a6c'];
  boulders(kind).forEach((l, n) => {
    g.ball(V(l.x, l.y, -.45), l.r, stone[n % 3], undefined, V(1, 1, .9), 22); g.ball(V(l.x, l.y, -2), l.r * 1.1, '#3f4a5c', undefined, V(1, 1, 1.2), 14);
    for (let j = 0; j < 4; j++) { const b = Math.atan2(-l.y, -l.x) + (j - 1.5) * .8, L = 1 + rnd(n * 11 + j) * 1.1, x = l.x + Math.cos(b) * l.r * .6, y = l.y + Math.sin(b) * l.r * .6; g.tube(t => V(x + Math.cos(b) * L * t, y + Math.sin(b) * L * t, .1 + .8 * Math.sin(t * 2.4)), t => .15 * (1 - t * .8), 9, 6, moss[(n + j) % 3], '#a8d878', t => [-Math.sin(b), Math.cos(b), .16 * t, t * 2.4 + n + j], .45); }
  });
  return g.build();
}
// plain stone: rough, not see-through, with moss where it faces up
export const stoneMaterial = () => new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uWater: waterColor, uFog: { value: .16 } },
  vertexShader: `attribute vec4 aW; attribute vec3 color; uniform float uT; varying vec3 vC,vN,vP; varying float vS;
    void main(){ vec3 p=position; vP=position; vS=step(.001,abs(aW.z)); p.xy+=aW.xy*aW.z*sin(uT*1.3-aW.w);
      if(vS<.5) p+=normal*(sin(p.x*3.1+p.y*1.7)*.07+sin(p.y*4.3-p.z*2.9+p.x)*.06+sin(p.x*7.7-p.z*5.+p.y*6.1)*.03);
      vC=color; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: `uniform vec3 uWater; uniform float uFog; varying vec3 vC,vN,vP; varying float vS;
    float h(vec3 p){ p=fract(p*vec3(.1031,.103,.0973)+.1); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ vec3 N=normalize(vN), c=vC; float a=n(vP*2.2), b=n(vP*7.+4.), d=n(vP*17.);
      if(vS<.5){ N=normalize(N+(vec3(a,b,d)-.5)*.75); c*=.62+.5*a+.3*b*d; float crack=smoothstep(.06,.0,abs(n(vP*1.9+9.)-.5)); c*=1.-.45*crack; c=mix(c,mix(vec3(.13,.3,.12),vec3(.36,.52,.18),b),smoothstep(.52,.68,a*.6+N.z*.3+b*.12)*smoothstep(-.9,.1,vP.z)); }
      float l=max(0.,dot(N,normalize(vec3(-.5,.65,.6)))); c*=.3+.95*l; c*=mix(.35,1.,smoothstep(-2.4,-.1,vP.z)); c=mix(c,uWater,uFog+.3*smoothstep(-.5,-2.4,vP.z)); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
