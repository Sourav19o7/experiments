import json, os, pathlib, subprocess, sys, urllib.request

here = pathlib.Path(__file__).resolve().parent
task = os.environ.get("INPUT") or "Write the Python code to sum the amount column of sales.csv."
skill = (here / "ponytail/skills/ponytail/SKILL.md").read_text()
out = here / "out"
out.mkdir(exist_ok=True)
rows = []
for name, system in (("baseline", ""), ("ponytail", skill)):
    messages = [{"role": "system", "content": system}] if system else []
    body = {"model": "qwen3.5:4b", "stream": False, "think": False,
            "options": {"num_ctx": 8192, "num_predict": 1500, "temperature": 0.2, "seed": 1},
            "messages": messages + [{"role": "user", "content": task}]}
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            reply = json.load(r)
    except OSError as e:
        sys.exit(f"Ollama did not answer at 127.0.0.1:11434: {e}")
    path = out / f"{name}.md"
    path.write_text(reply["message"]["content"])
    loc = subprocess.run(
        ["node", "-e", "const m=require(process.argv[1]);console.log(m(require('fs').readFileSync(process.argv[2],'utf8')).score)",
         str(here / "ponytail/benchmarks/loc.js"), str(path)], capture_output=True, text=True, check=True).stdout.strip()
    cut = " (hit the length cap)" if reply.get("done_reason") == "length" else ""
    lines = f"{loc:>5} code lines" if "```" in reply["message"]["content"] else "  no code block "
    rows.append(f"{name:10} {lines} {reply['eval_count']:>6} output tokens{cut}")
    print(f"--- {name} ---\n{reply['message']['content']}\n", flush=True)
print("\n".join(rows))
print(f"\nOne run each on the small local model, so read it as an illustration. Replies are in {out}/")
