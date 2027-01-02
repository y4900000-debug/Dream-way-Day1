#!/usr/bin/env python3
"""Список реплик для озвучки: voice/lines.json (ключ, голос, текст). Запускается из build.py."""
import json, re, hashlib, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = json.load(open(os.path.join(R, 'voice', 'voices.json')))
MODEL = VOICES.pop('_model', 'eleven_multilingual_v2'); PROVIDER = VOICES.pop('_provider', 'eleven')   # eleven | fish
d = json.load(open(os.path.join(R, 'scenario', 'day1.json'))); T = json.load(open(os.path.join(R, 'locales', 'ru.json'))); U = json.load(open(os.path.join(R, 'locales', 'ui.ru.json')))
SKIP_KINDS = {'deals', 'shelf', 'reward', 'teamchat', 'boarding', 'flight', 'club', 'map', 'note', 'endcard', 'dawn', 'tour', 'villa', 'key', 'lift', 'door', 'floors', 'reply'}
STY = ['lagoon', 'flamingo', 'pearl', 'neon', 'graphite']
def clean(t):
    t = re.sub(r'^(iМоника|Моника)\s*:\s*', '', t.strip()); t = t.replace('iМоник', 'Аймоник').replace('DMC', 'ди-эм-си').replace('GRAM', 'грам').replace('TON', 'тон')
    for a_, b_ in (('Romanée-Conti', 'Романе-Конти'), ('Geisha Nido', 'Гейша Нидо'), ('Hacienda La Esmeralda', 'Асьенда Ла Эсмеральда'), ('ESCP Business School', 'Эс-Си-Пи Бизнес Скул'), ('DAMAC Properties', 'Дамак Пропертис'), ('DreamWay', 'Дрим Вэй'), ('Telegram', 'Телеграм'), ('Oasis', 'Оазис'), ('ДЕЛО', 'дело')): t = t.replace(a_, b_)   # как произносить иностранные названия
    t = re.sub(r',?\s*\{name\}\s*([,!?.]?)', r'\1', t)   # имя игрока не озвучиваем: на экране оно есть, в голосе — нет
    return re.sub(r'\s+', ' ', t).strip()
L = []
def add(k, who, t):
    if who in VOICES and t and t != '-': L.append({'id': k, 'who': who, 'voice': VOICES[who], 'text': clean(t)})
for k, n in d['nodes'].items():
    who, kind, art = n.get('who'), n['kind'], n.get('art') or ''
    t = T.get(k + '.text', '')
    if U.get('cap', {}).get(k, '').startswith('СПЕЙСИ'): add(k, 'house', t); continue   # робот Спейси: его реплики по сценарию
    if kind in SKIP_KINDS or who in (None, 'system', 'team'):
        if k in U.get('voice', {}): add(k, 'house', U['voice'][k])
        continue
    if kind == 'styles':
        for s in STY:
            for i, x in enumerate(U['styles'][s][5]): add(f'sty-{s}-{i}', 'andre', x)
        continue
    if '{bath}' in t:   # проект Андре: текст зависит от ответов игрока — все сочетания
        for b in U['ans']['bath']:
            for l in U['ans']['living']:
                for c in U['ans']['base']: add(f'{k}~{b}~{l}~{c}', who, t.replace('{bath}', U['ans']['bath'][b]).replace('{living}', U['ans']['living'][l]).replace('{base}', U['ans']['base'][c]))
        continue
    if '{style}' in t:
        for s in STY: add(f'{k}-{s}', who, t.replace('{style}', U['styles'][s][0]))
        continue
    add(k, who, t)
for i, w in enumerate(U['work'][1:], 1): add(f'work-{i}', 'andre', w[3])
for s in STY[1:]: add(f'work-2-{s}', 'andre', U['workAlt2'].replace('{style}', U['styles'][s][0]))
for i, x in enumerate(U['stagesAlt'][1:], 1): add(f'stage-{i}', 'mike', x)
for i, x in enumerate(U['plots']['list']):
    if i != 2: add(f'plot-{i}', 'mike', x[0])
add('wake-ask', 'monica', U['wake']['ask'])   # iМоника ждёт, пока игрок активирует часы
# день третий: ключ — хэш показанного текста (тот же считает игра), поэтому подходят и живые экраны
def fnv(t):
    h = 0x811c9dc5
    for ch in t: h ^= ord(ch); h = (h * 0x01000193) & 0xffffffff
    return 'x%08x' % h
D3 = json.load(open(os.path.join(R, 'scenario', 'day3.json')))['nodes']; T3 = json.load(open(os.path.join(R, 'locales', 'day3.ru.json'))); U3 = json.load(open(os.path.join(R, 'locales', 'day3.ui.ru.json')))
seen3 = set()
def add3(who, t):
    if not t or t == '-' or '{' in t or who not in VOICES or t in seen3: return
    seen3.add(t); L.append({'id': fnv(t), 'who': who, 'voice': VOICES[who], 'text': clean(t)})
for k, n in D3.items():
    if n.get('who') in VOICES: add3(n['who'], T3.get(k + '.text', ''))
NB3 = ['flamingo', 'pearl', 'graphite', 'neon']; NO3 = {'flamingo': 4, 'pearl': 2, 'graphite': 3, 'neon': 5}
def addv(who, t):
    if '{v}' in t or '{n}' in t:
        for s_ in NB3: add3(who, t.replace('{v}', U3['names'][s_]).replace('{n}', str(NO3[s_])))
    else: add3(who, t)
for w, l in U3['visits'].items():
    for t in l: addv(w, t)
for t in U3['greet']['andre'] + [U3['greet']['want']]: addv('andre', t)
for t in U3['bye']['andre']: addv('andre', t)
addv('andre', U3['fold']['andre']); addv('anna', U3['fold']['anna']); addv('mike', U3['mikeQ'][2]); addv('andre', U3['proj'][8])
for i in (4, 7, 8): addv('anna', U3['est'][i])
for t in U3['ship']: addv('anna', t)
for t in U3['say4'].values(): addv('andre', t)
for w in ('andre', 'anna', 'mike', 'kati'):
    for t in U3['talk'].get(w, []): addv(w, t)
    if w in U3['leave']: addv(w, U3['leave'][w])
for t in U3['charge']['t']: addv('monica', t)
# подсказки iМоники на планшете и карте
PS = U3['pad']['say']
for k, t in PS.items():
    if k == 'more':
        for n in range(1, 5): add3('monica', t.replace('{n}', U3['left2'][n]))
    elif k == 'want':
        for s_ in NB3: add3('monica', t.replace('{n}', str(NO3[s_])))
    else: addv('monica', t)
for n in range(1, 5): add3('monica', U3['talk']['monica'][0].replace('{n}', U3['left2'][n]))
add3('monica', U3['rev']['looksT']); add3('kati', U3['rev']['text'])
# экскурсия Кэти по «Жителям»
add3('kati', U3['res']['free']); add3('kati', U3['res']['freeK'])
for st in U3['res']['steps']: add3('kati', st[0])
for x in L: x['hash'] = hashlib.sha1((MODEL + x['voice'] + x['text']).encode()).hexdigest()[:10]
# Список для озвучки меняется только по команде VOICE=1: любая его правка сразу тратит кредиты ElevenLabs.
# Без команды новые и изменённые реплики ждут в voice/todo.json, а старый список не трогаем.
P = os.path.join(R, 'voice', 'lines.json'); old = {x['id']: x['hash'] for x in json.load(open(P))['lines']} if os.path.exists(P) else {}
todo = [x for x in L if old.get(x['id']) != x['hash']]
if os.environ.get('VOICE_IDS'):   # озвучиваем частями: только перечисленные реплики, остальные в списке остаются как были
    want = set(os.environ['VOICE_IDS'].split(',')); prev = {x['id']: x for x in json.load(open(P))['lines']} if os.path.exists(P) else {}
    L2 = [x if x['id'] in want else prev[x['id']] for x in L if x['id'] in want or x['id'] in prev]
    json.dump({'provider': PROVIDER, 'model': MODEL, 'lines': L2}, open(P, 'w'), ensure_ascii=False, indent=1); todo = [x for x in L if x['id'] not in want and old.get(x['id']) != x['hash']]
elif os.environ.get('VOICE'): json.dump({'provider': PROVIDER, 'model': MODEL, 'lines': L}, open(P, 'w'), ensure_ascii=False, indent=1); todo = []
json.dump([{'id': x['id'], 'who': x['who'], 'text': x['text']} for x in todo], open(os.path.join(R, 'voice', 'todo.json'), 'w'), ensure_ascii=False, indent=1)
print(f'озвучка: реплик {len(L)}, ждут голоса {len(todo)}')
