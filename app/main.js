import { BOT, APP, CHANNEL, SITE, LANG, CPS, PAUSE } from './config.js?v=8e0b2de9';
import { START, COST, go, can, pct, estPct, ready, priced, step, focus, clock, variant, pathTo } from './engine.js?v=8e0b2de9';
import { make, img, num, ICON, ORDER5 } from './screens.js?v=8e0b2de9';
import { alive, mouth, snap } from './puppet.js?v=8e0b2de9';
import { toggle, musicOn } from './music.js?v=8e0b2de9';

const $ = s => document.querySelector(s), stage = $('#stage');
const VER = '8e0b2de9'; const load = u => fetch(u + '?v=' + VER).then(r => { if (!r.ok) throw Error(u); return r.json(); });
const q = new URLSearchParams(location.search), KEY = 'dreamway-day1';
const speak = n => n.kind === 'building' && ready(st) ? U.builtSay : n.kind === 'estimating' && priced(st) ? U.estSay : text[`${n.id}.text` + (n.by ? '.' + variant(n.by, st) : '')] || '';
const [story, text, U] = await Promise.all([load('scenario/day1.json'), load(`locales/${LANG}.json`), load(`locales/ui.${LANG}.json`)]);
const V = make(U, k => sub(text[k]));
let user = { name: U.demoName, photo: img('avatar'), id: '' }, st = START(), id = story.start, hist = [], H = 1688, net = {}, grp = 'close', busy = false, token = 0, typing = null;
const speed = +q.get('speed') || 1; clock.build /= speed; clock.est /= speed;
const wait = ms => new Promise(r => setTimeout(r, ms / speed));

// ---------- размеры: макет 780 точек в ширину, высота подстраивается под телефон ----------
// В полноэкранном режиме сверху остаются часы телефона и две кнопки Telegram: игра сдвигает шапку под них (--t), фон идёт до самого верха.
const tgApp = () => window.Telegram?.WebApp;
function fit() {
  const tg = tgApp(), w = innerWidth, h = innerHeight, full = tg?.isFullscreen, top = full ? (tg.safeAreaInset?.top || 0) + (tg.contentSafeAreaInset?.top || 0) : 0;
  const k = Math.min(w / 780, (h - top) / (1360 - (top ? 82 : 0))), t = top ? Math.max(0, Math.round(top / k) - 82) : 0;
  const all = Math.round(Math.min(h / k, 1860 + t)); H = all - t;
  stage.style.cssText = `height:${all}px;--t:${t}px;--u:${top ? 82 : 0}px;transform:translate(${(w - 780 * k) / 2}px,${Math.max(0, (h - all * k) / 2)}px) scale(${k})`;
  stage.classList.toggle('short', H < 1500); stage.classList.toggle('full', !!top);
}
function refit() { const h = H; fit(); if (stage.dataset.kind === 'map' && h !== H && stage.classList.contains('done')) { last = null; show(true); } }

// ---------- текст ----------
function sub(t) {
  return t.replace(/\{(\w+)\}/g, (_, k) => k === 'name' ? user.name : k === 'style' ? U.styles[st.style][0] : k === 'detail' ? U.detail[st.detail] : k === 'oasis' ? num(st.oasis) : k === 'v' ? st.villas : k === 'n' ? st.plot : k === 'price' ? num(COST[st.plot]) : k === 'pct' ? Math.floor(pct(st)) : k === 'est' ? Math.floor(estPct(st)) : _);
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
    const end = () => { cancelAnimationFrame(raf); typing = null; mouth(''); draw(el, t, t.length, mk); el.classList.add('full'); res(); };
    if (instant || !t) return end();
    typing = end; draw(el, t, 0, mk); due += 250 / speed;
    const tick = now => {
      let moved = false;
      while (now >= due && n < t.length) { const c = t[n++]; moved = true; due += (1000 / CPS + (/\s/.test(t[n] || '') ? PAUSE[c] || 0 : 0)) / speed; }
      if (n >= t.length) return end();
      if (moved) { draw(el, t, n, mk); mouth(due - now > 1000 / CPS / speed * 2 ? '' : t[n - 1]); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}

// ---------- шапка и счета ----------
const shown = { oasis: 0, me: 0 };
function head(n) {
  const on = n.scene >= 5 && !n.kind.startsWith('promo'), h = $('#head');
  if (!h.firstChild) h.innerHTML = `<div class="pl"><img alt=""><div><small>${U.status}</small><b></b></div></div><div class="ac" data-ac="oasis" data-home><img src="${img('oasis')}" alt=""><b></b><img class="coin" src="${img('coin')}" alt=""><em>${U.dmc}</em></div><div class="ac" data-ac="me"><img src="${img('i-wallet')}" alt=""><b></b><img class="coin" src="${img('coin')}" alt=""><em>${U.dmc}</em></div>`;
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
  return { s: st, H, sub, hl, canBack: hist.length > 0, pos: i + 1, len: ids.length, prev: n.kind === 'phone' ? ids.slice(0, i).filter(x => story.nodes[x].kind === 'phone' && (from ? +x.slice(2) >= 8 : true)).slice(-2) : [], net: g => net[g] || U.promo.first[g] }; };
const FRESH = new Set(['14.0', '14.g', '15.6', '15.10']);   // отсюда назад не возвращаемся: другие виллы за это время ушли вперёд
let last = null;   // предыдущий экран: если вид тот же, меняется только текст, без затемнения
async function show(instant) {
  if (FRESH.has(id)) hist = [];
  const my = ++token, n = story.nodes[id], c = ctx(n), b = V.board(n, c), same = last && last.kind === n.kind && last.who === n.who;
  stage.classList.remove('done'); stage.dataset.id = id; stage.dataset.kind = n.kind;
  setBg(V.bg(n, st)); const cab = n.kind === 'cab', who = cab ? n.who : '';
  stage.classList.toggle('dim', !cab && !['boarding', 'flight', 'map', 'watch'].includes(n.kind)); stage.classList.toggle('cabin', cab);
  const npc = $('#npc'); if (npc.dataset.who !== who) { npc.dataset.who = who; npc.innerHTML = who ? `<img src="${img('npc-' + who)}" alt="">` : ''; }
  $('#slot').className = cab ? 'on' : '';
  const body = $('#body'); if (!(n.kind === 'phone' && c.prev.at(-1) === last?.id && phoneAdd(body, n, c))) { body.innerHTML = V.body(n, c); body.className = 'k-' + n.kind + (same ? ' still' : ''); }
  head(n); if (n.id !== '4.5') { money('oasis', st.oasis); money('me', st.me); } tabs(n, st); boardIn(b); names(); extras(n); last = n; save(); tgBack();
  for (const x of n.buttons) { const t = x.to === 'LOCK' || !can(x, st) ? null : story.nodes[go(x, st)[0]]; if (t) preload(t); }
  if (who) alive($('#npc img'), who); else if (n.who && n.who !== 'system') alive(body.querySelector('.talk .face img, .pt .face img, .psh .face img'), n.who); mouth('');
  const says = [...body.querySelectorAll('.say')], el = says.at(-1), jobs = [progress(body, instant)];
  if (n.kind === 'teamchat') jobs.push(chat(says, sub(speak(n)).split(' // '), instant, my));
  else if (el) jobs.push(type(el, sub(speak(n)), instant));
  await Promise.all(jobs); if (my !== token) return;
  if (n.id === '4.5') { shown.oasis = 0; money('oasis', 0); $('#head').classList.add('pop'); await wait(300); await money('oasis', 25000, true); if (my !== token) return; }
  stage.classList.add('done'); busy = false;
}
// чат команды: сообщения приходят одно за другим сами
async function chat(els, texts, instant, my) {
  for (const [i, el] of els.entries()) { if (i && !instant) await wait(650); if (my !== token) return; const m = el.parentNode; els[i - 1]?.parentNode.classList.remove('now'); m.classList.add('now', 'on'); await type(el, texts[i], instant); if (my !== token) return; }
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
  if (n.kind === 'coast') look(); if (n.kind === 'building' || n.kind === 'estimating') live();
  if (n.kind === 'link') { $('[data-link]').textContent = link().replace('https://', ''); }
  stage.classList.toggle('free', n.scene === 14 || n.scene === 15); stage.classList.toggle('nohead', !$('#head').classList.contains('on')); stage.classList.toggle('folder', n.kind === 'promo');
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
  if (n.kind === 'share' && b.do.includes('sent')) send('close', 'tg');
  if (id === '16.5' && i === 1 && CHANNEL) openTg('https://t.me/' + CHANNEL);
  const old = [id, st], [to, s2] = go(b, st), gift = b.do.some(e => e.startsWith('item:'));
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

// ---------- сметы и стройки идут по часам, даже когда игрок в другом месте ----------
let newsJob = 0, newsT;
const mmss = s => `${String(s / 60 | 0).padStart(2, 0)}:${String(s % 60).padStart(2, 0)}`, tell = (k, what) => { st = { ...st, job: { ...st.job, [k]: { ...st.job[k], told: what } } }; save(); };
function live() {
  const n = story.nodes[id]; if (!n) return;
  const box = $('#body [data-build]'), j = st.job[st.plot];
  if (box && j) {
    const est = n.kind === 'estimating', p = est ? estPct(st) : pct(st), done = p >= 100, P = U.panel[id], i = Math.min(4, p / 20 | 0); box.querySelector('strong').textContent = Math.floor(p) + '%';
    const sec = Math.ceil((100 - p) / 100 * (est ? clock.est : clock.build) * speed / 1000); box.querySelector('.timer b').textContent = mmss(sec);
    box.querySelectorAll('.cell').forEach((e, k) => { e.classList.toggle('on', p >= (k + 1) * 20 - .01); e.classList.toggle('cur', !done && k === i); });
    box.querySelector('.note').textContent = done ? P[4] : P[2].replace('{i}', i + 1).replace('{stage}', U.stages[i][1]).replace('{mat}', U.mats[i][1].toLowerCase());
    if (done !== box.classList.contains('ok') || !box.dataset.on) { box.dataset.on = 1; box.classList.toggle('ok', done); const ch = box.querySelector('.ch .chip'); ch.textContent = done ? P[3] : P[1]; ch.classList.toggle('ok', done); box.querySelector('.timer').style.display = done ? 'none' : '';
      if (done) { if (!est) { const im = box.querySelector('.pic>img'); im.src = img('done-' + st.style); im.animate([{ opacity: .2 }, { opacity: 1 }], 600); } haptic('success'); const w = est ? 'est' : 'built'; if (j.told !== w) { tell(st.plot, w); if (stage.classList.contains('done')) type($('#body .say'), sub(speak(n))); } } }
  } else document.querySelectorAll('#body [data-live]').forEach(e => { const k = e.dataset.live, t = k === 'map' ? V.mapLine(st) : V.stepText(+k, st); if (e.textContent !== t) { e.textContent = t; if (k !== 'map' && n.kind === 'coast') { const im = e.closest('.sty').querySelector('img'), s = img(V.pic5(+k, st)); if (!im.src.endsWith(s)) im.src = s; if (+k === st.look) { const a = $('#body .ca'), h = V.coastActs(n, st); if (a.innerHTML !== h && a.dataset.h !== h) { a.dataset.h = h; a.innerHTML = h; } } } } });
  if (![14, 15].includes(n.scene) || $('#news').classList.contains('on') || $('#over').classList.contains('on')) return;
  for (const k of Object.keys(st.job)) {
    const x = step(st, +k), w = x === 'ready' ? 'built' : x === 'priced' && st.job[k].at === '15.6' ? 'est' : ''; if (!w || st.job[k].told === w) continue; if (+k === st.plot && /^(M|C)\.ready$|^B\.est$/.test(id)) { tell(k, w); continue; }
    tell(k, w); newsJob = +k; const who = w === 'est' ? 'anna' : st.watchOn ? 'mike' : 'monica', b = $('#news');
    b.innerHTML = `<span class="face f-${who}"><img src="${img('npc-' + who)}" alt=""></span><div><b>${U.who[who][0]}</b>${sub((w === 'est' ? U.estReady : U.ready).replace('{n}', k))}</div>`; b.className = 'on'; haptic('success'); clearTimeout(newsT); newsT = setTimeout(() => b.className = '', 7000); break;
  }
}
setInterval(live, 300);
// быстрый переход в свободном режиме: к вилле из сообщения, к участкам, на карту
function jump(to, fx = []) {
  const n = story.nodes[id]; if (!n || busy && !typing && !stage.classList.contains('done')) return; token++; typing = null; mouth(''); $('#news').className = ''; $('#over').className = '';
  hist.push([id, st]); [id, st] = go({ to, do: fx }, st); stage.classList.remove('done'); busy = true; boardOut(V.board(story.nodes[id], ctx(story.nodes[id]))?.key).then(() => show());
}
const goBuild = () => { if ([14, 15].includes(story.nodes[id]?.scene) && st.job[newsJob]) jump('?job', ['plot:' + newsJob]); };
const homeOk = () => { const n = story.nodes[id]; return !!n && ([14, 15, 19].includes(n.scene) || n.scene === 13 && st.item.includes('folder')); };
const home = () => homeOk() ? jump('?hub') : toast(U.toast.home);

async function back() {
  if ($('#over').classList.contains('on')) return closeOver();
  if (!hist.length || busy && !typing) return; token++; typing = null; busy = true; [id, st] = hist.pop(); last = null; await boardOut(V.board(story.nodes[id], ctx(story.nodes[id]))?.key); show(true);
}
function finish() {
  id = 'END'; save(); token++; $('#tabs').className = ''; $('#body').className = 'k-end in'; $('#body').innerHTML = `<div class="mid"><div class="box end"><h3>${U.end[0]}</h3><button class="btn" data-new>${U.end[1]}</button></div></div>`; stage.classList.add('done'); busy = false;
}
function restart() { st = START(); id = story.start; hist = []; last = null; shown.oasis = shown.me = 0; busy = true; show(); }

// ---------- разделы, приглашения ----------
function openTab(k) { if (!$(`[data-tab=${k}]`).classList.contains('op')) return toast(U.toast.tab); if (k === 'marketing' && stage.dataset.kind === 'promo') return; if (k === 'inventory' && st.fresh) { st = { ...st, fresh: 0 }; save(); $('[data-tab=inventory] q')?.classList.remove('new'); } page(k); }
function page(k) { const o = $('#over'); o.innerHTML = V.page(k, st, grp, net[grp] || U.promo.first[grp], homeOk()); o.className = 'on'; o.dataset.k = k; tgBack(); }
function closeOver() { $('#over').className = ''; tgBack(); }
const link = () => BOT ? `https://t.me/${BOT}${APP ? '/' + APP : ''}?startapp=ref_${user.id || 'demo'}` : location.origin + location.pathname;
const card = g => `${SITE}go/${g}.html?r=${user.id || 'demo'}`;   // страница-приглашение: у неё соцсеть сама берёт картинку, а человека она ведёт в бота
async function copy(t, note = U.toast.copied) { t = t ? t + '\n\n' + link() : link(); const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length); try { document.execCommand('copy'); } catch {} a.remove(); }; if (note) toast(note); try { await navigator.clipboard.writeText(t); } catch { old(); } }
const openTg = u => { const tg = tgApp(); tg?.initData ? tg.openTelegramLink(u) : window.open(u, '_blank'); }, openWeb = u => { const tg = tgApp(); tg?.initData ? tg.openLink(u) : window.open(u, '_blank'); };
// отправка: текст всегда уже скопирован, дальше — в выбранную соцсеть
function send(g, to) {
  const tg = tgApp(), t = U.promo.texts[g][Math.max(0, st.pick[g])][1], u = encodeURIComponent(card(g)), e = encodeURIComponent(t);
  if (to !== 'tg') copy(t);
  if (to === 'tg') openTg(`https://t.me/share/url?url=${u}&text=${encodeURIComponent('\n' + t)}`);
  else if (to === 'story') { if (!tg?.initData || !tg.shareToStory || !tg.isVersionAtLeast('7.8')) return toast(U.toast.story); tg.shareToStory(`${SITE}assets/share/${g}-story.jpg`, { text: `${t}\n${link()}`.slice(0, 200) }); }
  else openWeb(to === 'vk' ? `https://vk.com/share.php?url=${u}&comment=${e}` : to === 'fb' ? `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${e}` : 'https://www.instagram.com/');
}
function saveShot(g) {
  const tg = tgApp(), url = `${SITE}assets/share/${g}-post.jpg`, file_name = `oasis-${g}.jpg`; toast(U.toast.saved);
  if (tg?.initData && tg.isVersionAtLeast?.('8.0') && tg.downloadFile) return tg.downloadFile({ url, file_name });
  const a = document.createElement('a'); a.href = `assets/share/${g}-post.jpg`; a.download = file_name; document.body.append(a); a.click(); a.remove();
}
function refolder(g) {   // папка на месте: меняются только отметки, картинка и подписи
  if ($('#over').classList.contains('on')) return page('marketing');
  const r = $('#body .pk'), x = document.createElement('div'); x.innerHTML = V.folder(g, st, net[g] || U.promo.first[g]);
  for (const s of ['.txs', '.nets', '[data-go]', '.tip']) r.querySelector(s).replaceWith(x.querySelector(s));
}
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 1700); haptic('light'); }
function haptic(k) { const h = window.Telegram?.WebApp?.HapticFeedback; try { k === 'success' ? h?.notificationOccurred('success') : h?.impactOccurred(k === 'tap' ? 'medium' : 'light'); } catch {} }
function style(v) { const ks = Object.keys(U.styles), i = v[0] === '=' ? +v.slice(1) : Math.min(4, Math.max(0, ks.indexOf(st.style) + +v)); st = { ...st, style: ks[i] }; save();
  const r = $('#body'); r.querySelector('.trk').style.transform = `translateX(${-i * 620}px)`; r.querySelectorAll('.sty').forEach((e, j) => e.classList.toggle('on', i === j)); r.querySelectorAll('.dots button').forEach((e, j) => e.classList.toggle('on', i === j)); r.querySelector('.car>.vt').textContent = `${i + 1} / 5`; pre(img('bg-villa-' + ks[i])); }

// ---------- нажатия ----------
stage.addEventListener('click', e => {
  const t = e.target.closest('button,a,[data-toast],[data-home]'), d = t?.dataset;
  if (d) {
    if ('back' in d) return back(); if ('copylink' in d) return copy('', U.toast.link); if (d.look) return look(d.look); if ('close' in d) return closeOver(); if ('new' in d) return restart();
    if (d.tab) return openTab(d.tab); if (d.toast) return toast(U.toast[d.toast]); if ('home' in d) return home(); if ('plots' in d) return jump('14.g'); if ('snd' in d) { const on = toggle(); t.classList.toggle('off', !on); return toast(U.music[on ? 0 : 1]); }
    const G = $('#over').classList.contains('on') ? grp : story.nodes[id]?.art;
    if (d.pick) { const [g, i] = d.pick.split(':'); st = { ...st, pick: { ...st.pick, [g]: +i } }; save(); copy(U.promo.texts[g][i][1]); haptic('tap'); return refolder(g); }
    if (d.net) { net[G] = d.net; haptic('light'); return refolder(G); }
    if (d.save) return saveShot(d.save);
    if (d.go) { const g = d.go; if (st.pick[g] < 0) st = { ...st, pick: { ...st.pick, [g]: 0 } }; haptic('tap'); if (st.link) st = { ...st, sent: true }; save(); refolder(g); return send(g, net[g] || U.promo.first[g]); }
    if (d.grp) { if ($('#over').classList.contains('on')) { grp = d.grp; return page('marketing'); } const to = { close: '19.1', known: '19.2', random: '19.3' }[d.grp]; return to === id ? 0 : jump(to); }
    if ('watch' in d) { if ($('#over').classList.contains('on')) { st = { ...st, watchOn: true }; save(); return openTab('inventory'); } if (typing) return typing(); return press(1); }
    if (d.style && stage.dataset.kind === 'styles') return style(d.style);
    if (d.b !== undefined && (stage.classList.contains('done') || story.nodes[id]?.buttons[+d.b]?.to === 'LOCK')) return press(+d.b);
  }
  if (typing) typing();   // касание экрана показывает текст целиком
});
$('#news').addEventListener('click', goBuild);
let x0 = null; stage.addEventListener('pointerdown', e => x0 = e.target.closest('[data-swipe]') ? e.clientX : null);
addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) (stage.dataset.kind === 'coast' ? look : style)(e.clientX < x0 ? '1' : '-1'); x0 = null; });

// ---------- сохранение и Telegram ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 3, id, st, hist: hist.slice(-60) })); } catch {} }
function restore() {
  if (q.has('s')) { const p = pathTo(q.get('s'), story); if (p) { id = p.id; st = p.s; hist = p.hist; return; } }
  if (q.has('new') || q.has('s')) return;
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v === 3 && (story.nodes[d.id] || d.id === 'END')) { id = d.id; st = { ...START(), ...d.st }; hist = d.hist || []; } } catch {}
}
function tgBack() { const b = window.Telegram?.WebApp?.BackButton; try { hist.length || $('#over').classList.contains('on') ? b?.show() : b?.hide(); } catch {} }
function telegram() {
  const tg = tgApp(); if (!tg) return false;
  try {
    tg.ready(); tg.expand(); tg.setHeaderColor?.('#0a1220'); tg.setBackgroundColor?.('#0a1220'); if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); tg.BackButton?.onClick(back);
    for (const e of ['viewportChanged', 'fullscreenChanged', 'safeAreaChanged', 'contentSafeAreaChanged']) tg.onEvent?.(e, refit);
    if (tg.isVersionAtLeast?.('8.0') && ['ios', 'android', 'android_x'].includes(tg.platform)) { tg.requestFullscreen?.(); tg.lockOrientation?.(); }   // на весь экран, без полосы Telegram сверху
  } catch {}
  const u = tg.initDataUnsafe?.user; if (u) { user = { name: u.username || u.first_name, photo: u.photo_url || user.photo, id: u.id }; names(); if (story.nodes[id]) head(story.nodes[id]); }
  tgBack(); refit(); return true;
}
fit(); addEventListener('resize', refit); $('#snd').classList.toggle('off', !musicOn());
restore(); if (!telegram()) { let n = 0; const t = setInterval(() => (telegram() || ++n > 40) && clearInterval(t), 250); }
shown.oasis = st.oasis; shown.me = st.me;
if (id === 'END') { setBg('club'); head({ scene: 17, kind: 'summary', id }); money('oasis', st.oasis); money('me', st.me); finish(); } else show();
window.__game = { get id() { return id; }, get st() { return st; }, story, press, snap, get done() { return stage.classList.contains('done') && !busy; } };
