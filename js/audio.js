// All sound is made here as the game runs: a score that follows the place, the danger and the fighting, underwater ambience, and effects.
// How it moves between places: it waits until you have really settled in the new one, starts on whichever of its chords shares most
// notes with the one now sounding, keeps the same tune, fades the old sounds out under the new ones, and lets the tempo drift across.
import { GOLIATH_THEME, goliathBeat, loadRecording, startRecording } from './goliath-music.js';
const hz = n => 440 * Math.pow(2, (n - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];

// Each theme: home note, scale, chords (as steps of the scale), beats per minute, and how busy and bright it is.
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], DARK = [0, 1, 3, 5, 7, 8, 10];
export const THEMES = {
  open: { root: 50, scale: LYDIAN, chords: [0, 4, 5, 1], bpm: 72, busy: .5, bright: 1500, voice: 'bell' },
  shallows: { root: 55, scale: MAJOR, chords: [0, 3, 4, 3], bpm: 84, busy: .68, bright: 2200, voice: 'wood' },
  forest: { root: 45, scale: DORIAN, chords: [0, 3, 0, 6], bpm: 66, busy: .42, bright: 1000, voice: 'wood' },
  vents: { root: 52, scale: DARK, chords: [0, 1, 0, 5], bpm: 76, busy: .46, bright: 1100, voice: 'glass' },
  deep: { root: 48, scale: MINOR, chords: [0, 5, 3, 0], bpm: 54, busy: .26, bright: 650, voice: 'glass' },
  editor: { root: 53, scale: MAJOR, chords: [0, 5, 3, 4], bpm: 100, busy: .6, bright: 2000, voice: 'wood' },
  shore: { root: 50, scale: MAJOR, chords: [0, 4, 5, 3], bpm: 76, busy: .8, bright: 3000, voice: 'bell' },
  goliath: GOLIATH_THEME,   // goliath-music.js
};

const SETTLE = { editor: 0, shore: 0, goliath: 0 };   // seconds to stay before the music follows; 1.6 for any other place
const DRUMS = [1, 0, 0, .6, 0, 0, .75, 0, .9, 0, .4, 0, .75, 0, .5, .35];   // how hard each step of a bar is hit in a fight

export class Sound {
  constructor() { this.vol = { sfx: .7, music: .5 }; this.want = { theme: 'open', danger: 0, fight: 0, stage: 0, swim: 0, quiet: 0, loom: 0, pack: 0 }; this.danger = 0; this.fight = 0; this.size = 1; }
  unlock() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return; }
    try { this.build(new (window.AudioContext || window.webkitAudioContext)()); this.timer = setInterval(() => this.tick(), 120); } catch { this.ac = null; }
  }
  build(a) {
    this.ac = a; const gain = (v, to) => { const g = a.createGain(); g.gain.value = v; g.connect(to); return g; };
    const out = a.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.attack.value = .004; out.release.value = .2; out.connect(a.destination);
    this.fx = gain(0, out); this.mu = gain(0, out); this.duck = gain(1, this.mu);
    // a soft, watery echo shared by everything
    const n = Math.floor(a.sampleRate * 2.6), ir = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const k = i / n; l += ((Math.random() * 2 - 1) - l) * (.5 - .42 * k); d[i] = l * Math.pow(1 - k, 2.6); } }
    const rv = a.createConvolver(); rv.buffer = ir; this.wetM = gain(.55, rv); this.wetF = gain(.22, rv); const back = gain(.7, this.mu); rv.connect(back); this.fx.connect(this.wetF);
    this.duck.connect(this.wetM); this.theme = this.want.theme; this.bus = this.newBus(1); this.bpm = (THEMES[this.theme] || THEMES.open).bpm;
    // noise used for water, swishes and shakers
    const nb = this.noise = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const bed = (type, f, q, v) => { const s = a.createBufferSource(), b = a.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; const g = gain(v, this.fx); s.connect(b).connect(g); s.start(); return { g, b }; };
    this.sea = bed('lowpass', 210, .5, .16); this.rush = bed('bandpass', 420, .8, 0);
    this.step = 0; this.age = 1e3; this.next = a.currentTime + .15; this.bubbleT = a.currentTime + 2; this.phrase(); this.set(this.vol); loadRecording(a);
  }
  get on() { return this.ac && (this.offline || this.ac.state === 'running'); }
  set(v) { this.vol = v; if (this.ac) { this.fx.gain.value = v.sfx * .55; this.mu.gain.value = v.music * .75; } }
  // called every frame by the game: where we are and what is going on
  mood(m) { Object.assign(this.want, m); }

  /* ---------- the score ---------- */
  // everything a place plays goes through its own channel, so that one place can fade under the next
  newBus(level) {
    const a = this.ac, g = a.createGain(), f = a.createBiquadFilter(); g.gain.value = level; f.type = 'lowpass'; f.frequency.value = (THEMES[this.theme] || THEMES.open).bright; f.Q.value = .4; f.connect(g).connect(this.duck); return { g, f };
  }
  // the notes of a chord, with the octave ignored
  notes(T, root) { return [0, 2, 4, 6].map(d => this.note(T, root + d) % 12); }
  move(theme, t, bar) {
    if (this.clip) { this.clip.src.stop(t + bar * 1.5 + .2); this.clip = null; }
    const from = THEMES[this.theme] || THEMES.open, T = THEMES[theme] || THEMES.open, now = this.notes(from, from.chords[Math.floor(this.step / 32) % 4]), old = this.bus;
    const shared = T.chords.map(c => this.notes(T, c).filter(n => now.includes(n)).length), at = shared.indexOf(Math.max(...shared));
    this.tune = this.tune.map(p => p.map(n => n !== null && Math.random() < T.busy / from.busy ? n : null));
    this.theme = theme; this.step = at * 32; this.age = 0; this.bus = this.newBus(0); this.bus.g.gain.setValueAtTime(.35, t); this.bus.g.gain.linearRampToValueAtTime(1, t + bar * .6);
    old.g.gain.setValueAtTime(1, t + bar * .25); old.g.gain.linearRampToValueAtTime(0, t + bar * 1.5); const end = this.ac.createConstantSource(); end.onended = () => { old.g.disconnect(); old.f.disconnect(); }; end.start(t); end.stop(t + bar * 1.5 + .2);
    if (theme === 'goliath') this.clip = startRecording(this.ac, this.bus.g, t);
  }
  phrase() { // a short tune that repeats with small changes, so it sounds composed and not random
    const T = THEMES[this.want.theme] || THEMES.open, make = () => { let p = pick([0, 2, 4]); return Array.from({ length: 16 }, (_, i) => { p = Math.max(-2, Math.min(9, p + pick([-2, -1, -1, 1, 1, 2, 3, -3]))); return Math.random() < T.busy * (i % 4 === 0 ? 1.3 : i % 2 ? .45 : .9) ? p : null; }); };
    const A = make(), B = make(), C = A.map(n => n !== null && Math.random() < .25 ? n + pick([-1, 1]) : n); this.tune = [A, B, C, B.map((n, i) => i > 11 ? null : n)];
  }
  note(T, deg) { const L = T.scale.length, o = Math.floor(deg / L); return T.root + T.scale[deg - o * L] + o * 12; }
  tick() {
    if (!this.on || document.hidden) return; const t = this.ac.currentTime; if (this.next < t - .3) this.next = t + .05;
    const w = this.want, q = w.quiet ? .4 : 1; this.duck.gain.setTargetAtTime(q, t, .4);
    this.rush.g.gain.setTargetAtTime(w.quiet ? 0 : w.swim * .13, t, .12); this.rush.b.frequency.setTargetAtTime(260 + w.swim * 420, t, .15); this.sea.b.frequency.setTargetAtTime(w.theme === 'deep' ? 120 : w.theme === 'shore' ? 700 : 230, t, 1.5);
    while (this.next < t + .4) this.beat(); if (t > this.bubbleT) { this.bubbleT = t + 2 + Math.random() * 6; if (!w.quiet) this.bubbles(); }
  }
  beat() {
    const w = this.want, t = this.next, s = this.step % 16; if (w.theme !== this.heading) { this.heading = w.theme; this.since = t; }
    // places need a moment, so that swimming along a border does not flip the music back and forth; other screens change at once
    if (s % 8 === 0) { if (this.theme !== w.theme && t - this.since >= (SETTLE[w.theme] ?? 1.6)) return this.move(w.theme, t, 240 / this.bpm), this.beat(); if (s === 0 && ((this.step % 256 === 0 && this.step && this.age > 128) || this.age === 128)) this.phrase(); }
    const T = THEMES[this.theme] || THEMES.open, len = 15 / this.bpm, ease = (now, to, up, down) => now + (to - now) * (1 - Math.exp(-len / (to > now ? up : down)));
    const D = this.danger = ease(this.danger, w.danger, .7, 4.5), F = this.fight = ease(this.fight, w.fight, .9, 5), heat = Math.max(D, F); this.bpm += (T.bpm * (1 + D * .08 + F * .16) - this.bpm) * .05;
    const b = Math.floor(this.step / 16), root = T.chords[Math.floor(b / 2) % 4], bus = this.bus, enter = (from, over) => Math.max(0, Math.min(1, (this.age - from) / over)), tuneIn = enter(8, 32), beatIn = enter(24, 40);
    if (this.clip) { this.clip.g.gain.setTargetAtTime(.45 + .45 * w.pack, t, .5); this.next += len; this.step++; this.age++; return; }   // a recording plays instead of everything below
    if (this.theme === 'goliath') goliathBeat(this, t, s, b, root, len, w.pack); else if (w.loom > .05 && s === 0) { this.pad(hz(this.note(T, root) - 24), len * 18, t, .09 * w.loom, .4); this.drum(t, .4 * w.loom); this.drum(t + len * 3, .22 * w.loom); }   // something huge is near
    bus.f.frequency.setTargetAtTime(T.bright * (1 + heat * .7), t, 1); const sing = b % 8 !== 7;
    if (s === 0 && b % 2 === 0) { const L = len * 32; [0, 2, 4, 6].forEach((d, i) => this.pad(hz(this.note(T, root + d)), L, t + i * .12, .055 - i * .006, this.age ? .35 : .1)); }
    if (s === 0 || s === 10) this.voice('bass', hz(this.note(T, root) - 12), t, (s ? .16 : .26) * (1 - F * .5), len * 7);
    const n = this.tune[b % 4][s], loud = tuneIn * (1 - Math.min(.92, heat * .95)); if (n !== null && sing && loud > .04) this.voice(T.voice, hz(this.note(T, root + n) + 12), t + Math.random() * .012, .13 * (s % 4 ? .75 : 1) * loud, 0, (n % 3 - 1) * .3);
    if (w.stage >= 1 && s % 4 === 2 && beatIn) this.voice('wood', hz(this.note(T, root + [0, 4, 2, 4][s >> 2])), t, .05 * beatIn, 0, s < 8 ? -.45 : .45);
    if (w.stage >= 2 && s % 2 === 0 && T.busy > .3 && beatIn) this.hiss(t, (s % 8 === 4 ? .035 : .014) * beatIn, 5200, .05, bus.g);
    if ((w.stage >= 3 || this.theme === 'shore') && b % 4 >= 2 && s % 8 === 0) this.pad(hz(this.note(T, root + (s ? 4 : 7)) + 12), len * 9, t, .028);
    // danger: a heartbeat, then a nervous pulse
    const near = Math.max(0, D - .08) * (1 - F * .7), pulse = Math.max(0, D - .3) / .7 * (1 - F * .6); if (near > .02 && (s % 8 === 0 || s % 8 === 3)) this.drum(t, .5 * near * (s % 8 ? .6 : 1)); if (pulse > .04 && s % 2 === 0) this.voice('tense', hz(this.note(T, root + (s % 8 === 6 ? 1 : 0))), t, .05 * pulse, len * 1.6);
    // a fight: drums, a driving bass and short chords, each growing in as it heats up
    if (F > .04) {
      const hit = DRUMS[s]; if (hit) this.drum(t, .5 * F * hit); if (s % 2 === 0) this.voice('bass', hz(this.note(T, root) - (s % 8 === 6 ? 0 : 12)), t, .17 * F, len * 1.8); if (F > .3 && s % 4 === 2) this.hiss(t, .05 * (F - .3), 3800, .07);
      if (F > .35 && (s === 4 || s === 12 || (s === 14 && b % 2))) for (const d of [0, 2, 4]) this.voice('tense', hz(this.note(T, root + d) + 12), t, .03 * (F - .35) / .65, len * 1.4);
    }
    // and a sigh of relief once it is over
    if (F > .6) this.fought = true; else if (this.fought && w.fight < .1 && F < .3 && s === 0) { this.fought = false; [0, 2, 4, 7, 9].forEach((d, i) => this.voice('bell', hz(this.note(T, root + d) + 12), t + i * len * 2, .075, 0, i * .2 - .4)); }
    this.next += len; this.step++; this.age++;
  }
  env(vol, t, attack, len, to, pan) { const a = this.ac, g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(to); } else g.connect(to); return g; }
  osc(type, f, t, len, to, detune = 0) { const o = this.ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(to); o.start(t); o.stop(t + len + .05); return o; }
  pad(f, len, t, vol, rise = .35) { const g = this.env(vol, t, len * rise, len * 1.15, this.bus.f); this.osc('sawtooth', f, t, len * 1.15, g, -7); this.osc('triangle', f, t, len * 1.15, g, 6); }
  voice(kind, f, t, vol, len, pan) {
    const out = this.bus.g, M = kind === 'bass' ? out : this.bus.f;
    if (kind === 'bell') { const g = this.env(vol, t, .006, 1.9, out, pan), h = this.env(vol * .3, t, .004, .7, out, pan); this.osc('sine', f, t, 1.9, g); this.osc('sine', f * 2.76, t, .7, h); }
    else if (kind === 'wood') { const g = this.env(vol * 1.25, t, .004, .5, out, pan), h = this.env(vol * .4, t, .002, .09, out, pan); this.osc('sine', f, t, .5, g); this.osc('sine', f * 3.93, t, .1, h); }
    else if (kind === 'glass') { const g = this.env(vol * .9, t, .03, 2.6, out, pan); this.osc('sine', f, t, 2.6, g); this.osc('sine', f, t, 2.6, g, 9); }
    else if (kind === 'bass') { const g = this.env(vol, t, .02, len, M); this.osc('sine', f, t, len, g); this.osc('triangle', f, t, len, this.env(vol * .3, t, .02, len * .6, M)); }
    else { const g = this.env(vol, t, .01, len, M); this.osc('sawtooth', f, t, len, g); }
  }
  drum(t, vol) { const g = this.env(vol, t, .004, .32, this.duck), o = this.osc('sine', 105, t, .32, g); o.frequency.exponentialRampToValueAtTime(42, t + .16); }
  hiss(t, vol, f, len, to = this.duck, type = 'highpass', pan = 0) { const a = this.ac, s = a.createBufferSource(), b = a.createBiquadFilter(); s.buffer = this.noise; b.type = type; b.frequency.value = f; s.connect(b).connect(this.env(vol, t, .005, len, to, pan)); s.start(t, Math.random() * 2, len + .1); return b; }

  /* ---------- effects ---------- */
  tone(f0, f1, len, type = 'sine', vol = .5, when = 0) {
    if (!this.on) return; const t = this.ac.currentTime + when, g = this.env(vol * (this.lv ?? 1), t, .008, len, this.fx, this.pan), k = this.pitch || 1, o = this.osc(type, f0 * k, t, len, g); o.frequency.setValueAtTime(f0 * k, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), t + len);
  }
  puff(vol, f0, f1, len, when = 0, type = 'bandpass') { if (!this.on) return; const t = this.ac.currentTime + when, b = this.hiss(t, vol * (this.lv ?? 1), f0, len, this.fx, type, this.pan); b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + len); }
  bubbles() { const x = Math.random() * 1.4 - .7; this.pan = x; const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const f = 380 + Math.random() * 700; this.tone(f, f * 1.7, .09, 'sine', .05, i * (.07 + Math.random() * .08)); } this.pan = 0; }
  // at = { pan, near, size }: where it happened, how close it is, and how big the thing making it is
  play(n, at) {
    if (!this.on) return; const r = .92 + Math.random() * .16, chime = (list, gap, len, type = 'triangle', v = .26, bend = 1) => list.forEach((f, i) => this.tone(f, f * bend, len, type, v, i * gap));
    this.pan = at?.pan || 0; this.lv = at?.near ?? 1; this.pitch = at?.size ? Math.max(.45, Math.min(1.5, Math.pow(at.size, -.4))) : 1; const T = this;
    ({
      eat() { T.tone(420 * r, 760 * r, .1, 'sine', .42); T.tone(700 * r, 1100 * r, .08, 'sine', .2, .06); T.puff(.1, 1400, 500, .06); },
      bite() { T.tone(240 * r, 70, .14, 'square', .16); T.puff(.4, 2600, 500, .09); T.tone(900 * r, 300, .06, 'triangle', .2); },
      ouch() { T.tone(190 * r, 55, .28, 'sawtooth', .22); T.puff(.3, 700, 160, .22); },
      dash() { T.tone(180, 520 * r, .2, 'triangle', .18); T.puff(.5, 380, 1500, .3); }, tired() { T.tone(160, 130, .12, 'triangle', .25); },
      pop() { T.tone(300 * r, 900 * r, .09, 'sine', .36); T.tone(140, 60, .2, 'sine', .4, .03); T.puff(.22, 900, 2400, .14); },
      bump() { T.tone(130 * r, 60, .14, 'sine', .3); T.puff(.22, 700, 240, .12); },
      crack() { T.tone(520 * r, 90, .16, 'square', .16); T.puff(.5, 3200, 600, .16); T.tone(1500 * r, 700, .1, 'triangle', .2); }, block() { T.tone(900 * r, 500, .12, 'triangle', .3); T.tone(1370 * r, 1300, .2, 'sine', .12); },
      zap() { for (let i = 0; i < 6; i++) T.tone(1600 * Math.random() + 300, 120, .1, 'sawtooth', .13, i * .05); T.puff(.3, 5000, 900, .35); }, toxin() { for (let i = 0; i < 5; i++) T.tone(120 + i * 40, 320 + i * 60, .14, 'sine', .22, i * .06); T.puff(.35, 300, 1100, .6); },
      love() { chime([660 * r, 990 * r], .08, .3, 'sine', .16, 1.33); }, part() { chime([523, 659, 784, 1047, 1319], .08, .6); }, place() { T.tone(300 * r, 560 * r, .1, 'triangle', .32); T.puff(.16, 900, 1800, .05); }, remove() { T.tone(480 * r, 200, .12, 'triangle', .28); }, no() { T.tone(170, 140, .16, 'square', .12); },
      zone() { chime([294, 440, 587, 880], .16, 1.2, 'sine', .17, 1.01); }, tend() { T.tone(980 * r, 1240 * r, .18, 'sine', .09); }, swallow() { T.tone(380 * r, 90, .3, 'sine', .45); T.tone(120, 210 * r, .16, 'sine', .4, .24); T.puff(.2, 500, 150, .25); }, born() { chime([660, 880, 1175], .1, .24, 'sine', .18, 1.1); },
      horn() { [147, 147, 196].forEach((f, i) => { T.tone(f, f * .98, i === 2 ? .8 : .28, 'sawtooth', .15, i * .3); T.tone(f * 1.5, f * 1.49, i === 2 ? .8 : .28, 'triangle', .12, i * .3); }); }, gift() { chime([523, 659, 880], .12, .5, 'sine', .2); },
      growl() { T.tone(95 * r, 62, .6, 'sawtooth', .2); T.tone(143 * r, 88, .5, 'sawtooth', .1, .04); T.puff(.18, 240, 120, .6); },
      surge() { T.tone(48, 150, 1.5, 'sine', .5); T.tone(96, 300, 1.4, 'triangle', .16); T.puff(.45, 160, 1300, 1.5, 0, 'lowpass'); chime([196, 294, 392, 587], .3, 1.6, 'sine', .15, 1.004); T.puff(.3, 1400, 220, 2, 1.4, 'lowpass'); },
      discover() { chime([523, 784], .11, .5, 'sine', .2); }, grow() { chime([392, 494, 587, 784, 988], .09, .9, 'triangle', .22, 1.01); T.puff(.2, 300, 3000, .7); }, dead() { chime([330, 262, 196, 131], .18, .9, 'triangle', .26, .94); }, click() { T.tone(620, 820, .06, 'sine', .18); },
      wave() { T.puff(.5, 240, 1500, 2.2, 0, 'lowpass'); T.puff(.34, 1500, 260, 2.6, 1.6, 'lowpass'); }, call() { chime([294, 440, 587, 740, 880], .22, 1.8, 'sine', .2, 1.004); },
    })[n]?.(); this.pan = 0; this.lv = this.pitch = 1;
  }
}
