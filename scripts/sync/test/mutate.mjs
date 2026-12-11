#!/usr/bin/env node
// Mutation runner: proves each test can FAIL. For every mutation it copies scripts/ (the sync
// folder, the scanner, append-entry.mjs) into a fresh SANDBOX under SYNC_SCRATCH, breaks one line
// there, proves the break applied (the original text is gone and the broken text is present),
// runs the test that guards that line FROM THE SANDBOX, and records which checks went red.
// Nothing is ever mutated in the worktree. A baseline (unmutated) sandbox run per test file is
// the control: it must be green, or a red mutation run means nothing.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/mutate.mjs [mutation id ...]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { mkScratch, SCRIPTS_DIR } from './helpers.mjs';

// The prepare-commit-msg lines several mutations break (one home, so they cannot drift apart).
const REBASE_PASS = '    if [ -f "$gd/rebase-merge/head-name" ] && [ -f "$gd/rebase-merge/onto" ]; then';
const CR_STRIP = '      line=${line%"$(printf \'\\r\')"}\n';
const GITDIR_BLOCK = '    if [ -f "$gd" ]; then\n      line=""\n      IFS= read -r line < "$gd" || true\n' + CR_STRIP + '      case "$line" in\n        gitdir:\\ *) gd=${line#gitdir: } ;;\n      esac\n    fi\n';

const M = [
  // piece 2: the driver
  { id: 'driver-eol', file: 'sync/appendonly-driver.mjs', find: "return { ok: true, text: out.join('') };", repl: "return { ok: true, text: out.map((l) => l.replace(/\\r?\\n$/, '\\n')).join('') };", test: 'driver.test.mjs', expect: [/D1-CRLF/, /G2 merge keeps both entries and the blob stays CRLF/] },
  { id: 'driver-pure-insertion', file: 'sync/appendonly-driver.mjs', find: 'return i === base.length ? groups : null;', repl: 'return groups;', test: 'driver.test.mjs', expect: [/D2-LF/, /D3-LF/, /G4 \(T8\)/] },
  // the ledger rule (lib), as unit tests and through the hooks
  { id: 'ledger-max-corrections', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CORRECTIONS = 3;', repl: 'export const MAX_CORRECTIONS = 4;', test: 'ledger.test.mjs', expect: [/F2 4 in-place corrections are refused/] },
  { id: 'ledger-deletion', file: 'sync/lib/ledger.mjs', find: '        if (j >= hi) {', repl: '        if (false) {', test: 'ledger.test.mjs', expect: [/T15-control a deleted entry is refused/, /F2 two lines replaced by one/] },
  { id: 'B2-any-line-is-a-correction', file: 'sync/lib/ledger.mjs', find: '  if (b.startsWith(a)) return true; // text added at the end of the line', repl: '  return true;', test: 'ledger.test.mjs', expect: [/B2 shape 1\/1/, /B2 shape 3\/3/, /B2 QCA1's own P6 line shape/] },
  { id: 'ledger-merge-added-lines', file: 'sync/lib/ledger.mjs', find: 'if (c > (b.get(l) || 0) && (n.get(l) || 0) < c) {', repl: 'if (false) {', test: 'ledger.test.mjs', expect: [/merge: taking ours whole/] },
  { id: 'hook-merge-added-lines', file: 'sync/lib/ledger.mjs', find: 'if (c > (b.get(l) || 0) && (n.get(l) || 0) < c) {', repl: 'if (false) {', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/merge: M3/] },
  // piece 3: the hooks
  { id: 'hook-bare-allows-a', file: 'sync/hooks/refuse-bare-commit.sh', find: "  index.lock) why=", repl: "  index.lock) exit 0 ;;\n  index.lock.never) why=", test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: H3 git commit -a is refused/] },
  { id: 'hook-bare-allows-bare', file: 'sync/hooks/refuse-bare-commit.sh', find: "  index) why=", repl: "  index) exit 0 ;;\n  index.never) why=", test: 'hooks.test.mjs', args: ['--only', 'evryn-team-runtime'], expect: [/evryn-team-runtime: H2 a bare commit is refused/] },
  { id: 'hook-amend', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: '  commit:HEAD|commit:@)', repl: '  commit:NOT-HEAD)', test: 'hooks.test.mjs', args: ['--only', '_evryn-meta'], expect: [/_evryn-meta: H4 git commit --amend --no-edit/, /_evryn-meta: C4/] },
  { id: 'hook-rebase-pushed', file: 'sync/hooks/pre-rebase.sh', find: 'if [ "$total" != "$unpushed" ]; then', repl: 'if false; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-workspace'], expect: [/evryn-team-workspace: H12 \(T7\) rebasing a pushed branch is refused/] },
  { id: 'hook-rebase-main', file: 'sync/hooks/pre-rebase.sh', find: '[ "$branch" = "main" ] && refuse', repl: '[ "$branch" = "never" ] && refuse', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/evryn-website: H12 \(T7\) git pull --rebase on main is refused/] },
  { id: 'hook-ledger-rule-off', file: 'sync/lib/ledger.mjs', find: 'const unexcused = violations.filter((v) => !allowed.some((o) => o.path === v.path));', repl: 'const unexcused = [];', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-workspace'], expect: [/evryn-team-workspace: H8 a ledger rewrite is refused/, /H10 \(c4\) the archive copy WITHOUT the trailer/] },
  { id: 'B3ii-protocol-not-path-scoped', file: 'sync/lib/ledger.mjs', find: 'if (!proto.paths.includes(path))', repl: 'if (false)', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-workspace'], expect: [/H10b \(B3 ii\)/] },
  { id: 'archive-any-version', file: 'sync/hooks/ledger-check.mjs', find: "if (meta.split(' ')[1] === blobId && file.startsWith(dir)) return file;", repl: 'if (file.startsWith(dir)) return file;', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/H10 \(c1\) an archive equal to an OLDER version/] },
  { id: 'archive-anywhere', file: 'sync/hooks/ledger-check.mjs', pairs: [["runGit('.', ['ls-files', '-s', '-z', '--', dir]);", "runGit('.', ['ls-files', '-s', '-z']);"], ["=== blobId && file.startsWith(dir)) return file;", '=== blobId) return file;']], test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/H10 \(c2\) a byte-equal copy OUTSIDE/] },
  { id: 'N1-attributes-from-working-tree', file: 'sync/hooks/ledger-check.mjs', find: "ledgersAmong: (paths) => ledgersAmong('.', paths, { cached: true })", repl: "ledgersAmong: (paths) => ledgersAmong('.', paths)", test: 'hooks.test.mjs', args: ['--only', 'evryn-team-runtime'], expect: [/N1 with the attribute line deleted locally/] },
  { id: 'N3-root-not-handled', file: 'sync/hooks/pre-rebase.sh', find: '[ "$upstream" = "--root" ] && upstream=""', repl: '', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/N3 git rebase --root of a never-pushed branch is allowed/] },
  { id: 'N6-cherry-pick-sweep', file: 'sync/hooks/refuse-bare-commit.sh', find: '  [ -z "$extra" ] && exit 0', repl: '  exit 0', test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/N6 concluding a cherry-pick while another file is staged is refused/] },
  { id: 'hook-scan-skipped', file: 'sync/draft/githooks/pre-commit.draft', find: 'if ! node "$SCANNER" "$REPO_ROOT"; then', repl: 'if false; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: H14 the control-character scan still fires/] },
  // piece 1: the watcher
  { id: 'watch-no-ledger-locks', file: 'sync/watch.mjs', find: "        for (const l of ledgers) {\n          const lockPath = path.join(top.stdout.trim(), l) + '.lock';\n          try {", repl: "        for (const l of []) {\n          const lockPath = path.join(top.stdout.trim(), l) + '.lock';\n          try {", test: 'watch.test.mjs', expect: [/R14 the watcher held the ledger lock/, /R14 the appender WAITED/] },
  { id: 'B1-counter-resets-every-cycle', file: 'sync/watch.mjs', find: 'st.stuck = { cycles: (st.stuck ? st.stuck.cycles : 0) + 1, cause };', repl: 'st.stuck = { cycles: 1, cause };', test: 'watch.test.mjs', expect: [/B1 staged: cycle 5 escalates/, /B1 a different cause continues the SAME counter/] },
  { id: 'B1-stale-ledger-lock-waits', file: 'sync/watch.mjs', find: '            if (age > STALE_LEDGER_LOCK_MS) {', repl: '            if (false) {', test: 'watch.test.mjs', expect: [/B1 a ledger lock older than/] },
  { id: 'B1-hold-limit-ignored', file: 'sync/watch.mjs', find: '        if (t0 && Date.now() - t0 > holdLimit) {', repl: '        if (false) {', test: 'watch.test.mjs', expect: [/B1 hold limit reached before the merge/] },
  { id: 'N5-optional-locks', file: 'sync/watch.mjs', find: "['--no-optional-locks', 'status', '--porcelain=v1'", repl: "['status', '--porcelain=v1'", test: 'watch.test.mjs', expect: [/N5 a dry-run cycle leaves .git\/index byte-identical/] },
  { id: 'watch-no-overlap-check', file: 'sync/watch.mjs', find: 'const overlap = incoming.filter((p) => dirty.has(p));', repl: 'const overlap = [];', test: 'watch.test.mjs', expect: [/R2 cycle 5 escalates/, /C2 with --interval 60/] }, // since B1, git's own refusal still waits (counted); cycle 5 shows the wrong cause
  { id: 'watch-stale-lock-never', file: 'sync/watch.mjs', find: 'export const STALE_INDEX_LOCK_MS = 2 * 60 * 1000;', repl: 'export const STALE_INDEX_LOCK_MS = 2 * 60 * 60 * 1000;', test: 'watch.test.mjs', expect: [/R5 an index.lock older than 2 minutes escalates/] },
  { id: 'watch-dryrun-merges', file: 'sync/watch.mjs', find: "    if (opts.dryRun) {\n      const mt = g(repo,", repl: "    if (false) {\n      const mt = g(repo,", test: 'watch.test.mjs', expect: [/R12 dry run changed nothing/] },
  { id: 'watch-push-count', file: 'sync/watch.mjs', find: 'export const PUSH_REFUSED_CYCLES = 3;', repl: 'export const PUSH_REFUSED_CYCLES = 99;', test: 'watch.test.mjs', expect: [/R7 cycle 3 escalates/] },
  { id: 'watch-weekend', file: 'sync/watch.mjs', find: "if (day === 0 || day === 6) return { run: false, why: 'off: weekend' };", repl: '', test: 'watch.test.mjs', expect: [/R10 a weekend/] },
  { id: 'watch-pidfile', file: 'sync/watch.mjs', find: 'if (alive && pid !== process.pid) return false;', repl: '', test: 'watch.test.mjs', expect: [/R15 a second watcher on the same machine refuses/] },
  { id: 'watch-off-main', file: 'sync/watch.mjs', find: "if (branch !== 'main') throw", repl: "if (branch === 'never') throw", test: 'watch.test.mjs', expect: [/R6 off main escalates/] },
  { id: 'watch-no-abort', file: 'sync/watch.mjs', find: "const ab = g(repo, ['merge', '--abort']);", repl: "const ab = { status: 1, stderr: 'mutated: no abort' };", test: 'watch.test.mjs', expect: [/R16 a merge a hook refuses/] },
  // piece 4: setup
  { id: 'setup-undo-guard', file: 'sync/setup.mjs', find: "if (cur !== value) { console.log(`  ${key}: holds \"${cur}\", not what setup sets; LEFT ALONE`); code = 1; continue; }", repl: '', test: 'setup.test.mjs', expect: [/S6 \.\.\.and by --undo/] },
  { id: 'setup-dry-run-writes', file: 'sync/setup.mjs', find: "if (!dry) { const r = runGit(cwd, ['config', '--local', key, value]);", repl: "if (true) { const r = runGit(cwd, ['config', '--local', key, value]);", test: 'setup.test.mjs', expect: [/S1 --dry-run/] },
  // DCA3 fix trip (Adm Soren 12.10-4 on QCA2's Q1-Q7)
  { id: 'Q1-no-rebase-pass', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: REBASE_PASS, repl: '    if false; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: Q1 a rebase -i reword of an unpushed lane completes/, /worktree: Q1 a rebase -i reword completes in a linked worktree/] },
  { id: 'Q1-pass-always', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: REBASE_PASS, repl: '    if true; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: Q1 after the reword, a plain git commit --amend/, /evryn-backend: Q1 an amend with GIT_REFLOG_ACTION/] },
  { id: 'Q1-keyed-on-env-alone', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: REBASE_PASS, repl: '    case "${GIT_REFLOG_ACTION:-}" in rebase*) exit 0 ;; esac\n    if false; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: Q1 an amend with GIT_REFLOG_ACTION/] },
  // DCA4 fix trip (Adm Soren 12.11-1 and 12.11-2 on QCA3's F5, F2, F3)
  { id: 'F5-rebase-apply-restored', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: REBASE_PASS, repl: '    if [ -f "$gd/rebase-merge/head-name" ] && [ -f "$gd/rebase-merge/onto" ] || [ -d "$gd/rebase-apply" ]; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-runtime'], expect: [/evryn-team-runtime: F5 with git am stopped on its first patch on main/, /evryn-team-runtime: F5 with an empty, stale rebase-apply\//] },
  { id: 'F5-P10-bare-rebase-merge-folder', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: REBASE_PASS, repl: '    if [ -d "$gd/rebase-merge" ]; then', test: 'hooks.test.mjs', args: ['--only', '_evryn-meta'], expect: [/_evryn-meta: F5 with \(P10\) an empty, stale rebase-merge\//] },
  { id: 'F2-no-cr-strip', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: CR_STRIP, repl: '', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/worktree: F2 with GIT_DIR unset/] },
  { id: 'Q1-gitdir-branch-removed', file: 'sync/draft/githooks/prepare-commit-msg.draft', find: GITDIR_BLOCK, repl: '', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/worktree: F2 with GIT_DIR unset/] }, // QCA3's mutation, its block updated for the strip line
  { id: 'Q3-watcher-archive-anywhere', file: 'sync/lib/ledger.mjs', pairs: [["runGit(cwd, ['ls-tree', '-r', '-z', commit, '--', dir]);", "runGit(cwd, ['ls-tree', '-r', '-z', commit]);"], ["if (meta.split(' ')[2] === blobId && file.startsWith(dir)) return file;", "if (meta.split(' ')[2] === blobId) return file;"]], test: 'watch.test.mjs', expect: [/Q3 \(F3, W7\) a labelled rewrite whose byte-equal copy sits in archive-old/] }, // QCA3's
  { id: 'Q3-watcher-attributes-from-working-tree', file: 'sync/lib/ledger.mjs', find: 'ledgersAmong: (paths) => ledgersAmong(cwd, paths, { source: commit }),', repl: 'ledgersAmong: (paths) => ledgersAmong(cwd, paths),', test: 'watch.test.mjs', expect: [/Q3 \(F3, W6\) with the attribute line deleted only in the working tree/] }, // QCA3's
  { id: 'Q2-label-on-merge-allowed', file: 'sync/lib/ledger.mjs', find: 'if (otherParents.length) { bad.push(`a merge commit may not carry', repl: 'if (false) { bad.push(`a merge commit may not carry', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/merge: M4 \(Q2\)/] },
  { id: 'Q3-ledger-gate-off', file: 'sync/watch.mjs', find: "    const v = firstLedgerViolation(repo, 'origin/main..HEAD');", repl: '    const v = null;', test: 'watch.test.mjs', expect: [/Q3 a ledger shrink committed with --no-verify/, /Q3 a clean git revert/, /Q3 a git cherry-pick of a whole-file wipe/, /Q3 a git am of a rewrite/] },
  { id: 'Q4-switch-written-before-pidfile', file: 'sync/watch.mjs', find: '  if (!takePidfile(o.pidfile)) {', repl: '  if (switching) writeSwitch(o.onFile, o.switchOn, o.until, o.testNow || new Date());\n  if (!takePidfile(o.pidfile) ) {', test: 'watch.test.mjs', expect: [/Q4 a second --switch-on while a watcher runs/] },
  { id: 'Q5-push-force', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "g(repo, ['push', '--force', '--quiet', 'origin', 'main'])", test: 'watch.test.mjs', expect: [/Q5 the other machine's raced commit survives/, /Q5 static/] },
  { id: 'Q5-push-f', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "g(repo, ['push', '-f', '--quiet', 'origin', 'main'])", test: 'watch.test.mjs', expect: [/Q5 the other machine's raced commit survives/, /Q5 static/] },
  { id: 'Q5-push-force-with-lease', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "g(repo, ['push', '--force-with-lease', '--quiet', 'origin', 'main'])", test: 'watch.test.mjs', expect: [/Q5 static/] }, // the race alone stays green: the stale lease makes git refuse
  { id: 'Q6-stuck-kept-when-current', file: 'sync/watch.mjs', find: '  if (behind === 0) st.stuck = null;', repl: '', test: 'watch.test.mjs', expect: [/Q6 two waits, a hand merge/] },
  { id: 'Q7-fraction-0.3', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CHANGED_FRACTION = 0.1;', repl: 'export const MAX_CHANGED_FRACTION = 0.3;', test: 'ledger.test.mjs', expect: [/Q7 a long entry overwritten/] },
];

const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const todo = only.length ? M.filter((m) => only.includes(m.id)) : M;
const root = mkScratch('mutate');
console.log(`# mutate.mjs  ${new Date().toISOString()}  ${todo.length} mutation(s); sandbox root ${root}`);

// --crlf: copy every text file into the sandbox with CRLF endings (a CRLF checkout), to prove the
// runner applies its breaks on either kind of checkout.
const asCRLF = process.argv.includes('--crlf');
function sandbox(name) {
  const s = path.join(root, name, 'scripts');
  fs.cpSync(path.join(SCRIPTS_DIR, 'sync'), path.join(s, 'sync'), { recursive: true });
  for (const f of ['scan-control-chars.js', 'append-entry.mjs']) fs.copyFileSync(path.join(SCRIPTS_DIR, f), path.join(s, f));
  if (asCRLF) {
    const walk = (p) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) walk(q); else if (/\.(mjs|js|sh|draft|md)$/.test(e.name)) fs.writeFileSync(q, fs.readFileSync(q, 'utf8').replace(/\r?\n/g, '\r\n')); } };
    walk(s);
  }
  return s;
}
function run(s, test, args = []) {
  const r = spawnSync(process.execPath, [path.join(s, 'sync', 'test', test), ...args], { encoding: 'utf8', env: process.env, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  return { status: r.status, out, fails: out.split(/\r?\n/).filter((l) => l.startsWith('FAIL ')).map((l) => l.slice(5)) };
}
const count = (hay, needle) => hay.split(needle).length - 1;

// baselines: each (test, args) pair, unmutated, must be green
const baselines = new Map();
for (const m of todo) {
  const key = `${m.test} ${(m.args || []).join(' ')}`;
  if (baselines.has(key)) continue;
  const s = sandbox(`baseline-${baselines.size}`);
  const r = run(s, m.test, m.args);
  baselines.set(key, r);
  console.log(`BASELINE ${key}: exit ${r.status}, ${r.fails.length} red${r.fails.length ? `: ${r.fails.join(' | ')}` : ''}`);
}

let ok = 0, bad = 0;
for (const m of todo) {
  const key = `${m.test} ${(m.args || []).join(' ')}`;
  const s = sandbox(`m-${m.id}`);
  const f = path.join(s, m.file);
  // LINE-ENDING-PROOF (QCA1 Gate 2 found two multi-line finds missed on a CRLF checkout): match on
  // the LF-normalised text, then write the file back with the line endings it had.
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let text = raw.replace(/\r\n/g, '\n');
  const pairs = m.pairs || [[m.find, m.repl]];
  let applyErr = null;
  for (const [find, repl] of pairs) {
    const n = count(text, find);
    if (n !== 1) { applyErr = `the text to break occurs ${n} times in ${m.file}: ${JSON.stringify(find.slice(0, 60))}`; break; }
    text = text.replace(find, repl);
  }
  if (applyErr) { console.log(`MUTATION ${m.id}: NOT APPLIED (${applyErr})`); bad++; continue; }
  fs.writeFileSync(f, crlf ? text.replace(/\n/g, '\r\n') : text);
  const after = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const applied = pairs.every(([find, repl]) => count(after, find) === 0 && (repl === '' || after.includes(repl)));
  if (!applied) { console.log(`MUTATION ${m.id}: the break did not apply`); bad++; continue; }
  const base = baselines.get(key);
  const r = run(s, m.test, m.args);
  const newRed = r.fails.filter((x) => !base.fails.includes(x));
  // A test that CRASHED (non-zero exit, no summary line) did not prove the specific check; say so.
  if (!/^# \d+ passed, \d+ failed/m.test(r.out)) newRed.push(`(the test CRASHED, exit ${r.status}; no summary line: ${r.out.trim().split(/\r?\n/).slice(-2).join(' / ')})`);
  const expected = m.expect.every((re) => newRed.some((x) => re.test(x)));
  console.log(`MUTATION ${m.id} (${m.file}): break applied (original gone); ${newRed.length} check(s) went red${expected ? '' : ' -- EXPECTED CHECK NOT RED'}`);
  for (const x of newRed) console.log(`    red: ${x.split('\n')[0]}`);
  const crashed = newRed.some((x) => x.startsWith('(the test CRASHED'));
  if (base.status === 0 && base.fails.length === 0 && expected && !crashed) ok++; else bad++;
}
console.log(`# ${ok} mutation(s) caught by their tests, ${bad} not`);
process.exitCode = bad ? 1 : 0;

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
