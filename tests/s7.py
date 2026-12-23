from lib import F
g=F('js/game.js'); r=g.r
r("if (was > HOSTILE && !c.raider) { q.mood = Math.min(q.mood, HOSTILE - 5); this.emit('angered', id); }","else return; if (was > HOSTILE && !c.raider) this.emit(q.mood <= HOSTILE ? 'angered' : 'warned', id);")
r("        q.age = (q.age || 0) + dt;","        if (inside !== id && q.mood < RIVALS[id].mood) q.mood = Math.min(RIVALS[id].mood, q.mood + dt * .12); q.age = (q.age || 0) + dt;")
r("this.emit('dead', c.killer);","const w = c.by?.clan && !c.by.raider && this.run.rivals[c.by.clan]; if (w) w.truce = this.time + 20; this.emit('dead', c.killer);")
g.save()
m=F('js/main.js'); m.r("  angered(id) {","  warned(id) { sound.play('horn'); toast(`${RIVALS[id].name} did not like that`, 'Hurt them again and they will turn hostile.'); }, angered(id) {"); m.save()
