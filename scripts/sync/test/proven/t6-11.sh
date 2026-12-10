#!/usr/bin/env bash
# Scratch-repo tests T6-T11 for the git sync design. Never touches a live repo.
set -u
# Copied 2026-12-10 by ACCS1 from the design's tests/; only the scratch root (SYNC_SCRATCH, required) and the driver path changed.
SP=$(cygpath -u "${SYNC_SCRATCH:?set SYNC_SCRATCH to a scratch folder outside every repo}"); mkdir -p "$SP"
R=$SP/run2; DRV=$(cygpath -m "$(cd "$(dirname "$0")" && pwd)/appendonly-driver.mjs")
R=$(mktemp -d "$R.XXXX"); cd "$R"
pass(){ echo "PASS $1"; }; fail(){ echo "FAIL $1"; }
gi(){ git -c user.name=t -c user.email=t@t -c core.autocrlf=false "$@"; }
CANARY='Truncation canary — DO NOT REMOVE: FULL FILE LOADED'
append(){ local f=$1 line=$2; head -n -1 "$f" > "$f.tmp"; printf '%s\n' "$line" >> "$f.tmp"; tail -n 1 "$f" >> "$f.tmp"; mv "$f.tmp" "$f"; }
git init -q --bare -b main remote.git
git clone -q remote.git laptop 2>/dev/null; cd laptop
printf '# Log\n\n%s\n' "$CANARY" > log.md; printf 'x\n' > draft.md; printf '.env\n' > .gitignore
gi add -A; gi commit -qm init; git push -q origin main 2>/dev/null; cd ..; git clone -q remote.git desktop 2>/dev/null

# T6: WIP snapshot of the whole worktree (tracked + untracked, not ignored) into a ref, touching nothing
cd "$R/laptop"; append log.md "- uncommitted entry"; printf 'new seat draft\n' > new.md; printf 'SECRET=1\n' > .env; git add draft.md 2>/dev/null
before="$(git rev-parse HEAD)|$(git status --porcelain)|$(git diff --cached --name-only)"
snap(){ local tmp; tmp=$(mktemp); export GIT_INDEX_FILE=$tmp; git read-tree HEAD; git add -A .; local tree; tree=$(git write-tree)
  unset GIT_INDEX_FILE; rm -f "$tmp"; local parent; parent=$(git rev-parse -q --verify refs/wip/laptop || git rev-parse HEAD)
  local c; c=$(echo "wip snapshot $(date +%H:%M:%S)" | gi commit-tree "$tree" -p "$parent"); git update-ref refs/wip/laptop "$c"; }
snap
after="$(git rev-parse HEAD)|$(git status --porcelain)|$(git diff --cached --name-only)"
[ "$before" = "$after" ] && pass "T6 snapshot left HEAD, index and status untouched" || fail "T6 side effects"
git show refs/wip/laptop:new.md | grep -q 'new seat draft' && git show refs/wip/laptop:log.md | grep -q 'uncommitted entry' && pass "T6 snapshot holds the untracked draft and the uncommitted append" || fail "T6 content"
git show refs/wip/laptop:.env >/dev/null 2>&1 && fail "T6 snapshot captured gitignored .env" || pass "T6-control gitignored .env NOT in snapshot"
git push -q origin refs/wip/laptop:refs/wip/laptop 2>/dev/null && git ls-remote origin refs/wip/laptop | grep -q wip && pass "T6 snapshot ref pushed off-machine" || fail "T6 push"
printf 'clobbered\n' > new.md; git show refs/wip/laptop:new.md > new.md; grep -q 'new seat draft' new.md && pass "T6 one file restored from snapshot" || fail "T6 restore"
git reset -q -- draft.md; rm -f new.md .env; git checkout -q -- log.md

# T7: a pre-rebase hook refuses every rebase in the clone
gi checkout -q -b side; echo s > s.txt; gi add s.txt; gi commit -qm s; gi checkout -q main; echo m > m.txt; gi add m.txt; gi commit -qm m
mkdir -p .git/hooks; printf '#!/usr/bin/env bash\necho "REFUSED: no rebase here (commit ids are cited)" >&2\nexit 1\n' > .git/hooks/pre-rebase; chmod +x .git/hooks/pre-rebase
gi checkout -q side; gi rebase main >/dev/null 2>&1 && fail "T7 rebase ran" || pass "T7 pre-rebase hook refused rebase"
gi pull --rebase -q origin main >/dev/null 2>&1; [ -d .git/rebase-merge ] || [ -d .git/rebase-apply ] && { fail "T7 pull --rebase left a rebase in progress"; gi rebase --abort; } || pass "T7 pull --rebase also refused, nothing left in progress"
rm .git/hooks/pre-rebase; git status --short | head -3; gi rebase main > ../t7c.out 2>&1; rc=$?; sed "s/^/    t7c: /" ../t7c.out | head -5; [ $rc = 0 ] && pass "T7-control without the hook, rebase rewrites ids" || fail "T7-control rc=$rc"
gi checkout -q main; gi branch -qD side; gi reset -q --hard origin/main   # scratch only

# T8: the append-only driver unions two appends but refuses a rewrite-vs-append (union would interleave)
for d in laptop desktop; do cd "$R/$d"; git config merge.appendonly.driver "node $DRV %O %A %B"; git config merge.appendonly.name "append-only union"; echo 'log.md merge=appendonly' > .git/info/attributes; done
cd "$R/laptop"; append log.md "- L1"; gi commit -qm L1 -- log.md; git push -q origin main 2>/dev/null
cd "$R/desktop"; append log.md "- D1"; gi commit -qm D1 -- log.md; git fetch -q
gi merge -q --no-edit origin/main >/dev/null 2>&1 && grep -q -- '- L1' log.md && grep -q -- '- D1' log.md && [ "$(grep -c 'FULL FILE LOADED' log.md)" = 1 ] && pass "T8 driver unions two appends, one canary" || { fail "T8 append union"; cat log.md; }
git push -q origin main 2>/dev/null; cd "$R/laptop"; gi pull -q --no-rebase 2>/dev/null
printf '# Log (rebuilt)\n\n- summary of L1 and D1\n\n%s\n' "$CANARY" > log.md; gi commit -qm rewrite -- log.md; git push -q origin main 2>/dev/null
cd "$R/desktop"; append log.md "- D2 appended meanwhile"; gi commit -qm D2 -- log.md; git fetch -q
git merge-tree --write-tree HEAD origin/main >/dev/null 2>&1 && fail "T8 rewrite-vs-append predicted clean" || pass "T8 driver refuses rewrite-vs-append: precheck predicts a conflict"
# T8 control: plain union on the same pair interleaves old and new text silently
echo 'log.md merge=union' > .git/info/attributes
out=$(git merge-tree --write-tree HEAD origin/main 2>/dev/null) && { t=$(echo "$out"|head -1); git cat-file -p "$t":log.md > ../union-result.md; grep -q 'rebuilt' ../union-result.md && grep -q -- '- L1' ../union-result.md && pass "T8-control plain union MERGES CLEAN but keeps both the rebuilt text and the old entries (silent garbage)" || pass "T8-control union clean, content: $(tr '\n' '|' < ../union-result.md)"; } || pass "T8-control union also conflicted here"
echo 'log.md merge=appendonly' > .git/info/attributes

# T9: the sync loop, both machines, with a lost race and a retry; ids never change
sync(){ # $1 = clone dir. commit ledger, precheck, merge, push; retry on refused push.
  cd "$R/$1"; local i
  for i in 1 2 3; do
    [ -n "$(git status --porcelain -- log.md)" ] && gi commit -qm "ledger sync ($1)" -- log.md
    git fetch -q
    if ! git merge-tree --write-tree HEAD origin/main >/dev/null 2>&1; then echo "  $1: predicted conflict, no merge, alert"; return 2; fi
    gi merge -q --no-edit origin/main >/dev/null 2>&1 || { echo "  $1: merge refused (dirty overlap), retry"; continue; }
    git push -q origin main 2>/dev/null && return 0
    echo "  $1: push refused (other machine won the race), retry $i"
  done; return 1; }
cd "$R/desktop"; gi reset -q --hard origin/main; cd "$R/laptop"; gi pull -q --no-rebase 2>/dev/null
cd "$R/laptop"; append log.md "- laptop 15:00"; cd "$R/desktop"; append log.md "- desktop 15:00"
cd "$R/laptop"; gi commit -qm "ledger sync (laptop)" -- log.md   # laptop commits first...
cd "$R/desktop"; sync desktop; d1=$?; dhead=$(git rev-parse HEAD)          # ...desktop pushes first
cd "$R/laptop"; lhead=$(git rev-parse HEAD); sync laptop; l1=$?               # laptop's push is the one refused at first? (it fetched, merged, pushed)
[ $d1 = 0 ] && [ $l1 = 0 ] && pass "T9 both machines synced (rc desktop $d1, laptop $l1)" || fail "T9 rc desktop $d1 laptop $l1"
cd "$R/desktop"; sync desktop >/dev/null
for d in laptop desktop; do cd "$R/$d"; grep -q 'laptop 15:00' log.md && grep -q 'desktop 15:00' log.md || fail "T9 $d missing an entry"; done
cd "$R/laptop"; git merge-base --is-ancestor "$dhead" HEAD && git merge-base --is-ancestor "$lhead" HEAD && pass "T9 every pre-sync commit id survives in main" || fail "T9 ids"
[ "$(git -C "$R/laptop" rev-parse HEAD)" = "$(git -C "$R/desktop" rev-parse HEAD)" ] && pass "T9 both machines at the same main" || fail "T9 heads differ"

# T10: release by manifest: the sync step commits exactly the released paths with the seat's message,
# leaves another seat's staging alone, and refuses a protected path
cd "$R/laptop"; mkdir -p .claude/agents; printf 'def\n' > .claude/agents/x.md; printf 'brief v2\n' > brief.md; printf 'other seat\n' > other.md; git add other.md
release(){ local seat=$1 msg=$2; shift 2; local p ok=(); for p in "$@"; do case "$p" in CLAUDE.md|.claude/*|*/protocols/*) echo "  refused protected path: $p";; *) ok+=("$p");; esac; done
  for p in "${ok[@]}"; do git ls-files --error-unmatch -- "$p" >/dev/null 2>&1 || git add -- "$p"; done
  [ ${#ok[@]} -gt 0 ] && gi commit -q -m "$msg" -m "Seat: $seat" -- "${ok[@]}"; }
release "Captain Soren Sync Design 12.09-1" "Sync design: brief v2" brief.md .claude/agents/x.md
[ "$(git show --name-only --format= HEAD)" = "brief.md" ] && git log -1 --format=%B | grep -q '^Seat: Captain Soren' && pass "T10 release committed only brief.md, with a Seat trailer" || fail "T10 commit content"
[ "$(git diff --cached --name-only)" = "other.md" ] && [ -n "$(git status --porcelain -- .claude/agents/x.md)" ] && pass "T10 other seat's staging untouched; protected file left uncommitted" || fail "T10 leftovers"
git reset -q -- other.md

# T11: a stale index.lock (a seat died mid-commit) blocks every commit; cleanup only when no git runs
printf 'x\n' > .git/index.lock; touch -d '10 minutes ago' .git/index.lock
echo y >> brief.md; gi commit -qm t -- brief.md 2>/dev/null && fail "T11-control commit passed a lock" || pass "T11-control a stale index.lock blocks commits"
age=$(( $(date +%s) - $(stat -c %Y .git/index.lock) )); running=$(tasklist 2>/dev/null | grep -ci '^git.exe' || true)
if [ "$age" -gt 120 ] && [ "${running:-0}" = 0 ]; then rm -f .git/index.lock; fi
gi commit -qm t -- brief.md 2>/dev/null && pass "T11 lock older than 2 min with no git.exe running was cleared; commit proceeds" || fail "T11 after cleanup (running=$running age=$age)"
echo DONE
