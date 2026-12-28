// День третий: планёрка, планшет управления, четыре виллы в любом порядке, вечер с Кэти, «Жители», свободная ночь.
// Кадры и реплики — в scenario/day3.src.txt, подписи живых экранов — в locales/day3.ui.*.json. Здесь только правила и вид.
import { ICON, LOC } from './screens.js?v=2508305b';
import * as VF from './villafx.js?v=2508305b';
import { BUILD3, REVIEW, BOT } from './config.js?v=2508305b';

export function initDay3(A) {
  const P = k => `assets/d3/${k}.webp`, img = A.img, num = A.num, $ = A.$, stage = A.stage;
  const ALL = ['flamingo', 'pearl', 'lagoon', 'graphite', 'neon'], NB = ['flamingo', 'pearl', 'graphite', 'neon'], NO = { flamingo: 4, pearl: 2, lagoon: 1, graphite: 3, neon: 5 };
  const PRICE = { flamingo: 4650, pearl: 4870, graphite: 4920, neon: 4790 }, MAT = { flamingo: [1620, 1480, 640, 380, 530], pearl: [1740, 1560, 610, 410, 550], graphite: [1690, 1610, 820, 300, 500], neon: [1580, 1690, 760, 240, 520] };
  const PRIZE = 100, coin = `<img class="coin" src="${img('coin')}" alt="">`;
  let N = null, T = null, U = null, R = null, open = false, tk = 0, clock = 0, over = null, shownAt = 0, frame = '', nightAt = 0, plot = 0, padTop = 0;
  // v: 0 свободен · 1 проект одобрен · 2 смета оплачена · 3 в стройке или в очереди · 4 построена · 5 принята
  const D0 = () => ({ at: 'a1.1', hist: [], v: {}, pn: 0, cur: null, batch: null, b: null, q: [], due: [], inbox: [], mood: { a: 0, t: 0, d: 0 }, lm: 't', talk: {}, ph: 'day', task: 0, pari: 0, inv: 0, ks: 0, ops: [], ord: null, off: [], done: {} });
  const S = () => A.st.d3, set = p => { A.st = { ...A.st, d3: { ...S(), ...p } }; A.save(); };
  const v = s => s === 'lagoon' ? 5 : S().v[s] || 0, setV = (s, x) => set({ v: { ...S().v, [s]: x } });
  const cnt = () => NB.filter(s => v(s) === 5).length, free = () => NB.filter(s => !v(s) && s !== S().cur && !(S().batch?.list || []).includes(s));
  const nm = s => U.names[s], f = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? _);
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const txt = t => esc(t).replace(/@name/g, '@' + esc(A.user().name));
  const face = w => `<span class="face f-${w}"><img src="${img('npc-' + w)}" alt=""></span>`;
  const sum = (n, sign = '') => `<span class="sum"><b>${sign}${num(n)}</b>${coin}<em>DMC</em></span>`;
  const btn = (t, go, cls = '') => `<button class="btn ${cls}" data-go="${go}">${esc(t)}</button>`;
  const act = (t, a, cls = '') => `<button class="btn ${cls}" data-act="${a}">${esc(t)}</button>`;
  const say = '<div class="say"></div>', base = k => k.split('~')[0];
  const ownTree = () => (A.st.coast?.owned || []).length > 0;
  const allBuilt = () => cnt() === 4;

  // ---------- загрузка, начало, продолжение ----------
  async function load() {
    if (N) return; const j = u => fetch(u + '?v=' + A.ver).then(r => { if (!r.ok) throw Error(u); return r.json(); });
    const [s, t, u, r] = await Promise.all([j('scenario/day3.json'), j(`locales/day3.${A.lang}.json`), j(`locales/day3.ui.${A.lang}.json`), j('data/res.json')]); N = s.nodes; for (const n of Object.values(N)) n.art = n.art || '-'; T = t; U = u; R = r;
  }
  function reset() {
    const b = A.st.d3base || { me: A.st.me, oasis: A.st.oasis, owned: A.st.coast?.owned || [] };
    A.st = { ...A.st, d3base: b, me: b.me, oasis: 20220, stage: 4, coast: { ...(A.st.coast || { cart: [], orders: 0 }), cart: [], owned: b.owned, built: [] }, d3: D0() }; A.save();
  }
  async function start(o = {}) {
    await load(); if (!S() || o.fresh) reset(); open = true; stage.classList.add('d3'); clearInterval(clock); clock = setInterval(tick, 400); A.money(); closeNote(); frame = '';
    if (o.at) jump(o.at); else show(S().at);
  }
  function stop() { open = false; tk++; clearInterval(clock); VF.stop(); closeNote(); sheet(); stage.classList.remove('d3', 'd3bare'); $('#bg').dataset.k = ''; $('#bg').innerHTML = ''; $('#slot').className = ''; }
  // сразу нужный экран (проверка): вечер и ночь — со всеми построенными виллами
  function jump(id) {
    const eve = /^b|^@(res|people|rev|end|shore)/.test(id); reset();
    if (id.startsWith('a') && !/^a[12]\./.test(id) || /^@/.test(id) || eve) A.st = { ...A.st, me: A.st.me + 2150 };
    if (eve || /^(a9|@(five|task|day))/.test(id)) { A.st = { ...A.st, oasis: 990, me: A.st.me + 400, coast: { ...A.st.coast, built: NB.slice() } }; set({ v: Object.fromEntries(NB.map(s => [s, 5])), task: eve || /a9|day/.test(id) ? 2 : 0, pn: 4 }); }
    if (/^b12|^@(people|shore|end)/.test(id)) set({ ph: 'night', pari: 1 }); else if (eve) set({ ph: 'eve' });
    set({ at: id }); A.money(); show(id);
  }

  // ---------- переходы ----------
  const topMood = () => { const m = S().mood, b = Math.max(m.a, m.t, m.d); return m[S().lm] === b ? S().lm : ['a', 't', 'd'].find(k => m[k] === b); };
  async function go(id, o = {}) {
    if (!open || !id) return; const my = tk;
    if (id.startsWith('@mood:')) id = 'b' + id.slice(6) + { a: 'а', t: 'б', d: 'в' }[topMood()];
    if (id === '@shop' || id === '@home') return shop(id === '@shop' ? 'shop' : 'home');
    if (id === '@share') return share();
    if (id === '@rev' && !REVIEW) id = '@end';
    stage.classList.remove('done');
    // бретелька упала — Кэти всегда возвращает её рукой, какая бы реплика ни шла дальше
    const nx = N[id]?.art ? base(N[id].art) : ''; if (frame === 'k17' && nx !== 'k18') { await strap(); if (my !== tk) return; }
    if (!o.back) { const h = S().at !== id ? [...S().hist, S().at].slice(-30) : S().hist; set({ at: id, hist: o.clear ? [] : h }); } else set({ at: id });
    await A.boardOut(N[id]?.kind === 'cab' && N[id].art !== '-' ? id : null); if (my !== tk) return; show(id);
  }
  function back() {
    if (over) { if (over.later) closeNote(); return true; } if (sheetEl) { sheet(); return true; }
    const h = S().hist.slice(); if (!h.length) return false; const id = h.pop(); set({ hist: h }); go(id, { back: 1 }); return true;
  }
  function fx(list) {
    for (const e of list || []) { let m; if (m = e.match(/^(me|oasis)([+-])(\d+)$/)) A.st = { ...A.st, [m[1]]: A.st[m[1]] + (m[2] === '+' ? 1 : -1) * +m[3] };
      else if (m = e.match(/^mood:(\w)$/)) set({ mood: { ...S().mood, [m[1]]: S().mood[m[1]] + 1 }, lm: m[1] }); else set({ [e]: 1 }); }
    A.save();
  }

  // ---------- картинка на весь экран ----------
  const CAM = { d: 'translate(-336px,-790px) scale(1.913)', l: 'translate(-60px,-40px) scale(1.654)', r: 'translate(-250px,-40px) scale(1.654)' };
  const TOPS = /^(k0|k1|k2|k3[01]|f|dream|sofa|dawn)/;   // кадры вечера: лицо сверху, низ под реплику
  function pic(key, o = {}) {
    const b = $('#bg'), [k, cam] = (key || '').split('~'), id = 'd3:' + k + (o.dim || ''); frame = k;
    if (!key) { if (b.dataset.k !== 'd3:') { b.dataset.k = 'd3:'; b.innerHTML = ''; } return Promise.resolve(); }
    const tf = CAM[cam] || 'none';
    if (b.dataset.k === id) { const i = b.lastElementChild?.querySelector('.fi'); if (i) i.style.transform = tf; return Promise.resolve(); }
    b.dataset.k = id; const w = document.createElement('div'); w.className = 'fr' + (TOPS.test(k) ? ' tp' : '') + (o.dim ? ' dm' : ''); const src = o.src || P(k);
    w.innerHTML = `<div class="fi" style="transform:${tf}"><img src="${src}" alt="">${k === 'k21' ? `<video src="assets/d3/robot.mp4" muted playsinline autoplay></video>` : ''}${glow(k)}</div>`; b.append(w);
    const im = w.querySelector('img'); return Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(() => { w.classList.add('on'); setTimeout(() => { while (b.children.length > 1 && b.firstElementChild !== w) b.firstElementChild.remove(); }, 1100 / A.speed()); });
  }
  // живой свет в кадрах гостиной: лампа, свеча, лунная дорожка
  const glow = k => /^(k06|k07|k08|k09|k11|k16|k17|k18|k20|k25|f39|f40|f41|f42|f43|sofa)$/.test(k) ? '<i class="glx3 lamp"></i><i class="glx3 moon"></i>' : /^(k02|k03|k21)$/.test(k) ? '<i class="glx3 lamp"></i>' : /^(k13|k14|k30|k31)$/.test(k) ? '<i class="glx3 lamp2"></i>' : k === 'f44' || k === 'dream' ? '<i class="glx3 moon m2"></i>' : /^k3[3-7]$/.test(k) ? '<i class="glx3 lampc"></i>' : '';
  async function strap() { $('#body').classList.add('away'); await pic('k18'); A.haptic('light'); await A.wait(1700); $('#body').classList.remove('away'); }

  // ---------- общий вид экрана ----------
  function paint(o) {
    stage.classList.remove('done'); stage.dataset.id = 'D3'; stage.dataset.kind = o.kind; stage.dataset.art = o.art || '';
    stage.classList.toggle('cabin', o.kind === 'cab'); stage.classList.toggle('dim', false); stage.classList.toggle('nohead', false);
    const mode = o.head || 'bare'; stage.classList.toggle('d3bare', mode === 'bare'); $('#head').className = 'on' + (mode === 'me' ? ' solo' : '') + (mode === 'bare' ? ' bare' : ''); A.headUser();
    const w = o.who || '', npc = $('#npc'); if (npc.dataset.who !== w) { npc.dataset.who = w; npc.innerHTML = w ? `<img src="${img('npc-' + w)}" alt="">` : ''; } A.npcBox();
    $('#slot').className = o.kind === 'cab' ? 'on' : ''; VF.stop();
    const b = $('#body'); b.className = 'k-d3 v-' + o.kind + (o.still ? ' still' : ''); b.innerHTML = o.html; A.names();
    tabs(o.menu); A.board(o.board || null); if (w) A.alive($('#npc img'), w); A.mouth(''); shownAt = Date.now(); A.tgBack();
  }
  function tabs(cur) { const t = $('#tabs'); if (!cur) { t.className = ''; t.innerHTML = ''; return; }
    const lock = k => k === 'biz' || k === 'people' && S().ph !== 'night' && cur !== 'people'; t.className = 'on menu';
    t.innerHTML = U.menu.map(([k, x]) => `<button class="tb ${k === cur ? 'op cur' : lock(k) ? '' : 'op'}" data-menu3="${k}">${ICON[k]}${lock(k) ? `<u>${ICON.lock}</u>` : ''}<span>${x}</span></button>`).join(''); }
  async function finish(my, el, t, instant) { if (el) await A.type(el, t, instant); if (my !== tk) return false; stage.classList.add('done'); return true; }

  async function show(id, still) {
    const my = ++tk; closeTip(); A.hush(); A.music(id.startsWith('b') || id.startsWith('@res') ? 'deep2' : S().ph === 'night' ? 'deep3' : 'day2');
    const n = N[id];
    if (!n) { const [name, arg] = id.slice(1).split(':'); if (!V[name]) return show(S().ph === 'night' ? 'b12.1' : '@pad'); await V[name](my, arg, still); preload(); return; }
    await K[n.kind](n, my, still); preload(n);
  }
  function preload(n) { for (const b of n?.buttons || []) { const x = N[b.to]; if (x && x.art !== '-' && x.kind !== 'cab' && x.kind !== 'pad' && !/^(club|map|andre|mike)$/.test(x.art)) A.pre(P(base(x.art))); } if (n && base(n.art || '') === 'k17') A.pre(P('k18')); }
  const T_ = n => { let t = T[n.id + '.text'] || ''; if (n.id === 'b12.19' && !S().pari) t = U.morning2; return t === '-' ? '' : t; };
  const label = (n, i) => T[`${n.id}.b${i}`];
  const arrow = n => n.buttons.length === 1 && label(n, 0) === 'Далее';
  const answers = n => arrow(n) ? `<div class="d3ans acts nx"><button class="pg fwd" data-b="0">›</button></div>` : `<div class="d3ans acts">${n.buttons.map((b, i) => `<button class="btn alt" data-b="${i}">${esc(label(n, i))}</button>`).join('')}</div>`;

  // ---------- кадры сценария ----------
  const K = {
    async say(n, my, still) {
      let a = n.art, k = base(a); if (k === 'k18' && frame !== 'k17' && frame !== 'k18') a = 'k08';   // рука у бретельки только если она упала
      const t = T_(n), who = U.who[n.who], p = pic(a); if (n.id === 'b14.0') pic('coast5');
      const cam = n.id === 'b2.1' || n.id === 'b14.0';
      paint({ kind: 'say', art: k, html: `${t ? `<div class="d3say${who ? '' : ' nar'}">${who ? `<h4>${who}</h4>` : ''}<div class="dlg">${say}</div></div>` : ''}${answers(n)}`, still });
      await p; if (my !== tk) return; if (cam && !still) await A.wait(700); if (my !== tk) return;
      await finish(my, $('#body .say'), t, still);
      if (n.id === 'b12.6' && !S().done.k1) later('k1', 3000);
    },
    async watch(n, my, still) {
      const p = pic(n.art, { dim: 1 }); paint({ kind: 'watch3', html: hand(U.msgOf[n.who]) + answers(n), still }); await p; if (my !== tk) return; await raise($('#body .w3'), still); if (my !== tk) return; if (!still) A.ding(); await finish(my, $('#body .say'), T_(n), still);
    },
    async dream(n, my) { const p = pic(n.art); paint({ kind: 'dream', html: '' }); await p; A.haptic('success'); await A.wait(3600); if (my !== tk) return; stage.classList.add('done'); go(n.buttons[0].to); },
    async fade(n, my, still) { const p = pic(n.art); paint({ kind: 'fade', html: `<div class="d3say nar"><div class="dlg">${say}</div></div>${answers(n)}` }); await p; if (my !== tk) return; $('#bg .fr:last-child')?.classList.add('fadeout'); await finish(my, $('#body .say'), T_(n), still); },
    async club0(n, my) { club(true); await finish(my); },
    async cab(n, my, still) { const a = n.art; await cab(my, n.who, T_(n), { board: a === '-' ? null : { key: n.id, html: panel(a) }, n, still }); },
    async pad(n, my, still) {
      const i = +n.id.slice(3), last = i === 11; const same = stage.dataset.kind === 'pad' && $('#body .d3tour');
      padPaint(T_(n), { tour: `<div class="d3pg d3tour"><button class="out3" data-go="a3.11" ${last ? 'hidden' : ''}>${U.skip}</button><span></span><button class="pg" data-go="a3.${i - 1}" ${i === 1 ? 'disabled' : ''}>‹</button><b>${i} / 11</b><button class="pg fw" data-b="0" ${last ? 'disabled' : ''}>›</button></div>`, btns: last ? n.buttons.map((b, j) => `<button class="btn ${j ? 'alt' : ''}" data-b="${j}">${esc(label(n, j))}</button>`).join('') : '', still: same });
      const h = n.art !== '-' && $(`#body [data-hl~="${n.art}"]`); if (h) { h.classList.add('hl'); const sc = $('#body .d3sc'); scrollTo3(sc, h); } $('#body .d3sc').classList.add('nosc');
      await finish(my, $('#body .say'), T_(n), still);
    },
  };
  function scrollTo3(sc, el) { const k = stage.getBoundingClientRect().width / 780, e = el.getBoundingClientRect(), bl = el.closest('.rc,.pbx3')?.getBoundingClientRect() || e, tp = (e.bottom - bl.top) / k < sc.clientHeight - 60 ? bl.top : e.top, y = (tp - sc.getBoundingClientRect().top) / k + sc.scrollTop - 24, max = sc.scrollHeight - sc.clientHeight; sc.scrollTo({ top: Math.max(0, Math.min(max, y)), behavior: A.speed() > 3 ? 'auto' : 'smooth' }); }
  const hand = (cap, score) => `<div class="w3"><div class="wc"><small>${cap}</small>${score ? `<b class="wsc">${score}</b>` : ''}${say}</div><i class="wray"></i><img class="wh" src="${img('wrist')}" alt=""></div>`;
  async function raise(w, still) { if (!w) return; void w.offsetWidth; w.classList.add('go'); if (!still) await A.wait(850); }

  // ---------- кабинет ----------
  const BP = { itog: () => { const [a, b, ...r] = U.board.itog; return `<div class="d3b"><div class="bt"><b>${a}</b><span>${b}</span></div>${r.map(([x, y], i) => `<div class="br"><span>${x}</span><b class="${i ? 'g' : 'ok'}">${y}</b></div>`).join('')}</div>`; },
    pay: () => `<div class="d3b"><div class="bt"><b>${U.board.pay[0]}</b><span>${U.board.pay[1]}</span></div><div class="bpay"><img src="${img('i-wallet')}" alt="">${sum(2150, '+')}</div></div>`,
    row: () => `<div class="d3b pad0"><div class="bt"><b>${U.board.row[0]}</b><span>${U.board.row[1]}</span></div><img class="brow" src="${P('row1')}" alt=""></div>`,
    tab: () => `<div class="d3b btab"><img src="${img('it-tablet')}" alt=""></div>` };
  const panel = a => BP[a]();
  const projPanel = s => `<div class="d3b pad0"><img class="bproj" src="${P('proj-' + s)}" alt=""><span class="btag">${nm(s)} · ${f(U.proj[1], { n: '№' + NO[s] })}</span></div>`;
  const estPanel = s => `<div class="d3b"><div class="bt"><b>${U.board.smeta[0]}</b><span>${f(U.board.smeta[1], { n: '№' + NO[s] })}</span></div><div class="br"><span>${nm(s)}</span></div><div class="br"><span>${U.board.smeta[2]}</span>${sum(PRICE[s])}</div><div class="br"><span>${U.board.smeta[3]}</span>${sum(A.st.oasis - PRICE[s])}</div></div>`;
  async function cab(my, who, text, o = {}) {   // o.btns — [[подпись, цель или act:…]], o.n — кадр сценария
    pic(who, { src: img('bg-' + who) }); const n = o.n, nx = n ? arrow(n) : o.next;
    const bs = n ? nx ? '' : n.buttons.map((b, i) => `<button class="btn ${i || n.buttons.length === 1 ? '' : 'alt'}" data-b="${i}">${esc(label(n, i))}</button>`) : (o.btns || []).map(([t, g], i, a) => g.startsWith('act:') ? act(t, g.slice(4), i || a.length === 1 ? '' : 'alt') : btn(t, g, i || a.length === 1 ? '' : 'alt'));
    const list = Array.isArray(bs) ? bs : [], W = A.who[who];
    paint({ kind: 'cab', who, head: 'all', board: o.board, still: o.still || stage.dataset.kind === 'cab' && $('#npc').dataset.who === who && $('#body .cab'), html: `<div class="cab"><h4>${(who === 'monica' ? 'iМОНИКА' : W[0].toUpperCase()) + ' · ' + W[1]}</h4><div class="dlg">${say}</div><div class="pager">${S().hist.length ? '<button class="pg" data-back3>‹</button>' : ''}${nx ? `<button class="pg fwd" ${n ? 'data-b="0"' : `data-go="${o.next}"`}>›</button>` : ''}</div><div class="acts ${list.length === 2 ? 'two' : ''}">${list.join('')}</div></div>` });
    return finish(my, $('#body .say'), text, o.still);
  }

  // ---------- планшет ----------
  const blk = (k, t, rt, inner, hl = '') => `<section class="pbx3 pb-${k}" data-hl="${k} ${hl}"><header><b>${t}</b>${rt ? `<span>${rt}</span>` : ''}</header>${inner}</section>`;
  const left = () => S().b ? Math.max(0, Math.ceil((S().b.t0 + S().b.d - Date.now()) / 1000)) : 0;
  const mmss = s => `${String(s / 60 | 0).padStart(2, 0)}:${String(s % 60 | 0).padStart(2, 0)}`;
  const pct = s => v(s) >= 4 ? 100 : S().b?.s === s ? Math.min(99, Math.floor((Date.now() - S().b.t0) / S().b.d * 100)) : 0;
  const rowPic = () => { const on = NB.filter(s => v(s) >= 4); return `<div class="rowp"><img src="${P('row1')}" alt="">${ALL.map((s, i) => { const x = v(s); return s !== 'lagoon' && x >= 3 ? `<i class="rs ${x === 3 ? 'bl' : ''}" style="left:${SEG[i][0]}%;width:${SEG[i][1]}%;background-image:url(${P('row5')});background-position:${SEG[i][0] / (100 - SEG[i][1]) * 100}% 0;background-size:${10000 / SEG[i][1]}% 100%"></i>` : ''; }).join('')}</div>`; };
  const SEG = [[7, 18.4], [23.6, 17], [40, 16], [58, 18], [75, 22]];
  const opsRows = () => [...S().ops].reverse().concat([[U.pad.ops.rew, 2150, 1], [U.pad.ops.lag, -4780, 0]]).slice(0, 2).map(([t, x]) => `<div class="pr"><span>${t}</span><b class="${x > 0 ? 'ok' : ''}">${x > 0 ? '+' : '−'}${num(Math.abs(x))}</b></div>`).join('');
  function team() { const p = U.pad, b = S().batch, c = S().cur, st = p.st, rd = NB.find(s => v(s) === 4), o = {};
    o.andre = b?.st === 'draw' ? [st.draws] : b?.st === 'proj' || c && !v(c) ? [st.wait, 1] : [st.free]; o.anna = b?.st === 'count' ? [st.counts] : b?.st === 'est' || c && v(c) === 1 ? [st.wait, 1] : [st.freeA];
    o.mike = rd ? [st.ready, 1] : S().b ? [f(st.builds, { n: `<i data-left>${mmss(left())}</i>` }), 0, 1] : b?.st === 'cmd' || c && v(c) === 2 ? [st.cmd, 1] : allBuilt() ? [st.done, 0, 1] : [st.here]; o.kati = allBuilt() ? S().task ? [st.busy, 0, 1] : [st.task, 1] : [st.self]; return o; }
  const B = {
    sum: () => { const p = U.pad.sum, n = cnt() + 1; return blk('sum', p[0], p[1], `<div class="p3"><div><b>${n}</b><em>/ 5</em><span>${p[2]}</span></div><div><b>0</b><em>/ 340</em><span>${p[3]}</span></div><div><b>0</b><span>${p[4]}</span></div></div><div class="pr"><span>${p[5]}</span><b class="g">${n * 20} %</b></div><div class="pbarx3"><i style="width:${n * 20}%"></i></div>`); },
    mon: () => { const p = U.pad.mon; return blk('mon', p[0], '', `<div class="p2"><div data-hl="acc0"><img class="oa" src="${img('oasis')}" alt=""><h6>${p[1]}</h6>${sum(A.st.oasis)}<span>${p[2]}</span></div><div data-hl="acc1"><img src="${img('i-wallet')}" alt=""><h6>${p[3]}</h6>${sum(A.st.me)}<span>${p[4]}</span></div></div>${opsRows()}`); },
    bea: () => { const p = U.pad, fr = NB.filter(s => !v(s)).length, bl = S().b || S().q.length; const a = prime();
      return blk('bea', p.bea[0], bl ? p.bea[3] : allBuilt() ? p.bea[2] : p.free[fr] || '', `${rowPic()}<div class="ptl">${ALL.map(s => { const x = v(s); return `<button class="${x >= 4 ? 'ok' : x ? 'midx3' : ''}" data-plot3="${s}">№${NO[s]} ${x === 5 ? '✓' : x === 4 ? '!' : x === 3 ? `<i data-pct="${s}">${pct(s)}%</i>` : '+'}</button>`; }).join('')}</div>${a.shore ? act(a.shore[0], a.shore[1], a.shore[2] || '') : ''}`); },
    team: () => { const p = U.pad, st = team(); return blk('team', p.team[0], '', `<div class="ptm">${['andre', 'anna', 'mike', 'kati'].map((w, i) => `<div><div class="pw">${face(w)}<p><b>${p.roles[w][0]}</b><em>${p.roles[w][1]}</em><span class="${st[w][2] ? 'ok' : st[w][1] ? 'g' : ''}">${st[w][0]}</span></p></div><div class="pz" ${i ? '' : 'data-hl="tbtn"'}>${act(p.team[1], 'visit:' + w, 'alt')}${act(p.team[2], 'order:' + w, st[w][1] ? '' : 'alt')}</div></div>`).join('')}</div>`); },
    task: () => { const p = U.pad.task, n = cnt(), t = ownTree(), k = S().task, a = (n === 4) + t + (k > 0); const r = (ok, x, y) => `<div class="ptx3 ${ok ? 'ok' : ''}"><i>${ok ? '✓' : ''}</i><span>${x}</span><b>${y}</b></div>`; return blk('task', p[0], f(p[1], { a, b: 3 }), r(n === 4, p[2], n === 4 ? p[10] : f(p[3], { n })) + r(t, p[4], t ? p[10] : p[5]) + r(k > 0, p[6], k ? p[9] : n === 4 ? p[8] : p[7])); },
    shop: () => { const p = U.pad.shop; return blk('shop', p[0], p[1], `<div class="psh2">${[['palm', p[2], 350], ['plum', p[3], 450]].map(([k, t, c]) => `<button data-act="item:${k}"><img src="assets/coast/card-${k}.webp" alt=""><p><b>${t}</b>${(A.st.coast?.owned || []).includes(k) ? '<i class="ok">✓</i>' : `<span class="sum"><b>${c}</b>${coin}</span>`}</p></button>`).join('')}</div>${btn(p[4], '@shop')}`); },
    go: () => { const p = U.pad.go; return blk('go', p[0], '', `<div class="pgo">${btn(p[1], '@home', 'alt')}${btn(p[2], '@club', 'alt')}${act(p[3], 'people', 'alt')}${btn(p[4], '@map', 'alt')}</div>`); },
  };
  // главное действие сейчас: текст Моники, кнопка наверху и кнопка у берега
  function prime() {
    const p = U.pad, s = p.say, a = p.act, d = S(), rd = NB.find(x => v(x) === 4), fr = free(), o = { btns: [] }, one = fr.length;
    if (d.ph === 'night') { o.say = s.night; o.btns = [[a.home, 'go:b12.1'], [a.walk, 'go:@map', 'alt']]; o.shore = [a.shore, 'go:@shore', 'alt']; return o; }
    if (allBuilt()) { if (!d.task) { o.say = s.all; o.btns = [[a.task, 'go:@task']]; } else if (d.task === 1) { o.say = s.wait; } else { o.say = ownTree() ? s.day : s.dayNo; o.btns = [[a.home, 'go:a9.6'], [a.walk, 'go:@map', 'alt']]; } o.shore = [a.shore, 'go:@home', 'alt']; return o; }
    if (rd) { o.say = f(s.ready, { v: nm(rd) }); o.btns = [[f(a.ready, { v: nm(rd) }), 'go:@acc:' + rd]]; }
    else if (d.batch?.st === 'proj') { o.say = s.proj; o.btns = [[a.proj, 'go:@projs']]; } else if (d.batch?.st === 'est') { o.say = s.est; o.btns = [[a.est, 'go:@ests']]; } else if (d.batch?.st === 'cmd') { o.say = s.cmd; o.btns = [[a.cmd, 'go:@cmd']]; }
    else if (d.cur && v(d.cur) < 3) { o.say = f(s.cont, { v: nm(d.cur) }); o.btns = [[[a.contP, a.contE, a.contB][v(d.cur)], 'cont']]; }
    else if (d.batch?.st === 'draw') o.say = s.sent; else if (d.batch?.st === 'count') o.say = s.sent2;
    else if (fr.length && cnt() + (d.b ? 1 : 0) + d.q.length === 0) { o.say = s.start; o.btns = [[a.choose, 'go:@choose']]; }
    else if (fr.length) { o.say = f(s.more, { n: U.left[fr.length] }); o.btns = [[a.order, 'go:@order'], [a.choose2, 'go:@choose', 'alt']]; }
    else o.say = s.walk;
    if (!o.btns.length && (d.b || d.q.length)) o.btns = [[a.watch, 'go:@site:' + (d.b?.s || d.q[0]), 'alt']];
    o.shore = d.b ? [a.watch, 'go:@site:' + d.b.s, 'alt'] : fr.length ? [a.choose, 'go:@choose', 'alt'] : null; return o;
  }
  const top = (t, who, extra = '') => `<div class="d3top"><h2><i>◆</i>${t}<i>◆</i></h2><div class="d3tk">${face(who)}${say}</div>${extra}</div>`;
  function padPaint(text, o = {}) {
    pic('map', { src: img('bg-map'), dim: 1 }); const y = o.still ? $('#body .d3sc')?.scrollTop : 0;
    paint({ kind: 'pad', menu: 'pad', still: o.still, html: `<div class="d3pad">${top(U.plans, 'monica', o.tour || '')}<div class="d3sc">${o.btns ? `<div class="pmain">${o.btns}</div>` : ''}${['sum', 'mon', 'bea', 'team', 'task', 'shop', 'go'].map(k => B[k]()).join('')}</div></div>` });
    if (y) $('#body .d3sc').scrollTop = y; A.alive($('#body .d3tk .face img'), 'monica');
  }
  const sub = (t, a, cls = '') => a.startsWith('go:') ? btn(t, a.slice(3), cls) : act(t, a, cls);
  // экран-карточка планшета: портрет, реплика, содержимое, кнопки
  function sheetView(o) { pic('map', { src: img('bg-map'), dim: 1 }); paint({ kind: 'pad', menu: o.menu || 'pad', still: o.still, html: `<div class="d3pad">${top(o.t, o.who)}<div class="d3sc">${o.html}</div></div>` }); A.alive($('#body .d3tk .face img'), o.who); }

  // ---------- живые экраны ----------
  const projCard = s => { const p = U.proj; return `<section class="pbx3"><header><b>${nm(s)}</b><span>${f(p[1], { n: '№' + NO[s] })}</span></header><img class="pimg" src="${P('proj-' + s)}" alt="">${[p[2], p[3], p[4]].map(([a, b]) => `<div class="pr xl"><span>${a}</span><b>${b}</b></div>`).join('')}</section>`; };
  const V = {
    async pad(my, arg, still) { const o = prime(); padPaint(o.say, { btns: o.btns.map(([t, a, c]) => sub(t, a, c)).join(''), still }); if (padTop && !still) $('#body .d3sc').scrollTop = padTop; padTop = 0; await finish(my, $('#body .say'), o.say, still); },
    async choose(my, arg, still) {
      const c = U.choose, lst = ALL; if (arg) plot = Math.max(0, lst.indexOf(arg)); else if (!still) plot = Math.max(0, lst.findIndex(s => s !== 'lagoon' && free().includes(s)));
      pic('map', { src: img('bg-map'), dim: 1 });
      paint({ kind: 'choose', head: 'all', menu: 'build', still, html: `<div class="d3ch"><h2>${c[0]}</h2><div class="ptl lg">${lst.map((s, i) => `<button data-plotn="${i}">№${NO[s]}${v(s) >= 4 ? ' ✓' : ''}</button>`).join('')}</div><div class="chv" data-swipe3><div class="cht">${lst.map(s => `<div class="chi" data-villa="${s}"><img src="${P('v-' + s)}" alt=""></div>`).join('')}</div><button class="ar l" data-plotd="-1">‹</button><button class="ar r" data-plotd="1">›</button></div><div class="chp"></div></div>` });
      choosePaint(); VF.mount($('#body'), P); stage.classList.add('done');
    },
    async and(my, arg, still) { const s = S().cur; if (!s) return go('@pad'); const i = Math.min(3, S().pn); await cab(my, 'andre', f(U.visits.andre[i], { v: nm(s) }), { still, board: { key: 'p' + s, html: projPanel(s) }, btns: [[i ? U.proj[5] : U.proj[9], i ? 'act:okproj' : '@proj']] }); },
    async proj(my, arg, still) { const s = S().cur, p = U.proj; if (!s) return go('@pad'); const t = arg ? p[8] : p[7]; sheetView({ t: p[0], who: 'andre', still: arg, html: projCard(s) + act(p[5], 'okproj') + (arg ? '' : btn(p[6], '@proj:1', 'alt')) }); await finish(my, $('#body .say'), t, still); },
    async ann(my, arg, still) { const s = S().cur; if (!s) return go('@pad'); const i = Math.min(3, S().pn); await cab(my, 'anna', f(U.visits.anna[i], { left: num(A.st.oasis - PRICE[s]) }), { still, board: i ? { key: 'e' + s, html: estPanel(s) } : null, btns: [[i ? U.est[5] : U.est[9], i ? 'act:okest' : '@est']] }); },
    async est(my, arg, still) { const s = S().cur, e = U.est; if (!s) return go('@pad'); sheetView({ t: e[0], who: 'anna', still: arg, html: `<section class="pbx3"><header><b>${e[1]}</b><span>${nm(s)}</span></header>${U.mats.map((m, i) => `<div class="pr xl ln"><span class="wt">${m}</span><b>${num(MAT[s][i])} DMC</b></div>`).join('')}<div class="pr tot"><span>${e[2]}</span>${sum(PRICE[s])}</div><div class="pr"><span>${e[3]}</span><b>${num(A.st.oasis - PRICE[s])} DMC</b></div><p class="okl">${e[4]}</p></section>${act(e[5], 'okest')}${arg ? '' : btn(e[6], '@est:1', 'alt')}` }); await finish(my, $('#body .say'), arg ? e[8] : e[7], still); },
    async mik(my, arg, still) { const s = S().cur, q = U.mikeQ; if (!s) return go('@pad'); const busy = S().b, i = Math.min(3, S().pn); await cab(my, 'mike', arg ? q[2] : busy ? q[3] : U.visits.mike[i], { still, btns: arg || i || busy ? [[q[0], 'act:build']] : [[q[1], '@mik:1'], [q[0], 'act:build']] }); },
    async site(my, s, still) {
      if (!NB.includes(s) || v(s) < 3) return go('@pad'); const t = U.site; pic('em-' + s);
      paint({ kind: 'site3', head: 'all', still, html: `<div class="bld ${v(s) >= 4 ? 'rdy' : ''}" data-bld="${s}"><img class="holo3" src="${P('pl-' + s)}" alt=""><img class="real" src="${P('pl-' + s)}" alt=""><i class="scan3"></i><img class="dr3 a" src="${img('drone')}" alt=""><img class="dr3 b" src="${img('drone')}" alt=""></div><div class="d3foot"><section class="pbx3"><header><b>${nm(s)}</b><span class="g" data-pct="${s}">${pct(s)}%</span></header><p class="sst" data-sst="${s}"></p><div class="pbarx3"><i data-bar="${s}"></i></div></section><button class="btn" data-go="@acc:${s}" data-rdy="${s}" hidden>${t[6]}</button>${btn(t[5], '@pad', 'alt')}</div>` }); live(); stage.classList.add('done');
    },
    async acc(my, s, still) {
      if (!NB.includes(s) || v(s) < 4) return go('@pad'); if (v(s) === 5) return go('@pad'); const t = U.acc, n = cnt() + 2; pic('pl-' + s);
      paint({ kind: 'acc3', head: 'all', still, html: `<div class="d3foot"><section class="pbx3 okp"><h3>${f(t[0], { v: nm(s) })}</h3><p>${f(t[1], { n })}</p><div class="pr xl"><span>${t[2]}</span><span data-prize>${sum(PRIZE, '+')}</span></div></section>${act(t[3], 'accept:' + s)}</div>` }); A.haptic('success'); if (!still) await A.wait(900); if (my === tk) stage.classList.add('done');
    },
    async order(my, arg, still) {
      const fr = free(), o = U.order; if (!fr.length) { A.toast(U.toast.all); return go('@pad'); } let l = (S().ord || fr).filter(s => fr.includes(s)); l = [...l, ...fr.filter(s => !l.includes(s))]; const off = S().off.filter(s => fr.includes(s)); set({ ord: l, off }); const y = $('#body .d3sc')?.scrollTop || 0;
      sheetView({ t: o[0], who: 'monica', still, html: l.map((s, i) => `<section class="ord ${off.includes(s) ? 'no' : ''}"><img src="${P('v-' + s)}" alt=""><div><em>${off.includes(s) ? '—' : l.filter(x => !off.includes(x)).indexOf(s) + 1 + o[5]}</em><b>${nm(s)}</b><span>${f(o[2], { n: '№' + NO[s] })}</span>${sum(PRICE[s])}</div><button class="ck" data-act="off:${s}" aria-label="✓">${off.includes(s) ? '' : '✓'}</button><button class="mv u" data-act="up:${s}" ${i ? '' : 'disabled'}>↑</button><button class="mv d" data-act="dn:${s}" ${i < l.length - 1 ? '' : 'disabled'}>↓</button></section>`).join('') + `<button class="btn" data-act="send" ${off.length === l.length ? 'disabled' : ''}>${o[3]}</button>${btn(o[4], '@choose', 'alt')}` }); if (still) $('#body .d3sc').scrollTop = y; await finish(my, $('#body .say'), o[1], still);
    },
    async projs(my, arg, still) { const b = S().batch, p = U.projs; if (b?.st !== 'proj') return go('@pad'); if (arg && b.list.includes(arg)) { sheetView({ t: U.proj[0], who: 'andre', html: projCard(arg) + act(U.back, 'back', 'alt') }); return finish(my, $('#body .say'), U.proj[7]); }
      sheetView({ t: p[0], who: 'andre', still, html: b.list.map(s => `<button class="ord" data-go="@projs:${s}"><img src="${P('proj-' + s)}" alt=""><div><b>${nm(s)}</b><span>${f(U.order[2], { n: '№' + NO[s] })}</span><span>${p[3]}</span><em>${p[4]}</em></div></button>`).join('') + act(b.list.length > 1 ? p[5] : p[6], 'okprojs') }); await finish(my, $('#body .say'), b.list.length > 1 ? b.list.length > 2 ? p[1] : p[1].replace('Три характера', 'Два характера') : p[2], still); },
    async ests(my, arg, still) { const b = S().batch, e = U.ests; if (b?.st !== 'est') return go('@pad'); const t = b.list.reduce((a, s) => a + PRICE[s], 0), l = num(A.st.oasis - t);
      sheetView({ t: e[0], who: 'anna', still: arg, html: `<section class="pbx3"><header><b>${e[2]}</b></header>${b.list.map(s => `<div class="pr xl ln"><span class="wt">${nm(s)}</span><b>${num(PRICE[s])} DMC</b></div>`).join('')}<div class="pr tot"><span>${e[3]}</span>${sum(t)}</div><div class="pr"><span>${e[4]}</span><b>${num(A.st.oasis)} DMC</b></div><div class="pr"><span>${e[5]}</span><b>${l} DMC</b></div></section>${act(e[6], 'okests')}${arg ? '' : btn(e[7], '@ests:1', 'alt')}` }); await finish(my, $('#body .say'), arg ? f(e[8], { left: l }) : e[1], still); },
    async cmd(my, arg, still) { const b = S().batch, c = U.cmd; if (b?.st !== 'cmd') return go('@pad'); sheetView({ t: c[0], who: 'mike', still, html: `<section class="pbx3"><header><b>${c[2]}</b></header>${rowPic()}</section>${b.list.map((s, i) => `<section class="pbx3"><div class="pr xl"><b>${i + 1 + U.order[5]} ${nm(s)}</b><span>${c[3]}</span></div></section>`).join('')}${act(c[4], 'buildall')}` }); await finish(my, $('#body .say'), c[1], still); },
    async five(my, arg, still) { const t = U.five; set({ done: { ...S().done, five: 1 } }); sheetView({ t: t[0], who: 'monica', still, html: `<img class="five" src="${P('row5')}" alt=""><div class="fv">${NB.map(s => `<div data-villa="${s}"><img src="${P('v-' + s)}" alt=""></div>`).join('')}</div><section class="pbx3 okp"><h3>${t[2]}</h3><p>${f(t[3], { me: num(A.st.me) })}</p></section>${btn(t[4], '@pad')}` }); VF.mount($('#body'), P); await finish(my, $('#body .say'), t[1], still); },
    async task(my, arg, still) { const t = U.task; if (!allBuilt() || S().task) return go('@pad'); sheetView({ t: t[0], who: 'monica', still, html: `<section class="pbx3"><header><b>${t[2]}</b></header><div class="tw">${face('kati')}<p><b>${A.who.kati[0]}</b><em>${t[3]}</em></p></div>${[t[4], t[5], t[6]].map(([a, b]) => `<div class="tr3"><span>${a}</span><b>${b}</b></div>`).join('')}</section>${act(t[7], 'sendtask')}${btn(t[8], '@pad', 'alt')}` }); await finish(my, $('#body .say'), t[1], still); },
    async club(my) { club(false); stage.classList.add('done'); },
    async vis(my, who, still) {   // кабинет в течение дня: сначала дело, потом разговор
      const d = S(), t = U.talk, b = U.talkBtn, rd = NB.find(x => v(x) === 4), one = k => t[who][Math.min(k, t[who].length - 1)];
      let text = one(0), btns = null, next = '@club';
      if (who === 'andre' && d.cur && !v(d.cur)) return go('@and', { back: 1 }); if (who === 'anna' && d.cur && v(d.cur) === 1) return go('@ann', { back: 1 }); if (who === 'mike' && d.cur && v(d.cur) === 2) return go('@mik', { back: 1 });
      if (who === 'andre' && d.batch?.st === 'proj') btns = [[b.proj, '@projs']]; if (who === 'anna' && d.batch?.st === 'est') btns = [[b.est, '@ests']]; if (who === 'mike' && d.batch?.st === 'cmd') btns = [[b.build, '@cmd']];
      if (who === 'mike' && rd) { text = f(t.mike[1], { v: nm(rd) }); btns = [[b.accept, '@acc:' + rd]]; } if (who === 'kati' && allBuilt() && !d.task) { text = t.kati[1]; btns = [[b.task, '@task']]; } if (who === 'monica') text = prime().say;
      if (btns) { btns.unshift([U.club.exit, '@pad']); next = null; } await cab(my, who, text, { still, btns, next });
    },
    async map(my, arg, still) {
      const m = U.map, night = S().ph === 'night', H = A.H(), t0 = 170, bot = H - 385; pic('map', { src: img('bg-map') });
      const L = m.list.map((x, i) => { const [k, d] = [['res', 0], ['cen', 0], ['club', '@club'], ['coast', night ? '@shore' : '@home'], ['yacht', 0]][i], [ic, side, y] = LOC[k], Y = t0 + 60 + (y - 304) / 824 * (bot - t0 - 60), s = k === 'coast' ? f(x[2], { n: cnt() + 1 }) : k === 'club' && night ? m.clubN : x[2];
        return `<button class="loc ${side} c-${k} ${d ? 'open' : 'off'}" ${d ? `data-go="${d}"` : 'data-toast3="lock"'} style="top:${Y}px"><span class="cd"><svg class="run"><rect pathLength="100"/></svg><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${ic}"/></svg></i><span><b>${x[0]}</b><em>${x[1]}</em><small>${s}</small></span><u>${d ? '›' : ICON.lock}</u></span><span class="ray"></span><span class="dot"></span></button>`; }).join('');
      paint({ kind: 'map', art: night ? 'night' : 'day', menu: 'oasis', still, html: `<div class="map">${L}<div class="hint">${say}</div></div>` }); await finish(my, $('#body .say'), night ? m.night : allBuilt() ? m.done : m.day, still);
    },
    async shore(my, arg, still) {   // ночью: своя вилла светится, соседние ждут хозяев
      const i = arg === undefined ? 2 : +arg, s = ALL[i], me = i === 2, l = U.loc; pic(me ? 'nown' : s === 'pearl' ? 'npearl' : 'pl-' + s); $('#bg .fr:last-child')?.classList.toggle('ngt', !me && s !== 'pearl');
      paint({ kind: 'say', still, html: `<button class="ar l sh3" data-go="@shore:${i - 1}" ${i ? '' : 'disabled'}>‹</button><button class="ar r sh3" data-go="@shore:${i + 1}" ${i < 4 ? '' : 'disabled'}>›</button><div class="d3say"><h4>${me ? l[0] : nm(s).toUpperCase() + ' · ' + l[2]}</h4><div class="dlg">${say}</div></div><div class="d3ans acts">${me ? btn(l[4], 'b12.1', 'alt') + btn(l[5], '@shop', 'alt') : btn(l[6], '@share', 'alt') + btn(l[7], 'b12.1', 'alt')}</div>` }); await finish(my, $('#body .say'), me ? l[1] : l[3], still);
    },
    async res(my, arg) { const i = Math.max(1, Math.min(26, +arg || 1)); await res(my, i); },
    async people(my, arg, still) { await people(my, still); },
    async end(my, arg, still) {
      const e = U.end, d = S(); pic('coast5', { dim: 1 }); set({ done: { ...d.done, end: 1 } });
      paint({ kind: 'end3', html: `<div class="endc fin go"><div class="brand"><small>DREAMWAY</small><b>OASIS 2050</b></div><h1>${e[0]}</h1><h2>${e[1]}</h2><i class="ln"></i>${say}<div class="fsum"><div><b>${cnt() + 1}</b><span>${e[4]}</span></div><div><b>${num(A.st.me)}</b><span>${e[5]}</span></div><div><b>${num(A.st.oasis)}</b><span>${e[6]}</span></div></div><div class="eacts">${btn(e[7], 'b12.1')}${REVIEW ? btn(e[8], '@rev', 'alt') : ''}${act(e[9], 'restart', 'alt')}${act(e[10], 'exit', 'alt')}</div></div>` }); await finish(my, $('#body .say'), d.pari ? e[2] : e[3], still); stage.classList.add('done');
    },
    async rev(my, arg, still) {
      const r = U.rev, M = U.msgs, c = (a, b) => `<button data-act="msg:${a}:${b}" class="${b === 4 && a < 4 ? 'k' : a === 4 ? 'w' : ''}">${a} : ${b}</button>`;
      sheetView({ t: r.title, who: 'kati', menu: 'people', still, html: `<section class="pbx3"><header><b>${r.grid}</b></header><div class="rvg">${[0, 1, 2, 3, 4].map(a => [0, 1, 2, 3, 4].map(b => c(a, b)).join('')).join('')}</div></section><section class="pbx3"><header><b>${r.more}</b></header>${M.filter(m => m.id[0] === 'Д').map(m => `<button class="rvr" data-act="msg:${m.id}"><b>${m.n}</b><span>›</span></button>`).join('')}</section><section class="pbx3"><header><b>${r.door}</b></header><button class="rvr" data-go="b14.0"><b>${r.win}</b><span>›</span></button><button class="rvr" data-go="b14.6"><b>${r.lose}</b><span>›</span></button></section>${btn(r.exit, '@end', 'alt')}` }); await finish(my, $('#body .say'), r.text, still);
    },
  };

  function choosePaint(anim) {
    const c = U.choose, s = ALL[plot], x = v(s), fr = free().includes(s), r = $('#body'); if (!r.querySelector('.cht')) return;
    r.querySelector('.cht').style.transform = `translateX(${-plot * 780}px)`; r.querySelectorAll('.ptl button').forEach((e, i) => { e.className = (i === plot ? 'on ' : '') + (v(ALL[i]) >= 4 ? 'ok' : v(ALL[i]) || !free().includes(ALL[i]) ? 'midx3' : ''); });
    r.querySelector('.ar.l').disabled = !plot; r.querySelector('.ar.r').disabled = plot === 4;
    const st = s === 'lagoon' || x === 5 ? c[4] : c[5], ready = x === 4;
    r.querySelector('.chp').innerHTML = `<section class="pbx3"><h3>${nm(s)}</h3><p>${s === 'lagoon' ? U.pad.bea[0] + ' · №1' : U.desc[s]}</p>${fr ? `<div class="pr xl"><span>${c[1]}</span>${sum(PRICE[s])}</div>` : `<div class="pr xl"><b class="g">${ready ? U.site[4] : st}</b></div>`}</section>${fr ? act(c[2], 'here:' + s) : ready ? btn(U.site[6], '@acc:' + s) : x === 3 ? btn(U.pad.act.watch, '@site:' + s) : x === 5 || s === 'lagoon' ? btn(U.pad.act.shore, '@home') : S().cur === s ? act([U.pad.act.contP, U.pad.act.contE, U.pad.act.contB][x], 'cont') : `<button class="btn" disabled>${c[5]}</button>`}${btn(c[3], '@pad', 'alt')}`;
  }
  function club(plan) {
    const c = U.club, night = S().ph === 'night', st = team(); pic(night ? 'k32' : 'club', night ? {} : { src: img('bg-club') });
    const code = { monica: 'b12.14', andre: 'b12.15', anna: 'b12.16', mike: 'b12.17', kati: 'b12.18' };
    const rows = ['monica', 'andre', 'anna', 'mike', 'kati'].map(w => { const hot = plan ? w === 'monica' : !night && st[w]?.[1];
      return `<button class="row ${hot ? 'on' : 'kn'}" ${plan ? w === 'monica' ? 'data-b="0"' : 'data-toast3="first"' : night ? `data-go="${code[w]}"` : `data-act="visit:${w}"`}>${face(w)}<div><b>${A.who[w][0]}</b><span>${A.roles[w]}</span></div>${hot ? `<i class="go">${c.go}</i>` : `<em>${night ? c.none : c.in_}</em>`}</button>`; }).join('');
    paint({ kind: 'club', art: 'd3', menu: plan ? null : 'oasis', html: `<div class="club c3 ${plan ? '' : 'm'}"><h2>${c.title}</h2><p>${plan ? c.plan : night ? c.night : S().task > 1 ? c.eve : S().b ? c.build : c.day}</p><div class="rows">${rows}</div>${plan ? '' : btn(night ? c.map : c.exit, night ? '@map' : '@pad', 'alt')}</div>` });
  }

  // ---------- «Жители» ----------
  const fillPct = () => A.coast.fill?.() || 0;
  function comp(k) {
    const c = R[k], me = '@' + A.user().name; if (!c) return '';
    return `<div class="rc" data-c="${k}" style="height:${c.h}px">${c.k.map(n => { let st = `left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px;`;
      if (n.d) return `<svg style="${st}overflow:visible" viewBox="0 0 ${n.w} ${n.h}"><path d="${n.d}" fill="none" stroke="${n.s}" stroke-width="${n.sw}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
      if (n.t !== undefined) { const nmx = n.t.includes('@Jackson'), al = { C: 'center', R: 'right' }[n.a]; return `<span ${n.id ? `data-id="${n.id}"` : ''} style="${st}${n.nw ? 'width:auto;white-space:nowrap;' + (nmx ? `max-width:${Math.min(740 - n.x - 14, nmx && n.b > 500 ? 200 : 700)}px;overflow:hidden;text-overflow:ellipsis;` : '') : ''}color:${n.c};font:${n.b} ${n.z}px/${n.h > n.z * 2 ? Math.round(n.z * 1.21) : n.h}px ${n.m ? 'Manrope' : 'Inter'};${al ? `text-align:${al};` : ''}">${esc(n.t.replace(/@Jackson/g, me))}</span>`; }
      if (n.f) st += `background:${n.f};`; if (n.s) st += `box-shadow:inset 0 0 0 ${n.w > 60 && n.h > 200 ? 1.5 : 1.5}px ${n.s};`; if (n.o) st += `opacity:${n.o};`;
      if (n.i) { const vl = n.i.startsWith('v-') && n.h > 300; return `<div class="ri" ${vl ? `data-villa="${n.i.slice(2)}"` : ''} style="${st}"><img src="${n.i === '@me' ? A.user().photo : P(n.i)}" alt="" loading="lazy">${n.s ? `<s style="box-shadow:inset 0 0 0 1.5px ${n.s}"></s>` : ''}</div>`; }
      return n.r ? `<button class="rb" data-r="${n.r}" style="${st}" aria-label="${n.r}"></button>` : `<i style="${st}"></i>`; }).join('')}</div>`;
  }
  function dyn(root) {   // живые числа: счёт Кэти, заполненность резиденции
    const k = S().ks, q = (c, id, t) => root.querySelectorAll(`[data-c=${c}] [data-id=${id}]`).forEach(e => e.textContent = t), fl = Math.max(5, fillPct());
    q('my', 'fill', fl + ' %'); if (!k) return; q('t0', 'tot', k); q('t0', 'kat', k); q('t0', 'pbx3', `Пари  0 : ${k}`); q('t0', 'last', U.res.last); q('t0', 'gst', `${k} / ${k + 2}`); q('p0', 'kset', `${k} из 4`); q('s2e', 'set2', 'заселено ' + k);
    const f0 = root.querySelector('[data-c=f0]'); if (f0) { const ev = R.f1.k.filter(n => n.y >= 294 && n.y < 395).map(n => ({ ...n, y: n.y - 210 })); const keep = R.f0.k.filter(n => !(n.y >= 84 && n.y < 185)); R._f0k = { h: R.f0.h, k: [...keep.filter(n => n.t !== undefined ? n.y < 60 : 1), ...ev] }; const w = document.createElement('div'); w.innerHTML = comp('_f0k'); w.firstChild.dataset.c = 'f0'; f0.replaceWith(w.firstChild); }
    const s2 = root.querySelector('[data-c=s2e]'), c0 = s2?.querySelector('i[style*="left:22px;top:150px"]'); if (c0) c0.innerHTML = `<img src="${P('p07')}" alt="">`; if (s2) [...s2.querySelectorAll('span')].find(e => e.textContent === '+')?.remove();
  }
  async function res(my, i) {
    const s = U.res.steps[i - 1]; let [t, blocks, hl, ans] = s; if (i === 17) t = S().fr || U.res.steps[15][3][0][1]; t = f(t, { fill: Math.max(5, fillPct()) + ' %' }).replace(' %', ' процентов').replace(/(\D)1 процентов/, '$11 процент');
    pic('map', { src: img('bg-map'), dim: 1 }); const dimAll = ans, same = $('#body .d3res') && stage.dataset.kind === 'res3';
    const pager = ans ? '' : `<div class="d3pg"><button class="out3" data-go="@res:25" ${i >= 25 ? 'hidden' : ''}>${U.skip}</button><span></span><button class="pg" data-go="@res:${i - 1}" ${i === 1 ? 'disabled' : ''}>‹</button><b>${Math.min(25, i - (i > 25 ? 1 : 0))} / 25</b><button class="pg fw" data-go="${i === 26 ? 'b10.1' : '@res:' + (i + 1)}">›</button></div>`;
    paint({ kind: 'res3', menu: 'people', still: same, html: `<div class="d3pad d3res">${top(U.res.title, 'kati', pager)}<div class="d3sc nosc">${ans ? `<div class="pmain">${ans.map(([a, b], j) => `<button class="btn alt" data-act="ra:${i}:${j}">${esc(a)}</button>`).join('')}</div>` : ''}${blocks.map(b => { const d = b.endsWith('*'); return `<div class="rwx3 ${d ? 'dm' : ''}">${comp(b.replace('*', ''))}</div>`; }).join('')}</div></div>` });
    const sc = $('#body .d3sc'); if (hl) { const r = $('#body .rc'), h = document.createElement('i'); h.className = 'hlb'; h.style.cssText = `left:${hl[0]}px;top:${hl[1]}px;width:${hl[2]}px;height:${hl[3]}px`; r.append(h); scrollTo3(sc, h); } sc.classList.toggle('nosc', !['f1', 's1x', 's2x', 'al', 'p0', 'promo', 's1e'].some(x => blocks.includes(x)) && !!hl);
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
    if (!live) { if (k === 'Пари' && S().at === '@res:11') return go('@res:12'); if (k === 'Скопировать') return copy(); if (k === 'Отправить') return share(); return A.toast(/^(f1|s1x|s2x|s3x|s4x|al)$/.test(c) ? U.toast.ex : U.skip === k ? '' : U.toast.ex); }
    if (k === 'Пари') { const p = sc.querySelector('[data-pari]'); p.hidden = !p.hidden; if (!p.hidden) scrollTo3(sc, p); return; } if (k === 'Лента ▾') return scrollTo3(sc, sc.querySelector('[data-c=f0]')); if (k === 'Фильтр') return A.toast(U.toast.filter);
    if (k === 'Скопировать') return copy(); if (k === 'Отправить' || k === 'Пригласить') return share();
    const g = U.promo.group.indexOf(k); if (g >= 0) { pg = g; const r = el.closest('.rc'); r.querySelectorAll('.rb').forEach((b, i) => { if (i > 2) return; const on = i === g; b.style.background = on ? '#e8c15a' : 'rgba(11,20,38,.6)'; const s = [...r.querySelectorAll('span')].find(x => x.textContent === U.promo.group[i]); if (s) s.style.color = on ? '#1c1205' : '#e8c15a'; }); const q = [...r.querySelectorAll('span')].find(x => x.textContent.startsWith('«')); if (q) q.textContent = U.promo.quote[g]; return; }
    if (['Тексты', 'Картинки', 'Ролики', 'Подсказки'].includes(k)) return promo(k);
  }
  // ---------- приглашение ----------
  const link = () => `https://t.me/${BOT}?start=ref_${A.user().id || 'demo'}`;
  function share(t) { set({ inv: 1 }); const u = `https://t.me/share/url?url=${encodeURIComponent(link())}&text=${encodeURIComponent(t || U.invite)}`; A.openTg(u); }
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
  function shop(view, id) { closeNote(); A.hush(); tk++; A.coast.open(id ? { v: 'item', id } : { v: view }); shownAt = Date.now(); }
  function shopClosed() { if (!open) return; const b = A.st.d3base, own = A.st.coast?.owned || []; A.money(); show(S().at, true); }

  // ---------- стройка и время ----------
  function enqueue(l) { const q = [...S().q, ...l]; let b = S().b; const vv = { ...S().v }; l.forEach(s => vv[s] = 3); if (!b) b = { s: q.shift(), t0: Date.now(), d: dur() }; set({ v: vv, q, b }); }
  const dur = () => BUILD3 * 1000 / Math.min(12, A.speed());
  function due(k, ms) { set({ due: [...S().due.filter(x => x.k !== k), { k, t: Date.now() + ms / Math.min(12, A.speed()) }] }); }
  function later(k, ms) { if (!S().done[k] && !S().due.some(x => x.k === k)) due(k, ms); }
  function tick() {
    if (!open || !S()) return; let ch = false;
    while (S().b && Date.now() >= S().b.t0 + S().b.d) { const { s, t0, d } = S().b, q = S().q.slice(), nx = q.shift(); const lateStart = Math.max(t0 + d, Date.now() - 3600e3); set({ v: { ...S().v, [s]: 4 }, q, b: nx ? { s: nx, t0: Math.min(Date.now(), lateStart), d: dur() } : null, inbox: [...S().inbox, { k: 'ready', s }] }); ch = true; }
    const now = Date.now(), dd = S().due.filter(x => x.t <= now); if (dd.length) { set({ due: S().due.filter(x => x.t > now), inbox: [...S().inbox, ...dd.map(x => ({ k: x.k }))] }); for (const x of dd) { const b = S().batch; if (x.k === 'proj' && b) set({ batch: { ...b, st: 'proj' } }); if (x.k === 'est' && b) set({ batch: { ...b, st: 'est' } }); } ch = true; }
    if (S().ph === 'night' && !S().done.end) { if (!nightAt) nightAt = now; const e = (now - nightAt) * Math.min(12, A.speed()); if (e > 45000) later('k1', 0); if (e > 95000) later(S().inv ? 'quiet' : 'noinv', 0); } else nightAt = 0;
    if (ch && canNote()) { const at = S().at; if (at === '@pad' && !S().inbox.length) show('@pad', true); }
    live(); popNote();
  }
  function live() {   // проценты и время меняются прямо на открытом экране
    const r = $('#body'); r.querySelectorAll('[data-pct]').forEach(e => { const t = pct(e.dataset.pct) + '%'; if (e.textContent !== t) e.textContent = t; }); r.querySelectorAll('[data-left]').forEach(e => e.textContent = mmss(left()));
    r.querySelectorAll('[data-bar]').forEach(e => e.style.width = pct(e.dataset.bar) + '%');
    r.querySelectorAll('[data-sst]').forEach(e => { const s = e.dataset.sst, p = pct(s), q = v(s) === 3 && S().b?.s !== s; e.textContent = v(s) >= 4 ? U.site[4] : q ? U.site[3] : p < 40 ? U.site[0] : p < 80 ? U.site[1] : U.site[2]; });
    r.querySelectorAll('[data-rdy]').forEach(e => { e.hidden = v(e.dataset.rdy) !== 4; });
    r.querySelectorAll('[data-bld]').forEach(e => { const s = e.dataset.bld, p = pct(s); e.style.setProperty('--p', p); e.classList.toggle('rdy', v(s) >= 4); e.classList.toggle('idle', v(s) === 3 && S().b?.s !== s); });
  }

  // ---------- сообщения на часы: в любом месте ----------
  const CALM = /^(@(pad|club|map|site|choose|vis|order|people|shore|five)|a7\.|b12\.(1|2|6|8|1[4-8])$)/;
  function canNote() { if (!open || over || sheetEl || Date.now() - shownAt < 1600 / A.speed()) return false; if (A.coast.isOpen()) return !A.coast.busy(); return stage.classList.contains('done') && CALM.test(S().at); }
  function popNote() {
    if (!S().inbox.length || !canNote()) return; const [m, ...rest] = S().inbox; set({ inbox: rest }); const n = U.note, k = m.k;
    if (k === 'ready') { if (v(m.s) !== 4 || S().at === '@acc:' + m.s) return; if (S().at === '@site:' + m.s && !A.coast.isOpen()) { A.haptic('success'); live(); return; } const c = NB.filter(s => v(s) >= 4).length + 1, i = c === 2 ? 0 : c - 2; return note('mike', f(n.ready[Math.min(3, i)], { v: nm(m.s), k: n.kn[c] }), [[n.accept, '@acc:' + m.s], [U.later, '']]); }
    if (k === 'proj') { const l = S().batch?.list.length; if (S().batch?.st !== 'proj') return; return note('andre', n.proj[l === 3 ? 0 : l === 1 ? 2 : 1], [[n.open, '@projs'], [U.later, '']]); }
    if (k === 'est') { const l = S().batch?.list.length; if (S().batch?.st !== 'est') return; return note('anna', n.est[l === 3 ? 0 : l === 1 ? 2 : 1], [[n.open, '@ests'], [U.later, '']]); }
    if (k === 'first') return note('monica', n.first[0], [[n.first[1], '@order'], [n.first[2], '@choose']]);
    if (k === 'kati') return note('kati', n.kati[0], [1, 2, 3].map(i => [n.kati[i][0], 'kr' + i]), { stay: 1 });
    if (k === 'k1') { if (S().done.k1) return; set({ ks: 1, done: { ...S().done, k1: 1 } }); return note('kati', n.k1[0], [[n.k1[1], ''], [n.k1[2], '@people']], { score: '0 : 1' }); }
    if (k === 'noinv' || k === 'quiet') { if (S().done[k] || S().done.noinv || S().done.quiet || k === 'noinv' && !S().pari) return; set({ done: { ...S().done, [k]: 1 } }); return note('kati', n[k][0], [[n[k][1], '@people'], [n[k][2], '']]); }
  }
  function note(who, t, btns, o = {}) {
    closeNote(); const e = document.createElement('div'); e.className = 'd3note'; e.innerHTML = `${hand(U.msgOf[who], o.score)}<div class="d3ans acts">${btns.map(([x], i) => `<button class="btn alt" data-n="${i}">${esc(x)}</button>`).join('')}</div>`; stage.append(e);
    over = { e, btns, later: btns.some(b => b[1] === ''), who, t }; A.tgBack(); requestAnimationFrame(() => e.classList.add('on')); A.ding(); A.haptic('success');
    raise(e.querySelector('.w3')).then(() => over?.e === e && A.type(e.querySelector('.say'), t)).then(() => { if (over?.e === e) e.classList.add('done'); });
  }
  function closeNote() { if (!over) return; const e = over.e; over = null; e.classList.remove('on'); e.style.pointerEvents = 'none'; setTimeout(() => e.remove(), 260); }
  function noteTap(i) {
    const o = over; if (!o.e.classList.contains('done')) return A.skip(); const [, to] = o.btns[i]; A.haptic('tap');
    if (/^kr/.test(to)) { const k = U.note.kati; set({ task: 2 }); return note('kati', k[+to[2]][1], [[k[4], '@pad']]); }
    if (to === 'rev') { closeNote(); return; } if (o.go) return o.go(i);
    closeNote(); if (!to) { shownAt = Date.now(); if (!A.coast.isOpen() && /^@(pad|people)$/.test(S().at)) show(S().at, true); return; }
    if (A.coast.isOpen()) A.coast.close(true); go(to);
  }
  function msg(id) {   // проверка: сообщение Кэти на выбранный счёт
    const m = U.msgs.find(x => x.id === id), own = { andre: 'bg-andre', mike: 'bg-mike', club: 'bg-club', map: 'bg-map' }[m.art]; pic(m.art, own ? { src: img(own) } : {}); $('#body').classList.add('away');
    note('kati', m.t, m.b.map(b => [b, '']), { score: /:/.test(m.id) ? m.id.replace(':', ' : ') : (m.n.match(/\d : \d/) || [''])[0] });
    over.go = () => { closeNote(); $('#body').classList.remove('away'); const w = /^4:[0-3]$/.test(id), l = id === '4:4'; if (w) return go('b14.0'); if (l) return go('b14.6'); if (/Жителей/.test(m.b[0]) && 0) return; show('@rev', true); };
  }

  // ---------- действия кнопок ----------
  async function pay(d, t) { const s = A.st; A.st = { ...s, oasis: s.oasis - d }; set({ ops: [...S().ops, [t, -d]].slice(-4) }); await A.count('oasis', A.st.oasis); }
  const ACT = {
    here: s => { if (!free().includes(s)) return A.toast(U.toast.wait); set({ cur: s }); go('@and'); },
    cont: () => { const c = S().cur; go(c ? ['@and', '@ann', '@mik'][v(c)] || '@pad' : '@pad'); },
    okproj: () => { setV(S().cur, 1); go('@ann'); },
    okest: async () => { const s = S().cur; if (v(s) !== 1) return go('@mik'); setV(s, 2); if ($('#head').classList.contains('bare')) $('#head').classList.remove('bare'); await pay(PRICE[s], f(U.pad.ops.mats, { v: nm(s) })); go('@mik', { clear: 1 }); },
    build: () => { const s = S().cur; if (!s || v(s) !== 2) return go('@pad'); set({ cur: null, pn: S().pn + 1 }); enqueue([s]); go('@site:' + s, { clear: 1 }); },
    accept: async s => {
      if (v(s) !== 4) return go('@pad'); const c = A.st.coast || {}; A.st = { ...A.st, me: A.st.me + PRIZE, coast: { ...c, built: [...new Set([...(c.built || []), s])] } }; set({ v: { ...S().v, [s]: 5 }, ops: [...S().ops, [f(U.pad.ops.prize, { v: nm(s) }), PRIZE]].slice(-4), hist: [] });
      await A.coins($('#body [data-prize] .coin'), $('[data-ac=me] .coin')); await A.count('me', A.st.me);
      const n = cnt(); if (n === 4) return go('@five', { clear: 1 }); if (n === 1 && free().length && !S().done.first) { set({ done: { ...S().done, first: 1 }, inbox: [{ k: 'first' }, ...S().inbox] }); } go('@pad', { clear: 1 });
    },
    off: s => { const o = S().off; set({ off: o.includes(s) ? o.filter(x => x !== s) : [...o, s] }); show('@order', true); },
    up: s => swap(s, -1), dn: s => swap(s, 1),
    send: () => { const l = S().ord.filter(s => !S().off.includes(s) && free().includes(s)); if (!l.length) return; if (S().batch) return A.toast(U.toast.wait); set({ batch: { list: l, st: 'draw' }, ord: null, off: [] }); due('proj', 7000); go('@pad', { clear: 1 }); },
    okprojs: () => { set({ batch: { ...S().batch, st: 'count' } }); due('est', 7000); go('@pad', { clear: 1 }); },
    okests: async () => { const b = S().batch; if (b?.st !== 'est') return go('@pad'); const vv = { ...S().v }; b.list.forEach(s => vv[s] = 2); set({ v: vv, batch: { ...b, st: 'cmd' } }); $('#head').classList.remove('bare'); await pay(b.list.reduce((a, s) => a + PRICE[s], 0), b.list.length > 1 ? f(U.pad.ops.mats, { v: U.left[b.list.length].replace(/^./, c => c.toUpperCase()) }) : f(U.pad.ops.mats, { v: nm(b.list[0]) })); go('@cmd', { clear: 1 }); },
    buildall: () => { const b = S().batch; if (b?.st !== 'cmd') return go('@pad'); set({ batch: null }); enqueue(b.list); go('@pad', { clear: 1 }); },
    sendtask: () => { if (S().task) return go('@pad'); set({ task: 1 }); A.toast(U.task[9]); due('kati', 5000); go('@pad', { clear: 1 }); },
    visit: w => { const s = { andre: '7.2', anna: '7.3', mike: '7.4', kati: '7.5' }[w], d = S(), hot = team()[w]?.[1]; if (s && !d.talk[w] && !hot && (d.b || cnt())) { set({ talk: { ...d.talk, [w]: 1 } }); return go('a' + s); } go('@vis:' + w); },
    order: w => { const d = S(); if (allBuilt()) return w === 'kati' ? d.task ? A.toast(U.pad.say.wait) : go('@task') : A.toast(U.toast.all); if (w === 'kati') return A.toast(U.pad.st.self === '' ? '' : U.toast.people);
      if (w === 'andre' && d.batch?.st === 'proj') return go('@projs'); if (w === 'anna' && d.batch?.st === 'est') return go('@ests'); if (w === 'mike' && d.batch?.st === 'cmd') return go('@cmd'); if (d.cur && v(d.cur) < 3) return ACT.cont(); const rd = NB.find(x => v(x) === 4); if (w === 'mike' && rd) return go('@acc:' + rd);
      if (!free().length || d.batch) return A.toast(U.toast.all); go(cnt() ? '@order' : '@choose'); },
    item: id => shop('item', id), people: () => S().ph === 'night' ? go('@people') : A.toast(U.toast.people), back: () => back() || go('@pad'),
    ra: a => { const [i, j] = a.split(':').map(Number), s = U.res.steps[i - 1][3][j]; if (i === 16) { set({ fr: s[1] }); return go('@res:17'); } const t = s[1].slice(1); go(/^\d/.test(t) ? '@res:' + t : t); },
    msg: a => msg(a), restart: () => start({ fresh: 1 }), exit: () => A.menu(), shut: () => sheet(),
    ptc: i => copy(U.promo.texts[pg][i]), pts: i => share(U.promo.texts[pg][i]), ppic: s => share(U.promo.texts[pg][0] + '\n' + new URL(P('v-' + s), location.href).href), pvid: () => share(U.invite + '\n' + new URL('assets/video/intro.mp4', location.href).href),
  };
  function swap(s, d) { const l = S().ord.slice(), i = l.indexOf(s), j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set({ ord: l }); A.haptic('light'); show('@order', true); }

  // ---------- нажатия ----------
  function closeTip() {}
  let busy = false;
  async function click(e) {
    const t = e.target.closest('button,a,[data-go],[data-act]'), d = t?.dataset;
    if (over && e.target.closest('.d3note')) { if (d?.n !== undefined) return noteTap(+d.n); return A.skip(); }
    if (sheetEl && !e.target.closest('.d3sheet')) return;
    if (!d || t.disabled) return A.skip();
    if (d.toast3) return A.toast(U.toast[d.toast3] || U.club[d.toast3]);
    if (d.menu3) { const k = d.menu3; A.haptic('tap'); if (S().ph === 'eve' && k !== 'biz') return k === 'people' ? 0 : A.toast(U.toast.eve); if (k === 'oasis') return go('@map'); if (k === 'pad') return S().at.startsWith('a3') ? 0 : go('@pad'); if (k === 'build') { const s = S().b?.s; return allBuilt() ? go('@home') : go(s ? '@site:' + s : '@choose'); } if (k === 'people') return S().ph === 'night' ? go('@people') : /^@res/.test(S().at) ? 0 : A.toast(U.toast.people); return A.toast(U.toast.biz); }
    if (d.plotn !== undefined) { plot = +d.plotn; A.haptic('light'); return choosePaint(); } if (d.plotd) { plot = Math.max(0, Math.min(4, plot + +d.plotd)); A.haptic('light'); return choosePaint(); }
    if (d.plot3) { const s = d.plot3, x = v(s); if (S().at.startsWith('a3')) return; return go(x === 5 ? '@home' : x === 4 ? '@acc:' + s : x === 3 ? '@site:' + s : '@choose:' + s); }
    if (d.r) return resTap(d.r, t); if ('back3' in d) return back();
    if (busy) return; const inTour = S().at.startsWith('a3.') && t.closest('.pbx3'); if (inTour) return;
    if (t.closest('.acts,.fwd') && !stage.classList.contains('done')) return A.skip();
    A.haptic('tap'); A.skip();
    if (S().at === '@pad') padTop = $('#body .d3sc')?.scrollTop || 0;
    busy = true; try {
      if (d.b !== undefined) { const n = N[S().at], b = n?.buttons[+d.b]; if (!b) return; if (N[n.id].id === 'a2.3') { fx(b.do); await go(b.to, { clear: 1 }); A.count('me', A.st.me); return; } fx(b.do); await go(b.to, { clear: ['b1.1', 'b12.20', 'b10.1'].includes(n.id) || /^b1\.2/.test(n.id) }); if (n.id === 'a9.6') set({ ph: 'eve', hist: [] }); if (/^b11\.2/.test(n.id)) set({ ph: 'night', hist: [] }); return; }
      if (d.act) { const i = d.act.indexOf(':'), k = i < 0 ? d.act : d.act.slice(0, i); await ACT[k]?.(i < 0 ? undefined : d.act.slice(i + 1)); return; }
      if (d.go) await go(d.go);
    } finally { busy = false; }
  }
  const swipe = dx => { if (S().at.startsWith('@choose')) { plot = Math.max(0, Math.min(4, plot + dx)); choosePaint(); } };
  return { start, stop, click, back, swipe, shopClosed, get on() { return open; }, get canBack() { return open && (!!over || !!sheetEl || S().hist.length > 0); }, refit: () => { if (open && !A.coast.isOpen() && S().at === '@map') show('@map', true); }, get state() { return S(); }, nodes: () => N, get over() { return !!over; }, get noteDone() { return !!over && over.e.classList.contains('done'); }, go, pick: s => { if (!open || S().ph !== 'day' || !free().includes(s)) return false; A.coast.close(true); go('@choose:' + s); return true; } };
}
