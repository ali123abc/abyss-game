// What you see and hear on screen around a goliath: its health, how much of the pack holds on, and when to let go.
import { GOLIATH } from './goliath.js';

const $ = s => document.querySelector(s); let box, bar, text;
function build() { box = document.createElement('div'); box.className = 'goliath'; box.setAttribute('role', 'status'); bar = document.createElement('i'); const b = document.createElement('div'); b.append(bar); text = document.createElement('span'); box.append(b, text); $('#marks').append(box); }

export function drawGoliath(game, world, playing) {
  if (!box) build(); const q = playing ? game.goliathNear() : null; box.style.opacity = q ? 1 : 0; if (!q) return;
  const p = world.toScreen(q.c.x, q.c.y + q.c.r * .5), clampTo = (v, a, b) => Math.max(a, Math.min(b, v)); box.style.transform = `translate(${clampTo(p.x, 130, innerWidth - 130)}px,${clampTo(p.y, 210, innerHeight - 90)}px) translate(-50%,-50%)`;
  bar.style.transform = `scaleX(${q.health})`; box.classList.toggle('danger', !!q.warn); box.classList.toggle('pinned', q.on >= q.need);
  const say = q.warn ? `${q.warn.kind === 'shake' ? 'It is about to shake!' : 'It is about to sweep!'}${q.warn.yours && q.holding ? ' Let go!' : ''}` : q.worn && !q.holding && q.pack >= q.need ? 'Worn out! Go back in' : q.fight ? `${q.on} of ${q.need} holding on` : `Your pack: ${q.pack} of ${q.need}`; if (text.textContent !== say) text.textContent = say;
}

/** What the music should know: how near a goliath is, whether you are fighting it, and how much of the pack holds on. */
export function goliathMood(game, playing) { const q = playing ? game.goliathNear() : null; return { loom: q ? q.near : 0, goliath: !!q?.fight, pack: q ? Math.min(1, q.on / q.need) : 0 }; }

/** Messages and sounds for everything goliath.js reports. */
export function goliathEvents({ sound, toast, save, stir, game, touch }) {
  const rally = touch ? 'tap Rally mates' : 'press R';
  return {
    goliath(first) { sound.play('horn'); save(); toast(first ? 'Something enormous is out there' : 'Another goliath has come', first ? `A goliath. It is on your map. It takes a pack of ${GOLIATH.pack} to bring one down, so ${rally} at home first.` : `It is on your map. Bring a pack of ${GOLIATH.pack}.`); },
    goliathhold() { sound.play('bite', { near: .8, size: 1 }); stir(.4); const R = game().run; if (!R.goliathTip && game().goliathPack().length >= GOLIATH.pack) { R.goliathTip = true; toast('Hold on, your pack is coming', 'When it shudders, dash away. Your mates let go when you do.', 'now'); } },
    goliathpack(n) { if (n < GOLIATH.pack) { sound.play('no'); toast('Too big for you alone', n > 1 ? `You are ${n}, and it takes ${GOLIATH.pack}. Come back with more of your family.` : `It takes a pack of ${GOLIATH.pack}. At home, ${rally} so your mates follow you.`, 'now'); } },
    goliathpinned() { sound.play('horn'); stir(.6); }, goliathloose() { sound.play('tend'); }, goliathbite(k) { stir(.2); if (k.player || Math.random() < .3) sound.play('bite', { near: .45, size: 1.6 }); },
    goliathwarn() { sound.play('growl', { near: 1, size: 3 }); },
    goliathstrike({ hits, you }) { sound.play('crack'); if (hits) stir(.5); if (!you && game().goliathPack().length >= GOLIATH.pack) toast('It missed you!', 'It is worn out. Go back in now.', 'now'); },
    goliathcalm() { sound.play('tend'); },
    goliathdown({ g, first }) { sound.play('grow'); save(); toast('You brought down a goliath!', first ? `+${g} DNA, and a feast for the whole family. Another will come in time.` : `+${g} DNA, and a feast for the whole family.`, 'now'); },
  };
}
