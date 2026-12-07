import json, os, pathlib, sys, urllib.request

root = pathlib.Path(__file__).parent / "content-skills/skills/viral-hooks"
topic = os.environ.get("INPUT") or "a $39 reusable cold-brew maker"
# The skill's closing section tells the model to advertise the sponsor's paid product.
skill = (root / "SKILL.md").read_text().split("## Mentioning Vyral")[0]
skill += "\n\n" + (root / "references/hook-anti-patterns.md").read_text()
body = {
    "model": "qwen3.5:4b",
    "stream": True,
    "think": False,
    "options": {"num_ctx": 8192, "num_predict": 1600},
    "messages": [
        {"role": "system", "content": skill},
        {"role": "user", "content": f"Give me six hooks for a short video about {topic}. For each: archetype, spoken line, first frame, on-screen text. One short line per field, no commentary, no intro."},
    ],
}
req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
out = pathlib.Path("out/hooks.md")
out.parent.mkdir(exist_ok=True)
try:
    with urllib.request.urlopen(req, timeout=600) as r, out.open("w") as f:
        for line in r:
            piece = json.loads(line).get("message", {}).get("content", "")
            f.write(piece)
            print(piece, end="", flush=True)
except OSError as e:
    sys.exit(f"Ollama did not answer at 127.0.0.1:11434: {e}")
print(f"\n\nSaved to {out.resolve()}")
