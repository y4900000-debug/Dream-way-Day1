// Правила истории: состояние игрока, эффекты кнопок, условные переходы. Без экрана, проверяется отдельно.
export const START = () => ({ oasis: 0, me: 0, villas: 0, answers: 0, watchOn: false, sent: false, katiTalk: false, bet: false,
  detail: 'windows', style: 'lagoon', item: [], task: [], done: [], tab: [], door: [], pick: { close: 0, known: 0, random: 0 } });

export function route(to, s) {
  if (to === '?afterKati') to = s.villas < 5 ? '14.1' : '?afterVillas';
  if (to === '?afterVillas') return !s.katiTalk ? '13.1' : s.sent ? '15.7' : '15.9';
  if (to[0] === '?') {
    const [flag, yes, no] = to.slice(1).split(':');
    return s[{ watch: 'watchOn', talk: 'katiTalk', sent: 'sent' }[flag]] ? yes : no;
  }
  return to;
}

export function apply(effects, s0) {
  const s = structuredClone(s0);
  for (const e of effects) {
    const m = e.match(/^(oasis|me)([+-])(\d+)$/);
    if (m) s[m[1]] += (m[2] === '+' ? 1 : -1) * +m[3];
    else if (e === 'villa') s.villas++;
    else if (e === 'answer') s.answers++;
    else if (e.includes(':')) {
      const [k, v] = e.split(':');
      if (Array.isArray(s[k])) { if (!s[k].includes(v)) s[k].push(v); } else s[k] = v;
    } else s[e] = true;
  }
  return s;
}

// Кратчайший путь до экрана: нужен, чтобы открыть игру сразу с него (?s=8.7) с правильными деньгами и подарками.
export function pathTo(target, story) {
  const q = [[story.start, START(), []]], seen = new Set();
  while (q.length) {
    const [id, s, hist] = q.shift();
    if (id === target) return { id, s, hist };
    const key = id + JSON.stringify(s);
    if (seen.has(key) || !story.nodes[id]) continue;
    seen.add(key);
    for (const b of [...story.nodes[id].buttons].reverse()) {
      if (b.to === 'LOCK') continue;
      const n = apply(b.do, s);
      q.push([route(b.to, n), n, [...hist, [id, s]]]);
    }
  }
  return null;
}
