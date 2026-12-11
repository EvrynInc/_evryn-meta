#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// QCA2's own mutations, beside the builder's 35: constants, sibling shapes and the hook wrappers the builder's
// runner never breaks. Same method as scripts/sync/test/mutate.mjs: copy the subject's scripts/ into a fresh
// sandbox under SYNC_SCRATCH, break ONE thing, PROVE it applied (original text gone, new text present), run the
// guarding test FROM the sandbox, and compare its red lines with a green baseline of the same test in the same run.
//   SYNC_SCRATCH=<scratch> node qca2-mutate.mjs <subject scripts/ dir> [id ...]
// Nothing outside the sandbox is ever changed. A mutation predicted "none" that comes back with no red is an
// ABSENCE finding: the behaviour is not protected by any test.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SRC = path.resolve(process.argv[2]);
const only = process.argv.slice(3);
const root = process.env.SYNC_SCRATCH;
if (!root) { console.error('REFUSED: set SYNC_SCRATCH'); process.exit(2); }

const M = [
  { id: 'q-fraction-0.3', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CHANGED_FRACTION = 0.1;', repl: 'export const MAX_CHANGED_FRACTION = 0.3;', test: 'ledger.test.mjs', predict: '?' },
  { id: 'q-chars-6', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CHANGED_CHARS = 3;', repl: 'export const MAX_CHANGED_CHARS = 6;', test: 'ledger.test.mjs', predict: 'red' },
  { id: 'q-blank-is-correction', file: 'sync/lib/ledger.mjs', find: '  if (!a || !b) return false;', repl: '', test: 'ledger.test.mjs', predict: 'red' },
  { id: 'q-taken-whole-any-parent', file: 'sync/lib/ledger.mjs', find: 'if (changed.length === 1 && changed[0][1] === nowText)', repl: 'if (parents.some(([, t]) => t === nowText))', test: 'ledger.test.mjs', predict: 'red' },
  { id: 'q-commit-msg-swallows-crash', file: 'sync/draft/githooks/commit-msg.draft', find: '[ "$rc" -eq 0 ] || exit 1', repl: '[ "$rc" -eq 0 ] || [ "$rc" -ne 3 ] || exit 1', test: 'hooks-failsafe.test.mjs', predict: 'red' },
  { id: 'q-commit-msg-missing-passes', file: 'sync/draft/githooks/commit-msg.draft', find: '  echo "  knowing the check was skipped." >&2\n  exit 1', repl: '  echo "  knowing the check was skipped." >&2\n  exit 0', test: 'hooks-failsafe.test.mjs', predict: 'red' },
  { id: 'q-pre-rebase-missing-passes', file: 'sync/draft/githooks/pre-rebase.draft', find: '  echo "  run git rebase --no-verify knowing the check was skipped." >&2\n  exit 1', repl: '  echo "  run git rebase --no-verify knowing the check was skipped." >&2\n  exit 0', test: 'hooks-failsafe.test.mjs', predict: 'red' },
  { id: 'q-watch-stuck-kept-when-current', file: 'sync/watch.mjs', find: '  if (behind === 0) st.stuck = null;\n', repl: '\n', test: 'watch.test.mjs', predict: '?' },
  { id: 'q-watch-staged-blocks-ff', file: 'sync/watch.mjs', find: '    if (ahead > 0) {\n      const staged', repl: '    if (true) {\n      const staged', test: 'watch.test.mjs', predict: 'red' },
  { id: 'q-watch-force-push', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "g(repo, ['push', '--force', '--quiet', 'origin', 'main'])", test: 'watch.test.mjs', predict: 'none' },
];
const todo = only.length ? M.filter((m) => only.includes(m.id)) : M;
const runRoot = fs.mkdtempSync(path.join(root, 'qca2-mutate-'));
console.log(`# qca2-mutate.mjs ${new Date().toISOString()} source ${SRC}; ${todo.length} mutation(s); sandbox root ${runRoot}`);
function sandbox(name) {
  const s = path.join(runRoot, name, 'scripts');
  fs.cpSync(path.join(SRC, 'sync'), path.join(s, 'sync'), { recursive: true });
  for (const f of ['scan-control-chars.js', 'append-entry.mjs']) fs.copyFileSync(path.join(SRC, f), path.join(s, f));
  return s;
}
function run(s, test) {
  const scratch = fs.mkdtempSync(path.join(runRoot, 'scr-'));
  const r = spawnSync(process.execPath, [path.join(s, 'sync', 'test', test)], { encoding: 'utf8', env: { ...process.env, SYNC_SCRATCH: scratch }, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  return { status: r.status, out, summary: (out.match(/^# \d+ passed, \d+ failed/m) || ['(NO SUMMARY: crashed)'])[0], fails: out.split(/\r?\n/).filter((l) => l.startsWith('FAIL ')).map((l) => l.slice(5)) };
}
const baselines = new Map();
for (const t of [...new Set(todo.map((m) => m.test))]) {
  const r = run(sandbox(`baseline-${t}`), t);
  baselines.set(t, r);
  console.log(`BASELINE ${t}: exit ${r.status}, ${r.summary}${r.fails.length ? ` RED: ${r.fails.join(' | ')}` : ''}`);
}
for (const m of todo) {
  const s = sandbox(`m-${m.id}`);
  const f = path.join(s, m.file);
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n');
  const text = raw.replace(/\r\n/g, '\n');
  const n = text.split(m.find).length - 1;
  if (n !== 1) { console.log(`MUTATION ${m.id}: NOT APPLIED (the text occurs ${n} times)`); continue; }
  const out = text.replace(m.find, m.repl);
  fs.writeFileSync(f, crlf ? out.replace(/\n/g, '\r\n') : out);
  const back = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const applied = !back.includes(m.find) && back.includes(m.repl);
  console.log(`MUTATION ${m.id} (${m.file}, ${crlf ? 'CRLF' : 'LF'} copy): applied=${applied}; diff: -${JSON.stringify(m.find.slice(0, 70))} +${JSON.stringify(m.repl.slice(0, 70))}`);
  if (!applied) continue;
  const base = baselines.get(m.test);
  const r = run(s, m.test);
  const red = r.fails.filter((x) => !base.fails.includes(x));
  const got = red.length || !/^# \d+ passed/m.test(r.out) ? 'red' : 'none';
  console.log(`    predicted ${m.predict}; got ${got}: ${r.summary}; ${red.length} new red`);
  for (const x of red) console.log(`    red: ${x.split('\n')[0]}`);
}
console.log('# done');

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
