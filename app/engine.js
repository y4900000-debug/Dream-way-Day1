// Правила истории: состояние игрока и эффекты кнопок. Без экрана; проверяется в tools/check.mjs.
import { PROJECT, EST, BUILD } from './config.js?v=13f7a740';
export const COST = 4780;
// длительность живых экранов, мс: проект у Андре, смета у Анны, стройка у Майка
export const clock = { project: PROJECT * 1000, est: EST * 1000, build: BUILD * 1000 };
// stage — сколько шагов первой виллы пройдено: 1 проект одобрен, 2 смета оплачена, 3 построено, 4 объект принят
export const START = () => ({ oasis: 0, me: 0, answers: 0, watch: false, stage: 0, detail: 'windows', style: 'lagoon',
  item: [], task: [], done: [], tab: [], door: [], fresh: 0 });

export const can = () => true;
export function apply(effects, s0) {
  const s = structuredClone(s0);
  for (const e of effects) {
    const m = e.match(/^(oasis|me)([+-])(\d+)$/);
    if (m) s[m[1]] += (m[2] === '+' ? 1 : -1) * +m[3];
    else if (e === 'answer') s.answers++;
    else if (e.startsWith('stage:')) s.stage = Math.max(s.stage, +e.slice(6));
    else if (e.includes(':')) {
      const [k, v] = e.split(':');
      if (k === 'item' && !s.item.includes(v)) s.fresh = 1;
      if (Array.isArray(s[k])) { if (!s[k].includes(v)) s[k].push(v); } else s[k] = v;
    } else s[e] = true;
  }
  return s;
}
// нажатие кнопки: куда идём и с каким состоянием
export const go = (b, s) => [b.to, apply(b.do, s)];
export const stamp = s => JSON.stringify(s);

// ссылка ?s=<экран>: первый путь от начала до этого экрана (для проверки и отладки)
export function pathTo(target, story) {
  const seen = new Set([story.start]), q = [[story.start, START(), []]];
  while (q.length) {
    const [id, s, hist] = q.shift();
    if (id === target) return { id, s, hist };
    const n = story.nodes[id]; if (!n) continue;
    for (const b of n.buttons) {
      if (b.to === 'LOCK') continue;
      const to = b.to === 'PAUSE' ? story.order[story.order.indexOf(id) + 1] : b.to;
      if (seen.has(to)) continue; seen.add(to);
      q.push([to, apply(b.do, s), [...hist, [id, s]].slice(-60)]);
    }
  }
  return null;
}
