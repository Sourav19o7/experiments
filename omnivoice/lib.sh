export HF_HUB_OFFLINE=1 GRADIO_ANALYTICS_ENABLED=False HF_HUB_DISABLE_TELEMETRY=1
PY=$PWD/OmniVoice/.venv/bin/python

heard_by_whisper() {
  [ -x ../whisper/.venv/bin/whisper ] || return 0
  WHISPER_OUT="$PWD/out/asr" ../whisper/run-whisper.sh "$PWD/$1" >out/whisper.log 2>&1 || { tail -5 out/whisper.log; return 0; }
  echo "whisper hears: $(tr '\n' ' ' < "out/asr/$(basename "${1%.*}").txt")"
}
