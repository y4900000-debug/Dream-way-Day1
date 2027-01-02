"""Обход дня 3 в Chrome: случайные пути по всем кнопкам, раскладка на разных телефонах, бретелька, деньги.
Запуск: python3 -m http.server 8123 &  python3 tools/walk3.py [число проходов] [ШxВ] [зерно] [с каких экранов]"""
import asyncio, json, random, sys
from playwright.async_api import async_playwright
N = int(sys.argv[1]) if len(sys.argv) > 1 else 2; W, H = map(int, (sys.argv[2] if len(sys.argv) > 2 else '390x844').split('x')); SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 1; START = (sys.argv[4] if len(sys.argv) > 4 else 'a1.1').split(',')
LOOK = r'''() => { const st = document.querySelector('#stage'), R = st.getBoundingClientRect(), k = R.width / 780, g = __game.st.d3, out = [], tabs = document.querySelector('#tabs.on'), tt = tabs ? tabs.getBoundingClientRect().top : R.bottom;
 const co = st.classList.contains('coast'), ov = document.querySelector('#over.on .cardv') || document.querySelector('#over.on'), root = ov || document.querySelector('.d3sheet') || [...document.querySelectorAll('.d3note')].pop() || (co ? null : document.querySelector('#body'));
 const btn = []; if (root) { const inSc = e => e.closest('.d3sc,.cht,.trk,.zsl,.scr');
  for (const e of root.querySelectorAll('button')) { const r = e.getBoundingClientRect(); if (!r.width || e.disabled || e.closest('.rwx3.dm')) continue; if (getComputedStyle(e).visibility === 'hidden') continue; const sc = inSc(e), top = (r.top - R.top) / k, bot = (r.bottom - R.top) / k, nm = (e.textContent || e.dataset.r || '').trim().slice(0, 30);
    if (!sc) { if (bot > (tt - R.top) / k + 1 && root.id === 'body') out.push('под меню: ' + nm); if (r.bottom > R.bottom + 1 || r.top < R.top - 1 || r.left < R.left - 1 || r.right > R.right + 1) out.push('за краем: ' + nm); const h = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (h && !e.classList.contains('loc') && !e.contains(h) && !h.contains(e)) out.push('закрыта: ' + nm + ' ← ' + (h.className || h.id)); }
    else if (!e.closest('.zsl,.trk') && (r.left < R.left - 1 || r.right > R.right + 1)) out.push('шире экрана: ' + nm);
    if (e.scrollWidth > e.clientWidth + 3 && !getComputedStyle(e, ':after').animationName.match(/shine|sh/) && !e.dataset.r && !e.classList.contains('loc')) out.push('текст не влез: ' + nm); btn.push(nm); }
  const tb = root.querySelector('.scr3'); if (tb) { const T = tb.getBoundingClientRect(); for (const z of tb.children) { if (z.getBoundingClientRect().bottom > T.bottom + 1) out.push('планшет не влез: ' + z.className); if (z.scrollHeight > z.clientHeight + 3) out.push('зона не влезла: ' + z.className + ' ' + (z.scrollHeight - z.clientHeight)); } for (const b of tb.querySelectorAll('.zsl button,.ztm2>div,.zvl>div')) if (b.scrollHeight > b.clientHeight + 3) out.push('карточка не влезла: ' + b.textContent.slice(0, 20)); }
  for (const e of root.querySelectorAll('.say,.dlg,.wc,.d3tk .say,.pbx3 h3,.pbx3 p,.prx,.pw p')) if (!e.closest('.wc') && e.scrollHeight > e.clientHeight + 6 && e.clientHeight) out.push('реплика не влезла: ' + e.className + ' ' + e.textContent.slice(0, 40));
  const dl = root.querySelector('.d3say .dlg, .cab .dlg, .d3tk'), sy = root.querySelector('.say'); if (dl && sy && sy.getBoundingClientRect().bottom > dl.getBoundingClientRect().bottom + 2) out.push('реплика вылезла: ' + sy.textContent.slice(0, 40));
  const d3 = root.querySelector('.d3say'), an = root.querySelector('.d3ans'); if (d3 && an) { const a = an.getBoundingClientRect().top, b = d3.getBoundingClientRect().bottom; if (a < b - 1) out.push('ответы на реплике'); }
  const wc = root.querySelector('.wc'); if (wc && an) { if (an.getBoundingClientRect().top < wc.getBoundingClientRect().bottom) out.push('ответы на сообщении'); }
  for (const e of root.querySelectorAll('span,b,p,h2,h3,h4,em,small,button')) { if (!e.offsetHeight || !e.textContent.trim() || e.children.length) continue; const z = parseFloat(getComputedStyle(e).fontSize); if (z < 25.5) out.push('мелко ' + z + ': ' + e.textContent.slice(0, 25)); } }
 if (/undefined|NaN|\[object|\{\w\}/.test(document.querySelector('#body').innerText)) out.push('дырка в тексте: ' + document.querySelector('#body').innerText.match(/.{0,20}(undefined|NaN|\[object|\{\w\}).{0,20}/)[0]);
 for (const i of document.querySelectorAll('#stage img')) if (i.complete && !i.naturalWidth && i.getAttribute('src')) out.push('нет картинки ' + i.src);
 return { at: g?.at, done: st.classList.contains('done'), note: !![...document.querySelectorAll('.d3note')].pop(), noteDone: !!document.querySelector('.d3note.done'), sheet: !!document.querySelector('.d3sheet'), co, out: [...new Set(out)], me: __game.st.me, oa: __game.st.oasis, end: g?.at === '@end' }; }'''
WATCH = r'''() => { window.__fr = []; const b = document.querySelector('#bg'); let l = ''; new MutationObserver(() => { const k = b.dataset.k; if (k !== l) { l = k; __fr.push(k); } }).observe(b, { attributes: true }); }'''
# TGSIM: пятый аргумент tg — как в Telegram на весь экран: сверху занято системными кнопками
TG='''window.Telegram={WebApp:{initData:'x',isFullscreen:true,safeAreaInset:{top:47,bottom:34},contentSafeAreaInset:{top:46,bottom:0},platform:'ios',version:'9.0',initDataUnsafe:{user:{id:77,username:'very_long_nickname_oasis',first_name:'Е'}},ready(){},expand(){},onEvent(){},isVersionAtLeast(){return true},requestFullscreen(){},disableVerticalSwipes(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){this.v=1},hide(){this.v=0},onClick(f){this.f=f}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}},openTelegramLink(u){window.__l=u},openLink(){},lockOrientation(){},enableClosingConfirmation(){}}}'''
FULL = len(sys.argv) > 5 and sys.argv[5] == 'tg'
seen, bad, trace = {}, {}, []
async def run(br, i):
    rnd = random.Random(SEED * 1000 + i); c = await br.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, permissions=['clipboard-write']); await c.route('**telegram.org/**', lambda r: r.abort())
    if FULL: await c.add_init_script(TG)
    p = await c.new_page(); err = []; p.on('pageerror', lambda e: err.append(str(e)[:200])); p.on('response', lambda r: err.append(f'{r.status} {r.url}') if r.status >= 400 else None); c.on('page', lambda q: asyncio.ensure_future(q.close()) if q != p else None)
    await p.goto(f'http://localhost:8123/?speed=30&s=' + START[i % len(START)]); await p.wait_for_function('window.__game && __game.st.d3', timeout=15000); await p.evaluate(WATCH); await p.evaluate("window.open=()=>null")
    last, stuck, path, visits = '', 0, [], {}
    for step in range(600):
        await p.wait_for_timeout(70); s = await p.evaluate(LOOK); 
        for e in err: bad.setdefault(f'ОШИБКА {e}', f"{s['at']} путь {path[-6:]}")
        err.clear()
        ready = s['noteDone'] if s['note'] else s['done'] or s['co'] or s['sheet']
        if not ready: stuck += 1; 
        if not ready and stuck < 90: continue
        if not ready: bad.setdefault(f"застрял на {s['at']}", str(path[-6:])); break
        stuck = 0
        if ready and not s['co']:
            await p.wait_for_timeout(40); s = await p.evaluate(LOOK)
            for o in s['out']: bad.setdefault(f"{s['at']}{' (часы)' if s['note'] else ''}: {o}", f'{W}x{H}')
        seen[s['at']] = seen.get(s['at'], 0) + 1
        if s['me'] < 0 or s['oa'] < 0: bad.setdefault('счёт ушёл в минус', str(path[-6:]))
        if s['end'] and not s['note']: break
        if s['co'] and not s['note'] and await p.evaluate('__game.coast.busy()') and rnd.random() < .9: continue
        # выбор кнопки: чаще те, где ещё не были
        t = await p.evaluate(r'''([r, over]) => { const co = document.querySelector('#stage.coast'); let l;
          if (co) l = [...document.querySelectorAll('#coast button')].filter(e => e.offsetWidth && !e.disabled); else { const n = [...document.querySelectorAll('.d3note')].pop() || document.querySelector('#over.on .cardv') || document.querySelector('#over.on') || document.querySelector('.d3sheet'); l = [...(n || document.querySelector('#body')).querySelectorAll('button,div[data-go]')].filter(e => e.offsetWidth && !e.disabled && !e.closest('.rwx3.dm') && (!('back3' in e.dataset) || /^@(pad|fin|team)/.test(__game.st.d3.at))); if (!n) { l.push(...document.querySelectorAll('#tabs.on button')); const m = l.filter(e => e.closest('.pmain,.d3ans,.acts,.d3foot,.d3pg')); const hot = n ? null : document.querySelector('.row.on,.loc.hot3 .cd,[data-act=order]'); if (hot && r[1] < .6) { hot.click(); return 'горячая: ' + hot.textContent.trim().slice(0, 20); } if (m.length && r[1] < .8) l = m; } }
          if (!l.length) return null; const e = l[Math.floor(r[0] * l.length)]; const nm = (e.textContent.trim() || e.dataset.r || e.className).slice(0, 26); if (co && r[1] < .35) { __game.coast.close(); return '(закрыть магазин)'; } e.click(); return nm; }''', [[rnd.random(), rnd.random()], 0])
        path.append(f"{s['at']}→{t}")
        n = await p.evaluate('__game.st.me')
        if n > s['me'] + 150 and n != 3000 and n != 3000 - 0: bad.setdefault(f"деньги +{n - s['me']}", str(path[-14:]))
    fr = await p.evaluate('__fr')
    for a, b in zip(fr, fr[1:]):
        if a.startswith('d3:k17') and not b.startswith('d3:k18'): bad.setdefault(f'бретелька: после {a} сразу {b}', str(i))
    s = await p.evaluate(LOOK); trace.append((i, s['at'], len(path), s['me'], s['oa'])); await c.close()
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for i in range(0, N, 2): await asyncio.gather(*[run(b, j) for j in range(i, min(N, i + 2))])
        await b.close()
    nodes = json.load(open('scenario/day3.json'))['nodes']; miss = [n for n in nodes if n not in seen]
    print(f'{W}x{H}: проходов {N}, до конца {sum(t[1] == "@end" for t in trace)}, экранов {len(seen)}, не были: {len(miss)} {miss}'); print(trace)
    for k, v in bad.items(): print('✗', k, '|', v)
asyncio.run(main())
