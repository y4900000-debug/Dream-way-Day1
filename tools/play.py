#!/usr/bin/env python3
"""Проходит игру в настоящем браузере нажатиями на кнопки. Запуск: python3 -m http.server 8123, затем python3 tools/play.py"""
import asyncio, random, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:8123/'

PEOPLE = ['monica', 'andre', 'anna', 'mike', 'kati']
END = {'M.more': 0, 'M.idle': 0, 'M.all': 1}

def guide(plan, answer, leave=()):
    """plan — чем заняться в свободном режиме: имя персонажа, номер участка, 'invite', 'in', 'wait' или 'end'."""
    plan, q = list(plan), {'villa': [0, 2, 3]}
    def f(i, o, st):
        if i == '11.7': return q['villa'].pop(0) if q['villa'] else 4
        if i in ('14.0', '14.c', '14.g'):
            while plan and plan[0] == 'wait': plan.pop(0); return 'wait'
            t = plan[0] if plan else 'end'
            who = 'monica' if t == 'end' else t if t in PEOPLE else None
            if who:
                if i == '14.0': return 4
                if i == '14.g': return 0
                if t != 'end': plan.pop(0)
                return PEOPLE.index(who)
            if i == '14.0': return 2
            if i == '14.c': return 5
            plan.pop(0); return {'invite': 2, 'in': 1}.get(t) or ('plot', t)
        if i == '15.10': return 0 if st['plot'] in leave and not st['told'] else 'accept'
        if i in END and not plan: return END[i]
        if i in END: return 1 if i != 'M.all' else 0
        if i[0] in 'MCD' and i[1] == '.' and i != 'M.ready' and i != 'C.ready': return o[0]
        return answer(i, o)
    return f

async def run(b, name, choose, vp=(390, 700), tg=False):
    c = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=True)
    await c.route('**telegram.org/**', lambda r: r.abort())
    if tg:
        await c.add_init_script("""window.__tg=[];window.Telegram={WebApp:{initData:'x',initDataUnsafe:{user:{id:7,username:'evgeniy_test'}},ready(){},expand(){__tg.push('expand')},isVersionAtLeast(){return true},disableVerticalSwipes(){},onEvent(){},openTelegramLink(u){__tg.push(decodeURIComponent(u))},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{notificationOccurred(){},impactOccurred(){}}}}""")
    p = await c.new_page(); errs = []; seen = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    await p.goto(URL + '?speed=25&new=1')
    for _ in range(600):
        await p.wait_for_function('window.__game&&__game.done', timeout=20000)
        i, st = await p.evaluate('[__game.id,__game.st]')
        if i == 'END': break
        seen.append(i)
        n = await p.evaluate('[...document.querySelectorAll("#body [data-b]")].filter(e=>e.offsetParent).map(e=>+e.dataset.b).filter(b=>__game.story.nodes[__game.id].buttons[b].to!=="LOCK")')
        k = choose(i, sorted(set(n)), st)
        over = await p.evaluate('''()=>{const H=document.querySelector('#stage').getBoundingClientRect();const bad=[];
          document.querySelectorAll('#body .btn,#body .dlg,#body .card,#body .talk,#body .box,#body .row,#body .cd,#body .hint').forEach(e=>{if(!e.offsetParent)return;const r=e.getBoundingClientRect();if(r.bottom>H.bottom+1||r.top<H.top-1||r.right>H.right+1)bad.push('за краем '+e.className)});
          document.querySelectorAll('#body .dlg,#body .talk,#body .card:not(.scr),#body .sl,#body .it,#body .btn,#body .pt,#body .hint,#body .cd>span').forEach(e=>{if(e.scrollHeight>e.clientHeight+3)bad.push('не влезло '+e.className+' '+(e.scrollHeight-e.clientHeight))});
          document.querySelectorAll('#body .cd>span').forEach(e=>{if(e.scrollWidth>e.clientWidth+2)bad.push('текст шире карточки: '+e.textContent)});
          const a=[...document.querySelectorAll('#body .btn')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()),t=document.querySelector('#tabs.on')?.getBoundingClientRect();if(t&&a.some(r=>r.bottom>t.top+1))bad.push('кнопка под вкладками');
          const h=document.querySelector('#head.on .ac')?.getBoundingClientRect();if(h&&[...document.querySelectorAll('#body .cd,#body .ttl,#body .club h2')].some(e=>e.getBoundingClientRect().top<h.bottom-1))bad.push('под счетами');return bad}''')
        if over: errs.append(f'{i}: {over}')
        if k == 'wait': await p.wait_for_function('!__game.st.cur||__game.st.told', timeout=20000); continue
        if k == 'accept': await p.wait_for_selector('[data-build].ok', timeout=20000); k = 1
        if i == '14.g':
            look = k[1] if isinstance(k, tuple) else None
            if look: 
                await p.locator(f'[data-look="={look}"]').click(); k = look + 2
                if not await p.locator(f'#body [data-b="{k}"]').count(): errs.append(f'участок {look} закрыт'); k = 0
            elif k: await p.locator('[data-look="=1"]').click()
        await p.locator(f'#body [data-b="{k}"]').last.click()
        await p.wait_for_function(f'__game.id!=={i!r}||!__game.done', timeout=9000)
    st = await p.evaluate('__game.st')
    print(f"{name}: экранов {len(seen)}, Оазис {st['oasis']}, личный {st['me']}, вилл {st['villas']} {st['house']}, подарков {len(st['item'])}", '| ОШИБКИ ' + '; '.join(dict.fromkeys(errs)) if errs else '| ошибок нет')
    if tg: print('  Telegram:', await p.evaluate('__tg'), await p.evaluate('document.querySelector(".pl b").textContent'))
    await c.close(); return set(seen), errs

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome'); cov = set(); bad = 0
        rnd = random.Random(5); first = lambda i, o: o[0]; last = lambda i, o: o[-1]; any_ = lambda i, o: rnd.choice(o)
        talk = list(PEOPLE)
        runs = (('всё по порядку, первые ответы', guide([*talk, 'in', *talk, 2, *talk, 3, 4, *talk, 5, *talk], first)),
                     ('уходит со стройки, вторые ответы, высокий экран', guide(['invite', 4, 'monica', 'mike', 'wait', 'monica', 2, 'wait', 'mike', 'kati', 'monica', 'monica', 'monica', 5, 'andre', 'wait', 'mike', 3, *talk], last, leave=(4, 2, 5)), (390, 844)),
                     ('ранний конец дня, маленький телефон', guide(['kati', 'monica', 'monica'], any_), (320, 560)),
                     ('Telegram', guide([5, 'kati', 4, 3, 2, 'kati'], last), (412, 760), True),
                     ('компьютер', guide([3, 'kati', 'andre', 'andre'], any_), (1440, 900)))
        pick = [int(x) for x in sys.argv[1:]] or range(len(runs))
        for s, e in await asyncio.gather(*(run(b, *runs[k]) for k in pick)): cov |= s; bad += len(e)
        await b.close()
        import json, pathlib
        st = json.loads((pathlib.Path(__file__).parent.parent / 'scenario/day1.json').read_text('utf-8'))
        print('не показаны:', sorted(n for n, v in st['nodes'].items() if v['kind'] != 'pushref' and n not in cov) or 'нет, пройдены все экраны'); sys.exit(bool(bad))
asyncio.run(main())
