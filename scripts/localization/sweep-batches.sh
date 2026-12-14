#!/usr/bin/env bash
# Sweep all VI batches sequentially, logging only summaries.
# Usage: sweep-batches.sh <locale> <start-batch> <end-batch>
set -u
LOCALE="${1:-vi}"
START="${2:-19}"
END="${3:-239}"
LOG="data/localization/batches/$LOCALE/sweep.log"
mkdir -p "data/localization/batches/$LOCALE"
echo "=== SWEEP START $LOCALE $START-$END $(date -u +%FT%TZ) ===" >> "$LOG"
for n in $(seq "$START" "$END"); do
  B=$(printf "batch-%04d.json" "$n")
  F="data/localization/batches/$LOCALE/$B"
  [ -f "$F" ] || continue
  echo "--- $LOCALE $B $(date -u +%FT%TZ)" >> "$LOG"
  timeout 240 node scripts/localization/process-batch.mjs "$LOCALE" "$F" 2>&1 | tail -3 >> "$LOG"
done
echo "=== SWEEP DONE $LOCALE $START-$END $(date -u +%FT%TZ) ===" >> "$LOG"
