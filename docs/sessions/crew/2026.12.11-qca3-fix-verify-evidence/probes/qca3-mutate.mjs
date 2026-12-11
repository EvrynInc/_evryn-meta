#!/usr/bin/env node
// QCA3's mutation runner: my own breaks, beyond the builder's 46, each aimed at the SHAPE of a fix
// (a sibling path, an alias, a new caller) rather than only its own line.
//   SYNC_SCRATCH=<scratch> node qca3-mutate.mjs <source scripts folder> [--crlf] [id ...]
// For every mutation: copy <source>/scripts (sync/, the scanner, append-entry.mjs) into a fresh
// sandbox; break one place (or a few, "pairs"); PROVE it applied (the original text is gone, the
// new text is present); run each named check FROM THE SANDBOX, after a baseline of that same check
// on an unmutated sandbox in the same run. A check is either one of the builder's suites, or one
// of my probes run against the sandbox. "predict" says what I expected before running: 'red'
// (with the rows expected to turn red) or 'green' (an absence I expect the check NOT to see).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PROBES = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const SRC = path.resolve(args[0] || '');
const asCRLF = args.includes('--crlf');
const pick = args.slice(1).filter((a) => !a.startsWith('--'));
const S = process.env.SYNC_SCRATCH;
if (!S || !fs.existsSync(path.join(SRC, 'sync', 'watch.mjs'))) { console.error('usage: SYNC_SCRATCH=<dir> qca3-mutate.mjs <scripts folder> [--crlf] [id ...]'); process.exit(2); }
const root = fs.mkdtempSync(path.join(S, 'qca3-mutate-'));

// check kinds: suite (the builder's test file, run from the sandbox) or probe (mine, given a path in the sandbox)
const suite = (file, a = []) => ({ key: `suite ${file} ${a.join(' ')}`.trim(), run: (sb) => [path.join(sb, 'sync', 'test', file), ...a] });
const q1probe = () => ({ key: 'probe qca3-q1-probe', run: (sb) => [path.join(PROBES, 'qca3-q1-probe.mjs'), path.join(sb, 'sync', 'draft', 'githooks', 'prepare-commit-msg.draft')] });
const wprobe = (only, extra = []) => ({ key: `probe qca3-watch-probe --only ${only} ${extra.join(' ')}`.trim(), run: (sb) => [path.join(PROBES, 'qca3-watch-probe.mjs'), path.join(sb, 'sync'), '--only', only, ...extra] });
const pathcheck = () => ({ key: 'probe qca3-probe-path-check', run: (sb) => [path.join(PROBES, 'qca3-probe-path-check.mjs'), path.join(sb, 'sync', 'test', 'session-death-probe.md')] });

const PCM = 'sync/draft/githooks/prepare-commit-msg.draft';
const GITDIR_BLOCK = '    if [ -f "$gd" ]; then\n      line=""\n      IFS= read -r line < "$gd" || true\n      case "$line" in\n        gitdir:\\ *) gd=${line#gitdir: } ;;\n      esac\n    fi\n';
const M = [
  // ---- Q1 ----
  { id: 'Q1-gitdir-branch-removed', item: 'Q1', file: PCM, find: GITDIR_BLOCK, repl: '',
    checks: [[suite('hooks.test.mjs', ['--only', 'evryn-backend']), 'green'], [q1probe(), 'red', [/P2c/]]] },
  { id: 'Q1-GIT_DIR-ignored', item: 'Q1', file: PCM, find: '    gd=${GIT_DIR:-.git}\n', repl: '    gd=.git\n',
    checks: [[suite('hooks.test.mjs', ['--only', 'evryn-backend']), 'green']] },
  { id: 'Q1-both-folder-finders-removed', item: 'Q1', file: PCM, pairs: [['    gd=${GIT_DIR:-.git}\n', '    gd=.git\n'], [GITDIR_BLOCK, '']],
    checks: [[suite('hooks.test.mjs', ['--only', 'evryn-backend']), 'red', [/worktree: Q1 a rebase -i reword completes in a linked worktree/]]] },
  { id: 'Q1-rebase-apply-dropped', item: 'Q1', file: PCM, find: ' || [ -d "$gd/rebase-apply" ]', repl: '',
    checks: [[suite('hooks.test.mjs', ['--only', 'evryn-backend']), 'green'], [q1probe(), 'red', [/P6/, /P7 \[consequence\]/]]] },
  // ---- Q2 ----
  { id: 'Q2-hook-adapter-drops-MERGE_HEAD', item: 'Q2', file: 'sync/hooks/ledger-check.mjs', find: "parents: ['HEAD', ...otherParents],", repl: "parents: ['HEAD'],",
    checks: [[suite('hooks.test.mjs', ['--only', 'evryn-website']), 'red', [/merge: M4 \(Q2\)/]]] },
  { id: 'Q2-watcher-adapter-first-parent-only', item: 'Q2', file: 'sync/lib/ledger.mjs', find: '  return {\n    cwd,\n    parents,\n', repl: '  return {\n    cwd,\n    parents: parents.slice(0, 1),\n',
    checks: [[suite('watch.test.mjs'), 'red', [/Q3 the watcher's own merge of the other machine's sanctioned standup rewrite/]], [wprobe('W1'), 'red', [/W1/]]] },
  // ---- Q3 ----
  { id: 'Q3-range-newest-commit-only', item: 'Q3', file: 'sync/watch.mjs', find: "firstLedgerViolation(repo, 'origin/main..HEAD')", repl: "firstLedgerViolation(repo, 'HEAD~1..HEAD')",
    checks: [[suite('watch.test.mjs'), 'green'], [wprobe('W3,W5'), 'red', [/W3/]]] },
  { id: 'Q3-watcher-archive-wrong-field', item: 'Q3', file: 'sync/lib/ledger.mjs', find: "if (meta.split(' ')[2] === blobId && file.startsWith(dir)) return file;", repl: "if (meta.split(' ')[1] === blobId && file.startsWith(dir)) return file;",
    checks: [[suite('watch.test.mjs'), 'red', [/Q3 a sanctioned standup rewrite \(archive \+ label\) passes the gate/]]] },
  { id: 'Q3-watcher-archive-anywhere', item: 'Q3', file: 'sync/lib/ledger.mjs', pairs: [["runGit(cwd, ['ls-tree', '-r', '-z', commit, '--', dir]);", "runGit(cwd, ['ls-tree', '-r', '-z', commit]);"], ["if (meta.split(' ')[2] === blobId && file.startsWith(dir)) return file;", "if (meta.split(' ')[2] === blobId) return file;"]],
    checks: [[suite('watch.test.mjs'), 'green'], [wprobe('W7'), 'red', [/W7/]]] },
  { id: 'Q3-watcher-attributes-from-working-tree', item: 'Q3', file: 'sync/lib/ledger.mjs', find: 'ledgersAmong: (paths) => ledgersAmong(cwd, paths, { source: commit }),', repl: 'ledgersAmong: (paths) => ledgersAmong(cwd, paths),',
    checks: [[suite('watch.test.mjs'), 'green'], [wprobe('W6'), 'red', [/W6/]]] },
  // ---- Q4 ----
  { id: 'Q4-pidfile-check-then-write', item: 'Q4', file: 'sync/watch.mjs', find: "      fs.writeFileSync(file, String(process.pid), { flag: 'wx' });", repl: "      if (fs.existsSync(file)) { const e = new Error('exists'); e.code = 'EEXIST'; throw e; }\n      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);\n      fs.writeFileSync(file, String(process.pid));",
    checks: [[suite('watch.test.mjs'), 'green'], [wprobe('W10', ['--race', '8']), 'red', [/W10/]]] },
  // ---- Q5 ----
  { id: 'Q5-combined-short-flag-qf', item: 'Q5', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "g(repo, ['push', '-qf', 'origin', 'main'])",
    checks: [[suite('watch.test.mjs'), 'red', [/Q5 the other machine's raced commit survives/]]] },
  { id: 'Q5-mirror', item: 'Q5', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "g(repo, ['push', '--mirror', '--quiet', 'origin'])",
    checks: [[suite('watch.test.mjs'), 'red', [/Q5 the other machine's raced commit survives/]]] },
  { id: 'Q5-lease-through-a-constant', item: 'Q5', file: 'sync/watch.mjs', pairs: [["g(repo, ['push', '--quiet', 'origin', 'main'])", "g(repo, ['push', PUSH_FLAG, '--quiet', 'origin', 'main'])"], ['export const HOLD_LIMIT_MS = 20 * 1000;', "export const HOLD_LIMIT_MS = 20000; // same value; the anchor must change so the applied-proof can see it\nconst PUSH_FLAG = '--force-with-lease';"]],
    checks: [[suite('watch.test.mjs'), 'green']] },
  { id: 'Q5-push-moved-to-another-helper', item: 'Q5', file: 'sync/watch.mjs', find: "g(repo, ['push', '--quiet', 'origin', 'main'])", repl: "runGit(repo, ['push', '--quiet', 'origin', 'main'])",
    checks: [[suite('watch.test.mjs'), 'red', [/Q5 static/]]] },
  // ---- Q6 ----
  { id: 'Q6-reset-only-when-not-ahead-either', item: 'Q6', file: 'sync/watch.mjs', find: '  if (behind === 0) st.stuck = null;', repl: '  if (behind === 0 && ahead === 0) st.stuck = null;',
    checks: [[suite('watch.test.mjs'), 'green'], [wprobe('W11'), 'red', [/W11/]]] },
  // ---- Q7 ----
  { id: 'Q7-changed-count-max-not-sum', item: 'Q7', file: 'sync/lib/ledger.mjs', find: '  const changed = (a.length - p - s) + (b.length - p - s);', repl: '  const changed = Math.max(a.length - p - s, b.length - p - s);',
    checks: [[suite('ledger.test.mjs'), 'red', [/Q7 a long entry overwritten/]]] },
  { id: 'Q7-fraction-0.14', item: 'Q7', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CHANGED_FRACTION = 0.1;', repl: 'export const MAX_CHANGED_FRACTION = 0.14;',
    checks: [[suite('ledger.test.mjs'), 'green']] },
  { id: 'Q7-fraction-0.04', item: 'Q7', file: 'sync/lib/ledger.mjs', find: 'export const MAX_CHANGED_FRACTION = 0.1;', repl: 'export const MAX_CHANGED_FRACTION = 0.04;',
    checks: [[suite('ledger.test.mjs'), 'red', [/B2 a correction may change 3 characters, or 10% of a long line/]]] },
  // ---- item 8 ----
  { id: 'P8-one-path-left-behind', item: 'probe path', file: 'sync/test/session-death-probe.md', find: '   cat "C:/Users/jbmcg/AppData/Local/Temp/session-death-probe/heartbeat.json"', repl: '   cat "C:/Users/jbmcg/.claude/jobs/5bd1606e/tmp/session-death-probe/heartbeat.json"',
    checks: [[pathcheck(), 'red', [/every one is the ruled path/, /no job-tmp/]]] },
];

const todo = pick.length ? M.filter((m) => pick.includes(m.id)) : M;
console.log(`# qca3-mutate.mjs  ${new Date().toISOString()}  source ${SRC}${asCRLF ? ' (sandboxes rewritten CRLF)' : ''}  ${todo.length} mutation(s)  sandbox root ${root}`);

function sandbox(name) {
  const s = path.join(root, name, 'scripts');
  fs.cpSync(path.join(SRC, 'sync'), path.join(s, 'sync'), { recursive: true });
  for (const f of ['scan-control-chars.js', 'append-entry.mjs']) fs.copyFileSync(path.join(SRC, f), path.join(s, f));
  if (asCRLF) {
    const walk = (p) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) walk(q); else if (/\.(mjs|js|sh|draft|md)$/.test(e.name)) fs.writeFileSync(q, fs.readFileSync(q, 'utf8').replace(/\r?\n/g, '\r\n')); } };
    walk(s);
  }
  return s;
}
function run(check, sb) {
  const sc = fs.mkdtempSync(path.join(root, 'scratch-'));
  const r = spawnSync(process.execPath, check.run(sb), { encoding: 'utf8', env: { ...process.env, SYNC_SCRATCH: sc }, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const summary = (out.match(/^# \d+ passed, \d+ failed$/m) || [null])[0];
  return { status: r.status, out, summary, fails: out.split(/\r?\n/).filter((l) => l.startsWith('FAIL ')).map((l) => l.slice(5)) };
}
const count = (hay, needle) => hay.split(needle).length - 1;

// baselines first: every check, unmutated, in this same run
const baselines = new Map();
for (const m of todo) for (const [check] of m.checks) {
  if (baselines.has(check.key)) continue;
  const r = run(check, sandbox(`baseline-${baselines.size}`));
  baselines.set(check.key, r);
  console.log(`BASELINE ${check.key}: exit ${r.status}, ${r.summary || '(no summary line)'}${r.fails.length ? `; red: ${r.fails.join(' | ')}` : ''}`);
}

let asPredicted = 0, notAsPredicted = 0, invalid = 0;
for (const m of todo) {
  const sb = sandbox(`m-${m.id}`);
  const f = path.join(sb, m.file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let text = raw.replace(/\r\n/g, '\n');
  const pairs = m.pairs || [[m.find, m.repl]];
  let err = null;
  for (const [find, repl] of pairs) {
    const n = count(text, find);
    if (n !== 1) { err = `the text to break occurs ${n} times`; break; }
    text = text.replace(find, () => repl);
  }
  if (err) { console.log(`MUTATION ${m.id}: NOT APPLIED (${err})`); invalid++; continue; }
  fs.writeFileSync(f, crlf ? text.replace(/\n/g, '\r\n') : text);
  const after = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const applied = pairs.every(([find, repl]) => count(after, find) === 0 && (repl === '' || after.includes(repl)));
  const proof = pairs.map(([find, repl]) => `-${JSON.stringify(find.split('\n')[0].trim().slice(0, 70))} +${JSON.stringify(repl.split('\n')[0].trim().slice(0, 70))}`).join(' ; ');
  if (!applied) { console.log(`MUTATION ${m.id}: the break did NOT apply`); invalid++; continue; }
  console.log(`MUTATION ${m.id} [${m.item}] (${m.file}): applied (original gone, new text present): ${proof}`);
  for (const [check, predict, rows = []] of m.checks) {
    const base = baselines.get(check.key);
    const r = run(check, sb);
    const newRed = r.fails.filter((x) => !base.fails.includes(x));
    const crashed = !r.summary;
    const red = newRed.length > 0 || crashed;
    const rowsHit = rows.every((re) => newRed.some((x) => re.test(x)));
    const baseOk = base.status === 0 || base.fails.length > 0; // a probe baseline may carry its own pre-existing FAIL rows
    const ok = predict === 'red' ? (red && rowsHit && !crashed) : (!red);
    if (ok && baseOk) asPredicted++; else notAsPredicted++;
    console.log(`    check ${check.key}: predicted ${predict}; got ${crashed ? `CRASH (exit ${r.status}: ${r.out.trim().split(/\r?\n/).slice(-2).join(' / ')})` : red ? `RED (${newRed.length})` : 'GREEN'}; ${r.summary || ''} vs baseline ${base.summary || '(none)'} -> ${ok ? 'AS PREDICTED' : 'NOT AS PREDICTED'}`);
    for (const x of newRed) console.log(`        red: ${x.split('\n')[0]}`);
  }
}
console.log(`# ${asPredicted} check(s) as predicted, ${notAsPredicted} not, ${invalid} mutation(s) not applied`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
