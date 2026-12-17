#!/bin/sh
cd "$(dirname "$0")/playwright-skill/skills/playwright-skill" || exit 1
. ../../../../dashboard/env.sh
[ -d node_modules ] || npm ci --ignore-scripts || exit 1
npx playwright install chromium || exit 1
node ../../tests/smoke.js && echo "Smoke test passed: logged in on the fixture page in headless Chromium."
