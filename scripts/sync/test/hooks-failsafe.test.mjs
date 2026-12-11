#!/usr/bin/env node
// Fail-safe tests for the drafted hooks: a missing script REFUSES loudly (naming the path and the
// bypass), an internal error refuses rather than passing, and where each bypass does and does not
// work. Plus worktrees of the team workspace outside Code/ (its hooksPath is absolute).
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/hooks-failsafe.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder, REWORD_ENV } from './helpers.mjs';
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
{ // B4 closed (the Admiral's ruling (a)): with the WHOLE scripts/sync/hooks folder gone, the
  // un-skippable prepare-commit-msg (now inline) blocks nothing; the skippable hooks refuse loudly.
  const away = `${hooksDir}.away`;
  fs.renameSync(hooksDir, away);
  try {
    stage();
    let r = git(d, ['commit', '-m', 'x', '--', 'a.txt']);
    R.t('F4 (B4) with scripts/sync/hooks missing, a commit is refused LOUDLY by pre-commit (skippable)', r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC BARE-COMMIT CHECK'), r.out);
    r = git(d, ['commit', '--no-verify', '-m', 'x', '--', 'a.txt']);
    R.t('F4 (B4) ...and --no-verify now gets through: prepare-commit-msg no longer depends on any other file', r.status === 0, r.out);
    gitOk(d, ['checkout', '-q', '-b', 'b4']); stage(); gitOk(d, ['commit', '-q', '--no-verify', '-m', 'b4', '--', 'a.txt']);
    const pick = gitOk(d, ['rev-parse', 'HEAD']);
    gitOk(d, ['checkout', '-q', 'main']); write(path.join(d, 'm.txt'), 'm\n'); gitOk(d, ['add', 'm.txt']); gitOk(d, ['commit', '-q', '--no-verify', '-m', 'm', '--', 'm.txt']);
    r = git(d, ['merge', '--no-verify', '--no-edit', 'b4']);
    R.t('F4 (B4) ...a merge (git merge --no-verify) goes through', r.status === 0 && !fs.existsSync(path.join(d, '.git', 'MERGE_HEAD')), r.out);
    gitOk(d, ['checkout', '-q', '-b', 'b4b', 'HEAD~1']); write(path.join(d, 'cp.txt'), 'cp\n'); gitOk(d, ['add', 'cp.txt']); gitOk(d, ['commit', '-q', '--no-verify', '-m', 'cp', '--', 'cp.txt']);
    const cp = gitOk(d, ['rev-parse', 'HEAD']);
    gitOk(d, ['checkout', '-q', 'main']);
    r = git(d, ['cherry-pick', cp]);
    R.t('F4 (B4) ...a clean cherry-pick goes through (it runs only prepare-commit-msg)', r.status === 0 && !fs.existsSync(path.join(d, '.git', 'CHERRY_PICK_HEAD')), r.out);
    gitOk(d, ['checkout', '-q', 'b4b']);
    r = git(d, ['rebase', '--no-verify', 'main']);
    R.t('F4 (B4) ...a rebase of an unpushed lane completes, nothing left in progress', r.status === 0 && !fs.existsSync(path.join(d, '.git', 'rebase-merge')), r.out);
    write(path.join(d, 'cp.txt'), 'cp 2\n'); gitOk(d, ['commit', '-q', '--no-verify', '-m', 'cp2', '--', 'cp.txt']);
    // A reword step runs pre-commit too (rebase --no-verify skips only pre-rebase), so with the
    // scripts gone the SKIPPABLE pre-commit stops it, loudly. The un-skippable prepare-commit-msg
    // must not be what refuses: amending past pre-commit with --no-verify concludes the step.
    r = git(d, ['rebase', '-i', '--no-verify', 'HEAD~2'], { env: REWORD_ENV });
    R.t('F4 (Q1) ...a rebase -i REWORD step is stopped by the SKIPPABLE pre-commit (loud, names the missing check), not by prepare-commit-msg',
      r.status !== 0 && r.out.includes('CANNOT FIND THE SYNC BARE-COMMIT CHECK') && !/Make a new commit/.test(r.out) && fs.existsSync(path.join(d, '.git', 'rebase-merge')), r.out);
    r = git(d, ['commit', '--amend', '--no-edit', '--no-verify'], { env: REWORD_ENV });
    const r2 = git(d, ['rebase', '--continue'], { env: REWORD_ENV });
    R.t('F4 (Q1) ...and its amend (prepare-commit-msg sees "commit HEAD", no --no-verify can skip it) passes on the rebase state alone; the rebase completes',
      r.status === 0 && r2.status === 0 && !fs.existsSync(path.join(d, '.git', 'rebase-merge')) && !/Make a new commit/.test(r.out), r.out + r2.out);
    if (fs.existsSync(path.join(d, '.git', 'rebase-merge'))) git(d, ['rebase', '--abort']);
    gitOk(d, ['checkout', '-q', 'main']);
    stage();
    r = git(d, ['commit', '--no-verify', '--amend', '--no-edit', '--', 'a.txt']);
    R.t('F4 (B4) ...and the inline amend check still refuses --amend --no-edit, even with --no-verify', r.status !== 0 && /Make a new commit/.test(r.out), r.out);
  } finally { fs.renameSync(away, hooksDir); }
}
{ // an internal error in the ledger check (a broken library) refuses rather than passing
  const lib = path.join(code, '_evryn-meta', 'scripts', 'sync', 'lib', 'ledger.mjs');
  const saved = fs.readFileSync(lib, 'utf8');
  fs.writeFileSync(lib, saved + '\nthis is not javascript (\n');
  stage();
  const r = git(d, ['commit', '-m', 'x', '--', 'a.txt']);
  fs.writeFileSync(lib, saved);
  R.t('F5 a broken ledger library (syntax error, before the check can even start) refuses the commit, never a silent pass', r.status !== 0, r.out);
  R.t('F5 (C6) ...and the seat is told it CRASHED and given the bypass, not just a stack trace', /ledger check CRASHED/.test(r.out) && /git commit --no-verify/.test(r.out), r.out);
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
