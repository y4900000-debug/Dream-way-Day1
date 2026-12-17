#!/usr/bin/env python3
"""Собирает сценарий: scenario/day1.src.txt -> scenario/day1.json (структура) + locales/ru.json (весь текст),
затем проходит игру по всем развилкам и проверяет, что нет тупиков, а деньги и подарки сходятся."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRICE = 50  # временная цена первого предмета в магазине: в макете стоит {цена}


def parse():
    scenes, nodes, order, ru = [], {}, [], {}
    for n, raw in enumerate((ROOT / "scenario/day1.src.txt").read_text("utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("# ") or line == "#":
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
        ru[f"{nid}.text"] = text
        node = {"id": nid, "scene": scenes[-1]["n"], "kind": kind, "who": who, "art": None if art == "-" else art, "buttons": []}
        for i, b in enumerate([] if btns == "-" else btns.split(" || ")):
            b, _, eff = b.partition(" ! ")
            label, _, to = b.partition(" > ")
            ru[f"{nid}.b{i}"] = label.strip()
            node["buttons"].append({"to": to.strip() or None, "do": eff.split()})
        nodes[nid] = node
        order.append(nid)
        scenes[-1]["nodes"].append(nid)
    for a, b in zip(order, order[1:]):
        for btn in nodes[a]["buttons"]:
            btn["to"] = btn["to"] or b
    return scenes, nodes, order, ru


def route(to, s):
    """Правила условных переходов. Та же логика нужна в движке игры."""
    if to == "?afterKati":
        to = "14.1" if s["villas"] < 5 else "?afterVillas"
    if to == "?afterVillas":
        return "13.1" if not s["katiTalk"] else ("15.7" if s["sent"] else "15.9")
    if to.startswith("?"):
        flag, yes, no = to[1:].split(":")
        return yes if s[{"watch": "watchOn", "talk": "katiTalk", "sent": "sent"}[flag]] else no
    return to


def apply(effects, s):
    s = dict(s)
    for e in effects:
        if m := re.fullmatch(r"(oasis|me)([+-])(\w+)", e):
            v = PRICE if m[3] == "PRICE" else int(m[3])
            s[m[1]] += v if m[2] == "+" else -v
        elif e == "villa":
            s["villas"] += 1
        elif e == "answer":
            s["answers"] += 1
        elif ":" in e:
            k, v = e.split(":")
            if k in ("item", "task", "done", "tab", "door"):
                if k == "item" and v in s["item"]:
                    raise AssertionError(f"подарок {v} выдан дважды")
                s[k] = s[k] | {v}
            else:
                s[k] = v
        else:
            s[e] = True
    return s


START = dict(oasis=0, me=0, villas=0, answers=0, watchOn=False, sent=False, katiTalk=False, bet=False, bought=False,
             remind=False, detail=None, item=frozenset(), task=frozenset(), done=frozenset(), tab=frozenset(), door=frozenset())


def walk(nodes, start):
    """Обход всех достижимых состояний (экран + состояние игрока)."""
    key = lambda n, s: (n,) + tuple(s[k] for k in START)
    seen, stack, visited, ends, links = set(), [(start, START)], set(), [], {}
    while stack:
        n, s = stack.pop()
        k = key(n, s)
        if k in seen:
            continue
        seen.add(k)
        if n == "END":
            ends.append(s)
            continue
        if n not in nodes:
            sys.exit(f"переход на несуществующий экран {n}")
        visited.add(n)
        assert s["oasis"] >= 0 and s["me"] >= 0, f"минус на счёте на экране {n}"
        if not nodes[n]["buttons"]:
            sys.exit(f"тупик на экране {n}")
        for b in nodes[n]["buttons"]:
            if "bought" in b["do"] and s["bought"]:
                continue  # первый предмет покупается один раз
            s2 = apply(b["do"], s)
            t = route(b["to"], s2)
            links.setdefault(k, []).append(key(t, s2))
            stack.append((t, s2))
    # из каждого состояния должен быть путь до конца дня
    back = {}
    for a, bs in links.items():
        for b in bs:
            back.setdefault(b, []).append(a)
    ok, st = set(), [k for k in seen if k[0] == "END"]
    while st:
        k = st.pop()
        if k not in ok:
            ok.add(k)
            st += back.get(k, [])
    return visited, ends, len(seen), {k[0] for k in seen if k not in ok}


def main():
    scenes, nodes, order, ru = parse()
    visited, ends, states, stuck = walk(nodes, order[0])
    if stuck:
        sys.exit(f"нет пути до конца дня с экранов: {sorted(stuck)}")
    lost = [n for n in order if n not in visited and nodes[n]["kind"] != "pushref"]
    if lost:
        sys.exit(f"экраны, до которых нельзя дойти: {lost}")
    assert {e["oasis"] for e in ends} == {1070}, {e["oasis"] for e in ends}
    assert all(e["villas"] == 5 and e["item"] == {"wallet", "watch", "key", "folder", "envelope"} for e in ends)
    for e in ends:
        want = 350 + (250 if "channel" in e["done"] else 0) - (PRICE if e["bought"] else 0)
        assert e["me"] == want, e
    (ROOT / "locales").mkdir(exist_ok=True)
    (ROOT / "locales/ru.json").write_text(json.dumps(ru, ensure_ascii=False, indent=1), "utf-8")
    (ROOT / "scenario/day1.json").write_text(
        json.dumps({"start": order[0], "price": PRICE, "scenes": scenes, "nodes": nodes}, ensure_ascii=False, indent=1), "utf-8")
    play = [n for n in order if nodes[n]["kind"] != "pushref"]
    print(f"сцен {len(scenes) - 1}, игровых экранов {len(play)}, пушей-возвращалок {len(order) - len(play)}, строк текста {len(ru)}")
    print(f"развилок {sum(len(nodes[n]['buttons']) > 1 for n in play)}, проверено состояний {states}, разных финалов {len(ends)}")
    print("личный счёт в конце дня:", sorted({e["me"] for e in ends}), "· счёт Оазиса:", {e["oasis"] for e in ends})
    print("ответов в досье:", sorted({e["answers"] for e in ends}))


if __name__ == "__main__":
    main()
