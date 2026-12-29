#!/usr/bin/env python3
"""Список реплик для озвучки: voice/lines.json (ключ, голос, текст). Запускается из build.py."""
import json, re, hashlib, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = json.load(open(os.path.join(R, 'voice', 'voices.json')))
MODEL = VOICES.pop('_model', 'eleven_multilingual_v2'); PROVIDER = VOICES.pop('_provider', 'eleven')   # eleven | fish
d = json.load(open(os.path.join(R, 'scenario', 'day1.json'))); T = json.load(open(os.path.join(R, 'locales', 'ru.json'))); U = json.load(open(os.path.join(R, 'locales', 'ui.ru.json')))
SKIP_KINDS = {'gift', 'deals', 'shelf', 'reward', 'teamchat', 'boarding', 'flight', 'club', 'map', 'note', 'endcard', 'dawn', 'tour', 'villa', 'key', 'lift', 'door', 'floors', 'reply'}
STY = ['lagoon', 'flamingo', 'pearl', 'neon', 'graphite']
def clean(t):
    t = re.sub(r'^(iМоника|Моника)\s*:\s*', '', t.strip()); t = t.replace('iМоник', 'Аймоник').replace('DMC', 'ди-эм-си').replace('GRAM', 'грам').replace('TON', 'тон')
    return re.sub(r'\s+', ' ', t)
L = []
def add(k, who, t):
    if who in VOICES and t and t != '-': L.append({'id': k, 'who': who, 'voice': VOICES[who], 'text': clean(t)})
for k, n in d['nodes'].items():
    who, kind, art = n.get('who'), n['kind'], n.get('art') or ''
    t = T.get(k + '.text', '')
    if kind in SKIP_KINDS or who in (None, 'system', 'team'):
        if k in U.get('voice', {}): add(k, 'house', U['voice'][k])
        continue
    if kind == 'styles':
        for s in STY:
            for i, x in enumerate(U['styles'][s][5]): add(f'sty-{s}-{i}', 'andre', x)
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
for x in L: x['hash'] = hashlib.sha1((MODEL + x['voice'] + x['text']).encode()).hexdigest()[:10]
# Список для озвучки меняется только по команде VOICE=1: любая его правка сразу тратит кредиты ElevenLabs.
# Без команды новые и изменённые реплики ждут в voice/todo.json, а старый список не трогаем.
P = os.path.join(R, 'voice', 'lines.json'); old = {x['id']: x['hash'] for x in json.load(open(P))['lines']} if os.path.exists(P) else {}
todo = [x for x in L if old.get(x['id']) != x['hash']]
if os.environ.get('VOICE'): json.dump({'provider': PROVIDER, 'model': MODEL, 'lines': L}, open(P, 'w'), ensure_ascii=False, indent=1); todo = []
json.dump([{'id': x['id'], 'who': x['who'], 'text': x['text']} for x in todo], open(os.path.join(R, 'voice', 'todo.json'), 'w'), ensure_ascii=False, indent=1)
print(f'озвучка: реплик {len(L)}, ждут голоса {len(todo)}')
