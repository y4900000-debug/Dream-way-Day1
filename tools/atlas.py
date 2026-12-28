"""Один лист маленьких картинок магазина (assets/coast/cards.webp) и готовая картинка «в будущем» (hero.webp).
Запускать после добавления предмета в data/coast.json или замены его картинки: python3 tools/atlas.py"""
import json, pathlib
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[1]; A = R / 'assets/coast'; D = json.loads((R / 'data/coast.json').read_text('utf-8')); IT = D['items']
W, H, N = 288, 192, 9; rows = -(-len(IT) // N); sheet = Image.new('RGBA', (W * N, H * rows))
for i, r in enumerate(IT):
    im = Image.open(A / f"card-{r['id']}.webp").convert('RGBA'); b = im.getbbox(); im = im.crop(b); k = min((W - 12) / im.width, (H - 8) / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    sheet.paste(im, (i % N * W + (W - im.width) // 2, i // N * H + (H - im.height) // 2))
sheet.save(A / 'cards.webp', quality=84, method=6)
cx = D['plots'][2]['cx']; x0, y0, w, h = int(cx - 1080), 1300, 2160, 900; im = Image.new('RGB', (w, h))
for i, (x, tw) in enumerate(D['tiles']): im.paste(Image.open(A / f'base{i}.webp').convert('RGB').resize((tw + 1, D['H'])), (x - x0, -y0))
def put(f, r): t = Image.open(A / f'{f}.webp').convert('RGBA').resize((r['w'], r['h'])); im.paste(t, (r['x'] - x0, r['y'] - y0), t)
put('villa-lagoon', D['villas']['lagoon']); g = {}
for r in IT: g[r['grp']] = r
for r in sorted(g.values(), key=lambda r: 109 if r['grp'] == 'flag' else r['z']):
    if r['grp'] == 'flag': put('it-pole', D['pole'])
    put('it-' + r['id'], r)
im.resize((1080, 450), Image.LANCZOS).save(A / 'hero.webp', quality=84, method=6)
print('лист', sheet.size, 'предметов', len(IT))
