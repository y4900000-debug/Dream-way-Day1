#!/usr/bin/env python3
"""Проходит игру в настоящем браузере нажатиями на кнопки. Запуск: python3 -m http.server 8123, затем python3 tools/play.py"""
import asyncio, random, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:8123/'

async def run(b, name, choose, vp=(390, 700), tg=False):
    c = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=True)
    await c.route('**telegram.org/**', lambda r: r.abort())
    if tg:
        await c.add_init_script("""window.__tg=[];window.Telegram={WebApp:{initData:'x',initDataUnsafe:{user:{id:7,username:'evgeniy_test'}},ready(){},expand(){__tg.push('expand')},isVersionAtLeast(){return true},disableVerticalSwipes(){},onEvent(){},openTelegramLink(u){__tg.push(u)},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{notificationOccurred(){},impactOccurred(){}}}}""")
    p = await c.new_page(); errs = []; seen = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    await p.goto(URL + '?speed=25&new=1')
    for _ in range(400):
        await p.wait_for_function('window.__game&&__game.done', timeout=20000)
        i = await p.evaluate('__game.id')
        if i == 'END': break
        seen.append(i)
        n = await p.evaluate('[...document.querySelectorAll("#body [data-b]")].map(e=>+e.dataset.b).filter(b=>__game.story.nodes[__game.id].buttons[b].to!=="LOCK")')
        opts = sorted(set(n)); k = choose(i, opts)
        over = await p.evaluate('''()=>{const H=document.querySelector('#stage').getBoundingClientRect();const bad=[];
          document.querySelectorAll('#body .btn,#body .dlg,#body .card,#body .talk,#body .box,#body .row').forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom>H.bottom+1||r.top<H.top-1||r.right>H.right+1)bad.push('за краем '+e.className)});
          document.querySelectorAll('#body .dlg,#body .talk,#body .card:not(.scr),#body .sl,#body .it,#body .btn,#body .pt').forEach(e=>{if(e.scrollHeight>e.clientHeight+3)bad.push('не влезло '+e.className+' '+(e.scrollHeight-e.clientHeight))});
          const a=[...document.querySelectorAll('#body .btn')].map(e=>e.getBoundingClientRect()),t=document.querySelector('#tabs.on')?.getBoundingClientRect();if(t&&a.some(r=>r.bottom>t.top+1))bad.push('кнопка под вкладками');return bad}''')
        if over: errs.append(f'{i}: {over}')
        await p.locator(f'#body [data-b="{k}"]').last.click()
        await p.wait_for_function(f'__game.id!=={i!r}||!__game.done', timeout=8000)
    st = await p.evaluate('__game.st')
    print(f"{name}: экранов {len(seen)}, Оазис {st['oasis']}, личный {st['me']}, вилл {st['villas']}, подарков {len(st['item'])}, стиль {st['style']}", '| ОШИБКИ ' + '; '.join(dict.fromkeys(errs)) if errs else '| ошибок нет')
    if tg: print('  Telegram:', await p.evaluate('__tg'), await p.evaluate('document.querySelector(".pl b").textContent'))
    await c.close(); return set(seen), errs

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome'); cov = set(); bad = 0
        def roam():  # на вилле обойти всё, потом дальше
            done = set()
            def f(i, o):
                if i != '11.7': return None
                for k in (0, 2, 3):
                    if k not in done: done.add(k); return k
                return 4
            return f
        def mk(pick):
            r = roam(); return lambda i, o: r(i, o) if i == '11.7' else pick(i, o)
        rnd = random.Random(5)
        for args in (('первые ответы', mk(lambda i, o: o[0])), ('вторые ответы, высокий экран', mk(lambda i, o: o[-1]), (390, 844)),
                     ('случайные, маленький телефон', mk(lambda i, o: rnd.choice(o)), (320, 560)), ('Telegram', mk(lambda i, o: o[-1]), (412, 760), True), ('компьютер', mk(lambda i, o: rnd.choice(o)), (1440, 900))):
            s, e = await run(b, *args); cov |= s; bad += len(e)
        await b.close()
        import json, pathlib
        st = json.loads((pathlib.Path(__file__).parent.parent / 'scenario/day1.json').read_text('utf-8'))
        print('не показаны:', sorted(n for n, v in st['nodes'].items() if v['kind'] != 'pushref' and n not in cov) or 'нет, пройдены все экраны'); sys.exit(bool(bad))
asyncio.run(main())
