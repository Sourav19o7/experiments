# Loopback only, and no writes to agent config in the home folder, whatever the upstream tool tries.
offline() {
  PYTHONDONTWRITEBYTECODE=1 sandbox-exec -p "(version 1)(allow default)(deny network*)(allow network-bind (local ip \"localhost:*\"))(allow network-inbound (local ip \"localhost:*\"))(allow network-outbound (remote ip \"localhost:*\"))(deny file-write* (subpath \"$HOME/.claude\") (subpath \"$HOME/.agents\") (subpath \"$HOME/.codex\") (subpath \"$HOME/.gemini\"))" \
    env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy -u CBH_BURP_PROXY "$@"
}
