// The music for fighting a goliath. It is kept apart from the rest so that it is easy to swap.
//
// To use a recording instead: put the file in audio/, and write its name here, for example 'audio/goliath.mp3'.
// It then loops for as long as the fight lasts, and gets louder as more of the pack holds on. Nothing else has to change.
export const RECORDING = null;

// Home note, scale, chords and speed, in the same form as the places in audio.js. The written tune below is played over them
export const GOLIATH_THEME = { root: 43, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 3, 4], bpm: 96, busy: .12, bright: 1300, voice: 'glass' };

const hz = n => 440 * Math.pow(2, (n - 69) / 12), _ = null;
// sixteen steps to a bar. Low drums from the start, horns as mates join in, and the high tune once it is pinned
const DRUMS = [1, 0, 0, .5, 0, 0, .8, 0, 1, 0, .5, 0, .8, .4, .7, .9];
const HORNS = [[0, _, _, _, _, _, 0, _, 4, _, _, _, 2, _, _, _], [0, _, _, _, _, _, 2, _, 3, _, _, _, 4, _, _, _], [2, _, _, _, _, _, 0, _, 4, _, _, _, 5, _, _, _], [4, _, _, _, 3, _, _, _, 2, _, _, _, 1, _, _, _]];
const TUNE = [[7, _, _, 7, _, _, 9, _, 11, _, _, _, 9, _, 8, _], [9, _, _, _, 7, _, _, _, 8, _, 9, _, 11, _, _, _], [11, _, _, 11, _, _, 12, _, 14, _, _, _, 12, _, 11, _], [13, _, _, _, 11, _, _, _, 11, _, _, _, 13, _, _, _]];

/** One step of the written music. pack = how much of the pack is holding on, from 0 to 1. */
export function goliathBeat(sound, t, s, b, root, len, pack) {
  const T = GOLIATH_THEME, note = d => hz(sound.note(T, d)), hit = DRUMS[s]; if (hit) sound.drum(t, hit * (.3 + .25 * pack)); if (s % 4 === 0) sound.hiss(t, .03 + .03 * pack, 900, .12);
  const h = HORNS[b % 4][s]; if (h !== _ && pack > .15) for (const [up, v] of [[0, .05], [12, .03]]) sound.pad(note(root + h) * (up ? 2 : 1), len * 6, t, v * Math.min(1, pack * 1.3), .12);
  const n = TUNE[b % 4][s]; if (n !== _ && pack >= .95) { sound.voice('bell', note(n) * 2, t, .1); sound.voice('tense', note(n), t, .04, len * 3); }
}

let file = null; const ready = new WeakMap();
/** Fetches the recording, if there is one, once sound is on. */
export async function loadRecording(ac, url = RECORDING) { if (!url || ready.has(ac)) return; ready.set(ac, null); try { file ||= fetch(new URL('../' + url, import.meta.url)).then(r => { if (!r.ok) throw new Error('Missing music ' + url); return r.arrayBuffer(); }); ready.set(ac, await ac.decodeAudioData((await file).slice(0))); } catch (e) { file = null; console.warn(e); } }
/** Starts the recording in the channel given to it. Returns nothing if there is none, and the written music plays. */
export function startRecording(ac, to, t) { const buffer = ready.get(ac); if (!buffer) return null; const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buffer; src.loop = true; g.gain.value = .5; src.connect(g).connect(to); src.start(t); return { src, g }; }
