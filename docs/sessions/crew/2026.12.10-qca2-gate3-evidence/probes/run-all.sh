#!/bin/sh
# QCA2: re-run every suite, the probes and the builder's mutation runner, from ONE source tree.
#   sh run-all.sh <label> <source scripts/ dir> <scratch root> <evidence dir> [mutate]
# <label> prefixes every output file. Each run gets a FRESH scratch folder under <scratch root>.
# Exit codes are written to <label>-exit-codes.txt. Nothing outside <scratch root> and <evidence dir> is written.
set -u
LABEL=$1; SRC=$2; ROOT=$3; EV=$4; MUT=${5:-}
T="$SRC/sync/test"
codes="$EV/$LABEL-exit-codes.txt"
: > "$codes"
run() { # name, then the command's args
  name=$1; shift
  d=$(mktemp -d -p "$ROOT" "$LABEL-$name-XXXX")
  SYNC_SCRATCH=$(cygpath -m "$d") node "$@" > "$EV/$LABEL-$name.out.txt" 2>&1
  echo "$name exit $?" >> "$codes"
}
echo "# $LABEL from $SRC  started $(date)  $(git --version)  node $(node --version)" >> "$codes"
for s in ledger driver setup hooks hooks-failsafe watch t7-control; do run "$s" "$T/$s.test.mjs"; done
run hooks-crlf "$T/hooks.test.mjs" --crlf
if [ -n "$MUT" ]; then
  # mutate.mjs copies the tree it sits in, so its sandboxes carry SRC's own line endings:
  # CRLF from this CRLF worktree, LF from the LF export. That is the LF/CRLF pair.
  run mutate "$T/mutate.mjs"
fi
echo "# finished $(date)" >> "$codes"
