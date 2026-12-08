import json, os, pathlib, sys

root = pathlib.Path("Generative-Media-Skills")
query = (os.environ.get("INPUT") or "").strip().lower()
if sys.argv[1] == "models":
    models = json.loads((root / "schema_data.json").read_text())
    words = (query or "text to video").split()
    hits = [m for m in models if all(w in f"{m['name']} {m['category']} {m.get('family', '')}".lower() for w in words)]
    print(f"{len(hits)} of {len(models)} models match '{' '.join(words)}' (all are paid MuAPI endpoints):")
    for m in hits[:30]:
        print(f"  {m['name']}  [{m['category']}]  {(m.get('description') or '')[:90]}")
else:
    recipes = {p.parent.name: p for p in sorted((root / "library").glob("*/*/SKILL.md"))}
    if query in recipes:
        print(recipes[query].read_text())
    else:
        found = [n for n, p in recipes.items() if all(w in f"{n} {p.read_text()}".lower() for w in query.split())]
        print(f"{len(found)} recipes{' mention ' + repr(query) if query else ''}. Enter one name to read it:")
        print("  " + "\n  ".join(found))
