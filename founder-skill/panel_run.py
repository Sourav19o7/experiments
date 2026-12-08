import json, os, pathlib, shutil, subprocess, sys, urllib.request

skills = pathlib.Path("founder-skill/skills").resolve()
work = pathlib.Path("out/panel-run").resolve()
try:
    buyers = max(4, min(30, int(os.environ.get("INPUT") or 12)))
except ValueError:
    sys.exit("Number of buyers must be a whole number from 4 to 30.")
shutil.rmtree(work, ignore_errors=True)
founder = work / "founder"
founder.mkdir(parents=True)
shutil.copy(skills / "founder-consumer/customer.example.json", founder / "customer.json")
shutil.copy(skills / "founder-consumer/pitch.example.md", founder / "pitch.md")
shutil.copy(skills / "founder-cfo/example.json", founder / "numbers.json")


def tool(script, *args, stdin=None, check=True):
    done = subprocess.run([sys.executable, "-B", str(skills / script), *args], cwd=work, input=stdin, capture_output=True, text=True)
    if check and done.returncode:
        sys.exit(f"{script} {args[0]} failed:\n{done.stdout}{done.stderr}")
    return done


tool("founder-consumer/panel.py", "init", "--customer", "founder/customer.json", "--pitch", "founder/pitch.md", "--n", str(buyers))
tool("founder-consumer/panel.py", "prompts")
briefs = sorted((founder / "panel/briefs").glob("*.md"))
print(f"{len(briefs)} simulated buyers for the example matcha cafe, answered by the local qwen3.5:4b model.", flush=True)
for brief in briefs:
    body = {
        "model": "qwen3.5:4b", "stream": False, "think": False, "format": "json",
        "options": {"num_ctx": 4096, "num_predict": 500},
        "messages": [{"role": "user", "content": brief.read_text() + "\nYou have no file tool here: reply with the JSON object only."}],
    }
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            reply = json.load(r)["message"]["content"]
    except OSError as e:
        sys.exit(f"Ollama did not answer at 127.0.0.1:11434: {e}")
    saved = tool("founder-consumer/panel.py", "save", brief.stem, stdin=reply, check=False)
    print(f"  {brief.stem}: {(saved.stdout or saved.stderr).strip().splitlines()[-1]}", flush=True)

print("\n" + tool("founder-consumer/panel.py", "tally").stdout)
print((founder / "panel/results.md").read_text())
price = tool("founder-pricing/van_westendorp.py", "founder/panel/answers", "--price", "6.50", "--out", "founder/pricing.md", check=False)
print((founder / "pricing.md").read_text() if price.returncode == 0 else price.stderr)
tool("founder-cfo/unit_economics.py", "founder/numbers.json", "--out", "founder/cfo.md")
plan = tool("founder-plan/compile.py", "--dir", "founder", check=False)
print(plan.stdout or plan.stderr)
print(f"Files are in {founder}")
