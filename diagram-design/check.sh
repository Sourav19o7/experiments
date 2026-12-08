#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -f workspace/.claude/skills/diagram-design/SKILL.md ] || { echo "skill link is broken" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
.venv/bin/python -B -c 'from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    assert os.path.exists(p.chromium.executable_path), "Chromium for Playwright is missing"' || { echo "PNG export environment is not ready" >&2; exit 1; }
python3 -B diagram-design/scripts/check-diagrams.py diagram-design/skills/diagram-design/assets/example-architecture.html >/dev/null || { echo "checker failed on the example" >&2; exit 1; }
echo "Skill linked, claude on PATH, Playwright Chromium present, checker passes the example."
