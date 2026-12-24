#!/usr/bin/env python3
"""Озвучка через ElevenLabs (запускается в GitHub Actions; ключ — секрет ELEVENLABS_API_KEY).
Делает только новые и изменённые реплики: assets/voice/<ключ>.mp3 и manifest.json (ключ → хэш текста)."""
import json, os, sys, time, urllib.request, urllib.error
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = os.environ.get('ELEVENLABS_API_KEY', '').strip()
if not KEY: sys.exit('нет секрета ELEVENLABS_API_KEY')
D = json.load(open(os.path.join(R, 'voice', 'lines.json'))); OUT = os.path.join(R, 'assets', 'voice'); os.makedirs(OUT, exist_ok=True)
MP = os.path.join(OUT, 'manifest.json'); M = json.load(open(MP)) if os.path.exists(MP) else {}
SET = {'stability': .5, 'similarity_boost': .8, 'style': .25, 'use_speaker_boost': True}
todo = [x for x in D['lines'] if M.get(x['id']) != x['hash'] or not os.path.exists(os.path.join(OUT, x['id'] + '.mp3'))]
print(f'нужно озвучить: {len(todo)} из {len(D["lines"])}, символов {sum(len(x["text"]) for x in todo)}')
done = fail = 0
for x in todo:
    body = json.dumps({'text': x['text'], 'model_id': D['model'], 'voice_settings': SET}).encode()
    for attempt in range(4):
        req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{x["voice"]}?output_format=mp3_44100_128', body,
                                     {'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try:
            with urllib.request.urlopen(req, timeout=120) as r: audio = r.read()
            open(os.path.join(OUT, x['id'] + '.mp3'), 'wb').write(audio); M[x['id']] = x['hash']; done += 1; print('ok', x['id'], x['who'], len(audio)); break
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:300]; print('ошибка', x['id'], e.code, msg)
            if e.code in (429, 500, 502, 503): time.sleep(5 * (attempt + 1)); continue
            if e.code in (401, 402): json.dump(M, open(MP, 'w'), ensure_ascii=False, indent=0); sys.exit('ключ не подходит или закончились кредиты')
            fail += 1; break
        except Exception as e: print('ошибка', x['id'], e); time.sleep(3)
    json.dump(M, open(MP, 'w'), ensure_ascii=False, indent=0)
ids = {x['id'] for x in D['lines']}
for k in [k for k in M if k not in ids]: M.pop(k); p = os.path.join(OUT, k + '.mp3'); os.path.exists(p) and os.remove(p)
json.dump(M, open(MP, 'w'), ensure_ascii=False, indent=0)
print(f'готово: {done}, ошибок: {fail}')
