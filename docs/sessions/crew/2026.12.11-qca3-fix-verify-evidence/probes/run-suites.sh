#!/bin/sh
# run-suites.sh <tree label> <scripts/sync/test dir> <evidence dir>
# Runs the seven suites plus hooks --crlf, each in a fresh mktemp -d SYNC_SCRATCH, sequentially.
label=$1; T=$2; E=$3
codes="$E/suites-$label-exit-codes.txt"; : > "$codes"
for s in ledger driver setup hooks hooks-failsafe watch t7-control hooks-crlf; do
  S=$(mktemp -d)
  case $s in hooks-crlf) f=hooks.test.mjs; a=--crlf ;; *) f=$s.test.mjs; a= ;; esac
  t0=$(date +%s)
  SYNC_SCRATCH=$S node "$T/$f" $a > "$E/suite-$label-$s.out.txt" 2>&1
  rc=$?
  echo "$s exit=$rc secs=$(( $(date +%s) - t0 )) scratch=$S summary: $(grep -E '^# [0-9]+ passed' "$E/suite-$label-$s.out.txt")" >> "$codes"
done
echo "finished $(date '+%Y-%m-%dT%H:%M:%S%z')" >> "$codes"
