// «Золотой берег»: резиденция игрока, соседние участки, паспорт объекта и магазин предметов
// Карта собирается из слоёв: чистая земля + вилла с дорожками на своём участке + купленные предметы на своих местах.
import { initFX, motion } from './coastfx.js?v=5312a493';
export function initCoast(A) {
  const FX = initFX(A.ver); let panoV = null;
  // A: { stage, U, ver, img, num, get st, set(st), save, toast, haptic, user, onOpen, onClose }
  const C = A.U.coast, $ = s => root.querySelector(s), num = A.num, img = A.img;
  const pic = k => `assets/coast/${k}.webp?v=${A.ver}`;
  let D = null, root = null, nav = [], plotAt = 2, cartView = 3, timer = 0, dlv = null;
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const dmc = n => `<span class="co-pr"><b>${num(n)}</b><img src="${img('coin')}" alt=""><em>DMC</em></span>`;
  // маленькие картинки — с одного листа cards.webp (tools/atlas.py): телефону не нужно держать в памяти 77 отдельных картинок
  const th = (id, cls = '') => { const i = D.items.findIndex(r => r.id === id), rows = Math.ceil(D.items.length / 9) - 1; return `<i class="cim ${cls}" style="background-image:url(${pic('cards')});background-position:${(i % 9) / 8 * 100}% ${Math.floor(i / 9) / rows * 100}%;background-size:900% ${(rows + 1) * 100}%"></i>`; };
  const day = () => A.day?.() || null;   // день третий: стройка на соседних участках и вид «через камеру» с планшета
  const S = () => A.st.coast || { owned: [], cart: [], orders: 0 };
  const setC = c => { A.set({ ...A.st, coast: { ...S(), ...c } }); A.save(); };
  const it = id => D.items.find(r => r.id === id);
  const owned = id => S().owned.includes(id);
  const inCart = id => S().cart.includes(id);
  const grpOwner = g => S().owned.map(it).find(r => r && r.grp === g);
  const STAR = s => `<svg class="star" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 18l-6.4 3.4 1.4-7.1-5.3-5 7.2-.9z" fill="#ffcc33"/></svg>`;
  const price = (r, cls = '') => r.cur === 'S' ? `<span class="co-pr cs ${cls}">${STAR(34)}<b>${num(r.p)}</b><em>Stars</em></span>` : `<span class="co-pr ${cls}"><img src="${img('coin')}" alt=""><b>${num(r.p)}</b><em>DMC</em></span>`;
  const priceS = (v, stars) => stars ? `<span class="co-pr cs">${STAR(34)}<b>${num(v)}</b><em>Stars</em></span>` : `<span class="co-pr"><img src="${img('coin')}" alt=""><b>${num(v)}</b><em>DMC</em></span>`;
  const built = s => s === 'lagoon' ? (A.st.stage >= 4) : (A.st.coast?.built || []).includes(s) || (day()?.v(s) || 0) >= 4;
  const fill = () => Math.round(new Set(S().owned.map(i => it(i)?.grp)).size / D.slots * 100);
  const assets = () => D.villaCost + S().owned.map(it).filter(r => r && r.cur === 'D').reduce((a, r) => a + r.p, 0);
  const reqOk = r => !r.req || S().owned.some(i => it(i)?.grp === r.req || i === r.req);
  const reqName = r => it(r.req === 'pier' ? 'pier' : r.req)?.t || '';
  const blk = r => r.id === 'pier' && (owned('spier') || inCart('spier'));   // на стеклянный супер-пирс деревянную пристань не ставят
  const state = r => owned(r.id) ? 'ok' : inCart(r.id) ? 'in' : blk(r) ? 'blk' : !reqOk(r) && !S().cart.some(i => it(i)?.grp === r.req || i === r.req) ? 'lock' : 'buy';

  async function load() { if (!D) D = await fetch('data/coast.json?v=' + A.ver).then(r => r.json()); }
  async function open(view0) {
    await load(); if (!root) { root = document.createElement('div'); root.id = 'coast'; A.stage.append(root); root.addEventListener('click', click); swipe(); }
    if (!S().m1) setC({ owned: S().owned.filter(i => i !== 'serpent'), m1: 1 });   // разово: змей снят, чтобы купить заново
    nav = [view0 || { v: 'home' }]; plotAt = view0?.plot ?? 2; view = null; root.className = 'on'; A.onOpen?.(); render();
  }
  function close(quiet) { FX.stop(); panoV = null; clearInterval(timer); root.className = ''; root.innerHTML = ''; nav = []; A.onClose?.(quiet === true); }
  const isOpen = () => !!root && root.classList.contains('on');
  function go(v) { const c0 = nav[nav.length - 1]; if (c0.v === 'home') c0.plot = plotAt; nav.push(v); render(); A.haptic('tap'); }
  function back() { if (dlv) return; if (nav.length > 1) { nav.pop(); if (nav[nav.length - 1].v === 'home') plotAt = nav[nav.length - 1].plot ?? plotAt; render(); } else close(); return true; }

  // ---------- карта ----------
  let view = null, shownList = [];   // приближение на своём участке: {z, vx, vy}
  function mapHTML(list, hi, o = {}) {   // o.c — окошко вокруг одного предмета: {x, y, k, w, h}
    // o.w — мини-карта шириной o.w, сверху o.y0; o.f — приблизить к точке; o.pano — весь берег
    const H = A.stage.offsetHeight, p = o.w ? D.plots[2] : D.plots[plotAt];
    let k, tx, ty;
    if (o.c) { k = o.c.k; tx = o.c.w / 2 - o.c.x * k; ty = o.c.h / 2 - o.c.y * k; } else
    if (o.pano) { k = H / D.W; tx = 0; ty = Math.round((780 - D.H * k) / 2); }
    else if (o.w) { k = o.w / 2160; tx = o.w / 2 - p.cx * k; ty = -o.y0 * k; }
    else { const z = o.zoom || (o.live && view ? view.z : 1); k = H / D.H * z; const f = o.f || (o.live && view ? { x: view.vx, y: view.vy } : null);
      tx = 390 - (f ? f.x : p.cx) * k; ty = f ? Math.min(0, Math.max(H - D.H * k, H * .5 - f.y * k)) : 0; }
    const tiles = D.tiles.map(([x, w], i) => o.c && ((x + w) * k + tx < 0 || x * k + tx > o.c.w) ? '' : `<img src="${pic('base' + i)}" style="left:${x}px;top:0;width:${w + 1}px;height:${D.H}px" alt="">`).join('');
    const vil = D.plots.filter(q => built(q.style)).map(q => { const v = D.villas[q.style]; return `<img class="vl" src="${pic('villa-' + q.style)}" style="left:${v.x}px;top:${v.y}px;width:${v.w}px;height:${v.h}px" alt="">`; }).join('');
    const its = list.map(r => r.grp === 'flag' ? `<img class="itl pole" src="${pic('it-pole')}" style="left:${D.pole.x}px;top:${D.pole.y}px;width:${D.pole.w}px;height:${D.pole.h}px;z-index:108" alt=""><img class="itl flagc${hi === r.id ? ' hi' : ''}" data-it="${r.id}" src="${pic('it-' + r.id)}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;z-index:109" alt="">`
      : `<img class="itl ${motion(r.id)}${hi === r.id ? ' hi' : ''}" data-it="${r.id}" src="${pic('it-' + r.id)}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;z-index:${10 + r.z}" alt="">`).join('');
    const fx = o.w || o.c || o.pano ? '' : `<img class="co-foam2" src="${pic('foam')}" style="width:${D.W}px;height:${D.H}px" alt="">`
      + '<div class="co-trf"></div>';
    if (!o.w && !o.c) shownList = list;
    return `<div class="co-map${o.w || o.c ? ' mini' : ''}${o.pano ? ' pano' : ''}"><div class="co-world" style="width:${D.W}px;height:${D.H}px;transform:translate(${Math.round(tx)}px,${Math.round(ty)}px) scale(${k})">${tiles}${fx}${vil}${its}</div></div>`;
  }
  // движение на дороге: машины по двум полосам и велосипедист по велодорожке
  let trfRaf = 0;
  function polyLen(P) { let L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; }
  function at(P, L, d, off) { d = ((d % L.at(-1)) + L.at(-1)) % L.at(-1); let i = 1; while (L[i] < d) i++; const a = P[i - 1], b = P[i], t = (d - L[i - 1]) / (L[i] - L[i - 1]); const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy); return [a[0] + dx * t - dy / n * off, a[1] + dy * t + dx / n * off, Math.atan2(dy, dx)]; }
  const carSVG = c => `<svg class="mv" viewBox="0 0 170 76" width="170" height="76"><rect x="4" y="9" width="12" height="9" rx="2" fill="#111"/><rect x="4" y="58" width="12" height="9" rx="2" fill="#111"/><rect x="128" y="9" width="14" height="9" rx="2" fill="#111"/><rect x="128" y="58" width="14" height="9" rx="2" fill="#111"/><rect x="2" y="13" width="164" height="50" rx="20" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><path d="M104 19h20q10 19 0 38h-20q6-19 0-38z" fill="#1d2a3a"/><path d="M30 21h16q-5 17 0 34h-16q-5-17 0-34z" fill="#1d2a3a"/><rect x="50" y="20" width="50" height="36" rx="8" fill="${c}" style="filter:brightness(.88)"/><rect x="158" y="18" width="6" height="10" rx="2" fill="#fff6c8"/><rect x="158" y="48" width="6" height="10" rx="2" fill="#fff6c8"/><rect x="2" y="18" width="4" height="9" fill="#d23"/><rect x="2" y="49" width="4" height="9" fill="#d23"/></svg>`;
  const bikeSVG = `<svg class="mv cyc" viewBox="0 0 120 50" width="120" height="50"><rect x="2" y="22" width="40" height="6" rx="3" fill="#222"/><rect x="78" y="22" width="40" height="6" rx="3" fill="#222"/><rect x="30" y="23" width="60" height="4" fill="#555"/><rect x="84" y="10" width="4" height="30" rx="2" fill="#333"/><ellipse cx="58" cy="25" rx="17" ry="19" fill="#ff5a1f"/><circle cx="72" cy="25" r="10" fill="#ffd400" stroke="#222" stroke-width="2"/><path d="M60 9l22 4M60 41l22-4" stroke="#f2c9a0" stroke-width="5" stroke-linecap="round"/></svg>`;
  function traffic() {
    cancelAnimationFrame(trfRaf); const box = root.querySelector('.co-trf'); if (!box) return;
    const R = D.fx.road, B = D.fx.bike, LR = polyLen(R), LB = polyLen(B);
    const movers = [{ c: '#f4f4f2', P: R, L: LR, v: 260, off: 30, d: 4300 }, { c: '#c8202c', P: R, L: LR, v: -230, off: -30, d: 6600 }, { c: '#1b1f27', P: R, L: LR, v: 300, off: 30, d: 1200 }, { bike: 1, P: B, L: LB, v: 90, off: 0, d: 4500 }];
    box.innerHTML = movers.map(m => m.bike ? bikeSVG : carSVG(m.c)).join('');
    const els = [...box.children], t0 = performance.now();
    const step = now => { if (!box.isConnected) return; const t = (now - t0) / 1000;
      movers.forEach((m, i) => { const [x, y, ang] = at(m.P, m.L, m.d + m.v * t, m.off), w = m.bike ? 120 : 170, h = m.bike ? 50 : 76;
        els[i].style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px) rotate(${ang + (m.v < 0 ? Math.PI : 0)}rad)`; });
      trfRaf = requestAnimationFrame(step); };
    trfRaf = requestAnimationFrame(step);
  }

  const mine = () => S().owned.map(it).filter(Boolean).filter(r => !dlv || !dlv.left.includes(r.id));
  const fullList = () => { const g = {}; D.items.forEach(r => g[r.grp] = r); return Object.values(g); };
  const top = (loc) => `<div class="co-top"><div class="co-pl"><img src="${A.user().photo}" alt=""><div><small>${A.U.status}</small><b>@${esc(A.user().name)}</b></div></div>${loc ? `<div class="co-loc">◆  ${loc}  ◆</div>` : ''}</div>`;
  const head = t => `<div class="co-head"><h2>${t}</h2></div>`;
  const acc = () => `<div class="co-acc"><img src="${img('i-wallet')}" alt=""><b>${num(A.st.me)}</b><img class="coin" src="${img('coin')}" alt=""><em>DMC</em></div>`;
  const cartBtn = () => `<button class="co-btn${S().cart.length ? ' pulse' : ''}" data-go="cart">${C.cart}<q>${S().cart.length}</q></button>`;
  const pts = () => S().owned.map(it).filter(Boolean).reduce((a, r) => a + r.pts, 0);
  const level = () => { const L = C.levels, p = pts(); let i = 0; while (i + 1 < L.length && p >= L[i + 1][1]) i++; return { i, name: L[i][0], p, next: L[i + 1] }; };

  // кошелёк при покупке: сколько есть, сколько спишется, сколько останется
  const wal = d => `<div class="co-wal"><div><span><img src="${img('i-wallet')}" alt="">${C.payMe}</span>${dmc(A.st.me)}</div><div class="mn"><span>${C.willTake}</span><strong>−${dmc(d)}</strong></div><div><span>${C.willLeft}</span>${dmc(Math.max(0, A.st.me - d))}</div></div>`;

  // ---------- экраны ----------
  const V = {
    home() {   // участок игрока и соседи
      const p = D.plots[plotAt], me = p.style === 'lagoon', b = built(p.style), name = C.styles[p.style];
      const loc = b ? `${name} · ${C.plot} №${p.n}` : `${C.plot} №${p.n}`;
      const arrows = `<button class="co-sw l" data-plot="-1" ${plotAt === 0 ? 'disabled' : ''}>‹</button><button class="co-sw r" data-plot="1" ${plotAt === 4 ? 'disabled' : ''}>›</button>`;
      const g = day(), cam = g?.cam, x = g && !me ? g.v(p.style) : 0; let bar;
      if (g && me) bar = cam ? `<div class="co-bar">${acc()}<button class="co-btn" data-go="shop">${C.shop}</button></div>` : `<div class="co-bar"><button class="co-btn alt" data-go="shop">${C.shop}</button><button class="co-btn" data-enter="1">${C.enterV}</button></div>`;
      else if (me && b) bar = `<div class="co-bar">${acc()}<button class="co-btn alt" data-go="stat">${C.statusB}</button><button class="co-btn" data-go="shop">${C.shop}</button></div>`;
      else if (g && x === 4) bar = `<div class="co-bar"><button class="co-btn" data-accept="${p.style}">${C.acceptV}</button></div>`;
      else if (g && !b && (x === 3 || g.busy(p.style))) bar = `<div class="co-bar"><div class="co-free"><b>${name}</b><span>${x === 3 ? `${C.buildingV} · <i data-pct="${p.style}">${g.pct(p.style)}%</i>` : C.soonV}</span></div>${x === 3 && !cam ? `<button class="co-btn alt" data-site="${p.style}">${C.watchV}</button>` : ''}</div>`;
      else if (!b) bar = `<div class="co-bar"><button class="co-btn" data-nb="1">${g ? C.buildV : C.build} ›</button></div>`;
      else bar = `<div class="co-bar"><div class="co-free"><b>${name}</b><span>${C.soonNb}</span></div></div>`;
      const spot = !b ? x === 3 || g?.busy(p.style) ? `<div class="co-spot bl"><img src="${img('drone')}" alt=""></div>` : '<div class="co-spot"><i>+</i></div>' : '';
      const hud = cam ? `<div class="co-cam"><i></i><i></i><i></i><i></i><b><u></u>${C.cam} ${plotAt + 1}</b></div>` : '';
      const tools = `${hud}${g ? A.inTg() ? '' : `<button class="co-exit" data-back>‹ ${C.back}</button>` : `<button class="co-exit" data-exit="1">‹ ${C.exit}</button>`}${g && me && !cam ? `<button class="co-exit st" data-go="stat">${C.statusB}</button>` : ''}${me ? `<button class="co-rot" data-go="pano" aria-label="${C.pano}"><svg viewBox="0 0 48 48"><rect x="8" y="14" width="32" height="20" fill="none" stroke="#e8c15a" stroke-width="3.5"/><path d="M14 8a16 16 0 0 1 24 4M38 4v8h-8M34 40a16 16 0 0 1-24-4M10 44v-8h8" fill="none" stroke="#e8c15a" stroke-width="3.5"/></svg></button>` : ''}`;
      return mapHTML(mine(), null, { live: 1 }) + top(loc) + arrows + spot + tools + bar;
    },
    stat() {
      const f = fill(), L = level(), lv = C.levels;
      const nxt = L.next ? `${num(L.p)} / ${num(L.next[1])}` : num(L.p), pr = L.next ? Math.round((L.p - lv[L.i][1]) / (L.next[1] - lv[L.i][1]) * 100) : 100;
      const scale = lv.map(([n, v], i) => `<div class="${i < L.i ? 'ok' : i === L.i ? 'on' : ''}"><i>${i < L.i ? '✓' : i}</i><b>${n}</b><span>${i ? num(v) + ' ' + C.ptsU : C.start}</span></div>`).join('');
      const rows = [[C.owner, `<span class="own"><img src="${A.user().photo}" alt="">@${esc(A.user().name)}</span>`], [C.status, C.role1], [C.biz, '0'], [C.assets, priceS(assets())], [C.fill, `<span class="fl"><s><i style="width:${f}%"></i></s><b>${f}%</b></span>`], [C.rating, `<b class="g">${L.name} · 99</b>`]];
      return `<div class="co-page scroll">${head(C.statusT)}<div class="co-lvl"><small>${C.statusS}</small><b>${L.name}</b><span>${C.lvl} ${L.i} ${C.of} ${lv.length - 1}</span><div class="bar"><s><i style="width:${pr}%"></i></s><em>${nxt} ${C.ptsU}</em></div>${L.next ? `<p>${C.toNext}: «${L.next[0]}»</p>` : ''}</div>
        <div class="co-scale">${scale}</div><p class="co-desc">${C.ptsNote}</p>
        <div class="co-h3"><b>${C.passTitle}</b></div><div class="co-pimg">${mapHTML(mine(), null, { w: 732, y0: 1480 })}</div><div class="co-ph"><b>${C.styles.lagoon}</b><span class="day">${C.day}</span><small>${C.villa1}</small></div><div class="co-tbl">${rows.map(([k, v]) => `<div><span>${k}</span>${v}</div>`).join('')}</div><div class="pad"></div></div>
        <div class="co-bar">${acc()}<button class="co-btn" data-go="shop">${C.shop}</button></div>`;
    },
    pano() {   // весь берег: экран поворачивается, видно все пять участков
      return `<div class="co-pano"><div class="co-pw" style="width:${A.stage.offsetHeight}px">${mapHTML(mine(), null, { pano: 1 })}<div class="co-pt">◆  ${C.coast}  ◆</div><button class="co-btn co-pb" data-back>${C.panoBack}</button></div></div>`;
    },
    shop() {
      const q = nav[nav.length - 1].q || '';
      const ql = q.trim().toLowerCase(), res = ql ? D.items.filter(r => r.t.toLowerCase().split(/[\s«»"-]+/).some(w => w.startsWith(ql)) || r.t.toLowerCase().startsWith(ql)) : null;
      const cats = C.cats.map((n, i) => { const r = D.items.find(x => x.cat === i); return `<button class="co-cat ${r ? '' : 'off'}" ${r ? `data-cat="${i}"` : 'data-toast="soon"'}><span class="im">${r ? th(it(C.catPic[i]) ? C.catPic[i] : r.id) : ''}</span><b>${n}</b></button>`; }).join('');
      const hits = C.hits.map(it).filter(Boolean), ex = D.items.filter(r => r.cur === 'S');
      const feed = (list, cls) => `<div class="co-feed ${cls || ''}">${list.map(r => card(r, 'feed')).join('')}</div>`;
      const body = res ? `<div class="co-sub">${C.found}: ${res.length}</div><div class="co-grid g2">${res.map(r => card(r, 2)).join('')}</div>` :
        `<div class="co-cats">${cats}</div><button class="co-hero" data-go="future"><img class="hrp" src="${pic('hero')}" alt=""><div class="co-htx"><b>${C.heroT}</b><span>${C.heroS}</span><i class="co-btn">${C.look} ›</i></div></button>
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
      const tiles = [[C.zone, r.zone], [C.slot, `${r.slot} ${C.of} ${D.slots}`], [C.statusB, '+' + num(r.pts)], [C.need, r.req ? reqName(r) : C.none]];
      const props = r.props.map(([a, b]) => `<span>${a}: <b>${b}</b></span>`).join('');
      const act = s === 'ok' ? `<button class="co-btn ok" disabled>${C.isOk} ✓</button>` : s === 'in' ? `<button class="co-btn pulse" data-go="cart">${C.inCartGo} ›</button>` : s === 'blk' ? `<button class="co-btn alt off" disabled>${C.pierBlk}</button>` : s === 'lock' ? `<button class="co-btn alt" data-need="${r.req}">${C.first}: ${reqName(r)}</button>` : `<button class="co-btn ${ex ? 'gx' : ''}" data-add="${r.id}">${C.toCart}</button>`;
      return `<div class="co-page scroll">${head(C.cats[r.cat])}<div class="co-big ${ex ? 'ex' : ''}"><img src="${pic('card-' + r.id)}" alt="">${ex ? `<span class="co-badge g">${C.exB}</span>` : ''}<button class="co-btn alt try" data-go="try" data-id="${r.id}">${C.tryOn}</button></div>
        <div class="co-it"><h3>${r.t}</h3><small>${C.cats[r.cat]} · ${C.styleOf}</small>${price(r, 'cbig')}<div class="co-tiles">${tiles.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
        ${rep && rep.id !== r.id ? `<p class="co-note">${C.replaces}: ${rep.t}</p>` : ''}<p class="co-desc">${r.desc}</p><div class="co-props">${props}</div></div><div class="pad"></div></div>
        <div class="co-bar">${price(r, 'cbr')}${act}</div>`;
    },
    try() {   // примерка: предмет на своём месте, без дрона
      const r = it(nav[nav.length - 1].id), need = r.req && !reqOk(r) ? D.items.find(x => x.grp === r.req || x.id === r.req) : null;
      const list = mine().filter(x => x.grp !== r.grp).concat(need ? [need] : [], [r]);
      return mapHTML(list, r.id, { zoom: 1.9, f: { x: r.x + r.w / 2, y: r.y + r.h / 2 } }) + top(`${C.tryT}`) + `<div class="co-tag">${r.t} · ${r.zone}${need ? `<br><small>${C.withReq}: ${need.t}</small>` : ''}</div><div class="co-bar"><button class="co-btn alt" data-back>${C.backItem}</button>${state(r) === 'buy' ? `<button class="co-btn ${r.cur === 'S' ? 'gx' : ''}" data-add="${r.id}">${C.toCart}</button>` : state(r) === 'in' ? `<button class="co-btn pulse" data-go="cart">${C.inCartGo} ›</button>` : ''}</div>`;
    },
    future() {
      const fut = nav[nav.length - 1].now ? mine() : fullList();
      return mapHTML(fut, null, { live: 1 }) + top(`${C.styles.lagoon} · ${C.plot} №1`) + `<div class="co-tag">${C.futT}</div><div class="co-bar three"><button class="co-btn" data-now="1">${C.now}</button><button class="co-btn blk" data-now="0">${C.future}</button><button class="co-btn" data-go="shop" data-rep="1">${C.toShop}</button></div>`;
    },
    cart() {
      const list = S().cart.map(it).filter(Boolean), dm = list.filter(r => r.cur === 'D'), sx = list.filter(r => r.cur === 'S');
      const sd = dm.reduce((a, r) => a + r.p, 0), ss = sx.reduce((a, r) => a + r.p, 0), lack = sd - A.st.me;
      const row = r => `<div class="co-row ${r.cur === 'S' ? 'ex' : ''}">${th(r.id)}<div><b>${r.t}</b><span>${r.zone}</span>${price(r)}</div><button class="co-x" data-del="${r.id}">✕</button></div>`;
      const body = !list.length ? `<div class="co-empty">${C.cartEmpty}</div>` :
        `${list.map(row).join('')}<div class="co-sum">${dm.length ? `<div class="tot"><span>${C.total}</span>${dmc(sd)}</div>` : ''}${sx.length ? `<div class="tot"><span>${dm.length ? C.goodsStars : C.total}</span>${priceS(ss, 1)}</div>` : ''}<div><span>${C.delivery}</span><b class="gr">${C.freeD}</b></div></div>${dm.length ? wal(sd) : ''}`;
      const btn = !list.length ? `<button class="co-btn" data-go="shop" data-rep="1">${C.toShop}</button>` : lack > 0 ? `<button class="co-btn off" data-toast="money">${C.lack} ${dmc(lack)}</button>` : `<button class="co-btn" data-go="checkout">${C.order} ›</button>`;
      return `<div class="co-page scroll">${head(C.cart)}${body}<div class="pad"></div></div><div class="co-bar">${btn}</div>`;
    },
    checkout() {
      const list = S().cart.map(it).filter(Boolean), sd = list.filter(r => r.cur === 'D').reduce((a, r) => a + r.p, 0), ss = list.filter(r => r.cur === 'S').reduce((a, r) => a + r.p, 0), n = String(142 + S().orders).padStart(4, '0');
      const v = nav[nav.length - 1], at0 = Math.min(v.sel || 0, list.length - 1), r = list[at0]; if (!r) return V.cart();
      const big = Math.max(r.w, r.h * 1.5), kk = Math.min(.62, Math.max(.16, 732 / (big * 2.3))), c = { x: r.x + r.w / 2, y: r.y + r.h / 2, k: kk, w: 728, h: 400 };
      return `<div class="co-page scroll">${head(C.checkout)}<div class="co-ord ${r.cur === 'S' ? 'ex' : ''}"><div class="oim"><img src="${pic('card-' + r.id)}" alt=""></div><h3>${r.t}</h3>${price(r)}</div>
        ${list.length > 1 ? `<div class="co-pick">${list.map((x, i) => `<button class="${i === at0 ? 'on' : ''}" data-sel="${i}">${th(x.id)}</button>`).join('')}</div>` : ''}
        <div class="co-h3"><b>${C.whereTo}</b><span>${r.zone}</span></div><div class="co-spotm">${mapHTML(mine().filter(x => x.grp !== r.grp).concat(r), r.id, { c })}</div>
        <div class="co-h3"><b>${C.payT}</b></div>${sd ? wal(sd) : ''}${ss ? `<div class="co-wal ex"><div><span>Telegram Stars</span>${priceS(ss, 1)}</div><p>${C.starsTest}</p></div>` : ''}<div class="co-wal"><div><span>${C.delTime}</span><b>≈ ${mmss(list.length * C.secs)}</b></div></div><div class="pad"></div></div>
        <div class="co-bar"><button class="co-btn" data-pay="1">${C.pay} ${sd ? dmc(sd) : num(ss) + ' Stars'}</button></div>`;
    },
    track() {
      const o = dlv || S().last; if (!o) return V.home();
      const steps = C.steps.map((t, i) => { const st = i < o.step ? 2 : i === o.step ? 1 : 0; return `<div class="co-step s${st}"><i>${st === 2 ? '✓' : ''}</i><b>${t}</b>${i === 2 && st === 1 ? `<em>${C.leftT} <span data-tm>${mmss(o.rest)}</span></em><s><u style="width:${o.pct}%"></u></s>` : ''}</div>`; }).join('');
      return `<div class="co-page scroll">${head(`${C.orderN} №${o.n}`)}<div class="co-okc">✓</div><h3 class="co-c">${C.paid}</h3><p class="co-c mut">${C.picked}</p><div class="co-trk">${steps}</div>
        <div class="co-h3"><b>${C.inOrder}</b></div><div class="co-mini">${o.items.map(i => th(i, it(i).cur === 'S' ? 'ex' : '')).join('')}</div><div class="pad"></div></div>
        <div class="co-bar"><button class="co-btn" data-go="deliver">${C.watch} ›</button><button class="co-btn alt" data-go="shop" data-rep="1">${C.toShop}</button></div>`;
    },
    deliver() {
      const o = dlv; const cur = o && o.left.length ? it(o.left[0]) : null;
      const list = mine();
      const banner = cur ? `<div class="co-ban"><b>${o.phase === 'in' ? C.installing : `${C.orderN} №${o.n} · ${C.flying}`}</b><span>${o.items.length - o.left.length + 1} ${C.of} ${o.items.length} · ${cur.t}</span><strong data-tm>${mmss(o.rest)}</strong><s><u style="width:${o.pct}%"></u></s></div>` : '';
      const bot = cur ? `<div class="co-bar">${th(cur.id, 'th')}<div class="co-free"><b>${cur.t}</b><span>→ ${cur.zone}, ${C.slot.toLowerCase()} ${cur.slot}</span></div></div>` : report();
      const fr = cur || it(S().last?.items.slice(-1)[0]);
      return mapHTML(list, null, fr ? { zoom: 1.7, f: { x: fr.x + fr.w / 2, y: fr.y + fr.h / 2 } } : null) + banner + bot;
    },
  };
  function report() {
    const o = S().last; if (!o) return '';
    const names = o.items.map(i => it(i).t).join(', ');
    return `<div class="co-rep"><h3>✓ ${C.done}</h3><p>${names}</p><div class="co-tiles ${o.dmc ? 'three' : ''}"><div><span>${C.fill}</span><b>${o.f0}% → ${fill()}%</b></div>${o.dmc ? `<div><span>${C.assets}</span><b>+${dmc(o.dmc)}</b></div>` : ''}<div><span>${C.pcsT}</span><b>${o.items.length}</b></div></div><p class="mut">${C.thanks}</p><div class="co-two"><button class="co-btn alt" data-home="1">${C.toHome}</button><button class="co-btn" data-go="shop" data-rep="1">${C.toShop}</button></div></div>`;
  }
  function card(r, mode) {
    const s = state(r), ex = r.cur === 'S';
    const btn = s === 'ok' ? `<i class="cb ok">${C.isOk}</i>` : s === 'in' ? `<i class="cb alt">${C.inCart} ✓</i>` : s === 'blk' ? `<i class="cb clk">${C.pierBlk}</i>` : s === 'lock' ? `<i class="cb clk">${C.first}: ${reqName(r)}</i>` : `<i class="cb ${ex ? 'gx' : 'alt'}" data-add="${r.id}">${mode === 'feed' ? '+' : C.toCart}</i>`;
    return `<button class="co-card m${mode} ${ex ? 'ex' : ''}" data-item="${r.id}"><span class="im">${th(r.id)}${ex ? `<span class="co-badge g">${C.exB}</span>` : ''}${s === 'ok' ? '<span class="tick">✓</span>' : ''}</span><b class="co-nm">${r.t}</b>${mode === 2 ? `<span class="zn">${r.zone} · ${C.slot.toLowerCase()} ${r.slot}</span>` : ''}${price(r)}${btn}</button>`;
  }
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

  function render(keep) {
    if (!root) return; const v = nav[nav.length - 1]; const sc = $('.co-page.scroll')?.scrollTop || 0, prev = root.dataset.v;
    const strips = '.co-tabs,.co-cats,.co-feed,.co-fl', hs = prev === v.v ? [...root.querySelectorAll(strips)].map(e => e.scrollLeft) : [];
    const old = keep === 'pan' && prev === 'home' && v.v === 'home' ? root.querySelector('.co-map:not(.mini)') : null;
    root.dataset.v = v.v; root.innerHTML = V[v.v]();
    root.querySelectorAll(strips).forEach((e, i) => { if (hs[i]) e.scrollLeft = hs[i]; });
    if (keep === true) { const p = $('.co-page.scroll'); if (p) p.scrollTop = sc; }
    if (old) {   // соседний участок: та же карта едет вбок, ничего не перезагружается
      root.querySelector('.co-map').replaceWith(old); const w = old.querySelector('.co-world'), H = A.stage.offsetHeight, k = H / D.H;
      old.classList.remove('zm'); w.style.transition = 'none'; w.style.transform = `translate(${Math.round(390 - D.plots[plotAt].cx * k)}px,0px) scale(${k})`; return; }
    FX.stop(); if (root.querySelector('.co-trf')) traffic();
    if (v.v === 'home' || v.v === 'future') pinch(homeCfg()); else if (v.v === 'pano') pinch(panoCfg());
    const wl = root.querySelector('.co-map:not(.mini) .co-world');
    if (wl && built('lagoon') && (v.v !== 'home' || plotAt === 2 || v.v === 'pano')) { const ids = new Set(shownList.map(r => r.id)); FX.mount(wl, 'lagoon', id => id === 'villa' ? true : ids.has(id), id => pic('it-' + id)); }
    const s = $('[data-search]'); if (s) { s.addEventListener('input', () => { v.q = s.value; render(true); const n = $('[data-search]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }
  }

  // ---------- покупка и доставка ----------
  function add(id) {
    const r = it(id); if (!r || owned(id) || inCart(id)) return;
    if (state(r) === 'blk') return A.toast(C.pierBlk);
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
      const bt = $('.co-ban b'); if (bt) bt.textContent = cur === 'serpent' ? C.rise : dlv.phase === 'in' ? C.installing : `${C.orderN} №${dlv.n} · ${C.flying}`;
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
    g.style.left = r.x + 'px'; g.style.top = r.y + 'px'; g.style.zIndex = 400;
    if (r.id === 'serpent') {   // морской змей не летит, а поднимается из-под воды
      g.style.zIndex = 10 + r.z; g.style.width = r.w + 'px'; g.style.height = r.h + 'px'; g.classList.add('rise'); dr.style.display = 'none';
      const u = Math.min(1, p / .75), e = 1 - (1 - u) ** 2; it_.style.transform = `translateY(${Math.round((1 - e) * r.h * .95)}px)`; it_.style.opacity = String(Math.min(1, u * 3)); return; }
    it_.style.transform = `translateY(${-lift}px)`;
    if (drop) { const q = (p - .8) / .2; dr.style.transform = `translate(${q * 900}px,${-q * 1400}px)`; dr.style.opacity = String(1 - q * .6); } else dr.style.transform = `translateY(${-lift}px)`;
  }

  // ---------- нажатия ----------
  function click(e) {
    e.stopPropagation(); const t = e.target.closest('button,[data-add],[data-item]'); if (!t) return; const d = t.dataset;
    if ('add' in d && d.add) { e.stopPropagation(); return add(d.add); }
    if (d.plot) { plotAt = Math.max(0, Math.min(4, plotAt + +d.plot)); view = null; A.haptic('light'); return render('pan'); }
    if (d.nb) { A.haptic('light'); return A.onBuild?.(D.plots[plotAt].style) || A.toast(C.toasts.build); }
    if (d.enter) return A.onEnter?.(); if (d.accept) return A.onAccept?.(d.accept); if (d.site) return A.onSite?.(d.site);
    if (d.sel !== undefined) { nav[nav.length - 1].sel = +d.sel; A.haptic('light'); return render(true); }
    if (d.toast) return A.toast(C.toasts[d.toast]);
    if ('back' in d) return back();
    if (d.exit) return close();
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
  function swipe() {}
  // два пальца — приблизить, один палец при приближении — двигать; при обычном масштабе листание к соседям
  // приближение двумя пальцами и перетаскивание одним; на своём участке и на всём берегу
  function homeCfg() { const H = A.stage.offsetHeight, cx = () => D.plots[plotAt].cx;
    return { VW: 780, VH: H, k0: H / D.H, loc: (x, y) => [x, y], dl: (dx, dy) => [dx, dy], get: () => view || { z: 1, vx: cx(), vy: D.H / 2 }, set: v => { view = v.z > 1.01 ? v : null; }, bx: k => [cx() - 1500, cx() + 1500], swipe: 1 }; }
  function panoCfg() { const H = A.stage.offsetHeight;
    return { VW: H, VH: 780, k0: H / D.W, loc: (x, y) => [y, 780 - x], dl: (dx, dy) => [dy, -dx], get: () => panoV || { z: 1, vx: D.W / 2, vy: D.H / 2 }, set: v => { panoV = v.z > 1.01 ? v : null; }, bx: k => [H / 2 / k, D.W - H / 2 / k] }; }
  function pinch(C) {
    const m = root.querySelector('.co-map:not(.mini)'), w = m?.querySelector('.co-world'); if (!m || !w) return;
    const { VW, VH, k0 } = C, sc = () => A.stage.getBoundingClientRect().width / 780 || 1, P = new Map();
    let g = null;
    const toL = (x, y) => { const r = A.stage.getBoundingClientRect(), s1 = sc(); return C.loc((x - r.left) / s1, (y - r.top) / s1); };
    const cur = () => C.get();
    const apply = v => { const k = k0 * v.z, [x0, x1] = C.bx(k); v.vx = Math.max(x0, Math.min(x1, v.vx));
      v.vy = D.H * k <= VH ? D.H / 2 : Math.max(VH / 2 / k, Math.min(D.H - VH / 2 / k, v.vy));
      w.style.transition = 'none'; w.style.transform = `translate(${Math.round(VW / 2 - v.vx * k)}px,${Math.round(VH / 2 - v.vy * k)}px) scale(${k})`; C.set(v); m.classList.toggle('zm', v.z > 1.6); };
    if (cur().z > 1.01) apply({ ...cur() });
    m.addEventListener('wheel', e => { e.preventDefault(); const v = { ...cur() }; v.z = Math.max(1, Math.min(4, v.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); apply(v); }, { passive: false });
    m.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    m.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); m.setPointerCapture?.(e.pointerId);
      const v = { ...cur() }; if (P.size === 2) { const [a, b] = [...P.values()], [lx, ly] = toL((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), k = k0 * v.z; g = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), v, fx: v.vx + (lx - VW / 2) / k, fy: v.vy + (ly - VH / 2) / k }; } else g = { x: e.clientX, y: e.clientY, v, t: performance.now() }; });
    m.addEventListener('pointermove', e => { if (!P.has(e.pointerId) || !g) return; P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size >= 2 && g.d) { const [a, b] = [...P.values()]; const z = Math.max(1, Math.min(4, g.v.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d)), k = k0 * z;
        const [lx, ly] = toL((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); apply({ z, vx: g.fx - (lx - VW / 2) / k, vy: g.fy - (ly - VH / 2) / k }); }
      else if (P.size === 1 && g.v.z > 1.01) { const k = k0 * g.v.z, s1 = sc(), [dx, dy] = C.dl((e.clientX - g.x) / s1, (e.clientY - g.y) / s1); apply({ z: g.v.z, vx: g.v.vx - dx / k, vy: g.v.vy - dy / k }); } });
    const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId);
      if (C.swipe && P.size === 0 && g && !g.d && g.v.z <= 1.01 && root.dataset.v === 'home') { const dx = e.clientX - g.x; if (Math.abs(dx) > 40) { plotAt = Math.max(0, Math.min(4, plotAt + (dx < 0 ? 1 : -1))); view = null; A.haptic('light'); render('pan'); return; } }
      if (P.size === 0 && g && !g.d && performance.now() - g.t < 260 && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) { if (m._tap && performance.now() - m._tap < 320) { C.set({ z: 1 }); render(); return; } m._tap = performance.now(); }
      if (P.size === 0) g = null; else { const [a] = [...P.values()]; g = { x: a[0], y: a[1], v: { ...cur() }, t: 0 }; } };
    m.addEventListener('pointerup', up); m.addEventListener('pointercancel', up);
  }
  return { open, close, load, thumb: th, item: id => D && it(id), back, isOpen, busy: () => !!dlv || ['deliver', 'track', 'checkout', 'pano'].includes(nav[nav.length - 1]?.v), fill: () => D ? fill() : 0, refit: () => isOpen() && render(true), at: () => nav[nav.length - 1]?.v, plot: s => { const i = D?.plots.findIndex(p => p.style === s); if (i >= 0) plotAt = i; } };
}
