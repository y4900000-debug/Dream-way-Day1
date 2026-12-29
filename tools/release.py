#!/usr/bin/env python3
"""Выпуск официальной версии «Oasis 2050»: собрать рабочую версию и переложить её
в папку официального проекта с полной историей (без выбора дней и без режимов проверки).
Запускается только по команде Евгения. Пример:
    python3 tools/release.py ../oasis2050-official Oasis2050_bot
"""
import re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
dst, bot = Path(sys.argv[1]).resolve(), sys.argv[2].lstrip('@')
subprocess.run([sys.executable, str(ROOT / 'tools/build.py')], check=True)
KEEP = ['index.html', 'app', 'assets', 'data', 'locales'] + [f'scenario/{f.name}' for f in (ROOT / 'scenario').glob('*.json')]
for old in dst.iterdir():
    if old.name not in ('.git', 'README.md', '.github', '.nojekyll'):
        shutil.rmtree(old) if old.is_dir() else old.unlink()
for k in KEEP:
    s, d = ROOT / k, dst / k
    if not s.exists(): continue
    d.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(s, d) if s.is_dir() else shutil.copy2(s, d)
cfg = dst / 'app/config.js'; t = cfg.read_text()
t = re.sub(r"export const FULL = \w+;", "export const FULL = true;", t)
t = re.sub(r"export const BOT = '[^']*';", f"export const BOT = '{bot}';", t)
cfg.write_text(t); (dst / '.nojekyll').touch()
print('готово:', dst, '· бот @' + bot)
