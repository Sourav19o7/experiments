#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
curl -s -m 5 http://127.0.0.1:11434/api/tags | grep -q 'qwen3.5-4b-64k' || { echo "Ollama with qwen3.5-4b-64k is not answering" >&2; exit 1; }
project=$PWD/out/demo-project
mkdir -p "$project"
[ -d "$project/.git" ] || git init -q "$project"
ensure_worker
echo "Feeding claude-mem one made-up agent edit; the local model writes the memory (about a minute)."
python3 -I - "$project" "${INPUT:-Changed cart totals to integer paise and round the 18 percent tax half up, because floats gave wrong totals}" <<'PY' || exit 1
import json, subprocess, sys, time, urllib.request

project, change = sys.argv[1], sys.argv[2]
url = "http://127.0.0.1:8782"
session = f"demo-{int(time.time())}"

def get(path):
    with urllib.request.urlopen(url + path, timeout=30) as r:
        return json.load(r)

def hook(name, **payload):
    payload.update(session_id=session, cwd=project)
    subprocess.run(["./mem.sh", "hook", "claude-code", name], input=json.dumps(payload), text=True, check=True, capture_output=True)

before = max((o["id"] for o in get("/api/observations?limit=1")["items"]), default=0)
hook("session-init", hook_event_name="UserPromptSubmit", prompt=change)
hook("observation", hook_event_name="PostToolUse", tool_name="Edit", tool_use_id=session,
     tool_input={"file_path": f"{project}/cart.py", "old_string": "# before", "new_string": f"# {change}"},
     tool_response={"success": True})
for _ in range(180):
    time.sleep(3)
    new = [o for o in get("/api/observations?limit=5")["items"] if o["id"] > before]
    if new:
        break
    if not get("/api/processing-status")["isProcessing"]:
        sys.exit("no new memory was stored. claude-mem skips changes it already remembers, so type a different one (log: data/logs/)")
else:
    sys.exit("timed out waiting for the local model")
for o in new:
    print(f"\nMemory #{o['id']} [{o['type']}] {o['title']}\n  {o['narrative']}")
    for fact in json.loads(o["facts"] or "[]"):
        print(f"  - {fact}")
PY
echo
echo "--- what the next session in this project is told ---"
echo "{\"session_id\":\"demo-next\",\"cwd\":\"$project\",\"hook_event_name\":\"SessionStart\",\"source\":\"startup\"}" | ./mem.sh hook claude-code context \
  | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["hookSpecificOutput"]["additionalContext"])'
