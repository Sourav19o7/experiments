import json, os, pathlib, sys, urllib.request

target = pathlib.Path(os.environ.get("INPUT") or "sample/SampleApp.swift").expanduser()
if not target.is_file():
    sys.exit(f"Give the path of one source file. Not a file: {target}")
skill = pathlib.Path("app-store-review-skill/SKILL.md").read_text()
rules = skill.split("## Quick Reference: High-Risk Rejection Patterns")[1].split("## Pre-Submission Checklist")[0]
body = {
    "model": "qwen3.5:4b",
    "stream": True,
    "think": False,
    "options": {"num_ctx": 8192, "num_predict": 900, "temperature": 0.2},
    "messages": [
        {"role": "system", "content": "You review app code for App Store rejection risks. The code snippets below are examples of what to look for. They are NOT part of the file under review.\n" + rules},
        {"role": "user", "content": "FILE UNDER REVIEW follows. List only risks present in it, worst first. Each item: severity, guideline number if known, the offending line quoted exactly from the file, fix. If you cannot quote a line from the file, leave the item out.\n\n" + target.read_text()[:8000]},
    ],
}
req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
pathlib.Path("out").mkdir(exist_ok=True)
out = pathlib.Path("out/local-review.md")
print(f"Reviewing {target} on the local qwen3.5:4b model. A rough first pass, not a full review.\n", flush=True)
try:
    with urllib.request.urlopen(req, timeout=600) as r, out.open("w") as f:
        f.write(f"# Local model review of {target.name}\n\n")
        for line in r:
            piece = json.loads(line).get("message", {}).get("content", "")
            f.write(piece)
            print(piece, end="", flush=True)
except OSError as e:
    sys.exit(f"Ollama did not answer at 127.0.0.1:11434: {e}")
print(f"\n\nSaved to {out.resolve()}")
