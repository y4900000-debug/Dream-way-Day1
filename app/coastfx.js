// «Золотой берег»: живые предметы, перенесено из рабочего магазина резиденций.
// Одна сетка WebGL гнёт слои фигур (змей, павлины, гидроплан, робот, дельфины…),
// холст поверх участка рисует воду, огонь, мяч, пловцов, пламя дракона, винт.
// Координаты файлов движения — панорама магазина; на нашей карте они в S раз больше.
export const S = 1.72449;

const fr = x => x - Math.floor(x), rnd = (i, c) => fr(Math.sin(i * 127.1 + c * 311.7 + 7.3) * 43758.5453), ez = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const shape = (s, u) => s ? (u < .16 ? ez(u / .16) : u < .46 ? 1 + .05 * Math.sin((u - .16) * 42) : u < .62 ? 1 - ez((u - .46) / .16) : 0) : Math.sin(u * 6.2832);
const HEAD = t => { const u = fr(t / 11); return u < .24 ? 0 : u < .29 ? ez((u - .24) / .05) : u < .42 ? 1 : u < .47 ? 1 + ez((u - .42) / .05) : u < .72 ? 2 : u < .77 ? 2 - ez((u - .72) / .05) : u < .9 ? 1 : u < .95 ? 1 - ez((u - .9) / .05) : 0; };
const img = s => { const o = { im: new Image(), t: null }; o.im.src = s; return o; };

let V;   // общий WebGL-холст для всех фигур
function gl() {
  if (V !== undefined) return V;
  const c = document.createElement('canvas'); c.width = c.height = 900;
  const g = c.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!g) return V = null;
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram();
  g.attachShader(p, sh(g.VERTEX_SHADER, `attribute vec2 g;uniform vec4 B,Q;uniform vec4 P[8],K[8],W[8];uniform float N;varying vec2 uv;varying float oy;
vec2 rt(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
void main(){vec2 q=Q.xy+g*Q.zw;uv=g;for(int i=0;i<8;i++){if(float(i)>=N)break;vec4 p=P[i],k=K[i],w=W[i];vec2 v=q-p.xy,d=p.zw;
if(k.w<2.5){float s=dot(v,d)/k.x,m=1.-smoothstep(k.z*.85,k.z*1.15,abs(d.x*v.y-d.y*v.x));if(k.w<1.5){m*=smoothstep(0.,k.y,s);q=p.xy+rt(v,w.x*m*(1.+w.y*clamp(s,0.,1.4)));}else q+=d*w.x*m*clamp(s,0.,1.);}
else if(k.w<3.5){float a=atan(d.x*v.y-d.y*v.x,dot(d,v));a=a*mix(1.,.13,smoothstep(0.,.6,w.x))+w.z*smoothstep(.36,1.,w.x);q=p.xy+rt(d,a)*length(v)*(1.-.08*w.x);}
else if(k.w<4.5)q=p.xy+rt(v,w.x);else q=p.xy+rt(v,w.x)*w.y+w.zw;}
oy=q.y;vec2 z=(q-B.xy)/B.zw*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);}`));
  g.attachShader(p, sh(g.FRAGMENT_SHADER, `precision mediump float;uniform sampler2D t;uniform float al,cy;varying vec2 uv;varying float oy;void main(){gl_FragColor=texture2D(t,uv)*al*(1.-smoothstep(cy-5.,cy+4.,oy+1.6*sin(uv.x*40.)));}`));
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return V = null; g.useProgram(p);
  const n = 36, a = [], e = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) a.push(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * (n + 1) + x; e.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.STATIC_DRAW);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(e), g.STATIC_DRAW);
  const l = g.getAttribLocation(p, 'g'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  g.enable(g.BLEND); g.enable(g.SCISSOR_TEST); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  const u = {}; for (const k of ['B', 'Q', 'P', 'K', 'W', 'N', 'al', 'cy']) u[k] = g.getUniformLocation(p, k);
  return V = { c, g, u, len: e.length };
}
function bindT(o) {
  const g = V.g; if (!o) return false;
  if (!o.t) { if (!o.im.complete || !o.im.naturalWidth) return false; o.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, o.im);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); }
  g.bindTexture(g.TEXTURE_2D, o.t); return true;
}
function pack(l, t) {
  const P = new Float32Array(32), K = new Float32Array(32), W = new Float32Array(32); let n = 0, cy = 1e6;
  for (const o of l.o) { const v = o[8] + o[9] * shape(o[12], fr(t / o[13] + o[14])); P.set([o[1], o[2], o[3], o[4]], n * 4); K.set([o[5], o[6], o[7], o[0]], n * 4); W.set([v, o[10], o[11], 0], n * 4); n++; }
  if (l.j) { const j = l.j, u = fr(t / j.T + j.ph) * j.T / 1.7; if (u > 1) return null; const e = u, x = j.x0 + (j.x1 - j.x0) * e, y = j.wy - j.cy + 34 - (j.h + 34) * 4 * e * (1 - e) * .93, sl = Math.atan2(-(1 - 2 * e) * (j.h + 34) * 3.7, Math.abs(j.x1 - j.x0));
    P.set([j.cx, j.cy, 1, 0], 0); K.set([1, 0, 999, 6], 0); W.set([-sl - .72, j.s, x, y], 0); n = 1; cy = j.wy; }
  if (l.c) cy = l.c; return { P, K, W, n, cy };
}
// эффекты на холсте
const blobs = {};
const blob = (k, st) => { if (!blobs[k]) { const c = blobs[k] = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); st.forEach(([o, s]) => g.addColorStop(o, s)); x.fillStyle = g; x.fillRect(0, 0, 48, 48); } return blobs[k]; };
const F1 = () => blob('a', [[0, 'rgba(255,244,190,.95)'], [.35, 'rgba(255,190,60,.7)'], [1, 'rgba(255,90,0,0)']]), F2 = () => blob('b', [[0, 'rgba(255,170,50,.75)'], [.5, 'rgba(240,80,10,.4)'], [1, 'rgba(200,20,0,0)']]);
const puff = (x, s, X, Y, r, a) => { x.globalAlpha = a; x.drawImage(s, X - r, Y - r, r * 2, r * 2); };
const lerpL = (L, s) => { const n = L.length - 1, k = Math.min(n - 1, Math.floor(s * n)), f = s * n - k; return [L[k][0] + (L[k + 1][0] - L[k][0]) * f, L[k][1] + (L[k + 1][1] - L[k][1]) * f]; };
const water = '#fff';
const drops = (x, X, Y, n, c, u, R, h) => { x.fillStyle = water; for (let i = 0; i < n; i++) { const a = rnd(i, c) * 6.283, q = .35 + .65 * rnd(i + 31, c), T = u * (1.05 + .5 * rnd(i + 7, c)); if (T > 1) continue; x.globalAlpha = .9 * (1 - T * .6); x.beginPath(); x.arc(X + Math.cos(a) * R * q * T, Y + Math.sin(a) * R * .4 * q * T - h * q * 4 * T * (1 - T), .7 + rnd(i + 3, c) * 1.1, 0, 6.3); x.fill(); } };
const ok = o => o && o.im.complete && o.im.naturalWidth ? o.im : null;
const FXK = {
  jet(x, e, t) { x.fillStyle = water; for (let i = 0; i < 34; i++) { const T = .95 + .5 * rnd(i, 1), q = t / T + rnd(i, 2), c = Math.floor(q), u = q - c, s = rnd(i + 9, c), dx = (rnd(i + 5, c) - .5) * 2 * e.w, h = e.h * (.98 - .5 * Math.abs(dx) / e.w) * (.75 + .3 * s); x.globalAlpha = (1 - u * u) * .85; x.beginPath(); x.arc(e.p[0] + dx * u, e.p[1] + Math.abs(dx) * u * .12 - h * 4 * u * (1 - u), .65 + s * .95, 0, 6.3); x.fill(); }
    for (let k = 0; k < 2; k++) { const u = fr(t / 1.6 + k / 2); x.globalAlpha = .4 * (1 - u); x.strokeStyle = water; x.lineWidth = .9; x.beginPath(); x.ellipse(e.p[0], e.p[1], e.w * (.3 + u * .8), e.w * (.3 + u * .8) * .42, 0, 0, 6.3); x.stroke(); } },
  fall(x, e, t) { x.strokeStyle = water; x.lineCap = 'round'; for (let i = 0; i < e.n; i++) { const T = .55 + .45 * rnd(i, 3), q = t / T + rnd(i, 4), c = Math.floor(q), u = q - c, s = rnd(i, c), a = lerpL(e.t, s), b = lerpL(e.b, s), v = u * u * .55 + u * .45, v2 = Math.max(0, v - .2);
    x.globalAlpha = .75 * Math.min(1, u * 5) * (1 - u * .45); x.lineWidth = e.w * (.6 + .7 * rnd(i + 2, c)); x.beginPath(); x.moveTo(a[0] + (b[0] - a[0]) * v2, a[1] + (b[1] - a[1]) * v2); x.lineTo(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v); x.stroke();
    if (u > .82 && i % 2) { x.globalAlpha = .6; x.fillStyle = water; x.beginPath(); x.arc(b[0] + (rnd(i + 8, c) - .5) * 5, b[1] - rnd(i + 4, c) * 5 * (u - .82) * 8, .9, 0, 6.3); x.fill(); } } },
  fire(x, e, t) { x.globalCompositeOperation = 'lighter'; const [X, Y] = e.p; for (let i = 0; i < 16; i++) { const T = .5 + .35 * rnd(i, 5), q = t / T + rnd(i, 6), c = Math.floor(q), u = q - c, s = (rnd(i, c) - .5) * e.w * (1 - u * .75), sw = Math.sin(t * 7 + i + u * 5) * e.w * .13 * u; puff(x, i % 3 ? F1() : F2(), X + s + sw, Y - e.h * u * (.72 + .4 * rnd(i + 1, c)), e.w * (.52 - .36 * u), .62 * (1 - u) * Math.min(1, u * 7)); }
    x.fillStyle = '#ffd27a'; for (let i = 0; i < 4; i++) { const q = t / 1.4 + i / 4, c = Math.floor(q), u = q - c; x.globalAlpha = (1 - u) * .9; x.beginPath(); x.arc(X + (rnd(i, c) - .5) * e.w * 1.4 + Math.sin(u * 9 + i) * 2, Y - e.h * (.6 + u * .9), .75, 0, 6.3); x.fill(); } x.globalCompositeOperation = 'source-over'; },
  ball(x, e, t) { const q = t / 1.05, c = Math.floor(q), u = q - c, A = c % 2 ? e.b : e.a, B = c % 2 ? e.a : e.b, z = (rnd(c, 3) - .5) * 12, at = u => [A[0] + (B[0] - A[0]) * u + z * Math.sin(u * 3.14) * .4, A[1] + (B[1] - A[1]) * u + z * Math.sin(u * 3.14) * .3], g = at(u), H_ = 15 + 7 * rnd(c, 1);
    x.globalAlpha = .28; x.fillStyle = '#000'; x.beginPath(); x.ellipse(g[0], g[1] + 13, 2.2, 1, 0, 0, 6.3); x.fill();
    for (let k = 5; k >= 0; k--) { const v = Math.max(0, u - k * .028), p = at(v); x.globalAlpha = k ? .32 - .05 * k : 1; x.fillStyle = k ? '#f4ff9a' : '#e6ff2e'; x.beginPath(); x.arc(p[0], p[1] - H_ * 4 * v * (1 - v), k ? 1.5 : 2.05, 0, 6.3); x.fill(); } },
  swim(x, e, t, spr) { const q = t / e.T + e.who * .37 + .2, c = Math.floor(q), s = (q - c) * e.T, [a, b] = [e.a, e.b], k = ['man', 'woman', 'ball'][(c + e.who) % 3], m = ok(spr[k]), D = .85;
    if (m && s < D + .22) { const u = Math.min(1, s / D), X = a[0] + (b[0] - a[0]) * u, Y = a[1] + (b[1] - a[1]) * (u * u * .75 + u * .25) - 15 * 4 * u * (1 - u) * .6 + Math.max(0, s - D) * 120, h = k === 'ball' ? 21 : 29, w = h * m.width / m.height;
      x.save(); x.beginPath(); x.rect(X - 60, Y - 120, 120, 120 + b[1] + 2 - Y); x.clip(); x.globalAlpha = Math.min(1, s / .12); x.translate(X, Y - 4); x.rotate((k === 'ball' ? u * 5.2 : .5 - u * 1.05) * (b[0] < a[0] ? -1 : 1)); x.drawImage(m, -w / 2, -h / 2, w, h); x.restore(); }
    const v = (s - D) / .95; if (v > 0 && v < 1) { const m2 = ok(spr.splash); if (m2) { const h = 30 * Math.sin(Math.min(1, v * 1.15) * 3.14) ** .7 || 0, w = 22 + 30 * v; x.globalAlpha = .9 * (1 - v); x.drawImage(m2, b[0] - w / 2, b[1] + 4 - h, w, h); }
      drops(x, b[0], b[1], 22, c, v, 34, 30); for (let i = 0; i < 2; i++) { const r = (v + i * .25) * 30; x.globalAlpha = .6 * (1 - v); x.strokeStyle = water; x.lineWidth = 1.2; x.beginPath(); x.ellipse(b[0], b[1] + 3, r, r * .4, 0, 0, 6.3); x.stroke(); } } },
  dragon(x, e, t) { const s = fr(t / e.T) * e.T; if (s > 2.5) return; const [X, Y] = e.p; x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const b = i / 46 * 1.6, u = (s - b) / .8; if (u < 0 || u > 1) continue; const c = Math.floor(t / e.T), d = 104 * (1 - (1 - u) * (1 - u)), y = d * .34 + (rnd(i, c) - .5) * 26 * u - 9 * u * u; puff(x, i % 3 ? F1() : F2(), X - d, Y + y, 4 + 20 * u, .85 * (1 - u)); } x.globalCompositeOperation = 'source-over'; },
  spout(x, e, t) { const s = fr(t / e.T) * e.T; if (s > 2.3) return; const c = Math.floor(t / e.T); x.fillStyle = water; for (let i = 0; i < 70; i++) { const u = (s - i / 70 * 1.1) / 1.15; if (u < 0 || u > 1) continue; const d = (rnd(i, c) - .5) * 2, h = 52 * (.7 + .4 * rnd(i + 4, c)); x.globalAlpha = .8 * (1 - u); x.beginPath(); x.arc(e.p[0] + d * 20 * u, e.p[1] - h * 3.2 * u * (1 - u * .93), .8 + 2.3 * u, 0, 6.3); x.fill(); } },
  foam(x, e, t) { x.strokeStyle = water; x.lineCap = 'round'; for (let i = 0; i < 16; i++) { const s = i / 15, u = fr(t / 2.2 + rnd(i, 2)); x.globalAlpha = .5 * Math.sin(u * 3.14); x.lineWidth = 1.3; const X = e.a[0] + (e.b[0] - e.a[0]) * s, Y = e.a[1] + 3 * Math.sin(s * 3.14) + u * 4; x.beginPath(); x.ellipse(X, Y, 5 + 4 * u, 1.6, 0, .2, 2.9); x.stroke(); } },
  ring(x, e, t) { for (let k = 0; k < 2; k++) { const u = fr(t / 2.4 + k / 2); x.globalAlpha = .55 * (1 - u); x.strokeStyle = water; x.lineWidth = 1.1; x.beginPath(); x.ellipse(e.p[0], e.p[1], 3 + e.w * u, (3 + e.w * u) * .4, 0, 0, 6.3); x.stroke(); } },
  prop(x, e, t) { const A = [(e.b[0] - e.a[0]) / 2, (e.b[1] - e.a[1]) / 2], B = [-A[1] * .5, A[0] * .5], [X, Y] = e.p, pt = a => [X + A[0] * Math.cos(a) + B[0] * Math.sin(a), Y + A[1] * Math.cos(a) + B[1] * Math.sin(a)];
    x.beginPath(); for (let k = 0; k <= 24; k++) { const p = pt(k / 24 * 6.283); k ? x.lineTo(...p) : x.moveTo(...p); } x.globalAlpha = 1; x.fillStyle = 'rgba(235,240,245,.2)'; x.fill(); x.strokeStyle = 'rgba(235,240,245,.35)'; x.lineWidth = .8; x.stroke();
    const a = t * 2.6; for (let k = 0; k < 3; k++) { x.globalAlpha = .85 - .3 * k; x.strokeStyle = '#4b4a4c'; x.lineWidth = 2; const p = pt(a - k * .11), q = pt(a - k * .11 + 3.1416); x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = '#8d9298'; x.beginPath(); x.arc(X, Y, 2.4, 0, 6.3); x.fill(); },
};

// предметы, которые двигаются целиком (CSS): шар взлетает, лодки качаются, надувное покачивается
export const motion = id => /balloon$/.test(id) ? 'mv-fly' : /airship$/.test(id) ? 'mv-fly2' : /float$/.test(id) ? 'mv-bob' : /^(cat|yacht|jets|sub|boat2?|solar|mega|sail|plane|trimaran)$/.test(id) ? 'mv-sail' : '';

export function initFX(ver) {
  const cache = {}; let raf = 0, run = null;
  const load = style => cache[style] ??= fetch(`data/move-${style}.json?v=${ver}`).then(r => r.json()).then(m => { m.spr = {}; for (const k in m.sprites) m.spr[k] = img(m.sprites[k]); return m; }).catch(() => null);
  function stop() { cancelAnimationFrame(raf); run = null; }
  // world — div карты в пикселях карты; style — чья резиденция; on(id) — стоит ли предмет на участке; pic(id) — картинка предмета
  async function mount(world, style, on, pic) {
    stop(); const m = await load(style); if (!m || !world.isConnected) return;
    const pre = style + '-', key = id => id.startsWith(pre) ? id.slice(pre.length) : id.startsWith('villa-') ? 'villa' : id;
    const [X, Y, W] = m.f, T = W * 16 / 9, v = gl(), pups = [];
    if (v) for (const id in m.items) { const k = key(id); if (!on(k)) continue; const it = m.items[id], b = it.b, el = world.querySelector(`img.itl[data-it="${k}"]`); if (!el) continue;
      const c = document.createElement('canvas'), kk = Math.min(1.4, 900 / b[2], 900 / b[3]); c.width = Math.round(b[2] * kk); c.height = Math.round(b[3] * kk); c.className = 'co-pup';
      c.style.cssText = `left:${b[0] * S}px;top:${b[1] * S}px;width:${b[2] * S}px;height:${b[3] * S}px;z-index:${el.style.zIndex}`; el.after(c);
      for (const l of it.L) l.td ??= img(l.d || pic(k)); pups.push({ k, it, c, x: c.getContext('2d'), el, ok: false }); }
    const fx = m.fx.filter(e => on(key(e.id)) || (e.k === 'swim' && on(key(e.id))));
    let f = null; if (fx.length || pups.some(p => p.it.L.some(l => l.j))) { f = document.createElement('canvas'); f.className = 'co-fxc'; f.width = 1300; f.height = Math.round(1300 * 16 / 9);
      f.style.cssText = `left:${X * S}px;top:${Y * S}px;width:${W * S}px;height:${T * S}px`; world.append(f); }
    const me = run = {}; let last = 0, cost = 0, turn = 0;
    const tick = now => { if (run !== me || !world.isConnected) return; raf = requestAnimationFrame(tick); if (now - last < 32) return; last = now; const t = now / 1000;
      if (v && pups.length) { const { g, u, c, len } = v, t0 = performance.now(), st = cost > 24 ? 3 : cost > 12 ? 2 : 1; turn++; let n = 0;
        for (const p of pups) { if (p.ok && (n++ + turn) % st) continue; const b = p.it.b, w = p.c.width, h = p.c.height; let good = true;
          g.viewport(0, c.height - h, w, h); g.scissor(0, c.height - h, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform4f(u.B, ...b);
          for (const l of p.it.L) { const s = pack(l, t); if (!s) continue; let a = 1; if (l.m != null) { a = Math.max(0, 1 - Math.abs(HEAD(t) - l.m)); if (!a) continue; }
            g.uniform4fv(u.P, s.P); g.uniform4fv(u.K, s.K); g.uniform4fv(u.W, s.W); g.uniform1f(u.N, s.n); g.uniform1f(u.cy, s.cy);
            if (l.m != null) g.blendFunc(g.ONE, g.ONE); else g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
            if (bindT(l.td)) { g.uniform4f(u.Q, ...l.db); g.uniform1f(u.al, a); g.drawElements(g.TRIANGLES, len, g.UNSIGNED_SHORT, 0); } else good = false; }
          if (good || p.ok) { if (!p.ok) { p.ok = true; p.el.classList.add('pz'); } p.x.clearRect(0, 0, w, h); p.x.drawImage(c, 0, 0, w, h, 0, 0, w, h); } }
        cost = cost * .95 + (performance.now() - t0) * st * .05; }
      if (f) { const x = f.getContext('2d'), k = f.width / W; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, f.width, f.height); x.setTransform(k, 0, 0, k, -X * k, -Y * k);
        for (const e of fx) { x.save(); FXK[e.k](x, e, t, m.spr); x.restore(); }
        for (const p of pups) for (const l of p.it.L) if (l.j) { const j = l.j, q = t / j.T + j.ph, c = Math.floor(q), s = (q - c) * j.T / 1.7;   // всплески дельфинов
          for (const [m0, xx] of [[.17, .13], [.83, .87]]) { const w = 1 - Math.abs(s - m0) / .17; if (w > 0) { x.fillStyle = water; for (let n = 0; n < 16; n++) { const a = rnd(n, c) * 6.283, R = (8 + 15 * rnd(n + 5, c)) * (.6 + .4 * w); x.globalAlpha = .75 * w * (.5 + .5 * rnd(n + 9, c)); x.beginPath(); x.ellipse(j.cx + j.x0 + (j.x1 - j.x0) * xx + Math.cos(a) * R, j.wy + Math.sin(a) * R * .3, 2.2 + 2.6 * rnd(n + 2, c), 1.2 + rnd(n + 3, c), 0, 0, 6.3); x.fill(); } } }
          for (const [u0, xx] of [[.13, .13], [.87, .87]]) { const vv = (s - u0) / .5; if (vv > 0 && vv < 1) { const PX = j.cx + j.x0 + (j.x1 - j.x0) * xx; drops(x, PX, j.wy, 18, c + u0 * 50, vv, 30, 26); x.globalAlpha = .5 * (1 - vv); x.strokeStyle = water; x.lineWidth = 1.2; x.beginPath(); x.ellipse(PX, j.wy, 8 + 26 * vv, 3 + 9 * vv, 0, 0, 6.3); x.stroke(); } } } } };
    raf = requestAnimationFrame(tick);
  }
  return { mount, stop };
}
