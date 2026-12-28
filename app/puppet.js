// Живые персонажи: картинка остаётся той же, шейдер чуть сдвигает её точки — дыхание, голова, веки и губы под текст.
// Координаты — в точках картинки npc-*.webp. mouth: центр и полуширина рта, curve — насколько уголки выше середины, tilt — наклон, chin — низ подбородка, open — раскрытие.
const RIG = {
  monica: { mouth: [237, 163.5, 13], curve: 1, tilt: .12, chin: 179, open: 6, eyes: [226, 133, 10, 5.5, 252, 137, 7, 5], neck: [214, 188], head: [226, 110, 62], arm: 0, hair: 0, gap: 3.5, glow: 1, tap: [334, 332, 20, 2.6] },
  andre: { mouth: [285, 149.5, 17], curve: 4, tilt: 0, chin: 173, open: 6.2, eyes: [268, 113, 10, 4.5, 299, 113, 8, 4.5], neck: [272, 178], head: [278, 115, 66], arm: 7, hair: 0, gap: 1.5, glow: 0 },
  anna: { mouth: [265, 171.3, 13], curve: 1, tilt: .03, chin: 194, open: 6.5, eyes: [250, 139, 10, 4.5, 281, 139, 8, 4.5], neck: [246, 202], head: [250, 135, 70], arm: 0, hair: 2.5, gap: 3.2, glow: .5 },
  mike: { mouth: [226, 168, 17.5], curve: 7, tilt: .02, chin: 190, open: 6, eyes: [0, 0, 0, 0, 0, 0, 0, 0], neck: [222, 198], head: [222, 125, 68], arm: 0, hair: 0, gap: 3, glow: 0 },
  kati: { mouth: [281, 183.4, 18], curve: 12, tilt: .04, chin: 204, open: 6, eyes: [266, 138, 12, 5, 0, 0, 0, 0], neck: [282, 212], head: [282, 150, 72], arm: 0, hair: 3, gap: 4.5, glow: 0 },
};
// образы на другие дни: лицо чуть иначе стоит в кадре, поэтому у них свои точки
const M2 = { ...RIG.monica, mouth: [239, 167, 11.6], curve: 4, tilt: .1, chin: 184, eyes: [226, 133, 8.5, 4.5, 253, 135.5, 6, 4.5], glow: .3, tap: [0, 0, 0, 0] };
RIG['monica-2'] = { ...M2, tap: [294, 284, 14, 2] }; RIG['monica-3'] = RIG['monica-4'] = RIG['monica-5'] = M2;
RIG['andre-2'] = { ...RIG.andre, mouth: [285, 152, 14.8], curve: 4.7, chin: 182, eyes: [269.5, 116, 10, 4.5, 301, 114, 8, 4.5], arm: 0 };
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
function paint(t) {
  const r = RIG[cur], w = cv.width, h = cv.height;
  open += (want - open) * .42; talkF += ((want > 0 ? 1 : 0) - talkF) * .05; nod += (want * talkF - nod) * .14;
  if (t > next) { blinkAt = t; next = t + 2.2 + Math.random() * 3.4; }
  const b = blinkAt < 0 ? 0 : (t - blinkAt) / .2, blink = b >= 0 && b < 1 ? Math.sin(b * Math.PI) : 0;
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
