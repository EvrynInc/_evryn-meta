#!/bin/sh
# Truncation check: the last line of this file should read FULL FILE LOADED.
#
# refuse-amend.sh: refuse `git commit --amend`. Run by .githooks/prepare-commit-msg with git's
# arguments:  <message file> [<source> [<commit>]].
#
# WHY: an amend replaces the last commit with a new one under a new id, and our docs cite ids.
# "Make a new commit" costs nothing. prepare-commit-msg is the one commit hook `--no-verify`
# does NOT skip, so this refusal holds even against --no-verify.
#
# WHAT IT CATCHES, AND WHAT IT CANNOT (probed on git 2.52.0.windows.1; see
# docs/sessions/crew/2026.12.10-dca1-gate1-evidence/probe-git-internals.out.txt):
#   --amend with no new message (--no-edit, or the editor)  -> args "commit HEAD"   (refused here)
#   --amend -m / -F <new message>                            -> args "message"       (NOT visible here)
# The bare form of the second (`--amend -m x`) is still refused by the bare-commit check, and
# `--amend -a` too. The one form that passes every hook is `git commit --amend -m <msg> -- <paths>`.
# Git gives a hook no other sign of an amend before it happens (post-rewrite sees it after).
# FALSE POSITIVE, stated: `git commit -c HEAD` / `-C HEAD` (reuse the last message) looks the same
# to git's hook arguments and is refused too; give the message with -m instead.
#
# This file is pure sh (no node, no git call), so it cannot fail for want of either.
if [ "${2:-}" = "commit" ] && [ "${3:-}" = "HEAD" ]; then
  cat >&2 <<'EOF'
sync prepare-commit-msg: REFUSED: this is 'git commit --amend' (or -c/-C HEAD), which replaces the
  last commit and gives it a new id. Make a new commit instead:
      git commit -m "<message>" -- <path> [<path> ...]
  (--no-verify does not skip this check.)
EOF
  exit 1
fi
exit 0

# Truncation canary — DO NOT REMOVE: FULL FILE LOADED
