// Renders the shore music without a sound card, to see how it builds and that it never clips. Give a file name to keep the recording
import { open } from './shot.mjs'; import fs from 'fs'; const { b, p } = await open(400, 300); await p.evaluate(() => __game.stop());
const r = await p.evaluate(async () => {
  const { Sound } = await import('./js/audio.js'), { Score, SHORE_MUSIC } = await import('./js/score.js'), R = 32000, secs = 58, a = new OfflineAudioContext(2, secs * R, R), s = new Sound(); s.offline = true; s.mood({ theme: 'shore' }); s.build(a); s.sea.g.gain.value = 0;
  const q = new Score(s, 1, SHORE_MUSIC); await q.ready; await q.prepare(); q.between(-1, secs); const d = (await a.startRendering()).getChannelData(0), lv = []; let pk = 0, bad = 0; for (const v of d) { if (!isFinite(v)) bad++; pk = Math.max(pk, Math.abs(v)); } for (let i = 0; i < secs; i++) { let e = 0; for (let j = 0; j < R; j++) e += d[i * R + j] ** 2; lv.push(Math.round(1000 * Math.sqrt(e / R))); }
  return { notes: SHORE_MUSIC.length, files: q.bank.size, pk, bad, lv: lv.join(' '), wav: Array.from(d, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)) };
}); const { wav, ...out } = r; console.log(out);
if (process.argv[2]) { const h = Buffer.alloc(44), n = wav.length * 2; h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(32000, 24); h.writeUInt32LE(64000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40); fs.writeFileSync(process.argv[2], Buffer.concat([h, Buffer.from(Int16Array.from(wav).buffer)])); }
process.exit();
