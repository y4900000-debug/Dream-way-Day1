import { BOT, CHANNEL, LANG, CPS, PAUSE, FULL } from './config.js?v=eae9e000';
import { START, go, clock, pathTo } from './engine.js?v=eae9e000';
import { make, img, num, ICON, STYLES, stagePic, tourPic, LK, npc } from './screens.js?v=eae9e000';
import * as VF from './villafx.js?v=eae9e000';
import { alive, mouth, snap, scene, unscene, snapScene } from './puppet.js?v=eae9e000';
import { toggle, musicOn, mode as music, voice, hush, ding, clack, say as speak2, hasVoice, preVoice, soundState } from './music.js?v=eae9e000';
import { initCoast } from './coast.js?v=eae9e000';
import * as FX from './fx.js?v=eae9e000';
import { initDay3 } from './day3.js?v=eae9e000';

const $ = s => document.querySelector(s), stage = $('#stage');
const VER = 'eae9e000'; const load = u => fetch(u + '?v=' + VER).then(r => { if (!r.ok) throw Error(u); return r.json(); });
const q = new URLSearchParams(location.search), KEY = FULL ? 'oasis2050-full-v1' : 'dreamway-oasis-v4';
if (FULL) for (const k of ['s', 'money', 'coast', 'new', 'speed']) q.delete(k);   // официальная версия: без режимов проверки
const [story, text, U] = await Promise.all([load('scenario/day1.json'), load(`locales/${LANG}.json`), load(`locales/ui.${LANG}.json`)]);
const V = make(U, k => sub(text[k] || ''));
let user = { name: U.demoName, photo: img('avatar'), id: '' }, st = START(), id = story.start, hist = [], H = 1688, busy = false, token = 0, typing = null;
const speed = +q.get('speed') || 1;
const wait = ms => new Promise(r => setTimeout(r, ms / speed));

FX.init({ stage, wait, speed: () => speed, img, haptic, alive: my => my === token });
try { localStorage.removeItem('dreamway-day1'); } catch {}

// ---------- размеры: макет 780 точек в ширину, высота подстраивается под телефон ----------
let d3 = null;   // день третий, см. day3.js
const tgApp = () => window.Telegram?.WebApp;
function fit() {
  const tg = tgApp(), w = innerWidth, h = innerHeight, full = tg?.isFullscreen, top = full ? (tg.safeAreaInset?.top || 0) + (tg.contentSafeAreaInset?.top || 0) : 0;
  const k = Math.min(w / 780, (h - top) / (1360 - (top ? 82 : 0))), t = top ? Math.max(0, Math.round(top / k) - 82) : 0;
  const all = Math.round(Math.min(h / k, 1860 + t)); H = all - t;
  stage.style.cssText = `height:${all}px;--t:${t}px;--u:${top ? 82 : 0}px;transform:translate(${(w - 780 * k) / 2}px,${Math.max(0, (h - all * k) / 2)}px) scale(${k})`;
  stage.classList.toggle('short', H < 1500); stage.classList.toggle('full', !!top);
}
function refit() { const h = H; fit(); coast?.refit(); if (d3?.on) return d3.refit(); if (stage.dataset.kind === 'map' && h !== H && stage.classList.contains('done')) { last = null; show(true); } }

// ---------- текст ----------
const vkey = n => n.kind === 'styles' ? `sty-${st.style}-${rep}` : (text[n.id + '.text'] || '').includes('{style}') ? `${n.id}-${st.style}` : (text[n.id + '.text'] || '').includes('{bath}') ? `${n.id}~${st.bath || 4}~${st.living || 'pool'}~${st.base || 'cellar'}` : n.id;
function sub(t) { return t.replace(/\{(\w+)\}/g, (_, k) => k === 'name' ? (user.first || user.name) : k === 'style' ? U.styles[st.style][0] : k === 'oasis' ? num(st.oasis) : U.ans?.[k] ? (U.ans[k][st[k]] || Object.values(U.ans[k])[0]) : _); }
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hlre = new RegExp(`(^|[^а-яёa-z])((?:${U.hl.join('|')})[а-яё]*)`, 'gi');
const hl = t => esc(t).replace(hlre, '$1<mark>$2</mark>');
function marks(t) { const r = []; for (const m of t.matchAll(hlre)) if (U.hl.some(h => m[2].startsWith(h))) r.push([m.index + m[1].length, m.index + m[0].length]); return r; }
const DMCRE = /(?:\d[\d ]*)?DMC/y;
// везде, где написано DMC, рядом стоит монета
const coinIn = h => h.replace(/(\d[\d ]*)?(<mark>)?DMC(<\/mark>)?/g, '<span class="nb">$1<mark>DMC</mark><img class="coin ci" src="' + img('coin') + '" alt=""></span>');
function coins(root) { if (!root || root.nodeType !== 1 && root.nodeType !== 3) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = root.nodeType === 3 ? [root] : []; while (w.nextNode()) L.push(w.currentNode);
  for (const x of L) { if (!x.nodeValue.includes('DMC') || !x.parentElement || x.parentElement.closest('.say,.said,.sum,.ac,.co-pr,.co-acc,.nb,input,textarea,script,style')) continue; const s = document.createElement('span'); s.className = 'nbx'; s.innerHTML = coinIn(esc(x.nodeValue)); x.replaceWith(s); } }
new MutationObserver(l => { for (const m of l) for (const x of m.addedNodes) if (x.textContent?.includes('DMC')) coins(x); }).observe(stage, { childList: true, subtree: true });
function draw(el, t, n, mk) {   // показано n знаков, остаток невидим: строки не прыгают
  const part = (a, b) => { let o = '', p = a; for (const [x, y] of mk) { const s = Math.max(x, a), e = Math.min(y, b); if (s < e) { o += esc(t.slice(p, s)) + '<mark>' + esc(t.slice(s, e)) + '</mark>'; p = e; } } return coinIn(o + esc(t.slice(p, b))); };
  el.innerHTML = part(0, n) + '<i class="car0"></i><span class="hid">' + part(n, t.length) + '</span>';
}
// голос и печать идут вместе: если у реплики есть запись, скорость печати подгоняется под её длину
let vpend = null;
const fnv = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return 'x' + h.toString(16).padStart(8, '0'); };
const vfor = t => { if (!t) return null; const k = fnv(t); return hasVoice(k) ? speak2(k) : null; };
function type(el, t, instant, vp) {
  if (!vp && vpend) { vp = vpend; } vpend = null; if (speed > 2) vp = null;   // ускоренная проверка игры — без подгонки под голос
  if (vp && !instant && el && t) return Promise.race([Promise.resolve(vp), new Promise(r => setTimeout(() => r(0), 2500))]).then(d => type0(el, t, instant, d || 0));   // голос не успел загрузиться — печатаем в обычном темпе, игра не встаёт
  return type0(el, t, instant, 0);
}
function type0(el, t, instant, dur) {
  if (el && el.closest('.mid.rew')) instant = true;   // «Задание выполнено» — сразу целиком, без печати
  return new Promise(res => {
    if (!el) return res();
    el._stop?.();   // новая реплика в том же месте останавливает прежнюю
    el.style.fontSize = t && t.length > 205 ? '.82em' : t && t.length > 168 ? '.9em' : '';   // длинная реплика целиком влезает в окно, без обрезки
    const mk = marks(t); let n = 0, due = performance.now(), raf;
    el.classList.remove('full');
    // высота блока — как у готового текста: строки не переносятся по-другому и экран не дёргается
    draw(el, t, t.length, mk); el.style.height = ''; const h0 = el.getBoundingClientRect().height / (stage.getBoundingClientRect().width / 780 || 1);
    const end = () => { cancelAnimationFrame(raf); el._stop = null; if (typing === end) typing = null; mouth(''); draw(el, t, t.length, mk); el.style.height = ''; el.classList.add('full'); res(); };
    el._stop = () => { cancelAnimationFrame(raf); el._stop = null; if (typing === end) typing = null; res(); };
    if (instant || !t) return end();
    // под голос: считаем, сколько заняла бы обычная печать, и растягиваем или сжимаем её до длины записи
    let k = 1 / speed; if (dur > .3) { let tot = 0; for (let i = 0; i < t.length; i++) tot += 1000 / CPS + (/\s/.test(t[i + 1] || '') ? PAUSE[t[i]] || 0 : 0); k = Math.max(.25, Math.min(5, (dur * 1000 - 150) / tot)); }
    typing = end; if (h0) el.style.height = h0 + 'px'; draw(el, t, 0, mk); due += dur > .3 ? 60 : 250 / speed;
    const tick = now => {
      let moved = false;
      while (now >= due && n < t.length) { let c = t[n++]; DMCRE.lastIndex = n - 1; const mm = DMCRE.exec(t); if (mm) { n = DMCRE.lastIndex; c = 'C'; } moved = true; due += (1000 / CPS + (/\s/.test(t[n] || '') ? PAUSE[c] || 0 : 0)) * k; }
      if (n >= t.length) return end();
      if (moved) { draw(el, t, n, mk); mouth(due - now > 1000 / CPS * k * 2 ? '' : t[n - 1]); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}
const speak = n => { const t = n.wk || sub(text[n.id + '.text'] || ''); return t === '-' ? '' : t; };

// ---------- шапка и счета ----------
const shown = { oasis: 0, me: 0 };
const NOHEAD = new Set(['boarding', 'flight', 'phone', 'girl', 'endcard', 'dawn', 'floors', 'door', 'pad2']);
function head(n) {
  const h = $('#head'), on = !NOHEAD.has(n.kind) && !(n.kind === 'holo' && n.art.startsWith('girl'));
  if (!h.firstChild) h.innerHTML = `<div class="pl"><img alt=""><div><small>${U.status}</small><b></b></div></div><div class="ac" data-ac="oasis"><img src="${img('oasis')}" alt=""><b></b><img class="coin" src="${img('coin')}" alt=""><em>${U.dmc}</em></div><div class="ac" data-ac="me"><img src="${img('i-wallet')}" alt=""><b></b><img class="coin" src="${img('coin')}" alt=""><em>${U.dmc}</em></div>`;
  { const sm = h.querySelector('.pl small'); if (sm) sm.textContent = n.scene >= 21 || n.scene === 9 && /^9\.1[34]/.test(n.id) ? U.status : U.status0; }
  h.querySelector('.pl img').src = user.photo; h.querySelector('.pl b').textContent = '@' + user.name;
  h.className = on ? 'on' : n.id === '0.5' ? 'credit' : '';
  // на «Золотом береге» виден только личный счёт
  // стройка идёт для Оазиса: виден только счёт Оазиса; на «Золотом береге» при осмотре виллы денег нет совсем; вечером на вилле — личный счёт
  const g25 = n.scene === 25 && (['build', 'reply'].includes(n.kind) || n.kind === 'cab' && (n.art || '').endsWith('@villa'));
  h.classList.toggle('nomoney', g25);
  h.classList.toggle('oasisonly', !g25 && (['plots', 'site', 'ship', 'build'].includes(n.kind) || [22, 23, 24].includes(n.scene)));
  h.classList.toggle('solo', !g25 && ['villa', 'key', 'gear'].includes(n.kind));
  stage.classList.toggle('nohead', !on);
}
function money(k, v, anim) {
  const box = $(`[data-ac=${k}]`), el = box.querySelector('b'), from = shown[k]; shown[k] = v;
  if (!anim || from === v) { el.textContent = num(v); return Promise.resolve(); }
  const d = v - from, fx = document.createElement('span'); fx.className = 'fx ' + (d > 0 ? 'up' : 'dn'); fx.textContent = (d > 0 ? '+' : '−') + num(Math.abs(d));
  box.append(fx); box.classList.add('hit'); haptic(d > 0 ? 'success' : 'light');
  const T = 1100 / speed, t0 = performance.now();
  return new Promise(res => { (function f(now) { const p = Math.min(1, Math.max(0, (now - t0) / T)); el.textContent = num(Math.round(from + d * (1 - (1 - p) ** 3))); p < 1 ? requestAnimationFrame(f) : setTimeout(() => { box.classList.remove('hit'); fx.remove(); res(); }, 380 / speed); })(t0); });
}

// ---------- вкладки внизу ----------
const ORDER = ['deals', 'inventory', 'finance', 'marketing'];
let opened = null;   // какие вкладки уже были открыты: новая вспыхивает
function tabs(n, s) {
  const b = V.bar(n), t = $('#tabs');
  if (b === 'menu') { t.className = 'on menu'; t.innerHTML = U.map.menu.map(([k, x], i) => `<button class="tb ${i ? '' : 'op cur'}" data-menu="${k}">${ICON[k]}${i ? `<u>${ICON.lock}</u>` : ''}<span>${x}</span></button>`).join(''); return; }
  if (b !== null) { t.className = b ? 'on st3' : ''; t.innerHTML = b; return; }
  const cur = { shelf: 'inventory', reward: 'finance' }[n.kind] || 'deals';   // подарок ещё у NPC в руках: вкладка инвентаря не горит
  const open = k => s.tab.includes(k), fresh = ORDER.filter(k => open(k) && opened && !opened.includes(k)); opened = s.tab.slice();
  t.className = 'on'; t.innerHTML = ORDER.map(k => `<button class="tb ${open(k) ? 'op' : ''} ${k === cur && open(k) ? 'cur' : ''}" data-tab="${k}">${ICON[k]}${open(k) ? '' : `<u>${ICON.lock}</u>`}${k === 'inventory' && open(k) && s.item.length ? `<q class="${s.fresh ? 'new' : ''}">${s.item.length}</q>` : ''}<span>${U.tabs[k]}</span></button>`).join('');
  for (const k of fresh) { const e = t.querySelector(`[data-tab=${k}]`); e.classList.add('unlock'); e.insertAdjacentHTML('beforeend', '<b class="burst"></b>'); haptic('success'); }
}

// ---------- плашка над персонажем: выезжает и заезжает обратно ----------
let boardKey = null;
async function boardOut(next) { if (boardKey && boardKey !== next) { $('#board').classList.remove('on'); boardKey = null; await wait(420); } }
function boardIn(b) { const el = $('#board'); if (!b) { if (!boardKey) { el.innerHTML = ''; el.className = ''; } return; } if (boardKey === b.key) return; el.innerHTML = b.html; el.className = b.tap ? 'tap' : ''; boardKey = b.key; void el.offsetWidth; setTimeout(() => boardKey === b.key && el.classList.add('on'), 350 / speed); }

// ---------- персонажи: размер и место как в макете (кадр 780×1688) ----------
const BOX = { monica: [44, 634, 641, 1385], andre: [39, 575, 690, 1226], anna: [56, 568, 655, 1243], mike: [82, 601, 572, 1337], kati: [104, 660, 628, 1065] };
const onsite = n => n.scene === 25 ? 'site' : '';   // у построенной виллы Майк в каске
function setNpc(w, kind) { const e = $('#npc'), k = w ? npc(w, kind) : ''; e.dataset.who = w || ''; if (e.dataset.k === k) return; e.dataset.k = k; e.innerHTML = k ? `<img src="${img(k)}" alt="">${k === 'npc-andre-2' ? '<i class="hglow"></i>' : ''}` : ''; }
function npcBox() { const e = $('#npc'), w = e.dataset.who, b = BOX[w]; if (!b) return; e.style.setProperty('--nx', b[0] + 'px'); e.style.setProperty('--ny', b[1] + (H - 1688) / 2 + 'px'); e.style.setProperty('--nw', b[2] + 'px'); e.style.setProperty('--nh', b[3] + 'px'); }

// ---------- показ экрана ----------
// листалка реплик: сколько реплик игрок уже прочитал в этом кабинете и сколько ещё впереди по его пути (ответвления не считаются)
// одна встреча с персонажем = все его реплики в этой сцене (реплики и подарки), экраны инвентаря и наград между ними счёт не прерывают;
// итог считается сразу на всю встречу по пути игрока и не меняется от перехода на другой экран
const DLG = new Set(['cab', 'gift']), PASS = new Set(['shelf', 'reward', 'deals']);
const sameCab = (x, n) => x && DLG.has(x.kind) && x.who === n.who && x.scene === n.scene;
const passes = (x, n) => x && PASS.has(x.kind) && x.scene === n.scene;
const trail = [];
function cabCount(n0) { const n = story.nodes[n0.id] || n0; let pos = 1;
  for (let i = trail.length - 2; i >= 0; i--) { const x = story.nodes[trail[i]]; if (sameCab(x, n)) pos++; else if (!passes(x, n)) break; }
  let len = pos, x = n; const seen = new Set([n.id]); for (let k = 0; k < 80; k++) { const to = x.buttons?.[0]?.to, y = story.nodes[to]; if (!y || seen.has(to)) break; seen.add(to); if (sameCab(y, n)) len++; else if (!passes(y, n)) break; x = y; }
  return { pos, len }; }
const ctx = n => { const ids = story.scenes.find(s => s.n === n.scene).nodes, i = ids.indexOf(n.id), cabs = ids.filter(x => story.nodes[x].kind === 'cab' && story.nodes[x].who === n.who);
  const h = story.nodes[hist.at(-1)?.[0]], prevOk = !!h && h.kind === 'cab' && h.who === n.who && h.scene === n.scene;   // ‹ листает реплики только внутри одного кабинета
  return { s: st, H, sub, hl, prevOk, quiet: !speak(n), canBack: hist.length > 0 || !!corridor(n.id), pads: ids.filter(x => story.nodes[x].kind === 'pad2'), ...cabCount(n),
    prev: n.kind === 'phone' ? ids.slice(0, i).filter(x => story.nodes[x].kind === 'phone' && story.nodes[x].art === n.art).slice(-2) : [] }; };
let last = null;   // предыдущий экран: если вид тот же, меняется только текст, без затемнения
const STILL = new Set(['cab', 'launch', 'projectwork', 'projectready', 'folder', 'slots', 'estimating', 'estimate', 'stylepick']);
const CALM = new Set(['boarding', 'flight', 'map', 'lift', 'girl', 'holo', 'endcard', 'dawn', 'scene', 'villa', 'key', 'gear', 'ship', 'build', 'tour', 'plots', 'site', 'reply']);
const bgu = k => k.startsWith('d3/') ? `assets/${k}.webp` : img('bg-' + k);   // адрес фона
const ready = u => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); };
// часы: если игрок не включил их сам, вечером их активирует iМоника
// часы: Майк их подарил; если игрок их активировал, iМоника просто напомнит утром, если нет — просит активировать в инвентаре
// раздел вместо кнопки: на экране 2.6 мигает «Дела», нажатие на вкладку ведёт дальше
const TABGO = { '2.6': 'deals' };
const wakeText = n => TABGO[n.id] ? { ...n, buttons: [] } : n.id !== '9.2' ? n : st.watchon ? { ...n, buttons: n.buttons.slice(0, 1) } : { ...n, wk: U.wake.ask, buttons: [] };
async function show(instant) {
  { const j = trail.lastIndexOf(id); if (j >= 0 && trail.slice(j).every(x => sameCab(story.nodes[x], story.nodes[id]) || passes(story.nodes[x], story.nodes[id]))) trail.length = j; trail.push(id); if (trail.length > 200) trail.splice(0, 100); }
  const prevKind = last?.kind, my = ++token, n = wakeText(story.nodes[id]), c = ctx(n), b = V.board(n, c), same = last && last.who === n.who && (last.kind === n.kind && n.kind === 'cab' || n.kind !== 'cab' && last.kind !== 'cab' && STILL.has(n.kind) && STILL.has(last.kind) || last.kind === 'pad2' && n.kind === 'pad2');   // тот же персонаж: меняется только текст и окно, без затемнения
  LK.d = id[0] === 'd' ? 2 : 1;
  // фон кабинета и персонаж показываются вместе: ждём, пока обе картинки загрузятся (не дольше 2 с)
  { const bk = V.bg(n, st), w0 = n.kind === 'cab' || n.kind === 'gift' && n.who !== 'system' ? n.who : '';
    if (!instant && (bk !== 'none' || w0)) { await Promise.race([Promise.all([bk !== 'none' && ready(bgu(bk)), w0 && ready(img(npc(w0, onsite(n))))]), new Promise(r => setTimeout(r, 2000))]); if (my !== token) return; } }
  if (n.kind === 'plots') plotAt = 2;
  stage.classList.remove('done'); stage.dataset.id = id; stage.dataset.kind = n.kind; stage.dataset.art = n.art || '';
  music(/^d5\.26/.test(n.id) ? ['deep', 'deep2', 'deep3'][st.trk || 0] : n.id === 'd5.27' ? 'off' : n.scene >= 21 || /^9\.1[3-5]$/.test(n.id) ? 'day2' : 'calm'); hush();
  setBg(V.bg(n, st), n); const cab = n.kind === 'cab', npcW = cab || n.kind === 'gift' && n.who !== 'system' ? n.who : n.kind === 'holo' ? n.art.split(':')[1] || '' : n.kind === 'reward' && n.scene === 7 ? 'monica' : '';
  stage.classList.toggle('dim', !cab && !CALM.has(n.kind)); stage.classList.toggle('cabin', cab);
  setNpc(npcW, onsite(n));
  npcBox(); $('#slot').className = cab ? 'on' : '';
  const body = $('#body'); if (!(n.kind === 'phone' && c.prev.at(-1) === last?.id && phoneAdd(body, n, c))) { if (same) still(body, V.body(n, c)); else body.innerHTML = V.body(n, c); body.className = 'k-' + n.kind + (same ? ' still' : ''); }
  if (n.kind === 'holo' && prevKind === 'holo') body.querySelector('.holo2').classList.add('keep', 'go');
  head(n); $('#head .pl')?.classList.toggle('hl', n.art === 'hl-pl'); document.querySelectorAll('#head .ac').forEach(e => e.classList.toggle('hl', n.art === 'hl-ac'));
  if (n.id !== '0.5') { money('oasis', st.oasis); money('me', st.me); } tabs(n, st); boardIn(b); names(); last = n; save(); tgBack(); $('[data-tab=inventory]')?.classList.toggle('glow', n.id === 'd5.19' || n.id === 'd5.20' || /^(5\.(7|8|9[ab]|10)|9\.2)$/.test(n.id) && !st.watchon); for (const [k, v] of Object.entries(TABGO)) $(`[data-tab=${v}]`)?.classList.toggle('glow', n.id === k);
  if (body.querySelector('[data-villa]')) VF.mount(body, k => `assets/d3/${k}.webp`); else VF.stop();   // живая вода на вилле
  for (const x of n.buttons) { const t = story.nodes[x.to]; if (t) preload(t); }
  if (npcW) alive($('#npc img'), npcW); else if (n.who && !['system', 'team'].includes(n.who)) alive(body.querySelector('.talk .face img,.d3tk .face img,.zm .face img'), n.who); mouth('');
  if (!instant) await FX.enter(n, body, st, my); if (my !== token) return;
  if (!instant && ['phone', 'holo'].includes(n.kind)) ding();
  if (!instant && n.id === 'd5.22') { clack(); await new Promise(r => setTimeout(r, 450)); }
  // голос: записанная реплика ElevenLabs; если записи нет — встроенный голос телефона только для дома и робота
  if (!instant) { const vk = vkey(n); if (n.wk) { if (hasVoice('wake-ask')) vpend = speak2('wake-ask'); } else if (hasVoice(vk)) vpend = speak2(vk); else if (U.voice[n.id]) voice(U.voice[n.id], { rate: n.id === 'd5.22' ? .92 : 1.02, pitch: n.id === 'd5.22' ? .9 : 1.15 }); }
  const says = [...body.querySelectorAll('.say')], el = says.at(-1);
  if (n.kind === 'teamchat') await chat(says, speak(n).split(' // '), instant, my);
  else if (n.kind === 'styles') { styleShow(); await type(el, styleLine(), instant); }
  else if (n.kind === 'projectwork' || n.kind === 'estimating') await work(n, body, instant, my);
  else if (n.kind === 'ship') await Promise.all([type(el, speak(n), instant), carry(body, instant, my)]);
  else if (n.kind === 'build') { grow(n, body, instant, my); await type(el, speak(n), instant); if (n.art === 'end' && !instant) await wait(2600); }
  else if (el) await type(el, speak(n), instant);
  if (my !== token) return;
  if (n.id === '0.5') { shown.oasis = 0; money('oasis', 0); $('#head').classList.add('pop'); await wait(300); await money('oasis', 25000, true); if (my !== token) return; await wait(900); $('#head').classList.add('away'); }
  if (n.kind === 'ship') { await type(el, U.shipEnd, instant); if (my !== token) return; }
  if (!instant) await FX.after(n, body, st, my); if (my !== token) return;
  stage.classList.add('done'); busy = false; if (n.id === '6.14' && st.watchon && !st.wm) { st = { ...st, wm: true }; save(); wnote('team'); }
  if (text[n.id + '.b0'] === 'AUTO') press(0);
  if (n.kind === 'map' && !instant) mapFly(n, my);
}
// тот же персонаж и то же окно: картинки, которые уже на экране, остаются на месте — без моргания
function still(body, html) {
  const t = document.createElement('template'); t.innerHTML = html; const old = new Map();
  body.querySelectorAll('img').forEach(i => { const k = i.getAttribute('src'); if (i.complete && !old.has(k)) old.set(k, i); });
  t.content.querySelectorAll('img').forEach(i => { const o = old.get(i.getAttribute('src')); if (!o) return; old.delete(i.getAttribute('src')); o.className = i.className; i.replaceWith(o); });
  body.replaceChildren(t.content);
}
// сообщение на часы поверх любого экрана (день первый, после активации часов)
function wnote(k) {
  const [who, t, b] = U.wmsg[k], e = document.createElement('div'); e.className = 'd3note'; e.innerHTML = `${V.hand(who)}<div class="d3ans acts"><button class="btn alt">${esc(b)}</button></div>`; stage.append(e); void e.offsetWidth; e.classList.add('on'); ding(); haptic('success'); e.querySelector('.w3').classList.add('go');
  setTimeout(() => type(e.querySelector('.say'), t).then(() => e.classList.add('done')), 850 / speed);
  e.addEventListener('click', ev => { ev.stopPropagation(); if (!e.classList.contains('done')) return typing?.(); if (!ev.target.closest('.btn')) return; haptic('tap'); e.classList.remove('on'); setTimeout(() => e.remove(), 260); });
}
// дроны привозят материалы на участок №1
async function carry(body, instant, my) {
  const box = body.querySelector('.shp'), cs = [...body.querySelectorAll('.cell')], pc = body.querySelector('[data-shp]'), D = 1500;
  if (instant) { cs.forEach((c, i) => { c.classList.add('on'); c.querySelector('span').textContent = `${U.mats[i][2]}/${U.mats[i][2]}`; }); pc.textContent = '100%'; box.style.setProperty('--k', 1); return; }
  for (let i = 0; i < 5; i++) { const q = U.mats[i][2]; box.classList.remove('go'); void box.offsetWidth; box.classList.add('go'); await wait(D * .62); if (my !== token) return; cs[i].classList.add('cur'); haptic('light'); box.style.setProperty('--k', (i + 1) / 5);
    for (let k = 1; k <= 8; k++) { await wait(D * .38 / 8); if (my !== token) return; cs[i].querySelector('span').textContent = `${Math.round(q * k / 8)}/${q}`; pc.textContent = Math.round((i + k / 8) * 20) + '%'; } cs[i].classList.add('on'); }
  box.classList.remove('go'); haptic('success');
}
// вилла растёт под дронами: до 72 %, пока игрок в гостях у Кэти, и до конца, когда он вернулся
async function grow(n, body, instant, my) {
  const B = U.build, box = body.querySelector('.bld'), end = n.art === 'end', cs = [...body.querySelectorAll('.cell')], W = [[0, .5], [.35, .8], [.12, .6], [.55, .95], [.7, 1]], live = () => my === token;
  const put = p => { box.style.setProperty('--p', p); body.querySelector('[data-bpc]').textContent = Math.round(p) + '%'; body.querySelector('[data-bba]').style.width = p + '%'; body.querySelector('[data-bst]').textContent = p >= 100 ? B.done : B.st[Math.min(3, p / 25 | 0)];
    cs.forEach((c, i) => { const q = Math.min(1, Math.max(0, (p / 100 - W[i][0]) / (W[i][1] - W[i][0]))); c.querySelector('span').textContent = `${Math.round(U.mats[i][2] * q)}/${U.mats[i][2]}`; c.classList.toggle('cur', q > 0 && q < 1); c.classList.toggle('on', q >= 1); }); if (p >= 100) box.classList.add('rdy'); };
  if (instant) return put(end ? 100 : 72); await tween(end ? 3200 : 26000, x => put(end ? 72 + 28 * x : 72 * x), live); if (live() && end) { haptic('success'); FX.ping(body.querySelector('.pbx3')); }
}
// чат команды: сообщения приходят одно за другим сами
async function chat(els, texts, instant, my) {
  for (const [i, el] of els.entries()) { if (i && !instant) await wait(650); if (my !== token) return; if (!instant) ding(i > 0); const m = el.parentNode; els[i - 1]?.parentNode.classList.remove('now'); m.classList.add('now', 'on'); await type(el, texts[i], instant); if (my !== token) return; }
}
// телефон: экран остаётся на месте, новое сообщение приходит снизу, переписка едет вверх
function phoneAdd(body, n, c) {
  const chatEl = body.querySelector('.chat'); if (!chatEl) return false;
  const t = document.createElement('template'); t.innerHTML = V.body(n, c);
  const msg = t.content.querySelector('.chat').lastElementChild, old = chatEl.lastElementChild;
  old.classList.remove('now'); old.querySelector('.say')?.classList.replace('say', 'said'); old.querySelector('.car0')?.remove(); msg.classList.remove('now');
  chatEl.append(msg); while (chatEl.children.length > 3) chatEl.firstElementChild.remove(); const h = msg.offsetHeight + 18;
  for (const m of chatEl.children) m.animate([{ transform: `translateY(${h}px)` }, { transform: 'none' }], { duration: 480 / speed, easing: 'cubic-bezier(.2,.8,.3,1)' });
  for (const k of ['.pb span', '.trip small']) body.querySelector(k).textContent = t.content.querySelector(k).textContent;
  body.querySelector('.trip .bar i').style.width = t.content.querySelector('.trip .bar i').style.width;
  return true;
}
function names() { document.querySelectorAll('[data-name]').forEach(e => e.textContent = user.name); }
const seen = new Set(); const pre = u => { if (!seen.has(u)) { seen.add(u); new Image().src = u; } };
function preload(n) { if (V.bg(n, st) !== 'none') pre(bgu(V.bg(n, st))); if (n.kind === 'cab') pre(img(npc(n.who, onsite(n), n.id?.[0] === 'd' ? 2 : LK.d))); const d = document.createElement('template'); d.innerHTML = (V.board(n, ctx(n))?.html || '') + V.body(n, ctx(n)); d.content.querySelectorAll('img').forEach(i => pre(i.getAttribute('src'))); if (n.kind === 'gift') { pre(img('hand-reach')); if (n.art !== 'key') pre(img('hand-' + n.art)); } }
// летательные такси: в небе над Клабхаусом и над картой Оазиса
const AIR = `<div class="air3">${['a', 'b', 'c'].map(k => `<i class="${k}"><img src="${img('taxi')}" alt=""></i>`).join('')}</div>`, FLY = `<div class="air3 onmap"><i class="a"><img src="${img('taxi')}" alt=""></i></div>`;
const SLOW = new Set(['girl', 'endcard', 'dawn', 'scene']), CUT = new Set(['lift', 'floors', 'holo', 'club']);
// шторы: сначала закрываются только окна (девушка ещё у окна), потом она уже стоит у спальни
function girlCurtain(b, i) { i.classList.add('win'); const old = [...b.querySelectorAll('img.b-girl1:not(.gcut)')]; old.forEach(e => e.classList.add('keep')); const cut = document.createElement('img'); cut.src = img('bg-girl1cut'); cut.className = 'b-girl1 gcut on'; b.append(cut);
  setTimeout(() => { const f = document.createElement('img'); f.src = bgu('girl2'); f.className = 'b-girl2 gfull'; b.append(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.classList.add('on'); cut.classList.remove('on'); setTimeout(() => { old.forEach(e => e.remove()); cut.remove(); i.remove(); }, 1300 / speed); })); }, 2100 / speed); }
function setBg(k, n) { const b = $('#bg'); if (b.dataset.k === k) return; b.dataset.k = k; if (k !== 'club') b.querySelectorAll('.air3').forEach(e => e.remove()); if (k === 'none') { [...b.children].forEach(i => i.classList.remove('on')); return; } const i = document.createElement('img'); i.src = bgu(k); i.alt = ''; i.className = 'b-' + k; b.classList.toggle('slow', SLOW.has(n.kind)); b.classList.toggle('cut', CUT.has(n.kind) && !(n.art || '').startsWith('girl')); b.append(i); if (k === 'girl2') girlCurtain(b, i); if (k === 'club') b.insertAdjacentHTML('beforeend', AIR); const go = () => { i.classList.add('on'); setTimeout(() => { [...b.children].slice(0, [...b.children].indexOf(i)).forEach(e => { if (!e.classList.contains('keep')) e.remove(); }); }, 2200 / speed); }; i.decode().then(go, go); }

// ---------- живые экраны: проект, смета, стройка ----------
const mmss = s => `${String(s / 60 | 0).padStart(2, 0)}:${String(s % 60 | 0).padStart(2, 0)}`;
function tween(ms, f, live) { return new Promise(res => { const t0 = performance.now(), D = ms / speed; (function g(now) { if (!live()) return res(); const x = Math.min(1, Math.max(0, (now - t0) / D)); f(x); x < 1 ? requestAnimationFrame(g) : res(); })(t0); }); }
async function work(n, body, instant, my, o = {}) {   // o: { live, style, speak, quick } — теми же экранами пользуется день третий
  const live = o.live || (() => my === token), sty = o.style || st.style, sp = k => o.live ? 0 : speak2(k), D = o.quick || 1;
  const box = body.querySelector('.card'), pctEl = box.querySelector('[data-pct]'), tm = box.querySelector('[data-timer]'), chipEl = box.querySelector('.ch .chip'), head = box.querySelector('.ch b'), note = box.querySelector('.note'), cellsEl = [...box.querySelectorAll('.cell')], pic = box.querySelector('.pic'), say = body.querySelector('.talk .say');
  const set = (p, sec) => { pctEl.textContent = Math.round(p) + '%'; if (tm) tm.textContent = mmss(Math.max(0, sec)); };
  const on = k => cellsEl.forEach((c, i) => { c.classList.toggle('on', i < k); c.classList.toggle('cur', i === k); });
  if (instant) { set(100, 0); on(5); return; }
  if (n.kind === 'projectwork') {
    const W = U.work, part = clock.project / 5 / D; let p = 0;
    for (let i = 0; i < 5 && live(); i++) {
      const [h, ch, nt, line0, to] = W[i], line = i === 2 && sty !== 'lagoon' ? U.workAlt2.replace('{style}', U.styles[sty][0]) : line0, from = p; const vp = i && !o.live ? speak2(i === 2 && sty !== 'lagoon' ? 'work-2-' + sty : 'work-' + i) : null; head.textContent = h; chipEl.textContent = ch; note.textContent = nt; pic.dataset.k = i; haptic('light');
      await Promise.all([type(say, line, false, vp), tween(part, x => { p = from + (to - from) * x; set(p, 60 * (1 - (i + x) / 5)); on(i >= 3 ? Math.round((p - 46) / 42 * 5) : 0); }, live)]);
    }
    if (!live()) return; const [h, ch, nt, line] = W[5]; pic.dataset.k = 5; head.textContent = h; chipEl.textContent = ch; chipEl.classList.add('ok'); note.textContent = nt;
    await tween(700, x => set(88 + 12 * x, 0), live); on(5); FX.ping(pic); haptic('success'); await type(say, line);
  } else if (n.kind === 'estimating') {
    const P = U.panel.est; type(say, (o.speak || speak(n)));
    await tween(clock.est / D, x => { set(100 * x, 30 * (1 - x)); on(Math.floor(x * 5 + .001)); }, live); if (!live()) return;
    on(5); chipEl.textContent = P[3]; chipEl.classList.add('ok'); note.textContent = P[4]; FX.ping(pic); haptic('success'); if (typing) typing();
  }
}

// ---------- выбор стиля: листалка, три реплики Андре и полное описание ----------
let rep = 0;
const styleLine = () => U.styles[st.style][5][rep];
function styleShow() {
  const r = $('#body'), i = STYLES.indexOf(st.style), x = U.styles[st.style]; if (!r.querySelector('.stl')) return;
  r.querySelector('.trk').style.transform = `translateX(${-i * 780}px)`; r.querySelectorAll('.sty').forEach((e, j) => e.classList.toggle('on', i === j)); r.querySelectorAll('.dots button').forEach((e, j) => e.classList.toggle('on', i === j));
  const inf = r.querySelector('.sinf'); inf.innerHTML = `<b>${x[0]}</b><em>${x[1]}</em><span>${x[2]}</span>`; inf.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 380 / speed);
  r.querySelector('.rp').textContent = `${rep + 1} / 3`; r.querySelector('[data-rep="-1"]').disabled = rep === 0; r.querySelector('[data-rep="1"]').disabled = rep === 2;
  const read = readSt.has(st.style); r.querySelector('.stl').classList.toggle('read', read); r.querySelector('.stl>.acts').classList.toggle('no', st.style !== 'lagoon');   // выбрать можно только виллу участка №1
}
function style(v) { const i = v[0] === '=' ? +v.slice(1) : (STYLES.indexOf(st.style) + +v + 5) % 5; if (STYLES[i] === st.style) return; st = { ...st, style: STYLES[i] }; rep = 0; save(); haptic('light'); styleShow(); speak2(`sty-${st.style}-${rep}`); type($('#body .talk .say'), styleLine()); pre(img('render-' + STYLES[(i + 1) % 5])); }
async function keepStyle() { const my = ++token; haptic('light'); await type($('#body .talk .say'), sub(U.styleNo)); if (my !== token) return; await wait(1100); if (my === token && stage.dataset.kind === 'styles') style('=' + STYLES.indexOf('lagoon')); }
const readSt = new Set();
function reply(d) { const r = Math.max(0, Math.min(2, rep + d)); if (r === rep) return; rep = r; if (rep === 2) readSt.add(st.style); styleShow(); type($('#body .talk .say'), styleLine(), false, hasVoice(`sty-${st.style}-${rep}`) ? speak2(`sty-${st.style}-${rep}`) : null); }
function openStyle(j) { const f = $('#body .fullst'); if (+j !== STYLES.indexOf(st.style)) return style('=' + j); f.innerHTML = V.fullStyle(st.style); f.hidden = false; f.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 520 / speed, easing: 'cubic-bezier(.16,.9,.3,1)' }); haptic('tap'); }
function closeStyle() { const f = $('#body .fullst'); f.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 360 / speed, easing: 'ease-in' }).finished.then(() => f.hidden = true); }

// ---------- «Золотой берег»: листалка пяти участков ----------
let plotAt = 2;
function plot(v) {
  const r = $('#body'); if (!r.querySelector('.plt.sw')) return;
  const i = v === 'home' ? 2 : Math.max(0, Math.min(4, plotAt + +v)); if (i === plotAt) return; plotAt = i; const P = U.plots.list[i], mid = i === 2;
  r.querySelector('.trk').style.transform = `translateX(${-i * 740}px)`; r.querySelector('[data-pchip]').textContent = P[1];
  r.querySelector('.swb.l').disabled = i === 0; r.querySelector('.swb.r').disabled = i === 4;
  r.querySelector('.acts [data-b="0"]').hidden = !mid; r.querySelector('[data-plot=home]').hidden = mid;
  haptic('light'); type(r.querySelector('.talk2 .say'), mid ? speak(story.nodes[id]) : P[0], false, hasVoice(mid ? id : 'plot-' + i) ? speak2(mid ? id : 'plot-' + i) : null);
}

// ---------- осмотр виллы ----------
let tourAt = 0;
function tour(d) {
  const r = $('#body'), imgs = r.querySelectorAll('.tpic img'); tourAt = (tourAt + d + 4) % 4;
  imgs.forEach((e, j) => e.classList.toggle('on', j === tourAt)); r.querySelector('.tn').textContent = `${tourAt + 1} / 4`; r.querySelector('.tcap').textContent = U.tour.cap[tourAt];
  haptic('light'); type(r.querySelector('.scene-p .say'), st.style === 'lagoon' ? U.tour.text[tourAt] : sub(U.tour.textAlt[tourAt]));
}

async function press(i) {
  if (d3?.on) return;
  const n = story.nodes[id], b = n.buttons[i];
  if (!b) return;
  if (n.kind === 'map') FX.flash(i);
  if (b.to === 'LOCK') return toast(U.toast.lock);
  if (busy || !stage.classList.contains('done')) return;
  if (n.kind === 'styles' && st.style !== 'lagoon') return keepStyle();   // резиденция игрока на участке №1 — «Изумрудная лагуна», остальные четыре строятся в день третий
  if (id === 'd5.15a') { haptic('tap'); return openTab('inventory'); }   // планшет лежит в инвентаре: его достают оттуда
  busy = true; haptic('tap');
  if (id === '7.5' && i === 0 && CHANNEL) openTg('https://t.me/' + CHANNEL);
  let [to, s2] = go(b, st); const my = token;
  if (n.kind === 'club' && st.resume?.[id]) to = st.resume[id];   // в кабинет возвращаемся туда, где вышли
  if (n.kind === 'ship' || n.kind === 'build') haptic('light');
  stage.classList.remove('done');
  if (n.kind === 'map') await wait(520);
  if (n.kind === 'gift') { await FX.gift(n, $('#body'), U); if (n.art !== 'coffee' && n.art !== 'tea') tabs(n, { ...s2, tab: [...new Set([...st.tab, 'inventory'])] }); }   // вкладка вспыхивает, когда предмет уже в руках игрока
  await FX.leave(n, i, $('#body'), U);
  if (n.scene >= 1 && (s2.me !== st.me || s2.oasis !== st.oasis)) { if (n.kind === 'reward') await FX.coins($('#body .rwd .coin'), $('[data-ac=me] .coin')); await Promise.all([money('oasis', s2.oasis, true), money('me', s2.me, true)]); }
  const oneway = b.do.some(e => /^(oasis|me|item|stage)/.test(e)) || b.pause || ['endcard', 'dawn'].includes(n.kind);
  hist.push([id, st]); st = s2; if (oneway) hist = [];
  if (b.pause) { id = to; save(); return pause(); }
  const nx = story.nodes[to]; await boardOut(nx ? V.board(nx, ctx(nx))?.key : null);
  if (to === 'END') return finish();
  if (s2.shopgo) { st = { ...st, shopgo: false }; id = to; save(); fromMenu = true; busy = false; return coast.open({ v: 'shop', plot: 2 }); }   // робот открыл магазин: после покупок вечер продолжается
  if (to === 'D3') { await FX.veil('#000', 500, 900); FX.unveil(); return toDay3(); }
  id = to; if (my === token) show();
}

// перелёт по карте Оазиса: маленькое такси летит от точки к точке за 2 с и само открывает локацию (касание — сразу)
const MFLY = { 'd5.1': [2, 3], 'd5.13': [3, 2], 'd5.18': [2, 3] };
async function mapFly(n, my) {
  const f = MFLY[n.id]; if (!f) return; const dots = [...$('#body').querySelectorAll('.lico img')], A = dots[f[0]], B = dots[f[1]]; if (!A || !B) return;
  const sr = stage.getBoundingClientRect(), k = sr.width / 780, P = el => { const r = el.getBoundingClientRect(); return [(r.left + r.width / 2 - sr.left) / k, (r.top + r.height / 2 - sr.top) / k]; };
  const [x0, y0] = P(A), [x1, y1] = P(B), e = document.createElement('button'); e.className = 'mtaxi'; e.innerHTML = `<img src="${img('taxi')}" alt="">`; e.style.left = x0 + 'px'; e.style.top = y0 + 'px';
  e.style.setProperty('--r', (x1 < x0 ? -1 : 1)); $('#body').append(e); let gone = false;
  const enter = () => { if (gone || my !== token) return; gone = true; if (typing) typing(); stage.classList.add('done'); busy = false; press(f[1]); };
  e.onclick = ev => { ev.stopPropagation(); enter(); };
  await wait(500); if (my !== token) return; haptic('light');
  await e.animate([{ transform: 'translate(-50%,-50%) scale(.6)' }, { transform: `translate(calc(-50% + ${(x1 - x0) / 2}px), calc(-50% + ${(y1 - y0) / 2 - 60}px)) scale(1)`, offset: .5 }, { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-50% + ${y1 - y0}px)) scale(.7)` }], { duration: 2000 / speed, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
  enter();
}
// «Назад» у Андре, Анны и Майка выводит в коридор Клабхауса; дело при этом не сбрасывается: дверь вернёт туда, где вы остановились
const CORK = new Set(['cab', 'gift', 'deals', 'styles', 'stylepick', 'launch', 'projectwork', 'projectready', 'folder', 'slots', 'estimating', 'estimate', 'ship', 'plots', 'build']);
function corridor(at) {
  const n = story.nodes[at]; if (!n || !CORK.has(n.kind) || n.scene < 2) return null;
  for (let i = story.order.indexOf(at) - 1, k = 0; i >= 0 && k < 60; i--, k++) { const m = story.nodes[story.order[i]]; if (m.kind === 'map' || m.kind === 'lift' || m.kind === 'endcard') return null; if (m.kind === 'club') return m.art === 'lift' ? null : m.id; }
  return null;
}
// реплика без кнопок: выход в коридор, на полке — дальше по истории
const exitAt = n => !!n && (V.exitOnly(n) || n.kind === 'shelf');
function prevMsg() { if (busy && !typing || !hist.length) return; const [p] = hist.at(-1), h = story.nodes[p], n = story.nodes[id]; if (!h || h.kind !== 'cab' || h.who !== n.who) return; token++; typing = null; busy = true; [id, st] = hist.pop(); show(true); }
async function back() {
  if (d3?.over) { d3.back(); return tgBack(); }
  if (coast.isOpen()) { coast.back(); return tgBack(); }
  if ($('#over .cardv')) return closeCard();
  if ($('#over').classList.contains('on')) return closeOver();
  if (d3?.on) { d3.back(); return tgBack(); }
  if (exitAt(story.nodes[id])) { if (typing) typing(); if (!busy) { stage.classList.add('done'); press(0); } return; }
  const cor = corridor(id);
  if (cor && !(busy && !typing)) { token++; typing = null; busy = true; st = { ...st, resume: { ...(st.resume || {}), [cor]: id } }; hist = []; id = cor; last = null; closeOver(); await boardOut(null); show(true); save(); return tgBack(); }
  if (!hist.length || busy && !typing) return; token++; typing = null; busy = true; [id, st] = hist.pop(); last = null; await boardOut(V.board(story.nodes[id], ctx(story.nodes[id]))?.key); show(true);
}
function finish() {
  id = 'END'; save(); token++; music('off'); FX.unveil(); const E = U.end; $('#tabs').className = ''; $('#head').className = ''; $('#board').innerHTML = ''; setNpc(''); setBg('island', { kind: 'endcard' }); stage.dataset.kind = 'end'; stage.dataset.id = 'END';
  $('#body').className = 'k-end'; $('#body').innerHTML = `<div class="endc fin"><div class="brand"><small>DREAMWAY</small><b>OASIS 2050</b></div><h1>${E[0]}</h1><i class="ln"></i><p>${E[1]}</p><div class="fsum"><div><b>${st.item.length}</b><span>${U.shelf.cap}</span></div><div><b>${num(st.me)}</b><span>${U.fin.me}</span></div><div><b>${num(st.oasis)}</b><span>${U.fin.oasis}</span></div></div><div class="eacts"><button class="btn" data-day3>${U.menu.days[2][0]} ›</button>${st.stage >= 4 ? `<button class="btn" data-coast>${U.coast.enter[0]} ›</button>` : ''}<button class="btn pill" data-new>${E[2]}</button></div></div>`;
  stage.classList.add('done'); busy = false;
}
function pause() {
  const tg = tgApp(), P = U.pause; FX.unveil(); toast(U.toast.saved);
  if (tg?.initData) { setTimeout(() => tg.close(), 700); }
  const o = $('#over'); o.innerHTML = `<div class="pse"><div class="brand"><small>DREAMWAY</small><b>OASIS 2050</b></div><h2>${P[0]}</h2><p>${P[1]}</p><button class="btn pill" data-cont>${P[2]}</button></div>`; o.className = 'on dark'; o.dataset.tab = ''; busy = false;
}
function restart() { opened = []; st = START(); id = story.start; hist = []; last = null; shown.oasis = shown.me = 0; busy = true; closeOver(); show(); }

// ---------- разделы ----------
function openTab(k) { if (busy && last?.kind === 'gift') return; if (k === 'inventory' && last?.kind === 'shelf') return; /* инвентарь уже открыт подарком — второй поверх не открываем */ if ($('#over').classList.contains('on') && $('#over').dataset.tab === k) return; if (!$(`[data-tab=${k}]`)?.classList.contains('op') || k === 'marketing') return toast(U.toast.tab); if (k === 'inventory' && last?.kind === 'gift' && last.buttons.length === 1) return press(0);   // подарок ещё в руках NPC: вкладка инвентаря = «Забрать»
  if (k === 'inventory' && st.fresh) { st = { ...st, fresh: 0 }; save(); $('[data-tab=inventory] q')?.classList.remove('new'); } const o = $('#over'); o.innerHTML = V.page(k, st); o.className = 'on'; o.dataset.tab = k; tgBack(); }
// проект или смета из папки: открывается поверх экрана
function openProj(v, est) { const o = $('#over'); o.innerHTML = est ? V.estCard(v, ...est) : V.projCard(v); o.className = 'on'; o.dataset.tab = ''; haptic('tap'); tgBack(); }
function closeOver() { $('#over').className = ''; $('#over').dataset.tab = ''; tgBack(); }
function openCard(k) { const o = $('#over'), d = document.createElement('div'); d.className = 'cardv'; d.innerHTML = V.itemCard(k, st); if (k === 'tablet' && id === 'd5.15a' && !st.padon) d.querySelector('[data-uncard]')?.insertAdjacentHTML('beforebegin', `<button class="btn act" data-activate="tablet">${U.takePad} ›</button>`); if (k === 'key' && ['d5.19', 'd5.20'].includes(id) && !st.keyon) d.querySelector('[data-uncard]')?.insertAdjacentHTML('beforebegin', `<button class="btn act" data-activate="key">${U.activate} ›</button>`), d.querySelector('[data-uncard]')?.classList.add('ghost'); if (k === 'tablet' && d3?.on && d3.hasPad) d.querySelector('[data-uncard]')?.insertAdjacentHTML('beforebegin', `<button class="btn" data-pad3>${U.openPad}</button>`), d.querySelector('[data-uncard]')?.classList.add('alt'); if (!o.classList.contains('on')) { o.innerHTML = ''; o.className = 'on solo'; } o.append(d); haptic('tap'); tgBack(); }
function closeCard() { const o = $('#over'), d = o.querySelector('.cardv'); d?.remove(); if (o.classList.contains('solo')) closeOver(); if (d && !d3?.on && story.nodes[id]?.kind === 'shelf' && !busy) { stage.classList.add('done'); press(0); } }   // предмет посмотрели — история идёт дальше
const openTg = u => { const tg = tgApp(); tg?.initData ? tg.openTelegramLink(u) : window.open(u, '_blank'); };
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 1700); haptic('light'); }
function haptic(k) { const h = window.Telegram?.WebApp?.HapticFeedback; try { k === 'success' ? h?.notificationOccurred('success') : k === 'heavy' ? h?.impactOccurred('heavy') : h?.impactOccurred(k === 'tap' ? 'medium' : 'light'); } catch {} }

// ---------- нажатия ----------
stage.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-toast]'), d = t?.dataset;
  if (d && 'pad3' in d) { closeOver(); return d3.go('@pad'); }
  if (d3?.on && !e.target.closest('#menu,#vid,#snd,#over,[data-tab]')) return d3.click(e);
  if (d && 'pad2' in d) { $('#over').innerHTML = V.pad2(st, H); $('#over').className = 'on'; haptic('tap'); return tgBack(); }
  if (d && 'pshop' in d) { if (!st.chipon || d3?.on) return; closeOver(); fromMenu = true; return coast.open({ v: 'shop', plot: 2 }); }
  if (d && d.proj !== undefined) return openProj(d.proj);
  if (d && 'day3' in d) return toDay3();
  if (d) {
    if ('next' in d) { const k = ((st.trk || 0) + 1) % 3; st = { ...st, trk: k }; save(); music(['deep', 'deep2', 'deep3'][k]); const tk = $('#body .np .trk'); if (tk) tk.textContent = U.tracks[k]; haptic('tap'); return; }
    if (d.activate === 'tablet') { closeCard(); closeOver(); haptic('success'); hist.push([id, st]); st = { ...st, padon: true }; save(); id = 'd5.15c'; busy = true; return show(); }   // одно окно: карточка планшета и «Активировать», сразу в планшет
    if (d.activate === 'key') { closeCard(); closeOver(); haptic('success'); hist.push([id, st]); id = 'd5.21'; busy = true; return show(); }
    if (d.activate === 'watch') { st = { ...st, watchon: true }; save(); haptic('success'); const cv = e.target.closest('.cardv'); if (cv) { cv.innerHTML = V.itemCard('watch', st); cv.querySelector('.actd')?.classList.add('pop'); } const sh = $('#body [data-item=watch] span'); if (sh) { sh.className = 'st-on'; sh.textContent = U.itemStatus.watchon[0]; } if (id === '9.2' && !d3?.on) { closeCard(); closeOver(); stage.classList.add('done'); busy = false; return press(1); } setTimeout(() => { if (!d3?.on) wnote('on'); }, 900 / speed); return; }
    if (d.item && !e.target.closest('.gft')) return openCard(d.item); if ('uncard' in d) return closeCard();
    if ('back' in d) return back(); if ('prev' in d) return prevMsg();
    if (d.dtab) { const box = t.closest('.card')?.querySelector('.dls'); if (!box) return; t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); box.innerHTML = V.dealList({ ...st, task: st.task.length ? st.task : ['team'] }, d.dtab, 'story' in box.dataset); haptic('light'); return; }
    if (d.dgo) { closeOver(); if (d.dgo === 'channel' && CHANNEL) openTg('https://t.me/' + CHANNEL); return; } if ('close' in d) return closeOver(); if ('new' in d) return restart(); if ('cont' in d) { closeOver(); busy = true; last = null; return show(); }
    if ('coast' in d) return coast.open();
    if (d.tab && TABGO[id] === d.tab && !d3?.on) { if (typing) typing(); stage.classList.add('done'); busy = false; return press(0); }
    if (d.tab) return openTab(d.tab); if (d.menu) return d.menu === 'oasis' ? 0 : toast(U.toast.menu); if (d.toast) return toast(U.toast[d.toast]);
    if ('snd' in d) { const k = toggle(); t.classList.toggle('off', k === 2); t.classList.toggle('half', k === 1); return toast(U.music[k]); }
    if (stage.dataset.kind === 'styles') {
      if (d.style) return style(d.style); if (d.rep) return reply(+d.rep); if (d.open !== undefined) return openStyle(d.open);
      if ('closest' in d) return closeStyle(); if (d.pickst) { if (typing) typing(); stage.classList.add('done'); return press(0); }
    }
    if (d.tour) return tour(+d.tour);
    if (d.plot) return plot(d.plot);
    if (d.b !== undefined && (stage.classList.contains('done') || story.nodes[id]?.buttons[+d.b]?.to === 'LOCK')) return press(+d.b);
  }
  if (typing) typing();   // касание экрана показывает текст целиком
});
let x0 = null; stage.addEventListener('pointerdown', e => x0 = e.target.closest('[data-swipe],[data-swipe3],.tpic') ? e.clientX : null);
addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { const d = e.clientX < x0 ? 1 : -1; if (d3?.on) { x0 = null; return d3.swipe(d); } stage.dataset.kind === 'styles' ? style(String(d)) : stage.dataset.kind === 'plots' ? plot(String(d)) : stage.dataset.kind === 'tour' && tour(d); } x0 = null; });

// ---------- сохранение и Telegram ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 4, id, st, hist: hist.slice(-40) })); } catch {} }
function restore() {
  if (q.has('s') && !/^[ab@]/.test(q.get('s'))) { const p = pathTo(q.get('s'), story); if (p) { id = p.id; st = p.s; hist = p.hist; if (STYLES.includes(q.get('style'))) st = { ...st, style: q.get('style') }; return; } }
  if (q.has('new') || q.has('s')) return;
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v === 4 && (story.nodes[d.id] || d.id === 'END' || d.id === 'D3' && d.st?.d3)) { id = d.id; st = { ...START(), ...d.st }; hist = d.hist || []; } } catch {}
}
function tgBack() { const b = window.Telegram?.WebApp?.BackButton; try { (d3?.on ? d3.canBack : hist.length || corridor(id) || exitAt(story.nodes[id])) || $('#over').classList.contains('on') || coast.isOpen() ? b?.show() : b?.hide(); } catch {} }
function telegram() {
  const tg = tgApp(); if (!tg) return false;
  try {
    if (tg.initData) stage.classList.add('tg'); tg.ready(); tg.expand(); tg.setHeaderColor?.('#0a1220'); tg.setBackgroundColor?.('#0a1220'); if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); tg.BackButton?.onClick(back);
    for (const e of ['viewportChanged', 'fullscreenChanged', 'safeAreaChanged', 'contentSafeAreaChanged']) tg.onEvent?.(e, refit);
    if (tg.isVersionAtLeast?.('8.0') && ['ios', 'android', 'android_x'].includes(tg.platform)) { tg.requestFullscreen?.(); tg.lockOrientation?.(); }
  } catch {}
  const u = tg.initDataUnsafe?.user; if (u) { user = { name: u.username || u.first_name, first: u.first_name || u.username, photo: u.photo_url || user.photo, id: u.id }; names(); if (story.nodes[id]) head(story.nodes[id]); }
  tgBack(); refit(); return true;
}
fit(); addEventListener('resize', refit); $('#snd').classList.toggle('off', soundState() === 2); $('#snd').classList.toggle('half', soundState() === 1);
restore(); if (!telegram()) { let n = 0; const t = setInterval(() => (telegram() || ++n > 40) && clearInterval(t), 250); }
shown.oasis = st.oasis; shown.me = st.me; opened = st.tab.slice();
// день третий живёт в своём модуле: id = 'D3', место внутри дня — в st.d3
async function toDay3(fresh, at) {
  if (st.stage < 4) { const p = pathTo('d5.27', story); st = { ...p.s, me: 850, keyon: true, watchon: true, padon: true, chipon: true }; }
  token++; typing = null; id = 'D3'; hist = []; last = null; busy = false; closeOver(); await boardOut(null); shown.oasis = st.oasis; shown.me = st.me; save(); await d3.start({ fresh, at });
}
function resume() { if (id === 'D3') return toDay3(false); if (id === 'END') { head({ kind: 'endcard', id }); money('oasis', st.oasis); money('me', st.me); finish(); } else show(); }
// ---------- стартовое меню: видеоролик, продолжить, выбор дня ----------
function menu() {
  const M = U.menu, m = document.createElement('div'); m.id = 'menu'; const saved = id !== story.start;
  m.innerHTML = `<div class="mbg"></div><div class="mbox"><div class="mbrand"><small>DREAMWAY</small><b>OASIS 2050</b></div><h5 class="mtt">${M.title}</h5>
    <button class="mv" data-m="video"><img src="assets/video/intro.jpg" alt=""><i>▶</i><span><b>${M.video[0]}</b><em>${M.video[1]}</em></span></button>
    ${saved ? `<button class="mi cont" data-m="cont"><b>${M.cont[0]}</b><em>${M.cont[1]}</em></button>` : ''}
    ${st.stage >= 4 ? `<button class="mi coast" data-m="coast"><s>◆</s><b>${U.coast.enter[0]}</b><em>${U.coast.enter[1]}</em></button>` : ''}
    ${FULL ? `<button class="mi" data-m="d1"><s>▶</s><b>${M.full[0]}</b><em>${M.full[1]}</em></button>`
      : M.days.map((d, i) => `<button class="mi ${i > 2 ? 'mlock' : ''}" data-m="${i < 3 ? 'd' + (i + 1) : ''}" ${i > 2 ? 'disabled' : ''}><s>${i + 1}</s><b>${d[0]}</b><em>${d[1]}</em></button>`).join('')}</div>`;
  stage.append(m); requestAnimationFrame(() => m.classList.add('on'));
  m.addEventListener('click', e => { const b = e.target.closest('[data-m]'), k = b?.dataset.m; if (!k) return; haptic('tap');
    if (k === 'video') return video();
    m.classList.remove('on'); setTimeout(() => m.remove(), 400); if (k === 'd3') return toDay3(true); if (k !== 'cont' && k !== 'coast' && d3?.on) d3.stop();
    if (k === 'cont') return resume();
    if (k === 'coast') { fromMenu = true; return coast.open(); }
    if (k === 'd1') return restart();
    if (k === 'd2') { const p = pathTo('d1.4', story); p.s = { ...p.s, watchon: true }; opened = []; id = p.id; st = p.s; hist = p.hist; last = null; shown.oasis = st.oasis; shown.me = st.me; busy = true; closeOver(); show(); } });
}
function video() {
  const v = document.createElement('div'); v.id = 'vid'; music('off');
  v.innerHTML = `<video src="assets/video/intro.mp4" poster="assets/video/intro.jpg" playsinline controls autoplay preload="auto"></video><button class="vx">${U.menu.close} ✕</button>`;
  stage.append(v); const el = v.querySelector('video'); el.play().catch(() => {});
  const close = () => { el.pause(); v.remove(); music('calm'); }; v.querySelector('.vx').onclick = close; el.onended = close;
}
// «Золотой берег»: резиденция, соседи, паспорт и магазин (отдельный раздел поверх игры)
let fromMenu = false;
var coast = initCoast({ stage, U, ver: VER, img, num, get st() { return st; }, set: v => { st = v; }, save, toast, haptic, user: () => user,
  money: () => { shown.me = st.me; }, onBuild: s => d3.pick(s), day: () => d3?.on ? d3.shore : null, onEnter: () => d3.enter(), onAccept: s => d3.fromShore('@acc:' + s), onSite: s => d3.fromShore('@site:' + s), inTg: () => !!tgApp()?.initData, onOpen: () => { stage.classList.add('coast'); if (d3?.on) d3.hide(); tgBack(); }, onClose: quiet => { stage.classList.remove('coast'); tgBack(); if (d3?.on) return quiet ? 0 : d3.shopClosed(); if (fromMenu) { fromMenu = false; resume(); } } });
d3 = initDay3({ scene, unscene, stage, $, img, num, ver: VER, lang: LANG, speed: () => speed, wait, haptic, toast, type, vfor, mouth, alive, names, npcBox, tgBack, save, ding, hush, music, pre, openTg,
  user: () => user, who: U.who, roles: U.club.roles, H: () => H, get coast() { return coast; }, get st() { return st; }, set st(v) { st = v; }, skip: () => { if (typing) typing(); },
  board: boardIn, boardOut, inTg: () => !!tgApp()?.initData, npc: setNpc, hand: V.hand, openProj, fold: U.folder, body: (n, c) => V.body(n, { H, sub, hl, quiet: false, canBack: false, pos: 1, len: 1, prev: [], ...c }), cells: V.cells, work, text: (k, v) => { text[k] = v; }, mats: U.mats, styles: U.styles,
  air: AIR, fly: FLY, cabTabs: () => tabs({ kind: 'cab', scene: 2, art: '' }, st), closeOver, headUser: () => { const h = $('#head'); if (!h.firstChild) head({ kind: 'cab', id: '', scene: 2, art: '' }); h.querySelector('.pl img').src = user.photo; h.querySelector('.pl b').textContent = '@' + user.name; },
  money: () => { if (!$('#head').firstChild) head({ kind: 'cab', id: '', scene: 2, art: '' }); money('oasis', st.oasis); money('me', st.me); }, count: (k, v) => money(k, v, true), coins: FX.coins, menu: () => { d3.stop(); menu(); } });
if (q.has('money')) st = { ...st, me: +q.get('money') || 0 };   // для проверки покупок: ?money=50000
if (q.has('coast')) { st = st.stage >= 4 ? st : { ...st, stage: 4 }; fromMenu = true; coast.open(); }
else if (/^[ab@]/.test(q.get('s') || '')) toDay3(true, q.get('s')); else if (q.has('s') || q.has('new') || navigator.webdriver) resume(); else menu();
// первые экраны (перелёт, телефон Генри) грузим сразу, пока игрок читает посадочный талон: без мигания при первом запуске
if (story.order.indexOf(id) < 12) ['bg-takeoff', 'bg-fly', 'bg-land3', 'bg-land', 'henry'].forEach(k => pre(img(k)));
// картинка не загрузилась (связь моргнула) — пробуем ещё два раза
stage.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.getAttribute('src')) return; const n = +(i.dataset.rt || 0); if (n > 2) return; i.dataset.rt = n + 1; setTimeout(() => { if (i.isConnected) i.src = i.getAttribute('src').replace(/[?&]rt=\d+/, '') + (i.getAttribute('src').includes('?') ? '&' : '?') + 'rt=' + (n + 1); }, 700 * (n + 1)); }, true);
window.__game = { get d3() { return d3; }, get coast() { return coast; }, get id() { return id; }, get st() { return st; }, story, press, back, snap, snapScene, get done() { return stage.classList.contains('done') && !busy; } };
