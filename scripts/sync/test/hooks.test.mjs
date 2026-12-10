#!/usr/bin/env node
// Tests for piece 3, the hooks, as they would run once the drafts land in _evryn-meta/.githooks.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/hooks.test.mjs [--crlf]
// --crlf writes the hooks and their scripts with CRLF endings, which is what a checkout with
// core.autocrlf=true produces when the drafts arrive on main.
//
// In a scratch Code/ shaped like the real one (fixture-code.mjs), in EACH of the five repos:
//   a commit by path passes; a merge conclusion passes; a bare commit, -a and --amend are refused;
//   a ledger rewrite is refused and the same rewrite with the override trailer passes; the
//   control-character scan still fires. Plus pre-rebase (T7's two cases refuse, an unpushed
//   branch is allowed), the F2 corrections, the trailer's refusals, merge commits of ledgers,
//   and worktrees: a sibling worktree in Code/, a nested one, and one OUTSIDE Code/.
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder, appendAboveCanary, CANARY } from './helpers.mjs';
import { buildCode, REPOS, ledgerOf } from './fixture-code.mjs';

const crlf = process.argv.includes('--crlf');
const R = recorder(`hooks.test.mjs: the drafted hooks in a five-repo scratch Code/${crlf ? ' (hooks and scripts written CRLF)' : ''}`);
const base = mkScratch(crlf ? 'hooks-crlf' : 'hooks');
const { code, dirs } = buildCode(base, { crlf });
R.note(`scratch Code/: ${code}`);

const counter = { n: 0 };
function edit(d, file, text) { write(path.join(d, file), text ?? `edit ${++counter.n}\n`); }
const refusedBy = (r, re) => r.status !== 0 && re.test(r.out);

// --only <repo> runs the per-repo flows in that one repo (used by the mutation runner for speed);
// the merge and worktree sections always run.
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt > 0 ? process.argv[onlyAt + 1] : null;
for (const name of REPOS.filter((n) => !only || n === only)) {
  const d = dirs[name];
  const L = ledgerOf(name);
  const hp = gitOk(d, ['config', '--get', 'core.hooksPath']);
  R.note(`--- ${name}  (core.hooksPath = ${hp})`);

  // 1. commit by path passes
  edit(d, 'a.txt'); gitOk(d, ['add', 'a.txt']);
  edit(d, 'other-seat.txt'); gitOk(d, ['add', 'other-seat.txt']); // another seat's staged file
  edit(d, 'a.txt');
  let r = git(d, ['commit', '-m', 'by path', '--', 'a.txt']);
  R.t(`${name}: H1 a commit by path passes`, r.status === 0, r.out);
  R.t(`${name}: H1 another seat's staged file stays staged and out of the commit`,
    gitOk(d, ['diff', '--cached', '--name-only']) === 'other-seat.txt' && gitOk(d, ['show', '--name-only', '--format=', 'HEAD']) === 'a.txt');

  // 2. bare commit, -a, -i, --amend refused
  r = git(d, ['commit', '-m', 'bare']);
  R.t(`${name}: H2 a bare commit is refused`, refusedBy(r, /REFUSED: a bare 'git commit'/), r.out);
  edit(d, 'a.txt');
  r = git(d, ['commit', '-a', '-m', 'all']);
  R.t(`${name}: H3 git commit -a is refused`, refusedBy(r, /REFUSED: 'git commit -a'/), r.out);
  r = git(d, ['commit', '-i', '-m', 'inc', '--', 'a.txt']);
  R.t(`${name}: H3 git commit -i -- <path> is refused`, refusedBy(r, /REFUSED: 'git commit -a'/), r.out);
  r = git(d, ['commit', '--amend', '--no-edit', '--', 'a.txt']);
  R.t(`${name}: H4 git commit --amend --no-edit -- <path> is refused ("make a new commit")`, refusedBy(r, /Make a new commit/), r.out);
  r = git(d, ['commit', '--amend', '--no-edit', '--no-verify', '--', 'a.txt']);
  R.t(`${name}: H4 ...and --no-verify does not get it through`, refusedBy(r, /Make a new commit/), r.out);
  r = git(d, ['commit', '--amend', '-m', 'new msg']);
  R.t(`${name}: H4 git commit --amend -m <msg> (bare) is refused (by the bare-commit check)`, refusedBy(r, /REFUSED/), r.out);
  const before = gitOk(d, ['rev-parse', 'HEAD']);
  r = git(d, ['commit', '--amend', '-m', 'new msg', '--', 'a.txt']);
  R.t(`${name}: H4-gap git commit --amend -m <msg> -- <path> PASSES every hook (the known gap; recorded, not hidden)`,
    r.status === 0 && gitOk(d, ['rev-parse', 'HEAD']) !== before && gitOk(d, ['rev-parse', 'HEAD~1']) === gitOk(d, ['rev-parse', `${before}~1`]), r.out);
  gitOk(d, ['reset', '-q', '--', 'other-seat.txt']);
  fs.rmSync(path.join(d, 'other-seat.txt'));

  // 3. merge conclusion passes (a bare `git commit` is the only way to conclude it)
  gitOk(d, ['checkout', '-q', '-b', 'side']); edit(d, 'c.txt', 'side\n'); gitOk(d, ['add', 'c.txt']); gitOk(d, ['commit', '-q', '-m', 'c side', '--', 'c.txt']);
  gitOk(d, ['checkout', '-q', 'main']); edit(d, 'c.txt', 'main\n'); gitOk(d, ['add', 'c.txt']); gitOk(d, ['commit', '-q', '-m', 'c main', '--', 'c.txt']);
  r = git(d, ['merge', 'side']);
  edit(d, 'c.txt', 'resolved\n'); gitOk(d, ['add', 'c.txt']);
  r = git(d, ['commit', '--no-edit']);
  R.t(`${name}: H5 the commit concluding a conflicted merge passes`, r.status === 0 && gitOk(d, ['rev-list', '--parents', '-n1', 'HEAD']).split(' ').length === 3, r.out);
  gitOk(d, ['branch', '-q', '-D', 'side']);

  // 4. ledger: append passes; rewrite refused; rewrite + trailer passes; F2
  appendAboveCanary(path.join(d, L), '- appended entry');
  r = git(d, ['commit', '-m', 'append', '--', L]);
  R.t(`${name}: H6 an append to the ledger passes`, r.status === 0, r.out);
  const lp = path.join(d, L);
  const cur = fs.readFileSync(lp, 'utf8');
  fs.writeFileSync(lp, cur.replace('- first entry', '- first entry (typo fixed)'));
  r = git(d, ['commit', '-m', 'one correction', '--', L]);
  R.t(`${name}: H7 (F2) one line corrected in place passes`, r.status === 0, r.out);
  const rewrite = `# Ledger (rebuilt by the standup)\n\n- summary\n\n${CANARY}\n`;
  write(lp, rewrite);
  r = git(d, ['commit', '-m', 'rebuild', '--', L]);
  R.t(`${name}: H8 a ledger rewrite is refused`, refusedBy(r, /may only grow/), r.out);
  r = git(d, ['commit', '-m', 'rebuild', '-m', `Ledger-Rewrite: ${L} (some-other-protocol)`, '--', L]);
  R.t(`${name}: H9 the trailer with a protocol not on the allow-list is refused`, refusedBy(r, /not an allowed protocol/), r.out);
  r = git(d, ['commit', '-m', 'rebuild', '-m', `Ledger-Rewrite: not/this/file.md (standup-protocol)`, '--', L]);
  R.t(`${name}: H9 the trailer naming a path that is not a ledger this commit changes is refused`, refusedBy(r, /not a ledger this commit changes/), r.out);
  r = git(d, ['commit', '-m', 'rebuild', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`, '--', L]);
  R.t(`${name}: H10 the same rewrite with the override trailer passes, and names the override`,
    r.status === 0 && /override allowed for .* \(standup-protocol\)/.test(r.out) && /Ledger-Rewrite: /.test(gitOk(d, ['log', '-1', '--format=%B'])), r.out);
  // deletion of an entry refused; a 4-line change refused
  const t = fs.readFileSync(lp, 'utf8');
  write(lp, t.replace('- summary\n', '').replace('- summary\r\n', ''));
  r = git(d, ['commit', '-m', 'drop entry', '--', L]);
  R.t(`${name}: H11 deleting an entry is refused`, refusedBy(r, /deleted/), r.out);
  // After H10 the ledger is 4 lines above the canary; change all 4 in place.
  write(lp, `# Ledger, edited\nnot blank\n- summary, edited\nalso not blank\n${CANARY}\n`);
  r = git(d, ['commit', '-m', 'four', '--', L]);
  R.t(`${name}: H11 changing 4 lines in place is refused (at most 3)`, refusedBy(r, /may only grow/), r.out);
  gitOk(d, ['checkout', '--', L]);

  // 5. pre-rebase: T7's two cases refuse; an unpushed branch may rebase
  gitOk(d, ['checkout', '-q', '-b', 'pushed']); edit(d, 'p.txt'); gitOk(d, ['add', 'p.txt']); gitOk(d, ['commit', '-q', '-m', 'p', '--', 'p.txt']);
  gitOk(d, ['push', '-q', 'origin', 'pushed']);
  gitOk(d, ['checkout', '-q', 'main']); edit(d, 'm.txt'); gitOk(d, ['add', 'm.txt']); gitOk(d, ['commit', '-q', '-m', 'm', '--', 'm.txt']);
  gitOk(d, ['checkout', '-q', 'pushed']);
  r = git(d, ['rebase', 'main']);
  R.t(`${name}: H12 (T7) rebasing a pushed branch is refused, nothing left in progress`,
    refusedBy(r, /already pushed/) && !fs.existsSync(path.join(d, '.git', 'rebase-merge')), r.out);
  gitOk(d, ['checkout', '-q', 'main']);
  gitOk(d, ['push', '-q', 'origin', 'main']);
  // make main behind origin so pull --rebase has something to do
  const other = path.join(base, `other-${name}`);
  if (!fs.existsSync(other)) gitOk(base, ['clone', '-q', path.join(base, 'remotes', `${name}.git`), other]);
  gitOk(other, ['pull', '-q', '--no-rebase']);
  write(path.join(other, 'o.txt'), `o ${counter.n++}\n`); gitOk(other, ['add', 'o.txt']); gitOk(other, ['commit', '-q', '-m', 'o', '--', 'o.txt']); gitOk(other, ['push', '-q', 'origin', 'main']);
  edit(d, 'local.txt'); gitOk(d, ['add', 'local.txt']); gitOk(d, ['commit', '-q', '-m', 'local', '--', 'local.txt']);
  const headBefore = gitOk(d, ['rev-parse', 'HEAD']);
  r = git(d, ['pull', '--rebase', 'origin', 'main']);
  R.t(`${name}: H12 (T7) git pull --rebase on main is refused, nothing left in progress, HEAD unchanged`,
    refusedBy(r, /branch being rebased is main/) && !fs.existsSync(path.join(d, '.git', 'rebase-merge')) && gitOk(d, ['rev-parse', 'HEAD']) === headBefore, r.out);
  gitOk(d, ['pull', '-q', '--no-rebase', 'origin', 'main']); // the sanctioned way: a merge
  gitOk(d, ['checkout', '-q', '-b', 'unpushed', 'HEAD~1']); edit(d, 'u.txt'); gitOk(d, ['add', 'u.txt']); gitOk(d, ['commit', '-q', '-m', 'u', '--', 'u.txt']);
  r = git(d, ['rebase', 'main']);
  R.t(`${name}: H13 rebasing an unpushed branch is allowed (and the rebase completes with the hooks on)`,
    r.status === 0 && gitOk(d, ['merge-base', '--is-ancestor', 'main', 'unpushed']) === '', r.out);
  gitOk(d, ['checkout', '-q', 'main']);

  // 6. the control-character scan still fires, first
  const bad = path.join(d, 'bad.md');
  fs.writeFileSync(bad, `bad${String.fromCharCode(0)}byte\n`);
  gitOk(d, ['add', 'bad.md']);
  r = git(d, ['commit', '-m', 'nul', '--', 'bad.md']);
  R.t(`${name}: H14 the control-character scan still fires (a NUL byte blocks the commit)`, refusedBy(r, /BLOCKED -- stray control character/), r.out);
  gitOk(d, ['rm', '-q', '--cached', 'bad.md']); fs.rmSync(bad);
  edit(d, 'a.txt'); r = git(d, ['commit', '-m', 'clean again', '--', 'a.txt']);
  R.t(`${name}: H14 ...and once the byte is gone, a commit by path passes again`, r.status === 0, r.out);
}

// ---- merge commits of ledgers (the watcher's merges run commit-msg) ----
{
  const d = dirs['evryn-team-workspace'];
  const L = ledgerOf('evryn-team-workspace');
  const fwd = (p) => p.replace(/\\/g, '/');
  gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(path.join(code, '_evryn-meta', 'scripts', 'sync', 'appendonly-driver.mjs'))} %O %A %B`]);
  // (a) a standup rewrite made on the other side arrives by merge, with an unrelated local commit
  gitOk(d, ['checkout', '-q', '-b', 'standup']);
  write(path.join(d, L), `# Standup rebuild\n- new summary A\n- new summary B\n${CANARY}\n`);
  gitOk(d, ['commit', '-q', '-m', 'standup', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`, '--', L]);
  gitOk(d, ['checkout', '-q', 'main']); edit(d, 'unrelated.txt'); gitOk(d, ['add', 'unrelated.txt']); gitOk(d, ['commit', '-q', '-m', 'u', '--', 'unrelated.txt']);
  let r = git(d, ['merge', '--no-edit', 'standup']);
  R.t('merge: M1 a merge bringing in the other side\'s sanctioned rewrite passes commit-msg (taken whole from one parent)', r.status === 0 && !fs.existsSync(path.join(d, '.git', 'MERGE_HEAD')), r.out);
  // (b) both sides append; the driver unions; the merge commit passes
  gitOk(d, ['checkout', '-q', '-b', 'b2']); appendAboveCanary(path.join(d, L), '- from b2'); gitOk(d, ['commit', '-q', '-m', 'b2', '--', L]);
  gitOk(d, ['checkout', '-q', 'main']); appendAboveCanary(path.join(d, L), '- from main'); gitOk(d, ['commit', '-q', '-m', 'main', '--', L]);
  r = git(d, ['merge', '--no-edit', 'b2']);
  const merged = fs.readFileSync(path.join(d, L), 'utf8');
  R.t('merge: M2 both sides append, the driver unions, the merge commit passes commit-msg', r.status === 0 && merged.includes('- from b2') && merged.includes('- from main'), r.out);
  // (c) without the driver, a hand resolution that drops the other side's entry is refused
  gitOk(d, ['config', '--unset', 'merge.appendonly.driver']);
  gitOk(d, ['checkout', '-q', '-b', 'b3']); appendAboveCanary(path.join(d, L), '- from b3'); gitOk(d, ['commit', '-q', '-m', 'b3', '--', L]);
  gitOk(d, ['checkout', '-q', 'main']); appendAboveCanary(path.join(d, L), '- from main again'); gitOk(d, ['commit', '-q', '-m', 'main2', '--', L]);
  r = git(d, ['merge', '--no-edit', 'b3']);
  gitOk(d, ['checkout', '--ours', '--', L]); gitOk(d, ['add', L]);
  r = git(d, ['commit', '--no-edit']);
  R.t('merge: M3 a hand resolution that drops the other side\'s entry is refused, naming the missing entry', refusedBy(r, /may only grow/) && /added is missing from the merge result: "- from b3"/.test(r.out), r.out);
  git(d, ['merge', '--abort']);
}

// ---- worktrees ----
{
  const meta = dirs['_evryn-meta'];
  const tryCommit = (wt, label) => {
    write(path.join(wt, 'wt.txt'), `wt ${counter.n++}\n`); gitOk(wt, ['add', 'wt.txt']);
    const bare = git(wt, ['commit', '-m', `bare in ${label}`]);
    return bare;
  };
  const sib = path.join(code, '_evryn-meta-wt');
  gitOk(meta, ['worktree', 'add', '-q', '-b', 'wt-sib', sib]);
  let r = tryCommit(sib, 'sibling worktree');
  R.t('worktree: W1 a sibling worktree in Code/ runs the hooks (a bare commit is refused)', refusedBy(r, /REFUSED/), r.out);
  const nested = path.join(meta, '.claude', 'worktrees', 'x');
  gitOk(meta, ['worktree', 'add', '-q', '-b', 'wt-nested', nested]);
  r = tryCommit(nested, 'nested worktree');
  R.note(`W2 nested worktree (_evryn-meta/.claude/worktrees/x, relative hooksPath): bare commit exit ${r.status}; output: ${r.out.trim().split('\n')[0] || '(none)'}`);
  R.t('worktree: W2 a worktree NESTED inside _evryn-meta (relative hooksPath) runs NO hook — CONFIRMED if the bare commit succeeded', r.status === 0, r.out);
  const outside = path.join(base, 'outside', '_evryn-meta-out');
  fs.mkdirSync(path.dirname(outside), { recursive: true });
  gitOk(meta, ['worktree', 'add', '-q', '-b', 'wt-out', outside]);
  r = tryCommit(outside, 'outside worktree');
  R.note(`W3 worktree OUTSIDE Code/ (${outside}): bare commit exit ${r.status}; output: ${r.out.trim().split('\n')[0] || '(none)'}`);
  // and the control-character scan there:
  const bad = path.join(outside, 'bad.md');
  fs.writeFileSync(bad, `bad${String.fromCharCode(0)}\n`); gitOk(outside, ['add', 'bad.md']);
  const r2 = git(outside, ['commit', '-m', 'nul outside', '--', 'bad.md']);
  R.note(`W3 worktree OUTSIDE Code/: a NUL-byte commit by path exit ${r2.status}; output: ${r2.out.trim().split('\n')[0] || '(none)'}`);
  R.t('worktree: W3 the inference "a worktree outside Code/ runs NO hook at all" — CONFIRMED if both commits above succeeded', r.status === 0 && r2.status === 0, `bare=${r.status} nul=${r2.status}`);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
