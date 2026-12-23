// Plays the opening scene on a page of its own, so it can be watched without the game.
import * as THREE from '../vendor/three.module.min.js';
import { Opening } from './opening.js';
import { Sound } from './audio.js';
import { startCell } from './data.js';

const $ = s => document.querySelector(s), sound = new Sound(); sound.set({ sfx: .9, music: .9 });
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2), diet = 'plant', scene = null, playing = false, last = 0, slow = 0;

const fit = () => scene?.resize(innerWidth, innerHeight, ratio);
function build() {
  scene?.dispose();
  scene = new Opening({ renderer, cell: startCell(diet), sound, handover: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    onLine(text) { if (text) $('#line').textContent = text; $('#line').classList.toggle('on', !!text); },
    onEnd() { $('#skip').hidden = true; $('#other').textContent = diet === 'plant' ? 'Watch the meat eater hatch' : 'Watch the algae eater hatch'; $('#after').hidden = false; $('#again').focus({ preventScroll: true }); } });
  fit();
}
function play(next = diet) { sound.unlock(); if (!scene || next !== diet || scene.t > 0) { diet = next; build(); } $('#gate').hidden = $('#after').hidden = true; $('#skip').hidden = false; $('#line').classList.remove('on'); scene.start(); playing = true; document.activeElement?.blur(); }
function skip() { if (playing && !scene.done) scene.skip(); }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!playing || document.hidden) return;
  // if this computer struggles, draw fewer pixels instead of fewer frames
  slow = dt > .026 ? slow + 1 : Math.max(0, slow - .5); if (slow > 35 && ratio > .7) { ratio = Math.max(.7, ratio * .8); slow = 0; fit(); }
  scene.update(dt); scene.render();
}
addEventListener('resize', fit); $('#watch').onclick = () => play(); $('#again').onclick = () => play(); $('#other').onclick = () => play(diet === 'plant' ? 'meat' : 'plant'); $('#skip').onclick = skip;
addEventListener('keydown', e => { if (e.key === 'Escape') skip(); });
document.addEventListener('visibilitychange', () => { if (sound.ac) document.hidden ? sound.ac.suspend() : sound.ac.resume(); });

build(); scene.start(); scene.update(.001); scene.render(); requestAnimationFrame(frame); scene.score.ready.then(() => { $('#watch').textContent = 'Watch'; $('#watch').disabled = false; });
window.__opening = { get scene() { return scene; }, play, stop() { playing = false; } };
