#!/usr/bin/env bash
# Scratch-repo tests T1-T5 for the git sync design. Never touches a live repo.
set -u
# Copied 2026-12-10 by ACCS1 from the design's tests/; only the scratch root changed (SYNC_SCRATCH, required).
SP=$(cygpath -u "${SYNC_SCRATCH:?set SYNC_SCRATCH to a scratch folder outside every repo}"); mkdir -p "$SP"
R=$SP/run
R=$(mktemp -d "$R.XXXX"); cd "$R"
pass(){ echo "PASS $1"; }; fail(){ echo "FAIL $1"; }
gi(){ git -c user.name=t -c user.email=t@t "$@"; }
CANARY='Truncation canary — DO NOT REMOVE: FULL FILE LOADED'

# --- setup: bare remote + two clones (laptop, desktop) ---
git init -q --bare -b main remote.git
git clone -q remote.git laptop 2>/dev/null; cd laptop
printf '# Log\n\n%s\n' "$CANARY" > log.md; echo a > a.txt; echo b > b.txt
gi add -A; gi commit -qm init; git push -q origin main 2>/dev/null; cd ..
git clone -q remote.git desktop 2>/dev/null
append(){ # insert line above last line (the canary), like append-entry.mjs
  local f=$1 line=$2; head -n -1 "$f" > "$f.tmp"; printf '%s\n' "$line" >> "$f.tmp"; tail -n 1 "$f" >> "$f.tmp"; mv "$f.tmp" "$f"; }

# T1: pathspec on commit commits only that path; another seat's staged file stays staged
cd "$R/laptop"; echo a2 > a.txt; echo b2 > b.txt; git add b.txt
gi commit -qm "only a" -- a.txt
files=$(git show --name-only --format= HEAD); staged=$(git diff --cached --name-only)
[ "$files" = "a.txt" ] && [ "$staged" = "b.txt" ] && pass "T1 pathspec commit carries only a.txt; b.txt still staged" || fail "T1 files=[$files] staged=[$staged]"
# T1 control: a bare commit sweeps the staged b.txt in
gi commit -qm bare; files=$(git show --name-only --format= HEAD)
[ "$files" = "b.txt" ] && pass "T1-control bare commit swept another seat's staged b.txt" || fail "T1-control files=[$files]"

# T2: a pre-commit hook can tell a pathspec commit from a bare one by GIT_INDEX_FILE
mkdir -p .git/hooks; cat > .git/hooks/pre-commit <<'H'
#!/usr/bin/env bash
case "${GIT_INDEX_FILE:-}" in
  *next-index*|*index.lock*) exit 0 ;;   # git's temporary index: pathspec (--only) commit
esac
echo "REFUSED: commit by path only (git commit -m ... -- <paths>)" >&2; exit 1
H
chmod +x .git/hooks/pre-commit
echo a3 > a.txt; echo b3 > b.txt; git add b.txt
gi commit -qm "pathspec" -- a.txt 2>/dev/null && pass "T2 hook allows pathspec commit" || { fail "T2 hook refused pathspec commit"; GIT_TRACE=0; }
gi commit -qm "bare" 2>/dev/null && fail "T2-control hook allowed bare commit" || pass "T2-control hook refused bare commit"
# record what GIT_INDEX_FILE looks like in each mode
cat > .git/hooks/pre-commit <<'H'
#!/usr/bin/env bash
echo "GIT_INDEX_FILE=${GIT_INDEX_FILE:-<unset>}" >> ../hookenv.txt; exit 0
H
echo a4 > a.txt; gi commit -qm p -- a.txt; gi commit -qm bare; echo "  hook env seen:"; sed 's/^/    /' ../hookenv.txt
rm .git/hooks/pre-commit; git push -q origin main 2>/dev/null

# T3: concurrent appends above the canary on two machines -> conflict without union; clean with union
cd "$R/desktop"; git pull -q --no-rebase 2>/dev/null
cd "$R/laptop";  append log.md "- laptop entry 14:30"; gi commit -qm "laptop entry" -- log.md; git push -q origin main 2>/dev/null
cd "$R/desktop"; append log.md "- desktop entry 14:31"; gi commit -qm "desktop entry" -- log.md
git fetch -q
if git merge-tree --write-tree HEAD origin/main >/dev/null 2>&1; then fail "T3-control predicted clean without union"; else pass "T3-control without union the two appends conflict (merge-tree exit $?)"; fi
# T4: merge-tree precheck has no side effects
before=$(git status --porcelain; git rev-parse HEAD); git merge-tree --write-tree HEAD origin/main >/dev/null 2>&1; after=$(git status --porcelain; git rev-parse HEAD)
[ "$before" = "$after" ] && [ ! -f .git/MERGE_HEAD ] && pass "T4 merge-tree dry run changed nothing (no MERGE_HEAD, same HEAD, same status)" || fail "T4 side effects"
echo 'log.md merge=union' > .git/info/attributes   # local-only attribute for the test
if out=$(git merge-tree --write-tree HEAD origin/main 2>&1); then pass "T3 with merge=union the precheck predicts a clean merge"; else fail "T3 union precheck: $out"; fi
headbefore=$(git rev-parse HEAD)
gi merge -q --no-edit origin/main 2>/dev/null && pass "T3 union merge clean" || fail "T3 union merge"
n=$(grep -c 'FULL FILE LOADED' log.md); last=$(tail -n1 log.md)
grep -q 'laptop entry' log.md && grep -q 'desktop entry' log.md && [ "$n" = 1 ] && [ "$last" = "$CANARY" ] && pass "T3 both entries kept, one canary, canary last" || { fail "T3 content"; cat log.md; }
git merge-base --is-ancestor "$headbefore" HEAD && git merge-base --is-ancestor origin/main HEAD && pass "T3 merge kept both histories (ids unchanged)" || fail "T3 ancestry"
git push -q origin main 2>/dev/null && pass "T3 push after merge accepted" || fail "T3 push"

# T5: git merge refuses cleanly when a local UNCOMMITTED append touches a file the incoming side changed
cd "$R/laptop"; echo "log.md merge=union" > .git/info/attributes; gi pull -q --no-rebase 2>/dev/null; append log.md "- laptop entry 14:40"; gi commit -qm l2 -- log.md; git push -q origin main 2>/dev/null
cd "$R/desktop"; echo 'log.md merge=union' > .git/info/attributes; append log.md "- desktop UNCOMMITTED 14:41"; git fetch -q
cp log.md ../desk-before.md
gi merge --no-edit origin/main >../t5.out 2>&1; rc=$?
[ $rc -ne 0 ] && [ ! -f .git/MERGE_HEAD ] && cmp -s log.md ../desk-before.md && pass "T5 merge refused (rc $rc), no MERGE_HEAD, uncommitted append untouched" || { fail "T5 rc=$rc"; cat ../t5.out; }
grep -q "would be overwritten" ../t5.out && pass "T5 message: local changes would be overwritten" || { echo "  T5 msg:"; cat ../t5.out; }
echo DONE
