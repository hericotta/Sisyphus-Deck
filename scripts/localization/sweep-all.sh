#!/usr/bin/env bash
# Sequential sweep chain for remaining locales (one worker at a time).
# ru/th are handled by separate background sweeps; do not duplicate them here.
set -u
export CROWDIN_PERSONAL_TOKEN="${CROWDIN_PERSONAL_TOKEN:?token required}"
export CROWDIN_PRODUCTION_WRITES_ENABLED=true
export CROWDIN_AGENT_CONFIRM=I_UNDERSTAND
cd "$(dirname "$0")/../.." || exit 1

run_locale() {
  local loc="$1" start="$2" end="$3"
  bash scripts/localization/sweep-batches.sh "$loc" "$start" "$end"
}

run_locale vi 90 239
run_locale de 7 265
run_locale fr 8 265
run_locale it 6 265
run_locale pt-PT 6 265
run_locale id 6 265
run_locale ja 6 265
run_locale ko 6 265
