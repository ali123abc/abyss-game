// The written music, for the hatching scene and for reaching the shore: a piano and a harp, played with recordings of real instruments (see audio/CREDITS.md).
// The shore adds strings and a low drum, which are made as the game runs.
import { HATCH, WAKE } from './opening-times.js';

// which notes were recorded for each instrument; the notes between them are played by the nearest one, slightly retuned
const INSTRUMENTS = {
  piano: { notes: [25, 37, 45, 49, 57, 61, 65, 69, 73, 77, 81], level: .95 },
  harp: { notes: [28, 38, 45, 48, 52, 55, 59, 62, 65, 69, 72, 76, 79], level: .95 },
};

/* ---------- the music, as [seconds, instrument, note, loudness], where note 60 is middle C ---------- */
const P = 'piano', H = 'harp', BAR = 2, FIRST = HATCH - 8 * BAR;   // eight bars build up, and the ninth lands exactly on the hatch
const CHORDS = { D: [50, 57, 62, 66, 69, 74], G: [43, 55, 59, 62, 67, 71], Bm: [47, 54, 59, 62, 66, 71], A: [45, 57, 61, 64, 69, 73] };
const roll = (t, who, notes, loud, gap) => notes.map((n, i) => [t + i * gap, who, n, loud * (1 - i * .03)]);
// harp notes running up and down a chord, `count` to the bar, `lift` steps higher up
const ripple = (t, chord, count, loud, lift = 0) => Array.from({ length: count }, (_, i) => { const c = CHORDS[chord], order = [1, 2, 3, 4, 5, 4, 3, 2], k = order[Math.floor(i * 8 / count)] + lift; return [t + i * BAR / count, H, c[k % 6] + 12 * Math.floor(k / 6), loud * (i % 4 ? .8 : 1)]; });
const bass = (t, notes, loud) => notes.map((n, i) => [t + i * .02, P, n, loud * (i ? .7 : 1)]);
function compose() {
  const m = [
    // the long approach: single notes with room around them
    [1.4, P, 50, .2], [1.45, P, 57, .14], [3.2, P, 62, .22], [4.7, H, 69, .2], [6.2, P, 66, .22], [7.4, H, 74, .2], [8.4, P, 55, .2], [8.45, P, 62, .15], [9.6, H, 71, .2], [10.4, H, 69, .18],
  ];
  // the build: each bar a little fuller, higher and stronger than the one before
  const build = [['D', 38, 4, [62]], ['G', 43, 4, [62, 67]], ['Bm', 47, 8, [66]], ['A', 45, 8, [64, 69]], ['D', 42, 8, [69, 74]], ['G', 43, 8, [71, 74]], ['A', 45, 8, [73, 76]], ['A', 45, 16, [76, 73, 74, 76]]];
  build.forEach(([chord, low, count, tune], i) => { const t = FIRST + i * BAR, k = i / 7; m.push(...bass(t, [low, low + 12], .2 + .22 * k), ...ripple(t, chord, count, .15 + .17 * k, i > 5 ? 1 : 0)); tune.forEach((n, j) => m.push([t + j * BAR / tune.length, P, n, .22 + .22 * k])); });
  // the hatch: a full chord, and the harp sweeping upwards
  m.push(...roll(HATCH, P, [38, 50, 57, 62, 66, 69, 78], .56, .03), ...roll(HATCH + .1, H, [50, 54, 57, 62, 66, 69, 74, 78, 81, 86], .5, .075));
  // waking and looking around: hushed and curious
  m.push(...bass(HATCH + 2, [43, 55], .24), [WAKE, H, 78, .28], [WAKE + .5, H, 74, .22], [30.9, P, 71, .24], ...bass(HATCH + 4, [45, 57], .24), [31.6, H, 76, .24], [32.2, H, 73, .2], [32.6, P, 69, .24]);
  // swimming free
  [['G', 43, [71, 74]], ['A', 45, [73, 76]], ['Bm', 47, [78, 74]], ['G', 43, [71, 69]]].forEach(([chord, low, tune], i) => { const t = HATCH + 6 + i * BAR; m.push(...bass(t, [low, low + 7], .32), ...ripple(t, chord, 8, .25, 1)); tune.forEach((n, j) => m.push([t + j, P, n, .36])); });
  m.push(...roll(HATCH + 14, P, [38, 45, 54, 62, 66, 74], .38, .09), ...roll(HATCH + 14.5, H, [69, 74, 78, 81], .26, .22));
  return m.sort((a, b) => a[0] - b[0]);
}
const MUSIC = compose();

/* Reaching the shore. It starts small and close, gathers while the lines are read, and the whole theme arrives exactly when they end (ARRIVE seconds in).
   Notes for strings ('strings') also say how many seconds they last. */
export const ARRIVE = 19.6, SHORE_END = 55; const SBAR = ARRIVE / 8, BEAT4 = SBAR / 4;
function shore() {
  const m = [], S = 'strings', at = (bar, beat = 0) => bar * SBAR + beat * BEAT4;
  const C = { D: [38, 50, 57, 62, 66, 69, 74], 'A/C#': [37, 49, 57, 61, 64, 69, 73], Bm: [35, 47, 54, 62, 66, 71, 74], G: [31, 43, 55, 59, 62, 67, 71], 'D/F#': [42, 54, 57, 62, 66, 69, 74], A: [33, 45, 57, 61, 64, 69, 73], Asus: [33, 45, 57, 62, 64, 69, 74], Em: [40, 52, 55, 59, 64, 67, 71] };
  const low = (b, c, v) => m.push([at(b), P, C[c][0], v], [at(b) + .02, P, C[c][1], v * .8]), swell = (b, c, v, bars = 1) => C[c].slice(2, 6).forEach((n, i) => m.push([at(b), S, n, v * (1 - i * .1), bars * SBAR * 1.05]));
  const run = (b, c, per, v, up = 0) => { const N = C[c].slice(2), order = [0, 1, 2, 3, 4, 3, 2, 1]; for (let i = 0; i < per; i++) { const k = order[Math.floor(i * 8 / per)] + up; m.push([at(b, i * 4 / per), H, N[k % 5] + 12 * Math.floor(k / 5), v * (i % 4 ? .78 : 1)]); } };
  const sing = (b, notes, v, eight) => { let q = 0; for (const [n, len] of notes) { m.push([at(b, q), P, n, v]); if (eight) m.push([at(b, q) + .01, P, n - 12, v * .7]); q += len; } };
  // gathering: first a few single notes, then the harp begins to move and the strings come up from below
  [['D', [[69, 3], [74, 1]]], ['A/C#', [[73, 2], [69, 2]]], ['Bm', [[71, 3], [74, 1]]], ['G', [[74, 2], [71, 2]]], ['D/F#', [[69, 1], [74, 1], [78, 2]]], ['G', [[79, 2], [78, 1], [74, 1]]], ['Em', [[76, 2], [79, 2]]], ['Asus', [[76, 1], [78, 1], [79, 1], [81, 1]]]].forEach(([c, tune], b) => {
    const k = b / 7; low(b, c, .2 + .24 * k); sing(b, tune, .26 + .2 * k, b > 5); run(b, c, b < 2 ? 4 : b < 6 ? 8 : 16, .13 + .2 * k, b > 5 ? 1 : 0); if (b > 1) swell(b, c, .008 + .03 * k); });
  for (let i = 0; i < 6; i++) m.push([at(7, 1 + i / 2), 'drum', 0, .12 + i * .06]);
  // the arrival: the whole theme, wide and bright
  m.push(...roll(ARRIVE, P, [26, 38, 50, 57, 62, 66, 69, 74], .5, .012), ...roll(ARRIVE, H, [50, 54, 57, 62, 66, 69, 74, 78, 81, 86], .5, .05));
  [['D', [[74, 1], [78, 1], [81, 2]]], ['A/C#', [[76, 3], [78, 1]]], ['Bm', [[78, 2], [74, 1], [71, 1]]], ['G', [[74, 3], [76, 1]]], ['D/F#', [[78, 1], [81, 1], [83, 2]]], ['G', [[83, 1.5], [81, .5], [79, 1], [78, 1]]], ['A', [[76, 2], [79, 1], [76, 1]]], ['D', [[78, 2], [74, 2]]]].forEach(([c, tune], i) => {
    const b = 8 + i; low(b, c, .48); m.push([at(b, 2), P, C[c][1], .34]); sing(b, tune, .56, true); run(b, c, 16, .3, 1); swell(b, c, .046); m.push([at(b), 'drum', 0, .5], [at(b, 2), 'drum', 0, .26]); if (i % 2) m.push([at(b, 3), 'drum', 0, .2], [at(b, 3.5), 'drum', 0, .28]); });
  // and it settles, looking back once at where it began
  [['G', [[71, 2], [74, 2]]], ['D/F#', [[69, 4]]], ['Em', [[67, 2], [71, 2]]], ['Asus', [[69, 2], [73, 2]]]].forEach(([c, tune], i) => { const b = 16 + i, k = 1 - i / 5; low(b, c, .34 * k); sing(b, tune, .38 * k); run(b, c, 8, .22 * k); swell(b, c, .03 * k); });
  m.push(...roll(at(20), P, [38, 50, 57, 62, 66, 74], .34, .1), ...roll(at(20) + .7, H, [62, 66, 69, 74, 78, 81, 86], .26, .2)); swell(20, 'D', .022, 2.2);
  return m.sort((a, b) => a[0] - b[0]);
}
export const SHORE_MUSIC = shore();

let files = null; const decoded = new WeakMap();   // recordings already fetched, and ready to play in one audio context
const fetchAll = () => files ||= Promise.all(Object.entries(INSTRUMENTS).flatMap(([id, I]) => I.notes.map(async n => { const r = await fetch(new URL(`../audio/${id}/${n}.mp3`, import.meta.url)); if (!r.ok) throw new Error(`Missing note ${id}/${n}`); return [id + n, await r.arrayBuffer()]; }))).catch(e => { files = null; console.warn(e); return []; });

export class Score {
  constructor(sound, level = 1, music = MUSIC) { this.music = music; this.sound = sound; this.level = level; this.live = []; this.ready = fetchAll(); }
  // turns the recordings into playable sound; needs the audio to have been switched on by a click
  async prepare() {
    const ac = this.sound?.ac; if (!ac) return;
    if (!decoded.has(ac)) decoded.set(ac, fetchAll().then(async list => { if (!list.length) decoded.delete(ac); return new Map(await Promise.all(list.map(async ([key, data]) => [key, await ac.decodeAudioData(data.slice(0))]))); }));
    this.bank = await decoded.get(ac);
  }
  // plays whatever falls between two moments of the scene, each note exactly on its time
  between(from, to) { for (const [t, who, n, loud, len] of this.music) if (t > from && t <= to) this.note(who, n, loud, t - from, len); }
  note(who, n, loud, wait = 0, len = 2) {
    const S = this.sound; if (!S?.on || !this.bank?.size) return;
    if (who === 'strings') return S.pad(440 * Math.pow(2, (n - 69) / 12), len, S.ac.currentTime + .02 + wait, loud * this.level, .3); if (who === 'drum') return S.drum(S.ac.currentTime + .02 + wait, loud * this.level);
    const I = INSTRUMENTS[who], near = I.notes.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a), a = S.ac, t = a.currentTime + .02 + wait, src = a.createBufferSource(), g = a.createGain();
    src.buffer = this.bank.get(who + near); src.playbackRate.value = Math.pow(2, (n - near) / 12); g.gain.value = loud * I.level * this.level; src.connect(g).connect(S.duck); src.start(t);
    const v = { src, g }; this.live.push(v); src.onended = () => { this.live = this.live.filter(x => x !== v); };
  }
  stop(fade = .3) { const a = this.sound?.ac; for (const { src, g } of this.live) { g.gain.setTargetAtTime(0, a.currentTime, fade / 3); src.stop(a.currentTime + fade * 2); } this.live = []; }
}
