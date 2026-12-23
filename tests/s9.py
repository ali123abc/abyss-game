from lib import F
w=F('js/world.js'); r=w.r
r("mix(vec3(.93,.76,.5),vec3(1.,.93,.75),rip)*(.86+.14*n(v*60.))","mix(vec3(.6,.4,.2),vec3(.82,.6,.34),rip)*(.84+.16*n(v*60.))")
r("c+=vec3(1.,.9,.6)*sun*.35;","c+=vec3(1.,.8,.45)*sun*.3;"); r("+sun*.3;","+sun*.2;")
r("clamp(foam,0.,1.)*.8); gl_Frag","clamp(foam,0.,1.)*.75); gl_Frag")
r("  setStage(s, now) {",'''  // draw one of every short-lived effect up front and keep its material, so nothing stutters the first time it appears
  warmUp() {
    this.setReef(1, 'warm'); this.setShore(true); this.addStream(0, 0, 0, 1, 1); this.addCloud(0, 0, 1); this.addRing(0, 0, 1, '#fff'); const p = this.addPlant(0, 0, 1), rock = this.makeRock(), q = this.reefs.warm, list = [q.m, q.e, q.h, this.shore, this.streams.pop().m, this.clouds.pop().m, this.rings.pop().m, p.m, rock]; this.plants.length = 0; this.shore = null; delete this.reefs.warm;
    this.darkM.visible = true; this.composer.render(); if (!this.glow) this.renderer.render(this.scene, this.cam); q.g.removeFromParent(); for (const m of list) m.removeFromParent(); this.warm = list;
  }
  setStage(s, now) {''')
w.save()
m=F('js/main.js'); r=m.r
r("menu(); $('#boot').remove();","menu(); world.warmUp(); $('#boot').remove();")
r("  if (raw > .024) { slow++; fast = 0; } else { slow = Math.max(0, slow - .5); fast++; }","  if (raw > .024) { slow++; fast = 0; } else { slow = Math.max(0, slow - .5); fast++; } if (fast > 1200 && world.ratio < sharp && !raised) { raised = true; fast = 0; world.ratio = Math.min(sharp, world.ratio / .8); world.resize(); }   // and give some sharpness back, once, if it copes")
r("let halted = false,","let raised = false; const sharp = world.ratio; let halted = false,")
m.save()
c=F('css/style.css'); r=c.r
r("brightness(0) opacity(.5)}.unknown strong","brightness(0) invert(.62) opacity(.5)}.unknown strong")
r("body:not([data-mode=play]) :is(","body:not([data-mode=play]) :is(#vitals,#dna,")
c.s=c.s.replace("#map{position:absolute;left:20px;top:62px;width:92px;text-align:center;font-weight:700;font-size:14px;line-height:1.15;text-shadow:0 1px 6px #04222b}","#map{position:absolute;left:20px;top:62px;width:92px;text-align:center;font-weight:700;font-size:14px;line-height:1.15;text-shadow:0 1px 3px #04222b,0 0 6px #04222b,0 0 10px #04222b}")
c.save()
