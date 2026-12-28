// Проходит историю по всем веткам тем же движком, что и игра: нет ли тупиков, сходятся ли деньги и подарки.
import { readFileSync } from 'node:fs';
import { START, go, stamp } from '../app/engine.js';
const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const story = read('scenario/day1.json'), text = read('locales/ru.json'), ui = read('locales/ui.ru.json'), N = story.nodes;
const die = m => { console.error('ОШИБКА:', m); process.exit(1); };
const need = (ok, m) => ok || die(m);
// у каждого экрана есть то, что ему нужно показать
for (const n of Object.values(N)) {
  need(text[n.id + '.text'] !== undefined, 'нет текста ' + n.id);
  need(n.buttons.length, 'нет кнопок ' + n.id);
  if (n.kind === 'phone') need(ui.phone.trip[n.id] && ui.phone.times[n.id], 'телефон без времени ' + n.id);
  if (n.kind === 'flight') need(ui.flight[n.id], 'перелёт без подписи ' + n.id);
  if (n.kind === 'door') need(ui.cap[n.id], 'дверь без подписи ' + n.id);
  if (n.kind === 'note') need(ui.note[n.id], 'карточка без подписи ' + n.id);
  if (['scene', 'villa', 'lift'].includes(n.kind) && n.art !== 'liftnear') need(n.id in ui.cap, 'сцена без подписи ' + n.id);
  if (n.kind === 'reward') need(ui.reward[n.id], 'награда без подписи ' + n.id);
  if (n.kind === 'endcard') need(ui.endcard[n.id], 'конец дня без подписи ' + n.id);
  if (n.kind === 'gift' || n.kind === 'shelf') need(ui.items[n.art], 'нет предмета ' + n.art);
  if (n.kind === 'cab' && n.art === 'notice') need(ui.notice[n.id], 'нет сообщения ' + n.id);
  if (n.kind === 'map') need(n.buttons.length === 5, 'на карте не 5 мест ' + n.id);
}
const shown = new Set(), ends = [], seen = new Set(), stack = [[story.start, START(), 0]];
let states = 0;
while (stack.length) {
  const [id, s, depth] = stack.pop(); const k = id + '#' + stamp(s); if (seen.has(k)) continue; seen.add(k); states++;
  if (id === 'END' || id === 'D3') { ends.push(s); continue; }
  const n = N[id]; need(n, 'нет экрана ' + id); shown.add(id);
  need(s.oasis >= 0 && s.me >= 0, 'минус на счёте: ' + id);
  if (n.kind === 'shelf') need(s.item.includes(n.art), 'полка без нового предмета: ' + id);
  if (n.kind === 'estimate') need(s.oasis >= 4780, 'не хватает на закупку: ' + id);
  const open = n.buttons.filter(b => b.to !== 'LOCK'); need(open.length, 'тупик: ' + id);
  for (const b of open) { for (const e of b.do) if (e.startsWith('item:') && s.item.includes(e.slice(5))) die('подарок выдан дважды: ' + e); stack.push([b.to, go(b, s)[1], depth + 1]); }
}
const lost = Object.keys(N).filter(i => !shown.has(i)); if (lost.length) die('нельзя дойти: ' + lost);
need(ends.length, 'игра не доходит до конца');
const me = new Set(), items = new Set();
for (const e of ends) { need(e.oasis === 20220, 'в конце на счёте Оазиса ' + e.oasis); need(e.item.length === 6, 'в конце предметов ' + e.item.length); need(e.stage === 4, 'вилла не принята'); need(e.done.includes('team') && e.done.includes('villa1'), 'дела не закрыты'); me.add(e.me); items.add(e.item.join()); }
console.log(`OK: экранов ${Object.keys(N).length}, состояний ${states}, концовок ${ends.length}; личный счёт в конце: ${[...me].sort().join(' или ')}; Оазис 25 000 → 20 220; предметы: ${[...items].join(' | ')}`);
