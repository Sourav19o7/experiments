export SELLBIRD_HOME="$PWD/demo-home"
export HOME="$PWD/demo-home/os-home"
export PATH="$PWD/shim:$PATH"
export PYTHON_KEYRING_BACKEND=keyring.backends.null.Keyring
export PYTHONDONTWRITEBYTECODE=1
unset CLAUDE_CONFIG_DIR CODEX_HOME
mkdir -p "$HOME" out
[ -f demo-home/sellbird.local.yaml ] || cp demo.yaml demo-home/sellbird.local.yaml
