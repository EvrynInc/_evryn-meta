#!/usr/bin/env node
// Fail-safe tests for the drafted hooks: a missing script REFUSES loudly (naming the path and the
// bypass), an internal error refuses rather than passing, and where each bypass does and does not
// work. Plus worktrees of the team workspace outside Code/ (its hooksPath is absolute).
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/hooks-failsafe.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder } from './helpers.mjs';
import { buildCode } from './fixture-code.mjs';

const R = recorder('hooks-failsafe.test.mjs: missing scripts, internal errors, bypasses');
const base = mkScratch('failsafe');
const { code, dirs } = buildCode(base);
const hooksDir = path.join(code, '_evryn-meta', 'scripts', 'sync', 'hooks');
const d = dirs['evryn-backend'];
let n = 0;
const stage = () => { write(path.join(d, 'a.txt'), `a ${++n}\n`); gitOk(d, ['add', 'a.txt']); };
function without(file, fn) {
  const p = path.join(hooksDir, file), saved = fs.readFileSync(p);
  fs.renameSync(p, `${p}.away`);
  try { fn(p); } finally { fs.renameSync(`${p}.away`, p); void saved; }
}

without('refuse-bare-commit.sh', (p) => {
  stage();
  let r = git(d, ['commit', '-m', 'x', '--', 'a.txt']);
  R.t('F1 pre-commit with its sync script missing REFUSES, naming the path and --no-verify', r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC BARE-COMMIT CHECK') && r.out.includes(path.basename(p)) && /--no-verify/.test(r.out), r.out);
  r = git(d, ['commit', '--no-verify', '-m', 'x', '--', 'a.txt']);
  R.t('F1 ...and git commit --no-verify gets past it (the named bypass works)', r.status === 0, r.out);
});
without('ledger-check.mjs', (p) => {
  stage();
  let r = git(d, ['commit', '-m', 'x', '--', 'a.txt']);
  R.t('F2 commit-msg with its script missing REFUSES, naming the path and --no-verify', r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC LEDGER CHECK') && r.out.includes(path.basename(p)), r.out);
  r = git(d, ['commit', '--no-verify', '-m', 'x', '--', 'a.txt']);
  R.t('F2 ...and --no-verify gets past it', r.status === 0, r.out);
});
without('pre-rebase.sh', () => {
  gitOk(d, ['checkout', '-q', '-b', 'lane']); stage(); gitOk(d, ['commit', '-q', '-m', 'l', '--', 'a.txt']);
  gitOk(d, ['checkout', '-q', 'main']); write(path.join(d, 'b.txt'), 'b\n'); gitOk(d, ['add', 'b.txt']); gitOk(d, ['commit', '-q', '-m', 'b', '--', 'b.txt']);
  gitOk(d, ['checkout', '-q', 'lane']);
  let r = git(d, ['rebase', 'main']);
  R.t('F3 pre-rebase with its script missing REFUSES (even an unpushed branch), naming git rebase --no-verify', r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC PRE-REBASE CHECK') && /rebase --no-verify/.test(r.out), r.out);
  r = git(d, ['rebase', '--no-verify', 'main']);
  R.t('F3 ...and git rebase --no-verify gets past it', r.status === 0, r.out);
  gitOk(d, ['checkout', '-q', 'main']);
});
without('refuse-amend.sh', () => {
  stage();
  let r = git(d, ['commit', '-m', 'x', '--', 'a.txt']);
  R.t('F4 prepare-commit-msg with its script missing REFUSES every commit', r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC AMEND CHECK'), r.out);
  r = git(d, ['commit', '--no-verify', '-m', 'x', '--', 'a.txt']);
  R.t('F4 ...and --no-verify does NOT get past it (the hazard: a missing script blocks every commit in every repo)', r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC AMEND CHECK'), r.out);
  r = git(d, ['-c', `core.hooksPath=${path.join(base, 'no-hooks-here')}`, 'commit', '-m', 'x', '--', 'a.txt']);
  R.t('F4 the only way past it is to point core.hooksPath away for that one command (which also skips the control-character scan)', r.status === 0, r.out);
});
{ // an internal error in the ledger check (a broken library) refuses rather than passing
  const lib = path.join(code, '_evryn-meta', 'scripts', 'sync', 'lib', 'ledger.mjs');
  const saved = fs.readFileSync(lib, 'utf8');
  fs.writeFileSync(lib, saved + '\nthis is not javascript (\n');
  stage();
  const r = git(d, ['commit', '-m', 'x', '--', 'a.txt']);
  fs.writeFileSync(lib, saved);
  R.t('F5 a broken ledger library (syntax error, before the check can even start) refuses the commit, never a silent pass', r.status !== 0, r.out);
  R.note(`F5 what the seat sees: ${r.out.trim().split('\n').filter((l) => /SyntaxError|Error/.test(l))[0] || r.out.trim().split('\n').pop()}`);
}
{ // the team workspace's hooksPath is ABSOLUTE, so its worktrees run the hooks wherever they are
  const team = dirs['evryn-team-workspace'];
  const out = path.join(base, 'elsewhere', 'team-wt');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  gitOk(team, ['worktree', 'add', '-q', '-b', 'tw', out]);
  write(path.join(out, 'x.txt'), 'x\n'); gitOk(out, ['add', 'x.txt']);
  const r = git(out, ['commit', '-m', 'bare']);
  R.t('W4 a worktree of evryn-team-workspace OUTSIDE Code/ runs the hooks (absolute hooksPath): a bare commit is refused', r.status !== 0 && /REFUSED/.test(r.out), r.out);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
