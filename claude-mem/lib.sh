# Sourced from the experiment folder.
url=http://127.0.0.1:8782
started=

up() { curl -s -m 3 "$url/api/health" 2>/dev/null | grep -q '"status":"ok"'; }

ensure_worker() {
  up && return 0
  mkdir -p out
  ./mem.sh --daemon > out/worker.log 2>&1 &
  started=$!
  trap 'kill "$started" 2>/dev/null' EXIT
  trap 'exit 130' INT TERM
  curl -s -m 60 --retry 30 --retry-delay 1 --retry-connrefused "$url/api/readiness" | grep -q ready || { echo "worker did not start; see out/worker.log" >&2; exit 1; }
}
