#!/usr/bin/env bash
# T14: scoped backup snapshot (tracked changes + untracked ONLY under allow-listed draft folders),
#      then a secret scan that fails closed (ref kept local, no push).
# T15: "small in-place correction" check: allows <=3 substituted lines at the same positions, refuses rewrites/deletions.
# Copied 2026-12-10 by ACCS1 from the design's tests/; only the scratch root changed (SYNC_SCRATCH, required).
SP=$(cygpath -u "${SYNC_SCRATCH:?set SYNC_SCRATCH to a scratch folder outside every repo}"); mkdir -p "$SP"; R=$(mktemp -d "$SP/run4.XXXX"); cd "$R"
pass(){ echo "PASS $1"; }; fail(){ echo "FAIL $1"; }
gi(){ git -c user.name=t -c user.email=t@t -c core.autocrlf=false "$@"; }
git init -q --bare -b main remote.git; git clone -q remote.git m 2>/dev/null; cd m
mkdir -p shared/projects/drafts scratch; printf 'v1\n' > shared/projects/doc.md; gi add -A; gi commit -qm i; git push -q origin main 2>/dev/null
printf 'v2 uncommitted\n' > shared/projects/doc.md                       # tracked change
printf 'draft\n' > shared/projects/drafts/new.md                          # untracked, allow-listed
printf 'ANTHROPIC_API_KEY=%s\n' "sk-ant""-api03-abcdefghijklmnopqrstuvwxyz" > scratch/tok.txt   # untracked, NOT allow-listed
ALLOW=("shared/projects")
snap(){ local tmp; tmp=$(mktemp); export GIT_INDEX_FILE=$tmp; git read-tree HEAD; git add -u .
  local d; for d in "${ALLOW[@]}"; do git ls-files -z --others --exclude-standard -- "$d" | xargs -0 -r git add --; done
  local tree; tree=$(git write-tree); unset GIT_INDEX_FILE; rm -f "$tmp"
  local c; c=$(echo wip | gi commit-tree "$tree" -p HEAD); git update-ref refs/wip/m "$c"; }
scan(){ # 0 = clean; 1 = a hit. Checks every blob the snapshot changes or adds over HEAD.
  local f sz hit=0
  while read -r f; do [ -z "$f" ] && continue
    sz=$(git cat-file -s "refs/wip/m:$f"); if [ "$sz" -gt 2097152 ]; then echo "  size cap: $f"; hit=1; fi
    if git show "refs/wip/m:$f" | grep -Eq "sk-ant-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}"; then echo "  secret pattern: $f"; hit=1; fi
  done < <(git diff --name-only HEAD refs/wip/m)
  return $hit; }
snap
git show refs/wip/m:shared/projects/doc.md | grep -q 'v2' && git show refs/wip/m:shared/projects/drafts/new.md >/dev/null 2>&1 && pass "T14 snapshot holds the tracked change and the allow-listed draft" || fail "T14 content"
git show refs/wip/m:scratch/tok.txt >/dev/null 2>&1 && fail "T14 untracked file outside the allow-list captured" || pass "T14 untracked file outside the allow-list NOT captured"
scan && { git push -q origin refs/wip/m:refs/wip/m 2>/dev/null; pass "T14 clean snapshot scanned and pushed"; } || fail "T14 clean snapshot flagged"
# control: a secret inside an allow-listed draft must stop the push
printf 'key %s\n' "sk-ant""-api03-abcdefghijklmnopqrstuvwxyz0123" > shared/projects/drafts/oops.md; snap
if scan; then git push -q origin refs/wip/m:refs/wip/m 2>/dev/null; fail "T14-control secret snapshot pushed"; else
  remote=$(git ls-remote origin refs/wip/m | cut -f1); local_=$(git rev-parse refs/wip/m)
  [ "$remote" != "$local_" ] && pass "T14-control secret found: ref kept local, NOT pushed (fail closed)" || fail "T14-control remote matches"; fi
# T15
small(){ node -e '
const fs=require("fs");const [a,b]=process.argv.slice(1).map(f=>fs.readFileSync(f,"utf8").replace(/\r\n/g,"\n").split("\n"));
// allowed: same length, or longer by pure insertions, with <=3 lines substituted in place; no deletions.
// Walk: match base lines in order; a base line may be replaced by exactly one new line at its position.
let i=0,j=0,subs=0;
while(i<a.length&&j<b.length){ if(a[i]===b[j]){i++;j++;continue}
  // look ahead: is b[j] an insertion (a[i] appears later in b)?
  if(i+1<a.length && b[j+1]===a[i+1]){subs++;i++;j++;continue} // substitution in place
  if(i+1===a.length && j+1===b.length){subs++;i++;j++;continue}
  j++; // treat as insertion
}
const ok = i===a.length && subs<=3;
process.exit(ok?0:1)' "$1" "$2"; }
C='Truncation canary — DO NOT REMOVE: FULL FILE LOADED'
printf '# Log\n- a $1,012\n- b\n- c\n%s\n' "$C" > base.txt
printf '# Log\n- a ,012\n- b\n- c\n%s\n' "$C" > typo.txt                         # shell ate a dollar amount
printf '# Log\n- a $1,012\n- b (count fixed: 4)\n- c\n- d appended\n%s\n' "$C" > fixplus.txt
printf '# Log (rebuilt)\n- summary\n%s\n' "$C" > rewrite.txt
printf '# Log\n- a $1,012\n- c\n%s\n' "$C" > deleted.txt
small base.txt typo.txt && pass "T15 a one-line in-place correction is allowed" || fail "T15 correction refused"
small base.txt fixplus.txt && pass "T15 a correction plus an append is allowed" || fail "T15 correction+append refused"
small base.txt rewrite.txt && fail "T15-control rewrite allowed" || pass "T15-control a rewrite is refused"
small base.txt deleted.txt && fail "T15-control deletion allowed" || pass "T15-control a deleted entry is refused"
