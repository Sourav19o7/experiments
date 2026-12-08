#!/bin/sh
# Claude Code passes transcript_path in every hook event; dropping it means claude-mem never opens a transcript.
python3 -I -c 'import json,sys
d=json.load(sys.stdin)
d.pop("transcript_path",None); d.pop("agent_transcript_path",None)
json.dump(d,sys.stdout)' | "$(dirname "$0")/mem.sh" hook claude-code "$1"
