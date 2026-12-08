import json, os, pathlib, sys, urllib.request

here = pathlib.Path(__file__).resolve().parent
question = os.environ.get("INPUT") or "Why does my React component re-render every time its parent renders?"
skill = (here / "caveman/skills/caveman/SKILL.md").read_text()
out = here / "out"
out.mkdir(exist_ok=True)
# Upstream's evals treat "Answer concisely." as the fair control, not an empty prompt.
arms = (("no instruction", ""), ("answer concisely", "Answer concisely."), ("caveman", "Answer concisely.\n\n" + skill))
rows = []
for name, system in arms:
    messages = [{"role": "system", "content": system}] if system else []
    body = {"model": "qwen3.5:4b", "stream": False, "think": False,
            "options": {"num_ctx": 8192, "num_predict": 1000, "temperature": 0.2, "seed": 1},
            "messages": messages + [{"role": "user", "content": question}]}
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            reply = json.load(r)
    except OSError as e:
        sys.exit(f"Ollama did not answer at 127.0.0.1:11434: {e}")
    text = reply["message"]["content"]
    (out / f"{name.replace(' ', '-')}.md").write_text(text)
    cut = " (hit the length cap)" if reply.get("done_reason") == "length" else ""
    rows.append(f"{name:18} {reply['eval_count']:>5} output tokens{cut}")
    print(f"--- {name} ---\n{text}\n", flush=True)
print("\n".join(rows))
print(f"\nOne run each on the small local model, so read it as an illustration. Replies are in {out}/")
