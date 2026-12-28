"""Картинки вилл для дня 2 из тех же пяти рисунков, что стоят на берегу в день 3 (assets/d3/v-*.webp):
проект (b5-, карандаш b5sk-, набросок b5hf-), вечер (night-, nightlit-). Запуск: python3 tools/villas.py"""
import pathlib, cv2, numpy as np
R = pathlib.Path(__file__).resolve().parents[1]; I = R / 'assets/img'
rd = lambda p: cv2.imdecode(np.fromfile(str(p), np.uint8), 1)
wr = lambda n, im, q=86: cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tofile(str(I / f'{n}.webp'))
def fit(a, w, h, y=.45):
    k = max(w / a.shape[1], h / a.shape[0]); a = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); x0 = (a.shape[1] - w) // 2; y0 = int((a.shape[0] - h) * y); return a[y0:y0 + h, x0:x0 + w]
def tall(a, w, h):   # вся вилла целиком, сверху и снизу мягкое продолжение сада
    k = w / a.shape[1]; a = cv2.resize(a, (w, round(a.shape[0] * k)), interpolation=cv2.INTER_AREA); n = a.shape[0]; y = int((h - n) * .52)
    st = lambda strip, m: np.vstack([strip if i % 2 else strip[::-1] for i in range(m // len(strip) + 2)])
    bg = np.vstack([st(a[:46], y)[-y:], a, st(a[-46:], h - n - y)[:h - n - y]]); sm = cv2.GaussianBlur(bg, (0, 0), 22); sm = cv2.convertScaleAbs(sm, alpha=.72)
    m = np.zeros((h, w), np.float32); m[y + 34:y + n - 34] = 1; m = cv2.GaussianBlur(m, (0, 0), 16)[..., None]; return (bg * m + sm * (1 - m)).astype(np.uint8)
for s in ['flamingo', 'pearl', 'lagoon', 'neon', 'graphite']:
    v = rd(R / f'assets/d3/v-{s}.webp')
    b = tall(v, 940, 1080); wr('b5-' + s, b)
    g = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY); inv = cv2.GaussianBlur(255 - g, (0, 0), 7); sk = cv2.divide(g, 255 - inv, scale=248); sk = cv2.LUT(sk, np.array([max(0, min(255, int((i / 255) ** 1.9 * 255))) for i in range(256)], np.uint8))
    paper = cv2.merge([cv2.multiply(sk, np.uint8([238]), scale=1 / 255) if False else (sk.astype(np.uint16) * c // 255).astype(np.uint8) for c in (244, 250, 252)]); wr('b5sk-' + s, paper, 82)
    pale = cv2.addWeighted(b, .45, np.full_like(b, 255), .55, 0); wr('b5hf-' + s, cv2.multiply(pale, cv2.cvtColor(sk, cv2.COLOR_GRAY2BGR), scale=1 / 255), 82)
    n = fit(v, 1080, 810); h = cv2.cvtColor(n, cv2.COLOR_BGR2HSV); night = cv2.merge([cv2.convertScaleAbs(n[..., i], alpha=k) for i, k in enumerate((.60, .43, .36))]); wr('night-' + s, night)
    warm = ((h[..., 0] < 27) & (h[..., 1] > 70) & (h[..., 2] > 95)).astype(np.uint8) * 255; warm[:int(810 * .16)] = 0; warm = cv2.morphologyEx(warm, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); pool = ((h[..., 0] > 80) & (h[..., 0] < 100) & (h[..., 1] > 90) & (h[..., 2] > 130)).astype(np.uint8) * 255
    core = cv2.GaussianBlur(warm, (0, 0), 3).astype(np.float32) / 255; halo = cv2.resize(cv2.GaussianBlur(cv2.resize(warm, (270, 202)), (0, 0), 11), (1080, 810)).astype(np.float32) / 255; pl = cv2.GaussianBlur(pool, (0, 0), 3).astype(np.float32) / 255
    f = night.astype(np.float32); d = n.astype(np.float32); lit = f + core[..., None] * d * np.float32([.42, .72, .95]) + halo[..., None] * np.float32([18, 62, 104]) + pl[..., None] * d * np.float32([.55, .45, .2]); wr('nightlit-' + s, np.clip(lit, 0, 255).astype(np.uint8))
print('готово')
