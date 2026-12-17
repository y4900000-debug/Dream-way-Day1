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
  clock: svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5h3.5', 1.8),
};
const PIN = [
  ['M13 3 5 13.500h6L10 21l8-10.500h-6L13 3z', 'b', 250, 345, 112],
  ['M3 9l9-5 9 5M5.5 10v8M10 10v8M14 10v8M18.5 10v8M3 20h18', 'c', 612, 560, 124],
  ['M3 11l9-7 9 7M5.5 10v10h13V10M10 20v-5h4v5', 'g', 205, 1060, 142],
  ['M3 16h18l-2.5 4h-13zM6 16l1-4h10l1 4M9 12V8h6v4M12 8V5', 'y', 430, 1345, 152],
  ['M7.5 3h9A1.5 1.5 0 0 1 18 4.500V21H6V4.500A1.5 1.5 0 0 1 7.5 3zM9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10.5 21v-3h3v3', 'k', 385, 770, 134],
];

export function make(U, T) {
  const styleOf = s => U.styles[s.style];
  const label = (n, i, plain) => { const t = T(`${n.id}.b${i}`); return plain || /[»›]$|^(Назад|Закрыть|Получить)/.test(t) ? t : t + ' ›'; };
  const btn = (n, i, cls = '', plain) => `<button class="btn ${cls}" data-b="${i}">${n.buttons[i].to === 'LOCK' ? ICON.lock : ''}${esc(label(n, i, plain || n.buttons[i].to === 'LOCK'))}</button>`;
  const acts = n => n.buttons.length === 2
    ? `<div class="acts two">${btn(n, 0, 'alt', 1)}${btn(n, 1, '', 1)}</div>`
    : `<div class="acts">${n.buttons.map((b, i) => btn(n, i)).join('')}</div>`;
  const isNext = n => n.buttons.length === 1 && /^(Далее|Дальше)$/.test(T(n.id + '.b0'));
  const pager = (n, c) => `<div class="pager">${c.canBack ? '<button class="pg" data-back>‹</button>' : ''}${isNext(n) ? `<span>${c.pos} / ${c.len}</span><button class="pg fwd" data-b="0">›</button>` : ''}</div>`;
  const say = '<div class="say"></div>';
  const title = t => `<div class="ttl"><i></i><b>◆</b><span>${esc(t)}</span><b>◆</b><i></i></div>`;
  const talk = (n, c) => `<div class="talk ${n.who === 'system' ? 'nof' : ''}">${n.who === 'system' ? '' : face(n.who)}${say}</div>${pager(n, c)}`;
  const steps = k => ['project', 'buy', 'build'].map((x, i) => `<div class="st ${x === k ? 'on' : ''}"><img src="${img(['i-proj', 'i-buy', 'i-build'][i])}" alt=""><span>${U.steps[x]}</span></div>`).join('');
  const sec = (n, c, inner, t = U.coast) => `<div class="sec">${title(t)}<div class="card">${inner}</div>${talk(n, c)}</div>`;
  const cardHead = (a, b, ok) => `<div class="ch"><b>${esc(a)}</b><span class="chip ${ok ? 'ok' : ''}">${esc(b)}</span></div>`;
  const villaTag = s => `<span class="vt">${U.villa} · ${styleOf(s)[0]}</span>`;
  const cells = (list, pre, val, on) => `<div class="cells">${list.map((m, i) => `<div class="cell ${i < on ? 'on' : ''}" data-cell="${i}"><img src="${img(pre + m[0])}" alt=""><u>✓</u><span>${val(m)}</span></div>`).join('')}</div>`;
  const timer = (cap, v, live) => `<div class="timer">${ICON.clock}<div><small>${cap}</small><b ${live ? `data-timer="${live}"` : ''}>${v}</b></div></div>`;
  const center = (n, cap, inner = '', cls = '') => `<div class="mid ${cls}"><div class="box">${cap ? `<h4>${esc(cap)}</h4>` : ''}${inner}${say}${acts(n)}</div></div>`;

  const dealCard = (k, s) => {
    const [a, b, of, rew] = U.deals.list[k], ok = s.done.includes(k);
    const have = ok ? of : k === 'team' ? s.door.filter(d => d !== 'monica').length : 0;
    return `<div class="deal ${ok ? 'ok' : ''}"><div class="dt">${k === 'team' ? `<div class="four">${['andre', 'anna', 'mike', 'kati'].map(face).join('')}</div>` : `<img class="dv" src="${img('done-' + s.style)}" alt="">`}<div><b>${a}</b><span>${b}</span><p><span class="chip ${ok ? 'ok' : ''}">${ok ? U.deals.st1 + ' ✓' : U.deals.st0}</span><em>${have} ${U.deals.of} ${of}</em></p></div></div><div class="bar"><i style="width:${have / of * 100}%"></i></div><div class="rw"><span>${U.deals.reward}</span>${sum(rew, '+')}</div></div>`;
  };
  const dealsBody = s => {
    const act = s.task.filter(k => !s.done.includes(k)).length;
    return `<div class="two-tabs"><span class="on">${U.deals.active} · ${act}</span><span>${U.deals.done} · ${s.done.length}</span></div>${s.task.map(k => dealCard(k, s)).join('') || `<p class="empty">${U.deals.empty}</p>`}`;
  };
  const invBody = s => {
    const row = k => { const on = k === 'watch' && s.watchOn, [a, b, c, d] = U.items[k], w = k === 'watch' && !on;
      return `<div class="it ${w ? 'hot' : ''}"><img src="${img('it-' + k)}" alt=""><div><b>${a}</b><em>${b}</em><span>${on ? U.watchOn[0] : c}</span></div>${w ? `<button class="chip go" data-watch>${U.watchBtn}</button>` : `<span class="chip ${k === 'wallet' ? 'dim' : 'ok'}">${on ? U.watchOn[1] : d}</span>`}</div>`; };
    return cardHead(U.inv.mine, `${s.item.length} ${U.inv.of}`) + s.item.map(row).join('') + Array.from({ length: 5 - s.item.length }, () => `<div class="it no">${U.inv.empty}</div>`).join('');
  };
  const finBody = s => {
    const F = U.fin, w = (i, t, v) => `<div class="wl"><img src="${img(i)}" alt=""><span>${t}</span>${v}</div>`;
    const r = (t, v) => `<div class="fr"><span>${t}</span>${v}</div>`;
    const u = (n, x) => `<span class="sum"><b>${n}</b><em>${x}</em></span>`;
    return cardHead(F.mine, F.count) + `<div class="wls">${w('oasis', F.oasis, sum(s.oasis))}${w('i-wallet', F.me, sum(s.me))}${w('i-nft', F.nft, u(0, F.nftU))}${w('i-gram', F.team, u(0, 'GRAM'))}</div><h5>${F.today}</h5>${r(F.in, sum(s.me, '+'))}${r(F.out, sum(25000 - s.oasis, '−'))}${r(F.all, sum(s.oasis + s.me))}`;
  };
  const mktBody = s => Object.keys(U.promo.groups).map(g => `<div class="mk"><h5>${U.promo.groups[g]}</h5>${U.promo.texts[g].map((t, i) => `<button class="tx" data-copy="${g}:${i}"><small>${t[0]}</small>${t[1]}</button>`).join('')}</div>`).join('');

  const slots = (n, c) => {
    const p = U.panel[n.id], s = c.s, ready = n.id === '8.6.3';
    return sec(n, c, `${cardHead(p[0], p[1])}<div class="sl on"><img src="${img('done-' + s.style)}" alt=""><div><b>${styleOf(s)[0]}</b><span>${ready ? U.slotPrice : U.slotMeta}</span></div><span class="chip ${ready || n.who === 'mike' ? 'ok' : ''}">${p[2]}</span></div>${Array(4).fill(`<div class="sl"><u>+</u><div><b>${U.slotFree}</b><span>${p[3]}</span></div></div>`).join('')}${acts(n)}`);
  };
  const project = (n, c, o) => {
    const p = U.panel[n.id], s = c.s;
    return sec(n, c, `${cardHead(p[0], p[1], o.ok)}<div class="pic"><img src="${img(o.img)}" alt="">${villaTag(s)}${o.pct !== undefined ? `<strong data-pct="${o.pct}">${o.from ?? 0}%</strong>` : ''}${o.right || ''}${o.specs ? `<div class="specs">${U.specs.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}</div>${o.cells}<p class="note">${p[2]}</p>${acts(n)}`);
  };
  const mats = on => cells(U.mats, 'm-', m => m[2], on), stg = on => cells(U.stages, 's-', m => m[1], on);

  const promoTop = (n, c, g, i) => `<div class="pk"><button class="bk" data-back>‹ ${U.back}</button><div class="pt"><div>${face('kati')}<b class="nm">${U.who.kati[0]}</b></div><div><h5>${U.promo.tour}${U.promo.groups[g].toUpperCase()}</h5>${say}<span class="pc">${i} / 3</span></div></div>`;

  const K = {
    boarding: n => { const B = U.board, f = (a, b, x = '') => `<div><small>${a}</small><b class="${x}">${b}</b></div>`;
      return `<div class="low"><div class="ticket"><small>${B.cap}</small><h2>${B.no}</h2><div class="ft"><b>${B.from}</b><i>✈</i><b class="gold">${B.to}</b></div><div class="grid">${f(B.passenger, '<span data-name></span>')}${f(B.status, B.statusV, 'gold')}${f(B.seat, B.seatV)}${f(B.time, B.timeV, 'blue')}</div><div class="code"></div></div><div class="cap">${say}</div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}<small>${B.sub}</small></button></div></div>`; },
    flight: n => { const [h, t, p] = U.flight[n.id];
      return `<div class="low">${h ? `<h1>${h}</h1>` : ''}<div class="cap left">${say}</div><div class="trip"><small>${t}</small><div class="bar fly"><i style="width:${p}%"></i></div><div class="ft"><b>${U.board.from}</b><b class="gold">${U.board.to}</b></div></div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    phone: (n, c) => { const P = U.phone, [t, p] = P.trip[n.id];
      const m = c.prev.map(id => id === '4.5' ? `<div class="msg cr">${coin}${P.credit}<b>+25 000 DMC</b></div>` : `<div class="msg"><p>${c.hl(T(id + '.text'))}</p><small>${P.times[id]} ✓✓</small></div>`).join('');
      const last = n.id === '4.5' ? `<div class="msg cr now">${coin}${say}</div>` : `<div class="msg now">${say}<small>${P.times[n.id]} ✓✓</small></div>`;
      return `<div class="ph"><div class="dev"><div class="pb"><span>${P.times[n.id] || '09:14'}</span><i></i><span>${P.net}</span></div><div class="pn">${face('henry')}<div><b>${U.who.henry[0]}</b><span>${P.online}</span></div></div><div class="chat">${m}${last}</div></div><div class="trip"><small>DW-340 · ${t}</small><div class="bar fly"><i style="width:${p}%"></i></div></div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    map: (n, c) => { const off = (1688 - c.H) / 2, top = Math.max(200, 345 - off), bot = Math.min(c.H - 240, 1345 - off);
      return `<div class="map">${PIN.map(([d, k, x, y, z], i) => `<button class="pin p-${k} ${n.buttons[i].to === 'LOCK' ? 'off' : ''}" data-b="${i}" style="left:${x}px;top:${top + (y - 345) / 1000 * (bot - top)}px"><span style="width:${z}px;height:${z}px">${svg(d, 1.7)}${n.buttons[i].to === 'LOCK' ? `<u>${ICON.lock}</u>` : ''}</span><b>${U.map[i]}</b></button>`).join('')}</div>`; },
    teamchat: (n, c) => `<div class="tc"><div class="tch">${U.chat}</div>${c.prev.map(id => `<div class="tm">${esc(T(id + '.text'))}</div>`).join('')}<div class="tm now">${say}</div></div><div class="foot">${acts(n)}</div>`,
    club: (n, c) => { const t = n.buttons[0].do.find(e => e.startsWith('door:')).slice(5), C = U.club;
      return `<div class="club"><h2>${C.title}</h2><p>${C.sub}</p><div class="rows">${['monica', 'andre', 'anna', 'mike', 'kati'].map(w => { const on = w === t, kn = c.s.door.includes(w);
        return `<button class="row ${on ? 'on' : kn ? 'kn' : 'no'}" ${on ? 'data-b="0"' : 'data-toast="door"'}>${face(w)}<div><b>${U.who[w][0]}</b><span>${on && C.call[n.id] || C.roles[w]}</span></div>${on ? `<i class="go">${label(n, 0)}</i>` : `<em>${kn ? C.known + ' ✓' : C.closed}</em>`}</button>`; }).join('')}</div></div>`; },
    cab: (n, c) => `<div class="cab"><h4>${U.who[n.who].join(' · ').replace(/^[^·]+/, x => n.who === 'monica' ? 'iМОНИКА ' : x.toUpperCase())}</h4><div class="dlg">${say}</div>${pager(n, c)}${acts(n)}</div>`,
    deals: (n, c) => `<div class="sec">${title(U.tabs.deals)}<div class="card fit">${dealsBody({ ...c.s, task: c.s.task.length ? c.s.task : ['team'] })}${acts(n)}</div><div class="sp"></div>${talk(n, c)}</div>`,
    card: (n, c) => center(n, U.titles[n.id]),
    styles: (n, c) => { const ks = Object.keys(U.styles), i = ks.indexOf(c.s.style);
      return sec({ ...n, who: 'andre' }, c, `<div class="car" data-swipe><div class="trk" style="transform:translateX(${-i * 620}px)">${ks.map(k => `<div class="sty ${k === c.s.style ? 'on' : ''}"><img src="${img('render-' + k)}" alt=""><div><b>${U.styles[k][0]}</b><span>${U.styles[k][1]}</span></div></div>`).join('')}</div><button class="ar l" data-style="-1">‹</button><button class="ar r" data-style="1">›</button><span class="vt">${i + 1} / 5</span></div><div class="dots">${ks.map((k, j) => `<button data-style="=${j}" class="${k === c.s.style ? 'on' : ''}"><img src="${img('render-' + k)}" alt=""></button>`).join('')}</div>${acts(n)}`); },
    project: (n, c) => { const x = styleOf(c.s); return sec(n, c, `<div class="pic tall"><img src="${img('render-' + c.s.style)}" alt=""><div class="inf"><b>${x[0]}</b><em>${x[1]}</em><span>${x[2]}</span></div></div>${acts(n)}`); },
    projectwait: (n, c) => project(n, c, { img: 'render-' + c.s.style, pct: 100, right: timer(U.left, '01:00', 60), cells: mats(0) }),
    projectready: (n, c) => project(n, c, { ok: n.id !== '7.15', img: 'render-' + c.s.style, specs: 1, cells: mats(5) }),
    slots,
    estimatewait: (n, c) => project(n, c, { img: 'render-' + c.s.style, pct: 100, right: timer(U.left, '00:30', 30), cells: cells(U.mats, 'm-', m => m[1].replace('Эко-п', 'П'), 0) }),
    estimate: (n, c) => { const E = U.est; return sec(n, c, `<div class="ch"><h5>${E.cap}</h5><span class="chip ok">${E.st}</span></div><div class="ev"><img src="${img('done-' + c.s.style)}" alt=""><div><b>${U.villa}</b><em>${styleOf(c.s)[0]}</em><span>${E.units}</span></div></div>${U.mats.map(m => `<div class="er"><img src="${img('m-' + m[0])}" alt=""><b>${m[1]}</b><span>${m[2]} × ${m[3]}</span><b>${num(m[2] * m[3])}</b></div>`).join('')}<div class="et"><b>${E.total}</b>${sum(4780)}</div><div class="eo"><span>${E.rest}</span>${sum(c.s.oasis - 4780)}</div>${acts(n)}`); },
    sent: (n, c) => sec(n, c, `<div class="snt"><u>✓</u><h3>${U.sent}</h3><em>${U.villa} · ${styleOf(c.s)[0]}</em><div class="way"><div>${face('anna')}<b>${U.who.anna[0]}</b></div><i>›››</i><div class="ms">${U.mats.map(m => `<img src="${img('m-' + m[0])}" alt="">`).join('')}</div><i>›››</i><div>${face('mike')}<b>${U.who.mike[0]}</b></div></div></div>${acts(n)}`),
    buildstart: (n, c) => project(n, c, { ok: 1, img: 'build0', right: timer(U.takes, U.takesV), cells: mats(5) }),
    build: (n, c) => n.art === 'build5'
      ? project(n, c, { ok: 1, img: 'done-' + c.s.style, pct: 100, from: 20, cells: stg(1) })
      : project(n, c, { img: 'build-' + c.s.style, pct: 20, right: timer(U.left, '15:00', 900), cells: stg(0) }),
    gift: n => `<div class="mid gift"><div class="box"><h4>${U.gift}</h4><img src="${img('it-' + n.art)}" alt=""><h3>${U.items[n.art][0]}</h3><em>${U.toInv}</em>${say}${acts(n)}</div></div>`,
    inventory: (n, c) => `<div class="sec solo">${title(U.inv.title)}<div class="card inv">${invBody(c.s)}</div>${acts(n)}</div>`,
    watch: (n, c) => { const [a, b] = U.holo[n.id], same = b === T(n.id + '.text');
      return `<div class="holo"><b>${br(c.sub(a))}</b><span class="${same ? 'say' : ''}">${same ? '' : b}</span></div><div class="foot">${same ? '' : `<div class="dlg sm">${say}</div>`}${acts(n)}</div>`; },
    reward: n => { const [a, b] = U.reward[n.id], d = n.buttons[0].do.find(e => e.startsWith('me+')).slice(3);
      return center(n, a, (b ? `<h3>${b}</h3><div class="fcs">${['andre', 'anna', 'mike', 'kati'].map(face).join('')}</div>` : `<img class="big" src="${img('i-wallet')}" alt="">`), 'rew').replace('<div class="acts">', `<div class="rwd"><span>${U.reward.cap}</span>${sum(d, '+')}</div><div class="acts">`); },
    finance: (n, c) => `<div class="sec">${title(U.fin.title)}<div class="card">${finBody(c.s)}</div>${talk({ ...n, who: 'monica' }, c)}</div>`,
    push: n => `<div class="psh"><small><i>O</i>${U.push}</small><div>${face(n.who)}<div><b>${U.who[n.who][0]}</b>${say}</div></div></div><div class="foot">${acts(n)}</div>`,
    plots: (n, c) => { const [a, b, p] = U.plots[n.id], pic = n.id === '11.7' ? 'bg-villa-' + c.s.style : n.art, home = n.id === '11.7';
      return `<div class="sec solo">${title(U.coast)}<div class="plot"><img src="${img(pic)}" alt=""><span class="vt">${p}</span>${n.id !== '11.7e' ? `<button class="ar l" data-b="${home ? 2 : 0}">‹</button>` : ''}${n.id !== '11.7f' ? `<button class="ar r" data-b="${home ? 3 : 0}">›</button>` : ''}<div class="inf"><b>${a}</b><em>${c.sub(b)}</em></div></div><div class="dlg sm">${say}</div>${home ? `<div class="acts two">${btn(n, 1, 'alt', 1)}${btn(n, 0, 'alt', 1)}</div><div class="acts">${btn(n, 4)}</div>` : acts(n)}</div>`; },
    promo: (n, c) => { const g = n.art, P = U.promo; return `${promoTop(n, c, g, 1)}<div class="grp">${Object.keys(P.groups).map(k => `<span class="${k === g ? 'on' : ''}">${P.groups[k]}</span>`).join('')}</div><div class="txs">${P.texts[g].map((t, i) => `<button class="tx ${c.s.pick[g] === i ? 'on' : ''}" data-pick="${i}"><small>${t[0]}</small>${t[1]}</button>`).join('')}${P.locked[g].map(t => `<div class="tx lk">${ICON.lock}${t}</div>`).join('')}</div>${acts(n)}</div>`; },
    promocopy: (n, c) => { const g = n.art, P = U.promo, t = P.texts[g][c.s.pick[g]]; return `${promoTop(n, c, g, 2)}<div class="post"><img src="${img('post-' + g)}" alt=""><span>DreamWay</span></div><div class="tx on"><small>${P.text}${t[0]}</small>${t[1]}<i>${P.tail}</i></div><h5>${P.where}</h5><div class="nets">${P.nets.map((x, i) => `<button data-net class="${i ? '' : 'on'}">${x}</button>`).join('')}</div><div class="sp"></div>${acts(n)}<a class="btn alt" href="${img('post-' + g)}" download="dreamway-${g}.webp">${P.save}</a></div>`; },
    promohow: (n, c) => { const g = n.art, P = U.promo; return `${promoTop(n, c, g, 3)}<div class="tx on"><b class="gold">${P.copied}</b></div>${P.steps[g].map((x, i) => `<div class="how"><u>${i + 1}</u><div><b>${x[0]}</b><span>${x[1]}</span></div></div>`).join('')}<div class="tx nx"><small>${P.next}</small>${P.nextL.map(x => `<p>✓ ${x}</p>`).join('')}</div><div class="sp"></div>${acts(n)}</div>`; },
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
    if (['boarding', 'flight', 'phone', 'map', 'club', 'teamchat'].includes(n.kind)) return n.art;
    if (n.kind === 'watch') return 'watch';
    if (n.art === 'interior') return 'interior';
    if (n.art === 'club' || n.kind === 'reward' && n.scene === 10 || n.kind === 'summary') return 'club';
    if (n.art === 'coast' || n.scene === 11 || n.kind === 'push') return 'villa-' + s.style;
    if (['deals', 'finance', 'inventory'].includes(n.kind)) return 'monica';
    if (['andre', 'anna', 'mike', 'kati', 'monica'].includes(n.who)) return n.who;
    return { 7: 'andre', 8: 'anna', 9: 'mike', 10: 'kati', 13: 'kati' }[n.scene] || 'monica';
  };
  const bar = n => {
    const k = { project: 'project', styles: 'project', projectwait: 'project', projectready: 'project', estimatewait: 'buy', estimate: 'buy', sent: 'buy', buildstart: 'build', build: 'build', slots: n.who === 'mike' ? 'build' : 'buy' }[n.kind];
    if (k) return steps(k);
    if (n.scene < 6 || ['club', 'push', 'summary', 'reward'].includes(n.kind)) return '';
    return null; // обычные вкладки
  };
  const pages = { deals: s => [U.tabs.deals, dealsBody(s)], inventory: s => [U.inv.title, invBody(s)], finance: s => [U.fin.title, finBody(s)], marketing: s => [U.promo.title, mktBody(s)] };
  const page = (k, s) => { const [t, h] = pages[k](s); return `<div class="sec solo"><button class="bk" data-close>‹ ${U.back}</button>${title(t)}<div class="card scr">${h}</div></div>`; };
  return { body: (n, c) => K[n.kind](n, c), board, bg, bar, page };
}
