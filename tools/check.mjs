// Проходит историю по всем достижимым состояниям тем же движком, что и игра: нет ли тупиков, сходятся ли деньги и подарки.
import { readFileSync } from 'node:fs';
import { START, route, apply, can, clock, stamp, variant, COST } from '../app/engine.js';
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const story = read('scenario/day1.json'), text = read('locales/ru.json'), N = story.nodes;
const die = m => { console.error('ОШИБКА:', m); process.exit(1); };
let now = 1000; clock.now = () => now;
const seen = new Map(), stack = [[story.start, START()]], links = new Map(), ends = [], shown = new Set();
const key = (id, s) => id + '#' + stamp(s);
while (stack.length) {
  const [id, s] = stack.pop(), k = key(id, s);
  if (seen.has(k)) continue;
  seen.set(k, id);
  if (id === 'END') { ends.push(s); continue; }
  const n = N[id]; if (!n) die('нет экрана ' + id);
  shown.add(id);
  if (s.oasis < 0 || s.me < 0) die('минус на счёте: ' + id);
  if (!text[`${id}.text` + (n.by ? '.' + variant(n.by, s) : '')]) die(`нет текста ${id} (${n.by} ${n.by && variant(n.by, s)})`);
  const out = [];
  for (const done of s.t0 ? [false, true] : [false]) {          // стройка: и пока идёт, и когда готова
    now = s.t0 ? s.t0 + (done ? clock.build : 1) : 1000;
    let open = 0, plot = 0;
    for (const b of n.buttons) {
      if (b.to === 'LOCK' || !can(b, s)) continue;
      open++;
      if (b.if?.startsWith('free') && plot++) continue;          // участки равноправны, порядок проверяется ниже
      for (const e of b.do) if (e.startsWith('item:') && s.item.includes(e.slice(5))) die('подарок выдан дважды: ' + e);
      const s2 = apply(b.do, s); out.push([route(b.to, s2), s2]);
    }
    if (!open) die('тупик: ' + id);
  }
  links.set(k, out.map(([i, x]) => key(i, x))); stack.push(...out);
}
const back = new Map(); for (const [a, bs] of links) for (const b of bs) back.has(b) ? back.get(b).push(a) : back.set(b, [a]);
const ok = new Set(), st = [...seen].filter(([, i]) => i === 'END').map(([k]) => k);
while (st.length) { const k = st.pop(); if (!ok.has(k)) { ok.add(k); st.push(...back.get(k) || []); } }
const stuck = new Set([...seen].filter(([k]) => !ok.has(k)).map(([, i]) => i)); if (stuck.size) die('нет пути до конца дня: ' + [...stuck]);
const lost = Object.values(N).filter(n => n.kind !== 'pushref' && !shown.has(n.id)).map(n => n.id); if (lost.length) die('нельзя дойти: ' + lost);
for (const e of ends) {
  const spent = Object.keys(e.house).reduce((a, n) => a + COST[n], 0);
  if (e.oasis !== 25000 - spent) die(`счёт Оазиса ${e.oasis}, потрачено ${spent}`);
  if (e.me !== 350 + (e.done.includes('channel') ? 250 : 0)) die('личный счёт ' + e.me);
  if (e.item.length !== 5 || e.villas !== Object.keys(e.house).length || e.cur) die('подарки или виллы: ' + JSON.stringify(e));
}
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
for (const p of perms([2, 3, 4, 5])) { let s = { ...START(), oasis: 20220, villas: 1, house: { 1: 'lagoon' } }; for (const n of p) s = apply(['plot:' + n, 'cost', 'start', 'villa'], s); if (s.oasis !== 1070 || s.villas !== 5) die('порядок вилл ' + p); }
const u = f => [...new Set(ends.map(f))].sort((a, b) => a - b).join(', '), play = Object.values(N).filter(n => n.kind !== 'pushref');
console.log(`экранов ${play.length}, развилок ${play.filter(n => n.buttons.length > 1).length}, строк текста ${Object.keys(text).length}, проверено состояний ${seen.size}, тупиков нет`);
console.log(`личный счёт в конце дня: ${u(e => e.me)} · счёт Оазиса: ${u(e => e.oasis)} · вилл: ${u(e => e.villas)} · подарков: ${u(e => e.item.length)}`);
