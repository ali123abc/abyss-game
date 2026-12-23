from lib import F
f=F('js/data.js'); i=f.s.index("\n};",f.s.index("leviathan:"))
f.s=f.s[:i]+r'''
  // --- species with special behaviour or a home zone ---
  leech: { name: 'Leech', note: 'Latches on and drains you. Dash to shake it off.', r: .5, diet: 'meat', speed: 4.6, tough: .6, power: 0, behave: 'leech', w: .8, scale: [.12, .75], home: { forest: 2, open: .5, deep: .8 },
    look: { len: 1.5, taper: -.2, a: '#c96a8a', b: '#5a1f3d', pat: 2, eyes: 1, eye: .3, tails: 1, mouth: 'jaw', jaw: .8 } },
  tender: { name: 'Tender', note: 'A friend. It nibbles wounds clean and heals you.', r: .6, diet: 'plant', speed: 4.4, tough: .8, power: 0, behave: 'tend', w: .7, scale: [.12, .8], home: { shallows: 1.8, open: .8, forest: .8, vents: .5 },
    look: { len: 1.25, taper: .1, a: '#ffffff', b: '#ff7fb6', pat: 2, eyes: 2, eye: .3, fins: 2, tails: 1, mouth: 'filter' } },
  glimmer: { name: 'Glimmer', note: 'Lights up the deep in drifting shoals.', r: .85, diet: 'plant', speed: 3.4, tough: .7, power: 0, school: 1, w: 2.4, scale: [.13, 1.3], home: { deep: 3 }, glow: '#7dffe0',
    look: { len: 1.2, taper: .1, a: '#a8ffef', b: '#1aa7a0', pat: 1, eyes: 2, eye: .28, tails: 1, mouth: 'filter' } },
  needler: { name: 'Needler', note: 'Hunts in packs and attacks cells twice its size.', r: 1.15, diet: 'meat', speed: 4.5, tough: .6, power: .75, school: 1, brave: 2.2, w: .9, home: { open: .9, shallows: .8, vents: .7 },
    look: { len: 1.75, taper: -.12, a: '#fff06a', b: '#d1492c', pat: 2, eyes: 2, eye: .2, tails: 1, fins: 2, mouth: 'jaw', jaw: .9 } },
  cinder: { name: 'Cinder', note: 'Lives in poison and bursts into more of it.', r: 1.7, diet: 'plant', speed: 2.4, tough: 1.1, power: 0, immune: 1, puff: 1, w: 2.2, scale: [.24, 2.4], home: { vents: 3 }, glow: '#ff8a3c',
    look: { len: 1, taper: 0, lump: .08, freq: 6, a: '#ffb36b', b: '#7a2a1d', pat: 3, eyes: 2, eye: .22, cilia: 18, mouth: 'filter' } },
  lurker: { name: 'Lurker', note: 'Lies hidden among the weeds, waiting.', r: 2.5, diet: 'meat', speed: 4.4, tough: 1, power: 1.1, behave: 'ambush', w: 1.3, home: { forest: 3.4 },
    look: { len: 1.35, taper: .35, lump: .05, freq: 7, a: '#8fc26a', b: '#2d5a37', pat: 3, eyes: 2, eye: .2, tails: 1, fins: 4, mouth: 'jaw', jaw: 1.4 } },
  sparkeel: { name: 'Sparkeel', note: 'Stuns its prey with a shock. Watch for the flicker.', r: 3, diet: 'meat', speed: 3.7, tough: 1, power: .9, shock: 1, w: 1.1, home: { vents: 1.8, deep: 1.4, open: .35 }, glow: '#ffe95c',
    look: { len: 2, taper: .1, a: '#7fa4ff', b: '#1d2f8f', pat: 2, eyes: 2, eye: .17, tails: 1, fins: 6, mouth: 'jaw' } },
  lantern: { name: 'Lantern', note: 'That is not food. It is bait.', r: 5.2, diet: 'meat', speed: 3.9, tough: 1.1, power: 1.1, behave: 'ambush', w: 1.3, home: { deep: 3.2 }, glow: '#9dff5c', lure: 1,
    look: { len: 1.1, taper: .4, a: '#6d6fae', b: '#1c1840', pat: 1, eyes: 2, eye: .15, tails: 1, fins: 2, lure: 1, mouth: 'jaw', jaw: 1.6 } },
  colossus: { name: 'Colossus', note: 'A wandering giant that only wants algae.', r: 15, diet: 'plant', speed: 1.7, tough: 2, power: 0, w: .5, scale: [.5, 3.6], home: { open: 1, shallows: 1.4, forest: .6 },
    look: { len: 1.25, taper: .05, lump: .03, freq: 9, a: '#bfeadb', b: '#3f8f9c', pat: 3, eyes: 4, eye: .1, tails: 3, fins: 6, cilia: 34, mouth: 'filter' } },
};

/* ---------- places ----------
   Zones are laid out like a compass around the start: up is the shallows, down is the deep. */
export const ZONES = {
  open: { name: 'Open water', note: 'A bit of everything.', pal: null, greens: 1, meat: 1, plants: 5, hunters: 1, dna: 1, dark: 0, currents: 2 },
  shallows: { name: 'Sunlit shallows', note: 'Warm and calm, with plenty of algae.', pal: ['#fff3b8', '#3cc6b4', '#0d7f8c'], greens: 1.7, meat: .5, plants: 6, hunters: .5, dna: .8, dark: 0, currents: 3 },
  forest: { name: 'Weed forest', note: 'Good grazing, but something is hiding in here.', pal: ['#d3f59a', '#2f8a4e', '#0b3a2c'], greens: 1.4, meat: .8, plants: 14, hunters: .8, dna: 1.2, dark: .12, currents: 0 },
  vents: { name: 'Vent field', note: 'Rich pickings between patches of poison.', pal: ['#ffb27a', '#9a4a5c', '#2c1538'], greens: .7, meat: 2.6, plants: 2, hunters: 1.1, dna: 1.5, dark: .15, currents: 1 },
  deep: { name: 'Dark deep', note: 'Double DNA, if you can see what is coming. Eyes help.', pal: ['#3f6fb8', '#0f2a5e', '#040a24'], greens: .9, meat: 1.2, plants: 2, hunters: 1.3, dna: 2, dark: 1, currents: 1 },
};
const EDGE = 75; // distance from the start to each zone, in body lengths
export function zoneAt(x, y) { const w = Math.sin(x * .05 + 1) * 9 + Math.sin(y * .043) * 9, d = Math.max(Math.abs(x), Math.abs(y)) + w * .6; if (d < EDGE) return 'open'; return Math.abs(y) + w > Math.abs(x) ? (y > 0 ? 'shallows' : 'deep') : x < 0 ? 'forest' : 'vents'; }
'''+f.s[i+3:]
f.r("  if (!Array.isArray(s.cell.parts)","  if (!s.geo || !isFinite(s.geo.x + s.geo.y)) s.geo = { x: 0, y: 0 }; if (!Array.isArray(s.zones)) s.zones = ['open'];\n  if (!Array.isArray(s.cell.parts)")
f.save()

f=F('js/cell.js')
f.r("    if (look.mouth === 'jaw') {","    if (look.lure) { g.tube(t => V(.35 + 1.25 * t, .1 * Math.sin(t * 3), .55 + .55 * Math.sin(t * 2.6)), t => .05 - .02 * t, 14, 6, look.b, look.a, t => [0, 1, .1 * t, t * 2]); g.ball(V(1.62, .02, .82), .17, '#b6ff6a', [0, 1, .1, 2]); }\n    if (look.mouth === 'jaw') {")
f.r("  kick(v) {","  setFog(v) { for (const m of [this.lm, this.mm, this.eyeMat]) m.uniforms.uFog.value = v; }   // camouflage\n  kick(v) {")
f.save()

f=F('js/world.js')
f.r("this.rings = []; this.ghosts = [];","this.rings = []; this.ghosts = []; this.streams = []; this.dark = 0; this.darkTo = 0; this.makeDark();")
f.r("  makePellets() {",r'''  // darkness of the deep, with a pool of light around the player, and lights that shine through it
  makeDark() {
    this.darkU = { uD: { value: 0 }, uP: { value: new THREE.Vector2() }, uR: { value: .8 }, uAsp: this.bgU.uAsp, uT: this.bgU.uT };
    const m = this.darkM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.darkU, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform float uD,uR,uAsp,uT; uniform vec2 uP; void main(){ vec2 d=(v-uP)*vec2(uAsp,1.); float a=atan(d.y,d.x),l=length(d)/(uR*(1.+.03*sin(a*5.+uT)+.02*sin(a*9.-uT*1.4))); gl_FragColor=vec4(.004,.012,.05,smoothstep(.45,1.25,l)*.93*uD); ${END} }` })); m.frustumCulled = false; m.renderOrder = 60; m.visible = false; this.scene.add(m);
    const n = this.glowMax = 90, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); this.glowU = { uPx: { value: 1 } };
    this.glows = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.glowU, vertexShader: 'attribute vec4 aC; uniform float uPx; varying vec3 c; void main(){ c=aC.rgb; vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=aC.a*uPx/-p.z; }', fragmentShader: `varying vec3 c; void main(){ float d=length(gl_PointCoord*2.-1.); float o=pow(max(0.,1.-d),2.2); gl_FragColor=vec4(c*o,o); ${END} }` })); this.glows.frustumCulled = false; this.glows.renderOrder = 61; this.scene.add(this.glows); this.glowN = 0; this.gc = new THREE.Color();
  }
  light(x, y, r, color, k) { const i = this.glowN; if (i >= this.glowMax || k < .02) return; this.glowN++; const A = this.glows.geometry.attributes; this.gc.set(color); A.position.setXYZ(i, x, y, r * .1); A.aC.setXYZW(i, this.gc.r * k, this.gc.g * k, this.gc.b * k, r); }
  lightsDone() { const g = this.glows.geometry; g.setDrawRange(0, this.glowN); g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true; this.glowN = 0; }
  // a river of moving water
  addStream(x, y, a, L, w) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.bgU.uT, uA: { value: 0 }, uC0: this.bgU.uC0, uK: { value: L / w } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uT,uA,uK; uniform vec3 uC0; float h(float n){ return fract(sin(n*127.1)*43758.5); }
        void main(){ float wy=v.y+sin(v.x*4.-uT)*.06, r=floor((wy+1.)*13.), f=fract((wy+1.)*13.), sp=.55+h(r)*.7, q=v.x*uK*.32-uT*sp+h(r+9.)*7.; float s=smoothstep(.0,.75,fract(q))*smoothstep(1.,.93,fract(q))*step(.3,h(floor(q)+r*17.)); s*=smoothstep(0.,.5,f)*smoothstep(1.,.5,f);
          float e=smoothstep(1.,.45,abs(v.y))*smoothstep(1.,.75,abs(v.x)); gl_FragColor=vec4(mix(uC0,vec3(1.),.45),(s*.75+.1)*e*uA); ${END} }` }));
    m.position.set(x, y, -.02 * w); m.rotation.z = a; m.scale.set(L, w, 1); m.renderOrder = -10; this.scene.add(m); const o = { x, y, a, L, w, r: L, m, age: 0 }; this.streams.push(o); return o;
  }
  removeStream(o) { o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.dispose(); this.streams.splice(this.streams.indexOf(o), 1); }
  makePellets() {''')
f.r("addCloud(x, y, r) {","addCloud(x, y, r, wild) {")
f.r("uS: { value: Math.random() * 50 } },","uS: { value: Math.random() * 50 }, uC1: { value: new THREE.Color(wild ? '#c8e600' : '#dd7cff') }, uC2: { value: new THREE.Color(wild ? '#ffd9a0' : '#f9d2ff') } },")
f.r("uniform float uT,uA,uS; void main(){ float a=atan","uniform float uT,uA,uS; uniform vec3 uC1,uC2; void main(){ float a=atan")
f.r("mix(vec3(.75,.2,1.),vec3(.95,.65,1.),d)","mix(uC1,uC2,d)")
f.r("const c = { x, y, r, m, life: 4 };","const c = { x, y, r, m, life: wild ? 1e9 : 4, age: 0, wild };")
f.r("const c = this.clouds[i]; c.life -= dt; c.m.material.uniforms.uA.value = Math.min(1, c.life * .7, (4 - c.life) * 4); c.m.scale.setScalar(c.r * (1.25 - c.life * .08));","const c = this.clouds[i]; c.life -= dt; c.age += dt; c.m.material.uniforms.uA.value = Math.min(c.wild ? .85 : 1, c.life * .7, c.age * 3); c.m.scale.setScalar(c.r * (c.wild ? 1.08 + .05 * Math.sin(this.time + c.x) : 1.25 - c.life * .08));")
f.r("this.clouds.splice(i, 1); } }","this.clouds.splice(i, 1); } }\n    for (const o of this.streams) { o.age += dt; o.m.material.uniforms.uA.value = Math.min(1, o.age); }\n    this.dark += (this.darkTo - this.dark) * Math.min(1, dt * 1.2); this.darkU.uD.value = this.dark; this.darkM.visible = this.dark > .02;")
f.cut("  setStage(s, now) {","  resize() {",r'''  setStage(s, now) { this.stage = s; this.tint(now); }
  setZone(z, now) { this.zone = z; this.darkTo = z.dark; if (now) this.dark = z.dark; this.tint(now); }
  // water colour comes mostly from the zone, with a hint of the growth stage
  tint(now) { WATER[this.stage || 0].forEach((c, i) => { this.waterTo[i].set(c); if (this.zone?.pal) this.waterTo[i].lerp(new THREE.Color(this.zone.pal[i]), .82); if (now) this.water[i].copy(this.waterTo[i]); }); }
''')
f.r("this.sparkU.uPx.value =","this.glowU.uPx.value = this.sparkU.uPx.value =")
f.save()

f=F('js/audio.js')
f.r("discover: () =>","zone: () => [294, 440, 587].forEach((f, i) => this.tone(f, f * 1.01, 1.1, 'sine', .2, i * .16)), tend: () => this.tone(980 * r, 1240 * r, .18, 'sine', .09),\n      discover: () =>")
f.save()
