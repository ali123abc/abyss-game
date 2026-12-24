// Jaws that hold on. A bite on a cell too big to swallow latches, both tug, and a piece tears off.
// These are methods of Game, kept in a file of their own.
import { mass } from './physics.js';

const hyp = Math.hypot, angle = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GRIP = {
  time: .85,              // seconds until a piece tears off
  pull: 1.6,              // how much faster it tears if you pull away
  first: .5,              // the part of a bite's damage done as the teeth go in
  tear: { player: .85, other: .6 }, // and the part done when the piece comes off
  chunk: .2,              // the size of the piece, compared with you
  thrash: 15,             // how hard a held cell twists
};

export const gripping = {
  latch(a, b, m, dealt) {
    if (b.hp <= 0 || !(dealt > 0) || a.grip || b.grip?.on === a) return false;
    a.grip = { on: b, m, at: this.side(b, a.x + Math.cos(a.h + m) * a.r, a.y + Math.sin(a.h + m) * a.r), t: 0, rest: dealt / GRIP.first * GRIP.tear[a.player ? 'player' : 'other'], beat: 0 }; if (a.dash > 0) a.dash = 0;
    if (a.player) this.emit('latched', b); else if (b.player) this.emit('gripped', a); return true;
  },
  letGo(a) { a.grip = null; a.cool = Math.max(a.cool, .45); },
  holdOn(dt) {
    for (const a of [...this.cells]) {
      const g = a.grip; if (!g) continue; const b = g.on;
      if (a.hp <= 0 || b.hp <= 0 || !this.cells.includes(a) || !this.cells.includes(b) || b.safe > 0 || a.stun > 0 || a.ai.stun > 0 || (this.mate?.dance && (a.player || b.player)) || this.pals(a, b)) { this.letGo(a); continue; }
      const out = b.h + g.at, bx = b.x + Math.cos(out) * this.bodyReach(b, g.at) * .95, by = b.y + Math.sin(out) * this.bodyReach(b, g.at) * .95, far = this.bodyReach(a, g.m), to = Math.atan2(by - a.y, bx - a.x), nx = Math.cos(to), ny = Math.sin(to);
      if (b.player && b.dash > 0) { this.letGo(a); this.shove(a, b, nx, ny, Math.min(a.r, b.r) * 5); a.reel = .4; a.cool = 1.1; Object.assign(a.ai, { rest: 1.4, wind: 0, lunge: 0 }); this.world.burst(bx, by, '#eafffa', 12, b.r * 3, b.r * .16, .5); this.emit('freed'); continue; }
      // the mouth stays on its place: both are drawn towards each other by weight, and end up moving together
      a.h += angle(to - g.m - a.h) * (1 - Math.exp(-dt * 14)); a.spin = (a.spin || 0) * Math.exp(-dt * 8); const mx = a.x + Math.cos(a.h + g.m) * far, my = a.y + Math.sin(a.h + g.m) * far, u = mass(b) / (mass(a) + mass(b)), k = 1 - Math.exp(-dt * 16), ex = (bx - mx) * k, ey = (by - my) * k, s = 1 - Math.exp(-dt * 7), rx = (b.vx - a.vx) * s, ry = (b.vy - a.vy) * s;
      if (hyp(bx - mx, by - my) > (a.r + b.r) * .8) { this.letGo(a); continue; }
      a.x += ex * u; a.y += ey * u; b.x -= ex * (1 - u); b.y -= ey * (1 - u); a.vx += rx * u; a.vy += ry * u; b.vx -= rx * (1 - u); b.vy -= ry * (1 - u);
      // shaking its head, while the one it holds twists about
      a.h += Math.sin(this.time * 27) * dt * 3.2; a.model.open = Math.max(a.model.open, .45 + .15 * Math.sin(this.time * 27)); if (!b.player) { b.spin = (b.spin || 0) + Math.sin(this.time * 8 + b.age) * GRIP.thrash * dt; b.effort = 1; }
      if ((g.beat -= dt) <= 0) { g.beat = .2; b.model.dent(g.at, -1.6); this.world.burst(bx, by, b.look.b, 3, a.r * 1.8, a.r * .12, .45); }
      const pull = a.player ? clamp(-(this.input.x * nx + this.input.y * ny), 0, 1) : .3; g.t += dt * (1 + GRIP.pull * pull); if (g.t >= GRIP.time || (a.player && a.dash > 0)) this.tear(a, b, g, nx, ny, bx, by);
    }
  },
  tear(a, b, g, nx, ny, x, y) {
    this.letGo(a); if (!a.player) a.cool = .7; const s = Math.min(a.r, b.r); this.hurt(b, g.rest, a); b.model.mark(g.at, clamp(.42 * a.r / b.r, .2, .42)); b.model.dent(g.at, -4); a.model.kick(4); this.shove(a, b, nx, ny, s * 5);
    this.world.burst(x, y, b.look.b, 14, s * 3.4, s * .2, .7); this.world.drip(x, y, '#d81f3f', b.r * .3, 2.8); this.emit(a.player ? 'torn' : b.player ? 'ouch' : 'far', b);
    if (a.player) this.addPellet('meat', x, y, a.r * GRIP.chunk, -nx * a.r * 2, -ny * a.r * 2); else { a.model.gulp(); a.food = Math.min(1, (a.food ?? 0) + .15); a.hp = Math.min(a.max, a.hp + a.max * .03); }
  },
};
