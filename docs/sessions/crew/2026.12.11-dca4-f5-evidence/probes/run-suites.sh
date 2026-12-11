#!/bin/sh
# Truncation check: the last line of this file should read FULL FILE LOADED.
#
# run-suites.sh <tree root holding scripts/> <label> <evidence folder>
# Runs the seven sync suites plus hooks.test.mjs --crlf from that tree, each in its own fresh
# SYNC_SCRATCH (mktemp -d), writing suite-<label>-<name>.out.txt and one exit-code line per run.
# SEALED-EXEC: followed 2026-08-11 — `node` is the installed Node on PATH; nothing is fetched.
tree=$1; label=$2; ev=$3
codes="$ev/suites-$label-exit-codes.txt"
: > "$codes"
for spec in ledger driver setup hooks hooks-failsafe watch t7-control hooks-crlf; do
  case "$spec" in
    hooks-crlf) file=hooks.test.mjs; extra=--crlf ;;
    *) file=$spec.test.mjs; extra= ;;
  esac
  s=$(mktemp -d)
  out="$ev/suite-$label-$spec.out.txt"
  SYNC_SCRATCH=$s node "$tree/scripts/sync/test/$file" $extra > "$out" 2>&1
  rc=$?
  echo "$spec exit $rc  scratch $s  $(grep -E '^# [0-9]+ passed' "$out")  finished $(date +%T)" >> "$codes"
done
echo "done $(date +%T)" >> "$codes"

# Truncation canary — DO NOT REMOVE: FULL FILE LOADED
