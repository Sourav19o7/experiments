#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
mkdir -p out
input=${INPUT:-"Hello from OmniVoice, running entirely on this Mac. | female, young adult, british accent"}
text=${input%%|*}
case $input in *"|"*) voice=$(printf '%s' "${input#*|}" | sed 's/^ *//; s/ *$//') ;; *) voice="female, young adult, british accent" ;; esac
"$PY" scripts/design.py "$text" "$voice" out/design.wav || exit 1
heard_by_whisper out/design.wav
