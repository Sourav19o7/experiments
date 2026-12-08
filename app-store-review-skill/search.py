import os, pathlib, re, sys

query = (os.environ.get("INPUT") or "account deletion").strip().lower()
words = query.split()
hits = []
for path in sorted(pathlib.Path("app-store-review-skill/rules").glob("*.md")):
    for section in re.split(r"(?m)^(?=#{2,4} )", path.read_text()):
        low = section.lower()
        if all(w in low for w in words):
            title = section.splitlines()[0].lstrip("# ")
            score = sum(low.count(w) for w in words) + 20 * all(w in title.lower() for w in words)
            hits.append((score, path.name, title, section.strip()))
if not hits:
    sys.exit(f"No guideline section mentions: {query}")
hits.sort(key=lambda h: -h[0])
print(f"{len(hits)} guideline sections mention '{query}'. Top {min(3, len(hits))}:\n")
for _, name, title, section in hits[:3]:
    print(f"----- rules/{name} -----\n{section[:1500]}\n")
if hits[3:]:
    print("Also: " + "; ".join(h[2] for h in hits[3:15]))
