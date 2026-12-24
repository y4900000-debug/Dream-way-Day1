// Музыка: тихая фоновая петля (calm) и лёгкий deep house на вилле (deep). Обе без шва.
// Начинается с первого касания (раньше телефон не разрешает), выбор игрока запоминается.
// mode('calm' | 'deep' | 'off') — что должно играть сейчас; переходы плавные.
const KEY = 'dreamway-music';
const TR = { calm: { src: 'assets/audio/calm.mp3', pad: .5, len: 99.3103, level: .2 }, deep: { src: 'assets/audio/deep.mp3', pad: .025, len: 64, level: .34 }, deep2: { src: 'assets/audio/deep2.mp3', pad: .025, len: 62.9508, level: .34 }, deep3: { src: 'assets/audio/deep3.mp3', pad: .025, len: 65.0847, level: .34 }, day2: { src: 'assets/audio/day2.mp3', pad: .025, len: 96, level: .22 } };
let ctx, on = true, want = 'calm', unlocked = false;
const tracks = {};
try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
export const musicOn = () => on;

function audio() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); } return ctx; }
async function load(k) {
  if (tracks[k]) return tracks[k];
  const t = tracks[k] = { gain: null, src: null, ready: null };
  t.ready = (async () => {
    const c = audio(), T = TR[k]; t.gain = c.createGain(); t.gain.gain.value = 0; t.gain.connect(c.destination);
    const b = await fetch(T.src).then(r => r.arrayBuffer()), a = await new Promise((ok, no) => c.decodeAudioData(b, ok, no));
    const s = c.createBufferSource(); s.buffer = a; s.loop = true; s.loopStart = T.pad; s.loopEnd = T.pad + T.len; s.connect(t.gain); s.start(0, T.pad); t.src = s;
  })().catch(e => { delete tracks[k]; console.warn('музыка не запустилась', e); });
  await t.ready; return tracks[k];
}
function level(k) { return on && !document.hidden && want === k ? TR[k].level : 0; }
function fade() {
  if (!ctx) return; const now = ctx.currentTime;
  for (const k in tracks) { const g = tracks[k].gain; if (!g) continue; const v = level(k); g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(v, now + (v ? (k.startsWith('deep') ? 1.2 : 3) : (want === 'off' ? 1.2 : .9))); }
}
async function sync() { if (!unlocked || !on) return fade(); if (want !== 'off') await load(want); fade(); }
export function mode(m) { if (m === want) return; want = m; sync(); }
export function toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} if (on) ctx?.resume(); sync(); return on; }
for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => { if (!unlocked) { unlocked = true; try { audio(); } catch { return; } } if (ctx?.state === 'suspended' && on) ctx.resume(); sync(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); fade(); } });

// Голоса машин (дом, робот): встроенный голос телефона, если он есть. Без него — только текст.
let ru = null;
const pick = () => { try { const v = speechSynthesis.getVoices(); ru = v.find(x => /^ru/i.test(x.lang) && /female|жен|milena|alena|google/i.test(x.name)) || v.find(x => /^ru/i.test(x.lang)) || null; } catch {} };
try { pick(); speechSynthesis.onvoiceschanged = pick; } catch {}
export function voice(text, o = {}) {
  if (!on || !text || typeof speechSynthesis === 'undefined') return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; if (ru) u.voice = ru; u.rate = o.rate || .98; u.pitch = o.pitch || 1; u.volume = .9; speechSynthesis.speak(u); } catch {}
}
export function hush() { try { speechSynthesis.cancel(); } catch {} }

// звук уведомления: «динь-динь», тихий колокольчик (только когда звук включён)
export function ding(soft) {
  if (!on || !unlocked) return; try { const c = audio(); if (c.state === 'suspended') c.resume(); const t = c.currentTime + .02, g0 = soft ? .07 : .12;
    for (const [dt, f] of [[0, 1318.5], [.16, 1760]]) { for (const [h, k] of [[1, 1], [2.76, .18], [5.4, .06]]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * h; g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(g0 * k, t + dt + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dt + (h === 1 ? .9 : .35)); o.connect(g); g.connect(c.destination); o.start(t + dt); o.stop(t + dt + 1); } } } catch {}
}

// щелчок замка: короткий металлический «клац-клац»
export function clack() {
  if (!on || !unlocked) return; try { const c = audio(), t = c.currentTime + .02;
    for (const [dt, f, g0] of [[0, 2400, .22], [.09, 1500, .3]]) { const n = Math.floor(c.sampleRate * .06), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 7));
      const sN = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); sN.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6; g.gain.value = g0; sN.connect(bp); bp.connect(g); g.connect(c.destination); sN.start(t + dt); } } catch {}
}
