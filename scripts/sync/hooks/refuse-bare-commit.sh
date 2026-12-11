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
# (scripts/sync/test/probe-git-internals.mjs):
#     git commit -- <paths>  /  -o -- <paths>   -> next-index-<pid>.lock   (allowed)
#     git commit  (bare)  /  --amend  (bare)    -> index                   (refused)
#     git commit -a  /  -i -- <paths>           -> index.lock              (refused)
# That file name is git's INTERNAL behaviour, not a documented interface. A git upgrade could
# change it; re-run the probe after any upgrade. An unknown name is REFUSED, so a change fails
# loud, not silent.
#
# EXEMPT, and only where git itself forbids a commit by path (probed on git 2.52.0.windows.1):
#   - concluding a merge (MERGE_HEAD): "cannot do a partial commit during a merge";
#   - concluding a cherry-pick (CHERRY_PICK_HEAD): "cannot do a partial commit during a
#     cherry-pick", BUT only while the index holds nothing the picked commit does not touch, so
#     the bare conclusion cannot sweep another seat's staged files in with it;
#   - a commit made while a rebase is stopped (rebase-merge/ or rebase-apply/).
# NOT exempt: REVERT_HEAD. A conflicted revert, and a commit after `git revert -n`, can both be
# made by path, so a bare commit there is refused like any other.
gd=$(git rev-parse --git-dir 2>/dev/null) || {
  echo "sync pre-commit: INTERNAL ERROR: 'git rev-parse --git-dir' failed. Refusing rather than passing unchecked." >&2
  echo "  If you have looked at this and the commit is right: git commit --no-verify" >&2
  exit 1
}
[ -f "$gd/MERGE_HEAD" ] && exit 0
if [ -d "$gd/rebase-merge" ] || [ -d "$gd/rebase-apply" ]; then exit 0; fi
if [ -f "$gd/CHERRY_PICK_HEAD" ]; then
  pick=$(head -n 1 "$gd/CHERRY_PICK_HEAD")
  picked=$(git diff-tree --no-commit-id --name-only -r "$pick" 2>/dev/null) || picked=""
  extra=""
  old_ifs=$IFS
  IFS='
'
  for f in $(git diff --cached --name-only HEAD 2>/dev/null); do
    printf '%s\n' "$picked" | grep -qxF "$f" || extra="$extra '$f'"
  done
  IFS=$old_ifs
  [ -z "$extra" ] && exit 0
  cat >&2 <<EOF
sync pre-commit: REFUSED: concluding this cherry-pick would also commit files the picked commit
  does not touch:$extra
  Unstage them first (git restore --staged --$extra), then conclude with: git commit
  If you have looked at this and the commit is right: git commit --no-verify
EOF
  exit 1
fi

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
