// Plays the hatching scene inside the game, on the game's own canvas, then fades from its last picture into the waiting game.
import { Opening } from './opening.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

export class Intro {
  /** The game must already be started, so that its view is ready underneath. onDone() is called once, when the player should take over. */
  constructor({ world, game, sound, calm, onDone }) {
    Object.assign(this, { world, game, sound, onDone }); this.lines = document.querySelector('#lines'); this.text = this.lines.querySelector('p'); this.text.textContent = ''; this.text.classList.remove('on'); this.lines.hidden = false;
    // a dark sheet hides the moment it takes to build the scene, and later carries its last picture
    this.sheet = document.createElement('canvas'); this.sheet.className = 'sheet'; document.querySelector('#view').after(this.sheet); this.build(calm);
  }
  async build(calm) {
    await wait(60); if (this.over) return;
    try {
      const P = this.game.player, o = new Opening({ renderer: this.world.renderer, cell: this.game.run.cell, sound: this.sound, half: this.game.viewHalf() / P.r, calm, musicLevel: 1.35, onLine: t => { if (t) this.text.textContent = t; this.text.classList.toggle('on', !!t); }, onEnd: () => { this.ended = true; } });
      this.opening = o; o.bloom.enabled = this.world.glow; await Promise.race([o.score.prepare(), wait(2500)]).catch(() => {}); if (this.over) return;   // the first notes wait a moment for the recordings, but not for ever
      o.start(); this.running = true;
    } catch (e) { console.warn('The opening scene could not play', e); this.finish(); }
  }
  step(dt, draw) {
    if (!this.running) return; const o = this.opening, size = [innerWidth, innerHeight, this.world.ratio].join(); if (size !== this.size && innerWidth && innerHeight) { this.size = size; o.resize(innerWidth, innerHeight, this.world.ratio); }
    o.update(dt); if (draw || this.ended) o.render(); if (!this.shown) { this.shown = true; this.sheet.style.display = 'none'; } if (this.ended) this.finish();
  }
  skip() { if (this.over) return; if (this.running) this.opening.skip(); else this.finish(); }
  finish() {
    if (this.over) return; this.over = true; this.running = false; const s = this.sheet, o = this.opening, view = this.world.renderer.domElement;
    if (this.shown) { s.width = view.width; s.height = view.height; s.getContext('2d').drawImage(view, 0, 0); s.style.display = ''; }
    // let the game settle behind that picture, so the player's cell and the reef are full size when it fades
    const G = this.game, P = G.player, h = o && this.shown ? o.heading : P.h; const R = G.run, was = { ...R, seen: [...R.seen] }; this.sound.play = () => {};
    for (let i = 0; i < 45; i++) { P.h = h; G.update(1 / 30); } P.h = h; delete this.sound.play;
    for (const k of ['dna', 'growth', 'hunger', 'energy', 'eaten', 'kills', 'time', 'seen']) R[k] = was[k];   // nothing that happened back there counts
    if (o) { if (!this.ended) o.release(); o.dispose(); } this.world.resize(); this.lines.hidden = true; this.onDone();
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('gone'))); setTimeout(() => s.remove(), 1600);
  }
}
