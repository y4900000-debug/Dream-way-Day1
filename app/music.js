// Музыка: тихая фоновая петля (calm) и лёгкий deep house на вилле (deep). Обе без шва.
// Начинается с первого касания (раньше телефон не разрешает), выбор игрока запоминается.
// mode('calm' | 'deep' | 'off') — что должно играть сейчас; переходы плавные.
const KEY = 'dreamway-music';
const TR = { calm: { src: 'assets/audio/calm.mp3', pad: .5, len: 99.3103, level: .2 }, deep: { src: 'assets/audio/deep.mp3', pad: .025, len: 64, level: .34 }, deep2: { src: 'assets/audio/deep2.mp3', pad: .025, len: 62.9508, level: .34 }, deep3: { src: 'assets/audio/deep3.mp3', pad: .025, len: 65.0847, level: .34 }, day2: { src: 'assets/audio/day2.mp3', pad: .025, len: 96, level: .22 } };
let ctx, on = true, want = 'calm', unlocked = false;
const tracks = {};
let vox = true;   // голоса персонажей и звуки (динь, замок); музыка — отдельно
try { const v = localStorage.getItem(KEY); on = v !== 'off' && v !== 'voice'; vox = v !== 'off'; } catch {}
export const musicOn = () => on;
export const soundState = () => on ? 0 : vox ? 1 : 2;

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
// кнопка звука по кругу: всё включено → только голоса → тишина → всё включено
export function toggle() { if (on) on = false; else if (vox) vox = false; else on = vox = true; if (!vox) stopVoice();
  try { localStorage.setItem(KEY, on ? 'on' : vox ? 'voice' : 'off'); } catch {} if (on || vox) ctx?.resume(); sync(); return soundState(); }
for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => { if (!unlocked) { unlocked = true; try { audio(); } catch { return; } } if (ctx?.state === 'suspended' && on) ctx.resume(); sync(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); fade(); } });

// Голоса машин (дом, робот): встроенный голос телефона, если он есть. Без него — только текст.
let ru = null;
const pick = () => { try { const v = speechSynthesis.getVoices(); ru = v.find(x => /^ru/i.test(x.lang) && /female|жен|milena|alena|google/i.test(x.name)) || v.find(x => /^ru/i.test(x.lang)) || null; } catch {} };
try { pick(); speechSynthesis.onvoiceschanged = pick; } catch {}
export function voice(text, o = {}) {
  if (!vox || !text || typeof speechSynthesis === 'undefined') return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; if (ru) u.voice = ru; u.rate = o.rate || .98; u.pitch = o.pitch || 1; u.volume = .9; speechSynthesis.speak(u); } catch {}
}
export function hush() { try { speechSynthesis.cancel(); } catch {} stopVoice(); }

// озвучка ElevenLabs: готовые файлы assets/voice/<ключ>.mp3, список — в manifest.json
let VM = null, vsrc = null, vgain = null, vtok = 0; const vbuf = {};
fetch('assets/voice/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).then(m => VM = m).catch(() => VM = {});
export const hasVoice = k => !!(VM && VM[k]);
function vurl(k) { return `assets/voice/${encodeURIComponent(k)}.mp3?v=${VM[k]}`; }
async function vload(k) { if (!vbuf[k]) vbuf[k] = fetch(vurl(k)).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => audio().decodeAudioData(b, ok, no))).catch(e => { delete vbuf[k]; throw e; }); return vbuf[k]; }
export function preVoice(k) { if (vox && unlocked && hasVoice(k)) vload(k).catch(() => {}); }
function duck(d) { if (!ctx) return; const now = ctx.currentTime; for (const k in tracks) { const g = tracks[k].gain; if (!g) continue; const v = level(k) * (d ? .35 : 1); g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(v, now + .35); } }
export function stopVoice() { vtok++; try { vsrc?.stop(); } catch {} vsrc = null; duck(false); }
// играет реплику; возвращает длительность в секундах (или 0, если файла нет)
export async function say(k) {
  if (!vox || !unlocked || !hasVoice(k)) return 0; stopVoice(); const me = vtok;
  try { const b = await vload(k); if (me !== vtok) return 0; const c = audio(); if (c.state === 'suspended') await Promise.race([c.resume(), new Promise(r => setTimeout(r, 800))]);   // не ждём вечно, если звук ещё не разрешён
    if (!vgain) { vgain = c.createGain(); vgain.gain.value = 1; vgain.connect(c.destination); }
    const s0 = c.createBufferSource(); s0.buffer = b; s0.connect(vgain); s0.onended = () => { if (vsrc === s0) { vsrc = null; duck(false); } }; s0.start(); vsrc = s0; duck(true); return b.duration;
  } catch { return 0; }
}

// звук уведомления: «динь-динь», тихий колокольчик (только когда звук включён)
export function ding(soft) {
  if (!vox || !unlocked) return; try { const c = audio(); if (c.state === 'suspended') c.resume(); const t = c.currentTime + .02, g0 = soft ? .07 : .12;
    for (const [dt, f] of [[0, 1318.5], [.16, 1760]]) { for (const [h, k] of [[1, 1], [2.76, .18], [5.4, .06]]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * h; g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(g0 * k, t + dt + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dt + (h === 1 ? .9 : .35)); o.connect(g); g.connect(c.destination); o.start(t + dt); o.stop(t + dt + 1); } } } catch {}
}

// щелчок замка: короткий металлический «клац-клац»
export function clack() {
  if (!vox || !unlocked) return; try { const c = audio(), t = c.currentTime + .02;
    for (const [dt, f, g0] of [[0, 2400, .22], [.09, 1500, .3]]) { const n = Math.floor(c.sampleRate * .06), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 7));
      const sN = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); sN.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6; g.gain.value = g0; sN.connect(bp); bp.connect(g); g.connect(c.destination); sN.start(t + dt); } } catch {}
}
