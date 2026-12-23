from lib import F
f=F('js/data.js'); f.r("130, 175, 220]","130, 165, 170]"); f.save()
f=F('js/world.js'); f.r("m.material.uniforms.uFog.value = .06; g.add(m);","m.material.uniforms.uFog.value = .26; g.add(m);"); f.save()
f=F('js/game.js'); f.r("i < Z.currents; i++) { const p = this.ring(first);","i < Z.currents; i++) { const p = this.ring(first), h = this.homePos(); if (hyp(p.x - h.x, p.y - h.y) < this.homeR() + S * 20) continue;"); f.save()
