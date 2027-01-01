// Живые персонажи: картинка остаётся той же, шейдер чуть сдвигает её точки — дыхание, голова, веки и губы под текст.
// Координаты — в точках картинки npc-*.webp. mouth: центр и полуширина рта, curve — насколько уголки выше середины, tilt — наклон, chin — низ подбородка, open — раскрытие.
const RIG = {
  monica: { mouth: [225, 140, 13], curve: 3, tilt: .1, chin: 157, open: 5.4, eyes: [213, 107, 10.5, 5, 242, 108, 7.5, 4.5], neck: [217, 173], head: [214, 104, 58], arm: 0, hair: 0, gap: 3, glow: .6, tap: [0, 0, 0, 0] },
  andre: { mouth: [285, 149.5, 17], curve: 4, tilt: 0, chin: 173, open: 6.2, eyes: [268, 113, 10, 4.5, 299, 113, 8, 4.5], neck: [272, 178], head: [278, 115, 66], arm: 7, hair: 0, gap: 1.5, glow: 0 },
  anna: { mouth: [265, 171.3, 13], curve: 1, tilt: .03, chin: 194, open: 6.5, eyes: [250, 139, 10, 4.5, 281, 139, 8, 4.5], neck: [246, 202], head: [250, 135, 70], arm: 0, hair: 2.5, gap: 3.2, glow: .5 },
  mike: { mouth: [226, 168, 17.5], curve: 7, tilt: .02, chin: 190, open: 6, eyes: [0, 0, 0, 0, 0, 0, 0, 0], neck: [222, 198], head: [222, 125, 68], arm: 0, hair: 0, gap: 3, glow: 0 },
  kati: { mouth: [281, 183.4, 18], curve: 12, tilt: .04, chin: 204, open: 6, eyes: [266, 138, 12, 5, 0, 0, 0, 0], neck: [282, 212], head: [282, 150, 72], arm: 0, hair: 3, gap: 4.5, glow: 0 },
};
// образы на другие дни: лицо чуть иначе стоит в кадре, поэтому у них свои точки
// новые образы iМоники 29.12: у каждого своё положение лица
const MO = (m, c, e, nk, hd) => ({ ...RIG.monica, mouth: m, chin: c, eyes: e, neck: nk, head: hd });
RIG['monica-2'] = MO([222, 142, 12.5], 157, [208, 110, 10.5, 5, 237, 111, 7.5, 4.5], [215, 176], [212, 108, 58]);
RIG['monica-3'] = MO([232, 155, 12.5], 171, [215, 120, 10.5, 5, 243, 122, 7.5, 4.5], [214, 187], [222, 118, 58]);
RIG['monica-4'] = MO([238, 173, 12.5], 187, [222, 138, 10.5, 5, 250, 138, 7.5, 4.5], [220, 200], [230, 135, 58]);
RIG['monica-5'] = MO([220, 140, 12.5], 157, [208, 110, 10.5, 5, 238, 110, 7.5, 4.5], [208, 176], [210, 108, 58]);
RIG['andre-2'] = { ...RIG.andre, mouth: [300, 176, 15], curve: 3.4, chin: 200, eyes: [272, 150, 9.5, 4.2, 308, 149, 8, 4.2], neck: [292, 208], head: [292, 150, 64], arm: 3 };   // 01.01: образ 1 с голограммой
RIG['anna-2'] = { ...RIG.anna, mouth: [247, 188, 11], chin: 205, eyes: [230, 160, 9, 4, 260, 161, 8, 4], neck: [245, 215], head: [245, 160, 56] };
RIG['mike-4'] = { ...RIG.mike, mouth: [274, 204, 16], chin: 230, eyes: [255, 172, 9, 4, 287, 171, 8, 4], neck: [272, 240], head: [272, 175, 60] };
RIG['mike-4h'] = { ...RIG.mike, mouth: [255, 192, 16], chin: 220, eyes: [0, 0, 0, 0, 0, 0, 0, 0], neck: [257, 230], head: [257, 165, 60] };
RIG['mike-7h'] = RIG['mike-4h'];   // третий день: на приёмке вилл тот же Майк в каске с планшетом, что и во втором
RIG.kati = { ...RIG.kati, mouth: [275, 186, 15.5], curve: 8, open: 3.6, chin: 203, eyes: [261, 145, 10, 4.5, 298, 146, 9, 4.5], neck: [278, 215], head: [278, 150, 60] };   // без подмигивания
RIG['kati-2'] = { ...RIG.kati, mouth: [275, 182.5, 15.5], chin: 199, eyes: [262, 145, 10, 4.5, 298, 145, 9, 4.5] };
RIG['kati-3'] = { ...RIG.kati, mouth: [282, 182, 15.5], chin: 198, eyes: [270, 142, 10, 4.5, 306, 144, 9, 4.5], neck: [286, 212], head: [286, 148, 58] };
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D img;uniform vec2 size,neck;uniform vec3 mouth,head;uniform vec4 e1,e2,k,tap;uniform float t,talk,blink,nod,arm,hair,glow,gap;
// k: кривизна, наклон, подбородок, раскрытие рта сейчас
float ell(vec2 p,vec4 e){float u=(p.x-e.x)/max(e.z,.01);return e.z>0.&&abs(u)<1.?sqrt(1.-u*u):0.;}
vec2 lid(vec2 p,vec4 e){float h=ell(p,e);if(h<=0.||blink<.01)return p;float top=e.y-e.w*h,a=top-gap,L=top+2.*e.w*h*blink;if(p.y>a&&p.y<L)p.y=a+(p.y-a)*(top+.8-a)/(L-a);return p;}
void main(){vec2 p=v*size;float H=size.y;
 float up=clamp((H*.97-p.y)/(H*.97),0.,1.);
 p.x-=sin(t*.62)*4.*up*up;                                             // перенос веса, едва заметно
 float br=sin(t*1.75);p.y+=br*3.4*smoothstep(H*.46,H*.2,p.y);          // дыхание: плечи
 float ch=smoothstep(H*.16,H*.24,p.y)*smoothstep(H*.4,H*.3,p.y);p.x-=(p.x-neck.x)*.012*br*ch;
 float side=abs(p.x-neck.x);float ar=smoothstep(95.,230.,side)*smoothstep(H*.5,H*.4,p.y);p.y+=arm*ar*(sin(t*1.1+sign(p.x-neck.x)*.7)+talk*1.2*sin(t*3.1));
 float away=smoothstep(head.z*.75,head.z*2.2,distance(p,head.xy))*smoothstep(H*.5,H*.36,p.y)*smoothstep(H*.02,H*.1,p.y)*smoothstep(head.z*1.,head.z*1.7,abs(p.x-head.x)); // только кончики волос по бокам
 p.x+=hair*away*sin(t*1.3+p.y*.028);p.y+=hair*.5*away*sin(t*1.7+p.x*.03);
 float hd=1.-smoothstep(neck.y-16.,neck.y+18.,p.y);                     // голова: наклон и кивок
 float an=(.022*sin(t*.83+1.)+.016*talk*sin(t*2.3))*hd;vec2 q=p-neck;p=neck+vec2(q.x+an*q.y,q.y-an*q.x);p.y-=(nod*3.4+sin(t*.47)*1.2)*hd;
 p=lid(p,e1);p=lid(p,e2);
 float tp=tap.w>0.?smoothstep(tap.z,0.,distance(p,tap.xy)):0.;p.y-=tap.w*tp*step(fract(t*.28),.42)*abs(sin(t*10.)); // пальцы стучат по планшету
 float u=(p.x-mouth.x)/mouth.z,in_=clamp(1.-u*u,0.,1.),seam=mouth.y-k.x*min(u*u,1.6)+k.y*(p.x-mouth.x);float A=k.w*sqrt(in_);
 float dark=0.,wide=1.-smoothstep(1.,2.3,abs(u));
 if(p.y>seam&&p.y<k.z+26.){
  if(p.y<seam+A){dark=smoothstep(0.,1.6,p.y-seam)*smoothstep(0.,1.2,seam+A-p.y)*smoothstep(.3,2.,A);p.y=seam-.4;}
  else{float y=p.y,r=smoothstep(seam,k.z,y),d=mix(A,k.w*.85*wide,r)*(1.-smoothstep(k.z,k.z+26.,y));p.y=max(seam+.2,y-d);}
 }
 vec2 uv=p/size;vec4 c=texture2D(img,uv);if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)c=vec4(0.);
 c.rgb=mix(c.rgb,vec3(.16,.035,.045)*c.a,dark*.94);
 float g=smoothstep(.06,.3,c.g-max(c.r,c.b*.82));c.rgb*=1.+glow*g*.55*sin(t*2.4);
 gl_FragColor=c;}`;

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl, cv, prog, loc = {}, cur = '', raf = 0, t0 = performance.now(), dead = calm, want = 0, open = 0, nod = 0, talkF = 0, next = 2, blinkAt = -1;
const tex = {}, src = {};
function init() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { dead = true; return; }
  cv.addEventListener('webglcontextlost', () => { dead = true; cancelAnimationFrame(raf); if (cv.parentNode && src[cur]) cv.replaceWith(src[cur].cloneNode()); });
  const sh = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['size', 'neck', 'mouth', 'head', 'e1', 'e2', 'k', 'tap', 't', 'talk', 'blink', 'nod', 'arm', 'hair', 'glow', 'gap']) loc[n] = gl.getUniformLocation(prog, n);
}
function texture(who, im) {
  if (tex[who]) return gl.bindTexture(gl.TEXTURE_2D, tex[who]);
  gl.bindTexture(gl.TEXTURE_2D, tex[who] = gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
function step(t) {
  open += (want - open) * .42; talkF += ((want > 0 ? 1 : 0) - talkF) * .05; nod += (want * talkF - nod) * .14;
  if (t > next) { blinkAt = t; next = t + 2.2 + Math.random() * 3.4; }
  const b = blinkAt < 0 ? 0 : (t - blinkAt) / .2; return b >= 0 && b < 1 ? Math.sin(b * Math.PI) : 0;
}
function paint(t) {
  const r = RIG[cur], w = cv.width, h = cv.height, blink = step(t);
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(loc.size, w, h); gl.uniform2fv(loc.neck, r.neck); gl.uniform3fv(loc.mouth, r.mouth); gl.uniform3fv(loc.head, r.head); gl.uniform4fv(loc.e1, r.eyes.slice(0, 4)); gl.uniform4fv(loc.e2, r.eyes.slice(4)); gl.uniform4fv(loc.tap, r.tap || [0, 0, 0, 0]);
  gl.uniform4f(loc.k, r.curve, r.tilt, r.chin, r.open * open); for (const [n, x] of [['t', t], ['talk', talkF], ['blink', blink], ['nod', nod], ['arm', r.arm], ['hair', r.hair], ['glow', r.glow], ['gap', r.gap]]) gl.uniform1f(loc[n], x);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
let lastF = 0;
function loop(now) { raf = requestAnimationFrame(loop); if (document.hidden || !cv.isConnected || now - lastF < 24) return; lastF = now; paint((now - t0) / 1000); }

// оживить картинку персонажа: <img> меняется на холст того же вида
export function alive(el, who) {
  who = el?.getAttribute?.('src')?.match(/npc-([\w-]+)\.webp/)?.[1] || who; if (who && !RIG[who]) RIG[who] = RIG[who.split('-')[0]];
  if (dead || !el || !RIG[who]) return;
  const go = im => {
    if (!el.isConnected || dead) return;
    try { if (!gl) init(); if (dead) return; if (cv.width !== im.naturalWidth || cv.height !== im.naturalHeight) { cv.width = im.naturalWidth; cv.height = im.naturalHeight; } texture(who, im); cur = who; cv.getAnimations().forEach(a => a.cancel()); cv.style.cssText = '';   // холст общий для всех: сбрасываем следы прошлых анимаций (например, ухода Майка)
     paint((performance.now() - t0) / 1000); el.replaceWith(cv); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
    catch (e) { dead = true; console.warn('анимация персонажей выключена', e); }
  };
  if (src[who]) return go(src[who]);
  const im = new Image(); im.src = el.getAttribute('src'); im.decode().then(() => go(src[who] = im), () => {});
}
// губы под печатаемый текст: гласные открывают рот шире, согласные уже, знаки препинания закрывают
const WIDE = { а: 1, я: 1, о: .85, ё: .85, э: .75, е: .65, ы: .5, и: .42, у: .5, ю: .5, a: 1, o: .85, e: .65, i: .42, u: .5, y: .5 };
export function mouth(ch) { want = !ch || /[\s.,!?…:;—»«()]/.test(ch) ? 0 : WIDE[ch.toLowerCase()] ?? (/[мбпmbp]/i.test(ch) ? .02 : .24); }
// для проверки: кадр с заданным ртом и веками
export function snap(o, b) { const k = [want, open, blinkAt, next]; const t = (performance.now() - t0) / 1000; want = open = o; next = 1e9; blinkAt = b ? t - .1 : -1; paint(t); const u = cv.toDataURL(); [want, open, blinkAt, next] = k; return u; }

// ---------- кадры вечера: Кэти на большой картинке ----------
// Поверх картинки ложится холст размером с Кэти. Точки — в пикселях кадра 1170×2080.
// m: центр линии рта, полуширина, насколько уголки выше середины, наклон, низ подбородка. l, r: глаз (x, y, полуширина, полувысота, наклон). s: предмет в руке (точка, вокруг которой качается, центр, радиусы).
const BIG = { l: [604, 521, 33, 13, .28], r: [724, 540, 29, 12, -.05] }, SOFA = { l: [624, 607, 10.5, 4.2, .28], r: [662, 613, 9, 3.8, -.05] };
const SCN = {
  k08: { ...BIG, m: [646, 661, 58, 14.6, .145, 735] }, k09: { l: [599, 529, 34, 13, .28], r: [719.6, 548, 28, 11, -.05], m: [643, 660.5, 57, 12.5, .22, 738] }, k11: { l: [604, 524, 33, 13, .28], r: [723.7, 543.5, 28, 11, -.05], m: [645, 657, 58, 13, .205, 735] },
  k17: { ...BIG, m: [648, 674, 70, 42, .12, 741] }, k18: { ...BIG, m: [649, 655.5, 61, 11, .176, 732] }, k20: { l: BIG.l, m: [651, 666, 71, 40, .078, 740] }, k25: { ...BIG },
  f41: { ...BIG, m: [648, 657.8, 58, 13.7, .146, 734] }, f42: { ...BIG, m: [652, 664, 59, 20, .09, 735] },
  k02: { l: [623, 607.5, 10.5, 4.2, .28], r: [661.7, 612.7, 9, 3.8, -.05], m: [640.7, 649.3, 17.5, 4.3, .153, 671.7] }, k03k: { ...SOFA, m: [638.7, 648.7, 18, 4.3, .153, 671] }, f39: { ...SOFA, l: [625, 607, 10.5, 4.2, .28], m: [640, 650, 17.5, 3.7, .137, 671.7] },
  f40: { l: [624, 603.3, 10.5, 4.4, .28], r: [662.7, 610, 9, 4, -.05], m: [638.3, 648.3, 18, 7, .167, 670] }, k06: { ...SOFA, l: [625.3, 606, 10.5, 4.2, .28], m: [639.3, 651.3, 18.5, 7.5, .173, 672] }, k07: { ...SOFA, l: [625.3, 606, 10.5, 4.2, .28], m: [639, 648.6, 18.5, 3.5, .155, 671.7] },
  k16: { l: [691.7, 623.7, 10.5, 4.2, .28], r: [732.7, 631.3, 9, 4, -.05], m: [705.7, 670, 18, 2.5, .197, 686] }, k14: { l: [474.3, 705.7, 9, 3.8, .15], r: [509, 705.7, 8, 3.6, 0], m: [493, 749, 19, 8.7, .04, 772.7] }, k13: { l: [499.4, 705.3, 7, 3.6, .1], c: [478, 720, 18] },
  k01: { l: [573.3, 1019.3, 8.5, 4, .25], r: [607, 1023.7, 8, 3.8, 0], m: [587, 1056.2, 17, 2.8, .097, 1076.7], s: [467, 1385, 472, 1478, 58, 92, .02] }, f46: { l: [603, 1013.3, 8.5, 3.9, .2], r: [637.7, 1016.3, 8, 3.8, 0], m: [616.7, 1052.5, 17, 6.8, .13, 1069.7], s: [476, 1403, 477, 1452, 62, 66, .03] }, k26: { l: [605.3, 1020.9, 8, 3.6, .2], r: [635.6, 1022.4, 6.5, 3.4, 0], m: [622.4, 1053.7, 14, 2.6, -.02, 1074.4] },
  f12: { l: [543.8, 479.2, 27, 11, .28], r: [633.8, 491.5, 24, 10, -.05], m: [583, 585, 48, 23, .123, 637] }, c02: { l: [401.3, 763.7, 9, 4.6, .1], r: [434.7, 767.7, 7, 4.2, 0], m: [416, 801.8, 14, 4.4, .156, 824.7], h: 0, ink: [.03, .07, .12] },
};
const FC = `precision highp float;varying vec2 v;uniform sampler2D img;uniform vec2 size;uniform vec4 m,m2,e1,e2,face,s1,s2;uniform vec2 tl;uniform float t,talk,blink,nod,hair;uniform vec3 ink;
// m: рот x,y,полуширина,кривизна; m2: наклон, подбородок, раскрытие, есть ли рот; face: центр лица, радиус, грудь; tl: наклоны глаз
vec2 lid(vec2 p,vec4 e,float k){if(e.z<.1||blink<.01)return p;float u=(p.x-e.x)/e.z;if(abs(u)>=1.)return p;float h=sqrt(1.-u*u),c=e.y+k*(p.x-e.x),top=c-e.w*h,a=top-e.w*1.15,L=top+2.*e.w*h*blink;if(p.y>a&&p.y<L)p.y=a+(p.y-a)*(top+.6-a)/(L-a);return p;}
void main(){vec2 p=v*size,p0=p;float R=face.z;vec2 q=p-face.xy;float d=length(q*vec2(1.,.82))/R;
 vec2 b=min(p,size-p);float edge=smoothstep(0.,R*.45,min(b.x,b.y));
 float low=smoothstep(-.7*R,1.1*R,q.y);                                                        // чем ниже прядь, тем свободнее
 float hm=smoothstep(1.02,1.7,d)*(1.-smoothstep(2.3,3.3,d))*low*smoothstep(.25,.8,abs(q.x)/R);
 p.x-=hair*edge*hm*R*.034*(sin(t*1.05+q.y/R*1.5)+.5*sin(t*1.9+q.y/R*2.6+q.x/R));p.y-=hair*edge*hm*R*.012*sin(t*1.4+q.x/R*1.7);
 float ch=smoothstep(1.2,2.1,q.y/R)*(1.-smoothstep(3.2,4.4,q.y/R))*(1.-smoothstep(1.1,1.9,abs(q.x)/R));p.y+=edge*ch*R*.013*sin(t*1.6); // дыхание
 float hd=1.-smoothstep(1.15,1.75,d);float an=(.012*sin(t*.7+1.)+.010*talk*sin(t*2.1))*hd*edge;vec2 pv=face.xy+vec2(0.,R*1.1),w=p-pv;p=pv+vec2(w.x+an*w.y,w.y-an*w.x);p.y-=nod*R*.02*hd*edge;
 if(s2.z>0.){vec2 z=(p0-s1.zw)/s2.xy;float g=(1.-smoothstep(.75,1.25,length(z)));float r=s2.z*g*(sin(t*1.3)+.35*sin(t*2.9));vec2 w2=p-s1.xy;p=s1.xy+vec2(w2.x+r*w2.y,w2.y-r*w2.x);}
 p=lid(p,e1,tl.x);p=lid(p,e2,tl.y);float dark=0.;
 if(m2.w>0.){float u=(p.x-m.x)/m.z,in_=clamp(1.-u*u,0.,1.),seam=m.y-m.w*min(u*u,1.6)+m2.x*(p.x-m.x),A=m2.z*sqrt(in_),wide=1.-smoothstep(1.,2.1,abs(u)),cz=m2.y,tail=m.z*.9;
  if(p.y>seam&&p.y<cz+tail){if(p.y<seam+A){dark=smoothstep(0.,m.z*.07,p.y-seam)*smoothstep(0.,m.z*.05,seam+A-p.y)*smoothstep(m.z*.02,m.z*.1,A);p.y=seam-m.z*.015;}
   else{float y=p.y,r=smoothstep(seam,cz,y),dd=mix(A,m2.z*.8*wide,r)*(1.-smoothstep(cz,cz+tail,y));p.y=max(seam+m.z*.01,y-dd);}}}
 vec3 c=texture2D(img,p/size).rgb;c=mix(c,ink,dark*.93);gl_FragColor=vec4(c,1.);}`;
let g2, c2, l2 = {}, raf2 = 0, scn = null, dead2 = calm, last2 = 0;
function init2() {
  c2 = document.createElement('canvas'); c2.className = 'scn'; g2 = c2.getContext('webgl', { alpha: false, antialias: false }); if (!g2) { dead2 = true; return; }
  c2.addEventListener('webglcontextlost', () => { dead2 = true; unscene(); });
  const sh = (ty, s) => { const x = g2.createShader(ty); g2.shaderSource(x, s); g2.compileShader(x); if (!g2.getShaderParameter(x, g2.COMPILE_STATUS)) throw Error(g2.getShaderInfoLog(x)); return x; };
  const pr = g2.createProgram(); g2.attachShader(pr, sh(g2.VERTEX_SHADER, VS)); g2.attachShader(pr, sh(g2.FRAGMENT_SHADER, FC)); g2.linkProgram(pr); g2.useProgram(pr);
  g2.bindBuffer(g2.ARRAY_BUFFER, g2.createBuffer()); g2.bufferData(g2.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g2.STATIC_DRAW); const a = g2.getAttribLocation(pr, 'p'); g2.enableVertexAttribArray(a); g2.vertexAttribPointer(a, 2, g2.FLOAT, false, 0, 0);
  g2.bindTexture(g2.TEXTURE_2D, g2.createTexture()); for (const [k, x] of [[g2.TEXTURE_WRAP_S, g2.CLAMP_TO_EDGE], [g2.TEXTURE_WRAP_T, g2.CLAMP_TO_EDGE], [g2.TEXTURE_MIN_FILTER, g2.LINEAR], [g2.TEXTURE_MAG_FILTER, g2.LINEAR]]) g2.texParameteri(g2.TEXTURE_2D, k, x);
  for (const n of ['size', 'm', 'm2', 'e1', 'e2', 'face', 's1', 's2', 'tl', 't', 'talk', 'blink', 'nod', 'hair', 'ink']) l2[n] = g2.getUniformLocation(pr, n);
}
export function unscene() { cancelAnimationFrame(raf2); scn = null; c2?.remove(); }
function place() { const H = scn.host.offsetHeight, W = scn.host.offsetWidth; if (scn.H === H && scn.W === W) return; scn.H = H; scn.W = W; const k = Math.max(W / 1170, H / 2080), x0 = (W - 1170 * k) / 2, y0 = scn.top ? 0 : (H - 2080 * k) / 2, [x, y, w, h] = scn.box; c2.style.cssText = `left:${x0 + x * k}px;top:${y0 + y * k}px;width:${w * k}px;height:${h * k}px`; }
function paint2(t) {
  const r = scn.r, [x, y, w, h] = scn.box, blink = step(t), e = o => o ? [o[0] - x, o[1] - y, o[2], o[3]] : [0, 0, 0, 0], u = g2;
  u.viewport(0, 0, c2.width, c2.height); u.uniform2f(l2.size, w, h); const m = r.m || [0, 0, 1, 0, 0, 0]; u.uniform4f(l2.m, m[0] - x, m[1] - y, m[2], m[3]); u.uniform4f(l2.m2, m[4], m[5] - y, m[2] * .27 * open, r.m && open > .01 ? 1 : 0);
  u.uniform4fv(l2.e1, e(r.l)); u.uniform4fv(l2.e2, e(r.r)); u.uniform2f(l2.tl, r.l?.[4] || 0, r.r?.[4] || 0); u.uniform4f(l2.face, scn.f[0] - x, scn.f[1] - y, scn.f[2], 0);
  const s = r.s; u.uniform4f(l2.s1, s ? s[0] - x : 0, s ? s[1] - y : 0, s ? s[2] - x : 0, s ? s[3] - y : 0); u.uniform4f(l2.s2, s ? s[4] : 1, s ? s[5] : 1, s ? s[6] : 0, 0);
  u.uniform1f(l2.t, t); u.uniform1f(l2.talk, talkF); u.uniform1f(l2.blink, blink); u.uniform1f(l2.nod, nod); u.uniform1f(l2.hair, r.h ?? 1); u.uniform3fv(l2.ink, r.ink || [.17, .04, .05]); u.drawArrays(u.TRIANGLE_STRIP, 0, 4);
}
function loop2(now) { raf2 = requestAnimationFrame(loop2); if (!scn || document.hidden || !c2.isConnected || now - last2 < 30) return; last2 = now; place(); paint2((now - t0) / 1000); }
// host — слой с картинкой кадра, im — сама загруженная картинка, top — картинка прижата к верху
export function scene(host, key, im, top) {
  const r = SCN[key]; unscene(); if (!r || dead2 || !host?.isConnected || !im?.naturalWidth) return;
  try {
    if (!g2) init2(); if (dead2) return; const c = r.c || r.m && [r.m[0], r.m[1] - r.m[2] * 1.25, r.m[2]] || [660, 590, 60], U = c[2], R = U * 2.2, z = im.naturalWidth / 1170;
    let x0 = c[0] - U * 6.6, y0 = c[1] - U * 5.2, x1 = c[0] + U * 8.6, y1 = c[1] + U * 10.5; if (r.s) { x0 = Math.min(x0, r.s[2] - r.s[4] * 1.4); y1 = Math.max(y1, r.s[3] + r.s[5] * 1.4); }
    if (key === 'f12') y1 = 1030;   // ниже — планшет, он неподвижен
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(1170, Math.ceil(x1)); y1 = Math.min(2080, Math.ceil(y1));
    scn = { host, r, f: [c[0], c[1], R], box: [x0, y0, x1 - x0, y1 - y0], top }; const k = U < 30 && !r.s ? 1.7 : U < 30 ? 1.4 : 1, w = Math.round((x1 - x0) * k), h = Math.round((y1 - y0) * k); c2.width = w; c2.height = h;
    const cut = document.createElement('canvas'); cut.width = Math.round((x1 - x0) * z); cut.height = Math.round((y1 - y0) * z); cut.getContext('2d').drawImage(im, x0 * z, y0 * z, cut.width, cut.height, 0, 0, cut.width, cut.height); g2.texImage2D(g2.TEXTURE_2D, 0, g2.RGB, g2.RGB, g2.UNSIGNED_BYTE, cut);
    place(); paint2((performance.now() - t0) / 1000); im.after(c2); raf2 = requestAnimationFrame(loop2);
  } catch (e) { dead2 = true; unscene(); console.warn('анимация кадров выключена', e); }
}
export function snapScene(o, b, dt = 0) { if (!scn) return null; const k = [want, open, blinkAt, next], t = (performance.now() - t0) / 1000 + dt; want = open = o; next = 1e9; blinkAt = b ? t - .1 : -1; paint2(t); const u = c2.toDataURL(); [want, open, blinkAt, next] = k; return u; }
