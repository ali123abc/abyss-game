// The music of the hatching scene, played with recordings of real instruments (see audio/CREDITS.md).
import { HATCH, STIR, BEAT, PUSHES, WAKE, LEAVE } from './opening-times.js';

// which notes were recorded for each instrument; the notes between them are played by the nearest one, slightly retuned
export const INSTRUMENTS = {
  piano: { name: 'Piano', notes: [25, 37, 45, 49, 57, 61, 65, 69, 73, 77, 81], level: .95 },
  cello: { name: 'Cello', notes: [36, 43, 47, 50, 53, 57, 60, 64, 67, 71], level: .75, bowed: true },
  harp: { name: 'Harp', notes: [28, 38, 45, 48, 52, 55, 59, 62, 65, 69, 72, 76, 79], level: .8 },
};

/* ---------- the music: [seconds, note, loudness, length], with note 60 as middle C ---------- */
const roll = (t, notes, loud, gap) => notes.map((n, i) => [t + i * gap, n, loud * (1 - i * .035)]);
// for piano and harp, whose notes ring and fade
const STRUCK = [
  [1.4, 38, .24], [1.5, 45, .16], [3.2, 62, .22], [4.7, 69, .19], [6.4, 64, .23], [8.2, 41, .25], [8.35, 48, .17], [9.8, 65, .26], [STIR + .1, 57, .16],
  [12.7, 26, .42], [14.8, 32, .34], [16.6, 26, .26],                                                     // the shape overhead
  [BEAT + .4, 50, .26], [19.7, 57, .24], [PUSHES[0] + .3, 62, .3], [21.6, 57, .22], [PUSHES[1] + .3, 64, .34], [23.7, 57, .26], [24.4, 62, .3], [PUSHES[2] + .2, 66, .38], [25.6, 57, .3], [26, 62, .34], [26.4, 66, .38], [26.8, 69, .42],
  ...roll(HATCH, [38, 45, 50, 57, 62, 66, 69, 74, 78], .7, .13), [WAKE - .4, 81, .26],
  [WAKE + .3, 74, .34], [WAKE + .9, 78, .3], [31.7, 76, .3], [32.3, 74, .26],
  ...roll(LEAVE, [57, 62, 66, 69, 74], .4, .12), ...roll(34.8, [43, 50, 59, 62], .42, .1), [35.5, 74, .32], [36, 71, .28],
  ...roll(36.7, [38, 45, 54, 62], .44, .1), [37.4, 78, .34], [37.9, 74, .28], ...roll(38.6, [47, 54, 62, 66], .38, .1), [39.4, 74, .28], ...roll(40.2, [43, 50, 59, 67], .36, .11), ...roll(41.6, [38, 45, 54, 62, 69], .4, .15),
];
// for the cello, whose notes are drawn out and overlap
const BOWED = [
  [1.2, 38, .28, 5], [4.6, 45, .2, 4.5], [7.6, 41, .28, 5], [8.6, 48, .22, 4],
  [12.5, 38, .4, 6.5], [14.4, 44, .26, 4.2],
  [19, 50, .24, 4], [PUSHES[0], 57, .28, 3.4], [PUSHES[1], 52, .3, 3], [PUSHES[1], 59, .26, 3], [PUSHES[2], 54, .36, 2.8], [PUSHES[2], 62, .32, 2.8],
  [HATCH, 38, .6, 6], [HATCH, 50, .45, 5], [HATCH + .15, 57, .45, 4.5], [HATCH + .3, 66, .5, 3.6], [WAKE + .5, 69, .34, 2.4], [32.1, 67, .28, 1.9],
  [LEAVE, 43, .42, 3.8], [LEAVE, 59, .36, 3.6], [LEAVE + .2, 66, .42, 2], [35.1, 67, .4, 2], [36.7, 38, .42, 3.4], [36.7, 57, .34, 3], [36.7, 66, .42, 2.4], [38.6, 47, .38, 2.6], [38.6, 62, .4, 2.4], [40.2, 43, .36, 2.4], [40.2, 59, .34, 2.4], [41.8, 38, .42, 5], [41.8, 54, .32, 5], [41.8, 62, .34, 5],
];
const TASTE = { struck: [...roll(0, [38, 45, 50, 57, 62, 66, 69, 74], .55, .14), [2.2, 78, .3], [2.8, 76, .28], [3.5, 74, .3]], bowed: [[0, 38, .5, 4.5], [0, 57, .36, 4], [.2, 66, .42, 2.2], [2.1, 69, .34, 1.4], [3, 66, .36, 2.6]] };

const files = new Map(), decoded = new WeakMap();   // recordings already fetched, and ready to play in one audio context
const fetchAll = id => { if (!files.has(id)) files.set(id, Promise.all(INSTRUMENTS[id].notes.map(async n => { const r = await fetch(new URL(`../audio/${id}/${n}.mp3`, import.meta.url)); if (!r.ok) throw new Error(`Missing note ${id}/${n}`); return [n, await r.arrayBuffer()]; })).catch(e => { files.delete(id); console.warn(e); return []; })); return files.get(id); };

export class Score {
  constructor(sound, id = 'piano') { this.sound = sound; this.id = id; this.live = []; this.ready = fetchAll(id); }
  // turns the recordings into playable sound; needs the audio to have been switched on by a click
  async prepare(id = this.id) {
    const ac = this.sound?.ac; if (!ac) return; if (!decoded.has(ac)) decoded.set(ac, {}); const all = decoded.get(ac);
    all[id] ||= fetchAll(id).then(async list => { if (!list.length) delete all[id]; return new Map(await Promise.all(list.map(async ([n, data]) => [n, await ac.decodeAudioData(data.slice(0))]))); });
    (this.bank ||= {})[id] = await all[id];
  }
  async choose(id) { this.stop(.5); this.id = id; this.ready = fetchAll(id); await this.prepare(id); }
  get music() { return INSTRUMENTS[this.id].bowed ? BOWED : STRUCK; }
  // plays whatever falls between two moments of the scene
  between(from, to) { for (const m of this.music) if (m[0] > from && m[0] <= to) this.note(...m.slice(1)); }
  note(n, loud, length = 6, wait = 0) {
    const S = this.sound, bank = this.bank?.[this.id]; if (!S?.on || !bank?.size) return;
    const I = INSTRUMENTS[this.id], near = I.notes.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a), a = S.ac, t = a.currentTime + .02 + wait, src = a.createBufferSource(), g = a.createGain(), soft = I.bowed ? .35 : .004, end = I.bowed ? .9 : .5;
    src.buffer = bank.get(near); src.playbackRate.value = Math.pow(2, (n - near) / 12); length = Math.min(length, src.buffer.duration / src.playbackRate.value - end);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * I.level, t + soft); g.gain.setValueAtTime(loud * I.level, t + length); g.gain.linearRampToValueAtTime(0, t + length + end);
    src.connect(g).connect(S.duck); src.start(t); src.stop(t + length + end + .05); const v = { src, g }; this.live.push(v); src.onended = () => { this.live = this.live.filter(x => x !== v); };
  }
  // a few seconds to judge an instrument by
  taste() { this.stop(.2); for (const [t, n, loud, length] of TASTE[INSTRUMENTS[this.id].bowed ? 'bowed' : 'struck']) this.note(n, loud, length, t); }
  stop(fade = .3) { const a = this.sound?.ac; for (const { src, g } of this.live) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, a.currentTime, fade / 3); src.stop(a.currentTime + fade * 2); } this.live = []; }
}
