#!/usr/bin/env node
// Times the drafted hooks on commits at the REAL repos' sizes, without committing in a real repo:
// each of the five real repos is cloned (read-only to the source; --no-hardlinks) into a scratch
// Code/, the drafted hooks and their scripts are placed in the scratch _evryn-meta, and commits by
// path are timed under five hook sets:
//   none          no hooks at all (the floor: git commit itself)
//   current       today's .githooks/pre-commit (the control-character scan) only
//   draft-pc      the drafted pre-commit (scan, then the bare-commit check)
//   +pcm          draft pre-commit + prepare-commit-msg (amend check)
//   all-four      draft pre-commit + prepare-commit-msg + commit-msg (ledger check) + pre-rebase
// Plus, in evryn-team-workspace with the drafted .gitattributes, a LEDGER commit (an append to the
// real current-state.md copy) under all-four, which is where commit-msg does real work.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/hooks-timing.mjs [runs per cell, default 5]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { mkScratch, gitOk, write, SYNC_DIR, SCRIPTS_DIR, CANARY } from './helpers.mjs';

const RUNS = Number(process.argv[2] || 5);
const REAL = path.resolve(SCRIPTS_DIR, '..', '..');
const REPOS = ['_evryn-meta', 'evryn-team-workspace', 'evryn-backend', 'evryn-team-runtime', 'evryn-website'];
const base = mkScratch('timing');
const code = path.join(base, 'Code');
fs.mkdirSync(code);
console.log(`# hooks-timing.mjs  ${new Date().toISOString()}  ${RUNS} runs per cell, median reported (ms)`);
for (const r of REPOS) {
  gitOk(code, ['clone', '-q', '--no-hardlinks', path.join(REAL, r), r]);
  gitOk(path.join(code, r), ['config', 'core.autocrlf', 'true']);
  console.log(`  cloned ${r}: ${gitOk(path.join(code, r), ['ls-files']).split('\n').length} tracked files`);
}
const meta = path.join(code, '_evryn-meta');
for (const sub of ['hooks', 'lib']) {
  for (const f of fs.readdirSync(path.join(SYNC_DIR, sub))) write(path.join(meta, 'scripts', 'sync', sub, f), fs.readFileSync(path.join(SYNC_DIR, sub, f), 'utf8'));
}
write(path.join(code, 'evryn-team-workspace', '.gitattributes'), fs.readFileSync(path.join(SYNC_DIR, 'draft', 'evryn-team-workspace.gitattributes.draft'), 'utf8'));

const sets = {};
const mk = (name, hooks) => {
  const d = path.join(base, `hk-${name}`); fs.mkdirSync(d);
  for (const [hook, src] of Object.entries(hooks)) write(path.join(d, hook), fs.readFileSync(src, 'utf8'));
  sets[name] = d;
};
const D = (f) => path.join(SYNC_DIR, 'draft', 'githooks', f);
mk('none', {});
mk('current', { 'pre-commit': path.join(REAL, '_evryn-meta', '.githooks', 'pre-commit') });
mk('draft-pc', { 'pre-commit': D('pre-commit.draft') });
mk('+pcm', { 'pre-commit': D('pre-commit.draft'), 'prepare-commit-msg': D('prepare-commit-msg.draft') });
mk('all-four', { 'pre-commit': D('pre-commit.draft'), 'prepare-commit-msg': D('prepare-commit-msg.draft'), 'commit-msg': D('commit-msg.draft'), 'pre-rebase': D('pre-rebase.draft') });

let n = 0;
function timeCommit(repo, hooks, file, mutate) {
  mutate(path.join(repo, file));
  gitOk(repo, ['add', file]);
  const t0 = process.hrtime.bigint();
  // SEALED-EXEC: followed 2026-08-11 — the installed git on PATH.
  const r = spawnSync('git', ['-c', `core.hooksPath=${hooks}`, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', `timing ${++n}`, '--', file], { cwd: repo, encoding: 'utf8' });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (r.status !== 0) throw new Error(`commit failed in ${repo} under ${hooks}: ${r.stdout}${r.stderr}`);
  return ms;
}
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

const header = ['repo', ...Object.keys(sets)];
console.log(`\n| ${header.join(' | ')} |\n|${header.map(() => '---').join('|')}|`);
const table = {};
for (const r of REPOS) {
  const repo = path.join(code, r);
  const row = [];
  for (const [name, dir] of Object.entries(sets)) {
    const xs = [];
    for (let k = 0; k < RUNS; k++) xs.push(timeCommit(repo, dir, 'timing-probe.txt', (f) => fs.writeFileSync(f, `t ${n}\n`)));
    row.push(median(xs).toFixed(0));
    table[`${r}/${name}`] = xs;
  }
  console.log(`| ${r} | ${row.join(' | ')} |`);
}
{
  const repo = path.join(code, 'evryn-team-workspace');
  const L = 'shared/current-state/current-state.md';
  const xs = [];
  for (let k = 0; k < RUNS; k++) {
    xs.push(timeCommit(repo, sets['all-four'], L, (f) => {
      const t = fs.readFileSync(f, 'utf8'); const at = t.lastIndexOf(CANARY); const nl = t.includes('\r\n') ? '\r\n' : '\n';
      fs.writeFileSync(f, t.slice(0, at) + `- timing entry ${n}${nl}` + t.slice(at));
    }));
  }
  const size = fs.statSync(path.join(repo, L)).size;
  console.log(`\nLedger commit (append to the real current-state.md copy, ${size} bytes) under all-four, evryn-team-workspace: median ${median(xs).toFixed(0)} ms (runs: ${xs.map((x) => x.toFixed(0)).join(', ')})`);
}
console.log('\nAll runs (ms):');
for (const [k, xs] of Object.entries(table)) console.log(`  ${k}: ${xs.map((x) => x.toFixed(0)).join(', ')}`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
