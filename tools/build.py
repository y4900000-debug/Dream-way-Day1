#!/usr/bin/env python3
"""Собирает сценарий: scenario/day1.src.txt -> scenario/day1.json (структура) + locales/ru.json (весь текст),
затем запускает tools/check.mjs: он проходит игру по всем веткам настоящим движком."""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def parse(src="day1"):
    scenes, nodes, order, ru = [], {}, [], {}
    for n, raw in enumerate((ROOT / f"scenario/{src}.src.txt").read_text("utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("== "):
            num, title = line[3:].split(" ", 1)
            scenes.append({"n": int(num), "title": title, "nodes": []})
            continue
        parts = [p.strip() for p in re.split(r" \| ", line)]
        if len(parts) != 6:
            sys.exit(f"строка {n}: ожидалось 6 полей, получено {len(parts)}: {line[:60]}")
        nid, kind, who, art, text, btns = parts
        if nid in nodes:
            sys.exit(f"строка {n}: повтор экрана {nid}")
        node = {"id": nid, "scene": scenes[-1]["n"], "kind": kind, "who": who, "art": None if art == "-" else art, "buttons": []}
        if m := re.match(r"@(ord|n|v) ", text):
            node["by"] = m[1]
            for v in text[m.end():].split(" ;; "):
                k, t = v.split(": ", 1)
                ru[f"{nid}.text.{k.strip()}"] = t.strip()
        else:
            ru[f"{nid}.text"] = text
        for i, b in enumerate([] if btns == "-" else btns.split(" || ")):
            b, _, cond = b.partition(" ?? ")
            b, _, eff = b.partition(" ! ")
            label, _, to = b.partition(" > ")
            ru[f"{nid}.b{i}"] = label.strip()
            node["buttons"].append({"to": to.strip() or None, "do": eff.split(), **({"if": cond.strip()} if cond else {})})
        nodes[nid] = node
        order.append(nid)
        scenes[-1]["nodes"].append(nid)
    for a, b in zip(order, order[1:]):
        for btn in nodes[a]["buttons"]:
            if btn["to"] == "PAUSE":
                btn["to"], btn["pause"] = b, True
            btn["to"] = btn["to"] or b
    for n in nodes.values():
        for btn in n["buttons"]:
            if btn["to"] not in nodes and btn["to"] not in ("END", "LOCK", "D3") and btn["to"][0] != "@":
                sys.exit(f"экран {n['id']}: нет цели {btn['to']}")
    return scenes, nodes, order, ru


scenes, nodes, order, ru = parse()
(ROOT / "locales").mkdir(exist_ok=True)
(ROOT / "locales/ru.json").write_text(json.dumps(ru, ensure_ascii=False, indent=1), "utf-8")
(ROOT / "scenario/day1.json").write_text(json.dumps({"start": order[0], "scenes": scenes, "nodes": nodes, "order": order}, ensure_ascii=False, indent=1), "utf-8")
s3, n3, o3, r3 = parse("day3")
(ROOT / "locales/day3.ru.json").write_text(json.dumps(r3, ensure_ascii=False, indent=1), "utf-8")
(ROOT / "scenario/day3.json").write_text(json.dumps({"start": o3[0], "scenes": s3, "nodes": n3, "order": o3}, ensure_ascii=False, indent=1), "utf-8")
# метка версии в адресах файлов: Telegram и браузер сразу берут новую сборку, а не старую из памяти
import hashlib
JS = [ROOT / "app" / f for f in ("config.js", "engine.js", "screens.js", "puppet.js", "music.js", "fx.js", "coastfx.js", "coast.js", "villafx.js", "day3.js", "main.js")]
strip = lambda t: re.sub(r"VER = '\w*'", "VER = ''", re.sub(r"\?v=\w+", "", t))
body = "".join(strip(f.read_text("utf-8")) for f in [*JS, ROOT / "app/style.css", ROOT / "locales/ru.json", ROOT / "locales/ui.ru.json", ROOT / "scenario/day1.json", ROOT / "data/coast.json", ROOT / "data/move-lagoon.json", ROOT / "locales/day3.ru.json", ROOT / "locales/day3.ui.ru.json", ROOT / "scenario/day3.json", ROOT / "data/res.json"])
ver = hashlib.sha1(body.encode()).hexdigest()[:8]
for f in JS:
    t = re.sub(r"(from '\./\w+\.js)'", rf"\1?v={ver}'", strip(f.read_text("utf-8")))
    f.write_text(re.sub(r"VER = '\w*'", f"VER = '{ver}'", t), "utf-8")
html = ROOT / "index.html"
html.write_text(re.sub(r'(app/(?:style\.css|main\.js))"', rf'\1?v={ver}"', strip(html.read_text("utf-8"))), "utf-8")
subprocess.run([sys.executable, str(ROOT / "tools/voices.py")], check=True)
sys.exit(subprocess.run(["node", str(ROOT / "tools/check.mjs")]).returncode or subprocess.run(["node", str(ROOT / "tools/check3.mjs")]).returncode)
