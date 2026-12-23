// Plays the opening scene on a page of its own, so it can be watched without the game.
import * as THREE from '../vendor/three.module.min.js';
import { Opening } from './opening.js';
import { Sound } from './audio.js';
import { startCell } from './data.js';
import { INSTRUMENTS } from './score.js';

const $ = s => document.querySelector(s), sound = new Sound(); sound.set({ sfx: .9, music: .9 });
const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), powerPreference: 'high-performance' });
const KEPT = 'opening.instrument'; let instrument = 'piano'; try { const k = localStorage.getItem(KEPT); if (INSTRUMENTS[k]) instrument = k; } catch { /* storage may be blocked */ }
let ratio = Math.min(devicePixelRatio || 1, 2), diet = 'plant', scene = null, playing = false, last = 0, slow = 0;

const fit = () => scene?.resize(innerWidth, innerHeight, ratio);
function build() {
  scene?.dispose();
  scene = new Opening({ renderer, cell: startCell(diet), sound, instrument, handover: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    onLine(text) { if (text) $('#line').textContent = text; $('#line').classList.toggle('on', !!text); },
    onEnd() { document.body.classList.remove('playing'); $('#skip').hidden = true; $('#other').textContent = diet === 'plant' ? 'Watch the meat eater hatch' : 'Watch the algae eater hatch'; $('#after').hidden = false; $('#again').focus({ preventScroll: true }); } });
  fit();
}
function play(next = diet) { sound.unlock(); if (!scene || next !== diet || scene.t > 0) { diet = next; build(); } $('#gate').hidden = $('#after').hidden = true; $('#skip').hidden = false; $('#line').classList.remove('on'); scene.start(); playing = true; document.body.classList.add('playing'); document.activeElement?.blur(); }
// switching instrument: during the scene the new one simply carries on; otherwise it plays a few notes
async function choose(id) {
  sound.unlock(); instrument = id; try { localStorage.setItem(KEPT, id); } catch { /* not remembered */ } showInstruments(); const s = scene; await s.score.choose(id); if (s === scene && instrument === id && (!playing || s.done)) s.score.taste();
}
function showInstruments() { for (const b of $('#music').children) b.setAttribute('aria-pressed', b.dataset.id === instrument); }
for (const [id, { name }] of Object.entries(INSTRUMENTS)) { const b = document.createElement('button'); b.textContent = name; b.dataset.id = id; b.onclick = () => choose(id); $('#music').append(b); } showInstruments();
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
