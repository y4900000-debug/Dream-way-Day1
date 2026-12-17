import { COST, can, pct, estPct, step, focus } from './engine.js?v=8e0b2de9';
// Вид экранов. Каждая функция возвращает разметку; реплика ставится в .say (печатается), кнопки — в .acts (появляются после текста).
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const br = t => esc(t).replace(/\n/g, '<br>');
export const img = n => `assets/img/${n}.webp`;
export const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const coin = `<img class="coin" src="${img('coin')}" alt="">`;
export const sum = (n, sign = '') => `<span class="sum"><b>${sign}${num(n)}</b>${coin}<em>DMC</em></span>`;
const face = w => `<span class="face f-${w}"><img src="${w === 'henry' ? img('henry') : img('npc-' + w)}" alt=""></span>`;
const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const ICON = {
  deals: svg('M7 4.5h10a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V6A1.5 1.5 0 0 1 7 4.5zM9 3h6v3H9zM9 13l2.2 2.200L15.5 11'),
  inventory: svg('M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9'),
  finance: svg('M4.5 6h15A1.5 1.5 0 0 1 21 7.500v9a1.5 1.5 0 0 1-1.5 1.500h-15A1.5 1.5 0 0 1 3 16.500v-9A1.5 1.5 0 0 1 4.5 6zM3 10h18M15.5 14.500h2.5'),
  marketing: svg('M4 10v4h3l7 4V6l-7 4zM7 14l1.5 5M17.5 9.500a4 4 0 0 1 0 5M19.8 7.500a7 7 0 0 1 0 9'),
  lock: svg('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', 2.4),
  home: svg('M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5'),
  clock: svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5h3.5', 1.8),
};
// карта: [ключ, значок, сторона карточки, высота точки] — по макету «M-1 · Карта Оазиса · 5 локаций»
const LOC = { res: ['M13 3 6 13.5h5L10.2 21 18 11h-5l0-8z', 'l', 304], cen: ['M4 21V10h7v11M11 21V4h9v17M14 9h3M14 14h3', 'r', 468], club: ['M3 11l9-8 9 8M5.5 9.5V21h13V9.5', 'l', 682], coast: ['M2 19h20M4 19V8h10v11M7.5 12h3M14 12h6v7', 'r', 912], yacht: ['M3 18c5 3 13 3 18 0l-2-4H5zM12 13V3l6 7h-6', 'l', 1128] };
export const ORDER5 = [4, 2, 1, 3, 5];   // участки слева направо: вилла №1 в центре

export function make(U, T) {
  const styleOf = s => U.styles[s.style], F = (t, s) => t.replace(/\{n\}/g, s.plot).replace('{units}', units(s)).replace('{price}', num(COST[s.plot]));
  const matsOf = s => U.mats.map((m, i) => [m[0], m[1], (U.matsBy[s.plot] || [])[i] ?? m[2], m[0] === 'glass' && U.glassBy[s.plot] || m[3]]);
  const units = s => matsOf(s).reduce((a, m) => a + m[2], 0);
  const label = (n, i, plain) => { const t = T(`${n.id}.b${i}`); return plain || /[»›]$|^(Назад|Закрыть|Получить)/.test(t) ? t : t + ' ›'; };
  const btn = (n, i, cls = '', plain) => `<button class="btn ${cls}" data-b="${i}">${n.buttons[i].to === 'LOCK' ? ICON.lock : ''}${esc(label(n, i, plain || n.buttons[i].to === 'LOCK'))}</button>`;
  const LIVE = new Set(['building', 'estimating']);
  const PAGED = new Set(['cab', 'deals', 'styles', 'project', 'projectwait', 'projectready', 'slots', 'estimatewait', 'estimate', 'sent', 'buildstart', 'build', 'finance']);
  const isNext = n => PAGED.has(n.kind) && n.buttons.length === 1 && /^(Далее|Дальше)$/.test(T(n.id + '.b0'));
  const acts = n => isNext(n) ? (n.kind === 'cab' ? '<div class="acts"></div>' : '') : n.buttons.length === 2
    ? `<div class="acts two">${btn(n, 0, 'alt', 1)}${btn(n, 1, '', 1)}</div>`
    : `<div class="acts">${n.buttons.map((b, i) => btn(n, i)).join('')}</div>`;
  const pager = (n, c) => `<div class="pager">${n.scene === 15 && !LIVE.has(n.kind) ? `<button class="pg out" data-plots>‹ ${U.plots5}</button>` : ''}${c.canBack ? '<button class="pg" data-back>‹</button>' : ''}${n.scene === 14 || n.scene === 15 ? '' : `<span>${c.pos} / ${c.len}</span>`}${isNext(n) ? '<button class="pg fwd" data-b="0">›</button>' : ''}</div>`;
  const say = '<div class="say"></div>';
  const title = t => `<div class="ttl"><i></i><b>◆</b><span>${esc(t)}</span><b>◆</b><i></i></div>`;
  const talk = (n, c) => `<div class="talk ${n.who === 'system' ? 'nof' : ''}">${n.who === 'system' ? '' : face(n.who)}${say}</div>${pager(n, c)}`;
  const steps = k => ['project', 'buy', 'build'].map((x, i) => `<div class="st ${x === k ? 'on' : ''}"><img src="${img(['i-proj', 'i-buy', 'i-build'][i])}" alt=""><span>${U.steps[x]}</span></div>`).join('');
  const sec = (n, c, inner, t = U.coast) => `<div class="sec">${title(t)}<div class="card">${inner}</div>${talk(n, c)}</div>`;
  const cardHead = (a, b, ok) => `<div class="ch"><b>${esc(a)}</b><span class="chip ${ok ? 'ok' : ''}">${esc(b)}</span></div>`;
  const villaTag = s => `<span class="vt">${F(U.villa, s)} · ${styleOf(s)[0]}</span>`;
  const cells = (list, pre, val, on) => `<div class="cells">${list.map((m, i) => `<div class="cell ${i < on ? 'on' : ''}" data-cell="${i}"><img src="${img(pre + m[0])}" alt=""><u>✓</u><span>${val(m)}</span></div>`).join('')}</div>`;
  const timer = (cap, v, live) => `<div class="timer">${ICON.clock}<div><small>${cap}</small><b ${live ? `data-timer="${live}"` : ''}>${v}</b></div></div>`;
  const center = (n, cap, inner = '', cls = '') => `<div class="mid ${cls}"><div class="box">${cap ? `<h4>${esc(cap)}</h4>` : ''}${inner}${say}${acts(n)}</div></div>`;

  const dealCard = (k, s) => {
    const [a, b, of, rew] = U.deals.list[k], ok = s.done.includes(k);
    const have = ok ? of : k === 'team' ? s.door.filter(d => d !== 'monica').length : 0;
    return `<div class="deal ${ok ? 'ok' : ''}"><div class="dt">${k === 'team' ? `<div class="four">${['andre', 'anna', 'mike', 'kati'].map(face).join('')}</div>` : k === 'channel' ? `<img class="dv" src="${img('oasis')}" alt="" style="object-fit:contain">` : `<img class="dv" src="${img('done-' + (s.house[1] || s.style))}" alt="">`}<div><b>${a}</b><span>${b}</span><p><span class="chip ${ok ? 'ok' : ''}">${ok ? U.deals.st1 + ' ✓' : U.deals.st0}</span><em>${have} ${U.deals.of} ${of}</em></p></div></div><div class="bar"><i style="width:${have / of * 100}%"></i></div><div class="rw"><span>${U.deals.reward}</span>${sum(rew, '+')}</div></div>`;
  };
  const dealsBody = (s, now) => {
    const act = s.task.filter(k => !s.done.includes(k)).length;
    return `<div class="two-tabs"><span class="on">${U.deals.active} · ${act}</span><span>${U.deals.done} · ${s.done.length}</span></div>${s.task.filter(k => !now || !s.done.includes(k)).sort((a, b) => s.done.includes(a) - s.done.includes(b)).map(k => dealCard(k, s)).join('') || `<p class="empty">${U.deals.empty}</p>`}`;
  };
  const invBody = s => {
    const row = k => { const on = k === 'watch' && s.watchOn, [a, b, c, d] = U.items[k], w = k === 'watch' && !on;
      return `<div class="it ${w ? 'hot' : ''}"><img src="${img('it-' + k)}" alt=""><div><b>${a}</b><em>${b}</em><span>${on ? U.watchOn[0] : c}</span></div>${w ? `<button class="chip go" data-watch>${U.watchBtn}</button>` : `<span class="chip ${k === 'wallet' || k === 'envelope' ? 'dim' : 'ok'}">${on ? U.watchOn[1] : d}</span>`}</div>`; };
    return cardHead(U.inv.mine, `${s.item.length} ${U.inv.of}`) + s.item.map(row).join('') + Array.from({ length: 5 - s.item.length }, () => `<div class="it no">${U.inv.empty}</div>`).join('');
  };
  const finBody = s => {
    const F = U.fin, w = (i, t, v) => `<div class="wl"><img src="${img(i)}" alt=""><span>${t}</span>${v}</div>`;
    const r = (t, v) => `<div class="fr"><span>${t}</span>${v}</div>`;
    const u = (n, x) => `<span class="sum"><b>${n}</b><em>${x}</em></span>`;
    return cardHead(F.mine, F.count) + `<div class="wls">${w('oasis', F.oasis, sum(s.oasis))}${w('i-wallet', F.me, sum(s.me))}${w('i-nft', F.nft, u(0, F.nftU))}${w('i-gram', F.team, u(0, 'GRAM'))}</div><h5>${F.today}</h5>${r(F.in, sum(s.me, '+'))}${r(F.out, sum(25000 - s.oasis, '−'))}${r(F.all, sum(s.oasis + s.me))}`;
  };

  const slots = (n, c) => {
    const p = U.panel[n.id], s = c.s, priced = n.id === '8.6.3', old = Object.keys(s.house).filter(k => +k !== s.plot), more = Object.keys(s.job).filter(k => +k !== s.plot), M = old.length + more.length;
    const row = (st, a, b, chip, ok, on) => `<div class="sl ${on ? 'on' : 'was'}"><img src="${img('done-' + st)}" alt=""><div><b>${a}</b><span>${b}</span></div><span class="chip ${ok ? 'ok' : ''}">${chip}</span></div>`;
    return sec(n, c, `${cardHead(p[0], p[1].replace('1', M + 1))}${row(s.style, styleOf(s)[0], F(priced ? U.slotPrice : U.slotMeta, s), p[2], priced || n.who === 'mike', 1)}${old.map(k => row(s.house[k], U.styles[s.house[k]][0], U.villa.replace('{n}', k), U.slotDone, 1)).join('')}${more.map(k => row(s.job[k].style, U.styles[s.job[k].style][0], U.villa.replace('{n}', k), U.slotWork, 0)).join('')}${Array(4 - M).fill(`<div class="sl"><u>+</u><div><b>${U.slotFree}</b><span>${p[3]}</span></div></div>`).join('')}${acts(n)}`);
  };
  const project = (n, c, o) => {
    const p = U.panel[n.id], s = c.s;
    return sec(n, c, `${cardHead(p[0], p[1], o.ok)}<div class="pic"><img src="${img(o.img)}" alt="">${villaTag(s)}${o.pct !== undefined ? `<strong data-pct="${o.pct}">${o.from ?? 0}%</strong>` : ''}${o.right || ''}${o.specs ? `<div class="specs">${U.specs.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}</div>${o.cells}<p class="note">${F(p[2], s)}</p>${acts(n)}`);
  };
  const mats = (on, s) => cells(matsOf(s), 'm-', m => m[2], on), stg = on => cells(U.stages, 's-', m => m[1], on);


  // участки Золотого берега
  const X = U.coast5, pic5 = (k, s) => s.house[k] ? 'done-' + s.house[k] : s.job[k]?.t0 ? (step(s, k) === 'ready' ? 'done-' : 'build-') + s.job[k].style : k % 2 ? 'plotR' : 'plotL';
  const stepText = (k, s) => { const x = step(s, k), p = x === 'build' ? pct(s, k) : x === 'count' ? estPct(s, k) : -1; return X.step[x] + (p >= 0 ? ` · ${p | 0}%` : ''); };
  const plot5 = (k, s) => { const h = s.house[k], j = s.job[k];
    const [a, b] = h ? [U.villa.replace('{n}', k), `${U.styles[h][0]} · ${k === 1 ? X.mine : X.built}`] : j ? [U.villa.replace('{n}', k) + (j.at === '15.1' ? '' : ' · ' + U.styles[j.style][0]), `<span data-live="${k}">${stepText(k, s)}</span>`] : [X.free.replace('{k}', k), X.freeS.replace('{price}', num(COST[k]))];
    return `<div class="sty" data-k="${k}"><img src="${img(pic5(k, s))}" alt=""><div><b>${a}</b><span>${b}</span></div></div>`; };
  const coastActs = (n, s) => { const k = s.look, h = s.house[k], at = f => n.buttons.findIndex(b => b.if === f), B = (i, alt, txt) => `<button class="btn ${alt ? 'alt' : ''}" data-b="${i}">${esc(txt || T(`${n.id}.b${i}`))}</button>`, map = B(0, 1);
    if (h) return k === 1 ? `<div class="acts two">${map}${B(1)}</div>` : s.link ? `<div class="acts two">${map}${B(2)}</div>` : `<div class="acts">${map}</div>`;
    if (s.job[k]) return `<div class="acts two">${map}${B(at('job:' + k), 0, X.act[step(s, k)])}</div>`;
    return `<div class="acts">${B(at('free:' + k))}${map}</div>`; };
  // коротко о стройке для карты
  const mapLine = s => { const M = U.map, k = focus(s, ['ready', 'priced', 'build', 'count']), x = k && step(s, k); return x ? M[x === 'build' ? 'going' : x].replace('{pct}', (x === 'build' ? pct(s, k) : estPct(s, k)) | 0) : M.built.replace('{v}', s.villas); };

  // папка Кэти: группа, картинка, тексты, куда отправить
  const folder = (g, s, net) => { const P = U.promo, i = s.pick[g];
    return `<div class="grp">${Object.keys(P.groups).map(k => `<button data-grp="${k}" class="${k === g ? 'on' : ''}">${P.groups[k]}</button>`).join('')}</div><div class="post"><img src="${img('post-' + g)}" alt=""><button class="sv" data-save="${g}">↓ ${P.save}</button></div><div class="txs">${P.texts[g].map((t, j) => `<button class="tx ${i === j ? 'on' : ''}" data-pick="${g}:${j}"><small>${t[0]}<em>${P.done}</em></small><u>✓</u>${t[1]}</button>`).join('')}<div class="tx lk">${ICON.lock}${P.more}</div></div><div class="nets">${P.nets.map(([k, x]) => `<button data-net="${k}" class="${k === net ? 'on' : ''}">${x}</button>`).join('')}</div><button class="btn" data-go="${g}">${P.go[net]} ›</button><p class="tip">${P.tip[net]}</p>`; };
  const homeBtn = `<button class="bk hm" data-home>${ICON.home}${U.home}</button>`;

  const K = {
    boarding: n => { const B = U.board, f = (a, b, x = '') => `<div><small>${a}</small><b class="${x}">${b}</b></div>`;
      return `<div class="low"><div class="ticket"><small>${B.cap}</small><h2>${B.no}</h2><div class="ft"><b>${B.from}</b><i>✈</i><b class="gold">${B.to}</b></div><div class="grid">${f(B.passenger, '<span data-name></span>')}${f(B.status, B.statusV, 'gold')}${f(B.seat, B.seatV)}${f(B.time, B.timeV, 'blue')}</div><div class="code"></div></div><div class="cap">${say}</div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}<small>${B.sub}</small></button></div></div>`; },
    flight: n => { const [h, t, p] = U.flight[n.id];
      return `<div class="low">${h ? `<h1>${h}</h1>` : ''}<div class="cap left">${say}</div><div class="trip"><small>${t}</small><div class="bar fly"><i style="width:${p}%"></i></div><div class="ft"><b>${U.board.from}</b><b class="gold">${U.board.to}</b></div></div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    phone: (n, c) => { const P = U.phone, [t, p] = P.trip[n.id];
      const m = c.prev.map(id => id === '4.5' ? `<div class="msg cr">${coin}${P.credit}<b>+25 000 DMC</b></div>` : `<div class="msg"><p>${c.hl(T(id + '.text'))}</p><small>${P.times[id]} ✓✓</small></div>`).join('');
      const last = n.id === '4.5' ? `<div class="msg cr now">${coin}${say}</div>` : `<div class="msg now">${say}<small>${P.times[n.id]} ✓✓</small></div>`;
      return `<div class="ph"><div class="dev"><s class="k1"></s><s class="k2"></s><s class="k3"></s><s class="cam"></s><s class="bar0"></s><div class="pb"><span>${P.times[n.id] || '09:14'}</span><span>${P.net}</span></div><div class="pn">${face('henry')}<div><b>${U.who.henry[0]}</b><span>${P.online}</span></div></div><div class="chat">${m}${last}</div></div><div class="trip"><small>DW-340 · ${t}</small><div class="bar fly"><i style="width:${p}%"></i></div></div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    map: (n, c) => { const top = 282, bot = c.H - 246, s = c.s, M = U.map;
      return `<div class="map">${n.buttons.map((b, i) => { const [k, name, sub, state] = M.list[i], [d, side, y] = LOC[k], lock = b.to === 'LOCK', Y = top + (y - 304) / 824 * (bot - top);
        const st = lock ? state : k === 'coast' ? `<span data-live="map">${mapLine(s)}</span>` : M.list[4][3];
        return `<button class="loc ${side} c-${k} ${lock ? 'off' : 'open'}" data-b="${i}" style="top:${Y}px"><span class="cd"><svg class="run"><rect pathLength="100"/></svg><i>${svg(d, 2.1)}</i><span><b>${name}</b><em>${sub}</em><small>${st}</small></span><u>${lock ? ICON.lock : '›'}</u></span><span class="ray"></span><span class="dot"></span></button>`; }).join('')}<div class="hint">${say}</div></div>`; },
    hub: (n, c) => { const C = U.club, s = c.s, hot = focus(s, ['ready']) ? 'mike' : focus(s, ['priced']) ? 'anna' : s.link && !s.ev.includes('kati') ? 'kati' : 'monica';
      return `<div class="club"><h2>${C.title}</h2><p>${C.sub}</p><div class="rows">${['monica', 'andre', 'anna', 'mike', 'kati'].map((w, i) => `<button class="row ${w === hot ? 'on' : 'kn'}" data-b="${i}">${face(w)}<div><b>${U.who[w][0]}</b><span>${w === hot && U.hub[w] || C.roles[w]}</span></div>${w === hot ? `<i class="go">${U.hub.open} ›</i>` : `<em>${U.hub.open} ›</em>`}</button>`).join('')}</div><div class="acts">${btn(n, 5, 'alt', 1)}</div></div>`; },
    coast: (n, c) => `<div class="sec solo">${title(U.coast)}<div class="plot car" data-swipe><div class="trk">${ORDER5.map(k => plot5(k, c.s)).join('')}</div><button class="ar l" data-look="-1">‹</button><button class="ar r" data-look="1">›</button></div><div class="dots">${ORDER5.map(k => `<button data-look="=${k}"><img src="${img(pic5(k, c.s))}" alt=""><u>${k}</u></button>`).join('')}</div><div class="dlg sm">${say}</div><div class="ca"></div></div>`,
    estimating: (n, c) => project(n, c, { img: 'render-' + c.s.style, pct: -1, right: timer(U.left, '00:30'), cells: cells(matsOf(c.s), 'm-', m => m[1].replace('Эко-п', 'П'), 0) }).replace('<div class="card">', '<div class="card" data-build>'),
    building: (n, c) => project(n, c, { img: 'build-' + c.s.style, pct: -1, right: timer(U.left, '01:00'), cells: stg(0) }).replace('<div class="card">', '<div class="card" data-build>'),
    link: (n, c) => center(n, U.titles[n.id], `<img class="big" src="${img('done-' + (c.s.house[c.s.look] || c.s.style))}" alt=""><div class="lk2" data-link></div><button class="btn alt" data-copylink>${U.copyLink}</button>`, 'lnk'),
    teamchat: n => `<div class="tc"><div class="tch">${U.chat}</div>${T(n.id + '.text').split(' // ').map(() => `<div class="tm">${say}</div>`).join('')}</div><div class="foot">${acts(n)}</div>`,
    club: (n, c) => { const t = n.buttons[0].do.find(e => e.startsWith('door:')).slice(5), C = U.club;
      return `<div class="club"><h2>${C.title}</h2><p>${C.sub}</p><div class="rows">${['monica', 'andre', 'anna', 'mike', 'kati'].map(w => { const on = w === t, kn = c.s.door.includes(w);
        return `<button class="row ${on ? 'on' : kn ? 'kn' : 'no'}" ${on ? 'data-b="0"' : 'data-toast="door"'}>${face(w)}<div><b>${U.who[w][0]}</b><span>${on && C.call[n.id] || C.roles[w]}</span></div>${on ? `<i class="go">${label(n, 0)}</i>` : `<em>${kn ? C.known + ' ✓' : C.closed}</em>`}</button>`; }).join('')}</div></div>`; },
    cab: (n, c) => `<div class="cab"><h4>${U.who[n.who].join(' · ').replace(/^[^·]+/, x => n.who === 'monica' ? 'iМОНИКА ' : x.toUpperCase())}</h4><div class="dlg">${say}</div>${pager(n, c)}${acts(n)}</div>`,
    deals: (n, c) => `<div class="sec">${title(U.tabs.deals)}<div class="card fit">${dealsBody({ ...c.s, task: c.s.task.length ? c.s.task : ['team'] }, 1)}${acts(n)}</div><div class="sp"></div>${talk(n, c)}</div>`,
    card: (n, c) => center(n, U.titles[n.id]),
    styles: (n, c) => { const ks = Object.keys(U.styles), i = ks.indexOf(c.s.style);
      return sec({ ...n, who: 'andre' }, c, `<div class="car" data-swipe><div class="trk" style="transform:translateX(${-i * 620}px)">${ks.map(k => `<div class="sty ${k === c.s.style ? 'on' : ''}"><img src="${img('render-' + k)}" alt=""><div><b>${U.styles[k][0]}</b><span>${U.styles[k][1]}</span></div></div>`).join('')}</div><button class="ar l" data-style="-1">‹</button><button class="ar r" data-style="1">›</button><span class="vt">${i + 1} / 5</span></div><div class="dots">${ks.map((k, j) => `<button data-style="=${j}" class="${k === c.s.style ? 'on' : ''}"><img src="${img('render-' + k)}" alt=""></button>`).join('')}</div>${acts(n)}`); },
    project: (n, c) => { const x = styleOf(c.s); return sec(n, c, `<div class="pic tall"><img src="${img('render-' + c.s.style)}" alt=""><div class="inf"><b>${x[0]}</b><em>${x[1]}</em><span>${x[2]}</span></div></div>${acts(n)}`); },
    projectwait: (n, c) => project(n, c, { img: 'render-' + c.s.style, pct: 100, right: timer(U.left, '01:00', 60), cells: mats(0, c.s) }),
    projectready: (n, c) => project(n, c, { ok: n.id !== '7.15' && n.id !== '15.4', img: 'render-' + c.s.style, specs: 1, cells: mats(5, c.s) }),
    slots,
    estimatewait: (n, c) => project(n, c, { img: 'render-' + c.s.style, pct: 100, right: timer(U.left, '00:30', 30), cells: cells(matsOf(c.s), 'm-', m => m[1].replace('Эко-п', 'П'), 0) }),
    estimate: (n, c) => { const E = U.est; return sec(n, c, `<div class="ch"><h5>${F(E.cap, c.s)}</h5><span class="chip ok">${E.st}</span></div><div class="ev"><img src="${img('done-' + c.s.style)}" alt=""><div><b>${F(U.villa, c.s)}</b><em>${styleOf(c.s)[0]}</em><span>${F(E.units, c.s)}</span></div></div>${matsOf(c.s).map(m => `<div class="er"><img src="${img('m-' + m[0])}" alt=""><b>${m[1]}</b><span>${m[2]} × ${m[3]}</span><b>${num(m[2] * m[3])}</b></div>`).join('')}<div class="et"><b>${E.total}</b>${sum(COST[c.s.plot])}</div><div class="eo"><span>${E.rest}</span>${sum(c.s.oasis - COST[c.s.plot])}</div>${acts(n)}`); },
    sent: (n, c) => sec(n, c, `<div class="snt"><u>✓</u><h3>${U.sent}</h3><em>${F(U.villa, c.s)} · ${styleOf(c.s)[0]}</em><div class="way"><div>${face('anna')}<b>${U.who.anna[0]}</b></div><i>›››</i><div class="ms">${U.mats.map(m => `<img src="${img('m-' + m[0])}" alt="">`).join('')}</div><i>›››</i><div>${face('mike')}<b>${U.who.mike[0]}</b></div></div></div>${acts(n)}`),
    buildstart: (n, c) => project(n, c, { ok: 1, img: 'build0', right: timer(U.takes, n.id === '15.9b' ? U.takesB : U.takesV), cells: mats(5, c.s) }),
    build: (n, c) => n.art === 'build5'
      ? project(n, c, { ok: 1, img: 'done-' + c.s.style, pct: 100, from: 20, cells: stg(1) })
      : project(n, c, { img: 'build-' + c.s.style, pct: 20, right: timer(U.left, '15:00', 900), cells: stg(0) }),
    gift: n => `<div class="mid gift"><div class="box"><h4>${U.gift}</h4><img src="${img('it-' + n.art)}" alt=""><h3>${U.items[n.art][0]}</h3><em>${U.toInv}</em>${say}${acts(n)}</div></div>`,
    inventory: (n, c) => `<div class="sec solo">${title(U.inv.title)}<div class="card inv">${invBody(c.s)}</div>${acts(n)}</div>`,
    watch: (n, c) => { const [a, b] = U.holo[n.id], same = b === T(n.id + '.text');
      return `<div class="holo"><b>${br(c.sub(a))}</b><span class="${same ? 'say' : ''}">${same ? '' : b}</span></div><div class="foot">${same ? '' : `<div class="dlg sm">${say}</div>`}${acts(n)}</div>`; },
    reward: n => { const [a, b] = U.reward[n.id], d = n.buttons[0].do.find(e => e.startsWith('me+')).slice(3);
      return center(n, a, (n.id === '10.12' ? `<h3>${b}</h3><div class="fcs">${['andre', 'anna', 'mike', 'kati'].map(face).join('')}</div>` : `<img class="big" src="${img('i-wallet')}" alt="">`), 'rew').replace('<div class="acts">', `<div class="rwd"><span>${U.reward.cap}</span>${sum(d, '+')}</div><div class="acts">`); },
    finance: (n, c) => `<div class="sec">${title(U.fin.title)}<div class="card">${finBody(c.s)}</div>${talk({ ...n, who: 'monica' }, c)}</div>`,
    push: n => `<div class="psh"><small><i>O</i>${U.push}</small><div>${face(n.who)}<div><b>${U.who[n.who][0]}</b>${say}</div></div></div><div class="foot">${acts(n)}</div>`,
    plots: (n, c) => { const [a, b, p] = U.plots[n.id], pic = n.id === '11.7' ? 'bg-villa-' + c.s.style : n.art, home = n.id === '11.7';
      return `<div class="sec solo">${title(U.coast)}<div class="plot"><img src="${img(pic)}" alt=""><span class="vt">${p}</span>${n.id !== '11.7e' ? `<button class="ar l" data-b="${home ? 2 : 0}">‹</button>` : ''}${n.id !== '11.7f' ? `<button class="ar r" data-b="${home ? 3 : 0}">›</button>` : ''}<div class="inf"><b>${a}</b><em>${c.sub(b)}</em></div></div><div class="dlg sm">${say}</div>${home ? `<div class="acts two">${btn(n, 1, 'alt', 1)}${btn(n, 0, 'alt', 1)}</div><div class="acts">${btn(n, 4)}</div>` : acts(n)}</div>`; },
    promo: (n, c) => `<div class="pk"><div class="pkh"><button class="bk" data-back>‹ ${U.back}</button>${homeBtn}</div><div class="pt"><div>${face('kati')}<b class="nm">${U.who.kati[0]}</b></div><div>${say}<button class="pg fwd" data-b="${{ '19.1': 1, '19.2': 2, '19.3': 3 }[n.id]}">›</button></div></div>${folder(n.art, c.s, c.net(n.art))}</div>`,
    share: n => center(n, U.titles[n.id]),
    residents: (n, c) => center(n, U.titles[n.id], resGrid(c.s)),
    summary: (n, c) => { const s = c.s, S = U.sum, r = (a, b) => `<div class="fr"><span>${a}</span><b>${b}</b></div>`;
      return `<div class="mid"><div class="box"><h3 class="say"></h3>${r(S.team, '4/4')}${r(S.deals, `${s.done.length}/${s.task.length}`)}${r(S.villas, `${s.villas} ${S.of} 5`)}${r(S.inv, s.sent ? 1 : 0)}${r(S.items, s.item.length)}${r(S.answers, s.answers)}${r(U.fin.oasis, sum(s.oasis))}${r(U.fin.me, sum(s.me))}${acts(n)}</div></div>`; },
  };
  const resGrid = s => { const R = U.res, nb = s.sent && s.villas >= 5 ? 1 : 0, x = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
    return `<div class="rg">${x(s.sent ? 1 : 0, R.inv)}${x(nb, R.views)}${x(`${Math.min(1, s.villas) + nb}<i> / 341</i>`, R.settled)}${x(s.villas, R.built)}</div>`; };

  // плашка над персонажем
  const board = (n, c) => {
    const a = n.art;
    if (n.kind !== 'cab' || !a) return null;
    if (a === 'holo') { const x = U.notice[n.id]; return { key: n.id, html: `<div class="ntc"><img src="${img('holo-mini')}" alt=""><div><small>${x[0]}</small><b>${x[1]}</b><span>${x[2]}</span></div></div>` }; }
    if (a === 'watch') return { key: a, html: `<div class="wtc"><img src="${img('it-watch')}" alt=""></div>` };
    if (a === 'residents') return { key: a, html: `<div class="rsb"><small>${U.res.cap}</small>${resGrid(c.s)}</div>` };
    return { key: a, html: `<img src="${img(a)}" alt="">` };
  };
  const bg = (n, s) => {
    if (['boarding', 'flight', 'phone', 'map', 'club', 'hub', 'teamchat'].includes(n.kind)) return n.art;
    if (n.kind === 'watch') return 'watch';
    if (n.art === 'interior') return 'interior';
    if (n.art === 'club' || n.kind === 'reward' && n.scene === 10 || n.kind === 'summary') return 'club';
    if (n.art === 'coast' || n.scene === 11 || n.kind === 'coast' || n.kind === 'push') return 'villa-' + s.style;
    if (['deals', 'finance', 'inventory'].includes(n.kind)) return 'monica';
    if (['andre', 'anna', 'mike', 'kati', 'monica'].includes(n.who)) return n.who;
    return { 7: 'andre', 8: 'anna', 9: 'mike', 10: 'kati', 13: 'kati' }[n.scene] || 'monica';
  };
  const bar = n => {
    const k = { project: 'project', styles: 'project', projectwait: 'project', projectready: 'project', estimatewait: 'buy', estimating: 'buy', estimate: 'buy', sent: 'buy', buildstart: 'build', build: 'build', building: 'build', slots: n.who === 'mike' ? 'build' : 'buy' }[n.kind];
    if (k) return steps(k);
    if (n.scene < 6 || ['club', 'hub', 'push', 'summary', 'reward', 'map'].includes(n.kind)) return '';
    return null; // обычные вкладки
  };
  const pages = { deals: s => [U.tabs.deals, dealsBody(s)], inventory: s => [U.inv.title, invBody(s)], finance: s => [U.fin.title, finBody(s)] };
  const page = (k, s, g, net, home) => { if (k === 'marketing') return `<div class="pk ov"><div class="pkh"><button class="bk" data-close>‹ ${U.back}</button>${home ? homeBtn : ''}</div>${title(U.promo.title)}${folder(g, s, net)}</div>`; const [t, h] = pages[k](s); return `<div class="sec solo"><button class="bk" data-close>‹ ${U.back}</button>${title(t)}<div class="card scr">${h}</div></div>`; };
  return { coastActs, plot5, pic5, stepText, mapLine, folder, body: (n, c) => K[n.kind](n, c), board, bg, bar, page };
}
