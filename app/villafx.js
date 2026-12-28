// Живые виллы: вода, водопады и огонь двигаются прямо на картинке. Один общий WebGL-холст рисует все видимые виллы по очереди.
const FS = `precision highp float;uniform sampler2D a,m;uniform float t;varying vec2 u;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 k=texture2D(m,u).rgb;float w=k.r,f=k.g,q=k.b;vec2 p=u*vec2(4.,3.);
vec2 d=vec2(sin(p.y*46.+t*2.1)+sin(p.x*31.-t*1.7+p.y*18.),cos(p.x*39.+t*1.9)+sin(p.y*57.-t*2.6))*.0011*w;
d.y-=q*.0028*sin(t*9.+p.y*60.);d.x+=q*.0014*sin(t*13.+p.y*90.);
vec3 c=texture2D(a,u+d).rgb;
float r=n(p*34.+vec2(t*.9,-t*.6)),s=n(p*34.-vec2(t*.7,t*.8)+7.);float ca=pow(1.-abs(r-s),14.);c+=w*ca*vec3(.20,.30,.30)*smoothstep(.12,.5,c.g);
float y=u.y*3.;float st=n(vec2(p.x*150.,y*7.-t*5.2))*.65+n(vec2(p.x*70.,y*3.4-t*3.6))*.55;c+=f*(smoothstep(.55,1.05,st)*.42-.05)*vec3(.92,1.,1.);
c*=1.+q*(.08+.10*sin(t*11.)+.07*sin(t*17.3));gl_FragColor=vec4(c,1);}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl, cv, prog, uT, dead = calm, raf = 0, last = 0, list = [], io = null; const tex = {};
const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
function init() {
  cv = document.createElement('canvas'); cv.width = 740; cv.height = 555; gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }); if (!gl) { dead = true; return; }
  cv.addEventListener('webglcontextlost', () => { dead = true; stop(); });
  const sh = (k, x) => { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 v;varying vec2 u;void main(){u=v*.5+.5;u.y=1.-u.y;gl_Position=vec4(v,0,1);}')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(prog, 0, 'v'); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { dead = true; return; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'a'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'm'), 1); uT = gl.getUniformLocation(prog, 't');
}
async function textures(k, P) {
  if (tex[k]) return tex[k];
  return tex[k] = Promise.all([load(P('v-' + k)), load(P('m-' + k).replace('.webp', '.png'))]).then(ims => ims.map(im => {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x; }));
}
function draw(o, t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tx[0]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.tx[1]); gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); o.c.getContext('2d').drawImage(cv, 0, 0, o.c.width, o.c.height); }
function loop(now) { raf = requestAnimationFrame(loop); if (document.hidden || now - last < 32) return; last = now; for (const o of list) if (o.on && o.tx) draw(o, now / 1000); }
// оживить все картинки [data-villa] внутри root
export function mount(root, P) {
  stop(); if (dead) return; if (!gl) init(); if (dead) return;
  io = new IntersectionObserver(es => es.forEach(e => { const o = list.find(x => x.c === e.target); if (o) o.on = e.isIntersecting; }));
  root.querySelectorAll('[data-villa]').forEach(im => { const c = document.createElement('canvas'); c.width = 740; c.height = 555; c.className = 'vfx'; im.append(c); const o = { c, on: false, tx: null }; list.push(o); io.observe(c);
    textures(im.dataset.villa, P).then(tx => { o.tx = tx; if (!dead) { draw(o, performance.now() / 1000); c.classList.add('on'); } }, () => c.remove()); });
  if (list.length) raf = requestAnimationFrame(loop);
}
export function stop() { cancelAnimationFrame(raf); io?.disconnect(); io = null; list = []; }
