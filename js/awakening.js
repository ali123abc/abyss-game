// What happens just after you hatch: you are alone in an ocean without end, a cell even smaller than you drifts in, and something enormous swallows it.
// Played inside the real game, so when it is over you are already swimming. AWAKE holds the times in seconds and the words.
import { CellModel } from './cell.js';
import { SPECIES } from './data.js';

export const AWAKE = { lines: [[2.6, 7.4, 'You are alone.'], [18.4, 22.6, 'Here, everything is food.']], small: 8.2, shadow: 12.4, strike: 14.6, gone: 18.6, end: 23.4 };
const ease = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;

export class Awakening {
  /** The game must already be running with only the player in it. onDone() is called once, when the player should take over. */
  constructor({ world, game, sound, calm, onDone }) {
    Object.assign(this, { world, game, sound, calm, onDone, t: 0, cue: 0 }); game.empty(); game.rockT = 1e9; for (const g of world.giants) g.m.setFog(.96); world.setSea({ pal: ['#2c6f86', '#0a3550', '#020d1c'], k: .82, dark: .72 });
    this.box = document.querySelector('#lines'); this.text = this.box.querySelector('p'); this.text.textContent = ''; this.text.classList.remove('on'); this.box.hidden = false;
    const P = game.player; this.run = { ...game.run, seen: [...game.run.seen] }; this.x = P.x; this.y = P.y;
    this.small = new CellModel({ ...SPECIES.mote.look, a: '#fff3c0', b: '#ffb27a' }, .05); this.giant = new CellModel(SPECIES.dreadmaw.look, .9); for (const m of [this.small, this.giant]) { m.group.visible = false; world.scene.add(m.group); }
    const at = (t, f) => [t, f]; this.cues = [at(.4, () => sound.bubbles?.()), at(9.4, () => sound.play('tend')), at(AWAKE.shadow, () => sound.play('growl', { near: .5, size: 5 })), at(AWAKE.strike, () => this.strike()), at(AWAKE.strike + 1.1, () => sound.play('growl', { near: 1, size: 6 }))];
  }
  strike() {
    const { world: W, sound, spot: [x, y] } = this, S = this.game.ref; this.eaten = true; this.small.group.visible = false; if (!this.calm) W.shake = 1.5; sound.play('bite', { near: 1, size: 5 }); sound.play('swallow', { near: 1, size: 3 }); this.giant.gulp();
    W.burst(x, y, '#ffe0a8', 26, S * 6, S * .3, 1.4); W.burst(x, y, '#eafffa', 40, S * 11, S * .4, 1.6); W.addRing(x, y, S * 9, '#dffff6', .9); const P = this.game.player; P.vx = -S * 7; P.vy = S * 2.4; P.model.kick(-6); P.model.mood = 1;   // the rush of water throws you back
  }
  step(dt, draw) {
    const { world: W, game: G } = this, t = this.t += dt, P = G.player, S = G.ref; if (!P || !G.run) { this.finish(); return; }
    while (this.cue < this.cues.length && this.cues[this.cue][0] <= t) this.cues[this.cue++][1]();
    const line = AWAKE.lines.find(l => t >= l[0] && t < l[1]); if (line && this.text.textContent !== line[2]) this.text.textContent = line[2]; this.text.classList.toggle('on', !!line);
    // the smaller cell wanders in from the right and comes to look at you
    const q = ease(t, AWAKE.small, 13.2), sx = this.x + mix(26, 7.6, q) * S, sy = this.y + (mix(5, 1.1, q) + Math.sin(t * 1.7) * .5) * S; this.spot = [sx, sy];
    // the giant is a shadow far below, then it rises through the smaller cell and swims on out of sight
    const T = AWAKE, rise = ease(t, T.shadow, T.strike), away = Math.max(0, t - T.strike), R = 6 * S, dir = 1.2, back = (1 - Math.pow(rise, 1.6)) * 30 - away * (7 + away * 2.4), gx = sx - Math.cos(dir) * (back * S + R * .8), gy = sy - Math.sin(dir) * (back * S + R * .8);
    G.input.x = G.input.y = 0; if (t < T.strike) { P.h += Math.sin(t * .5) * dt * .12; if (t > 9.5) { const d = Math.atan2(sy - P.y, sx - P.x) - P.h; P.h += Math.atan2(Math.sin(d), Math.cos(d)) * dt * 1.5; } }
    G.update(dt); P.safe = 5; P.model.mood = this.eaten ? 1 : 0;
    if (!this.eaten && t > T.small - 1) { this.small.group.visible = true; this.small.mood = t > T.strike - .5 ? 1 : 0; this.small.update(dt, .5 * S, sx, sy, 0, Math.PI + Math.sin(t * .9) * .3, .5, 1, 0); }
    if (t > T.shadow && t < T.gone + 1.5) { const m = this.giant; m.group.visible = true; m.mood = -1; const near = Math.abs(t - T.strike); if (t < T.strike) m.open = 1.35 * ease(t, T.strike - 1.1, T.strike - .1); m.setFog(.92 * (1 - ease(t, T.shadow + .4, T.strike - .25)) + .9 * ease(t, T.gone - 1.6, T.gone + 1)); m.update(dt, R, gx, gy, mix(-14 * S, -1.5 * S, rise), dir + Math.sin(t * 2.2) * .05, near < 1.2 ? 1.5 : .9, 1, 0); } else this.giant.group.visible = false;
    // the view draws back until you are a speck, then comes in again
    const wide = this.calm ? 2 : 3.6, k = 1 + (wide - 1) * ease(t, .6, 6.8) * (1 - ease(t, 7.6, 11.4)) + .95 * ease(t, 9.5, 13.6) * (1 - ease(t, 19.4, 23.2)), look = ease(t, 9.8, 13) * (1 - ease(t, 18.8, 23)) * 4 * S;
    if (t > 20 && !this.paler) { this.paler = true; G.paintSea(); } W.frame(dt, G.anchor.x + look, G.anchor.y + look * .3, G.viewHalf() * k);
    this.sound.mood({ theme: 'open', stage: 0, swim: .1, fight: 0, quiet: t < T.shadow ? .5 : 0, danger: t > T.shadow && t < T.gone ? 1 : 0 }); if (draw) W.render(); if (t >= T.end) this.finish();
  }
  skip() { this.finish(); }
  finish() {
    if (this.over) return; this.over = true; const G = this.game, R = G.run, W = this.world; this.small.dispose(); this.giant.dispose(); this.box.hidden = true; this.text.classList.remove('on'); G.paintSea(); W.giants.forEach((g, i) => g.m.setFog(.87 + i * .02));
    if (R) { for (const k of ['dna', 'growth', 'hunger', 'energy', 'eaten', 'kills', 'time', 'search', 'seen']) R[k] = this.run[k]; G.time = 0; G.rockT = 50; } G.hush = false; if (G.player) G.player.safe = 6; this.onDone();
  }
}
