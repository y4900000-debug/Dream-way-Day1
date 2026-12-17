// Правила истории: состояние игрока, эффекты кнопок, условные переходы. Без экрана; проверяется в tools/check.mjs.
import { BUILD, EST } from './config.js?v=8e0b2de9';
export const COST = { 1: 4780, 2: 4650, 3: 4870, 4: 4720, 5: 4910 };
export const clock = { now: () => Date.now(), build: BUILD * 1000, est: EST * 1000 };
// job — виллы №2–5 в работе, каждая идёт своим ходом: { at: экран, style, ord: какая по счёту, est: начало сметы, t0: начало стройки, paid, told }
export const START = () => ({ oasis: 0, me: 0, villas: 0, answers: 0, watchOn: false, sent: false, link: false, katiTalk: false, bet: false,
  plot: 1, job: {}, house: {}, look: 1, mon: '', fact: [], ev: [], fresh: 0,
  detail: 'windows', style: 'lagoon', item: [], task: [], done: [], tab: [], door: [], pick: { close: -1, known: -1, random: -1 } });

const part = (t, all) => t ? Math.min(100, Math.max(0, (clock.now() - t) / all * 100)) : 0;
export const pct = (s, k = s.plot) => part(s.job[k]?.t0, clock.build);
export const estPct = (s, k = s.plot) => part(s.job[k]?.est, clock.est);
export const ready = (s, k = s.plot) => pct(s, k) >= 100;
export const priced = (s, k = s.plot) => estPct(s, k) >= 100;

// на каком шаге вилла на участке k
const STEP = { '15.1': 'style', '15.2': 'draw', '15.3': 'draw', '15.4': 'draw', '15.5': 'toanna', '15.6': 'count', '15.7e': 'priced', '15.8s': 'mats', '15.9b': 'mats', '15.10': 'build' };
export function step(s, k = s.plot) {
  const j = s.job[k];
  if (!j) return s.house[k] ? 'done' : 'free';
  const x = STEP[j.at];
  return x === 'build' && ready(s, k) ? 'ready' : x === 'count' && priced(s, k) ? 'priced' : x;
}
// участок, который сейчас важнее: из подходящих шагов первый по списку, из стройки — самая готовая
export function focus(s, steps) {
  for (const x of steps) { const l = Object.keys(s.job).filter(k => step(s, k) === x).sort((a, b) => pct(s, b) - pct(s, a) || estPct(s, b) - estPct(s, a)); if (l[0]) return +l[0]; }
  return 0;
}

// условие на кнопке
export function can(b, s) {
  if (!b.if) return true;
  const [k, v] = b.if.split(':');
  return k === 'job' ? !!s.job[v] : k === 'ready' ? ready(s) : k === 'priced' ? priced(s) : k === 'free' ? !s.job[v] && !s.house[v] : k === 'link' ? s.link : true;
}

const free = s => [2, 3, 4, 5].some(k => !s.job[k] && !s.house[k]);
const PATHS = {
  hub: s => s.villas >= 2 && !s.link ? '20.1'
    : s.katiTalk && s.villas >= 3 && !s.ev.includes('res') ? '14.6'
    : s.katiTalk && s.sent && s.villas >= 3 && !s.ev.includes('view') ? '14.7'
    : s.katiTalk && s.sent && s.villas >= 5 && !s.ev.includes('nb') ? '15.7' : '14.0',
  monica: s => focus(s, ['ready']) ? 'M.ready' : focus(s, ['build']) ? 'M.build' : !s.link ? 'M.two' : !s.katiTalk ? 'M.kati' : !s.sent && s.mon === '' ? 'M.send'
    : s.villas >= 5 ? 'M.all' : s.mon === 'more' ? 'M.idle' : 'M.more',
  andre: s => !s.fact.includes('andre') ? 'A.1' : free(s) ? 'A.2' : 'A.3',
  anna: s => focus(s, ['priced']) ? 'B.est' : focus(s, ['count']) ? 'B.count' : s.fact.includes('anna') ? 'B.2' : 'B.1',
  mike: s => focus(s, ['ready']) ? 'C.ready' : focus(s, ['build']) ? 'C.build' : s.fact.includes('mike') ? 'C.2' : 'C.1',
  kati: s => !s.link ? 'D.wait' : !s.katiTalk ? '13.1' : !s.ev.includes('kati') ? '13.9' : s.sent ? 'D.2' : 'D.send',
  job: s => step(s) === 'priced' ? '15.7e' : s.job[s.plot].at,
};
export function route(to, s) {
  if (to[0] !== '?') return to;
  const [k, yes, no] = to.slice(1).split(':');
  return PATHS[k] ? PATHS[k](s) : s[{ watch: 'watchOn', talk: 'katiTalk', sent: 'sent' }[k]] ? yes : no;
}

const pickPlot = (s, k) => { s.plot = s.look = k; if (s.job[k]) s.style = s.job[k].style; };
export function apply(effects, s0) {
  const s = structuredClone(s0);
  if (s.job[s.plot]) s.job[s.plot].style = s.style;
  for (const e of effects) {
    const m = e.match(/^(oasis|me)([+-])(\d+)$/), j = s.job[s.plot];
    if (m) s[m[1]] += (m[2] === '+' ? 1 : -1) * +m[3];
    else if (e === 'cost') { s.oasis -= COST[s.plot]; j.paid = true; }
    else if (e === 'est') j.est = clock.now();
    else if (e === 'start') { j.t0 = clock.now(); j.told = ''; }
    else if (e === 'villa') { s.villas++; s.house[s.plot] = s.style; s.look = s.plot; delete s.job[s.plot]; }
    else if (e === 'answer') s.answers++;
    else if (e.startsWith('plot:')) { const k = +e.slice(5); s.job[k] ||= { at: '15.1', style: s.style, ord: s.villas + Object.keys(s.job).length + 1, est: 0, t0: 0, told: '' }; pickPlot(s, k); }
    else if (e.includes(':')) {
      const [k, v] = e.split(':');
      if (k === 'item' && !s.item.includes(v)) s.fresh++;
      if (Array.isArray(s[k])) { if (!s[k].includes(v)) s[k].push(v); } else s[k] = v;
    } else s[e] = true;
  }
  return s;
}
// о какой вилле говорят на этих экранах
const ABOUT = { 'M.ready': ['ready'], 'C.ready': ['ready'], 'M.build': ['build'], 'C.build': ['build'], 'B.est': ['priced'], 'B.count': ['count'] };
// нажатие кнопки: новое состояние и экран; вилла запоминает шаг, на котором её оставили
export function go(b, s0) {
  const s = apply(b.do, s0), to = route(b.to, s), k = ABOUT[to] && focus(s, ABOUT[to]);
  if (k) pickPlot(s, k);
  if (STEP[to] && s.job[s.plot]) s.job[s.plot].at = to;
  return [to, s];
}

// вариант текста: какая вилла по счёту, номер участка или число построенных
export const variant = (by, s) => by === 'n' ? s.plot : by === 'ord' ? s.job[s.plot]?.ord ?? s.villas + 1 : s.villas;

// что отличает одно состояние от другого для переходов (ответы и стиль на путь не влияют)
export const stamp = s => [s.villas, Object.keys(s.house).join(''), s.plot, Object.entries(s.job).map(([k, j]) => [k, j.at, j.ord, +!!j.est, +!!j.t0, +!!j.paid]).join(';'), s.watchOn, s.sent, s.link, s.katiTalk, s.mon, s.fact.length, s.ev.join(), s.item.length, s.done.join(), s.me].join('|');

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
      const ok = b.if === 'ready' ? s.job[s.plot]?.t0 : b.if === 'priced' ? s.job[s.plot]?.est : b.if?.startsWith('free') ? can(b, s) && !Object.keys(s.job).length : can(b, s);
      if (b.to === 'LOCK' || !ok) continue;
      const [to, n] = go(b, s);
      q.push([to, n, [...hist, [id, s]].slice(-30)]);
    }
  }
  return null;
}
