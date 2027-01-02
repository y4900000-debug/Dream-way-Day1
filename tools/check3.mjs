// Проверка дня 3: цели кнопок, достижимость кадров, картинки, бретелька, тексты.
import fs from 'node:fs'; import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const S = J('scenario/day3.json'), T = J('locales/day3.ru.json'), U = J('locales/day3.ui.ru.json'), N = S.nodes, src = fs.readFileSync(path.join(R, 'app/day3.js'), 'utf8'), bad = [];
const V = new Set([...src.matchAll(/^    async (\w+)\(my/gm)].map(m => m[1]).concat(['shop', 'home', 'cam', 'share', 'mood']));
const ok = to => N[to] || to[0] === '@' && V.has(to.slice(1).split(':')[0]);
const exp = to => to.startsWith('@mood:') ? ['а', 'б', 'в'].map(x => 'b' + to.slice(6) + x) : [to];
for (const n of Object.values(N)) {
  if (!n.buttons.length) bad.push(n.id + ': нет кнопок');
  n.buttons.forEach((b, i) => { for (const t of exp(b.to)) if (!ok(t)) bad.push(`${n.id}: нет цели ${t}`); const l = T[`${n.id}.b${i}`]; if (!l && n.kind !== 'dream' && n.kind !== 'club0' && n.kind !== 'fly') bad.push(`${n.id}: пустая кнопка`); if (/\.$/.test(l || '')) bad.push(`${n.id}: точка в кнопке`); });
  { const t = T[n.id + '.text'] || ''; if (t && t !== '-' && !/[.!?…:;]["»)]*$/.test(t)) bad.push(n.id + ': нет точки в конце реплики'); }   // озвучке нужна точка, иначе съедается окончание
  const k = (n.art || '').split('~')[0]; if (k && ['say', 'watch', 'dream', 'fade'].includes(n.kind) && !fs.existsSync(path.join(R, `assets/d3/${k}.webp`))) bad.push(`${n.id}: нет картинки ${k}`);
}
// входы, которые открывает сам модуль
const seen = new Set(), go = id => { if (!N[id] || seen.has(id)) return; seen.add(id); N[id].buttons.forEach(b => exp(b.to).forEach(go)); };
['a1.1', 'a9.6', 'b10.1', 'b12.1', 'b12.14', 'b12.15', 'b12.16', 'b12.17', 'b12.18', 'b14.0', 'b14.6', 'a7.2', 'a7.3', 'a7.4', 'a7.5'].forEach(go);
for (const id of Object.keys(N)) if (!seen.has(id)) bad.push(id + ': в этот кадр нельзя попасть');
for (const m of U.msgs) if (!fs.existsSync(path.join(R, `assets/d3/${m.art}.webp`)) && !['andre', 'mike', 'club', 'map'].includes(m.art)) bad.push(`сообщение ${m.id}: нет картинки ${m.art}`);
for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (!U.msgs.some(m => m.id === `${a}:${b}`)) bad.push(`нет сообщения на счёт ${a}:${b}`);
for (const t of [...src.matchAll(/'(@\w+)/g)].map(m => m[1])) if (!['@day', '@me', '@Jackson'].includes(t) && !V.has(t.slice(1))) bad.push(`в day3.js нет экрана ${t}`);
for (const a of ['7.4а', '7.4б', '7.4в']) if (N['b' + a].art !== 'k17') bad.push('бретелька должна спасть на b' + a);
if (!/frame === 'k17' && nx !== 'k18'/.test(src)) bad.push('пропало правило бретельки');
if (bad.length) { console.log('ДЕНЬ 3, ошибки:\n' + bad.join('\n')); process.exit(1); }
console.log(`OK день 3: кадров ${Object.keys(N).length}, все достижимы; сообщений ${U.msgs.length}`);
