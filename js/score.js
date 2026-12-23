// The music of the hatching scene: a piano and a harp, played with recordings of real instruments (see audio/CREDITS.md).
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

let files = null; const decoded = new WeakMap();   // recordings already fetched, and ready to play in one audio context
const fetchAll = () => files ||= Promise.all(Object.entries(INSTRUMENTS).flatMap(([id, I]) => I.notes.map(async n => { const r = await fetch(new URL(`../audio/${id}/${n}.mp3`, import.meta.url)); if (!r.ok) throw new Error(`Missing note ${id}/${n}`); return [id + n, await r.arrayBuffer()]; }))).catch(e => { files = null; console.warn(e); return []; });

export class Score {
  constructor(sound, level = 1) { this.sound = sound; this.level = level; this.live = []; this.ready = fetchAll(); }
  // turns the recordings into playable sound; needs the audio to have been switched on by a click
  async prepare() {
    const ac = this.sound?.ac; if (!ac) return;
    if (!decoded.has(ac)) decoded.set(ac, fetchAll().then(async list => { if (!list.length) decoded.delete(ac); return new Map(await Promise.all(list.map(async ([key, data]) => [key, await ac.decodeAudioData(data.slice(0))]))); }));
    this.bank = await decoded.get(ac);
  }
  // plays whatever falls between two moments of the scene, each note exactly on its time
  between(from, to) { for (const [t, who, n, loud] of MUSIC) if (t > from && t <= to) this.note(who, n, loud, t - from); }
  note(who, n, loud, wait = 0) {
    const S = this.sound; if (!S?.on || !this.bank?.size) return;
    const I = INSTRUMENTS[who], near = I.notes.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a), a = S.ac, t = a.currentTime + .02 + wait, src = a.createBufferSource(), g = a.createGain();
    src.buffer = this.bank.get(who + near); src.playbackRate.value = Math.pow(2, (n - near) / 12); g.gain.value = loud * I.level * this.level; src.connect(g).connect(S.duck); src.start(t);
    const v = { src, g }; this.live.push(v); src.onended = () => { this.live = this.live.filter(x => x !== v); };
  }
  stop(fade = .3) { const a = this.sound?.ac; for (const { src, g } of this.live) { g.gain.setTargetAtTime(0, a.currentTime, fade / 3); src.stop(a.currentTime + fade * 2); } this.live = []; }
}
