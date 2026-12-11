#!/bin/sh
# Truncation check: the last line of this file should read FULL FILE LOADED.
#
# pre-rebase.sh: refuse a rebase that would rewrite shared history. Run by .githooks/pre-rebase
# with git's arguments:  <upstream> [<branch being rebased>]  (no branch = the current branch).
#
# THE RULE (the Admiral's ruling on ACCS1's Q2, 2026-12-10, and ac.md's rebasing rule):
#   - refuse when the branch being rebased is `main`;
#   - refuse when any commit the rebase would rewrite is reachable from a remote-tracking ref
#     (it has been pushed, so someone may hold it and docs may cite its id);
#   - allow a rebase of a branch whose commits are all unpushed (nobody holds them, nothing cites them).
# `git rebase --no-verify` skips this hook, by design.
upstream=${1:-}
branch=${2:-}
# `git rebase --root` passes the literal "--root" as the upstream: every commit is rewritten, so
# there is no upstream to count from (QCA1 Gate 2, N3).
[ "$upstream" = "--root" ] && upstream=""
if [ -z "$branch" ]; then
  branch=$(git symbolic-ref --short -q HEAD 2>/dev/null) || branch=""
fi
ref=${branch:-HEAD}

refuse() {
  cat >&2 <<EOF
sync pre-rebase: REFUSED: $1
  A rebase gives every rewritten commit a new id; our docs cite ids, and a pushed commit may
  already be on the other machine. Bring the other side's work in with a MERGE instead:
      git pull --no-rebase            (team CLAUDE.md's rule for a refused push)
      git merge <upstream>            (for a lane branch)
  If you have looked at this and the rebase is right: git rebase --no-verify ...
EOF
  exit 1
}
internal() {
  echo "sync pre-rebase: INTERNAL ERROR: $1. Refusing rather than passing unchecked." >&2
  echo "  If you have looked at this and the rebase is right: git rebase --no-verify ..." >&2
  exit 1
}

[ "$branch" = "main" ] && refuse "the branch being rebased is main."

range="$ref"
[ -n "$upstream" ] && range="$upstream..$ref"
total=$(git rev-list --count $range 2>/dev/null) || internal "git rev-list --count $range failed"
unpushed=$(git rev-list --count $range --not --remotes 2>/dev/null) || internal "git rev-list --not --remotes failed"
if [ "$total" != "$unpushed" ]; then
  refuse "$((total - unpushed)) of the $total commit(s) it would rewrite on '${branch:-HEAD}' are already pushed (reachable from a remote-tracking ref)."
fi
exit 0

# Truncation canary — DO NOT REMOVE: FULL FILE LOADED
