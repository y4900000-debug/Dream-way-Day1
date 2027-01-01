// Анимации сцен: подарок в руку, лифт, шторы, свет, рассвет, ключ. Каждая ждёт своего конца, чтобы кнопки появлялись вовремя.
let S, wait, speedOf, img, haptic, ok;
export function init(o) { S = o.stage; wait = o.wait; speedOf = o.speed; img = o.img; haptic = o.haptic; ok = o.alive; }
const ms = t => t / speedOf();
const anim = (el, kf, o) => el ? el.animate(kf, { duration: ms(o.d || 600), delay: ms(o.delay || 0), easing: o.e || 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }).finished.catch(() => {}) : Promise.resolve();
// координаты элемента внутри #body в точках макета
const at = (el, root) => { const a = el.getBoundingClientRect(), z = root.getBoundingClientRect(), k = S.getBoundingClientRect().width / 780; return { x: (a.left - z.left + a.width / 2) / k, y: (a.top - z.top + a.height / 2) / k, w: a.width / k, h: a.height / k }; };

// ---------- шторка: затемнение между сценами ----------
function veilEl() { let v = S.querySelector('#veil'); if (!v) { v = document.createElement('div'); v.id = 'veil'; S.append(v); } return v; }
export function veil(color, d = 700, out = 1200) { const v = veilEl(); v.style.background = color; v.dataset.out = out; v.classList.add('on'); return anim(v, [{ opacity: +getComputedStyle(v).opacity || 0 }, { opacity: 1 }], { d, e: 'ease-in' }); }
export function unveil() { const v = S.querySelector('#veil.on'); if (!v) return; v.classList.remove('on'); anim(v, [{ opacity: 1 }, { opacity: 0 }], { d: +v.dataset.out || 900, e: 'ease-out' }); }

// ---------- вход в экран ----------
export async function enter(n, body, st, my) {
  unveil(); if (n.kind !== 'dawn') delete S.dataset.ph;
  const k = n.kind;
  if (k === 'girl') { await wait(2600); if (!ok(my)) return; return veil('#000', 1100, 900); }   // свет погас
  if (k === 'floors') return floors(body, my);
  if (k === 'holo') {
    const h = body.querySelector('.holo2'); if (h.classList.contains('keep')) { await wait(500); haptic('light'); return; } if (n.art === 'girl1') await wait(1400);
    h.classList.add('go'); await wait(n.art === 'wristam' ? 500 : 1100); haptic('light'); await wait(450); return;
  }
  if (k === 'endcard') { body.querySelector('.endc').classList.add('go'); await wait(1500); return; }
  if (k === 'dawn') return dawn(body, my);
  if (k === 'shelf') { const e = body.querySelector('.sh.nw'); await wait(350); if (e) { e.classList.add('drop'); haptic('success'); } await wait(900); return; }
  if (k === 'villa' && n.art === 'lit') { const v = body.querySelector('.vnight'); await wait(500); haptic('heavy'); v.classList.add('on'); await wait(1900); return; }
  if (k === 'key' && n.art === 'on') { haptic('success'); await wait(700); return; }
  if (k === 'scene' && n.art === 'glass') { await wait(900); return; }
  if (k === 'gift') { await wait(700); return; }
  if (k === 'reward') { await wait(500); return; }
}
export async function after() {}

// ---------- рассвет: луна уходит, встаёт солнце, наступает день ----------
async function dawn(body, my) {
  const d = body.querySelector('.dawn'), clk = d.querySelector('.clk'), T = ['05:12', '06:03', '08:00'], ph = k => { S.dataset.ph = k; d.dataset.ph = k; };
  await wait(250); ph(1); clk.textContent = T[0]; await wait(1200); if (!ok(my)) return;
  ph(2); clk.textContent = T[1]; haptic('light'); await wait(1300); if (!ok(my)) return;
  ph(3); clk.textContent = T[2]; haptic('success'); await wait(800);
}

// ---------- уход с экрана после нажатия ----------
export async function leave(n, i, body, U) {
  const id = n.id;
  if (n.kind === 'lift') {   // двери разъезжаются, камера входит в кабину, двери закрываются
    // двери разъехались — камера входит в кабину целиком, до темноты, и лифт сразу едет вверх
    const l = body.querySelector('.lft'), c = l.querySelector('.cvr'); l.classList.add('open'); haptic('heavy'); await wait(1400);
    const m0 = getComputedStyle(c).transform; haptic('light');
    await anim(c, [{ transform: m0, filter: 'brightness(1)' }, { transform: 'translate(-50%,-50%) scale(2.6)', filter: 'brightness(.75)', offset: .45 }, { transform: 'translate(-50%,-50%) scale(7)', filter: 'brightness(0)' }], { d: 1900, e: 'cubic-bezier(.45,0,.6,1)' });
    return veil('#000', 150, 300);
  }
  if (id === 'd5.5') { const m = S.querySelector('#npc')?.firstElementChild; [...body.children].forEach(c => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(400), fill: 'forwards' }));   // Майк уходит влево, лицом вперёд, а не исчезает
    if (m) { await anim(m, [{ transform: 'none' }, { transform: 'translate(-90px,-8px) rotate(-1deg)', offset: .2 }, { transform: 'translate(-200px,0)', offset: .4 }, { transform: 'translate(-320px,-8px) rotate(-1deg)', offset: .6 }, { transform: 'translate(-450px,0)', offset: .8, opacity: 1 }, { transform: 'translate(-620px,-6px)', opacity: 0 }], { d: 1900, e: 'linear' }); m.getAnimations().forEach(a => a.cancel()); m.style.opacity = 0; } return; }
  if (id === 'd5.24c') {   // Спейси налил и уезжает: кадр плавно сменяется той же комнатой без робота, на столе один бокал
    const sc = body.querySelector('.scn'); if (!sc) return; body.querySelector('.scene-p')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(300), fill: 'forwards' }); haptic('light');
    const L = document.createElement('div'); L.className = 'lv'; L.innerHTML = `<img src="${img('bg-robotgone')}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`; sc.prepend(L); await L.querySelector('img').decode().catch(() => {});
    await anim(L, [{ opacity: 0 }, { opacity: 1 }], { d: 1400, e: 'ease-in-out' }); return wait(500);
  }
  if (id === 'd5.24b') {   // робот закончил наливать и отъезжает в сторону с бутылкой (чайником)
    const k = 'tea', sc = body.querySelector('.scn'); if (!sc) return;
    const L = document.createElement('div'); L.className = 'lv rob'; L.innerHTML = `<img src="${img('bg-robot' + k + '-p')}" alt=""><img class="rb" src="${img('robot-' + k)}" alt="">`; sc.prepend(L);
    await Promise.all([...L.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    body.querySelector('.scene-p')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(300), fill: 'forwards' }); haptic('light');
    await anim(L.querySelector('.rb'), [{ transform: 'none' }, { transform: 'translate(-2%,0) rotate(-1deg)', offset: .15 }, { transform: 'translate(-62%,1%) rotate(-1deg)' }], { d: 2800, e: 'cubic-bezier(.45,0,.55,1)' });
    S.querySelectorAll('#bg img').forEach(i => { if (i.className.includes('robot' + k)) i.src = img('bg-robot' + k + '-p'); });   // робот уехал: на фоне его больше нет
    return wait(250);
  }
  if (id === '9.9d') { const d = body.querySelector('.pdoor'), bg = S.querySelector('#bg'); d.classList.add('open'); haptic('heavy');
    anim(bg, [{ transform: 'none' }, { transform: 'scale(1.35)', transformOrigin: '56% 33%' }], { d: 1400, e: 'cubic-bezier(.5,0,.3,1)' }); await wait(900); return veil('#fff3d6', 500, 900); }
  if (id === '9.10' || id === '9.10b') return haptic('light');   // шторы закрываются, потом гаснет свет: комната та же, меняется кадр
  if (id === '9.14') return veil('#000', 700, 900);
  if (n.kind === 'gear') { body.querySelector('.vnight').classList.add('act'); haptic('success'); await wait(1500); return; }
  if (id === 'd5.20') { const v = body.querySelector('.vnight'); v.classList.add('act'); haptic('success'); await wait(1500); return; }
  if (id === 'd5.21') { haptic('heavy'); return; }
  if (id === 'd5.22') return veil('radial-gradient(circle,#ffd98a,#3b2508)', 600, 1300);
  if (id === 'd5.25') { await wait(300); return veil('#000', 1400, 2000); }
  if (id === 'd5.26') return veil('#000', 900, 1500);
  if (n.kind === 'endcard' || n.kind === 'dawn') return veil('#000', 500, 900);
}
// лифт едет вверх: этажи бегут от 1 до 21
async function floors(body, my) {
  const b = body.querySelector('[data-floor]'), box = body.querySelector('.flr'); await wait(300); box.classList.add('go'); haptic('light');
  const T = 1800 / speedOf(), t0 = performance.now();
  await new Promise(res => { (function f(now) { if (!ok(my)) return res(); const x = Math.min(1, (now - t0) / T), e = x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, v = 1 + Math.round(4 * e); if (b.textContent !== String(v)) { b.textContent = v; haptic('light'); } x < 1 ? requestAnimationFrame(f) : res(); })(t0); });
  box.classList.add('ding'); haptic('success'); await wait(900); return veil('#000', 350, 1300);
}
// ---------- подарок: рука тянется, берёт предмет и уносит в инвентарь ----------
// где у картинки «рука держит» сам предмет (доля ширины и высоты) и какой ширины рисовать руку
const HOLD = { chip: [.43, .15, 560], wallet: [.45, .19, 540], watch: [.5, .27, 600], wine: [.56, .26, 470], tablet: [.55, .21, 720], coffee: [.36, .11, 560], tea: [.63, .17, 520] };
export async function gift(n, body) {
  const g = body.querySelector('.gft'), box = g.querySelector('.gbox'), pic = g.querySelector('.gpic img'), item = n.art, P = at(pic, body);
  box.classList.add('lift'); haptic('light');
  await anim(pic, [{ transform: 'none', filter: 'drop-shadow(0 0 30px rgba(57,182,255,.6))' }, { transform: 'translateY(-26px) scale(1.06)', filter: 'drop-shadow(0 0 70px rgba(120,220,255,.95))' }], { d: 520 });
  if (item === 'coffee' || item === 'tea') {   // чашка опускается к игроку, правая рука берёт её за ручку, левая снизу — блюдце
    const D2 = Math.round(P.h / 2 + 120);
    const fly = pic.cloneNode(); fly.className = 'flyer'; fly.removeAttribute('style');
    fly.style.cssText = `left:${P.x - P.w / 2}px;top:${P.y - P.h / 2}px;width:${P.w}px;height:${P.h}px;transform:translateY(-26px) scale(1.06)`; body.append(fly); pic.style.opacity = 0;
    await anim(fly, [{ transform: 'translateY(-26px) scale(1.06)' }, { transform: `translateY(${D2}px) scale(1.15)` }], { d: 800, e: 'cubic-bezier(.45,0,.35,1)' }); fly.style.transform = `translateY(${D2}px) scale(1.15)`;
    const hc = new Image(); hc.src = img('hands-' + item); hc.className = 'hand'; await hc.decode().catch(() => {});
    const w2 = P.w * 1.15 / .56, h2 = w2 * (hc.naturalHeight || 4) / (hc.naturalWidth || 3);
    hc.style.cssText = `left:${P.x - .47 * w2}px;top:${P.y + D2 - .47 * h2}px;width:${w2}px`; body.append(hc);
    await Promise.all([anim(hc, [{ opacity: 0, transform: 'translateY(120px)' }, { opacity: 1, transform: 'none' }], { d: 480, e: 'cubic-bezier(.2,.9,.3,1)' }), anim(fly, [{ opacity: 1 }, { opacity: 0 }], { d: 340 })]); fly.remove();
    haptic('light'); await wait(1000);
    await anim(hc, [{ transform: 'none' }, { transform: 'translate(0,-24px) scale(1.05)', offset: .3 }, { transform: 'translate(20px,900px) scale(1.45)' }], { d: 1300, e: 'cubic-bezier(.5,0,.7,.5)' });
    hc.remove(); g.classList.add('done'); haptic('success'); return wait(1300);
  }
  // открытая ладонь снизу справа
  const hand = new Image(); hand.src = img('hand-reach'); hand.className = 'hand'; const hw = 600, hh = hw * 982 / 844;
  // ладонь останавливается ниже подарка: кончики пальцев под ним, предмет виден целиком
  const D = Math.round(P.h / 2 + 250);   // на сколько предмет опустится, чтобы лечь в ладонь
  hand.style.cssText = `left:${P.x - .6 * hw}px;top:${P.y + D + 30 - .3 * hh}px;width:${hw}px`; body.append(hand);
  await anim(hand, [{ transform: 'translate(300px,760px) rotate(14deg)' }, { transform: 'none' }], { d: 1000, e: 'cubic-bezier(.16,.9,.3,1)' }); haptic('light');
  // предмет плывёт вниз и ложится на ладонь — поверх руки, а не за неё
  const fly = pic.cloneNode(); fly.className = 'flyer'; fly.removeAttribute('style');
  fly.style.cssText = `left:${P.x - P.w / 2}px;top:${P.y - P.h / 2}px;width:${P.w}px;height:${P.h}px;transform:translateY(-26px) scale(1.06)`; body.append(fly); pic.style.opacity = 0;
  await anim(fly, [{ transform: 'translateY(-26px) scale(1.06)' }, { transform: `translateY(${D}px) scale(.8)` }], { d: 700, e: 'cubic-bezier(.45,0,.35,1.15)' }); fly.style.transform = `translateY(${D}px) scale(.8)`; haptic('tap');
  let hold;
  if (item === 'key') {   // ключ: рука вышла, ключ упал в ладонь, рука с ключом уходит вниз
    await wait(600);
    await Promise.all([anim(hand, [{ transform: 'none' }, { transform: 'translate(-40px,30px) rotate(-3deg)', offset: .25 }, { transform: 'translate(140px,1100px) rotate(10deg)' }], { d: 1000, e: 'cubic-bezier(.55,0,.75,.4)' }),
      anim(fly, [{ transform: `translateY(${D}px) scale(.8)` }, { transform: `translate(-40px,${D + 30}px) scale(.8) rotate(-3deg)`, offset: .25 }, { transform: `translate(140px,${D + 1100}px) scale(.8) rotate(10deg)` }], { d: 1000, e: 'cubic-bezier(.55,0,.75,.4)' })]);
    hand.remove(); fly.remove(); g.classList.add('done'); const tb = S.querySelector('[data-tab=inventory]'); tb?.classList.remove('catch'); void tb?.offsetWidth; tb?.classList.add('catch'); haptic('success');
    return wait(900);
  }
  const [fx, fy, w] = HOLD[item]; hold = new Image(); hold.src = img('hand-' + item); hold.className = 'hand';
  await hold.decode().catch(() => {}); const h = w * hold.naturalHeight / hold.naturalWidth;
  hold.style.cssText = `left:${P.x - fx * w}px;top:${P.y + D - fy * h}px;width:${w}px`; body.append(hold);
  // ладонь сжимается: открытая рука уходит, рука с предметом появляется
  await Promise.all([anim(hold, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { d: 480 }), anim(hand, [{ opacity: 1 }, { opacity: 0 }], { d: 480 }), anim(fly, [{ opacity: 1 }, { opacity: 0 }], { d: 380 })]); fly.remove();
  haptic('light'); await wait(800);
  // рука уходит вниз вместе с предметом (чашку — плавно «на себя»: крупнее и вниз)
  if (item === 'coffee' || item === 'tea') await anim(hold, [{ transform: 'none' }, { transform: 'translate(0,-30px) scale(1.08)', offset: .3 }, { transform: 'translate(40px,900px) scale(1.5)' }], { d: 1300, e: 'cubic-bezier(.5,0,.7,.5)' }); else
  await anim(hold, [{ transform: 'none' }, { transform: 'translate(-60px,40px) rotate(-3deg)', offset: .25 }, { transform: 'translate(140px,1100px) rotate(10deg)' }], { d: 1000, e: 'cubic-bezier(.55,0,.75,.4)' });
  g.classList.add('done'); if (item !== 'coffee' && item !== 'tea') { const tab = S.querySelector('[data-tab=inventory]'); tab?.classList.remove('catch'); void tab?.offsetWidth; tab?.classList.add('catch'); } haptic('success');
  await wait(1300);
}

// ---------- монеты летят на счёт ----------
function fly(src, from, to, size, o = {}) {
  const e = document.createElement('img'); e.src = src; e.className = 'flyer'; e.style.cssText = `left:${from.x - from.w / 2}px;top:${from.y - from.h / 2}px;width:${from.w}px;height:${from.h}px`; S.append(e);
  const dx = to.x - from.x, dy = to.y - from.y, k = size / from.h, up = o.up ?? 130;
  return e.animate([{ transform: 'none' }, { transform: `translate(${dx * .25}px,${dy * .25 - up}px) scale(${o.mid ?? .8}) rotate(-8deg)`, offset: .35 }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(6deg)`, opacity: .9 }], { duration: ms(o.ms || 900), delay: ms(o.delay || 0), easing: 'cubic-bezier(.45,.05,.5,1)', fill: 'both' }).finished.then(() => e.remove());
}
export async function coins(a, b) {
  if (!a || !b) return; const f = at(a, S), to = at(b, S);
  await Promise.all([0, 1, 2, 3, 4, 5, 6].map(i => fly(img('coin'), { ...f, x: f.x + (i - 3) * 30, w: 54, h: 54 }, to, 34, { delay: i * 70, ms: 680, up: 70, mid: 1.15 })));
}
export function flash(i) { const e = S.querySelector(`#body .loc[data-b="${i}"]`); if (!e) return; e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); }
export function ping(el) { el?.animate([{ boxShadow: '0 0 0 0 rgba(86,224,160,.9)' }, { boxShadow: '0 0 0 26px rgba(86,224,160,0)' }], ms(900)); }
