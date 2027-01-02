// День третий: планёрка, планшет управления, четыре виллы (первая лично, остальные можно поручить с планшета), вечер с Кэти, «Жители», свободная ночь.
// Кадры и реплики — в scenario/day3.src.txt, подписи живых экранов — в locales/day3.ui.*.json. Здесь только правила и вид.
import { ICON, LOC, lico, LK, npc, face, tface, plq } from './screens.js?v=eae9e000';
import * as VF from './villafx.js?v=eae9e000';
import { BUILD3, BATCH3, REVIEW, BOT } from './config.js?v=eae9e000';

export function initDay3(A) {
  const P = k => `assets/d3/${k}.webp`, img = A.img, num = A.num, $ = A.$, stage = A.stage;
  const ALL = ['flamingo', 'pearl', 'lagoon', 'graphite', 'neon'], NB = ['flamingo', 'pearl', 'graphite', 'neon'], NO = { flamingo: 4, pearl: 2, lagoon: 1, graphite: 3, neon: 5 };
  const PRICE = { flamingo: 4650, pearl: 4870, graphite: 4920, neon: 4790 }, QTY = { flamingo: [132, 70, 70, 34, 20], pearl: [145, 76, 70, 30, 20], graphite: [140, 72, 88, 24, 24], neon: [130, 82, 74, 22, 22] };   // бетон, стекло, металл, дерево, эко-пластик
  const KV = 'flamingo';   // первый житель от Кэти занимает первую свободную виллу: Фламинго, Жемчужина, Графит, Неон — по порядку
  const PRIZE = 100, coin = `<img class="coin" src="${img('coin')}" alt="">`;
  let N = null, T = null, U = null, R = null, open = false, tk = 0, clock = 0, over = null, shownAt = 0, frame = '', nightAt = 0, plot = 0, Q = null, cam = 0;
  // v: 0 свободен · 1 проект одобрен · 2 смета оплачена · 3 в стройке или в очереди · 4 построена · 5 принята
  const D0 = () => ({ at: 'a1.1', hist: [], v: {}, pn: 0, cur: null, want: null, batch: null, bs: [], due: [], inbox: [], mood: { a: 0, t: 0, d: 0 }, lm: 't', talk: {}, ph: 'day', task: 0, pari: 0, inv: 0, ks: 0, ops: [], done: {} });
  const S = () => A.st.d3, set = p => { A.st = { ...A.st, d3: { ...S(), ...p } }; A.save(); };
  const v = s => s === 'lagoon' ? 5 : S().v[s] || 0, setV = (s, x) => set({ v: { ...S().v, [s]: x } });
  const cnt = () => NB.filter(s => v(s) === 5).length, free = () => NB.filter(s => !v(s) && s !== S().cur && !(S().batch?.list || []).includes(s));
  const nm = s => U.names[s], f = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? _);
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const txt = t => esc(t).replace(/@name/g, '@' + esc(A.user().name));
  const sum = (n, sign = '') => `<span class="sum"><b>${sign}${num(n)}</b>${coin}<em>DMC</em></span>`;
  const btn = (t, go, cls = '') => `<button class="btn ${cls}" data-go="${go}">${esc(t)}</button>`;
  const act = (t, a, cls = '') => `<button class="btn ${cls}" data-act="${a}">${esc(t)}</button>`;
  const say = '<div class="say"></div>', base = k => k.split('~')[0];
  const ownTree = () => (A.st.coast?.owned || []).length > 0;
  const allBuilt = () => cnt() === 4, ready = () => NB.filter(s => v(s) === 4), mats = s => A.mats.map((m, i) => [m[0], m[1], QTY[s][i], m[3]]);
  const bOf = s => S().bs.find(b => b.l.includes(s));

  // ---------- загрузка, начало, продолжение ----------
  async function load() {
    if (N) return; const j = u => fetch(u + '?v=' + A.ver).then(r => { if (!r.ok) throw Error(u); return r.json(); });
    const [s, t, u, r] = await Promise.all([j('scenario/day3.json'), j(`locales/day3.${A.lang}.json`), j(`locales/day3.ui.${A.lang}.json`), j('data/res.json')]); await A.coast.load(); N = s.nodes; for (const n of Object.values(N)) n.art = n.art || '-'; T = t; U = u; R = r;
  }
  function reset() {
    const b = A.st.d3base || { me: A.st.me, oasis: A.st.oasis, owned: A.st.coast?.owned || [] }, tk = k => (A.st[k] || []).filter(x => x !== 'villas4' && x !== 'settle');
    A.st = { ...A.st, d3base: b, me: b.me, oasis: 20220, stage: 4, task: tk('task'), done: tk('done'), tab: [...new Set([...(A.st.tab || []), 'deals', 'inventory', 'finance'])], coast: { ...(A.st.coast || { cart: [], orders: 0 }), cart: [], owned: b.owned, built: [] }, d3: D0() }; A.save();
  }
  async function start(o = {}) {
    await load(); LK.d = 3; if (!S()?.bs || o.fresh) reset(); open = true; stage.classList.add('d3'); clearInterval(clock); clock = setInterval(tick, 400); setTimeout(() => A.coast.warm(), 3500); A.money(); closeNote(); frame = '';
    if (o.at) jump(o.at); else show(S().at);
  }
  function stop() { open = false; tk++; clearInterval(clock); VF.stop(); closeNote(); sheet(); stage.classList.remove('d3', 'd3bare'); $('#bg').dataset.k = ''; $('#bg').innerHTML = ''; $('#slot').className = ''; A.npc(''); }
  // сразу нужный экран (проверка): вечер и ночь — со всеми построенными виллами
  function jump(id) {
    const eve = /^b|^@(res|people|rev|end|shore|looks)/.test(id), all = eve || /^a9|^@day/.test(id); reset();
    if (!/^a[12]\./.test(id)) A.st = { ...A.st, me: A.st.me + 2150, task: [...A.st.task, 'villas4', 'settle'] };
    if (all) { A.st = { ...A.st, oasis: 990, me: A.st.me + 400, done: [...A.st.done, 'villas4'], coast: { ...A.st.coast, built: NB.slice() } }; set({ v: Object.fromEntries(NB.map(s => [s, 5])), task: 2, pn: 4 }); }
    if (/^b12|^@(people|shore|end)/.test(id)) set({ ph: 'night', pari: 1 }); else if (eve) set({ ph: 'eve' });
    if (id === '@day') id = '@map'; set({ at: id }); A.money(); show(id);
  }

  // ---------- переходы ----------
  const topMood = () => { const m = S().mood, b = Math.max(m.a, m.t, m.d); return m[S().lm] === b ? S().lm : ['a', 't', 'd'].find(k => m[k] === b); };
  async function go(id, o = {}) {
    if (!open || !id) return; const my = tk;
    if (id.startsWith('@mood:')) id = 'b' + id.slice(6) + { a: 'а', t: 'б', d: 'в' }[topMood()];
    if (/^@(shop|home|cam)/.test(id)) { const [k, s] = id.slice(1).split(':'); return shop(k === 'shop' ? 'shop' : 'home', null, s, k === 'cam'); }
    if (id === '@share') return share();
    if (id === '@rev' && !REVIEW) id = '@end';
    stage.classList.remove('done');
    // бретелька упала — Кэти всегда возвращает её рукой, какая бы реплика ни шла дальше
    const nx = N[id]?.art ? base(N[id].art) : ''; if (frame === 'k17' && nx !== 'k18') { await strap(); if (my !== tk) return; }
    if (!o.back) { const h = S().at !== id ? [...S().hist, S().at].slice(-30) : S().hist; set({ at: id, hist: o.clear ? [] : h }); } else set({ at: id });
    await A.boardOut(N[id]?.kind === 'cab' && N[id].art !== '-' ? id : null); if (my !== tk) return; show(id);
  }
  const toMap = () => S().ph !== 'eve' && /^@(pad|fin|team|club|site|vis|and|pick|proj|ann|smeta|mik|bye|inside|shore|people|charge)/.test(S().at);   // запасной выход: с любого экрана дня всегда можно вернуться на карту
  function back() {
    if (over) { if (over.later) closeNote(); return true; } if (sheetEl) { sheet(); return true; }
    const h = S().hist.slice(); if (!h.length) { if (!toMap()) return false; go('@map', { back: 1 }); return true; } const id = h.pop(); set({ hist: h }); go(id, { back: 1 }); return true;
  }
  function fx(list) {
    for (const e of list || []) { let m; if (m = e.match(/^(me|oasis)([+-])(\d+)$/)) A.st = { ...A.st, [m[1]]: A.st[m[1]] + (m[2] === '+' ? 1 : -1) * +m[3] };
      else if (m = e.match(/^deal:(\w+)$/)) A.st = { ...A.st, task: [...new Set([...A.st.task, m[1]])] };
      else if (m = e.match(/^mood:(\w)$/)) set({ mood: { ...S().mood, [m[1]]: S().mood[m[1]] + 1 }, lm: m[1] }); else set({ [e]: 1 }); }
    A.save();
  }

  // ---------- картинка на весь экран ----------
  const CAM = { m: 'translate(-22px,-480px) scale(1.5)', t: 'translate(-94px,-96px) scale(1.24)', d: 'translate(-336px,-790px) scale(1.913)', l: 'translate(-60px,-40px) scale(1.654)', r: 'translate(-250px,-40px) scale(1.654)' };
  const TOPS = /^(k0|k1|k2|k3[01]|f|dream|sofa|dawn|c0)/;   // кадры вечера: лицо сверху, низ под реплику
  function pic(key, o = {}) {
    const b = $('#bg'), [k, cam] = (key || '').split('~'), id = 'd3:' + k + (o.dim || ''); frame = k;
    if (!key) { if (b.dataset.k !== 'd3:') { b.dataset.k = 'd3:'; b.innerHTML = ''; } return Promise.resolve(); }
    const tf = CAM[cam] || 'none';
    if (b.dataset.k === id) { const i = b.lastElementChild?.querySelector('.fi'); if (i) i.style.transform = tf; return Promise.resolve(); }
    b.dataset.k = id; b.querySelectorAll('.air3').forEach(e => e.remove()); const calm = b.lastElementChild; A.unscene(calm); const w = document.createElement('div'); w.className = 'fr' + (TOPS.test(k) ? ' tp' : '') + (o.dim ? ' dm' : '') + (k === 'f12' ? ' glt' : ''); const src = o.src || P(k);
    w.innerHTML = `<div class="fi ${o.cls || ''}" style="transform:${tf}"><img src="${src}" alt="">${k === 'k21' ? `<video src="assets/d3/robot.mp4" muted playsinline autoplay></video>` : ''}${glow(k)}</div>${k === 'club' && !o.dim ? A.air : ''}`; b.append(w);
    const im = w.querySelector('img'); return Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(() => { w.classList.add('on'); if (w.isConnected && b.dataset.k === id && !o.src && !o.dim) A.scene(w.querySelector('.fi'), k, im, TOPS.test(k)); setTimeout(() => { while (b.children.length > 1 && b.firstElementChild !== w) b.firstElementChild.remove(); }, 1100 / A.speed()); });
  }
  // живой свет в кадрах гостиной: лампа, свеча, лунная дорожка
  const glow = k => /^(k06|k07|k08|k09|k11|k16|k17|k18|k20|k25|f39|f40|f41|f42|f43|sofa)$/.test(k) ? '<i class="glx3 lamp"></i><i class="glx3 moon"></i>' : /^(k02|k03|k03k|k21)$/.test(k) ? '<i class="glx3 lamp"></i>' : /^(k13|k14|k30|k31)$/.test(k) ? '<i class="glx3 lamp2"></i>' : k === 'f44' || k === 'dream' ? '<i class="glx3 moon m2"></i>' : /^k3[3-7]$/.test(k) ? '<i class="glx3 lampc"></i>' : '';
  async function strap() { $('#body').classList.add('away'); const w = new Image(); w.src = P('k18'); await Promise.race([w.decode().catch(() => {}), new Promise(r => setTimeout(r, 6000))]); await pic('k18'); A.haptic('light'); await A.wait(2100); $('#body').classList.remove('away'); }

  // ---------- общий вид экрана ----------
  function paint(o) {
    stage.classList.remove('done'); stage.dataset.id = 'D3'; stage.dataset.kind = o.kind; stage.dataset.art = o.art || '';
    stage.classList.toggle('cabin', o.kind === 'cab'); stage.classList.toggle('dim', !!o.dim); stage.classList.toggle('nohead', false);
    const mode = o.head || 'bare'; stage.classList.toggle('d3bare', mode === 'bare'); $('#head').className = 'on' + (mode === 'me' ? ' solo' : '') + (mode === 'bare' ? ' bare' : ''); A.headUser();
    const w = o.who || ''; A.npc(w, o.nk); A.npcBox();
    $('#slot').className = o.kind === 'cab' ? 'on' : ''; VF.stop();
    const b = $('#body'); b.className = 'k-d3 v-' + o.kind + (o.cls ? ' ' + o.cls : '') + (o.still ? ' still' : ''); b.innerHTML = o.html; A.names();
    if (o.kind === 'cab' || o.tabs) A.cabTabs(); else tabs(o.menu); stage.classList.toggle('d3tb', !!o.tabs); A.board(o.board || null); if (w) A.alive($('#npc img'), w); A.mouth(''); shownAt = Date.now(); A.tgBack();
  }
  function tabs(cur) { const t = $('#tabs'); if (!cur) { t.className = ''; t.innerHTML = ''; return; }
    const lock = k => k === 'biz' || k === 'build' && allBuilt() || k === 'people' && S().ph !== 'night' && cur !== 'people'; t.className = 'on menu';
    t.innerHTML = U.menu.map(([k, x]) => `<button class="tb ${k === cur ? 'op cur' : lock(k) ? '' : 'op'}" data-menu3="${k}">${ICON[k]}${lock(k) ? `<u>${ICON.lock}</u>` : ''}<span>${x}</span></button>`).join(''); }
  async function finish(my, el, t, instant) { if (el) await A.type(el, t, instant, instant ? null : A.vfor(t)); if (my !== tk) return false; stage.classList.add('done'); return true; }

  async function show(id, still) {
    const my = ++tk; closeTip(); if ($('#over').classList.contains('on')) A.closeOver(); A.hush(); A.music(id.startsWith('b') || id.startsWith('@res') ? 'deep2' : S().ph === 'night' ? 'deep3' : 'day2');
    const n = N[id];
    if (!n) { const [name, arg] = id.slice(1).split(':'); if (!V[name]) return show(S().ph === 'night' ? 'b12.1' : '@pad'); await V[name](my, arg, still); preload(); return; }
    await K[n.kind](n, my, still); preload(n);
  }
  function preload(n) { for (const b of n?.buttons || []) { const x = N[b.to]; if (x && x.art !== '-' && x.kind !== 'cab' && x.kind !== 'pad' && !/^(club|map|andre|mike)$/.test(x.art)) A.pre(P(base(x.art))); } if (n && base(n.art || '') === 'k17') A.pre(P('k18')); }
  const T_ = n => { let t = T[n.id + '.text'] || ''; if (n.id === 'b12.19' && !S().pari) t = U.morning2; if (n.id === 'b12.5' && S().dr > 1) t = U.dream2; return t === '-' ? '' : t; };
  const hid = (n, b) => b.to === 'b12.4' && (S().dr || 0) > 1;   // мысль приходит два раза, потом исчезает
  const label = (n, i) => T[`${n.id}.b${i}`];
  const arrow = n => n.buttons.length === 1 && label(n, 0) === 'Далее';
  const answers = n => { if (arrow(n)) return `<div class="d3ans acts nx"><button class="pg fwd" data-b="0">›</button></div>`; const l = n.buttons.map((b, i) => hid(n, b) ? '' : `<button class="btn alt" data-b="${i}">${esc(label(n, i))}</button>`).filter(Boolean); return `<div class="d3ans acts ${l.length === 2 || l.length > 3 ? 'two' : ''} ${l.length > 4 ? 'many' : ''}">${l.join('')}</div>`; };

  // ---------- кадры сценария ----------
  const K = {
    async say(n, my, still) {
      let a = n.art, k = base(a); if (k === 'k18' && frame !== 'k17' && frame !== 'k18') a = 'k08';   // рука у бретельки только если она упала
      const t = T_(n), empty = /^c-(andre|anna|mike|kati|monica)$/.test(n.who), who = empty && n.who !== 'c-monica' ? '' : U.who[n.who], p = pic(a); if (n.id === 'b14.0') pic('coast5');
      const cam = n.id === 'b2.1' || n.id === 'b14.0';
      paint({ kind: 'say', art: k, tabs: empty, html: `${t ? `<div class="d3say${who || empty ? '' : ' nar'}">${who ? `<h4>${who}</h4>` : ''}<div class="dlg">${say}</div></div>` : ''}${answers(n)}`, still });
      await p; if (my !== tk) return; if (cam && !still) await A.wait(700); if (my !== tk) return;
      await finish(my, $('#body .say'), t, still);
      if (n.id === 'b12.6' && !S().done.k1) later('k1', 3000);
    },
    async watch(n, my, still) {
      const p = pic(n.art, { dim: 1 }); paint({ kind: 'watch3', html: hand(n.who) + answers(n), still }); await p; if (my !== tk) return; await raise($('#body .w3'), still); if (my !== tk) return; if (!still) A.ding(); await finish(my, $('#body .say'), T_(n), still);
    },
    async dream(n, my) { set({ dr: (S().dr || 0) + 1 }); const p = pic(n.art); paint({ kind: 'dream', html: '' }); await p; A.haptic('success'); await A.wait(3600); if (my !== tk) return; stage.classList.add('done'); go(n.buttons[0].to); },
    async fade(n, my, still) { const p = pic(n.art); paint({ kind: 'fade', html: `<div class="d3say nar"><div class="dlg">${say}</div></div>${answers(n)}` }); await p; if (my !== tk) return; $('#bg .fr:last-child')?.classList.add('fadeout'); await finish(my, $('#body .say'), T_(n), still); },
    async club0(n, my) { club(true); await finish(my); },
    async cab(n, my, still) { const a = n.art, k = a.replace('3', ''); await cab(my, n.who, T_(n), { board: a === '-' ? null : { key: k, html: panel(k) }, blink: a, n, still }); },
    async fly(n, my) {   // летательное такси: от виллы к Клабхаусу
      const p = pic('map', { src: img('bg-map'), cls: 'flym' }); paint({ kind: 'fly', html: `<div class="clouds"><i></i><i></i><i></i><i></i></div><div class="fly3"><img src="${img('taxi')}" alt=""></div>` }); await p; A.haptic('light'); await A.wait(4200); if (my !== tk) return; stage.classList.add('done'); go(n.buttons[0].to, { back: 1 });
    },
    async pad(n, my, still) {
      const i = +n.id.slice(3), last = n.buttons[0].to === 'a2.10', same = stage.dataset.kind === 'tablet' && $('#body .d3tour'), len = Object.keys(N).filter(k => k.startsWith('a3.')).length;
      padPaint(T_(n), { still: same, tour: last ? `<div class="d3tour acts"><button class="btn" data-b="0">${esc(label(n, 0))}</button></div>` : `<div class="d3pg d3tour"><span></span><button class="pg" data-go="a3.${i - 1}" ${i === 1 ? 'disabled' : ''}>‹</button><b>${i} / ${len}</b><button class="pg fwd" data-b="0">›</button></div>` });
      if (n.art !== '-') $(`#body [data-hl="${n.art}"]`)?.classList.add('hl'); await finish(my, $('#body .say'), T_(n), still);
    },
  };
  function scrollTo3(sc, el) { const k = stage.getBoundingClientRect().width / 780, e = el.getBoundingClientRect(), bl = el.closest('.rc,.pbx3')?.getBoundingClientRect() || e, tp = (e.bottom - bl.top) / k < sc.clientHeight - 60 ? bl.top : e.top, y = (tp - sc.getBoundingClientRect().top) / k + sc.scrollTop - 24, max = sc.scrollHeight - sc.clientHeight; sc.scrollTo({ top: Math.max(0, Math.min(max, y)), behavior: A.speed() > 3 ? 'auto' : 'smooth' }); }
  const hand = (who, score) => A.hand(who, U.msgOf[who], score);   // рука с часами: фото, имя и текст
  async function raise(w, still) { if (!w) return; void w.offsetWidth; w.classList.add('go'); if (!still) await A.wait(850); }

  // ---------- кабинет ----------
  const star = i => `<i class="stx" style="left:${[12, 74, 44, 22, 84][i]}%;top:${[30, 22, 52, 68, 60][i]}%;animation-delay:${i * .33}s">✦</i>`;
  const BP = { mug: () => `<div class="d3b mugb"><img src="${img('it-mug')}" alt=""></div>`, itog: () => { const [a, b, ...l] = U.board.itog; return `<div class="d3b"><div class="bt"><b>${a}</b><span>${b}</span></div>${l.map(([x, y], i) => `<div class="br r${i}" data-n="${y}"><span>${x}</span>${y.includes('Готово') ? `<b class="ok">${y}</b>` : `<span class="sum ${i === l.length - 1 ? 'up' : ''}"><b>${i === l.length - 1 ? '+' : ''}${y}</b>${coin}<em>DMC</em></span>`}</div>`).join('')}</div>`; },
    row: () => `<div class="d3b pad0"><div class="bt"><b>${U.board.row[0]}</b><span>${U.board.row[1]}</span></div><div class="rowp bst"><img src="${P('row1')}" alt="">${SEG.map(([x, w], i) => i === 2 ? '' : `<u style="left:${x}%;width:${w}%">${[0, 1, 2, 3, 4].map(star).join('')}</u>`).join('')}</div></div>`,
    deals: () => `<div class="d3b"><div class="bt"><b>${U.board.deals[0]}</b><span>${U.board.deals[1]}</span></div>${U.board.deals.slice(2).map(([a, b], i) => `<div class="bdl" style="animation-delay:${.5 + i * .5}s"><i>${i + 1}</i><b>${a}</b><span>${b}</span></div>`).join('')}</div>`,
    tab: () => `<div class="d3b btab"><img src="${img('it-tablet')}" alt=""></div>` };
  const panel = a => BP[a]();
  // цифры на плашке мигают, когда персонаж их называет
  function blinks(my) { const seen = new Set(), t = setInterval(() => { if (my !== tk) return clearInterval(t); const el = $('#body .say'); if (!el) return; let s = ''; for (const x of el.childNodes) { if (x.classList?.contains('hid')) break; s += x.textContent; }
    document.querySelectorAll('#board [data-n]').forEach(e => { const k = e.dataset.n; if (!seen.has(k) && s.includes(k)) { seen.add(k); e.classList.remove('bk3'); void e.offsetWidth; e.classList.add('bk3', 'on'); A.haptic('light'); } }); }, 60); }
  async function cab(my, who, text, o = {}) {   // o.btns — [[подпись, цель или act:…]], o.n — кадр сценария
    pic(who, { src: img('bg-' + who) }); const n = o.n, nx = n ? arrow(n) : o.next;
    const bs = n ? nx ? [] : n.buttons.map((b, i) => `<button class="btn ${i || n.buttons.length === 1 ? '' : 'alt'}" data-b="${i}">${esc(label(n, i))}</button>`) : (o.btns || []).map(([t, g], i, a) => g.startsWith('act:') ? act(t, g.slice(4), i || a.length === 1 ? '' : 'alt') : btn(t, g, i || a.length === 1 ? '' : 'alt'));
    const W = A.who[who], same = x => x && x.kind === 'cab' && x.who === who; let pos = 0, len = 0;
    if (n) { pos = 1; const h = S().hist; for (let i = h.length - 1; i >= 0 && same(N[h[i]]); i--) pos++; len = pos; let x = n; const seen = new Set([n.id]); for (let k = 0; k < 60; k++) { const to = x.buttons?.[0]?.to; if (!same(N[to]) || seen.has(to)) break; seen.add(to); len++; x = N[to]; } }   // листалка: прочитано и впереди по пути игрока
    paint({ kind: 'cab', who, head: 'all', board: o.board, still: o.still || stage.dataset.kind === 'cab' && $('#npc').dataset.who === who && $('#body .cab'), html: `<div class="cab"><h4>${(who === 'monica' ? 'iМОНИКА' : W[0].toUpperCase()) + ' · ' + W[1]}</h4><div class="dlg">${say}</div><div class="pager">${S().hist.length ? '<button class="pg" data-back3>‹</button>' : ''}${pos && len > 1 ? `<span>${pos} / ${len}</span>` : ''}${nx ? `<button class="pg fwd" ${n ? 'data-b="0"' : `data-go="${o.next}"`}>›</button>` : ''}</div><div class="acts ${bs.length === 2 ? 'two' : ''}">${bs.join('')}</div></div>` });
    if (/^itog/.test(o.blink || '')) setTimeout(() => my === tk && blinks(my), 500 / A.speed()); if (o.blink === 'deals' || o.blink === 'row') $('[data-tab=deals]')?.classList.add('ping3');
    return finish(my, $('#body .say'), text, o.still);
  }
  // экран второго дня (проект, смета) с данными соседней виллы: тот же вид и тот же ход работы
  function day2(kind, art, who, s, text, btns, still, ex = {}) {
    A.text('d3x.text', text); btns.forEach(([t], i) => A.text('d3x.b' + i, t)); Q = btns; const m = s === 'lagoon' ? A.mats : mats(s), n = { id: 'd3x', kind, art, who, scene: 2, buttons: btns.map(([, to]) => ({ to, do: [] })) }, vl = f(U.plotN, { n: NO[s] });
    pic(who, { src: img('bg-' + who), dim: 1 });
    paint({ kind, cls: 'k-' + kind, head: 'all', still, html: A.body(n, { s: { ...A.st, style: s }, mats: m, cost: PRICE[s], villa: vl, cap: `${U.est[1]} · DW-00${S().pn + 2}`, units: f(U.units, { n: num(m.reduce((a, x) => a + x[2], 0)) }), ...ex }) });
    A.alive($('#body .talk .face img'), who); return n;
  }

  // ---------- папка проектов (Андре) и сметы проектов (Анна) ----------
  const openEst = s => A.openProj(s, s === 'lagoon' ? [null, 4780] : [mats(s), PRICE[s], `${U.est[1]} · ${f(U.plotN, { n: NO[s] })}`]);
  function foldRows(k) { const F = A.fold, d = S(), b = d.batch;
    return ALL.map(s => { const x = v(s), inB = b?.list.includes(s);
      if (k === 'proj') return x >= 1 || inB && b.st !== 'draw' ? [s, F.ready, 'ok', '', `data-proj3="${s}"`] : s === d.cur ? [s, F.sign, 'g', '', 'data-go="@proj"'] : inB ? [s, F.draw, 'g'] : [s, F.no];
      return x >= 2 ? [s, F.paid, 'ok', `${num(s === 'lagoon' ? 4780 : PRICE[s])} DMC`, `data-act="est:${s}"`] : x === 1 && s === d.cur ? [s, F.calc, 'g', '', 'data-go="@count"'] : inB && b.st === 'count' ? [s, F.count, 'g'] : [s, F.wait]; }); }
  // ---------- планшет ----------
  const left = s => { const b = bOf(s); return b ? Math.max(0, Math.ceil((b.t0 + b.d - Date.now()) / 1000)) : 0; };
  const mmss = s => `${String(s / 60 | 0).padStart(2, 0)}:${String(s % 60 | 0).padStart(2, 0)}`;
  const pct = s => { if (v(s) >= 4) return 100; const b = bOf(s); return b ? Math.min(99, Math.floor((Date.now() - b.t0) / b.d * 100)) : 0; };
  const SEG = [[7, 18.4], [23.6, 17], [40, 16], [58, 18], [75, 22]];
  const rowPic = () => `<div class="rowp"><div class="rowi"><img src="${P('row1')}" alt="">${ALL.map((s, i) => { const x = v(s); return s !== 'lagoon' && x >= 3 ? `<i class="rs ${x === 3 ? 'bl' : ''}" style="left:${SEG[i][0]}%;width:${SEG[i][1]}%;background-image:url(${P('row5')});background-position:${SEG[i][0] / (100 - SEG[i][1]) * 100}% 0;background-size:${10000 / SEG[i][1]}% 100%"></i>` : ''; }).join('')}</div></div>`;
  // кто чем занят: [подпись, ждёт игрока, хорошая новость]
  function team() { const b = S().batch?.st, c = S().cur, st = U.pad.st, fr = free().length, bs = S().bs.length, o = {};
    o.monica = cnt() && fr > 1 && !b && !c && !S().done.order ? [st.idea, 1] : [st.free];
    o.andre = b === 'draw' ? [st.draws, 0, 1] : c ? v(c) ? [st.free] : [st.wait, 1] : fr && !b ? [st.plots, 1] : [st.free];
    o.anna = b === 'count' ? [st.counts, 0, 1] : c && v(c) === 1 ? [st.wait, 1] : [st.freeA];
    o.mike = ready().length ? [st.ready, 1] : c && v(c) === 2 ? [st.cmd, 1] : b === 'ship' ? [st.ships, 0, 1] : bs ? [st.builds, 0, 1] : allBuilt() ? [st.done, 0, 1] : [st.here]; o.kati = [allBuilt() ? st.busy : st.self]; return o; }
  // подсказка Моники: что сейчас происходит и что можно сделать
  function hint() {
    const s = U.pad.say, d = S(), rd = ready(), b = d.batch?.st, fr = free().length;
    if (d.ph === 'night') return s.night; if (allBuilt()) return s.all; if (rd.length) return rd.length > 1 ? s.ready3 : f(s.ready, { v: nm(rd[0]) });
    if (d.cur) return f([s.curP, s.curE, s.curB][v(d.cur)] || s.walk, { v: nm(d.cur) }); if (b) return s[b]; if (d.want && !cnt()) return f(s.want, { n: NO[d.want] });
    if (fr && !cnt() && !d.bs.length) return s.start; if (fr && cnt()) return f(s.more, { n: U.left2[fr] }); return s.walk;
  }
  // планшет: рамка, строка состояния и один экран без прокрутки
  const bk = () => A.inTg() ? '' : '<button class="bk3" data-back3 aria-label="‹">‹</button>';
  const size3 = () => { const h = A.H(); return h < 1390 ? 'cmp md xs' : h < 1530 ? 'cmp md' : h < 1660 ? 'cmp' : ''; };   // высота под планшет: обычная, поменьше, маленький телефон
  const device = (t, inner, cls = '') => `<div class="tab3 ${cls} ${size3()}"><s class="k1"></s><s class="k2"></s><s class="cm3"></s><div class="scr3"><div class="sb3">${bk()}<span>${clockT()}</span><b>${t}</b><span class="bat"><svg viewBox="0 0 34 24"><path d="M2 9a22 22 0 0 1 30 0M7 14a15 15 0 0 1 20 0M12 19a7 7 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><i></i></span></div>${inner}</div></div>`;
  const clockT = () => S().ph === 'night' ? '23:40' : allBuilt() ? '18:20' : '10:' + String(10 + cnt() * 12).padStart(2, 0);
  const NEW = ['palm', 'plum', 'peacock', 'parking', 'fount', 'car1', 'fire', 'heli', 'court'];
  const Z = {
    fin: () => { const p = U.pad.fin, n = cnt() + 1; return `<div class="z3 zf" data-hl="fin" data-go="@fin"><header><b>${p[0]}</b><i>›</i></header><div class="zac"><div><img src="${img('oasis')}" alt=""><span>${p[1]}</span>${sum(A.st.oasis)}</div><div><img src="${img('i-wallet')}" alt=""><span>${p[2]}</span>${sum(A.st.me)}</div></div><div class="zst"><div><b>${n}<em> / 5</em></b><span>${p[3]}</span></div><div><b>${S().ks}</b><span>${p[4]}</span></div><div><b>${S().ks ? 3 : 0}</b><span>${p[5]}</span></div></div></div>`; },
    team: () => { const p = U.pad, st = team(); return `<div class="z3 zt" data-hl="team" data-go="@team"><header><b>${p.team[0]}</b><i>›</i></header><div class="ztm">${['andre', 'anna', 'mike', 'kati'].map(w => `<div>${plq(w)}<b>${A.who[w][0]}</b></div>`).join('')}</div></div>`; },
    coast: () => { const p = U.pad.bea, r = ready().length, bl = S().bs.length; return `<div class="z3 zc" data-hl="coast" data-go="@cam"><header><b>${p[0]}</b><span>${r ? p[4] : bl ? p[3] : allBuilt() ? p[2] : U.pad.free[NB.filter(s => !v(s)).length] || p[1]}</span><i>›</i></header><div class="zcm">${rowPic()}<em><u></u>${p[5]}</em><s></s><s></s><s></s><s></s></div></div>`; },
    shop: () => { const p = U.pad.shop, o = A.st.coast?.owned || []; return `<section class="z3 zs" data-hl="shop"><header><b>${p[0]}</b><span>${p[1]}</span></header><div class="zsl">${NEW.map(k => { const r = A.coast.item(k); return r ? `<button data-act="item:${k}">${A.coast.thumb(k)}${o.includes(k) ? '<i class="ok">✓</i>' : `<span class="sum"><b>${num(r.p)}</b>${r.cur === 'S' ? '<em class="sx">★</em>' : coin}</span>`}</button>` : ''; }).join('')}</div><button class="btn" data-go="@shop">${p[2]}</button></section>`; },
  };
  function padPaint(text, o = {}) {
    pic('map', { src: img('bg-map'), dim: 1 });
    paint({ kind: 'tablet', still: o.still, html: device(U.pad.os, `<section class="z3 zm">${face('monica')}<div>${say}${o.tour || ''}</div></section>${Z.fin()}${Z.team()}${Z.coast()}${Z.shop()}`, o.tour ? 'tour' : '') }); A.alive($('#body .zm .face img'), 'monica');
  }
  const top = (t, who, extra = '') => `<div class="d3top"><h2><i>◆</i>${t}<i>◆</i></h2><div class="d3tk">${face(who)}${say}</div>${extra}</div>`;
  // экран-карточка: портрет, реплика, содержимое, кнопки
  function sheetView(o) { pic('map', { src: img('bg-map'), dim: 1 }); paint({ kind: 'pad', menu: o.menu || 'pad', still: o.still, html: `<div class="d3pad">${top(o.t, o.who)}<div class="d3sc">${o.html}</div></div>` }); A.alive($('#body .d3tk .face img'), o.who); }

  // ---------- живые экраны ----------
  const V = {
    async pad(my, arg, still) { const t = hint(); padPaint(t, { still }); await finish(my, $('#body .say'), t, still); },
    async fin(my, arg, still) {   // планшет · финансы
      const p = U.pad.fin, n = cnt() + 1, ops = [[U.pad.ops.lag, -4780], [U.pad.ops.rew, 2150], ...S().ops].reverse().slice(0, 5); pic('map', { src: img('bg-map'), dim: 1 });
      paint({ kind: 'tablet', still, html: device(p[0], `<section class="z3 zf big"><div class="zac"><div><img src="${img('oasis')}" alt=""><span>${p[1]}</span>${sum(A.st.oasis)}<em>${p[6]}</em></div><div><img src="${img('i-wallet')}" alt=""><span>${p[2]}</span>${sum(A.st.me)}<em>${p[7]}</em></div></div></section><section class="z3 zf"><div class="zst"><div><b>${n}<em> / 5</em></b><span>${p[3]}</span></div><div><b>${S().ks}</b><span>${p[4]}</span></div><div><b>${S().ks ? 3 : 0}</b><span>${p[5]}</span></div></div>${rowPic()}<div class="pr"><span>${p[8]}</span><b class="g">${n * 20} %</b></div><div class="pbarx3"><i style="width:${n * 20}%"></i></div></section><section class="z3 zf ops"><header><b>${p[9]}</b></header>${ops.map(([t, x]) => `<div class="pr ln"><span>${t}</span><span class="sum ${x > 0 ? 'up' : ''}"><b>${x > 0 ? '+' : '−'}${num(Math.abs(x))}</b>${coin}</span></div>`).join('')}</section>`, 'page') }); stage.classList.add('done');
    },
    async team(my, arg, still) {   // планшет · команда: кто чем занят и один приказ на все оставшиеся виллы
      const p = U.pad, st = team(), b = S().batch, fr = free(), o = U.order, l = b?.list || [], bl = S().bs.find(x => x.l.length > 1 || x.o); pic('map', { src: img('bg-map'), dim: 1 });
      const can = cnt() > 0 && fr.length && !b, step = b ? ['draw', 'count', 'ship'].indexOf(b.st) : bl ? 3 : -1, L = b ? l : bl ? bl.l : fr, tot = fr.reduce((a, s) => a + PRICE[s], 0);
      const vis = step < 0 ? '' : `<div class="bvis s${step}">${L.map((x, i) => `<div class="bv" style="--i:${i}">${step === 0 ? `<img class="sk" src="${img('b5sk-' + x)}" alt=""><i class="pen"></i>` : step === 1 ? `<div class="est"><b>${nm(x)}</b><i></i><i></i><i></i><i></i><span>${sum(PRICE[x])}</span><u>✓</u></div>` : step === 2 ? `<img class="plt" src="${P('pallet')}" alt=""><img class="drv" src="${img('drone-cargo')}" alt="">` : `<img class="bh" src="${P('v-' + x)}" alt=""><img class="br" src="${P('v-' + x)}" alt="" style="clip-path:inset(${100 - pct(x)}% 0 0 0)"><i class="scan"></i><em>${pct(x)}%</em>`}<small>${f(U.plotN, { n: NO[x] })}</small></div>`).join('')}</div>`;   // стройка по приказу видна глазами: эскизы, сметы, материалы, сама стройка
      const box = step >= 0 ? `<header><b>${o[4]}</b></header>${vis}<div class="ztr">${o[5].map((t, i) => `<div class="${i < step ? 'ok' : i === step ? 'on' : ''}"><i>${i < step ? '✓' : i + 1}</i><span>${t}</span></div>`).join('')}</div>${bl ? `<div class="pr"><span>${U.site[7]}</span><b class="g" data-pct="${bl.l[0]}">${pct(bl.l[0])}%</b></div><div class="pbarx3"><i data-bar="${bl.l[0]}"></i></div>` : ''}`
        : can ? `<header><b>${o[0]}</b></header><div class="zvl">${L.map(s => `<div><img src="${P('v-' + s)}" alt=""><p><b>${nm(s)}</b><span>${f(U.plotN, { n: NO[s] })}</span>${sum(PRICE[s])}</p></div>`).join('')}</div><div class="pr"><span>${o[2]}</span>${sum(tot)}</div>${act(fr.length > 1 ? f(o[3], { n: U.left[fr.length] }) : o[7], 'order')}`
        : `<p>${ready().length ? U.pad.say.ready3 : allBuilt() ? o[8] : S().bs.length ? U.pad.say.walk : cnt() ? U.pad.say.walk : o[6]}</p>${!cnt() && !S().bs.length && !ready().length ? btn(o[9], '@club') : ''}`;
      paint({ kind: 'tablet', still, html: device(p.team[0], `<section class="z3 zt big"><div class="ztm2">${['andre', 'anna', 'mike', 'kati'].map(w => `<div>${plq(w)}<p><b>${A.who[w][0]}</b><em>${p.roles[w]}</em><span class="${st[w][2] ? 'ok' : st[w][1] ? 'g' : ''}">${st[w][0]}</span></p></div>`).join('')}</div></section><section class="z3 zo">${box}</section>`, 'page') }); live(); stage.classList.add('done');
    },
    // ---------- вилла лично: Андре, Анна, Майк — тот же путь, что во втором дне ----------
    async fold(my, k, still) {   // k: proj — у Андре, est — у Анны
      const who = k === 'est' ? 'anna' : 'andre', t = U.fold[who]; day2('folder', k, who, 'lagoon', t, [[U.fold.back, 'act:foldback']], still, { rows: foldRows(k) }); await finish(my, $('#body .say'), t, still);
    },
    async and(my, arg, still) { const c = S().cur; if (c && !v(c)) return go('@proj', { back: 1 }); if (!free().length || c || S().batch) return go('@vis:andre', { back: 1 }); const w = S().want, t = w && free().includes(w) ? f(U.greet.want, { n: NO[w], v: nm(w) }) : U.greet.andre[Math.min(3, 4 - free().length)]; await cab(my, 'andre', t, { still, btns: [[U.fold.proj, '@fold:proj'], [U.talkBtn.plot, '@pick']] }); },
    async pick(my, arg, still) {
      const fr = free(); if (!fr.length || S().cur) return go('@club'); if (!still) plot = Math.max(0, NB.indexOf(fr.includes(S().want) ? S().want : fr[0])); pic('andre', { src: img('bg-andre'), dim: 1 });
      paint({ kind: 'pick', cls: 'k-styles', head: 'all', still, html: `<div class="sec stl d3pk"><div class="card"><div class="car" data-swipe3><div class="trk">${NB.map(s => `<div class="sty on"><div class="svl" data-villa="${s}"><img src="${P('v-' + s)}" alt=""></div><span class="vt">${f(U.plotN, { n: NO[s] })}</span></div>`).join('')}</div><button class="ar l" data-plotd="-1">‹</button><button class="ar r" data-plotd="1">›</button><div class="cov"><div class="sinf"></div><div class="dots">${NB.map((s, i) => `<button data-plotn="${i}"><img src="${P('v-' + s)}" alt=""></button>`).join('')}</div></div></div></div><div class="talk">${face('andre')}${say}</div><div class="acts"></div></div>` });
      A.alive($('#body .talk .face img'), 'andre'); VF.mount($('#body'), P); pickPaint(1); stage.classList.add('done');
    },
    async draw(my, arg, still) { const s = S().cur; if (!s) return go('@and'); const n = day2('projectwork', '-', 'andre', s, '', [[U.proj[9], '@proj']], still); await A.work(n, $('#body'), still, my, { live: () => my === tk, style: s, quick: 2.2 }); if (my === tk) stage.classList.add('done'); },
    async proj(my, arg, still) { const s = S().cur, p = U.proj; if (!s) return go('@and'); if (v(s)) return go('@club'); const t = arg ? p[8] : f(U.visits.andre[Math.min(3, S().pn)], { v: nm(s) }); day2('projectready', 'ready', 'andre', s, t, arg ? [[p[5], 'act:okproj']] : [[p[6], '@proj:1'], [p[5], 'act:okproj']], still || arg); await finish(my, $('#body .say'), t, still); },
    async bye(my, who, still) { await cab(my, who, U.bye[who][Math.min(1, S().pn)], { still, btns: [[U.club.corr, '@club']] }); },
    async ann(my, arg, still) { const s = S().cur; if (!s || v(s) !== 1) return go('@vis:anna', { back: 1 }); await cab(my, 'anna', U.visits.anna[Math.min(3, S().pn)], { still, btns: [[U.fold.est, '@fold:est'], [U.est[9], '@count']] }); },
    async count(my, arg, still) { const s = S().cur; if (!s || v(s) !== 1) return go('@club'); const n = day2('estimating', '-', 'anna', s, U.est[4], [[U.est[2], '@smeta']], still); await A.work(n, $('#body'), still, my, { live: () => my === tk, style: s, quick: 2, speak: U.est[4] }); if (my === tk) stage.classList.add('done'); },
    async smeta(my, arg, still) { const s = S().cur, e = U.est; if (!s || v(s) !== 1) return go('@club'); const t = arg ? e[8] : e[7], pay_ = [f(e[5], { n: num(PRICE[s]) }), 'act:okest']; day2('estimate', '-', 'anna', s, t, arg ? [pay_] : [[e[6], '@smeta:1'], pay_], still || arg); await finish(my, $('#body .say'), t, still); },
    async ship(my, arg, still) {   // материалы на участок: дрон носит, счётчики растут
      const s = S().cur; if (!s || v(s) !== 2) return go('@club'); const m = mats(s), t = U.ship; pic('em-' + s);
      paint({ kind: 'ship', head: 'all', still, html: `<div class="shp"><img class="plt3" src="${P('pallet')}" alt=""><div class="dr4 cg"><img src="${img('drone-cargo')}" alt=""><i></i></div></div><div class="d3foot"><section class="pbx3"><header><b>${f(U.plotN, { n: NO[s] })} · ${nm(s)}</b><span class="g" data-shp>0%</span></header>${A.cells(m, 'm-', x => `0/${x[2]}`, 0)}</section><div class="d3tk">${face('anna')}${say}</div><div class="acts">${btn(U.club.corr, '@club')}</div></div>` });
      const say_ = A.type($('#body .say'), f(t[0], { n: NO[s] }), still), cs = [...document.querySelectorAll('#body .cell')], D = 1500, box = $('#body .shp');
      for (let i = 0; i < 5 && !still; i++) { box.classList.remove('go'); void box.offsetWidth; box.classList.add('go'); await A.wait(D * .62); if (my !== tk) return; cs[i].classList.add('cur'); A.haptic('light'); box.style.setProperty('--k', (i + 1) / 5);
        for (let k = 1; k <= 8; k++) { await A.wait(D * .38 / 8); if (my !== tk) return; cs[i].querySelector('span').textContent = `${Math.round(m[i][2] * k / 8)}/${m[i][2]}`; $('[data-shp]').textContent = Math.round((i + k / 8) * 20) + '%'; } cs[i].classList.add('on'); }
      if (still) { cs.forEach((c, i) => { c.classList.add('on'); c.querySelector('span').textContent = `${m[i][2]}/${m[i][2]}`; }); $('[data-shp]').textContent = '100%'; box.style.setProperty('--k', 1); }
      A.skip(); await say_; if (my !== tk) return; box.classList.remove('go'); A.haptic('success'); await finish(my, $('#body .say'), t[1], still);
    },
    async mik(my, arg, still) { const s = S().cur, q = U.mikeQ; if (!s || v(s) !== 2) return go('@vis:mike', { back: 1 }); await cab(my, 'mike', arg ? q[2] : U.visits.mike[Math.min(3, S().pn)], { still, btns: arg ? [[q[0], 'act:build']] : [[q[1], '@mik:1'], [q[0], 'act:build']] }); },
    async site(my, s, still) {
      if (!NB.includes(s) || v(s) < 3) return go('@map'); if (v(s) === 5) return go('@map'); const t = U.site, m = mats(s); pic('em-' + s);
      paint({ kind: 'site3', head: 'all', still, html: `<div class="bld ${v(s) >= 4 ? 'rdy' : ''}" data-bld="${s}"><img class="holo3" src="${P('pl-' + s)}" alt=""><img class="real" src="${P('pl-' + s)}" alt=""><i class="scan3"></i><img class="dr3 a cg" src="${img('drone-cargo')}" alt=""><img class="dr3 b cg" src="${img('drone-cargo')}" alt=""></div><div class="d3foot"><section class="pbx3"><header><b>${f(U.plotN, { n: NO[s] })} · ${nm(s)}</b><span class="g" data-pct="${s}">${pct(s)}%</span></header><div class="pbarx3"><i data-bar="${s}"></i></div><p class="sst"><span data-sst="${s}"></span><b data-left="${s}"></b></p><div data-use="${s}">${A.cells(m, 'm-', x => `0/${x[2]}`, 0)}</div></section><button class="btn" data-go="@acc:${s}" data-rdy="${s}" hidden>${t[6]}</button><button class="btn alt" data-go="@map" data-bsy="${s}">${t[5]}</button></div>` }); live(); stage.classList.add('done');
    },
    async acc(my, s, still) {
      if (!NB.includes(s) || v(s) !== 4) return go('@map'); const t = U.acc, n = cnt() + 2; pic('pl-' + s);
      paint({ kind: 'acc3', head: 'all', who: 'mike', nk: 'site', still, html: `<div class="d3foot"><section class="pbx3 okp"><span class="accw">${f(U.plotN, { n: NO[s] })} · ${ready().length > 1 ? `ещё ${ready().length - 1} на приёмке` : 'последняя'}</span><h3>${f(t[0], { v: nm(s) })}</h3><p>${f(t[1], { n })}</p><div class="pr xl"><span>${t[2]}</span><span data-prize>${sum(PRIZE, '+')}</span></div></section>${act(t[3], 'accept:' + s)}</div>` }); A.haptic('success'); if (!still) await A.wait(900); if (my === tk) stage.classList.add('done');
    },
    async inside(my, arg, still) {   // своя вилла днём: планшет и магазин под рукой
if (allBuilt() && S().ph === 'day') return go('a9.6'); const t = U.inside, p = pic('dawn'); paint({ kind: 'say', still, html: `<div class="d3ans acts two">${btn(t[1], '@pad', 'alt')}${btn(t[0], '@shop', 'alt')}${btn(t[2], '@home', 'alt')}<button class="btn alt soon" disabled>${ICON.lock}<span>${t[3]}<small>${t[4]}</small></span></button></div>` }); await p; if (my === tk) stage.classList.add('done');
    },
    async club(my) { club(false); stage.classList.add('done'); },
    async vis(my, who, still) {   // кабинет в течение дня: сначала дело, потом разговор
      const d = S(), t = U.talk, rd = ready(), c = d.cur;
      if (allBuilt() && d.ph === 'day') {
        const n = (d.seen?.[who] || 0) + (still ? 0 : 1); if (!still) set({ seen: { ...d.seen, [who]: n } }); if (who === 'monica') return go('@charge', { back: 1 });
        if (n <= 1 && !d.gone?.[who]) return cab(my, who, U.leave[who], { still, btns: who === 'kati' ? [[U.leave.katiB, 'act:kbye']] : null, next: who === 'kati' ? null : '@club' });
        pic(who, { src: img('bg-' + who) }); paint({ kind: 'say', still, tabs: 1, html: `<div class="d3say"><div class="dlg">${say}</div></div><div class="d3ans acts">${btn(U.leave.out, '@club', 'alt')}</div>` }); return finish(my, $('#body .say'), U.empty[who], still);
      }
      if (who === 'andre' && (c && !v(c) || !c && !d.batch && free().length)) return go(c ? '@proj' : '@and', { back: 1 }); if (who === 'anna' && c && v(c) === 1) return go('@ann', { back: 1 }); if (who === 'mike' && c && v(c) === 2 && !rd.length) return go('@mik', { back: 1 });
      let text = t[who][0], btns = null, next = '@club';
      if (who === 'mike' && rd.length) { text = rd.length > 1 ? t.mike[2] : f(t.mike[1], { v: nm(rd[0]) }); btns = [[U.site[6], '@acc:' + rd[0]]]; }
      if (who === 'anna' && d.batch && d.batch.st !== 'draw') { const l = d.batch.list, sm = l.reduce((a, s) => a + PRICE[s], 0); text = f(d.batch.st === 'count' ? t.anna[1] : t.anna[2], { s: num(sm), l: num(A.st.oasis) }); } if (who === 'andre' && d.batch?.st === 'draw') text = t.andre[1]; if (who === 'mike' && !rd.length && (d.batch?.st === 'ship' || d.bs.length)) text = t.mike[3]; if (who === 'kati' && allBuilt()) text = t.kati[1];
      if (who === 'monica') { text = hint(); if (team().monica[1]) { set({ done: { ...d.done, order: 1 } }); text = f(t.monica[0], { n: U.left2[free().length] }); btns = [[t.monica[1], '@club'], [t.monica[2], '@team']]; } }
      if (!btns && (who === 'andre' || who === 'anna')) btns = [[who === 'andre' ? U.fold.proj : U.fold.est, who === 'andre' ? '@fold:proj' : '@fold:est'], [U.club.corr, '@club']];
      if (btns) next = null; await cab(my, who, text, { still, btns, next });
    },
    async charge(my, arg, still) {   // Моника стоит на зарядке: глаза закрыты, услышала шаги и открыла
      const c = U.charge, n = S().seen?.monica || 1; if (!still) { await pic('c01~m'); if (my !== tk) return; }
      paint({ kind: 'say', art: 'c02', still, tabs: 1, html: `<div class="d3say"><h4>${U.who['c-monica']}</h4><div class="dlg">${say}</div></div><div class="d3ans acts">${btn(c.out, '@club', 'alt')}</div>` });
      if (!still) { A.pre(P('c02')); await A.wait(1500); if (my !== tk) return; } await pic('c02~m'); if (my !== tk) return; A.haptic('light'); await finish(my, $('#body .say'), c.t[Math.min(c.t.length, n) - 1], still);
    },
    async map(my, arg, still) {
      const m = U.map, night = S().ph === 'night', hot = night ? '' : allBuilt() || ready().length ? 'coast' : S().bs.length && !S().cur ? '' : 'club', tx = night ? m.night : hint(), H = A.H(), t0 = 170, bot = H - (night ? 470 : 385); pic('map', { src: img('bg-map') });
      const L = m.list.map((x, i) => { const [k, d] = [['res', 0], ['cen', 0], ['club', '@club'], ['coast', night ? '@shore' : '@home' + (ready().length ? ':' + ready()[0] : '')], ['yacht', 0]][i], [ic, side, y] = LOC[k], Y = 440 + (y - 304) / 824 * (bot - 440), s = k === 'coast' ? f(x[2], { n: cnt() + 1 }) : k === 'club' && night ? m.clubN : x[2];
        return `<button class="loc ${side} c-${k} ${d ? 'open' : 'off'} ${hot === k ? 'hot3' : ''}" ${d ? `data-go="${d}"` : 'data-toast3="lock"'} style="top:${Y}px"><span class="cd"><svg class="run"><rect pathLength="100"/></svg><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${ic}"/></svg></i><span><b>${x[0]}</b><em>${x[1]}</em><small>${s}</small></span><u>${d ? '›' : ICON.lock}</u></span><span class="ray"></span><span class="dot"></span></button>${lico(k, Y, d ? `data-go="${d}"` : 'data-toast3="lock"', !d)}`; }).join('');
      paint({ kind: 'map', art: night ? 'night' : 'day', menu: 'oasis', still, html: `<div class="map">${A.fly}${L}<div class="hint ${night ? 'hmn' : ''}">${say}${night ? btn(m.home, 'b12.1') : ''}</div></div>` }); await finish(my, $('#body .say'), tx, still);
    },
    async shore(my, arg, still) {   // ночью: своя вилла светится, соседние ждут хозяев
      const i = arg === undefined ? 2 : +arg, s = ALL[i], me = i === 2, l = U.loc, liv = s === KV && S().ks > 0; pic(me ? 'nown' : liv ? 'nliv' : s === 'pearl' ? 'npearl' : 'pl-' + s); $('#bg .fr:last-child')?.classList.toggle('ngt', !me && !liv && s !== 'pearl');
      paint({ kind: 'say', still, html: `<button class="ar l sh3" data-go="@shore:${i - 1}" ${i ? '' : 'disabled'}>‹</button><button class="ar r sh3" data-go="@shore:${i + 1}" ${i < 4 ? '' : 'disabled'}>›</button><div class="d3say"><h4>${me ? l[0] : nm(s).toUpperCase() + ' · ' + (liv ? l[8] : l[2])}</h4><div class="dlg">${say}</div></div><div class="d3ans acts">${me ? btn(l[4], 'b12.1', 'alt') + btn(l[5], '@shop', 'alt') : (liv ? '' : btn(l[6], '@share', 'alt')) + btn(l[7], 'b12.1', 'alt')}</div>` }); await finish(my, $('#body .say'), me ? l[1] : liv ? l[9] : l[3], still);
    },
    async res(my, arg) { const i = Math.max(1, Math.min(26, +arg || 1)); await res(my, i); },
    async people(my, arg, still) { await people(my, still); },
    async end(my, arg, still) {
      const e = U.end, d = S(); pic('coast5', { dim: 1 }); set({ done: { ...d.done, end: 1 } });
      paint({ kind: 'end3', html: `<div class="endc fin go"><div class="brand"><small>DREAMWAY</small><b>OASIS 2050</b></div><h1>${e[0]}</h1><h2>${e[1]}</h2><i class="ln"></i>${say}<div class="fsum"><div><b>${cnt() + 1}</b><span>${e[4]}</span></div><div><b>${num(A.st.me)}</b><span>${e[5]}</span></div><div><b>${num(A.st.oasis)}</b><span>${e[6]}</span></div></div><div class="eacts">${btn(e[7], 'b12.1')}${REVIEW ? btn(e[8], '@rev', 'alt') : ''}${act(e[9], 'restart', 'alt')}${act(e[10], 'exit', 'alt')}</div></div>` }); await finish(my, $('#body .say'), d.pari ? e[2] : e[3], still); stage.classList.add('done');
    },
    async looks(my, arg, still) {   // гардероб: все готовые образы
      const n = k => ['', ...Array.from({ length: k - 1 }, (_, i) => '-' + (i + 2))], L = { monica: n(5), andre: n(6), anna: n(5), mike: ['', '-4', '-5', '-6', '-7', '-8'], kati: n(5) };
      sheetView({ t: U.rev.looks2, who: 'monica', menu: 'people', still, html: Object.entries(L).map(([w, l]) => `<section class="pbx3"><header><b>${A.who[w][0]}</b><span>${U.rev.lk[w]}</span></header><div class="lks">${l.map(x => `<img src="${img('npc-' + w + x)}" alt="" loading="lazy">`).join('')}</div></section>`).join('') + btn(U.back, '@rev', 'alt') }); await finish(my, $('#body .say'), U.rev.looksT, still);
    },
    async rev(my, arg, still) {
      const r = U.rev, M = U.msgs, c = (a, b) => `<button data-act="msg:${a}:${b}" class="${b === 4 && a < 4 ? 'k' : a === 4 ? 'w' : ''}">${a} : ${b}</button>`;
      sheetView({ t: r.title, who: 'kati', menu: 'people', still, html: `<section class="pbx3"><header><b>${r.grid}</b></header><div class="rvg">${[0, 1, 2, 3, 4].map(a => [0, 1, 2, 3, 4].map(b => c(a, b)).join('')).join('')}</div></section><section class="pbx3"><header><b>${r.more}</b></header>${M.filter(m => m.id[0] === 'Д').map(m => `<button class="rvr" data-act="msg:${m.id}"><b>${m.n}</b><span>›</span></button>`).join('')}</section><section class="pbx3"><header><b>${r.looks}</b></header><button class="rvr" data-go="@looks"><b>${r.looksB}</b><span>›</span></button></section><section class="pbx3"><header><b>${r.door}</b></header><button class="rvr" data-go="b14.0"><b>${r.win}</b><span>›</span></button><button class="rvr" data-go="b14.6"><b>${r.lose}</b><span>›</span></button></section>${btn(r.exit, '@end', 'alt')}` }); await finish(my, $('#body .say'), r.text, still);
    },
  };

  function pickPaint(first) {
    const s = NB[plot], r = $('#body'), x = v(s), ok = free().includes(s); if (!r.querySelector('.d3pk')) return;
    r.querySelector('.trk').style.transform = `translateX(${-plot * 780}px)`; r.querySelectorAll('.dots button').forEach((e, i) => e.classList.toggle('on', i === plot)); r.querySelector('.ar.l').disabled = !plot; r.querySelector('.ar.r').disabled = plot === 3;
    r.querySelector('.sinf').innerHTML = `<b>${nm(s)}</b><em>${f(U.plotN, { n: NO[s] })}</em><span>${U.desc[s]}</span>`; r.querySelector('.acts').innerHTML = ok ? act(U.choose[2], 'here:' + s) : `<button class="btn" disabled>${x >= 4 ? U.choose[4] : U.choose[5]}</button>`;
    A.type(r.querySelector('.talk .say'), ok ? U.say4[s] : U.choose[4]);
  }
  function club(plan) {
    const c = U.club, night = S().ph === 'night', st = team(); pic(night ? 'k32' : 'club', night ? {} : { src: img('bg-club') });
    const code = { monica: 'b12.14', andre: 'b12.15', anna: 'b12.16', mike: 'b12.17', kati: 'b12.18' };
    const rows = ['monica', 'andre', 'anna', 'mike', 'kati'].map(w => { const hot = plan ? w === 'monica' : !night && st[w]?.[1], late = !plan && !night && allBuilt(), gone = late && w !== 'monica' && (w === 'kati' ? !!S().gone?.kati : (S().seen?.[w] || 0) > 0), sub_ = late && w === 'monica' ? U.charge.st : !late && !plan && !night && st[w]?.[2] ? st[w][0] : A.roles[w];
      return `<button class="row ${hot ? 'on' : 'kn'}" ${plan ? w === 'monica' ? 'data-b="0"' : 'data-toast3="first"' : night ? `data-go="${code[w]}"` : `data-act="visit:${w}"`}>${plq(w)}<div><b>${A.who[w][0]}</b><span>${sub_}</span></div>${hot ? `<i class="go">${c.go}</i>` : `<em>${night || gone ? c.none : c.in_}</em>`}</button>`; }).join('');
    paint({ kind: 'club', art: 'd3', menu: plan ? null : 'oasis', html: `<div class="club c3 ${plan ? '' : 'm'}"><h2>${c.title}</h2><p>${plan ? c.plan : night ? c.night : allBuilt() ? c.eve : S().bs.length ? c.build : c.day}</p><div class="rows">${rows}</div></div>` });
  }

  // ---------- «Жители» ----------
  const fillPct = () => A.coast.fill?.() || 0;
  function comp(k) {
    const c = R[k], me = '@' + A.user().name; if (!c) return '';
    return `<div class="rc" data-c="${k}" style="height:${c.h}px">${c.k.map(n => { let st = `left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px;`;
      if (n.d) return `<svg style="${st}overflow:visible" viewBox="0 0 ${n.w} ${n.h}"><path d="${n.d}" fill="none" stroke="${n.s}" stroke-width="${n.sw}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
      if (n.t !== undefined) { const nmx = n.t.includes('@Jackson') || n.mw, al = { C: 'center', R: 'right' }[n.a]; return `<span ${n.id ? `data-id="${n.id}"` : ''} style="${st}${n.nw ? 'width:auto;white-space:nowrap;' + (nmx ? `max-width:${Math.min(740 - n.x - 14, n.mw || (nmx && n.b > 500 ? 200 : 700))}px;overflow:hidden;text-overflow:ellipsis;` : '') : n.t.includes('@Jackson') ? 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' : ''}color:${n.c};font:${n.b} ${n.z}px/${n.h > n.z * 2 ? Math.round(n.z * 1.21) : n.h}px ${n.m ? 'Manrope' : 'Inter'};${al ? `text-align:${al};` : ''}">${esc(n.t.replace(/@Jackson/g, me))}</span>`; }
      if (n.f) st += `background:${n.f};`; if (n.s) st += `box-shadow:inset 0 0 0 ${n.w > 60 && n.h > 200 ? 1.5 : 1.5}px ${n.s};`; if (n.o) st += `opacity:${n.o};`;
      if (n.i) { const vl = n.i.startsWith('v-') && n.h > 200; return `<div class="ri" ${vl ? `data-villa="${n.i.slice(2)}"` : ''} style="${st}"><img src="${n.i === '@me' ? A.user().photo : P(n.i)}" alt="" loading="lazy">${n.s ? `<s style="box-shadow:inset 0 0 0 1.5px ${n.s}"></s>` : ''}</div>`; }
      return n.r ? `<button class="rb" data-r="${n.r}" style="${st}" aria-label="${n.r}"></button>` : `<i style="${st}"></i>`; }).join('')}</div>`;
  }
  const kt = () => { const d = new Date(S().kt || Date.now()); return `${String(d.getHours()).padStart(2, 0)}:${String(d.getMinutes()).padStart(2, 0)}`; };   // когда на самом деле заселился житель
  const swap = (root, b, key) => { const e = root.querySelector(`[data-c=${b}]`); if (!e) return; const w = document.createElement('div'); w.innerHTML = comp(key); w.firstChild.dataset.c = b; e.replaceWith(w.firstChild); };
  function dyn(root) {   // живые числа: счёт Кэти, заполненность резиденции, первый житель
    const k = S().ks, q = (c, id, t) => root.querySelectorAll(`[data-c=${c}] [data-id=${id}]`).forEach(e => e.textContent = t), fl = Math.max(5, fillPct());
    q('my', 'fill', fl + ' %'); if (!k) return; const L = U.res.live;
    q('t0', 'tot', k); q('t0', 'kat', k); q('t0', 'pb', `Пари  0 : ${k}`); q('t0', 'last', L[0]); q('t0', 'gst', `${k} / ${k + 2}`);
    const ev = R.f1.k.filter(n => n.y >= 294 && n.y < 395).map(n => ({ ...n, y: n.y - 210, ...(n.t === '20 мин' ? { t: kt() } : /^2-я улица/.test(n.t || '') ? { t: L[1], w: 482 } : {}) })), keep = R.f0.k.filter(n => !(n.y >= 84 && n.y < 185)); R._f0k = { h: R.f0.h, k: [...keep.filter(n => n.t !== undefined ? n.y < 60 : 1), ...ev] }; swap(root, 'f0', '_f0k');
    // «Розовый фламинго» занят: лицо и имя жителя вместо «Свободна» и «Пригласить»
    R._s1k = { h: R.s1e.h, k: [...R.s1e.k.filter(n => !(n.x === 28 && n.y > 405 && n.y < 530)).map(n => n.x === 14 && n.y === 92 ? { ...n, s: '#e8c15a' } : n), ...R.s1x.k.filter(n => n.x < 370 && n.y > 405 && n.y < 500).map(n => ({ ...n, y: n.y + 10, ...(n.i ? { i: 'p07' } : /^от /.test(n.t) ? { t: L[2] } : { t: L[3] }) }))] }; swap(root, 's1e', '_s1k');
    const row = [4, 3, 2, 1, kt()], sl = R.p0.k.filter(n => n.y === 604)[0]; let i = 0; R._p0k = { h: R.p0.h, k: [...R.p0.k.map(n => n.x === 580 && n.t !== undefined && n.y > 130 && n.y < 400 ? { ...n, t: i < 4 ? String(row[i++]) : L[4] } : n.id === 'kset' ? { ...n, t: `${k} из 4` } : n), { x: sl.x + 23, y: sl.y + 2, w: 76, h: 76, i: 'p07' }] }; swap(root, 'p0', '_p0k');
  }
  async function res(my, i) {
    const s = U.res.steps[i - 1]; let [t, blocks, hl, ans] = s; if (i === 17) t = S().fr || U.res.steps[15][3][0][1]; t = f(t, { fill: Math.max(5, fillPct()) + ' %' }).replace(' %', ' процентов').replace(/(\D)1 процентов/, '$11 процент');
    pic('map', { src: img('bg-map'), dim: 1 }); const dimAll = ans, same = $('#body .d3res') && stage.dataset.kind === 'res3';
    const pager = ans ? '' : `<div class="d3pg"><button class="out3" disabled ${i >= 25 ? 'hidden' : ''}>${ICON.lock}${U.skip}</button><span></span><button class="pg" data-go="@res:${i - 1}" ${i === 1 ? 'disabled' : ''}>‹</button><b>${Math.min(25, i - (i > 25 ? 1 : 0))} / 25</b><button class="pg fw ${i === 1 ? 'first' : ''}" data-go="${i === 26 ? 'b10.1' : '@res:' + (i + 1)}">›</button></div>`;
    paint({ kind: 'res3', menu: 'people', still: same, html: `<div class="d3pad d3res">${top(U.res.title, 'kati', pager)}<div class="d3sc nosc">${ans ? `<div class="pmain">${ans.map(([a, b], j) => `<button class="btn alt" data-act="ra:${i}:${j}">${esc(a)}</button>`).join('')}</div>` : ''}${blocks.map(b => { const d = b.endsWith('*'); return `<div class="rwx3 ${d ? 'dm' : ''}">${comp(b.replace('*', ''))}</div>`; }).join('')}</div></div>` });
    // в экскурсии работает только листалка: кнопки-примеры серые и молчат; отправить приглашение можно сразу
    $('#body').querySelectorAll('.d3res .rb').forEach(e => { if (/^(Скопировать|Отправить)$/.test(e.dataset.r) && (i === 14 || i === 17)) return; e.disabled = true; const x = e.nextElementSibling; e.classList.add('off3'); if (x?.tagName === 'SPAN') x.classList.add('off3t'); });
    const sc = $('#body .d3sc'); if (hl) { const r = $('#body .rc'), h = document.createElement('i'); h.className = 'hlb'; if (i === 8) { h.dataset.go = '@res:9'; h.classList.add('tapme'); } h.style.cssText = `left:${hl[0]}px;top:${hl[1]}px;width:${hl[2]}px;height:${hl[3]}px`; r.append(h); scrollTo3(sc, h); } sc.classList.toggle('nosc', !['f1', 's1x', 's2x', 'al', 'p0', 'promo', 's1e'].some(x => blocks.includes(x)) && !!hl);
    VF.mount($('#body'), P); A.alive($('#body .d3tk .face img'), 'kati'); await finish(my, $('#body .say'), t, false);
  }
  async function people(my, still) {
    pic('map', { src: img('bg-map'), dim: 1 }); const y = still ? $('#body .d3sc')?.scrollTop : 0, t = S().ks ? U.res.freeK : U.res.free, back = S().ph === 'night';
    paint({ kind: 'res3', menu: 'people', still, html: `<div class="d3pad d3res">${top(U.res.title, 'kati')}<div class="d3sc free">${['t0', 'f0', 'p0', 'inv', 'promo', 'my', 's1e', 's2e', 's3e', 's4e'].map(b => `<div class="rwx3" ${b === 'p0' ? 'data-pari hidden' : ''}>${comp(b)}</div>`).join('')}</div></div>` });
    dyn($('#body')); VF.mount($('#body'), P); A.alive($('#body .d3tk .face img'), 'kati'); if (y) $('#body .d3sc').scrollTop = y; await finish(my, $('#body .say'), t, still);
  }
  let pg = 0;
  function resTap(k, el) {
    const c = el.closest('.rc')?.dataset.c, live = !!$('#body .d3sc.free'); A.haptic('light'); const sc = $('#body .d3sc');
    if (!live) { if (k === 'Скопировать') return copy(); if (k === 'Отправить') return share(); return; }
    if (k === 'Пари') { const p = sc.querySelector('[data-pari]'); p.hidden = !p.hidden; if (!p.hidden) scrollTo3(sc, p); return; } if (k === 'Лента ▾') return scrollTo3(sc, sc.querySelector('[data-c=f0]')); if (k === 'Фильтр') return A.toast(U.toast.filter);
    if (k === 'Скопировать') return copy(); if (k === 'Отправить' || k === 'Пригласить') return share();
    const g = U.promo.group.indexOf(k); if (g >= 0) { pg = g; const r = el.closest('.rc'); r.querySelectorAll('.rb').forEach((b, i) => { if (i > 2) return; const on = i === g; b.style.background = on ? '#e8c15a' : 'rgba(11,20,38,.6)'; const s = [...r.querySelectorAll('span')].find(x => x.textContent === U.promo.group[i]); if (s) s.style.color = on ? '#1c1205' : '#e8c15a'; }); const q = [...r.querySelectorAll('span')].find(x => x.textContent.startsWith('«')); if (q) q.textContent = U.promo.quote[g]; return; }
    if (['Тексты', 'Картинки', 'Ролики', 'Подсказки'].includes(k)) return promo(k);
  }
  // ---------- приглашение ----------
  const link = () => `https://t.me/${BOT}?start=ref_${A.user().id || 'demo'}`;
  let shrT = '';
  function share(t) { shrT = t || U.invite; const h = U.shr; sheet(`<div class="d3sc shr3"><h2><i>◆</i>${h.t}<i>◆</i></h2><section class="pbx3"><p class="pq">${esc(shrT)}</p><p class="pq lnk">${esc(link())}</p></section><p class="pnx3">${h.p}</p>${act(h.copy, 'shcopy')}${act(h.send, 'shsend', 'alt')}<p class="pnx3 sm">${h.note}</p></div>${act(U.promo.close, 'shut', 'alt')}`); }
  function shareTg() { set({ inv: 1 }); A.save(); const u = `https://t.me/share/url?url=${encodeURIComponent(link())}&text=${encodeURIComponent(shrT)}`; sheet(); A.openTg(u); }
  async function copy(t) { set({ inv: 1 }); const s = t ? t + '\n' + link() : link(); try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch {} a.remove(); } A.toast(t ? U.toast.text : U.toast.copied); }
  let sheetEl = null;
  function sheet(html) { sheetEl?.remove(); sheetEl = null; if (!html) return; const e = document.createElement('div'); e.className = 'd3sheet'; e.innerHTML = html; stage.append(e); sheetEl = e; A.tgBack(); }
  function promo(k) {
    const p = U.promo; let h = '';
    if (k === 'Тексты') h = p.texts[pg].map((t, i) => `<section class="pbx3"><p class="pq">${t}</p><div class="pz">${act(p.copy, 'ptc:' + i, 'alt')}${act(p.send, 'pts:' + i)}</div></section>`).join('');
    if (k === 'Подсказки') h = p.tips.map((t, i) => `<section class="pbx3 tipx3"><b>${i + 1}</b><p class="pq">${t}</p></section>`).join('');
    if (k === 'Картинки') h = `<p class="pnx3">${p.pics}</p><div class="fv">${ALL.map(s => `<button data-act="ppic:${s}"><img src="${P('v-' + s)}" alt="${nm(s)}"></button>`).join('')}</div>`;
    if (k === 'Ролики') h = `<section class="pbx3"><video src="assets/video/intro.mp4" poster="assets/video/intro.jpg" controls playsinline preload="none"></video><p class="pq"><b>${p.vid[0]}</b><br>${p.vid[1]}</p>${act(p.send, 'pvid')}</section>`;
    sheet(`<div class="d3sc"><h2><i>◆</i>${k}<i>◆</i></h2>${h}</div>${act(p.close, 'shut', 'alt')}`);
  }

  // ---------- магазин и своя резиденция ----------
  function shop(view, id, s, c) { closeNote(); A.hush(); tk++; cam = c || view === 'shop' && S().at === '@pad' ? 1 : 0; A.coast.open(id ? { v: 'item', id } : { v: view, plot: s ? ALL.indexOf(s) : 2 }); shownAt = Date.now(); }
  function shopClosed() { if (!open) return; cam = 0; A.money(); show(S().at, true); }
  // пока открыт магазин, кадры дня убраны: телефону хватает памяти на карту и предметы
  function hide() { VF.stop(); const b = $('#bg'); b.dataset.k = ''; b.innerHTML = ''; }
  function fromShore(id) { A.coast.close(true); cam = 0; go(id); }

  // ---------- стройка и время ----------
  const quick = () => Math.min(12, A.speed());
  function enqueue(l, d, o) { const vv = { ...S().v }; l.forEach(s => vv[s] = 3); set({ v: vv, bs: [...S().bs, { l, t0: Date.now(), d: d * 1000 / quick(), o }] }); }
  function due(k, ms) { set({ due: [...S().due.filter(x => x.k !== k), { k, t: Date.now() + ms / quick() }] }); }
  function later(k, ms) { if (!S().done[k] && !S().due.some(x => x.k === k)) due(k, ms); }
  function tick() {
    if (!open || !S()) return; let ch = false; const now = Date.now();
    for (const b of S().bs.filter(b => now >= b.t0 + b.d)) { const vv = { ...S().v }; b.l.forEach(s => vv[s] = 4); set({ v: vv, bs: S().bs.filter(x => x !== b), inbox: [...S().inbox, { k: 'ready', l: b.l }] }); ch = true; }
    const dd = S().due.filter(x => x.t <= now); if (dd.length) { set({ due: S().due.filter(x => x.t > now) }); dd.forEach(x => step(x.k)); ch = true; }
    if (S().ph === 'night' && !S().done.end) { if (!nightAt) nightAt = now; const e = (now - nightAt) * quick(); if (e > 45000) later('k1', 0); if (e > 95000) later(S().inv ? 'quiet' : 'noinv', 0); } else nightAt = 0;
    if (ch) { if (A.coast.isOpen()) { if (A.coast.at() === 'home') A.coast.refit(); } else if (canNote() && /^@(pad|team|fin)$/.test(S().at)) show(S().at, true); }
    live(); popNote();
  }
  // приказ с планшета: Андре рисует, Анна считает и оплачивает, Майк принимает материалы и строит всё сразу
  function step(k) {
    const b = S().batch, say_ = x => set({ inbox: [...S().inbox, x] });
    if (k === 'proj' && b) { set({ batch: { ...b, st: 'count' } }); due('est', 10000); say_({ k, n: b.list.length }); }
    else if (k === 'est' && b) { const t = b.list.reduce((a, s) => a + PRICE[s], 0), vv = { ...S().v }; b.list.forEach(s => vv[s] = 2); set({ v: vv, batch: { ...b, st: 'ship' } }); pay(t, f(U.pad.ops.mats, { v: b.list.length > 1 ? U.left[b.list.length].replace(/^./, c => c.toUpperCase()) : nm(b.list[0]) })); due('ship', 11000); say_({ k, n: b.list.length, s: t, l: A.st.oasis }); }
    else if (k === 'ship' && b) { set({ batch: null }); enqueue(b.list, BATCH3, 1); say_({ k, n: b.list.length }); }
    else say_({ k });
  }
  function live() {   // проценты и время меняются прямо на открытом экране
    const r = $('#body'); document.querySelectorAll('#body [data-pct],#coast [data-pct]').forEach(e => { if (!e.dataset.pct) return; const t = pct(e.dataset.pct) + '%'; if (e.textContent !== t) e.textContent = t; }); r.querySelectorAll('[data-left]').forEach(e => { const k = e.dataset.left; e.textContent = v(k) === 3 ? mmss(left(k)) : ''; });
    r.querySelectorAll('[data-bar]').forEach(e => e.style.width = pct(e.dataset.bar) + '%');
    r.querySelectorAll('[data-sst]').forEach(e => { const s = e.dataset.sst, p = pct(s); e.textContent = v(s) >= 4 ? U.site[4] : p < 25 ? U.site[0] : p < 50 ? U.site[1] : p < 75 ? U.site[2] : U.site[3]; });
    r.querySelectorAll('[data-use]').forEach(e => { const s = e.dataset.use, m = QTY[s], p = pct(s) / 100, W = [[0, .5], [.35, .8], [.12, .6], [.55, .95], [.7, 1]]; e.querySelectorAll('.cell').forEach((c, i) => { const q = Math.min(1, Math.max(0, (p - W[i][0]) / (W[i][1] - W[i][0]))), t = `${Math.round(m[i] * q)}/${m[i]}`, sp = c.querySelector('span'); if (sp.textContent !== t) sp.textContent = t; c.classList.toggle('cur', q > 0 && q < 1); c.classList.toggle('on', q >= 1); }); });
    r.querySelectorAll('[data-rdy]').forEach(e => { e.hidden = v(e.dataset.rdy) !== 4; }); r.querySelectorAll('[data-bsy]').forEach(e => { e.hidden = v(e.dataset.bsy) !== 3; });
    r.querySelectorAll('[data-bld]').forEach(e => { const s = e.dataset.bld; e.style.setProperty('--p', pct(s)); e.classList.toggle('rdy', v(s) >= 4); });
  }

  // ---------- сообщения на часы: в любом месте ----------
  const CALM = /^(@(pad|team|fin|club|map|site|pick|vis|people|shore|inside|charge)|a7\.|b12\.(1|2|6|8|1[4-8])$)/;
  function canNote() { if (!open || over || sheetEl || $('#over').classList.contains('on') || Date.now() - shownAt < 1600 / A.speed()) return false; if (A.coast.isOpen()) return !A.coast.busy(); return stage.classList.contains('done') && CALM.test(S().at); }
  function popNote() {
    if (!S().inbox.length || !canNote()) return; const [m, ...rest] = S().inbox; set({ inbox: rest }); const n = U.note, k = m.k;
    if (k === 'ready') { const l = m.l.filter(s => v(s) === 4); if (!l.length) return; if (l.includes(S().at.split(':')[1]) && /^@(site|acc)/.test(S().at) && !A.coast.isOpen()) { A.haptic('success'); live(); return; } return note('mike', l.length > 1 ? n.ready[l.length] : f(n.ready[1], { v: nm(l[0]) }), [[U.later, ''], [n.fly, '@home:' + l[0]]]); }
    if (k === 'proj' || k === 'est' || k === 'ship') return note({ proj: 'andre', est: 'anna', ship: 'mike' }[k], f(n[k][Math.min(3, m.n) - 1], { s: num(m.s || 0), l: num(m.l || 0) }), [[n.ok[k], '']]);
    if (k === 'eve') { if (S().ph !== 'day') return; return note('monica', n.eve[0], [[n.eve[1], ''], [n.eve[2], '@home']]); }
    if (k === 'katiw') { if (S().ph !== 'day') return; return note('kati', n.katiw[0], [[n.katiw[1], ''], [n.katiw[2], 'a9.6']]); }
    if (k === 'k1') { if (S().done.k1) return; set({ ks: 1, done: { ...S().done, k1: 1 } }); set({ kt: Date.now() }); return note('kati', n.k1[0], [[n.k1[1], ''], [n.k1[2], '@people']], { score: '0 : 1' }); }
    if (k === 'noinv' || k === 'quiet') { if (S().done[k] || S().done.noinv || S().done.quiet || k === 'noinv' && !S().pari) return; set({ done: { ...S().done, [k]: 1 } }); return note('kati', n[k][0], [[n[k][1], '@people'], [n[k][2], '']]); }
  }
  function note(who, t, btns, o = {}) {
    closeNote(); const e = document.createElement('div'); e.className = 'd3note'; e.innerHTML = `${hand(who, o.score)}<div class="d3ans acts ${btns.length === 2 ? 'two' : ''}">${btns.map(([x], i) => `<button class="btn alt" data-n="${i}">${esc(x)}</button>`).join('')}</div>`; stage.append(e);
    over = { e, btns, later: btns.some(b => b[1] === ''), who, t }; A.tgBack(); requestAnimationFrame(() => e.classList.add('on')); A.ding(); A.haptic('success');
    raise(e.querySelector('.w3')).then(() => over?.e === e && A.type(e.querySelector('.say'), t)).then(() => { if (over?.e === e) e.classList.add('done'); });
  }
  function closeNote() { if (!over) return; const e = over.e; over = null; e.classList.remove('on'); e.style.pointerEvents = 'none'; setTimeout(() => e.remove(), 260); }
  function noteTap(i) {
    const o = over; if (!o.e.classList.contains('done')) return A.skip(); const [, to] = o.btns[i]; A.haptic('tap');
    if (to === 'rev') { closeNote(); return; } if (o.go) return o.go(i);
    closeNote(); if (!to) { shownAt = Date.now(); if (!A.coast.isOpen() && /^@(pad|people|team|fin|club|map)$/.test(S().at)) show(S().at, true); else if (A.coast.isOpen() && A.coast.at() === 'home') A.coast.refit(); return; }
    if (A.coast.isOpen()) A.coast.close(true); cam = 0; go(to);
  }
  function msg(id) {   // проверка: сообщение Кэти на выбранный счёт
    const m = U.msgs.find(x => x.id === id), own = { andre: 'bg-andre', mike: 'bg-mike', club: 'bg-club', map: 'bg-map' }[m.art]; pic(m.art, own ? { src: img(own) } : {}); $('#body').classList.add('away');
    note('kati', m.t, m.b.map(b => [b, '']), { score: /:/.test(m.id) ? m.id.replace(':', ' : ') : (m.n.match(/\d : \d/) || [''])[0] });
    over.go = () => { closeNote(); $('#body').classList.remove('away'); const w = /^4:[0-3]$/.test(id), l = id === '4:4'; if (w) return go('b14.0'); if (l) return go('b14.6'); if (/Жителей/.test(m.b[0]) && 0) return; show('@rev', true); };
  }

  // ---------- действия кнопок ----------
  async function pay(d, t) { const s = A.st; A.st = { ...s, oasis: s.oasis - d }; set({ ops: [...S().ops, [t, -d]].slice(-6) }); await A.count('oasis', A.st.oasis); }
  const ACT = {
    here: s => { if (!free().includes(s) || S().cur) return A.toast(U.toast.wait); set({ cur: s, want: null }); go('@draw', { clear: 1 }); },
    okproj: () => { const s = S().cur; if (!s || v(s)) return go('@club'); setV(s, 1); go('@bye:andre', { clear: 1 }); },
    okest: async () => { const s = S().cur; if (!s || v(s) !== 1) return go('@club'); setV(s, 2); await pay(PRICE[s], f(U.pad.ops.mats, { v: nm(s) })); go('@ship', { clear: 1 }); },
    build: () => { const s = S().cur; if (!s || v(s) !== 2) return go('@club'); set({ cur: null, pn: S().pn + 1 }); enqueue([s], BUILD3); go('@site:' + s, { clear: 1 }); },
    accept: async s => {
      if (v(s) !== 4) return go('@map'); const c = A.st.coast || {}; A.st = { ...A.st, me: A.st.me + PRIZE, coast: { ...c, built: [...new Set([...(c.built || []), s])] } }; set({ v: { ...S().v, [s]: 5 }, ops: [...S().ops, [f(U.pad.ops.prize, { v: nm(s) }), PRIZE]].slice(-6), hist: [] });
      await A.coins($('#body [data-prize] .coin'), $('[data-ac=me] .coin')); await A.count('me', A.st.me);
      if (allBuilt()) { A.st = { ...A.st, done: [...new Set([...A.st.done, 'villas4'])] }; set({ task: 2 }); due('eve', 5000); due('katiw', 50000); }
      const nx = ready()[0]; if (nx) { const m = $('#npc')?.firstElementChild; if (m) await m.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-520px)', opacity: 0 }], { duration: 1100 / A.speed(), easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); return go('@acc:' + nx, { clear: 1 }); }   // Майк сразу ведёт к следующей готовой вилле, без похода в Клабхаус
      go('@map', { clear: 1 });
    },
    order: () => { const l = free(); if (!cnt() || !l.length || S().batch) return A.toast(U.toast.all); set({ batch: { list: l, st: 'draw' }, want: null, done: { ...S().done, order: 1 } }); due('proj', 9000); A.toast(U.order[10]); show('@team', true); },
    visit: w => { const s = { andre: '7.2', anna: '7.3', mike: '7.4', kati: '7.5' }[w], d = S(), hot = team()[w]?.[1]; if (s && !d.talk[w] && !hot && !d.batch && d.ph === 'day' && !allBuilt() && (d.bs.length || cnt())) { set({ talk: { ...d.talk, [w]: 1 } }); return go('a' + s); } go('@vis:' + w); },
    kbye: () => { set({ gone: { ...S().gone, kati: 1 }, hist: [], at: '@map' }); go('@home'); },
    item: id => shop('item', id), people: () => S().ph === 'night' ? go('@people') : A.toast(U.toast.people), back: () => back() || go('@pad'),
    ra: a => { const [i, j] = a.split(':').map(Number), s = U.res.steps[i - 1][3][j]; if (i === 16) { set({ fr: s[1] }); return go('@res:17'); } const t = s[1].slice(1); go(/^\d/.test(t) ? '@res:' + t : t); },
    msg: a => msg(a), restart: () => start({ fresh: 1 }), exit: () => A.menu(), shut: () => sheet(),
    shcopy: () => { copy(shrT); sheet(); }, shsend: () => shareTg(), back2: () => go('@club'), est: s => openEst(s), foldback: () => back() || go('@club'), ptc: i => copy(U.promo.texts[pg][i]), pts: i => share(U.promo.texts[pg][i]), ppic: s => share(U.promo.texts[pg][0] + '\n' + new URL(P('v-' + s), location.href).href), pvid: () => share(U.invite + '\n' + new URL('assets/video/intro.mp4', location.href).href),
  };

  // ---------- нажатия ----------
  function closeTip() {}
  let busy = false;
  async function click(e) {
    const t = e.target.closest('button,a,[data-go],[data-act]'), d = t?.dataset;
    if (over && e.target.closest('.d3note')) { if (d?.n !== undefined) return noteTap(+d.n); return A.skip(); }
    if (over) return;
    if (sheetEl && !e.target.closest('.d3sheet')) return;
    if (!d || t.disabled) return A.skip();
    if (d.toast3) return A.toast(U.toast[d.toast3] || U.club[d.toast3]);
    if (d.menu3) { const k = d.menu3; A.haptic('tap'); if (S().ph === 'eve' && k !== 'biz') return k === 'people' ? 0 : A.toast(U.toast.eve); if (k === 'oasis') return go('@map'); if (k === 'pad') return go('@pad'); if (k === 'build') { const s = ready()[0] || S().bs[0]?.l[0]; return allBuilt() ? A.toast(U.toast.built) : go(s ? '@site:' + s : '@club'); } if (k === 'people') return S().ph === 'night' ? go('@people') : /^@res/.test(S().at) ? 0 : A.toast(U.toast.people); return A.toast(U.toast.biz); }
    if (d.plotn !== undefined) { plot = +d.plotn; A.haptic('light'); return pickPaint(); } if (d.plotd) { plot = Math.max(0, Math.min(3, plot + +d.plotd)); A.haptic('light'); return pickPaint(); }
    if (d.proj3) return A.openProj(d.proj3);
    if (d.r) return resTap(d.r, t); if ('back3' in d) return back();
    if (busy) return;
    if (t.closest('.acts,.fwd') && !stage.classList.contains('done')) return A.skip();
    A.haptic('tap'); A.skip();
    busy = true; try {
      if (d.b !== undefined) { const n = N[S().at]; if (!n) { const q = Q?.[+d.b]?.[1]; if (!q) return; return q.startsWith('act:') ? await ACT[q.slice(4)]() : await go(q); } const b = n.buttons[+d.b]; if (!b) return; const me0 = A.st.me; fx(b.do); if (A.st.me !== me0) { await go(b.to, { clear: 1 }); A.count('me', A.st.me); return; } await go(b.to, { clear: ['a2.10', 'b1.1', 'b12.20', 'b10.1'].includes(n.id) || /^b1\.2/.test(n.id) }); if (n.id === 'a9.6') set({ ph: 'eve', hist: [], due: S().due.filter(x => x.k !== 'eve' && x.k !== 'katiw') }); if (/^b11\.2/.test(n.id)) set({ ph: 'night', hist: [] }); return; }
      if (d.act) { const i = d.act.indexOf(':'), k = i < 0 ? d.act : d.act.slice(0, i); await ACT[k]?.(i < 0 ? undefined : d.act.slice(i + 1)); return; }
      if (d.go) await go(d.go);
    } finally { busy = false; }
  }
  const swipe = dx => { if (S().at.startsWith('@pick')) { plot = Math.max(0, Math.min(3, plot + dx)); pickPaint(); } };
  return { start, stop, click, back, swipe, shopClosed, get on() { return open; }, get canBack() { return open && (!!over || !!sheetEl || S().hist.length > 0 || toMap()); }, refit: () => { if (open && !A.coast.isOpen() && S().at === '@map') show('@map', true); }, get state() { return S(); }, nodes: () => N, get over() { return !!over; }, get noteDone() { return !!over && over.e.classList.contains('done'); }, go, hide, fromShore, enter: () => fromShore(S().ph === 'night' ? 'b12.1' : allBuilt() ? 'a9.6' : '@inside'), get hasPad() { return !!S() && !/^a[12]\.[0-9](\D|$)/.test(S().at) && S().ph !== 'eve'; },
    shore: { get cam() { return cam; }, v, pct, busy: s => s === S().cur || !!S().batch?.list.includes(s) },
    pick: s => { if (!open || S().ph !== 'day' || !free().includes(s)) return false; const c = cam && cnt(); set({ want: s }); fromShore(c ? '@team' : '@map'); return true; } };
}
