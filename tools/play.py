#!/usr/bin/env python3
"""Проходит игру в настоящем браузере нажатиями на кнопки. Запуск: python3 -m http.server 8123, затем python3 tools/play.py"""
import asyncio, random, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:8123/'

PEOPLE = ['monica', 'andre', 'anna', 'mike', 'kati']
END = {'M.more': 0, 'M.idle': 0, 'M.all': 1}

class Guide:
    """plan — чем заняться в свободном режиме: имя персонажа, 'invite', 'in', номер участка (вилла от начала до конца)
    или шаг одной виллы: ('start', n) до расчёта сметы, ('buy', n) до начала стройки, ('take', n) принять. В конце — итог дня."""
    def __init__(s, plan, answer):
        s.plan = [x for p in plan for x in ([('start', p), ('buy', p), ('take', p)] if isinstance(p, int) else [p])]; s.answer = answer; s.villa = [0, 2, 3]
    def __call__(s, i, o, st):
        t = s.plan[0] if s.plan else 'end'
        if i == '11.7': return s.villa.pop(0) if s.villa else 4
        if i == '14.0': return 4 if t in PEOPLE or t == 'end' else 2
        if i == '14.c':
            if t == 'end': return 0
            if t in PEOPLE: s.plan.pop(0); return PEOPLE.index(t)
            return 5
        if i == '14.g':
            if t in PEOPLE or t == 'end': return 0
            if t in ('in', 'invite'): s.plan.pop(0)
            return {'in': 1, 'invite': 'invite'}.get(t) or ('plot', t[1])
        if i == '15.6':
            if t[0] == 'start': s.plan.pop(0); return 0 if len(s.plan) == 0 or s.plan[0] != ('buy', t[1]) else 'wait1'
            return 'wait1'
        if i == '15.10':
            if t[0] == 'buy':
                s.plan.pop(0)
                if s.plan[:1] != [('take', t[1])]: return 0
                t = s.plan[0]
            if t[0] == 'take': s.plan.pop(0)
            return 'wait1'
        if i in END: return END[i] if not s.plan else 1 if i != 'M.all' else 0
        if i[0] in 'MBCD' and i[1] == '.' : return o[0]
        return s.answer(i, o)
guide = Guide

async def run(b, name, choose, vp=(390, 700), tg=False):
    c = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=True, permissions=['clipboard-read', 'clipboard-write'])
    await c.route('**telegram.org/**', lambda r: r.abort())
    if tg:
        await c.add_init_script("""window.__tg=[];window.Telegram={WebApp:{initData:'x',platform:'ios',isFullscreen:true,safeAreaInset:{top:47},contentSafeAreaInset:{top:46},requestFullscreen(){__tg.push('fullscreen')},shareToStory(u,p){__tg.push(u+' '+p.text)},downloadFile(p){__tg.push(p.url)},openLink(u){__tg.push(decodeURIComponent(u))},initDataUnsafe:{user:{id:7,username:'evgeniy_test'}},ready(){},expand(){__tg.push('expand')},isVersionAtLeast(){return true},disableVerticalSwipes(){},onEvent(){},openTelegramLink(u){__tg.push(decodeURIComponent(u))},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{notificationOccurred(){},impactOccurred(){}}}}""")
    p = await c.new_page(); errs = []; seen = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    await p.goto(URL + '?speed=25&new=1')
    for _ in range(420):
        await p.wait_for_function('window.__game&&__game.done', timeout=20000)
        i, st = await p.evaluate('[__game.id,__game.st]')
        if i == 'END': break
        seen.append(i)
        n = await p.evaluate('[...document.querySelectorAll("#body [data-b]")].filter(e=>e.offsetParent).map(e=>+e.dataset.b).filter(b=>__game.story.nodes[__game.id].buttons[b].to!=="LOCK")')
        k = ('home' if choose.answer(i, [0, 1]) == 0 else 'next') if i.startswith('19.') else choose(i, sorted(set(n)), st)
        over = await p.evaluate('''()=>{const H=document.querySelector('#stage').getBoundingClientRect();const bad=[];
          document.querySelectorAll('#body .btn,#body .dlg,#body .card,#body .talk,#body .box,#body .row,#body .cd,#body .hint').forEach(e=>{if(!e.offsetParent)return;const r=e.getBoundingClientRect();if(r.bottom>H.bottom+1||r.top<H.top-1||r.right>H.right+1)bad.push('за краем '+e.className)});
          document.querySelectorAll('#body .dlg,#body .talk,#body .card:not(.scr),#body .sl,#body .it,#body .btn,#body .pt,#body .hint,#body .cd>span').forEach(e=>{if(e.scrollHeight>e.clientHeight+3)bad.push('не влезло '+e.className+' '+(e.scrollHeight-e.clientHeight))});
          document.querySelectorAll('#body .cd>span').forEach(e=>{if(e.scrollWidth>e.clientWidth+2)bad.push('текст шире карточки: '+e.textContent)});
          const a=[...document.querySelectorAll('#body .btn,#body .tip,#body .pager')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()),t=document.querySelector('#tabs.on')?.getBoundingClientRect();if(t&&a.some(r=>r.bottom>t.top+1))bad.push('кнопка под вкладками');
          const h=document.querySelector('#head.on .ac')?.getBoundingClientRect();if(h&&[...document.querySelectorAll('#body .cd,#body .ttl,#body .club h2')].some(e=>e.getBoundingClientRect().top<h.bottom-1))bad.push('под счетами');return bad}''')
        if over: errs.append(f'{i}: {over}')
        if i.startswith('19.'):                                  # папка: текст копируется, «Перейти», дальше
            nets = ['tg', 'story', 'vk', 'ig', 'fb']
            await p.locator('#body [data-pick]').nth(1).click(); clip = await p.evaluate('navigator.clipboard.readText()')
            if 'startapp=ref_' not in clip or len(clip) < 60: errs.append(f'{i}: не скопировалось: {clip!r}')
            if tg:
                for x in nets: await p.locator(f'#body [data-net={x}]').click(); await p.locator('#body [data-go]').click()
                await p.locator('#body [data-save]').click()
            if k == 'home': await p.locator('#body [data-home]').click()
            elif i == '19.2': await p.locator('#body [data-grp=random]').click()
            else: await p.locator('#body .pt .fwd').click()
            await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000); continue
        if k == 'wait1': await p.wait_for_selector('[data-build].ok', timeout=20000); k = 1
        if i == '14.g' and k == 'invite':
            h = await p.evaluate('Object.keys(__game.st.house).find(k=>k>1)'); await p.locator(f'[data-look="={h}"]').click(); k = 2
        elif i == '14.g' and isinstance(k, tuple):
            await p.locator(f'[data-look="={k[1]}"]').click(); b0 = p.locator('#body .ca .btn:not(.alt)')
            await b0.click(); await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000); continue
        elif i == '14.g' and k == 1: await p.locator('[data-look="=1"]').click()
        await p.locator(f'#body [data-b="{k}"]').last.click()
        await p.wait_for_function(f'__game.id!=={i!r}||!__game.done', timeout=9000)
    else: errs.append('день не закончился, остановка на ' + i)
    st = await p.evaluate('__game.st')
    print(f"{name}: экранов {len(seen)}, Оазис {st['oasis']}, личный {st['me']}, вилл {st['villas']} {st['house']}, подарков {len(st['item'])}", '| ОШИБКИ ' + '; '.join(dict.fromkeys(errs)) if errs else '| ошибок нет')
    if tg: print('  Telegram:', await p.evaluate('__tg'), await p.evaluate('document.querySelector(".pl b").textContent'))
    await c.close(); return set(seen), errs

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--disable-gpu', '--disable-3d-apis']); cov = set(); bad = 0
        rnd = random.Random(5); first = lambda i, o: o[0]; last = lambda i, o: o[-1]; any_ = lambda i, o: rnd.choice(o)
        talk = list(PEOPLE)
        S, B, T = (lambda n: ('start', n)), (lambda n: ('buy', n)), (lambda n: ('take', n))
        runs = (('все по порядку, потом четыре виллы', guide([*talk, 'in', 2, *talk, 'invite', 3, *talk, 4, 5, *talk], last)),
                     ('виллы вперемешку, первые ответы', guide([S(4), 'anna', S(2), B(4), 'mike', 'monica', S(5), B(2), S(3), T(4), 'kati', 'kati', 'anna', B(5), B(3), T(2), T(3), T(5), 'kati', 'andre', *talk], first), (390, 844)),
                     ('ранний конец дня, маленький телефон', guide([3, 'kati', 'monica'], any_), (320, 560)),
                     ('Telegram на весь экран', guide(['monica', 'kati', S(5), S(2), B(5), B(2), T(2), 'kati', T(5), 'kati', 4, 3, 'invite', 'kati'], last), (412, 760), True),
                     ('компьютер', guide([3, 'kati', 'andre', 'andre', 'kati'], any_), (1440, 900)))
        pick = [int(x) for x in sys.argv[1:]] or range(len(runs))
        for s, e in await asyncio.gather(*(run(b, *runs[k]) for k in pick)): cov |= s; bad += len(e)
        await b.close()
        import json, pathlib
        st = json.loads((pathlib.Path(__file__).parent.parent / 'scenario/day1.json').read_text('utf-8'))
        print('не показаны:', sorted(n for n, v in st['nodes'].items() if v['kind'] != 'pushref' and n not in cov) or 'нет, пройдены все экраны'); sys.exit(bool(bad))
asyncio.run(main())
