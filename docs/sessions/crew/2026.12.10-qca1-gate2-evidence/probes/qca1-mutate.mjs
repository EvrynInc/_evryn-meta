#!/usr/bin/env node
// QCA1 Gate 2: mutations the builder's runner does not carry: CONSTANTS moved both ways, branches
// with no test behind them, and exemptions. Same method as scripts/sync/test/mutate.mjs: copy
// scripts/sync/, the scanner and append-entry.mjs into a fresh sandbox under SYNC_SCRATCH, break
// one line there, PROVE the break applied, run the guarding test FROM THE SANDBOX, and compare
// against an unmutated baseline of the same (test, args) in the same run, which must be green.
// `expect: 'red'` = a check should go red; `expect: 'none'` = I predict NO check notices (a gap).
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/qca1-mutate.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { mkScratch, SCRIPTS_DIR } from '../../../../../scripts/sync/test/helpers.mjs';

const HT = ['--only', 'evryn-team-workspace'], HB = ['--only', 'evryn-backend'];
const M = [
  // constants, both directions
  { id: 'max-corrections-2', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CORRECTIONS = 3;', repl: 'export const MAX_CORRECTIONS = 2;', test: 'ledger.test.mjs', expect: 'red' },
  { id: 'max-cells-100', file: 'sync/lib/ledger.mjs', find: 'const MAX_CELLS = 4_000_000;', repl: 'const MAX_CELLS = 100;', test: 'ledger.test.mjs', expect: 'none' },
  { id: 'max-cells-100-hooks', file: 'sync/lib/ledger.mjs', find: 'const MAX_CELLS = 4_000_000;', repl: 'const MAX_CELLS = 100;', test: 'hooks.test.mjs', args: HT, expect: 'none' },
  { id: 'hold-limit-0', file: 'sync/watch.mjs', find: 'export const HOLD_LIMIT_MS = 20 * 1000;', repl: 'export const HOLD_LIMIT_MS = 0;', test: 'watch.test.mjs', expect: 'red' },
  { id: 'hold-limit-check-deleted', file: 'sync/watch.mjs', find: 'if (t0 && Date.now() - t0 > HOLD_LIMIT_MS) {', repl: 'if (false) {', test: 'watch.test.mjs', expect: 'none' },
  { id: 'overlap-cycles-50', file: 'sync/watch.mjs', find: 'export const OVERLAP_CYCLES = 5;', repl: 'export const OVERLAP_CYCLES = 50;', test: 'watch.test.mjs', expect: 'red' },
  { id: 'stale-lock-1ms', file: 'sync/watch.mjs', find: 'export const STALE_INDEX_LOCK_MS = 2 * 60 * 1000;', repl: 'export const STALE_INDEX_LOCK_MS = 1;', test: 'watch.test.mjs', expect: 'red' },
  // branches with no test behind them (predicted)
  { id: 'ledger-delete-allowed', file: 'sync/hooks/ledger-check.mjs', find: "if (kind === 'D') { violations.push({ path: c.old, reason: 'the ledger is deleted' }); continue; }", repl: "if (kind === 'D') { continue; }", test: 'hooks.test.mjs', args: HT, expect: 'none' },
  { id: 'ledger-any-rename', file: 'sync/hooks/ledger-check.mjs', find: "if (kind === 'R' && c.st === 'R100') continue;", repl: "if (kind === 'R') continue;", test: 'hooks.test.mjs', args: HT, expect: 'none' },
  { id: 'bare-exempt-merge-only', file: 'sync/hooks/refuse-bare-commit.sh', find: 'for s in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD; do', repl: 'for s in MERGE_HEAD; do', test: 'hooks.test.mjs', args: HB, expect: 'none' },
  { id: 'bare-exempt-rebase-gone', file: 'sync/hooks/refuse-bare-commit.sh', find: 'if [ -d "$gd/rebase-merge" ] || [ -d "$gd/rebase-apply" ]; then exit 0; fi', repl: '', test: 'hooks.test.mjs', args: HB, expect: 'none' },
  { id: 'watch-lock-filter-gone', file: 'sync/watch.mjs', find: "return paths.filter((p) => !p.endsWith('.lock'));", repl: 'return paths;', test: 'watch.test.mjs', expect: 'none' },
  { id: 'driver-terminator-loop-gone', file: 'sync/appendonly-driver.mjs', find: 'for (let k = 0; k < out.length - 1; k++) {', repl: 'for (let k = 0; k < 0; k++) {', test: 'driver.test.mjs', expect: 'none' },
  // things that SHOULD be caught (confirming coverage I rely on in the report)
  { id: 'merge-taken-whole-gone', file: 'sync/lib/ledger.mjs', find: 'if (changed.length === 1 && changed[0][1] === nowText) return', repl: 'if (false) return', test: 'hooks.test.mjs', args: HT, expect: 'red' },
  // the builder's two multi-line mutations, which its runner could NOT apply on this CRLF checkout
  // (its finds are LF-only); same find/replace, newline-normalised here
  { id: 'b-watch-no-ledger-locks', file: 'sync/watch.mjs', find: '      const ledgers = ledgersAmong(repo, incoming);\n      const held = [];', repl: '      const ledgers = [];\n      const held = [];', test: 'watch.test.mjs', expect: 'red' },
  { id: 'b-watch-dryrun-merges', file: 'sync/watch.mjs', find: '    if (opts.dryRun) {\n      const mt = g(repo,', repl: '    if (false) {\n      const mt = g(repo,', test: 'watch.test.mjs', expect: 'red' },
  { id: 'merge-other-parent-diff-gone', file: 'sync/hooks/ledger-check.mjs', find: 'for (const p of otherParents) {\n    for (const c of diffAgainst(p)) {', repl: 'for (const p of []) {\n    for (const c of diffAgainst(p)) {', test: 'hooks.test.mjs', args: HT, expect: 'red' },
];

const only = process.argv.slice(2);
const todo = only.length ? M.filter((m) => only.includes(m.id)) : M;
const root = mkScratch('qca1-mutate');
console.log(`# qca1-mutate.mjs  ${new Date().toISOString()}  ${todo.length} mutation(s); sandbox root ${root}`);
function sandbox(name) {
  const s = path.join(root, name, 'scripts');
  fs.cpSync(path.join(SCRIPTS_DIR, 'sync'), path.join(s, 'sync'), { recursive: true });
  for (const f of ['scan-control-chars.js', 'append-entry.mjs']) fs.copyFileSync(path.join(SCRIPTS_DIR, f), path.join(s, f));
  return s;
}
function run(s, test, args = []) {
  const r = spawnSync(process.execPath, [path.join(s, 'sync', 'test', test), ...args], { encoding: 'utf8', env: process.env, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  return { status: r.status, out, summary: (out.match(/^# \d+ passed, \d+ failed/m) || ['(no summary: crashed)'])[0], fails: out.split(/\r?\n/).filter((l) => l.startsWith('FAIL ')).map((l) => l.slice(5)) };
}
const count = (hay, needle) => hay.split(needle).length - 1;
const baselines = new Map();
for (const m of todo) {
  const key = `${m.test} ${(m.args || []).join(' ')}`;
  if (baselines.has(key)) continue;
  const r = run(sandbox(`baseline-${baselines.size}`), m.test, m.args);
  baselines.set(key, r);
  console.log(`BASELINE ${key}: exit ${r.status}, ${r.summary}${r.fails.length ? ` RED: ${r.fails.join(' | ')}` : ''}`);
}
let asPredicted = 0, notAsPredicted = 0;
for (const m of todo) {
  const key = `${m.test} ${(m.args || []).join(' ')}`;
  const base = baselines.get(key);
  const s = sandbox(`m-${m.id}`);
  const f = path.join(s, m.file);
  const text = fs.readFileSync(f, 'utf8');
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const find = m.find.replace(/\n/g, nl), repl = m.repl.replace(/\n/g, nl);
  const n = count(text, find);
  if (n !== 1) { console.log(`MUTATION ${m.id}: NOT APPLIED (the text occurs ${n} times in ${m.file})`); notAsPredicted++; continue; }
  fs.writeFileSync(f, text.replace(find, repl));
  const after = fs.readFileSync(f, 'utf8');
  const applied = count(after, find) === 0 && (repl === '' || after.includes(repl));
  const proof = repl === '' ? `(line deleted; original text now occurs ${count(after, find)} times)` : `now reads: ${JSON.stringify(repl.split(nl)[0])}`;
  if (!applied) { console.log(`MUTATION ${m.id}: the break did not apply`); notAsPredicted++; continue; }
  const r = run(s, m.test, m.args);
  const newRed = r.fails.filter((x) => !base.fails.includes(x));
  const crashed = !/^# \d+ passed/m.test(r.out);
  const went = crashed ? 'CRASHED' : newRed.length ? 'red' : 'none';
  const ok = base.status === 0 && base.fails.length === 0 && (m.expect === went || (m.expect === 'red' && went === 'CRASHED' && false));
  console.log(`MUTATION ${m.id} (${m.file}) applied, ${proof}; ${r.summary}; ${newRed.length} new red; predicted ${m.expect}, got ${went}${ok ? '' : '  <-- NOT AS PREDICTED'}`);
  for (const x of newRed.slice(0, 8)) console.log(`    red: ${x.split('\n')[0]}`);
  if (crashed) console.log(`    crash tail: ${r.out.trim().split(/\r?\n/).slice(-2).join(' / ')}`);
  if (ok) asPredicted++; else notAsPredicted++;
}
console.log(`# ${asPredicted} as predicted, ${notAsPredicted} not (every baseline must read 0 failed for any of this to mean anything)`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
