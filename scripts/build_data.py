#!/usr/bin/env python3
"""从 tgbox.cc 拉取目录数据，生成站点所需的 data/entries.js。

用法：
    python3 scripts/build_data.py                # 默认写入 data/entries.js
    python3 scripts/build_data.py --out data/entries.js
"""
import argparse
import json
import pathlib
import urllib.request

SRC = "https://tgbox.cc/data/awesome.json"


def fmt(x):
    return (x or "").strip() or None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=SRC)
    ap.add_argument("--out", default="data/entries.js")
    args = ap.parse_args()

    req = urllib.request.Request(args.src, headers={"User-Agent": "telegram-index-zh/1.0"})
    with urllib.request.urlopen(req, timeout=45) as r:
        d = json.loads(r.read().decode("utf-8"))

    items = []
    for e in d["entries"]:
        items.append({
            "u": e["username"],
            "k": e["kind"],
            "c": e["category"],
            "t": e["title"],
            "d": fmt(e.get("description")),
            "z": fmt(e.get("descriptionZh")),
            "v": bool(e.get("verified")),
            "m": e.get("members"),
            "l": e.get("lang"),
            "ts": (e.get("listedAt") or "")[:10],
            "g": e.get("tags") or [],
        })
    items.sort(key=lambda x: (-(x["m"] or 0), x["ts"]))

    payload = {
        "generatedAt": d.get("generatedAt"),
        "site": d.get("site", "https://tgbox.cc"),
        "stats": d.get("stats", {}),
        "cats": [{"k": c["kind"], "s": c["slug"], "z": c["nameZh"], "e": c["nameEn"], "n": c["count"]}
                 for c in d["categories"]],
        "tags": {t["slug"]: t["nameZh"] for t in d.get("tags", [])},
        "items": items,
    }

    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        "/* 数据来源：https://tgbox.cc/data/awesome.json（CC BY-NC-ND 4.0）*/\n"
        "window.TG_DATA=" + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print("items: %d -> %s" % (len(items), out))


if __name__ == "__main__":
    main()
