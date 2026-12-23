from lib import F
g=F('js/game.js'); r=g.r
r("vanish(c) { c.model.dispose(); this.cells.splice(this.cells.indexOf(c), 1); }","vanish(c) { const i = this.cells.indexOf(c); if (i < 0) return; c.model.dispose(); this.cells.splice(i, 1); }")
r("for (const c of this.cells) if (c.clan === id) { c.ai.state = 'flee'; c.ai.from = p; c.ai.hold = 9; }\n    for (const c of this.cells.filter(c => c.clan === id)) this.vanish(c);","for (const c of this.cells) if (c.clan === id) { c.gone = this.time + 5; c.ai.t = c.ai.hold = 0; }\n   ")
r("A.from = this.homePos(); A.hold = 0; A.t = .5; return true; }","A.from = p; A.target = null; A.t = .5; return true; }")
g.save()
