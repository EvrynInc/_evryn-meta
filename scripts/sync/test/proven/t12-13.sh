#!/usr/bin/env bash
# T12: a merge attribute naming an unconfigured driver fails closed. T13: the "ledger only grows" check.
# Copied 2026-12-10 by ACCS1 from the design's tests/; only the scratch root changed (SYNC_SCRATCH, required).
SP=$(cygpath -u "${SYNC_SCRATCH:?set SYNC_SCRATCH to a scratch folder outside every repo}"); mkdir -p "$SP"; R=$(mktemp -d "$SP/run3.XXXX"); cd "$R"
gi(){ git -c user.name=t -c user.email=t@t -c core.autocrlf=false "$@"; }
C='Truncation canary — DO NOT REMOVE: FULL FILE LOADED'
git init -q -b main r; cd r; printf '# L\n%s\n' "$C" > log.md; gi add log.md; gi commit -qm i
echo 'log.md merge=appendonly' > .git/info/attributes
gi checkout -qb other; sed -i "1a - other" log.md; gi commit -qam o; gi checkout -q main; sed -i "1a - main" log.md; gi commit -qam m
git merge-tree --write-tree main other >/dev/null 2>&1 && echo "FAIL T12 unconfigured driver merged silently" || echo "PASS T12 attribute without driver config gives a plain conflict (fail-closed)"
grows(){ node -e 'const fs=require("fs");const [a,b]=process.argv.slice(1).map(f=>fs.readFileSync(f,"utf8").replace(/\r\n/g,"\n").split("\n"));let i=0;for(const l of b){if(i<a.length&&l===a[i])i++}process.exit(i===a.length?0:1)' "$1" "$2"; }
git show HEAD:log.md > old.txt; cp log.md new1.txt; sed -i '$i - appended' new1.txt; printf '# rebuilt\n%s\n' "$C" > new2.txt; head -c 20 new1.txt > trunc.txt
grows old.txt new1.txt && echo "PASS T13 an append passes the grows-only check" || echo "FAIL T13 append"
grows old.txt new2.txt && echo "FAIL T13-control rewrite passed" || echo "PASS T13-control a rewrite (lines lost) is refused"
grows old.txt trunc.txt && echo "FAIL T13-control2 truncated passed" || echo "PASS T13-control2 a half-written file is refused"
