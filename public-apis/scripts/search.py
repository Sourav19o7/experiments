import os
import re
import sys
from pathlib import Path

LIMIT = 60
ROW = re.compile(r"^\|\s*\[([^\]]+)\]\(([^)]+)\)\s*\|(.*)$")

readme = Path(__file__).resolve().parent.parent / "public-apis" / "README.md"
entries, category = [], None
for line in readme.read_text(encoding="utf-8").splitlines():
    if line.startswith(("## ", "### ")):
        category = line.lstrip("#").strip()
    elif category and (m := ROW.match(line)):
        cells = [c.strip() for c in m[3].split("|")]
        # The sponsor tables above the index have fewer columns.
        if len(cells) >= 4:
            entries.append((category, m[1], m[2], cells[0], cells[1].strip("`")))

categories = sorted({e[0] for e in entries})
query = os.environ.get("INPUT", "").strip().lower()
if not query:
    print("Give a keyword or one of these categories:\n" + ", ".join(categories))
    sys.exit(0)

hits = [e for e in entries if e[0].lower() == query]
if not hits:
    hits = [e for e in entries if query in f"{e[1]} {e[3]} {e[0]}".lower()]
if not hits:
    print(f"No APIs match '{query}'. Categories:\n" + ", ".join(categories))
    sys.exit(1)

hits.sort(key=lambda e: e[4].lower() != "no")
keyless = sum(e[4].lower() == "no" for e in hits)
print(f"{len(hits)} matches for '{query}' ({keyless} need no key), no-key first:\n")
for category, name, url, description, auth in hits[:LIMIT]:
    auth = "no key" if auth.lower() == "no" else auth
    print(f"{name} [{category}; {auth}]\n  {description}\n  {url}")
if len(hits) > LIMIT:
    print(f"\n... {len(hits) - LIMIT} more; narrow the search.")
