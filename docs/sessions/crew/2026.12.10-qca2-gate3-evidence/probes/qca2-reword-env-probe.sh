#!/bin/sh
# QCA2: what does prepare-commit-msg see during `rebase -i` reword/squash/fixup steps and a user's --amend?
# (to judge whether a pure-sh exemption for rebase steps is possible). Scratch repo only.
#   sh qca2-reword-env-probe.sh <scratch dir>
set -e
cd "$1"; git init -q -b main r; cd r; git config core.autocrlf false
git config user.name t; git config user.email t@t
log="$(pwd)/../hook.log"
mkdir -p .git/hooks
printf '#!/bin/sh\necho "args=[$*] GIT_REFLOG_ACTION=[${GIT_REFLOG_ACTION:-<unset>}] GIT_DIR=[${GIT_DIR:-<unset>}] rebase-merge=$( [ -d .git/rebase-merge ] && echo yes || echo no )" >> "%s"\nexit 0\n' "$log" > .git/hooks/prepare-commit-msg
echo a > a; git add a; git commit -q -m a -- a
echo b > a; git commit -q -m b -- a; echo c > a; git commit -q -m c -- a
for step in reword squash fixup; do
  echo "== rebase -i, $step on line 2" >> "$log"
  GIT_EDITOR=true GIT_SEQUENCE_EDITOR="sed -i -e '2s/^pick/$step/'" git rebase -q -i HEAD~2 >/dev/null 2>&1 || echo "  (rebase exit non-zero)" >> "$log"
done
echo "== user: git commit --amend --no-edit" >> "$log"; echo d > a; git add a; git commit -q --amend --no-edit
cat "$log"
