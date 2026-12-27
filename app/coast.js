// «Золотой берег»: резиденция игрока, соседние участки, паспорт объекта и магазин предметов
// Карта собирается из слоёв: чистая земля + вилла с дорожками на своём участке + купленные предметы на своих местах.
export function initCoast(A) {
  // A: { stage, U, ver, img, num, get st, set(st), save, toast, haptic, user, onOpen, onClose }
  const C = A.U.coast, $ = s => root.querySelector(s), num = A.num, img = A.img;
  const pic = k => `assets/coast/${k}.webp?v=${A.ver}`;
  let D = null, root = null, nav = [], plotAt = 2, cartView = 3, timer = 0, dlv = null;
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const S = () => A.st.coast || { owned: [], cart: [], orders: 0 };
  const setC = c => { A.set({ ...A.st, coast: { ...S(), ...c } }); A.save(); };
  const it = id => D.items.find(r => r.id === id);
  const owned = id => S().owned.includes(id);
  const inCart = id => S().cart.includes(id);
  const grpOwner = g => S().owned.map(it).find(r => r && r.grp === g);
  const STAR = s => `<svg class="star" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 18l-6.4 3.4 1.4-7.1-5.3-5 7.2-.9z" fill="#ffcc33"/></svg>`;
  const price = (r, cls = '') => r.cur === 'S' ? `<span class="co-pr cs ${cls}">${STAR(34)}<b>${num(r.p)}</b><em>Stars</em></span>` : `<span class="co-pr ${cls}"><img src="${img('coin')}" alt=""><b>${num(r.p)}</b><em>DMC</em></span>`;
  const priceS = (v, stars) => stars ? `<span class="co-pr cs">${STAR(34)}<b>${num(v)}</b><em>Stars</em></span>` : `<span class="co-pr"><img src="${img('coin')}" alt=""><b>${num(v)}</b><em>DMC</em></span>`;
  const built = s => s === 'lagoon' ? (A.st.stage >= 4) : (A.st.coast?.built || []).includes(s);
  const fill = () => Math.round(new Set(S().owned.map(i => it(i)?.grp)).size / D.slots * 100);
  const assets = () => D.villaCost + S().owned.map(it).filter(r => r && r.cur === 'D').reduce((a, r) => a + r.p, 0);
  const reqOk = r => !r.req || S().owned.some(i => it(i)?.grp === r.req || i === r.req);
  const reqName = r => it(r.req === 'pier' ? 'pier' : r.req)?.t || '';
  const state = r => owned(r.id) ? 'ok' : inCart(r.id) ? 'in' : !reqOk(r) && !S().cart.some(i => it(i)?.grp === r.req) ? 'lock' : 'buy';

  async function load() { if (!D) D = await fetch('data/coast.json?v=' + A.ver).then(r => r.json()); }
  async function open(view) {
    await load(); if (!root) { root = document.createElement('div'); root.id = 'coast'; A.stage.append(root); root.addEventListener('click', click); swipe(); }
    nav = [view || { v: 'home' }]; plotAt = 2; root.className = 'on'; A.onOpen?.(); render();
  }
  function close() { clearInterval(timer); root.className = ''; root.innerHTML = ''; nav = []; A.onClose?.(); }
  const isOpen = () => !!root && root.classList.contains('on');
  function go(v) { nav.push(v); render(); A.haptic('tap'); }
  function back() { if (dlv) return; if (nav.length > 1) { nav.pop(); render(); } else close(); return true; }

  // ---------- карта ----------
  function mapHTML(list, hi, o) {   // o: мини-карта {w, y0} — окно шириной в участок, сверху y0
    const p = o && o.w ? D.plots[2] : D.plots[plotAt], H = A.stage.offsetHeight, z = o?.zoom || 1, k = o && o.w ? o.w / 2160 : H / D.H * z;
    let tx = (o && o.w ? o.w / 2 : 390) - p.cx * k, ty = o && o.w ? -o.y0 * k : 0;
    if (o?.f) { tx = 390 - o.f.x * k; ty = Math.min(0, Math.max(H - D.H * k, H * .5 - o.f.y * k)); }
    const tiles = D.tiles.map(([x, w], i) => `<img src="${pic('base' + i)}" style="left:${x}px;top:0;width:${w + 1}px;height:${D.H}px" alt="">`).join('');
    const vil = D.plots.filter(q => built(q.style)).map(q => { const v = D.villas[q.style]; return `<img class="vl" src="${pic('villa-' + q.style)}" style="left:${v.x}px;top:${v.y}px;width:${v.w}px;height:${v.h}px" alt="">`; }).join('');
    const its = list.map(r => `<img class="itl${hi === r.id ? ' hi' : ''}" data-it="${r.id}" src="${pic('it-' + r.id)}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;z-index:${10 + r.z}" alt="">`).join('');
    return `<div class="co-map${o && o.w ? " mini" : ""}"><div class="co-world" style="width:${D.W}px;height:${D.H}px;transform:translate(${Math.round(tx)}px,${Math.round(ty)}px) scale(${k})">${tiles}${vil}${its}</div></div>`;
  }
  const mine = () => S().owned.map(it).filter(Boolean).filter(r => !dlv || !dlv.left.includes(r.id));
  const fullList = () => { const g = {}; D.items.forEach(r => g[r.grp] = r); return Object.values(g); };
  function pan() { const w = $('.co-world'); if (!w) return; const k = A.stage.offsetHeight / D.H; w.style.transform = `translateX(${Math.round(390 - D.plots[plotAt].cx * k)}px) scale(${k})`; }
  const top = (loc) => `<div class="co-top"><div class="co-pl"><img src="${A.user().photo}" alt=""><div><small>${C.role}</small><b>@${esc(A.user().name)}</b></div></div>${loc ? `<div class="co-loc">◆  ${loc}  ◆</div>` : ''}</div>`;
  const head = t => `<div class="co-head"><h2>${t}</h2></div>`;
  const acc = () => `<div class="co-acc"><img src="${img('i-wallet')}" alt=""><b>${num(A.st.me)}</b><img class="coin" src="${img('coin')}" alt=""><em>DMC</em></div>`;
  const cartBtn = () => `<button class="co-btn" data-go="cart">${C.cart}<q>${S().cart.length}</q></button>`;

  // ---------- экраны ----------
  const V = {
    home() {   // участок игрока и соседи
      const p = D.plots[plotAt], me = p.style === 'lagoon', b = built(p.style), name = C.styles[p.style];
      const loc = b ? `${name} · ${C.plot} №${p.n}` : `${C.plot} №${p.n} · ${C.free}`;
      const arrows = `<button class="co-sw l" data-plot="-1" ${plotAt === 0 ? 'disabled' : ''}>‹</button><button class="co-sw r" data-plot="1" ${plotAt === 4 ? 'disabled' : ''}>›</button>`;
      let bar;
      if (me && b) bar = `<div class="co-bar">${acc()}<button class="co-btn alt" data-go="pass">${C.passport}</button><button class="co-btn" data-go="shop">${C.shop}</button></div>`;
      else if (!b) bar = `<div class="co-bar"><div class="co-free"><b>${C.plot} №${p.n} · ${C.free}</b><span>${C.side[plotAt]}</span></div><button class="co-btn" data-toast="build">${C.build} ›</button></div>`;
      else bar = `<div class="co-bar"><div class="co-free"><b>${name}</b><span>${C.soonNb}</span></div></div>`;
      const spot = !b ? `<div class="co-spot"><i>+</i><span>${C.willStand}<br>«${name}»</span></div>` : '';
      return mapHTML(me ? mine() : mine()) + top(loc) + arrows + spot + bar;
    },
    pass() {
      const f = fill();
      const rows = [[C.owner, `<span class="own"><img src="${A.user().photo}" alt="">@${esc(A.user().name)}</span>`], [C.status, C.role1], [C.biz, '0'], [C.assets, priceS(assets())], [C.fill, `<span class="fl"><s><i style="width:${f}%"></i></s><b>${f}%</b></span>`], [C.rating, `<b class="g">${C.rank}</b>`]];
      return `<div class="co-page">${head(C.passTitle)}<div class="co-pimg">${mapHTML(mine(), null, { w: 732, y0: 1480 })}</div><div class="co-ph"><b>${C.styles.lagoon}</b><span class="day">${C.day}</span><small>${C.villa1}</small></div><div class="co-tbl">${rows.map(([k, v]) => `<div><span>${k}</span>${v}</div>`).join('')}</div></div><div class="co-bar">${acc()}<button class="co-btn" data-go="shop">${C.shop}</button></div>`;
    },
    shop() {
      const q = nav[nav.length - 1].q || '';
      const ql = q.trim().toLowerCase(), res = ql ? D.items.filter(r => r.t.toLowerCase().split(/[\s«»"-]+/).some(w => w.startsWith(ql)) || r.t.toLowerCase().startsWith(ql)) : null;
      const cats = C.cats.map((n, i) => { const r = D.items.find(x => x.cat === i); return `<button class="co-cat ${r ? '' : 'off'}" ${r ? `data-cat="${i}"` : 'data-toast="soon"'}><span class="im">${r ? `<img src="${pic('card-' + (C.catPic[i] || r.id))}" alt="">` : ''}</span><b>${n}</b></button>`; }).join('');
      const hits = C.hits.map(it).filter(Boolean), ex = D.items.filter(r => r.cur === 'S');
      const feed = (list, cls) => `<div class="co-feed ${cls || ''}">${list.map(r => card(r, 'feed')).join('')}</div>`;
      const body = res ? `<div class="co-sub">${C.found}: ${res.length}</div><div class="co-grid g2">${res.map(r => card(r, 2)).join('')}</div>` :
        `<div class="co-cats">${cats}</div><button class="co-hero" data-go="future">${mapHTML(fullList(), null, { w: 732, y0: 1300 })}<div class="co-htx"><b>${C.heroT}</b><span>${C.heroS}</span><i class="co-btn">${C.look} ›</i></div></button>
        <div class="co-h3"><b>${C.hitsT}</b></div>${feed(hits)}<div class="co-h3 ex">${STAR(40)}<b>${C.exT}</b></div>${feed(ex, 'ex')}`;
      return `<div class="co-page scroll">${head(C.shop)}<div class="co-search"><input type="search" placeholder="${C.search}" value="${esc(q)}" data-search></div>${body}<div class="pad"></div></div><div class="co-bar">${acc()}${cartBtn()}</div>`;
    },
    cat() {
      const v = nav[nav.length - 1], f = v.f || 'all';
      let list = D.items.filter(r => r.cat === v.cat); const total = list.length, got = list.filter(r => owned(r.id)).length;
      if (f === 'dmc') list = list.filter(r => r.cur === 'D'); if (f === 'ex') list = list.filter(r => r.cur === 'S');
      const tabs = C.cats.map((n, i) => D.items.some(r => r.cat === i) ? `<button class="co-tab ${i === v.cat ? 'on' : ''}" data-cat="${i}" data-rep="1">${n}</button>` : '').join('');
      const fl = [['all', C.fAll], ['dmc', C.fDmc], ['ex', C.fEx]].map(([k, n]) => `<button class="co-f ${k === f ? 'on' : ''} ${k === 'ex' ? 'gx' : ''}" data-f="${k}">${n}</button>`).join('');
      const vt = [2, 3].map(n => `<button class="co-vt ${n === cartView ? 'on' : ''}" data-vt="${n}"><i class="g${n}"></i></button>`).join('');
      return `<div class="co-page scroll">${head(C.cats[v.cat])}<div class="co-tabs">${tabs}</div><div class="co-fl">${fl}<span class="co-sp"></span>${vt}</div><div class="co-sub">${C.installed} ${got} ${C.of} ${total}</div><div class="co-grid g${cartView}">${list.map(r => card(r, cartView)).join('')}</div><div class="pad"></div></div><div class="co-bar">${acc()}${cartBtn()}</div>`;
    },
    item() {
      const r = it(nav[nav.length - 1].id), s = state(r), ex = r.cur === 'S', rep = grpOwner(r.grp);
      const tiles = [[C.zone, r.zone], [C.slot, `${r.slot} ${C.of} ${D.slots}`], [C.fill, '+' + Math.max(1, Math.round(100 / D.slots)) + '%'], [C.need, r.req ? reqName(r) : C.none]];
      const props = r.props.map(([a, b]) => `<span>${a}: <b>${b}</b></span>`).join('');
      const act = s === 'ok' ? `<button class="co-btn ok" disabled>${C.isOk} ✓</button>` : s === 'in' ? `<button class="co-btn alt" data-go="cart">${C.inCart} ✓</button>` : s === 'lock' ? `<button class="co-btn alt" data-need="${r.req}">${C.first}: ${reqName(r)}</button>` : `<button class="co-btn ${ex ? 'gx' : ''}" data-add="${r.id}">${C.toCart}</button>`;
      return `<div class="co-page scroll">${head(C.cats[r.cat])}<div class="co-big ${ex ? 'ex' : ''}"><img src="${pic('card-' + r.id)}" alt="">${ex ? `<span class="co-badge g">${C.exB}</span>` : ''}<button class="co-btn alt try" data-go="try" data-id="${r.id}">${C.tryOn}</button></div>
        <div class="co-it"><h3>${r.t}</h3><small>${C.cats[r.cat]} · ${C.styleOf}</small>${price(r, 'cbig')}<div class="co-tiles">${tiles.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
        ${rep && rep.id !== r.id ? `<p class="co-note">${C.replaces}: ${rep.t}</p>` : ''}<p class="co-desc">${r.desc}</p><div class="co-props">${props}</div></div><div class="pad"></div></div>
        <div class="co-bar">${price(r, 'cbr')}${act}</div>`;
    },
    try() {   // примерка: предмет на своём месте, без дрона
      const r = it(nav[nav.length - 1].id), list = mine().filter(x => x.grp !== r.grp).concat([r]);
      return mapHTML(list, r.id, { zoom: 1.9, f: { x: r.x + r.w / 2, y: r.y + r.h / 2 } }) + top(`${C.tryT}`) + `<div class="co-tag">${r.t} · ${r.zone}</div><div class="co-bar"><button class="co-btn alt" data-back>${C.backItem}</button>${state(r) === 'buy' ? `<button class="co-btn ${r.cur === 'S' ? 'gx' : ''}" data-add="${r.id}">${C.toCart}</button>` : ''}</div>`;
    },
    future() {
      const fut = nav[nav.length - 1].now ? mine() : fullList();
      return mapHTML(fut) + top(`${C.styles.lagoon} · ${C.plot} №1`) + `<div class="co-tag">${C.futT}</div><div class="co-bar three"><button class="co-btn" data-now="1">${C.now}</button><button class="co-btn blk" data-now="0">${C.future}</button><button class="co-btn" data-go="shop" data-rep="1">${C.toShop}</button></div>`;
    },
    cart() {
      const list = S().cart.map(it).filter(Boolean), dm = list.filter(r => r.cur === 'D'), sx = list.filter(r => r.cur === 'S');
      const sd = dm.reduce((a, r) => a + r.p, 0), ss = sx.reduce((a, r) => a + r.p, 0), lack = sd - A.st.me;
      const row = r => `<div class="co-row ${r.cur === 'S' ? 'ex' : ''}"><img src="${pic('card-' + r.id)}" alt=""><div><b>${r.t}</b><span>${r.zone} · ${C.slot.toLowerCase()} ${r.slot}</span>${price(r)}</div><button class="co-x" data-del="${r.id}">✕</button></div>`;
      const body = !list.length ? `<div class="co-empty">${C.cartEmpty}</div>` :
        `<div class="co-adr"><b>${C.adr}</b><span>${C.adrS}</span></div>${dm.length ? `<div class="co-sub g">${C.forDmc}</div>${dm.map(row).join('')}` : ''}${sx.length ? `<div class="co-sub gx">${STAR(30)} ${C.forStars}</div>${sx.map(row).join('')}` : ''}
         <div class="co-sum">${dm.length ? `<div><span>${C.goodsDmc} (${dm.length})</span>${priceS(sd)}</div>` : ''}<div><span>${C.delivery}</span><b class="gr">${C.freeD}</b></div>${sx.length ? `<div><span>${C.goodsStars} (${sx.length})</span>${priceS(ss, 1)}</div>` : ''}<div class="tot"><span>${C.total}</span>${dm.length ? priceS(sd) : priceS(ss, 1)}</div></div>
         ${dm.length ? `<div class="co-sub">${C.left}: ${num(A.st.me)} → ${num(Math.max(0, A.st.me - sd))} DMC</div>` : ''}`;
      const btn = !list.length ? `<button class="co-btn" data-go="shop" data-rep="1">${C.toShop}</button>` : lack > 0 ? `<button class="co-btn off" data-toast="money">${C.lack} ${num(lack)} DMC</button>` : `<button class="co-btn" data-go="checkout">${C.order} ›</button>`;
      return `<div class="co-page scroll">${head(C.cart)}${body}<div class="pad"></div></div><div class="co-bar">${btn}</div>`;
    },
    checkout() {
      const list = S().cart.map(it).filter(Boolean), sd = list.filter(r => r.cur === 'D').reduce((a, r) => a + r.p, 0), ss = list.filter(r => r.cur === 'S').reduce((a, r) => a + r.p, 0), n = String(142 + S().orders).padStart(4, '0');
      return `<div class="co-page scroll">${head(C.checkout)}<div class="co-adr"><b>${C.orderN} №${n}</b><span>${list.length} ${C.pcs} · ${C.oneDel}</span></div>
        <div class="co-h3"><b>${C.where}</b></div>${list.map(r => `<div class="co-place ${r.cur === 'S' ? 'ex' : ''}"><img src="${pic('card-' + r.id)}" alt=""><div><b>${r.t}</b><span>→ ${r.zone}, ${C.slot.toLowerCase()} ${r.slot}</span></div></div>`).join('')}
        <div class="co-h3"><b>${C.payT}</b></div>${sd ? `<div class="co-pay on"><i>✓</i><img src="${img('i-wallet')}" alt=""><div><b>${C.payMe}</b><span>${C.have} ${num(A.st.me)}</span></div>${priceS(sd)}</div>` : ''}
        ${ss ? `<div class="co-pay on ex"><i>✓</i>${STAR(52)}<div><b>Telegram Stars</b><span>${C.starsTest}</span></div>${priceS(ss, 1)}</div>` : ''}<p class="co-desc">${C.payNote}</p><div class="pad"></div></div>
        <div class="co-bar"><button class="co-btn" data-pay="1">${C.pay} ${sd ? num(sd) + ' DMC' : num(ss) + ' Stars'} ›</button></div>`;
    },
    track() {
      const o = dlv || S().last; if (!o) return V.home();
      const steps = C.steps.map((t, i) => { const st = i < o.step ? 2 : i === o.step ? 1 : 0; return `<div class="co-step s${st}"><i>${st === 2 ? '✓' : ''}</i><b>${t}</b>${i === 2 && st === 1 ? `<em>${C.leftT} <span data-tm>${mmss(o.rest)}</span></em><s><u style="width:${o.pct}%"></u></s>` : ''}</div>`; }).join('');
      return `<div class="co-page scroll">${head(`${C.orderN} №${o.n}`)}<div class="co-okc">✓</div><h3 class="co-c">${C.paid}</h3><p class="co-c mut">${C.picked}</p><div class="co-trk">${steps}</div>
        <div class="co-h3"><b>${C.inOrder}</b></div><div class="co-mini">${o.items.map(i => `<img class="${it(i).cur === 'S' ? 'ex' : ''}" src="${pic('card-' + i)}" alt="">`).join('')}</div><div class="pad"></div></div>
        <div class="co-bar"><button class="co-btn" data-go="deliver">${C.watch} ›</button><button class="co-btn alt" data-go="shop" data-rep="1">${C.toShop}</button></div>`;
    },
    deliver() {
      const o = dlv; const cur = o && o.left.length ? it(o.left[0]) : null;
      const list = mine();
      const banner = cur ? `<div class="co-ban"><b>${o.phase === 'in' ? C.installing : `${C.orderN} №${o.n} · ${C.flying}`}</b><span>${o.items.length - o.left.length + 1} ${C.of} ${o.items.length} · ${cur.t}</span><strong data-tm>${mmss(o.rest)}</strong><s><u style="width:${o.pct}%"></u></s></div>` : '';
      const bot = cur ? `<div class="co-bar"><img class="th" src="${pic('card-' + cur.id)}" alt=""><div class="co-free"><b>${cur.t}</b><span>→ ${cur.zone}, ${C.slot.toLowerCase()} ${cur.slot}</span></div></div>` : report();
      const fr = cur || it(S().last?.items.slice(-1)[0]);
      return mapHTML(list, null, fr ? { zoom: 1.7, f: { x: fr.x + fr.w / 2, y: fr.y + fr.h / 2 } } : null) + banner + bot;
    },
  };
  function report() {
    const o = S().last; if (!o) return '';
    const names = o.items.map(i => it(i).t).join(', ');
    return `<div class="co-rep"><h3>✓ ${C.done}</h3><p>${names}</p><div class="co-tiles ${o.dmc ? 'three' : ''}"><div><span>${C.fill}</span><b>${o.f0}% → ${fill()}%</b></div>${o.dmc ? `<div><span>${C.assets}</span><b>+${num(o.dmc)}</b></div>` : ''}<div><span>${C.pcsT}</span><b>${o.items.length}</b></div></div><p class="mut">${C.thanks}</p><div class="co-two"><button class="co-btn alt" data-home="1">${C.toHome}</button><button class="co-btn" data-go="shop" data-rep="1">${C.toShop}</button></div></div>`;
  }
  function card(r, mode) {
    const s = state(r), ex = r.cur === 'S';
    const btn = s === 'ok' ? `<i class="cb ok">${C.isOk}</i>` : s === 'in' ? `<i class="cb alt">${C.inCart} ✓</i>` : s === 'lock' ? `<i class="cb clk">${C.first}: ${reqName(r)}</i>` : `<i class="cb ${ex ? 'gx' : 'alt'}" data-add="${r.id}">${mode === 'feed' ? '+' : C.toCart}</i>`;
    return `<button class="co-card m${mode} ${ex ? 'ex' : ''}" data-item="${r.id}"><span class="im"><img src="${pic('card-' + r.id)}" alt="">${ex ? `<span class="co-badge g">${C.exB}</span>` : ''}${s === 'ok' ? '<span class="tick">✓</span>' : ''}</span><b class="co-nm">${r.t}</b>${mode === 2 ? `<span class="zn">${r.zone} · ${C.slot.toLowerCase()} ${r.slot}</span>` : ''}${price(r)}${btn}</button>`;
  }
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

  function render(keep) {
    if (!root) return; const v = nav[nav.length - 1]; const sc = $('.co-page.scroll')?.scrollTop || 0;
    root.dataset.v = v.v; root.innerHTML = V[v.v]();
    if (keep) { const p = $('.co-page.scroll'); if (p) p.scrollTop = sc; }
    const s = $('[data-search]'); if (s) { s.addEventListener('input', () => { v.q = s.value; render(true); const n = $('[data-search]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }
  }

  // ---------- покупка и доставка ----------
  function add(id) {
    const r = it(id); if (!r || owned(id) || inCart(id)) return;
    if (state(r) === 'lock') return A.toast(`${C.first}: ${reqName(r)}`);
    setC({ cart: [...S().cart, id] }); A.haptic('success'); A.toast(`${r.t} · ${C.added}`); render(true);
  }
  function pay() {
    const list = S().cart.map(it).filter(Boolean).sort((a, b) => a.z - b.z), sd = list.filter(r => r.cur === 'D').reduce((a, r) => a + r.p, 0);
    if (sd > A.st.me) return A.toast(C.lack + ' ' + num(sd - A.st.me) + ' DMC');
    const n = String(142 + S().orders).padStart(4, '0'), f0 = fill();
    const groups = new Set(list.map(r => r.grp)), keep = S().owned.filter(i => !groups.has(it(i)?.grp));
    A.set({ ...A.st, me: A.st.me - sd, coast: { ...S(), cart: [], orders: S().orders + 1, owned: [...keep, ...list.map(r => r.id)], last: { n, items: list.map(r => r.id), dmc: sd, f0 } } }); A.save(); A.money?.(sd);
    dlv = { n, items: list.map(r => r.id), left: list.map(r => r.id), step: 2, rest: list.length * C.secs, pct: 0, phase: 'fly' };
    A.haptic('success'); nav = [{ v: 'home' }, { v: 'track' }]; render(); run();
  }
  function run() {   // доставка дроном: по очереди, каждый предмет летит, опускается и встаёт в свой слот
    clearInterval(timer); const per = C.secs, total = dlv.items.length * per; let t0 = performance.now(), cur = null, el = null;
    const place = () => { const v = nav[nav.length - 1].v; return v === 'deliver'; };
    timer = setInterval(() => {
      const t = (performance.now() - t0) / 1000, idx = Math.floor(t / per), loc = t - idx * per;
      dlv.rest = Math.max(0, Math.ceil(total - t)); dlv.pct = Math.min(100, t / total * 100);
      if (idx >= dlv.items.length) { clearInterval(timer); dlv = null; A.haptic('success'); if (place()) render(); else if (nav[nav.length - 1].v === 'track') { nav[nav.length - 1] = { v: 'deliver' }; render(); } return; }
      dlv.phase = loc > per * .55 ? 'in' : 'fly'; dlv.left = dlv.items.slice(idx); if (dlv.left[0] !== cur) { cur = dlv.left[0]; el = null; if (place()) render(); }
      const tm = root.querySelectorAll('[data-tm]'); tm.forEach(e => e.textContent = mmss(dlv.rest)); root.querySelectorAll('.co-ban u,.co-step u').forEach(u => u.style.width = dlv.pct + '%');
      const bt = $('.co-ban b'); if (bt) bt.textContent = dlv.phase === 'in' ? C.installing : `${C.orderN} №${dlv.n} · ${C.flying}`;
      if (place()) { if (!el) el = rig(it(cur)); move(el, it(cur), loc / per); }
    }, 50);
  }
  function rig(r) {
    const w = $('.co-world'); if (!w) return null; const g = document.createElement('div'); g.className = 'co-rig';
    const dw = D.drone[0], dh = D.drone[1];
    g.innerHTML = `<img class="cit" src="${pic('it-' + r.id)}" style="left:0;top:0;width:${r.w}px;height:${r.h}px" alt=""><img class="cdr" src="${pic('drone')}" style="width:${dw}px;height:${dh}px;left:${Math.round(r.w / 2 - dw / 2)}px;top:${-Math.round(dh * .93)}px" alt="">`;
    w.append(g); return g;
  }
  function move(g, r, p) {   // p 0..1: прилёт сверху → опускание → отпускает и улетает
    if (!g) return; const it_ = g.querySelector('.cit'), dr = g.querySelector('.cdr'); const ease = x => 1 - (1 - x) ** 3;
    let lift, dx = 0, drop = false;
    if (p < .45) lift = 1700 - ease(p / .45) * 1150; else if (p < .8) lift = 550 - ease((p - .45) / .35) * 550; else { lift = 0; drop = true; }
    g.style.left = r.x + 'px'; g.style.top = r.y + 'px'; g.style.zIndex = 60;
    it_.style.transform = `translateY(${-lift}px)`;
    if (drop) { const q = (p - .8) / .2; dr.style.transform = `translate(${q * 900}px,${-q * 1400}px)`; dr.style.opacity = String(1 - q * .6); } else dr.style.transform = `translateY(${-lift}px)`;
  }

  // ---------- нажатия ----------
  function click(e) {
    e.stopPropagation(); const t = e.target.closest('button,[data-add],[data-item]'); if (!t) return; const d = t.dataset;
    if ('add' in d && d.add) { e.stopPropagation(); return add(d.add); }
    if (d.plot) { plotAt = Math.max(0, Math.min(4, plotAt + +d.plot)); A.haptic('light'); return render(); }
    if (d.toast) return A.toast(C.toasts[d.toast]);
    if ('back' in d) return back();
    if (d.home) { nav = [{ v: 'home' }]; plotAt = 2; return render(); }
    if (d.need) return go({ v: 'item', id: d.need === 'pier' ? 'pier' : d.need });
    if (d.go) { if (d.rep) { const i = nav.map(x => x.v).lastIndexOf(d.go); if (i >= 0) { nav = nav.slice(0, i + 1); return render(); } } return go({ v: d.go, id: d.id }); }
    if (d.item) return go({ v: 'item', id: d.item });
    if (d.cat !== undefined) { if (d.rep) { nav[nav.length - 1] = { v: 'cat', cat: +d.cat }; return render(); } return go({ v: 'cat', cat: +d.cat }); }
    if (d.f) { nav[nav.length - 1].f = d.f; return render(true); }
    if (d.vt) { cartView = +d.vt; return render(true); }
    if (d.now !== undefined) { nav[nav.length - 1].now = d.now === '1'; return render(); }
    if (d.del) { setC({ cart: S().cart.filter(i => i !== d.del) }); return render(true); }
    if (d.pay) return pay();
  }
  function swipe() {
    let x0 = null;
    root.addEventListener('pointerdown', e => { x0 = root.dataset.v === 'home' && e.target.closest('.co-map') ? e.clientX : null; });
    root.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) < 40) return; plotAt = Math.max(0, Math.min(4, plotAt + (dx < 0 ? 1 : -1))); A.haptic('light'); render(); });
  }
  return { open, close, back, isOpen, refit: () => isOpen() && render(true) };
}
