from lib import F
f=F('js/cell.js'); r=f.r
r("const BEND = 'uniform float uBend,uSwim,uPhase; vec3 bend(vec3 p){ p.y+=uBend*min(p.x*p.x,5.)*.5+uSwim*sin(p.x*1.9+uPhase*.8)*(.35+abs(p.x)*.5); return p; }';",r'''// uSpine holds how far each joint of the trailing spine has swung sideways; the head leans into the turn
const BEND = `uniform float uBend,uSwim,uPhase,uSpine[6];
  float spine(float x){ if(x>=.2) return uBend*(x-.2)*(x-.2); float t=min((.2-x)/.62,4.999); int i=int(t); float f=t-float(i),a=uSpine[i>0?i-1:0],b=uSpine[i],c=uSpine[i+1],d=uSpine[i<4?i+2:5]; return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a))); }
  vec3 bend(vec3 p){ p.y+=spine(p.x)+uSwim*sin(p.x*1.9+uPhase*.8)*(.3+max(0.,.4-p.x)*.62); return p; }`;''')
f.s=f.s.replace("uBend: { value: 0 },","uBend: { value: 0 }, uSpine: { value: [0, 0, 0, 0, 0, 0] },")
r("this.bend = 0; this.lastH = null;","this.bend = 0; this.roll = 0; this.slip = 0; this.lastH = null; this.spine = [0, 0, 0, 0, 0, 0]; this.seg = null; this.group.rotation.order = 'ZYX';")
r("    if (dt > 0) { const dh = this.lastH === null ? 0 : Math.atan2(Math.sin(heading - this.lastH), Math.cos(heading - this.lastH)) / dt; this.bend += (Math.max(-.42, Math.min(.42, dh * .13)) - this.bend) * Math.min(1, dt * 7); this.lastH = heading; }",
r'''    if (dt > 0) { const dh = this.lastH === null ? 0 : Math.atan2(Math.sin(heading - this.lastH), Math.cos(heading - this.lastH)) / dt; this.bend += (Math.max(-.3, Math.min(.3, dh * .11)) - this.bend) * Math.min(1, dt * 6); this.roll += (Math.max(-.42, Math.min(.42, dh * -.15)) - this.roll) * Math.min(1, dt * 5); this.lastH = heading; this.drag(dt, heading); }
    g.rotation.x = this.roll;''')
r("  kick(v) {",r'''  // the spine: each joint is a soft spring chasing the one in front, so the tail trails through turns and swings past
  drag(dt, heading) {
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!this.seg) this.seg = Array.from({ length: 5 }, () => ({ a: heading, v: 0 }));
    const h = Math.min(dt, .04) / 2; for (let n = 0; n < 2; n++) { let lead = heading + this.slip; for (let i = 0; i < 5; i++) { const s = this.seg[i], k = 150 - i * 24, c = 13 - i * 1.7; s.v += (wrap(lead - s.a) * k - s.v * c) * h; s.a += s.v * h; const d = wrap(s.a - lead), m = .3 + i * .06; if (Math.abs(d) > m) { s.a = lead + Math.sign(d) * m; s.v *= .6; } lead = s.a; } }
    let y = 0; for (let i = 0; i < 5; i++) { y -= .62 * Math.sin(Math.max(-1.25, Math.min(1.25, wrap(this.seg[i].a - heading)))); this.spine[i + 1] = y; }
  }
  swing(x) { const s = this.spine; if (x >= .2) return this.bend * (x - .2) * (x - .2); const t = Math.min((.2 - x) / .62, 4.999), i = Math.floor(t), f = t - i, a = s[Math.max(0, i - 1)], b = s[i], c = s[i + 1], d = s[Math.min(5, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  kick(v) {''')
r("const sw = .035 + this.eff * .05;","const sw = .03 + this.eff * .06;")
r("u.uBend.value = this.bend;","u.uBend.value = this.bend; u.uSpine.value = this.spine;")
r("const dy = X => this.bend * Math.min(X * X, 5) * .5 + sw * Math.sin(X * 1.9 + this.phase * .8) * (.35 + Math.abs(X) * .5);","const dy = X => this.swing(X) + sw * Math.sin(X * 1.9 + this.phase * .8) * (.3 + Math.max(0, .4 - X) * .62);")
r("this.phase += dt * (3 + effort * 12);","this.phase += dt * (2.6 + effort * 9.5);")
f.save()

f=F('js/world.js'); r=f.r
r("this.half += (half - this.half) * (snap ? 1 : 1 - Math.exp(-dt * 1.6));","this.half += (half - this.half) * (snap ? 1 : 1 - Math.exp(-dt * 3));")
r("1 - Math.exp(-dt * 5), ox","1 - Math.exp(-dt * 3.6), ox")
f.save()

f=F('js/editor.js'); f.r("this.model.bend = Math.sin(this.t * .9) * .05; ",""); f.save()

g=F('js/game.js'); r=g.r
r("this.rocks = []; this.orbs = []; this.mate = null; }","this.rocks = []; this.orbs = []; this.mate = null; this.zoom = 1.25; }")
r("viewHalf() { return STAGE_R[this.stage] * 7.6 *","viewHalf() { return STAGE_R[this.stage] * 7.6 * (this.run ? this.zoom : 1.1) *")
r("const crowd = clamp(W.cam.aspect / 1.5, .55, 1.15);","const crowd = clamp(W.cam.aspect / 1.5, .55, 1.15) * (this.run ? clamp(Math.pow(this.zoom, .8), .85, 1.5) : 1);")
r("const P = this.player, sc = Math.pow(this.ref, .85);\n    if (P && !this.mate?.dance)","const P = this.player, sc = PACE * Math.pow(this.ref, .85);\n    if (P && !this.mate?.dance)")
r("const weight = r","const PACE = .84;   // overall swimming speed\nconst weight = r")
r("  drivePlayer(P, dt, sc) {",r'''  // swimming with weight: turning takes effort to start and stop, the body slides through corners, and each tail beat gives a small push
  swim(c, to, v, dt, turn, accel, sharp = 1) {
    const m = clamp(Math.pow(c.r / this.ref, .6), .65, 2.2), off = to == null ? 0 : angle(to - c.h), rate = turn / Math.pow(m, .6); c.spin = c.spin || 0; const want = clamp(off * 3.4, -rate, rate) * sharp; c.spin += (want - c.spin) * (1 - Math.exp(-dt * 6.5 / m)); c.h += c.spin * dt;
    const co = Math.cos(c.h), si = Math.sin(c.h); let f = c.vx * co + c.vy * si, l = -c.vx * si + c.vy * co; const beat = 1 + .2 * Math.sin(c.model.phase), w = v * beat * (.62 + .38 * Math.max(0, Math.cos(off)));
    f += (w - f) * (1 - Math.exp(-dt * accel * (w > f ? 1 : .55) / m)); l *= Math.exp(-dt * 2.3 / m); c.vx = co * f - si * l; c.vy = si * f + co * l; c.model.slip = clamp(-l / (c.r * 9), -.35, .35);
  }
  drivePlayer(P, dt, sc) {''')
r("    if (m > .05) P.h = turnTo(P.h, Math.atan2(I.y, I.x), P.turn * dt);\n","")
g.cut("k = 1 - Math.exp(-dt * (P.dash > 0 ? 1 : P.accel));","    P.effort +=".replace("    P.effort","P.effort"),"to = m > .05 ? Math.atan2(I.y, I.x) : null;\n    this.swim(P, to, P.dash > 0 ? Math.max(v, hyp(P.vx, P.vy)) : v, dt, P.turn * .74, P.accel * .6); ")
r("((P.dash > 0 ? 1.4 : m) - P.effort) * Math.min(1, dt * 6)","((P.dash > 0 ? 1.4 : m) - P.effort) * Math.min(1, dt * 4)")
r("c.effort += (eff - c.effort) * Math.min(1, dt * 4); c.h = turnTo(c.h, to, c.turn * dt * (A.state === 'wander' ? .4 : 1));","c.effort += (eff - c.effort) * Math.min(1, dt * 4);")
r(", k = 1 - Math.exp(-dt * 2.6); c.vx += (Math.cos(c.h) * v - c.vx) * k; c.vy += (Math.sin(c.h) * v - c.vy) * k;","; this.swim(c, to, v, dt, c.turn, 1.9, A.state === 'wander' ? .55 : 1);")
r("o === P ? .38 : .15;","o === P ? .48 : .15;")
r("W.darkU.uR.value = .85 * P.view * P.view;","W.darkU.uR.value = .95 * P.view * P.view * 7.6 * STAGE_R[this.stage] / W.half;")
g.save()

m=F('js/main.js'); r=m.r
r("glow: true, level","glow: true, zoom: 1.25, level")
r("function steer() {",r'''// zoom: wheel, + and - keys, pinch, or the slider in settings
let zoomT; function zoom(v) { settings.zoom = game.zoom = Math.max(.7, Math.min(2, v)); $('#s-zoom').value = 270 - settings.zoom * 100; clearTimeout(zoomT); zoomT = setTimeout(() => store.set(SET, settings), 400); }
cv.addEventListener('wheel', e => { if (mode !== 'play') return; e.preventDefault(); zoom(settings.zoom * (1 + Math.max(-1, Math.min(1, e.deltaY / 60)) * .07)); }, { passive: false });
addEventListener('keydown', e => { if (mode === 'play' && ['Equal', 'NumpadAdd'].includes(e.code)) zoom(settings.zoom * .9); if (mode === 'play' && ['Minus', 'NumpadSubtract'].includes(e.code)) zoom(settings.zoom * 1.1); });
const fingers = new Map(); let pinch = 0; const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) pinch = spread(); });
cv.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2 && mode === 'play') { const d = spread(); zoom(settings.zoom * pinch / Math.max(1, d)); pinch = d; ptr = null; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => fingers.delete(e.pointerId));
function steer() {''')
r("for (const k of ['sfx', 'music'])","$('#s-zoom').oninput = e => zoom((270 - e.target.value) / 100); zoom(+settings.zoom || 1.25);\nfor (const k of ['sfx', 'music'])")
m.s=m.s.replace("(game.player?.vx || 0) * .22","(game.player?.vx || 0) * .34").replace("(game.player?.vy || 0) * .22","(game.player?.vy || 0) * .34")
r("'Move the mouse to swim, or use WASD.'","'Move the mouse to swim, or use WASD. Scroll to zoom.'")
r("c.setAttribute('fill', RIVALS[id].line)","c.style.setProperty('--c', RIVALS[id].line)")
m.save()
h=F('index.html'); h.r('<label for="s-sfx">','<label for="s-zoom">Zoom<input type="range" id="s-zoom" min="70" max="200"></label><label for="s-sfx">'); h.save()
c=F('css/style.css'); c.r("stroke-width:2;fill:inherit}","stroke-width:2;fill:var(--c)}"); c.save()
