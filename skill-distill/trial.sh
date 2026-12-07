#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1 PATH="$PWD/student/bin:$PATH" TMUX_TMPDIR="$PWD/.tmux"
unset TMUX
curl -sf -m 5 http://127.0.0.1:11434/api/tags | grep -q 'qwen3.5-4b-64k' || { echo "Ollama with qwen3.5-4b-64k is not reachable on 127.0.0.1:11434"; exit 1; }
d="$PWD/skill-distill/skills/skill-distill/scripts/distill.py"
run="$PWD/out/run"
rm -rf "$run"
mkdir -p "$TMUX_TMPDIR" out
trap 'tmux kill-server 2>/dev/null' EXIT INT TERM

python3 "$d" init "$run" --prompt samples/prompt.md --student pi:ollama/qwen3.5-4b-64k --base empty \
  --reference samples/reference-session.jsonl --reference-workspace samples/reference-workspace \
  --student-args "--tools read,write,edit,ls --no-extensions --no-mcp --no-context-files" --timeout-min 6 || exit 1
cp samples/skill/SKILL.md "$run/skill/SKILL.md"
cp samples/checks.sh "$run/checks.sh"
python3 "$d" evidence "$run" --reference || exit 1
echo
echo "Starting one student trial on the local model..."
python3 "$d" trial "$run" -k 1 || exit 1
python3 "$d" wait "$run" --timeout 400 || { echo "trial did not finish in time"; exit 1; }
python3 "$d" evidence "$run" || exit 1

t="$run/iters/01/t1"
echo
cat "$t/evidence/checks.log"
if grep -q '"checks_exit": 0' "$t/evidence/summary.json"; then v=match s=10; else v=miss s=0; fi
python3 "$d" verdict "$run" --iter 1 --trial 1 --verdict "$v" --score "$s" --note "set by trial.sh from checks.sh, not judged by a teacher"
python3 "$d" report "$run" || exit 1
[ "$v" = match ]
