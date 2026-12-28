"""Лёгкие картинки предметов для карточек магазина (assets/coast/th-<id>.webp) и готовая картинка «в будущем» (hero.webp).
Запускать после добавления предмета в data/coast.json или замены его картинки: python3 tools/atlas.py"""
import json, pathlib
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[1]; A = R / 'assets/coast'; D = json.loads((R / 'data/coast.json').read_text('utf-8')); IT = D['items']
cx = D['plots'][2]['cx']; x0, y0, w, h = int(cx - 1080), 1300, 2160, 900; im = Image.new('RGB', (w, h))
for i, (x, tw) in enumerate(D['tiles']): im.paste(Image.open(A / f'base{i}.webp').convert('RGB').resize((tw + 1, D['H'])), (x - x0, -y0))
def put(f, r): t = Image.open(A / f'{f}.webp').convert('RGBA').resize((r['w'], r['h'])); im.paste(t, (r['x'] - x0, r['y'] - y0), t)
put('villa-lagoon', D['villas']['lagoon']); g = {}
for r in IT: g[r['grp']] = r
for r in sorted(g.values(), key=lambda r: 109 if r['grp'] == 'flag' else r['z']):
    if r['grp'] == 'flag': put('it-pole', D['pole'])
    put('it-' + r['id'], r)
im.resize((1080, 450), Image.LANCZOS).save(A / 'hero.webp', quality=84, method=6)
print('предметов', len(IT))
# отдельные лёгкие картинки для карточек магазина: th-<id>.webp, 360×240, около 10 КБ каждая
for r in IT:
    im = Image.open(A / f"card-{r['id']}.webp").convert('RGBA'); im = im.crop(im.getbbox()); k = min(352 / im.width, 234 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    o = Image.new('RGBA', (360, 240)); o.paste(im, ((360 - im.width) // 2, (240 - im.height) // 2)); o.save(A / f"th-{r['id']}.webp", quality=78, method=6, alpha_quality=70)
