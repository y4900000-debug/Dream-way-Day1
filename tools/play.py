#!/usr/bin/env python3
"""Проходит игру в настоящем браузере нажатиями на кнопки. Запуск: python3 -m http.server 8123, затем python3 tools/play.py"""
import asyncio, random, sys
from playwright.async_api import async_playwright
URL = 'http://localhost:8123/'
LAYOUT = '''()=>{const H=document.querySelector('#stage').getBoundingClientRect();const bad=[];
  document.querySelectorAll('#body .btn,#body .dlg,#body .card,#body .talk,#body .box,#body .gbox,#body .row,#body .cd,#body .hint,#body .scene-p,#body .kbox,#body .hc').forEach(e=>{if(!e.offsetParent)return;const r=e.getBoundingClientRect();if(r.bottom>H.bottom+1||r.top<H.top-1||r.right>H.right+1)bad.push('за краем '+e.className)});
  document.querySelectorAll('#body .dlg,#body .talk,#body .card:not(.scr),#body .sl,#body .btn,#body .hint,#body .cd>span,#body .scene-p,#body .sh').forEach(e=>{if(e.offsetParent&&e.scrollHeight>e.clientHeight+3)bad.push('не влезло '+e.className+' '+(e.scrollHeight-e.clientHeight))});
  const a=[...document.querySelectorAll('#body .btn,#body .pager')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect()),t=document.querySelector('#tabs.on')?.getBoundingClientRect();if(t&&a.some(r=>r.bottom>t.top+1))bad.push('кнопка под вкладками');
  const h=document.querySelector('#head.on .ac')?.getBoundingClientRect();if(h&&[...document.querySelectorAll('#body .cd,#body .ttl,#body .club h2,#body .gbox,#body .box')].some(e=>e.offsetParent&&e.getBoundingClientRect().top<h.bottom-1))bad.push('под счетами');return bad}'''

async def run(b, name, pick, vp=(390, 700), tg=False, speed=30):
    c = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=True)
    await c.route('**telegram.org/**', lambda r: r.abort())
    if tg:
        await c.add_init_script("""window.__tg=[];window.Telegram={WebApp:{initData:'x',platform:'ios',isFullscreen:true,safeAreaInset:{top:47},contentSafeAreaInset:{top:46},requestFullscreen(){__tg.push('fullscreen')},initDataUnsafe:{user:{id:7,username:'evgeniy_test'}},ready(){},expand(){},close(){__tg.push('close')},isVersionAtLeast(){return true},disableVerticalSwipes(){},onEvent(){},openTelegramLink(u){__tg.push(u)},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{notificationOccurred(){},impactOccurred(){}}}}""")
    p = await c.new_page(); errs = []; seen = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    await p.goto(URL + f'?speed={speed}&new=1')
    for _ in range(400):
        try: await p.wait_for_function('window.__game&&__game.done', timeout=30000)
        except Exception: print('   завис на экране', await p.evaluate('__game.id')); await p.screenshot(path='/tmp/hang.png'); raise
        i = await p.evaluate('__game.id')
        if i in ('END', 'D3'): break   # день 3 обходит walk3.py
        seen.append(i)
        over = await p.evaluate(LAYOUT)
        if over: errs.append(f'{i}: {over}')
        kind = await p.evaluate('__game.story.nodes[__game.id].kind')
        if kind == 'styles':          # листаем, открываем описание, выбираем
            for _ in range(pick.randrange(4)): await p.locator('#body .ar.r').click()
            for _ in range(2): await p.locator('#body [data-rep="1"]').click(); await p.wait_for_timeout(150)   # три реплики Андре — потом можно выбрать
            await p.locator('#body .sty.on').click(); await p.wait_for_timeout(200)
            if await p.evaluate("__game.st.style!=='lagoon'"):   # чужой участок: кнопки выбора нет, возвращаемся к «Изумрудной лагуне»
                if await p.locator('#body [data-pickst]').count() or await p.locator('#body .stl>.acts .btn').is_visible(): errs.append(f'{i}: можно выбрать чужой стиль')
                await p.locator('#body [data-closest]').click(); await p.wait_for_timeout(500); await p.locator('#body .dots [data-style="=2"]').click(); await p.wait_for_timeout(300); await p.locator('#body .sty.on').click(); await p.wait_for_timeout(300)
            if pick.random() < .5: await p.locator('#body [data-pickst]').click(); await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000); continue
            await p.locator('#body [data-closest]').click(); await p.wait_for_timeout(500)
        if kind == 'plots' and await p.locator('#body .swb.r').count():   # листаем участки и возвращаемся к №1
            await p.locator('#body .swb.r').click(); await p.wait_for_timeout(300); await p.locator('#body [data-plot=home]').click(); await p.wait_for_timeout(300)
        if kind == 'folder':   # открываем проект из папки
            await p.locator('#body [data-proj]').click(); await p.wait_for_selector('#over.on .pjc'); await p.locator('#over [data-close]').click()
        if kind == 'tour':
            for _ in range(3): await p.locator('#body .ar.r').click(); await p.wait_for_timeout(150)
        if kind in ('cab', 'shelf') and pick.random() < .08 and await p.locator('[data-tab=inventory].op').count():
            await p.locator('[data-tab=inventory]').click(); await p.wait_for_selector('#over.on'); await p.evaluate('__game.back()')
        n = await p.evaluate('[...document.querySelectorAll("#body [data-b],#board [data-b]")].filter(e=>e.offsetParent).map(e=>+e.dataset.b).filter(b=>__game.story.nodes[__game.id].buttons[b].to!=="LOCK")')
        n = sorted(set(n))
        if not n and i == '2.6':   # вместо кнопки мигает вкладка «Дела»
            await p.locator('[data-tab=deals]').click(); await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000); continue
        if not n and i == '9.2':   # часы не активированы: активируем в инвентаре
            await p.locator('[data-tab=inventory]').click(); await p.wait_for_selector('#over.on'); await p.locator('#over [data-item=watch]').click(); await p.locator('#over [data-activate=watch]').click()
            await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000); continue
        if not n and await p.evaluate('(()=>{const n=__game.story.nodes[__game.id];return n.kind==="shelf"||n.buttons.length===1&&document.querySelector("#body .acts")&&!document.querySelector("#body [data-b]")})()'):
            if kind == 'shelf' and pick.random() < .5:   # смотрим новый предмет и закрываем карточку — история идёт дальше
                await p.locator('#body .sh.nw').click(); await p.wait_for_selector('#over.on .cardv'); await p.locator('#over [data-uncard]').click()
            else: await p.evaluate('__game.back()')   # верхняя кнопка «Назад» Telegram
            await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000); continue
        if not n:
            if await p.evaluate('__game.story.nodes[__game.id].buttons[0].to') and (await p.evaluate(f'document.querySelector("#stage").dataset.id'))==i and kind in ('lift','girl'):
                await p.wait_for_function(f'__game.id!=={i!r}', timeout=15000); continue
            errs.append(f'{i}: нет кнопок'); break
        if kind == 'map' and i in ('d5.1', 'd5.13', 'd5.18'):   # такси само летит по карте и входит
            await p.wait_for_function(f'__game.id!=={i!r}', timeout=15000); continue
        k = pick.choice(n)
        await p.locator(f'#body [data-b="{k}"],#board [data-b="{k}"]').first.click()
        try: await p.wait_for_function(f'__game.id!=={i!r} || document.querySelector("#over.on")', timeout=15000)
        except Exception: errs.append(f'{i}: не ушли дальше'); break
        if i == 'd5.15a':   # планшет достают из инвентаря
            await p.wait_for_selector('#over.on'); await p.locator('#over [data-item=tablet]').click(); await p.locator('#over [data-activate=tablet]').click()
            await p.wait_for_function(f'__game.id!=={i!r}', timeout=9000)
        if i == 'd5.22e': await p.wait_for_timeout(1200)
        if await p.locator('#coast.on').count():   # робот открыл магазин: выходим, вечер продолжается
            await p.evaluate('__game.coast.back()'); await p.wait_for_timeout(300)
        if await p.locator('#over.on [data-cont]').count(): await p.locator('#over [data-cont]').click()
    st = await p.evaluate('__game.st'); last = await p.evaluate('__game.id')
    if last not in ('END', 'D3'): errs.append(f'не дошли до конца: {last}')
    if st['oasis'] != 20220 or st['me'] not in (450, 950) or len(st['item']) != 6: errs.append(f'итог не сходится: {st["oasis"]} {st["me"]} {st["item"]}')
    if tg:
        tgl = await p.evaluate('__tg')
        if 'fullscreen' not in tgl: errs.append('нет полного экрана')
        if '7.5' in seen and not any('Oasis_2050' in x for x in tgl if isinstance(x, str)) and st['me'] == 850: errs.append('канал не открылся')
    await p.screenshot(path=f'/tmp/play-{name}.png'); await c.close()
    print(f'{name}: экранов {len(seen)}, личный {st["me"]}, ошибок {len(errs)}'); [print('  ', e) for e in errs[:12]]
    return not errs

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--disable-gpu', '--disable-3d-apis'])
        ok = []
        only = sys.argv[1:]
        for name, seed, vp, tg in [('phone', 1, (390, 700), False), ('tall', 2, (390, 844), True), ('small', 3, (360, 640), False), ('wide', 4, (820, 1180), False), ('tg-mini', 5, (375, 667), True)]:
            if only and name not in only: continue
            ok.append(await run(b, name, random.Random(seed), vp, tg))
        await b.close()
        sys.exit(0 if all(ok) else 1)
if __name__ == '__main__': asyncio.run(main())
