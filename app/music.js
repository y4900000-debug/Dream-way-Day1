// Тихая фоновая музыка: одна петля без шва. Начинается с первого касания (раньше телефон не разрешает), выбор игрока запоминается.
const KEY = 'dreamway-music', LEVEL = .2, PAD = .5, LEN = 99.3103;
let ctx, gain, on = true, started = false;
try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
export const musicOn = () => on;
async function start() {
  if (started || !on) return; started = true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); ctx.resume();
    const b = await fetch('assets/audio/calm.mp3').then(r => r.arrayBuffer()), a = await new Promise((ok, no) => ctx.decodeAudioData(b, ok, no));
    const s = ctx.createBufferSource(); s.buffer = a; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LEN; s.connect(gain); s.start(0, PAD); fade();
  } catch (e) { started = false; console.warn('музыка не запустилась', e); }
}
function fade() { if (!gain) return; const t = ctx.currentTime, v = on && !document.hidden ? LEVEL : 0; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(v, t + (v ? 3 : .4)); }
export function toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} on && !started ? start() : fade(); if (on) ctx?.resume(); return on; }
for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => { start(); if (ctx?.state === 'suspended' && on) ctx.resume(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); fade(); } });
