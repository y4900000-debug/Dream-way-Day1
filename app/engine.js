// Правила истории: состояние игрока, эффекты кнопок, условные переходы. Без экрана; проверяется в tools/check.mjs.
import { BUILD } from './config.js?v=793f1f37';
export const COST = { 1: 4780, 2: 4650, 3: 4870, 4: 4720, 5: 4910 };
export const clock = { now: () => Date.now(), build: BUILD * 1000 };
export const START = () => ({ oasis: 0, me: 0, villas: 0, answers: 0, watchOn: false, sent: false, link: false, katiTalk: false, bet: false,
  plot: 1, cur: false, t0: 0, told: false, house: {}, look: 1, mon: '', fact: [], ev: [], fresh: 0,
  detail: 'windows', style: 'lagoon', item: [], task: [], done: [], tab: [], door: [], pick: { close: 0, known: 0, random: 0 } });

export const pct = s => s.cur && s.t0 ? Math.min(100, Math.max(0, (clock.now() - s.t0) / clock.build * 100)) : 0;
export const ready = s => pct(s) >= 100;
const going = s => s.cur && s.t0 > 0;

// условие на кнопке
export function can(b, s) {
  if (!b.if) return true;
  const [k, v] = b.if.split(':');
  return k === 'cur' ? going(s) : k === 'ready' ? ready(s) : k === 'free' ? !s.cur && !s.house[v] : true;
}

const PATHS = {
  hub: s => s.katiTalk && s.villas >= 2 && !s.ev.includes('res') ? '14.6'
    : s.katiTalk && s.sent && s.villas >= 2 && !s.ev.includes('view') ? '14.7'
    : s.katiTalk && s.sent && s.villas >= 5 && !s.ev.includes('nb') ? '15.7' : '14.0',
  monica: s => going(s) ? (ready(s) ? 'M.ready' : 'M.build') : !s.katiTalk ? 'M.kati' : !s.sent && s.mon === '' ? 'M.send'
    : s.villas >= 5 ? 'M.all' : s.mon === 'more' ? 'M.idle' : 'M.more',
  andre: s => !s.fact.includes('andre') ? 'A.1' : s.cur || s.villas >= 5 ? 'A.3' : 'A.2',
  anna: s => s.fact.includes('anna') ? 'B.2' : 'B.1',
  mike: s => going(s) ? (ready(s) ? 'C.ready' : 'C.build') : s.fact.includes('mike') ? 'C.2' : 'C.1',
  kati: s => !s.katiTalk ? '13.1' : s.sent ? 'D.2' : 'D.send',
};
export function route(to, s) {
  if (to[0] !== '?') return to;
  const [k, yes, no] = to.slice(1).split(':');
  return PATHS[k] ? PATHS[k](s) : s[{ watch: 'watchOn', talk: 'katiTalk', sent: 'sent' }[k]] ? yes : no;
}

export function apply(effects, s0) {
  const s = structuredClone(s0);
  for (const e of effects) {
    const m = e.match(/^(oasis|me)([+-])(\d+)$/);
    if (m) s[m[1]] += (m[2] === '+' ? 1 : -1) * +m[3];
    else if (e === 'cost') s.oasis -= COST[s.plot];
    else if (e === 'start') { s.t0 = clock.now(); s.told = false; }
    else if (e === 'villa') { s.villas++; s.house[s.plot] = s.style; s.look = s.plot; s.cur = false; s.t0 = 0; }
    else if (e === 'answer') s.answers++;
    else if (e.startsWith('plot:')) { s.plot = +e.slice(5); s.look = s.plot; s.cur = true; s.t0 = 0; }
    else if (e.includes(':')) {
      const [k, v] = e.split(':');
      if (k === 'item' && !s.item.includes(v)) s.fresh++;
      if (Array.isArray(s[k])) { if (!s[k].includes(v)) s[k].push(v); } else s[k] = v;
    } else s[e] = true;
  }
  return s;
}

// вариант текста: по счёту виллы, номеру участка или числу построенных
export const variant = (by, s) => by === 'n' ? s.plot : by === 'ord' ? s.villas + 1 : s.villas;

// что отличает одно состояние от другого для переходов (ответы и стиль на путь не влияют)
export const stamp = s => [s.villas, Object.keys(s.house).join(''), s.cur ? s.plot : 0, s.t0 > 0, s.watchOn, s.sent, s.katiTalk, s.mon, s.fact.length, s.ev.join(), s.item.length, s.done.join(), s.me].join('|');

// Кратчайший путь до экрана: чтобы открыть игру сразу с него (?s=8.7) с правильными деньгами и подарками.
export function pathTo(target, story) {
  const q = [[story.start, START(), []]], seen = new Set();
  for (let i = 0; i < q.length; i++) {
    const [id, s, hist] = q[i];
    if (id === target) return { id, s, hist };
    if (!story.nodes[id]) continue;
    const key = id + stamp(s);
    if (seen.has(key)) continue;
    seen.add(key);
    for (const b of [...story.nodes[id].buttons].reverse()) {
      const ok = b.if === 'ready' ? going(s) : can(b, s);
      if (b.to === 'LOCK' || !ok) continue;
      const n = apply(b.do, s);
      q.push([route(b.to, n), n, [...hist, [id, s]].slice(-30)]);
    }
  }
  return null;
}
