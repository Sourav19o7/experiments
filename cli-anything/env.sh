# Sourced from the experiment folder: private HOME and no analytics for every harness.
exp=$PWD
export HOME="$exp/home" CLI_HUB_NO_ANALYTICS=1
PATH="$exp/.venv/bin:$PATH"
export PATH
