#!/bin/sh
# Truncation check: the last line of this file should read FULL FILE LOADED.
#
# refuse-bare-commit.sh: refuse a commit that is not made by path. Run by .githooks/pre-commit,
# AFTER the control-character scan.
#
# WHY: a bare `git commit` commits the WHOLE index, including whatever another seat staged, and
# `-a` / `-i` sweep in every modified file. Every manual here already says "commit by path";
# this makes it a tripwire instead of a memory. (`--no-verify` skips it, by design.)
#
# HOW IT TELLS THE MODES APART, AND THE RISK IN IT: git hands pre-commit the index it is about to
# commit in GIT_INDEX_FILE. Probed on git 2.52.0.windows.1
# (docs/sessions/crew/2026.12.10-dca1-gate1-evidence/probe-git-internals.out.txt):
#     git commit -- <paths>  /  -o -- <paths>   -> next-index-<pid>.lock   (allowed)
#     git commit  (bare)  /  --amend  (bare)    -> index                   (refused)
#     git commit -a  /  -i -- <paths>           -> index.lock              (refused)
# That file name is git's INTERNAL behaviour, not a documented interface. A git upgrade could
# change it; re-run scripts/sync/test/probe-git-internals.mjs after any upgrade. If the name
# changes, this check REFUSES (an unknown name is refused), so the failure is loud, not silent.
#
# EXEMPT: the commit that concludes a conflicted merge, cherry-pick or revert, or a commit made
# while a rebase is stopped. Git forbids a commit by path there, so refusing would trap the seat.
gd=$(git rev-parse --git-dir 2>/dev/null) || {
  echo "sync pre-commit: INTERNAL ERROR: 'git rev-parse --git-dir' failed. Refusing rather than passing unchecked." >&2
  echo "  If you have looked at this and the commit is right: git commit --no-verify" >&2
  exit 1
}
for s in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD; do
  [ -f "$gd/$s" ] && exit 0
done
if [ -d "$gd/rebase-merge" ] || [ -d "$gd/rebase-apply" ]; then exit 0; fi

idx=$(basename "${GIT_INDEX_FILE:-<unset>}")
case "$idx" in
  next-index-*.lock) exit 0 ;;
  index.lock) why="'git commit -a' (or -i / --include) commits every modified or staged file, not just yours." ;;
  index) why="a bare 'git commit' commits the WHOLE index, including files another seat staged." ;;
  *) why="unrecognized commit mode (GIT_INDEX_FILE=${GIT_INDEX_FILE:-<unset>}); git may have changed how it names its index." ;;
esac
cat >&2 <<EOF
sync pre-commit: REFUSED: $why
  Commit by path:  git commit -m "<message>" -- <path> [<path> ...]
  If you have looked at this and the commit is right: git commit --no-verify
EOF
exit 1

# Truncation canary — DO NOT REMOVE: FULL FILE LOADED
