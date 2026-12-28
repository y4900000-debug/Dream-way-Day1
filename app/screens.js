import { COST } from './engine.js?v=5312a493';
// Вид экранов. Каждая функция возвращает разметку; реплика ставится в .say (печатается), кнопки — в .acts (появляются после текста).
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const img = n => `assets/img/${n}.webp`;
export const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const coin = `<img class="coin" src="${img('coin')}" alt="">`;
export const sum = (n, sign = '') => `<span class="sum"><b>${sign}${num(n)}</b>${coin}<em>DMC</em></span>`;
// наряды: у каждого персонажа свой образ на каждый день; на стройке Майк в каске
export const LK = { d: 1, at: { 2: { monica: 2, andre: 2, anna: 2, mike: 3, kati: 2 }, 3: { monica: 3, andre: 3, anna: 3, mike: 4, kati: 3 } } };
export const npc = (w, kind, d = LK.d) => { const k = d > 1 && w === 'mike' && /^(plots|site|site3|ship)$/.test(kind || '') ? 2 : LK.at[d]?.[w]; return 'npc-' + w + (k ? '-' + k : ''); };
export const face = (w, kind) => `<span class="face f-${w}"><img src="${w === 'henry' ? img('henry') : img(npc(w, kind))}" alt=""></span>`;
// рука с часами: кольца на циферблате крутятся
const tick12 = (n, r, w, h) => Array.from({ length: n }, (_, i) => `<rect x="${-w / 2}" y="${-r}" width="${w}" height="${h}" rx="${w / 2}" transform="rotate(${360 / n * i})"/>`).join('');
export const watch = cls => `<div class="wst ${cls}"><img src="${img('wrist0')}" alt=""><svg viewBox="0 0 900 515"><g transform="translate(330 160)"><g class="r1" fill="none" stroke="#59e5ff" stroke-width="4" stroke-linecap="round"><circle r="53" stroke-dasharray="62 21.300"/></g><g class="r2" fill="#43b7ff">${tick12(18, 40, 5, 9)}</g><g class="r3"><circle r="24" fill="none" stroke="#f1c15a" stroke-width="4" stroke-dasharray="100 50.8"/></g><circle class="r4" r="7" fill="#8ff2ff"/></g></svg></div>`;
const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const ICON = {
  deals: svg('M7 4.5h10a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V6A1.5 1.5 0 0 1 7 4.5zM9 3h6v3H9zM9 13l2.2 2.200L15.5 11'),
  inventory: svg('M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9'),
  finance: svg('M4.5 6h15A1.5 1.5 0 0 1 21 7.500v9a1.5 1.5 0 0 1-1.5 1.500h-15A1.5 1.5 0 0 1 3 16.500v-9A1.5 1.5 0 0 1 4.5 6zM3 10h18M15.5 14.500h2.5'),
  marketing: svg('M4 10v4h3l7 4V6l-7 4zM7 14l1.5 5M17.5 9.500a4 4 0 0 1 0 5M19.8 7.500a7 7 0 0 1 0 9'),
  lock: svg('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', 2.4),
  clock: svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5h3.5', 1.8),
  oasis: svg('M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5'),
  build: svg('M3 21h18M6 21V9l6-5 6 5v12M9 21v-6h6v6M2 9h20', 1.9),
  pad: svg('M6 3h12a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 6 3zM10 18h4', 1.9),
  biz: svg('M3 8h18v12H3zM8 8V5h8v3M3 13h18', 1.9),
  people: svg('M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.400 6.5 6M16 4.500a3.5 3.5 0 0 1 0 6.500M18 14c2.200.6 3.500 2.700 3.500 6', 1.9),
  finger: svg('M8 21c-1.5-2.5-2-5-2-8a6 6 0 0 1 12 0M12 21c-1-2.5-1.5-5-1.5-8a1.5 1.5 0 0 1 3 0c0 3 .5 5.5 1.5 8M16.5 21c.6-1.700 1.100-3.6 1.400-5.700M4.500 9a8 8 0 0 1 15 0M7 4.500a9 9 0 0 1 10 0', 1.6),
};
// карта: ключ → [значок, сторона карточки, высота точки] по макету «КАРТА ОАЗИСА»
export const LOC = { res: ['M13 3 6 13.5h5L10.2 21 18 11h-5l0-8z', 'l', 304], cen: ['M4 21V10h7v11M11 21V4h9v17M14 9h3M14 14h3', 'r', 468], club: ['M3 11l9-8 9 8M5.5 9.5V21h13V9.5', 'l', 682], coast: ['M2 19h20M4 19V8h10v11M7.5 12h3M14 12h6v7', 'r', 912], yacht: ['M3 18c5 3 13 3 18 0l-2-4H5zM12 13V3l6 7h-6', 'l', 1128] };
export const STYLES = ['flamingo', 'pearl', 'lagoon', 'neon', 'graphite'];
// снимки стройки, осмотра и виллы — свои для каждого из пяти стилей
export const stagePic = (st, i) => `b${i}-${st}`;
export const tourPic = (st, i) => `tour${i + 1}-${st}`;
export const projPic = st => 'b5-' + st;
export const villaBg = st => 'loc-' + st;
// стройка на участке №1: у лагуны 6 этапов, у остальных стилей 3 кадра (корпус, вилла, вилла с участком)
export const sitePic = (st, i) => i ? `site${st === 'lagoon' ? i : Math.min(i, 3)}-${st}` : 'site0';

export function make(U, T) {
  const sty = s => U.styles[s.style];
  const label = (n, i, plain) => { const t = T(`${n.id}.b${i}`); return plain || /[»›]$|^(Назад|Закрыть|Получить|Да|Нет|Остаться|Спускаюсь|Прочитано|Приложить|Выйти)/.test(t) || n.buttons.length === 2 ? t : t + ' ›'; };
  const btn = (n, i, cls = '', plain) => `<button class="btn ${cls}" data-b="${i}">${n.buttons[i].to === 'LOCK' ? ICON.lock : ''}${esc(label(n, i, plain || n.buttons[i].to === 'LOCK'))}</button>`;
  const PAGED = new Set(['cab']);
  const isNext = n => PAGED.has(n.kind) && n.buttons.length === 1 && /^(Далее|Дальше)$/.test(T(n.id + '.b0'));
  const acts = (n, cls = '') => isNext(n) ? '<div class="acts"></div>' : n.buttons.length === 2 && !cls
    ? `<div class="acts two">${btn(n, 0, 'alt')}${btn(n, 1)}</div>`
    : `<div class="acts ${cls}">${n.buttons.map((b, i) => btn(n, i, i && cls ? 'alt' : '')).join('')}</div>`;
  const pager = (n, c) => `<div class="pager">${c.canBack ? '<button class="pg" data-back>‹</button>' : ''}${n.kind === 'cab' ? `<span>${c.pos} / ${c.len}</span>` : ''}${isNext(n) ? '<button class="pg fwd" data-b="0">›</button>' : ''}</div>`;
  const say = '<div class="say"></div>';
  const title = t => `<div class="ttl"><i></i><b>◆</b><span>${esc(t)}</span><b>◆</b><i></i></div>`;
  const talk = (n, c) => `<div class="talk">${n.who === 'system' ? '' : face(n.who)}${say}</div>${pager(n, c)}`;
  const steps = k => ['project', 'buy', 'build'].map((x, i) => `<div class="st ${x === k ? 'on' : ''}"><img src="${img(['i-proj', 'i-buy', 'i-build'][i])}" alt=""><span>${U.steps[x]}</span></div>`).join('');
  const sec = (n, c, inner, t = U.coast.coast) => `<div class="sec">${title(t)}<div class="card">${inner}</div>${talk(n, c)}</div>`;
  const cardHead = (a, b, ok) => `<div class="ch"><b>${esc(a)}</b><span class="chip ${ok ? 'ok' : ''}">${esc(b)}</span></div>`;
  const villaTag = (s, c) => `<span class="vt">${c?.villa || U.villa} · ${sty(s)[0]}</span>`;
  const cells = (list, pre, val, on) => `<div class="cells">${list.map((m, i) => `<div class="cell ${i < on ? 'on' : ''}" data-cell="${i}"><img src="${img(pre + m[0])}" alt=""><u>✓</u><span>${val(m)}</span></div>`).join('')}</div>`;
  const timer = (cap, v, live) => `<div class="timer">${ICON.clock}<div><small>${cap}</small><b ${live ? `data-timer="${live}"` : ''}>${v}</b></div></div>`;
  const center = (n, cap, inner = '', cls = '') => `<div class="mid ${cls}"><div class="box">${cap ? `<h4>${esc(cap)}</h4>` : ''}${inner}${say}${acts(n)}</div></div>`;
  const mats = (on, c) => cells(c?.mats || U.mats, 'm-', m => m[2], on), stg = on => cells(U.stages, 's-', m => m[1], on);
  const panel = (n, c, k, o) => { const p = U.panel[k];
    return sec(n, c, `${cardHead(p[0], p[1], o.ok)}<div class="pic ${o.cls || ''}"><img src="${img(o.img)}" alt="">${/sketch/.test(o.cls || '') ? `<img class="hf" src="${img(o.img.replace('b5-', 'b5hf-'))}" alt=""><img class="sk" src="${img(o.img.replace('b5-', 'b5sk-'))}" alt="">` : ''}${o.layer ? `<img class="lay" src="${img(o.layer)}" alt="">` : ''}${villaTag(c.s, c)}${o.pct !== undefined ? `<strong data-pct>${o.pct}%</strong>` : ''}${o.right || ''}${o.specs ? `<div class="specs">${U.specs.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}</div>${o.cells}<p class="note">${esc(o.note ?? c.note ?? p[2])}</p>${acts(n)}`, U.coast.coast); };

  // дела
  const dealCard = (k, s) => {
    const [a, b, of, rew] = U.deals.list[k], ok = s.done.includes(k);
    const have = ok ? of : k === 'team' ? s.door.filter(d => d !== 'monica').length : k === 'villa1' ? s.stage : k === 'villas4' ? (s.coast?.built || []).length : 0;
    const pic = k === 'settle' ? `<div class="four">${face('kati')}</div>` : k === 'team' || k === 'villa1' || k === 'villas4' ? `<div class="four">${(k === 'villas4' ? ['andre', 'anna', 'mike'] : ['andre', 'anna', 'mike', 'kati']).map(w => face(w)).join('')}</div>` : `<span class="dv tg"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M21.5 4.2 2.9 11.4c-1.300.5-1.300 1.200-.2 1.500l4.700 1.500 1.800 5.600c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.300-2.200 4.800 3.500c.9.5 1.500.2 1.700-.8l3.100-14.700c.3-1.300-.5-1.900-1.400-1.500zM8.100 14l10.200-6.400c.5-.3.9-.1.6.2l-8.600 7.800-.3 3.500z"/></svg></span>`;
    return `<div class="deal ${ok ? 'ok' : ''}"><div class="dt">${pic}<div><b>${a}</b><span>${b}</span><p><span class="chip ${ok ? 'ok' : ''}">${ok ? U.deals.st1 + ' ✓' : U.deals.st0}</span><em>${have} ${U.deals.of} ${of}</em></p></div></div><div class="bar"><i style="width:${have / of * 100}%"></i></div><div class="rw"><span>${U.deals.reward}</span>${rew ? sum(rew, '+') : `<b class="soon">${U.deals.later}</b>`}</div></div>`;
  };
  const dealsBody = (s, now) => {
    const act = s.task.filter(k => !s.done.includes(k)).length;
    const list = s.task.filter(k => !now || !s.done.includes(k));
    return `<div class="two-tabs"><span class="on">${U.deals.active} · ${act}</span><span>${U.deals.done} · ${s.done.length}</span></div>${list.map(k => dealCard(k, s)).join('') || `<p class="empty">${U.deals.empty}</p>`}`;
  };
  // полка инвентаря: стеклянный шкаф, у нового предмета подсветка «НОВОЕ»
  const status = (k, s) => U.itemStatus[k === 'key' && s.keyon ? 'keyon' : k === 'watch' && s.watchon ? 'watchon' : k];
  const shelf = (s, fresh) => { const S = U.shelf;
    const cell = (k, big) => { const has = s.item.includes(k), nw = k === fresh, [st, cls] = status(k, s);
      return has ? `<button class="sh has ${big ? 'big' : ''} ${nw ? 'nw' : ''}" data-item="${k}">${nw ? `<i class="tag">${S.new}</i>` : ''}<div class="sp2"><img src="${img('it-' + k)}" alt=""></div><b class="nm">${U.items[k][0]}</b><span class="st-${cls}">${st}</span></button>`
        : `<div class="sh ${big ? 'big' : ''}"><div class="sp2"><s></s></div><span></span></div>`; };
    const n = s.item.length, m = s.item.includes('key') ? 6 : 5;
    return `<div class="cab6"><div class="glass"><div class="row3">${['chip', 'wallet', 'watch'].map(k => cell(k)).join('')}</div><div class="row2">${['wine', 'tablet'].map(k => cell(k, 1)).join('')}</div><div class="row1">${s.item.includes('key') ? cell('key', 1) : `<p class="cnt">${S.count.replace('{n}', n).replace('{m}', m)}</p><p class="hint2">${S.hint}</p>`}</div></div>${s.item.includes('key') ? `<p class="cnt">${S.count.replace('{n}', n).replace('{m}', m)}</p>` : ''}</div>`; };
  // карточка предмета: что это, версия, от кого и статус
  const itemCard = (k, s) => { const [model, desc, rows, from, hint] = U.itemInfo[k], C = U.card, [st, cls] = status(k, s);
    return `<div class="icard"><h4>${C.cap}</h4><div class="ipic"><img src="${img('it-' + k)}" alt=""></div><h3>${U.items[k][0]}</h3><em>${model}</em><p>${desc}</p><div class="irows">${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div><span>${C.from}</span><b>${from}</b></div><div><span>${C.status}</span><b class="st-${cls}">${st}</b></div></div><small>${hint}</small>${k === 'watch' && !s.watchon ? `<button class="btn act" data-activate="watch">${U.activate} ›</button>` : k === 'watch' ? `<p class="actd">✓ ${U.activated}</p>` : ''}<button class="btn ${k === 'watch' && !s.watchon ? 'ghost' : ''}" data-uncard>${C.close}</button></div>`; };
  const finBody = s => {
    const F = U.fin, w = (i, t, v) => `<div class="wl"><img src="${img(i)}" alt=""><span>${t}</span>${v}</div>`, r = (t, v) => `<div class="fr"><span>${t}</span>${v}</div>`, u = (n, x) => `<span class="sum"><b>${n}</b><em>${x}</em></span>`;
    return cardHead(F.mine, F.count) + `<div class="wls">${w('oasis', F.oasis, sum(s.oasis))}${w('i-wallet', F.me, sum(s.me))}${w('i-nft', F.nft, u(0, F.nftU))}${w('i-gram', F.team, u(0, 'GRAM'))}</div><h5>${F.today}</h5>${r(F.in, sum(s.me, '+'))}${r(F.out, sum(25000 - s.oasis, '−'))}${r(F.all, sum(s.oasis + s.me))}`;
  };
  // голограмма над часами
  const holoCard = (n, who) => `<div class="hc h-${who}"><small>${U.holo[who]} ·</small>${say}</div>`;
  const brand = `<div class="brand"><small>DREAMWAY</small><b>OASIS 2050</b></div>`;

  const K = {
    boarding: n => { const B = U.board, f = (a, b, x = '') => `<div><small>${a}</small><b class="${x}">${b}</b></div>`;
      return `<div class="low"><div class="ticket"><small>${B.cap}</small><h2>${B.no}</h2><div class="ft"><b>${B.from}</b><i>✈</i><b class="gold">${B.to}</b></div><div class="grid">${f(B.passenger, '<span data-name></span>')}${f(B.status, B.statusV, 'gold')}${f(B.seat, B.seatV)}${f(B.time, B.timeV, 'blue')}</div><div class="code"></div></div><div class="cap">${say}</div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}<small>${B.sub}</small></button></div></div>`; },
    flight: n => { const [h, t, p] = U.flight[n.id];
      return `${n.id === '0.7' ? '<div class="smoke">' + '<i></i>'.repeat(14) + '</div>' : '<div class="clouds"><i></i><i></i><i></i><i></i></div>'}<div class="low">${h ? `<h1>${h}</h1>` : ''}<div class="cap left">${say}</div><div class="trip"><small>${t}</small><div class="bar fly"><i style="width:${p}%"></i></div><div class="ft"><b>${U.board.from}</b><b class="gold">${U.board.to}</b></div></div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    phone: (n, c) => { const P = U.phone, [t, p] = P.trip[n.id];
      const m = c.prev.map(id => id === '0.5' ? `<div class="msg cr">${coin}${P.credit}<b>+25 000 DMC</b></div>` : `<div class="msg"><p>${c.hl(T(id + '.text'))}</p><small>${P.times[id]} ✓✓</small></div>`).join('');
      const last = n.id === '0.5' ? `<div class="msg cr now">${coin}${say}</div>` : `<div class="msg now">${say}<small>${P.times[n.id]} ✓✓</small></div>`;
      return `<div class="clouds slow"><i></i><i></i><i></i></div><div class="ph"><div class="dev"><s class="k1"></s><s class="k2"></s><s class="k3"></s><s class="cam"></s><s class="bar0"></s><div class="pb"><span>${P.times[n.id] || '09:14'}</span><span>${P.net}</span></div><div class="pn">${face('henry')}<div><b>${U.who.henry[0]}</b><span>${P.online}</span></div></div><div class="chat">${m}${last}</div></div><div class="trip"><small>DW-340 · ${t}</small><div class="bar fly"><i style="width:${p}%"></i></div></div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    map: (n, c) => { const top = 282, bot = c.H - 300, M = U.map;
      return `<div class="map t-${n.art}">${n.buttons.map((b, i) => { const [k, name, sub, state] = M.list[i], [d, side, y] = LOC[k], lock = b.to === 'LOCK', Y = top + (y - 304) / 824 * (bot - top);
        return `<button class="loc ${side} c-${k} ${lock ? 'off' : 'open'}" data-b="${i}" style="top:${Y}px"><span class="cd"><svg class="run"><rect pathLength="100"/></svg><i>${svg(d, 2.1)}</i><span><b>${name}</b><em>${sub}</em><small>${state}</small></span><u>${lock ? ICON.lock : '›'}</u></span><span class="ray"></span><span class="dot"></span></button>`; }).join('')}<div class="hint">${say}</div></div>`; },
    teamchat: n => `<div class="tc"><div class="tch">${U.chat}</div>${T(n.id + '.text').split(' // ').map(() => `<div class="tm">${say}</div>`).join('')}</div><div class="foot">${acts(n)}</div>`,
    club: (n, c) => { const t = n.art === 'lift' ? '' : n.buttons[0].do.find(e => e.startsWith('door:')).slice(5), C = U.club;
      const lift = n.art === 'lift' ? `<button class="liftc" data-b="0"><img src="${img('bg-liftfar')}" alt=""><span><small>${C.lift[0]}</small><b>${C.lift[1]}</b></span><i class="go">${esc(T(n.id + '.b0'))} ›</i></button>` : '';
      return `<div class="club ${n.art === 'lift' ? 'wl' : ''}"><h2>${C.title}</h2><p>${C.sub}</p>${lift}<div class="rows">${['monica', 'andre', 'anna', 'mike', 'kati'].map(w => { const on = w === t, kn = c.s.door.includes(w);
        return `<button class="row ${on ? 'on' : kn ? 'kn' : 'no'}" ${on ? 'data-b="0"' : 'data-toast="door"'}>${face(w)}<div><b>${U.who[w][0]}</b><span>${C.roles[w]}</span></div>${on ? `<i class="go">${label(n, 0)}</i>` : `<em>${kn ? C.known + ' ✓' : C.closed}</em>`}</button>`; }).join('')}</div></div>`; },
    cab: (n, c) => `${n.art === '-@villa' ? `<div class="loct">${title(U.coast.coast)}</div>` : ''}<div class="cab"><h4>${U.who[n.who].join(' · ').replace(/^[^·]+/, x => n.who === 'monica' ? 'iМОНИКА ' : x.toUpperCase())}</h4><div class="dlg">${say}</div>${pager(n, c)}${acts(n)}</div>`,
    deals: (n, c) => `<div class="sec">${title(U.tabs.deals)}<div class="card fit">${dealsBody({ ...c.s, task: c.s.task.length ? c.s.task : ['team'] }, 1)}${acts(n, n.buttons.length > 1 ? 'col' : '')}</div><div class="sp"></div>${talk(n, c)}</div>`,
    gift: n => { const [name] = U.items[n.art], tr = n.art === 'coffee' || n.art === 'tea';
      return `<div class="gft ${tr ? 'treat' : ''}" data-item="${n.art}"><div class="gbox"><h4>${tr ? U.treat : n.art === 'key' ? U.giftKey : U.gift}</h4><div class="gpic"><img src="${img('it-' + n.art)}" alt=""></div><h3>${name}</h3>${tr ? '' : `<em>${U.toInv}</em>`}${say}${acts(n)}</div><p class="got"><b>${name}</b><span>${tr ? U.treatGot : U.got}</span></p></div>`; },
    door: n => `<div class="pdoor"><i class="slit"></i><div class="scene-p"><h4>${U.cap[n.id]}</h4>${say}${acts(n)}</div></div>`,
    shelf: (n, c) => `<div class="sec solo shelfv">${title(U.shelf.cap)}${shelf(c.s, n.art)}<div class="dlg sm">${say}</div>${acts(n)}</div>`,
    floors: () => `<div class="flr"><div class="tab0"><i class="arw"></i><b data-floor>1</b><span>${U.floors[0]}</span></div><h4>${U.floors[1]}</h4><p>${U.floors[2]}</p><s class="gap l"></s><s class="gap r"></s></div>`,
    reward: (n, c) => { const [a, b] = U.reward[n.id], d = n.buttons[0].do.find(e => e.startsWith('me+')).slice(3);
      const top = n.art === 'team' ? `<h3>${b}</h3><div class="fcs">${['andre', 'anna', 'mike', 'kati'].map(w => face(w)).join('')}</div>` : n.art === 'villa' ? `<img class="bigc" src="${img('coin')}" alt=""><h3>${b}</h3>` : `<h3>${b}</h3><span class="dv tg big2"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M21.5 4.2 2.9 11.4c-1.300.5-1.300 1.200-.2 1.500l4.700 1.500 1.800 5.600c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.300-2.200 4.800 3.500c.9.5 1.500.2 1.700-.8l3.100-14.700c.3-1.300-.5-1.900-1.400-1.500z"/></svg></span>`;
      return center(n, a, top, 'rew').replace('<div class="acts">', `<div class="rwd"><span>${U.reward.cap}</span>${sum(d, '+')}</div><div class="acts">`); },
    note: n => { const x = U.note[n.id];
      return center(n, x[0], `<div class="npic ${n.art === 'watch' ? 'it' : ''}"><img src="${img(n.art === 'watch' ? 'it-watch' : n.art)}" alt=""></div>${x[1] ? `<h3>${x[1]}</h3>` : ''}${x[2] ? `<em class="to">${x[2]}</em>` : ''}`, 'note'); },
    lift: n => n.art === 'liftfar'
      ? `<div class="lft"><button class="scan" data-b="0"><i></i><b class="ring"></b>${ICON.finger}<span>${esc(label(n, 0))}</span><em class="lift-hint">${U.lift2}</em></button><div class="scene-p"><h4>${U.cap[n.id]}</h4>${say}</div></div>`
      : '<div class="lft open"><div class="doors"><i></i><i></i></div><div class="glow"></div></div>',
    girl: () => '<div class="girl"></div>',
    holo: (n, c) => { const [bgk, npc] = n.art.split(':');
      return `<div class="holo2 ${bgk === 'wristam' ? 'nowr' : ''}">${bgk === 'wristam' ? '' : `${watch('wrist')}`}${holoCard(n, n.who)}<div class="hacts">${acts(n)}</div></div>`; },
    endcard: n => { const [d, s] = U.endcard[n.id];
      return `<div class="endc">${brand}<h1>${d}</h1><h2>${s}</h2><i class="ln"></i>${say}<div class="eacts">${btn(n, 1, 'pill')}<button class="later" data-b="0">${esc(T(n.id + '.b0'))}</button></div></div>`; },
    dawn: n => { const D = U.dawn;
      return `<div class="dawn">${brand}<b class="clk">${D.t[0]}</b><div class="dtx"><h1>${D.day}</h1><h2>${D.sub}</h2>${say}</div><div class="acts"><button class="btn pill" data-b="0">${label(n, 0)}</button></div></div>`; },
    push: n => { const P = U.push;
      return `<div class="lock"><b class="lbig">${P.big}</b><span class="dsub">${P.sub}</span><button class="nt" data-b="0"><i>${svg('M21 4 3 11l6 2 2 6 3-4 4 3z', 2)}</i><div><small><span>${P.app}</span><span>${P.now}</span></small><b>${P.from}</b>${say}</div></button><p class="lh">${P.hint}</p><s class="homebar"></s></div>`; },
    styles: (n, c) => { const i = STYLES.indexOf(c.s.style), x = U.styles;
      return `<div class="sec stl"><div class="card"><div class="car" data-swipe><div class="trk" style="transform:translateX(${-i * 780}px)">${STYLES.map((k, j) => `<button class="sty ${j === i ? 'on' : ''}" data-open="${j}"><img src="${img('render-' + k)}" alt=""><span class="vt">${j + 1} / 5</span></button>`).join('')}</div><button class="ar l" data-style="-1">‹</button><button class="ar r" data-style="1">›</button><div class="cov"><div class="sinf"><b>${x[c.s.style][0]}</b><em>${x[c.s.style][1]}</em><span>${x[c.s.style][2]}</span></div><div class="dots">${STYLES.map((k, j) => `<button data-style="=${j}" class="${j === i ? 'on' : ''}"><img src="${img('render-' + k)}" alt=""></button>`).join('')}</div></div></div>${acts(n)}</div><div class="talk">${face('andre')}<div class="say"></div></div><div class="pager"><button class="pg" data-rep="-1">‹</button><span class="rp">1 / 3</span><button class="pg" data-rep="1">›</button></div><div class="fullst" hidden></div></div>`; },
    stylepick: (n, c) => { const x = sty(c.s); return sec(n, c, `<div class="pic tall"><img src="${img('render-' + c.s.style)}" alt=""><div class="inf"><b>${x[0]}</b><em>${x[1]}</em><span>${x[6]}</span></div></div>${acts(n)}`); },
    launch: (n, c) => panel(n, c, 'launch', { img: projPic(c.s.style), cls: 'sketch', cells: mats(0, c) }),
    projectwork: (n, c) => panel(n, c, 'work', { img: projPic(c.s.style), cls: 'sketch live', pct: 0, right: timer(U.left, '01:00', 1), cells: mats(0, c), note: U.work[0][2] }),
    projectready: (n, c) => panel(n, c, n.art, { ok: n.art !== 'approve', img: projPic(c.s.style), specs: n.art === 'ready', cells: mats(5, c) }),
    slots: (n, c) => { const p = U.panel[n.art], ok = n.art !== 'wait';
      return sec(n, c, `${cardHead(p[0], p[1])}<div class="sl on"><img src="${img(projPic(c.s.style))}" alt=""><div><b>${sty(c.s)[0]}</b><span>${n.art === 'priced' ? U.slotPrice : U.slotMeta}</span></div><span class="chip ${ok ? 'ok' : ''}">${p[2]}</span></div>${Array(4).fill(`<div class="sl"><u>+</u><div><b>${U.slotFree}</b><span>${p[3]}</span></div></div>`).join('')}${acts(n)}`); },
    estimating: (n, c) => panel(n, c, 'est', { img: projPic(c.s.style), pct: 0, right: timer(U.left, '00:30', 1), cells: cells(c.mats || U.mats, 'm-', m => m[1].replace('Эко-п', 'П'), 0) }),
    estimate: (n, c) => { const E = U.est; return sec(n, c, `<div class="ch"><h5>${c.cap || E.cap}</h5><span class="chip ok">${E.st}</span></div><div class="ev"><img src="${img(projPic(c.s.style))}" alt=""><div><b>${c.villa || U.villa}</b><em>${sty(c.s)[0]}</em><span>${c.units || E.units}</span></div></div>${(c.mats || U.mats).map(m => `<div class="er"><img src="${img('m-' + m[0])}" alt=""><b>${m[1]}</b><span>${m[2]} × ${m[3]}</span><b>${num(m[2] * m[3])}</b></div>`).join('')}<div class="et"><b>${E.total}</b>${sum(c.cost ?? COST)}</div><div class="eo"><span>${E.rest}</span>${sum(c.s.oasis - (c.cost ?? COST))}</div>${acts(n)}`); },
    sent: (n, c) => sec(n, c, `<div class="snt"><u>✓</u><h3>${U.sent}</h3><em>${U.villa} · ${sty(c.s)[0]}</em><div class="way"><div>${face('anna')}<b>${U.who.anna[0]}</b></div><i>›››</i><div class="ms">${U.mats.map(m => `<img src="${img('m-' + m[0])}" alt="">`).join('')}</div><i>›››</i><div>${face('mike')}<b>${U.who.mike[0]}</b></div></div></div>${acts(n)}`),
    buildstart: (n, c) => panel(n, c, 'start', { ok: 1, img: projPic(c.s.style), right: timer(U.takes, U.takesV), cells: mats(5) }),
    building: (n, c) => panel(n, c, 'build', { img: stagePic(c.s.style, 0), layer: stagePic(c.s.style, 1), cls: 'live', pct: 0, right: timer(U.left, '15:00', 1), cells: stg(0), note: U.panel.build[2].replace('{i}', 1).replace('{stage}', U.stages[0][1]) }),
    tour: (n, c) => `<div class="tour"><div class="tpic">${[0, 1, 2, 3].map(i => `<img class="${i ? '' : 'on'}" src="${img(tourPic(c.s.style, i))}" alt="">`).join('')}<span class="vt tn">1 / 4</span><button class="ar l" data-tour="-1">‹</button><button class="ar r" data-tour="1">›</button></div><div class="scene-p"><h4 class="tcap">${U.tour.cap[0]}</h4>${say}${acts(n)}</div></div>`,
    key: (n, c) => { const [a, b] = U.key[n.art];
      return `<div class="vnight ${n.art}"><div class="vpic"><img src="${img('b5-' + c.s.style)}" alt=""></div><div class="kbox"><h4>${a}</h4><div class="kring"><img src="${img('it-key')}" alt=""></div><h3>${U.items.key[0]}</h3><em>${b}</em>${say}${acts(n)}</div></div>`; },
    villa: (n, c) => `<div class="vnight ${n.art}"><div class="vpic"><img src="${img('night-' + c.s.style)}" alt=""><img class="lit" src="${img('nightlit-' + c.s.style)}" alt=""></div>${c.quiet && !U.cap[n.id] ? '' : `<div class="scene-p mid2">${U.cap[n.id] ? `<h4>${U.cap[n.id]}</h4>` : ''}${c.quiet ? '' : say}</div>`}${acts(n)}</div>`,
    // «Золотой берег»: карта берега и листалка пяти участков (Майк говорит с дрона)
    plots: (n, c) => { const P = U.plots, talk2 = `<div class="talk2">${face('mike', 'plots')}<div><h4>${P.cap}</h4>${say}</div></div>`;
      if (n.art === 'map') return `<div class="plt map"><div class="loct">${title(U.coast.coast)}</div><div class="mcard"><img src="${img('mapcard')}" alt=""><i class="pin"></i><span class="pchip">${P.list[2][1]}</span></div>${talk2}${acts(n)}</div>`;
      return `<div class="plt sw"><div class="trk" data-swipe style="transform:translateX(-1560px)">${[1, 2, 3, 4, 5].map(i => `<img src="${img('bg-plot' + i)}" alt="">`).join('')}</div><div class="loct">${title(U.coast.coast)}</div><span class="pchip" data-pchip>${P.list[2][1]}</span><button class="swb l" data-plot="-1" aria-label="‹"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg></button><button class="swb r" data-plot="1" aria-label="›"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>${talk2}<div class="acts"><button class="btn" data-b="0">${esc(label(n, 0))}</button><button class="btn alt" data-plot="home" hidden>${P.home} ›</button></div></div>`; },
    site: (n, c) => { const i = +n.art, S = U.site, p0 = S.pct[Math.max(0, i - 1)];
      return `<div class="ste s${i}"><div class="loct">${title(U.coast.coast)}</div><span class="pchip">${S.chip}</span>${i <= 1 ? `<i class="scanl"></i><img class="drn d1" src="${img('drone')}" alt=""><img class="drn d2" src="${img('drone')}" alt="">` : ''}<div class="talk2">${face('mike', 'site')}<div><h4>${S.cap[i]}</h4><div class="pbar"><s><i style="--p0:${p0}%;--p:${S.pct[i]}%"></i></s><b>${S.pct[i]}%</b></div>${say}</div></div>${acts(n)}</div>`; },
    reply: (n, c) => { const R = U.reply, a = n.art;
      return `<div class="rpl"><div class="loct">${title(U.coast.coast)}</div>${a === 't4' ? `<div class="rcard"><img src="${img('b5-' + c.s.style)}" alt=""></div>` : ''}<div class="rbox"><h4>${R.caps[a]}</h4><small>${R.you}</small><button class="btn ans" data-b="0">${esc(T(n.id + '.b0'))}</button><button class="btn" data-b="1">${esc(T(n.id + '.b1'))} ›</button></div></div>`; },
    scene: (n, c) => { const play = /^d5\.26/.test(n.id);
      return `<div class="scn s-${n.art} ${play ? 'play' : ''}">${live[n.art] ? live[n.art](play) : ''}${play ? `<div class="np"><span class="eq"><i></i><i></i><i></i><i></i></span><div><b>♪ ${U.nowplay[0]}</b><small class="trk">${U.tracks[c.s.trk || 0]}</small></div><button class="nx" data-next aria-label="${U.nextTrack}">⏭</button></div>` : ''}<div class="scene-p ${U.cap[n.id] ? '' : 'nocap'} ${c.quiet ? 'notext' : ''}">${U.cap[n.id] ? `<h4>${U.cap[n.id]}</h4>` : ''}${c.quiet ? '' : say}${acts(n)}</div></div>`; },
  };

  // живые слои вечерних сцен: блики на воде, покачивание бокала, свет в бокале, пар над чашкой
  const dots = (n, x0, x1, y0, y1, seed) => { let r = seed, o = ''; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) o += `<i style="left:${(x0 + rnd() * (x1 - x0)).toFixed(1)}%;top:${(y0 + rnd() * (y1 - y0)).toFixed(1)}%;animation-delay:${(rnd() * 3).toFixed(2)}s;animation-duration:${(1.6 + rnd() * 2.2).toFixed(2)}s;--s:${(.6 + rnd() * .9).toFixed(2)}"></i>`; return o; };
  const live = {
    // во время музыки рука с бокалом (чашкой) — отдельный слой: покачивается и время от времени уходит вниз, «глоток», и возвращается
    glasswine: p => `<div class="lv"><div class="sea"></div><div class="spk">${dots(26, 49, 66, 25, 37, 7)}${dots(14, 4, 68, 26, 36, 3)}</div>${p ? `<div class="sip"><div class="gl hd"><img src="${img('glasswine-hand')}" alt=""><i class="glint"></i><i class="surf"></i></div></div>` : '<div class="gl"><i class="glint"></i><i class="surf"></i></div>'}</div>`,
    cuptea: p => `<div class="lv"><div class="sea"></div><div class="spk">${dots(24, 44, 57, 29, 38, 5)}${dots(14, 2, 78, 29, 37, 11)}</div>${p ? `<div class="sip"><div class="gl hd"><img src="${img('cuptea-hand')}" alt=""><div class="steam"><i></i><i></i><i></i><i></i><i></i></div></div></div>` : '<div class="gl"></div><div class="steam"><i></i><i></i><i></i><i></i><i></i></div>'}</div>`,
    robotwine: () => `<div class="lv"><div class="spk">${dots(16, 80, 95, 45, 52, 9)}</div><i class="pour"></i></div>`,
    robottea: () => `<div class="lv"><div class="spk">${dots(16, 78, 95, 36, 49, 4)}</div><div class="steam small"><i></i><i></i><i></i></div></div>`,
    nightbed: () => `<div class="lv"><div class="spk">${dots(22, 70, 88, 43, 58, 2)}</div></div>`,
  };
  // плашка над персонажем
  const board = (n, c) => {
    const a = n.art?.split('@')[0];
    if (n.kind !== 'cab' || !a || a === '-') return null;
    if (a === 'notice') { const x = U.notice[n.id]; return { key: n.id, html: `<div class="ntc"><img src="${img('holo-mini')}" alt=""><div><small>${x[0]}</small><b>${x[1]}</b><span>${x[2]}</span></div></div>` }; }
    if (a === 'watch') return { key: a, html: `<div class="wtc"><img src="${img('it-watch')}" alt=""></div>` };
    if (a === 'rew') return { key: a, html: `<div class="rsb"><img src="${img('oasis')}" alt=""><div><small>${U.rew74[0]}</small><b>${U.rew74[1]}</b>${sum(500, '+')}</div></div>` };
    if (a === 'villa') return { key: a, tap: 1, html: `<button class="vtap" data-b="0"><img src="${img('b5-' + c.s.style)}" alt=""><span>${U.tour.tap}</span></button>` };
    return { key: a, html: `<img src="${img(a)}" alt="">` };
  };
  const SC = { 3: 'andre', 4: 'anna', 5: 'mike', 6: 'kati', 7: 'monica' };
  const bg = (n, s) => { const k0 = bg0(n, s); return k0 === 'villa' ? villaBg(s.style) : k0; };
  const bg0 = (n, s) => {
    const k = n.kind, a = n.art || '';
    if (['boarding', 'flight', 'phone', 'lift', 'endcard', 'dawn'].includes(k)) return a;
    if (k === 'girl') return 'girl1';
    if (k === 'holo') return a.split(':')[0];
    if (k === 'scene') return /^d5\.26/.test(n.id) ? a + '-e' : a;
    if (k === 'note' && a.startsWith('d-barge')) return 'barge';
    if (k === 'note' && a.startsWith('d-')) return 'plotblur';
    if (k === 'plots') return a === 'map' ? 'plotblur' : 'none';
    if (k === 'site') return sitePic(s.style, +a);
    if (k === 'reply') return { loc: 'loc-' + s.style, t1: sitePic(s.style, 6), t2: 't2-' + s.style, t3: 't3-' + s.style, t4: 'loc-' + s.style }[a];
    if (k === 'map') return 'map';
    if (['club', 'teamchat'].includes(k)) return 'club';
    if (k === 'push') return 'pent';
    if (k === 'villa') return 'locnight-' + s.style;
    if (k === 'key') return 'dusk-' + s.style;
    if (k === 'door') return 'pdoor';
    if (k === 'cab' && a.includes('@')) return a.split('@')[1];
    if (k === 'gift' || k === 'shelf') return n.scene === 25 ? 'villa' : SC[n.scene] || 'monica';
    if (k === 'reward') return n.scene === 25 ? 'villa' : n.scene === 7 ? 'monica' : 'club';
    if (k === 'floors') return 'none';
    if (k === 'note') return 'monica';
    if (k === 'deals') return 'monica';
    return ['andre', 'anna', 'mike', 'kati', 'monica'].includes(n.who) ? n.who : 'monica';
  };
  const bar = n => {
    const k = { styles: 'project', stylepick: 'project', launch: 'project', projectwork: 'project', projectready: 'project', slots: n.art === 'mats' ? 'build' : 'buy', estimating: 'buy', estimate: 'buy', sent: 'buy', buildstart: 'build', building: 'build' }[n.kind];
    if (k) return '';   // по макету: на экранах Андре, Анны и Майка без нижних вкладок «Проект / Закуп / Стройка»
    if (n.kind === 'map') return 'menu';
    if (n.scene < 1 || ['club', 'teamchat', 'push', 'endcard', 'dawn', 'girl', 'lift', 'floors', 'door', 'tour', 'plots', 'site', 'reply'].includes(n.kind) || n.kind === 'holo' && n.art.startsWith('girl')) return '';
    return null; // обычные вкладки
  };
  const pages = { deals: s => [U.tabs.deals, dealsBody(s)], inventory: s => [U.shelf.cap, shelf(s)], finance: s => [U.fin.title, finBody(s)] };
  const page = (k, s) => { const [t, h] = pages[k](s); return `<div class="sec solo"><button class="bk" data-close>‹ ${U.back}</button>${title(t)}<div class="card scr ${k}">${h}</div></div>`; };
  const fullStyle = k => { const x = U.styles[k]; return `<div class="fs"><div class="pic"><img src="${img('render-' + k)}" alt=""><div class="cov"><b>${x[0]}</b><em>${x[1]}</em></div></div><p>${x[3]}</p><ul>${x[4].map(t => `<li>◆ ${t}</li>`).join('')}</ul><button class="btn" data-pickst="${k}">${U.pickThis}</button><button class="btn alt" data-closest>${U.toStyles}</button></div>`; };
  return { body: (n, c) => K[n.kind](n, c), cells, board, bg, bar, page, shelf, fullStyle, itemCard };
}
