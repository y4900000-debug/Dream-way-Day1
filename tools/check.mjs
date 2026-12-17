// Проходит историю по всем достижимым состояниям тем же движком, что и игра: нет ли тупиков, сходятся ли деньги и подарки.
import { readFileSync } from 'node:fs';
import { START, go, can, clock, stamp, variant, COST } from '../app/engine.js';
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const story = read('scenario/day1.json'), text = read('locales/ru.json'), N = story.nodes;
const die = m => { console.error('ОШИБКА:', m); process.exit(1); };
let now = 1; clock.now = () => now; const LATE = 1e9;
const shown = new Set(), ends = []; let strict = true;
const look = (id, s) => {
  const n = N[id]; if (!n) die('нет экрана ' + id); shown.add(id);
  if (s.oasis < 0 || s.me < 0) die('минус на счёте: ' + id);
  if (!text[`${id}.text` + (n.by ? '.' + variant(n.by, s) : '')]) die(`нет текста ${id} (${n.by} ${n.by && variant(n.by, s)})`);
  if (n.who === 'kati' && n.kind === 'promo' && !s.link || n.kind === 'share' && !s.link) die('приглашение до второй виллы: ' + id);
  if (strict && s.link && s.villas < 2) die('ссылка до второй виллы');
  return n;
};
const press = (id, s, b) => { for (const e of b.do) if (e.startsWith('item:') && s.item.includes(e.slice(5))) die('подарок выдан дважды: ' + e); const [to, s2] = go(b, s); for (const j of Object.values(s2.job)) { if (j.t0) j.t0 = 1; if (j.est) j.est = 1; } return [to, s2]; };
// с любого шага виллы можно уйти «К участкам» (кнопка в листалке)
const away = (id, s) => /^15\.([1-5]|7e|8s|9b)$/.test(id) ? [press(id, s, { to: '14.g', do: [] })] : [];
// одно и то же состояние смотрим дважды: все таймеры ещё идут и все уже закончились
const moves = (id, s, allow) => { const out = away(id, s), n = look(id, s); for (now of Object.keys(s.job).length ? [1, LATE] : [1]) { let open = 0, plot = 0; for (const b of n.buttons) { if (b.to === 'LOCK' || !can(b, s)) continue; open++; if (b.if?.startsWith('free') && plot++ || !allow(b, s)) continue; out.push(press(id, s, b)); } if (!open) die('тупик: ' + id); } now = 1; return out; };
function walk(first, allow, stop) {
  const seen = new Map(), stack = [first], links = new Map(), key = (i, s) => i + '#' + stamp(s);
  while (stack.length) { const [id, s] = stack.pop(), k = key(id, s); if (seen.has(k)) continue; seen.set(k, id); if (id === stop) { if (stop === 'END') ends.push(s); continue; } const out = moves(id, s, allow); links.set(k, out.map(x => key(...x))); stack.push(...out); }
  const back = new Map(); for (const [a, bs] of links) for (const b of bs) back.has(b) ? back.get(b).push(a) : back.set(b, [a]);
  const ok = new Set(), st = [...seen].filter(([, i]) => i === stop).map(([k]) => k); while (st.length) { const k = st.pop(); if (!ok.has(k)) { ok.add(k); st.push(...back.get(k) || []); } }
  const stuck = new Set([...seen].filter(([k]) => !ok.has(k)).map(([, i]) => i)); if (stuck.size) die('нет пути дальше: ' + [...stuck]);
  return seen.size;
}
const busy = s => Object.keys(s.job).length;
// 1. вся история, виллы по одной
const a = walk([story.start, START()], (b, s) => !(b.if?.startsWith('free') && busy(s)), 'END');
// 2. четыре виллы одновременно, в любом порядке шагов
const s0 = { ...START(), oasis: 20220, villas: 1, house: { 1: 'lagoon' }, link: true, katiTalk: true, sent: true, ev: ['res', 'view', 'nb', 'kati'] };
strict = false; const b2 = walk(['14.g', s0], (b, s) => !['14.in', '14.inv'].includes(b.to) && b.to !== '14.c', "14.0");
// 3. случайные прохождения целиком, всё вперемешку
strict = true; let seed = 11; const rnd = n => (seed = seed * 48271 % 2147483647) % n, most = [0, 0, 0, 0, 0];
for (let g = 0; g < 1500; g++) { let id = story.start, s = START(), i = 0; for (; id !== 'END' && i < 6000; i++) { const n = look(id, s); now = rnd(2) ? 1 : LATE; let l = n.buttons.filter(b => b.to !== 'LOCK' && can(b, s)); if (i > 1500 && l.length > 1) l = l.filter(b => !b.if?.startsWith('free')); if (!l.length) die('тупик: ' + id); const w = away(id, s); if (w[0] && i < 1500 && !rnd(5)) { [id, s] = w[0]; continue; } [id, s] = press(id, s, l[rnd(l.length)]); now = 1; most[busy(s)]++; } if (id !== 'END') die('игра не закончилась за 6000 шагов'); ends.push(s); }
const lost = Object.values(N).filter(n => n.kind !== 'pushref' && !shown.has(n.id)).map(n => n.id); if (lost.length) die('нельзя дойти: ' + lost);
for (const e of ends) {
  const spent = [...Object.keys(e.house), ...Object.keys(e.job).filter(k => e.job[k].paid)].reduce((x, n) => x + COST[n], 0);
  if (e.oasis !== 25000 - spent) die(`счёт Оазиса ${e.oasis}, потрачено ${spent}`);
  if (e.me !== 350 + (e.done.includes('channel') ? 250 : 0)) die('личный счёт ' + e.me);
  if (e.item.length !== 5 || e.villas !== Object.keys(e.house).length || e.villas < 2) die('подарки или виллы: ' + JSON.stringify(e));
}
const u = f => [...new Set(ends.map(f))].sort((x, y) => x - y).join(', '), play = Object.values(N).filter(n => n.kind !== 'pushref');
console.log(`экранов ${play.length}, развилок ${play.filter(n => n.buttons.length > 1).length}, строк текста ${Object.keys(text).length}; проверено состояний ${a} + ${b2} (четыре виллы сразу) + 1500 случайных прохождений, тупиков нет`);
console.log(`личный счёт в конце дня: ${u(e => e.me)} · счёт Оазиса: ${u(e => e.oasis)} · вилл: ${u(e => e.villas)} · подарков: ${u(e => e.item.length)} · вилл в работе одновременно: до ${most.findLastIndex(x => x)}`);
