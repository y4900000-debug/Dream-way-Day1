import { BOT, APP, CHANNEL, LANG, CPS, PAUSE } from './config.js?v=793f1f37';
import { START, COST, route, apply, can, pct, ready, clock, variant, pathTo } from './engine.js?v=793f1f37';
import { make, img, num, ICON, ORDER5 } from './screens.js?v=793f1f37';

const $ = s => document.querySelector(s), stage = $('#stage');
const VER = '793f1f37'; const load = u => fetch(u + '?v=' + VER).then(r => { if (!r.ok) throw Error(u); return r.json(); });
const q = new URLSearchParams(location.search), KEY = 'dreamway-day1';
const speak = n => n.kind === 'building' && ready(st) ? U.builtSay : text[`${n.id}.text` + (n.by ? '.' + variant(n.by, st) : '')] || '';
const [story, text, U] = await Promise.all([load('scenario/day1.json'), load(`locales/${LANG}.json`), load(`locales/ui.${LANG}.json`)]);
const V = make(U, k => sub(text[k]));
let user = { name: U.demoName, photo: img('avatar'), id: '' }, st = START(), id = story.start, hist = [], H = 1688, busy = false, token = 0, typing = null;
const speed = +q.get('speed') || 1; clock.build /= speed;
const wait = ms => new Promise(r => setTimeout(r, ms / speed));

// ---------- размеры: макет 780 точек в ширину, высота подстраивается под телефон ----------
function fit() {
  const w = innerWidth, h = innerHeight, k = Math.min(w / 780, h / 1360);
  H = Math.round(Math.min(h / k, 1720)); const z = Math.min(k, h / H);
  stage.style.cssText = `height:${H}px;transform:translate(${(w - 780 * z) / 2}px,${(h - H * z) / 2}px) scale(${z})`;
  stage.classList.toggle('short', H < 1500);
}

// ---------- текст ----------
function sub(t) {
  return t.replace(/\{(\w+)\}/g, (_, k) => k === 'name' ? user.name : k === 'style' ? U.styles[st.style][0] : k === 'detail' ? U.detail[st.detail] : k === 'oasis' ? num(st.oasis) : k === 'v' ? st.villas : k === 'n' ? st.plot : k === 'price' ? num(COST[st.plot]) : k === 'pct' ? Math.floor(pct(st)) : _);
}
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hlre = new RegExp(`(^|[^а-яёa-z])((?:${U.hl.join('|')})[а-яё]*)`, 'gi');
const hl = t => esc(t).replace(hlre, '$1<mark>$2</mark>');
function marks(t) { const r = []; for (const m of t.matchAll(hlre)) if (U.hl.some(h => m[2].startsWith(h))) r.push([m.index + m[1].length, m.index + m[0].length]); return r; }
function draw(el, t, n, mk) {   // показано n знаков, остаток невидим: строки не прыгают
  const part = (a, b) => { let o = '', p = a; for (const [x, y] of mk) { const s = Math.max(x, a), e = Math.min(y, b); if (s < e) { o += esc(t.slice(p, s)) + '<mark>' + esc(t.slice(s, e)) + '</mark>'; p = e; } } return o + esc(t.slice(p, b)); };
  el.innerHTML = part(0, n) + '<i class="car0"></i><span class="hid">' + part(n, t.length) + '</span>';
}
function type(el, t, instant) {
  return new Promise(res => {
    const mk = marks(t); let n = 0, due = performance.now(), raf;
    const end = () => { cancelAnimationFrame(raf); typing = null; draw(el, t, t.length, mk); el.classList.add('full'); res(); };
    if (instant || !t) return end();
    typing = end; draw(el, t, 0, mk); due += 250 / speed;
    const tick = now => {
      let moved = false;
      while (now >= due && n < t.length) { const c = t[n++]; moved = true; due += (1000 / CPS + (/\s/.test(t[n] || '') ? PAUSE[c] || 0 : 0)) / speed; }
      if (n >= t.length) return end();
      if (moved) draw(el, t, n, mk);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}

// ---------- шапка и счета ----------
const shown = { oasis: 0, me: 0 };
function head(n) {
  const on = n.scene >= 5 && !n.kind.startsWith('promo'), h = $('#head');
  if (!h.firstChild) h.innerHTML = `<div class="pl"><img alt=""><div><small>${U.status}</small><b></b></div></div><div class="ac" data-ac="oasis"><img src="${img('oasis')}" alt=""><b></b><img class="coin" src="${img('coin')}" alt=""><em>${U.dmc}</em></div><div class="ac" data-ac="me"><img src="${img('i-wallet')}" alt=""><b></b><img class="coin" src="${img('coin')}" alt=""><em>${U.dmc}</em></div>`;
  h.querySelector('.pl img').src = user.photo; h.querySelector('.pl b').textContent = '@' + user.name;
  h.className = on ? 'on' : n.id === '4.5' ? 'credit' : '';
}
function money(k, v, anim) {
  const box = $(`[data-ac=${k}]`), el = box.querySelector('b'), from = shown[k]; shown[k] = v;
  if (!anim || from === v) { el.textContent = num(v); return Promise.resolve(); }
  const d = v - from, fx = document.createElement('span'); fx.className = 'fx ' + (d > 0 ? 'up' : 'dn'); fx.textContent = (d > 0 ? '+' : '−') + num(Math.abs(d));
  box.append(fx); box.classList.add('hit'); haptic(d > 0 ? 'success' : 'light');
  const T = 900 / speed, t0 = performance.now();
  return new Promise(res => { (function f(now) { const p = Math.min(1, Math.max(0, (now - t0) / T)); el.textContent = num(Math.round(from + d * (1 - (1 - p) ** 3))); p < 1 ? requestAnimationFrame(f) : setTimeout(() => { box.classList.remove('hit'); fx.remove(); res(); }, 350 / speed); })(t0); });
}

// ---------- вкладки ----------
const ORDER = ['deals', 'inventory', 'finance', 'marketing'];
function tabs(n, st) {
  const b = V.bar(n), t = $('#tabs');
  if (b !== null) { t.className = b ? 'on st3' : ''; t.innerHTML = b; return; }
  const cur = { inventory: 'inventory', gift: 'inventory', finance: 'finance', promo: 'marketing', promocopy: 'marketing', promohow: 'marketing', share: 'marketing' }[n.kind] || 'deals';
  const open = k => st.tab.includes(k) || k === cur && n.kind === k;
  t.className = 'on'; t.innerHTML = ORDER.map(k => `<button class="tb ${open(k) ? 'op' : ''} ${k === cur && open(k) ? 'cur' : ''}" data-tab="${k}">${ICON[k]}${open(k) ? '' : `<u>${ICON.lock}</u>`}${k === 'inventory' && open(k) && st.item.length ? `<q class="${st.fresh ? 'new' : ''}">${st.item.length}</q>` : ''}<span>${U.tabs[k]}</span></button>`).join('');
}

// ---------- плашка над персонажем: выезжает и заезжает обратно ----------
let boardKey = null;
async function boardOut(next) { if (boardKey && boardKey !== next) { $('#board').classList.remove('on'); boardKey = null; await wait(420); } }
function boardIn(b) { const el = $('#board'); if (!b) { if (!boardKey) el.innerHTML = ''; return; } if (boardKey === b.key) return; el.innerHTML = b.html; boardKey = b.key; void el.offsetWidth; setTimeout(() => boardKey === b.key && el.classList.add('on'), 350 / speed); }

// ---------- показ экрана ----------
const ctx = n => { const ids = story.scenes.find(s => s.n === n.scene).nodes, from = { '4.8': 5, '4.9': 5, '4.10': 5 }[n.id]; const i = ids.indexOf(n.id);
  return { s: st, H, sub, hl, canBack: hist.length > 0, pos: i + 1, len: ids.length, prev: n.kind === 'phone' ? ids.slice(0, i).filter(x => story.nodes[x].kind === 'phone' && (from ? +x.slice(2) >= 8 : true)).slice(-2) : n.kind === 'teamchat' ? ids.slice(0, i).filter(x => story.nodes[x].kind === 'teamchat') : [] }; };
let last = null;   // предыдущий экран: если вид тот же, меняется только текст, без затемнения
async function show(instant) {
  const my = ++token, n = story.nodes[id], c = ctx(n), b = V.board(n, c), same = last && last.kind === n.kind && last.who === n.who;
  if (id === '14.0') hist = [];
  stage.classList.remove('done'); stage.dataset.id = id; stage.dataset.kind = n.kind;
  setBg(V.bg(n, st)); const cab = n.kind === 'cab', who = cab ? n.who : '';
  stage.classList.toggle('dim', !cab && !['boarding', 'flight', 'map', 'watch'].includes(n.kind)); stage.classList.toggle('cabin', cab);
  const npc = $('#npc'); if (npc.dataset.who !== who) { npc.dataset.who = who; npc.innerHTML = who ? `<img src="${img('npc-' + who)}" alt="">` : ''; }
  $('#slot').className = cab ? 'on' : '';
  const body = $('#body'); if (!(n.kind === 'phone' && c.prev.at(-1) === last?.id && phoneAdd(body, n, c))) { body.innerHTML = V.body(n, c); body.className = 'k-' + n.kind + (same ? ' still' : ''); }
  head(n); if (n.id !== '4.5') { money('oasis', st.oasis); money('me', st.me); } tabs(n, st); boardIn(b); names(); extras(n); last = n; save(); tgBack();
  for (const x of n.buttons) { const s2 = x.to === 'LOCK' || !can(x, st) ? null : apply(x.do, st), t = s2 && story.nodes[route(x.to, s2)]; if (t) preload(t); }
  const el = [...body.querySelectorAll('.say')].at(-1), jobs = [progress(body, instant)];
  if (el) jobs.push(type(el, sub(speak(n)), instant));
  await Promise.all(jobs); if (my !== token) return;
  if (n.id === '4.5') { shown.oasis = 0; money('oasis', 0); $('#head').classList.add('pop'); await wait(300); await money('oasis', 25000, true); if (my !== token) return; }
  stage.classList.add('done'); busy = false;
}
// телефон: экран остаётся на месте, новое сообщение приходит снизу, переписка едет вверх
function phoneAdd(body, n, c) {
  const chat = body.querySelector('.chat'); if (!chat) return false;
  const t = document.createElement('template'); t.innerHTML = V.body(n, c);
  const msg = t.content.querySelector('.chat').lastElementChild, old = chat.lastElementChild;
  old.classList.remove('now'); old.querySelector('.say')?.classList.replace('say', 'said'); old.querySelector('.car0')?.remove(); msg.classList.remove('now');
  chat.append(msg); const h = msg.offsetHeight + 18;
  for (const m of chat.children) m.animate([{ transform: `translateY(${h}px)` }, { transform: 'none' }], { duration: 480 / speed, easing: 'cubic-bezier(.2,.8,.3,1)' });
  for (const k of ['.pb span', '.trip small']) body.querySelector(k).textContent = t.content.querySelector(k).textContent;
  body.querySelector('.trip .bar i').style.width = t.content.querySelector('.trip .bar i').style.width;
  return true;
}
function extras(n) {
  if (n.kind === 'coast') look(); if (n.kind === 'building') live();
  if (n.kind === 'link') { $('[data-link]').textContent = link().replace('https://', ''); $('[data-villa]').src = img('done-' + (st.house[1] || st.style)); }
}
function names() { document.querySelectorAll('[data-name]').forEach(e => e.textContent = user.name); }
function progress(body, instant) {
  const p = body.querySelector('[data-pct]'), tm = body.querySelector('[data-timer]'); if (!p || p.dataset.pct < 0) return;
  const to = +p.dataset.pct, from = parseInt(p.textContent), cells = [...body.querySelectorAll('.cell')], full = to === 100, D = instant ? 0 : (full ? 4200 : 1600) / speed, t0 = performance.now(), my = token;
  return new Promise(res => (function f(now) { const x = D ? Math.min(1, Math.max(0, (now - t0) / D)) : 1, v = from + (to - from) * x; if (my !== token) return res(); p.textContent = Math.round(v) + '%';
    cells.forEach((c, i) => { c.classList.toggle('on', v >= (i + 1) * 20 - .01 && full); c.classList.toggle('cur', !full && i === 0); });
    if (tm) { const s = Math.max(0, Math.round(full ? tm.dataset.timer * (1 - x) : tm.dataset.timer - 28 * x)); tm.textContent = `${String(s / 60 | 0).padStart(2, 0)}:${String(s % 60).padStart(2, 0)}`; }
    x < 1 ? requestAnimationFrame(f) : res(); })(t0));
}
const seen = new Set(); const pre = u => { if (!seen.has(u)) { seen.add(u); new Image().src = u; } };
function preload(n) { pre(img('bg-' + V.bg(n, st))); if (n.kind === 'cab') pre(img('npc-' + n.who)); const d = document.createElement('template'); d.innerHTML = (V.board(n, ctx(n))?.html || '') + V.body(n, ctx(n)); d.content.querySelectorAll('img').forEach(i => pre(i.getAttribute('src'))); }
function setBg(k) { const b = $('#bg'); if (b.dataset.k === k) return; b.dataset.k = k; const i = document.createElement('img'); i.src = img('bg-' + k); i.alt = ''; b.append(i); const go = () => { i.classList.add('on'); setTimeout(() => { while (b.children.length > 1 && b.firstChild !== i) b.firstChild.remove(); }, 450); }; i.decode().then(go, go); }

async function press(i) {
  const n = story.nodes[id], b = n.buttons[i];
  if (n.kind === 'map') flash(i);
  if (b.to === 'LOCK') return toast(n.kind === 'plots' ? U.toast.shop : U.toast.lock);
  if (busy || !stage.classList.contains('done') || !can(b, st)) return;
  busy = true; haptic('tap');
  if (n.kind === 'promocopy') copy(U.promo.texts[n.art][st.pick[n.art]][1]);
  if (n.kind === 'share' && b.do.includes('sent')) share();
  if (id === '16.5' && i === 1 && CHANNEL) window.Telegram?.WebApp?.openTelegramLink?.('https://t.me/' + CHANNEL);
  const old = [id, st], s2 = apply(b.do, st), to = route(b.to, s2), gift = b.do.some(e => e.startsWith('item:'));
  stage.classList.remove('done');
  if (n.kind === 'map') await wait(520);
  if (gift) await giftFly(n, s2);
  if (n.scene >= 5 && (s2.me !== st.me || s2.oasis !== st.oasis)) { if (n.kind === 'reward') await coinsFly(); await Promise.all([money('oasis', s2.oasis, true), money('me', s2.me, true)]); }
  hist.push(old); st = s2;
  const nx = story.nodes[to]; await boardOut(nx ? V.board(nx, ctx(nx))?.key : null);
  if (to === 'END') return finish();
  id = to; show();
}

// ---------- подарок летит в инвентарь, монеты — на счёт ----------
const at = el => { const a = el.getBoundingClientRect(), z = stage.getBoundingClientRect(), k = z.width / 780; return { x: (a.left - z.left + a.width / 2) / k, y: (a.top - z.top + a.height / 2) / k, w: a.width / k, h: a.height / k }; };
function fly(src, from, to, size, o = {}) {
  const e = document.createElement('img'); e.src = src; e.className = 'flyer'; e.style.cssText = `left:${from.x - from.w / 2}px;top:${from.y - from.h / 2}px;width:${from.w}px;height:${from.h}px`; stage.append(e);
  const dx = to.x - from.x, dy = to.y - from.y, k = size / from.h, up = o.up ?? 130;
  const a = e.animate([{ transform: 'none' }, { transform: `translate(${dx * .25}px,${dy * .25 - up}px) scale(${o.mid ?? .8}) rotate(-8deg)`, offset: .35 }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(6deg)`, opacity: .9 }], { duration: (o.ms || 900) / speed, delay: (o.delay || 0) / speed, easing: 'cubic-bezier(.45,.05,.5,1)', fill: 'both' });
  return a.finished.then(() => e.remove());
}
async function giftFly(n, s2) {
  const pic = $('#body .gift img'); tabs(n, { ...s2, item: st.item }); const tab = $('[data-tab=inventory]'); if (!pic || !tab) return;
  $('#body .box').classList.add('away'); const from = at(pic); pic.style.visibility = 'hidden';
  await fly(pic.src, from, { ...at(tab), y: at(tab).y - 22 }, 56);
  tabs(n, s2); const t = $('[data-tab=inventory]'); t.classList.add('catch'); haptic('success'); setTimeout(() => haptic('tap'), 230 / speed); await wait(1150);
}
async function coinsFly() {
  const c = $('#body .rwd .coin'); if (!c) return; const f = at(c), to = at($('[data-ac=me] .coin'));
  await Promise.all([0, 1, 2, 3, 4].map(i => fly(img('coin'), { ...f, x: f.x + (i - 2) * 34, w: 54, h: 54 }, to, 34, { delay: i * 80, ms: 620, up: 60, mid: 1.1 })));
}

// ---------- карта: вспышка кнопки ----------
function flash(i) { const e = $(`#body .loc[data-b="${i}"]`); if (!e) return; e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); }

// ---------- Золотой берег: выбор участка ----------
function look(v) {
  let i = ORDER5.indexOf(st.look); if (v) i = v[0] === '=' ? ORDER5.indexOf(+v.slice(1)) : Math.min(4, Math.max(0, i + +v)); st = { ...st, look: ORDER5[i] }; if (v) save();
  const r = $('#body'); r.querySelector('.trk').style.transform = `translateX(${-i * 620}px)`; r.querySelectorAll('.sty').forEach((e, j) => e.classList.toggle('on', i === j)); r.querySelectorAll('.dots button').forEach((e, j) => e.classList.toggle('on', i === j));
  r.querySelector('.ca').innerHTML = V.coastActs(story.nodes[id], st);
}

// ---------- стройка идёт по часам, даже когда игрок в другом месте ----------
function live() {
  const n = story.nodes[id]; if (!n || !st.cur || !st.t0) return;
  const p = pct(st), done = p >= 100, box = $('#body [data-build]');
  if (box) {
    const P = U.panel['15.10'], i = Math.min(4, p / 20 | 0); box.querySelector('strong').textContent = Math.floor(p) + '%';
    const sec = Math.ceil((100 - p) / 100 * clock.build * speed / 1000); box.querySelector('.timer b').textContent = `${String(sec / 60 | 0).padStart(2, 0)}:${String(sec % 60).padStart(2, 0)}`;
    box.querySelectorAll('.cell').forEach((e, k) => { e.classList.toggle('on', p >= (k + 1) * 20 - .01); e.classList.toggle('cur', !done && k === i); });
    box.querySelector('.note').textContent = done ? P[4] : P[2].replace('{i}', i + 1).replace('{stage}', U.stages[i][1]);
    if (done !== box.classList.contains('ok') || !box.dataset.on) { box.dataset.on = 1; box.classList.toggle('ok', done); const ch = box.querySelector('.ch .chip'); ch.textContent = done ? P[3] : P[1]; ch.classList.toggle('ok', done); box.querySelector('.timer').style.display = done ? 'none' : '';
      if (done) { const im = box.querySelector('.pic>img'); im.src = img('done-' + st.style); im.animate([{ opacity: .2 }, { opacity: 1 }], 600); haptic('success'); if (!st.told) { st = { ...st, told: true }; save(); if (stage.classList.contains('done')) type($('#body .say'), sub(U.builtSay)); } } }
  } else document.querySelectorAll('#body [data-live]').forEach(e => { const t = n.kind === 'map' ? (done ? U.map.ready : U.map.going.replace('{pct}', Math.floor(p))) : done ? U.coast5.ready : `${U.coast5.going} · ${Math.floor(p)}%`; if (e.textContent !== t) e.textContent = t; });
  if (done && !st.told) { st = { ...st, told: true }; save(); const b = $('#news'), w = st.watchOn ? 'mike' : 'monica'; b.innerHTML = `<span class="face f-${w}"><img src="${img('npc-' + w)}" alt=""></span><div><b>${U.who[w][0]}</b>${sub(U.ready)}</div>`; b.className = 'on'; haptic('success'); setTimeout(() => b.className = '', 7000); }
}
setInterval(live, 300);
function goBuild() { $('#news').className = ''; const n = story.nodes[id]; if (!st.cur || !st.t0 || busy || n.scene !== 14) return; token++; typing = null; hist.push([id, st]); closeOver(); busy = true; boardOut(null).then(() => { id = '15.10'; show(); }); }

async function back() {
  if ($('#over').classList.contains('on')) return closeOver();
  if (!hist.length || busy && !typing) return; token++; typing = null; busy = true; [id, st] = hist.pop(); last = null; await boardOut(V.board(story.nodes[id], ctx(story.nodes[id]))?.key); show(true);
}
function finish() {
  id = 'END'; save(); token++; $('#tabs').className = ''; $('#body').className = 'k-end in'; $('#body').innerHTML = `<div class="mid"><div class="box end"><h3>${U.end[0]}</h3><button class="btn" data-new>${U.end[1]}</button></div></div>`; stage.classList.add('done'); busy = false;
}
function restart() { st = START(); id = story.start; hist = []; last = null; shown.oasis = shown.me = 0; busy = true; show(); }

// ---------- разделы, приглашения ----------
function openTab(k) { if (!$(`[data-tab=${k}]`).classList.contains('op')) return toast(U.toast.tab); if (k === 'inventory' && st.fresh) { st = { ...st, fresh: 0 }; save(); $('[data-tab=inventory] q')?.classList.remove('new'); } const o = $('#over'); o.innerHTML = V.page(k, st); o.className = 'on'; o.dataset.k = k; tgBack(); }
function closeOver() { $('#over').className = ''; tgBack(); }
const link = () => BOT ? `https://t.me/${BOT}${APP ? '/' + APP : ''}?startapp=ref_${user.id || 'demo'}` : location.origin + location.pathname;
async function copy(t, note = U.toast.copied) { t = t ? t + '\n\n' + link() : link(); try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch {} a.remove(); } toast(note); }
function share() { const tg = window.Telegram?.WebApp; const t = U.promo.texts.close[st.pick.close][1]; if (!tg?.initData) return copy(t); tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link())}&text=${encodeURIComponent(t)}`); }
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 1700); haptic('light'); }
function haptic(k) { const h = window.Telegram?.WebApp?.HapticFeedback; try { k === 'success' ? h?.notificationOccurred('success') : h?.impactOccurred(k === 'tap' ? 'medium' : 'light'); } catch {} }
function style(v) { const ks = Object.keys(U.styles), i = v[0] === '=' ? +v.slice(1) : Math.min(4, Math.max(0, ks.indexOf(st.style) + +v)); st = { ...st, style: ks[i] }; save();
  const r = $('#body'); r.querySelector('.trk').style.transform = `translateX(${-i * 620}px)`; r.querySelectorAll('.sty').forEach((e, j) => e.classList.toggle('on', i === j)); r.querySelectorAll('.dots button').forEach((e, j) => e.classList.toggle('on', i === j)); r.querySelector('.car>.vt').textContent = `${i + 1} / 5`; pre(img('bg-villa-' + ks[i])); }

// ---------- нажатия ----------
stage.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-toast]'), d = t?.dataset;
  if (d) {
    if ('back' in d) return back(); if ('copylink' in d) return copy('', U.toast.link); if (d.look) return look(d.look); if (d.toast === 'one') return toast(U.coast5.one.replace('{n}', st.plot)); if ('close' in d) return closeOver(); if ('new' in d) return restart();
    if (d.tab) return openTab(d.tab); if (d.toast) return toast(U.toast[d.toast]); if (d.copy) { const [g, i] = d.copy.split(':'); return copy(U.promo.texts[g][i][1]); }
    if ('watch' in d) { if ($('#over').classList.contains('on')) { st = { ...st, watchOn: true }; save(); return openTab('inventory'); } if (typing) return typing(); return press(1); }
    if ('net' in d) { t.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); return; }
    if (d.style && stage.dataset.kind === 'styles') return style(d.style);
    if (d.pick) { const g = story.nodes[id].art; st = { ...st, pick: { ...st.pick, [g]: +d.pick } }; t.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); return save(); }
    if (d.b !== undefined && (stage.classList.contains('done') || story.nodes[id]?.buttons[+d.b]?.to === 'LOCK')) return press(+d.b);
  }
  if (typing) typing();   // касание экрана показывает текст целиком
});
$('#news').addEventListener('click', goBuild);
let x0 = null; stage.addEventListener('pointerdown', e => x0 = e.target.closest('[data-swipe]') ? e.clientX : null);
addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) (stage.dataset.kind === 'coast' ? look : style)(e.clientX < x0 ? '1' : '-1'); x0 = null; });

// ---------- сохранение и Telegram ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, id, st, hist: hist.slice(-60) })); } catch {} }
function restore() {
  if (q.has('s')) { const p = pathTo(q.get('s'), story); if (p) { id = p.id; st = p.s; hist = p.hist; return; } }
  if (q.has('new') || q.has('s')) return;
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v === 2 && (story.nodes[d.id] || d.id === 'END')) { id = d.id; st = { ...START(), ...d.st }; hist = d.hist || []; } } catch {}
}
function tgBack() { const b = window.Telegram?.WebApp?.BackButton; try { hist.length || $('#over').classList.contains('on') ? b?.show() : b?.hide(); } catch {} }
function telegram() {
  const tg = window.Telegram?.WebApp; if (!tg) return false;
  try { tg.ready(); tg.expand(); tg.setHeaderColor?.('#0a1220'); tg.setBackgroundColor?.('#0a1220'); if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); tg.BackButton?.onClick(back); tg.onEvent?.('viewportChanged', fit); } catch {}
  const u = tg.initDataUnsafe?.user; if (u) { user = { name: u.username || u.first_name, photo: u.photo_url || user.photo, id: u.id }; names(); if (story.nodes[id]) head(story.nodes[id]); }
  tgBack(); return true;
}
fit(); addEventListener('resize', () => { const h = H; fit(); if (stage.dataset.kind === 'map' && h !== H) { last = null; show(true); } });
restore(); if (!telegram()) { let n = 0; const t = setInterval(() => (telegram() || ++n > 40) && clearInterval(t), 250); }
shown.oasis = st.oasis; shown.me = st.me;
if (id === 'END') { setBg('club'); head({ scene: 17, kind: 'summary', id }); money('oasis', st.oasis); money('me', st.me); finish(); } else show();
window.__game = { get id() { return id; }, get st() { return st; }, story, press, get done() { return stage.classList.contains('done') && !busy; } };
