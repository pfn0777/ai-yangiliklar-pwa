#!/usr/bin/env python3
"""Add new items to news.json.

Usage:  python3 scripts/add_news.py new_items.json
new_items.json is a JSON list of items with these fields:
  id   unique slug, e.g. "2026-12-25-gemini-5"
  cat  category (Model, Ochiq model, Video, Rasm, Ovoz, Agent, Xavfsizlik, Dasturchilar ...)
  co   company
  date publication date, YYYY-MM-DD
  img  "img/<file>.jpg" (file must exist in img/) or "" for no picture
  cr   picture credit, "" if no picture
  t    title, d  short text, x  "Sinab ko'ring" tip, u  official https source link
Items with an id that already exists are replaced. The feed is kept newest first.
"""
import json, sys, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEWS = os.path.join(ROOT, "news.json")
REQUIRED = ["id", "cat", "co", "date", "img", "cr", "t", "d", "x", "u"]
MAX_ITEMS = 300

def check(i):
    for k in REQUIRED:
        if k not in i:
            sys.exit(f"item {i.get('id')}: missing field {k}")
    datetime.date.fromisoformat(i["date"])
    if not i["u"].startswith("https://"):
        sys.exit(f"item {i['id']}: source link must be https")
    if i["img"]:
        if not i["img"].startswith("img/") or not os.path.isfile(os.path.join(ROOT, i["img"])):
            sys.exit(f"item {i['id']}: picture {i['img']} not found in img/")

def main():
    new = json.load(open(sys.argv[1], encoding="utf-8"))
    if isinstance(new, dict):
        new = new.get("items", [])
    for i in new:
        check(i)
    data = json.load(open(NEWS, encoding="utf-8"))
    by_id = {i["id"]: i for i in data.get("items", [])}
    for i in new:
        if i["img"]:
            try:
                from PIL import Image
                i["w"], i["h"] = Image.open(os.path.join(ROOT, i["img"])).size
            except Exception:
                pass
        by_id[i["id"]] = i
    items = sorted(by_id.values(), key=lambda i: (i["date"], i["id"]), reverse=True)[:MAX_ITEMS]
    tz = datetime.timezone(datetime.timedelta(hours=5))
    data = {"updated": datetime.datetime.now(tz).replace(microsecond=0).isoformat(), "items": items}
    with open(NEWS, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"news.json: {len(items)} items, {len(new)} added or updated")

if __name__ == "__main__":
    main()
