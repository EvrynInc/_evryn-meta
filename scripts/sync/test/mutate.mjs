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

const M = [
  // piece 2: the driver
  { id: 'driver-eol', file: 'sync/appendonly-driver.mjs', find: "return { ok: true, text: out.join('') };", repl: "return { ok: true, text: out.map((l) => l.replace(/\\r?\\n$/, '\\n')).join('') };", test: 'driver.test.mjs', expect: [/D1-CRLF/, /G2 merge keeps both entries and the blob stays CRLF/] },
  { id: 'driver-pure-insertion', file: 'sync/appendonly-driver.mjs', find: 'return i === base.length ? groups : null;', repl: 'return groups;', test: 'driver.test.mjs', expect: [/D2-LF/, /D3-LF/, /G4 \(T8\)/] },
  // the ledger rule (lib), as unit tests and through the hooks
  { id: 'ledger-max-corrections', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CORRECTIONS = 3;', repl: 'export const MAX_CORRECTIONS = 4;', test: 'ledger.test.mjs', expect: [/F2 4 in-place corrections are refused/] },
  { id: 'ledger-deletion', file: 'sync/lib/ledger.mjs', find: 'if (dels > ins) return', repl: 'if (false && dels > ins) return', test: 'ledger.test.mjs', expect: [/T15-control a deleted entry is refused/, /F2 two lines replaced by one/] },
  { id: 'ledger-merge-added-lines', file: 'sync/lib/ledger.mjs', find: 'if (c > (b.get(l) || 0) && (n.get(l) || 0) < c) {', repl: 'if (false) {', test: 'ledger.test.mjs', expect: [/merge: taking ours whole/] },
  { id: 'hook-merge-added-lines', file: 'sync/lib/ledger.mjs', find: 'if (c > (b.get(l) || 0) && (n.get(l) || 0) < c) {', repl: 'if (false) {', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/merge: M3/] },
  // piece 3: the hooks
  { id: 'hook-bare-allows-a', file: 'sync/hooks/refuse-bare-commit.sh', find: "  index.lock) why=", repl: "  index.lock) exit 0 ;;\n  index.lock.never) why=", test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: H3 git commit -a is refused/] },
  { id: 'hook-bare-allows-bare', file: 'sync/hooks/refuse-bare-commit.sh', find: "  index) why=", repl: "  index) exit 0 ;;\n  index.never) why=", test: 'hooks.test.mjs', args: ['--only', 'evryn-team-runtime'], expect: [/evryn-team-runtime: H2 a bare commit is refused/] },
  { id: 'hook-amend', file: 'sync/hooks/refuse-amend.sh', find: '[ "${3:-}" = "HEAD" ]', repl: '[ "${3:-}" = "NOT-HEAD" ]', test: 'hooks.test.mjs', args: ['--only', '_evryn-meta'], expect: [/_evryn-meta: H4 git commit --amend --no-edit/] },
  { id: 'hook-rebase-pushed', file: 'sync/hooks/pre-rebase.sh', find: 'if [ "$total" != "$unpushed" ]; then', repl: 'if false; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-workspace'], expect: [/evryn-team-workspace: H12 \(T7\) rebasing a pushed branch is refused/] },
  { id: 'hook-rebase-main', file: 'sync/hooks/pre-rebase.sh', find: '[ "$branch" = "main" ] && refuse', repl: '[ "$branch" = "never" ] && refuse', test: 'hooks.test.mjs', args: ['--only', 'evryn-website'], expect: [/evryn-website: H12 \(T7\) git pull --rebase on main is refused/] },
  { id: 'hook-ledger-trailer-required', file: 'sync/hooks/ledger-check.mjs', find: 'const unexcused = violations.filter((v) => !overrides.some((o) => o.path === v.path));', repl: 'const unexcused = [];', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-workspace'], expect: [/evryn-team-workspace: H8 a ledger rewrite is refused/] },
  { id: 'hook-ledger-allowlist', file: 'sync/hooks/ledger-check.mjs', find: 'if (!ALLOWED_PROTOCOLS.includes(protocol))', repl: 'if (false)', test: 'hooks.test.mjs', args: ['--only', 'evryn-team-workspace'], expect: [/evryn-team-workspace: H9 the trailer with a protocol not on the allow-list/] },
  { id: 'hook-scan-skipped', file: 'sync/draft/githooks/pre-commit.draft', find: 'if ! node "$SCANNER" "$REPO_ROOT"; then', repl: 'if false; then', test: 'hooks.test.mjs', args: ['--only', 'evryn-backend'], expect: [/evryn-backend: H14 the control-character scan still fires/] },
  // piece 1: the watcher
  { id: 'watch-no-ledger-locks', file: 'sync/watch.mjs', find: "      const ledgers = ledgersAmong(repo, incoming);\n      const held = [];", repl: "      const ledgers = [];\n      const held = [];", test: 'watch.test.mjs', expect: [/R14 the watcher held the ledger lock/, /R14 the appender WAITED/] },
  { id: 'watch-no-overlap-check', file: 'sync/watch.mjs', find: 'const overlap = incoming.filter((p) => dirty.has(p));', repl: 'const overlap = [];', test: 'watch.test.mjs', expect: [/R2 cycles 1-4 wait/] },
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
];

const only = process.argv.slice(2);
const todo = only.length ? M.filter((m) => only.includes(m.id)) : M;
const root = mkScratch('mutate');
console.log(`# mutate.mjs  ${new Date().toISOString()}  ${todo.length} mutation(s); sandbox root ${root}`);

function sandbox(name) {
  const s = path.join(root, name, 'scripts');
  fs.cpSync(path.join(SCRIPTS_DIR, 'sync'), path.join(s, 'sync'), { recursive: true });
  for (const f of ['scan-control-chars.js', 'append-entry.mjs']) fs.copyFileSync(path.join(SCRIPTS_DIR, f), path.join(s, f));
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
  const text = fs.readFileSync(f, 'utf8');
  const n = count(text, m.find);
  if (n !== 1) { console.log(`MUTATION ${m.id}: NOT APPLIED (the text to break occurs ${n} times in ${m.file})`); bad++; continue; }
  const mutated = text.replace(m.find, m.repl);
  fs.writeFileSync(f, mutated);
  const after = fs.readFileSync(f, 'utf8');
  const applied = count(after, m.find) === 0 && (m.repl === '' || after.includes(m.repl));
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
