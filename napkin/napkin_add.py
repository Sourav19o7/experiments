import datetime, json, os, pathlib, re, sys, urllib.request

CATEGORIES = ["Execution & Validation (Highest Priority)", "Shell & Command Reliability", "Domain Behavior Guardrails", "User Directives"]
napkin = pathlib.Path("workspace/.claude/napkin.md")
lesson = (os.environ.get("INPUT") or "").strip() or "I ran pip install into system Python instead of the project's uv venv"
skill = pathlib.Path("napkin/SKILL.md").read_text()
if not napkin.exists():
    head = re.search(r"```markdown\n(# Napkin Runbook.*?)\n## Execution", skill, re.S).group(1).rstrip()
    napkin.write_text(head + "\n\n" + "\n".join(f"## {c}\n" for c in CATEGORIES))

body = {
    "model": "qwen3.5:4b",
    "stream": False,
    "think": False,
    "format": {"type": "object", "required": ["category", "title", "do_instead"], "properties": {
        "category": {"enum": CATEGORIES}, "title": {"type": "string"}, "do_instead": {"type": "string"}}},
    "options": {"num_ctx": 4096, "num_predict": 300, "temperature": 0.2},
    "messages": [
        {"role": "system", "content": skill},
        {"role": "user", "content": f"Turn this into one runbook entry (short title, concrete action): {lesson}"},
    ],
}
req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=600) as r:
        entry = json.loads(json.load(r)["message"]["content"])
except (OSError, ValueError, KeyError) as e:
    sys.exit(f"Ollama did not give a usable answer at 127.0.0.1:11434: {e}")

title = re.sub(r"^\[[^\]]*\]\s*", "", " ".join(entry["title"].split()).strip("*. "))
action = re.sub(r"^do instead:\s*", "", " ".join(entry["do_instead"].split()), flags=re.I)
parts = re.split(r"(?m)^(?=## )", napkin.read_text())
for i, part in enumerate(parts):
    if part.startswith(f"## {entry['category']}\n"):
        heading, _, rest = part.partition("\n")
        items = [re.sub(r"^\d+\. ", "", x).strip() for x in re.split(r"(?m)^(?=\d+\. )", rest) if re.match(r"\d+\. ", x)]
        items = [x for x in items if f"] {title}**" not in x]
        items.insert(0, f"**[{datetime.date.today()}] {title}**\n   Do instead: {action}")
        parts[i] = heading + "\n" + "".join(f"{n}. {x}\n" for n, x in enumerate(items[:10], 1)) + "\n"
        break
else:
    sys.exit(f"The napkin has no '{entry['category']}' category. Edit {napkin.resolve()} by hand.")
napkin.write_text("".join(parts).rstrip() + "\n")
pathlib.Path("out").mkdir(exist_ok=True)
pathlib.Path("out/napkin.md").write_text(napkin.read_text())
print(napkin.read_text())
print(f"Napkin: {napkin.resolve()}")
