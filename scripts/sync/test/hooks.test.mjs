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
import { mkScratch, git, gitOk, write, recorder, appendAboveCanary, CANARY, REWORD_ENV } from './helpers.mjs';
import { buildCode, REPOS, ledgerOf, ARCHIVE_DIR, TEST_LEDGER } from './fixture-code.mjs';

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
// Each repo's flow runs inside a try: a step that fails part-way (as a mutation makes it do) is
// recorded as a FAIL and the run goes on, rather than crashing and hiding every later check.
function flow(name) {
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
  const TRAILER = `Ledger-Rewrite: ${L} (standup-protocol)`;
  const headCopy = git(d, ['show', `HEAD:${L}`]).stdout;             // what the rewrite replaces
  const olderCopy = git(d, ['show', `HEAD~2:${L}`]).stdout;          // an OLDER version of it
  const A = (f) => path.join(d, ARCHIVE_DIR, f);
  write(lp, rewrite);
  r = git(d, ['commit', '-m', 'rebuild', '--', L]);
  R.t(`${name}: H8 a ledger rewrite is refused`, refusedBy(r, /may only grow/), r.out);
  R.t(`${name}: H8 (B3 i) the refusal prints NO ready-to-paste trailer, and says how to restore`, !/Ledger-Rewrite:/.test(r.out) && /git checkout -- <path>/.test(r.out), r.out);
  r = git(d, ['commit', '-m', 'rebuild', '-m', `Ledger-Rewrite: ${L} (some-other-protocol)`, '--', L]);
  R.t(`${name}: H9 a trailer naming an unknown protocol is refused`, refusedBy(r, /not a protocol that may rewrite a ledger/), r.out);
  r = git(d, ['commit', '-m', 'rebuild', '-m', `Ledger-Rewrite: not/this/file.md (standup-protocol)`, '--', L]);
  R.t(`${name}: H9 a trailer naming a path the protocol may not rewrite is refused`, refusedBy(r, /may not rewrite not\/this\/file\.md/), r.out);
  // the archive rule (the Admiral's ruling (c), as amended): the evidence is in the tree
  r = git(d, ['commit', '-m', 'rebuild', '-m', TRAILER, '--', L]);
  R.t(`${name}: H10 (c3) the trailer WITHOUT the archive copy is refused`, refusedBy(r, /no archive copy of what it replaces/), r.out);
  write(A('older.md'), olderCopy); gitOk(d, ['add', path.join(ARCHIVE_DIR, 'older.md')]);
  r = git(d, ['commit', '-m', 'rebuild', '-m', TRAILER, '--', L, path.join(ARCHIVE_DIR, 'older.md')]);
  R.t(`${name}: H10 (c1) an archive equal to an OLDER version, with the trailer, is refused`, refusedBy(r, /no archive copy of what it replaces/), r.out);
  gitOk(d, ['rm', '-q', '--cached', path.join(ARCHIVE_DIR, 'older.md')]); fs.rmSync(A('older.md'));
  write(path.join(d, 'shared', 'current-state', 'old-copy.md'), headCopy); gitOk(d, ['add', 'shared/current-state/old-copy.md']);
  r = git(d, ['commit', '-m', 'rebuild', '-m', TRAILER, '--', L, 'shared/current-state/old-copy.md']);
  R.t(`${name}: H10 (c2) a byte-equal copy OUTSIDE ${ARCHIVE_DIR}, with the trailer, is refused`, refusedBy(r, /no archive copy of what it replaces/), r.out);
  gitOk(d, ['rm', '-q', '--cached', 'shared/current-state/old-copy.md']); fs.rmSync(path.join(d, 'shared', 'current-state', 'old-copy.md'));
  write(A('2026.12.10T09.00-08.00.md'), headCopy); gitOk(d, ['add', path.join(ARCHIVE_DIR, '2026.12.10T09.00-08.00.md')]);
  r = git(d, ['commit', '-m', 'rebuild', '--', L, path.join(ARCHIVE_DIR, '2026.12.10T09.00-08.00.md')]);
  R.t(`${name}: H10 (c4) the archive copy WITHOUT the trailer is refused`, refusedBy(r, /may only grow/), r.out);
  r = git(d, ['commit', '-m', 'standup', '-m', TRAILER, '--', L, path.join(ARCHIVE_DIR, '2026.12.10T09.00-08.00.md')]);
  R.t(`${name}: H10 (c5) archive + rebuild + trailer in ONE commit passes, naming the archive copy`,
    r.status === 0 && /standup-protocol rewrite of shared\/current-state\/current-state\.md allowed: its archive copy is shared\/current-state\/archive\/2026\.12\.10T09\.00-08\.00\.md/.test(r.out), r.out);
  // the real standup order: archive committed first, rebuild in a later commit
  const head2 = git(d, ['show', `HEAD:${L}`]).stdout;
  write(A('2026.12.11T09.00-08.00.md'), head2); gitOk(d, ['add', path.join(ARCHIVE_DIR, '2026.12.11T09.00-08.00.md')]);
  r = git(d, ['commit', '-m', 'archive', '--', path.join(ARCHIVE_DIR, '2026.12.11T09.00-08.00.md')]);
  write(lp, `# Ledger (rebuilt again)\n\n- a new summary\n\n${CANARY}\n`);
  const r2 = git(d, ['commit', '-m', 'standup', '-m', TRAILER, '--', L]);
  R.t(`${name}: H10 (c5) the real standup order passes: the archive committed first, the rebuild with the trailer later`, r.status === 0 && r2.status === 0, r.out + r2.out);
  // B3 (ii): the protocol is scoped to its path: the same evidence cannot rewrite another ledger
  const tl = path.join(d, TEST_LEDGER);
  const tlHead = git(d, ['show', `HEAD:${TEST_LEDGER}`]).stdout;
  write(A('tl-copy.md'), tlHead); gitOk(d, ['add', path.join(ARCHIVE_DIR, 'tl-copy.md')]);
  write(tl, `# Test ledger (wiped)\n\n${CANARY}\n`);
  r = git(d, ['commit', '-m', 'wipe', '-m', `Ledger-Rewrite: ${TEST_LEDGER} (standup-protocol)`, '--', TEST_LEDGER, path.join(ARCHIVE_DIR, 'tl-copy.md')]);
  R.t(`${name}: H10b (B3 ii) standup-protocol may not rewrite another ledger, even with an archive copy`, refusedBy(r, /standup-protocol may not rewrite test-ledger\.md/), r.out);
  gitOk(d, ['rm', '-q', '--cached', path.join(ARCHIVE_DIR, 'tl-copy.md')]); fs.rmSync(A('tl-copy.md'));
  gitOk(d, ['checkout', '--', TEST_LEDGER]);
  // deletion of an entry refused; a 4-line change refused
  const t = fs.readFileSync(lp, 'utf8');
  write(lp, t.replace('- a new summary\n', '').replace('- a new summary\r\n', ''));
  r = git(d, ['commit', '-m', 'drop entry', '--', L]);
  R.t(`${name}: H11 deleting an entry is refused`, refusedBy(r, /counts as removed|removed or changed/), r.out);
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

  // 5b. Q1 (Adm Soren 12.10-4): a `rebase -i` reword step passes prepare-commit-msg, keyed on the
  // repository's own rebase state; a plain amend and a forged GIT_REFLOG_ACTION are still refused.
  gitOk(d, ['checkout', '-q', '-b', `rw-${name}`]);
  edit(d, 'rw.txt'); gitOk(d, ['add', 'rw.txt']); gitOk(d, ['commit', '-q', '-m', 'rw one', '--', 'rw.txt']);
  edit(d, 'rw.txt'); gitOk(d, ['commit', '-q', '-m', 'rw two', '--', 'rw.txt']);
  const rwBefore = gitOk(d, ['rev-parse', 'HEAD']);
  r = git(d, ['rebase', '-i', 'HEAD~2'], { env: REWORD_ENV });
  R.t(`${name}: Q1 a rebase -i reword of an unpushed lane completes (message reworded, new id, nothing left in progress)`,
    r.status === 0 && !fs.existsSync(path.join(d, '.git', 'rebase-merge')) && gitOk(d, ['log', '-1', '--format=%s']) === 'rw two (reworded)' && gitOk(d, ['rev-parse', 'HEAD']) !== rwBefore, r.out);
  if (fs.existsSync(path.join(d, '.git', 'rebase-merge'))) git(d, ['rebase', '--abort']);
  edit(d, 'rw.txt'); gitOk(d, ['add', 'rw.txt']);
  r = git(d, ['commit', '--amend', '--no-edit', '--', 'rw.txt']);
  R.t(`${name}: Q1 after the reword, a plain git commit --amend --no-edit -- <path> is still refused`, refusedBy(r, /Make a new commit/), r.out);
  r = git(d, ['commit', '--amend', '--no-edit', '--', 'rw.txt'], { env: { GIT_REFLOG_ACTION: 'rebase (reword)' } });
  R.t(`${name}: Q1 an amend with GIT_REFLOG_ACTION="rebase (reword)" set and NO rebase in progress is still refused`, refusedBy(r, /Make a new commit/), r.out);
  // not gitOk: under a mutation that lets the amends through there is nothing left to commit, and a
  // throw here would end the flow before later checks (C4) that the same mutation must turn red
  git(d, ['commit', '-q', '-m', 'rw three', '--', 'rw.txt']);
  gitOk(d, ['checkout', '-q', 'main']);

  // 5c. F5 (QCA3; Adm Soren 12.11-1 and 12.11-2): the amend pass needs a rebase git itself can
  // continue (rebase-merge/ holding head-name and onto). rebase-apply/ (git am) never opens it,
  // and neither does a bare, stale rebase-merge/ folder. Each amend here is the bare form:
  // pre-commit's bare-commit check exempts a commit while either folder exists, so the refusal
  // must come from prepare-commit-msg ("Make a new commit").
  const gdir = path.join(d, '.git');
  gitOk(d, ['checkout', '-q', '-b', `am-${name}`]); edit(d, 'am.txt', 'from the patch\n'); gitOk(d, ['add', 'am.txt']); gitOk(d, ['commit', '-q', '-m', 'am patch', '--', 'am.txt']);
  const patch = path.join(base, `am-${name}.patch`);
  fs.writeFileSync(patch, gitOk(d, ['format-patch', '-1', '--stdout', `am-${name}`]) + '\n');
  gitOk(d, ['checkout', '-q', 'main']); edit(d, 'am.txt', 'already on main\n'); gitOk(d, ['add', 'am.txt']); gitOk(d, ['commit', '-q', '-m', 'am.txt on main', '--', 'am.txt']);
  const amTip = gitOk(d, ['rev-parse', 'main']);
  const am = git(d, ['am', patch]); // the patch creates am.txt, which main already has: git am stops on its first patch
  const amStopped = am.status !== 0 && fs.existsSync(path.join(gdir, 'rebase-apply'));
  r = git(d, ['commit', '--amend', '--no-edit']);
  R.t(`${name}: F5 with git am stopped on its first patch on main, git commit --amend --no-edit is refused and main's tip is unchanged`,
    amStopped && refusedBy(r, /Make a new commit/) && gitOk(d, ['rev-parse', 'main']) === amTip, `am exit ${am.status}, rebase-apply ${fs.existsSync(path.join(gdir, 'rebase-apply'))}\n${r.out}`);
  git(d, ['am', '--abort']);
  for (const [label, folder] of [['an empty, stale rebase-apply/', 'rebase-apply'], ['(P10) an empty, stale rebase-merge/', 'rebase-merge']]) {
    fs.mkdirSync(path.join(gdir, folder));
    const tip = gitOk(d, ['rev-parse', 'main']);
    r = git(d, ['commit', '--amend', '--no-edit']);
    R.t(`${name}: F5 with ${label} in the git folder and no rebase in progress, a plain amend on main is refused`,
      gitOk(d, ['branch', '--show-current']) === 'main' && refusedBy(r, /Make a new commit/) && gitOk(d, ['rev-parse', 'main']) === tip, r.out);
    fs.rmSync(path.join(gdir, folder), { recursive: true, force: true });
  }

  // 6. the control-character scan still fires, first
  const bad = path.join(d, 'bad.md');
  fs.writeFileSync(bad, `bad${String.fromCharCode(0)}byte\n`);
  gitOk(d, ['add', 'bad.md']);
  r = git(d, ['commit', '-m', 'nul', '--', 'bad.md']);
  R.t(`${name}: H14 the control-character scan still fires (a NUL byte blocks the commit)`, refusedBy(r, /BLOCKED -- stray control character/), r.out);
  gitOk(d, ['rm', '-q', '--cached', 'bad.md']); fs.rmSync(bad);
  edit(d, 'a.txt'); r = git(d, ['commit', '-m', 'clean again', '--', 'a.txt']);
  R.t(`${name}: H14 ...and once the byte is gone, a commit by path passes again`, r.status === 0, r.out);

  // 7. Gate 3 additions
  // N1: an UNCOMMITTED edit to .gitattributes cannot switch the ledger check off
  const ga = path.join(d, '.gitattributes'), gaSaved = fs.readFileSync(ga, 'utf8');
  fs.writeFileSync(ga, gaSaved.split(/\r?\n/).filter((l) => !l.startsWith(L.split('/')[0]) && !l.startsWith('shared/current-state')).join('\n'));
  write(lp, `# wiped\n${CANARY}\n`);
  r = git(d, ['commit', '-m', 'wipe', '--', L]);
  R.t(`${name}: N1 with the attribute line deleted locally (never committed), a wipe of the ledger is still refused`, refusedBy(r, /may only grow/), r.out);
  fs.writeFileSync(ga, gaSaved); gitOk(d, ['checkout', '--', L]);
  // N7: a deleted ledger is refused; a rename that also changes content is checked like an edit
  gitOk(d, ['rm', '-q', TEST_LEDGER]);
  r = git(d, ['commit', '-m', 'delete', '--', TEST_LEDGER]);
  R.t(`${name}: N7 deleting a ledger is refused`, refusedBy(r, /the ledger is deleted/), r.out);
  gitOk(d, ['reset', '-q', '--', TEST_LEDGER]); gitOk(d, ['checkout', '--', TEST_LEDGER]);
  gitOk(d, ['mv', TEST_LEDGER, 'renamed-ledger.md']);
  write(path.join(d, 'renamed-ledger.md'), fs.readFileSync(path.join(d, 'renamed-ledger.md'), 'utf8').replace('- an entry', '- a different entry, written over it'));
  gitOk(d, ['add', 'renamed-ledger.md']);
  r = git(d, ['commit', '-m', 'rename and rewrite', '--', TEST_LEDGER, 'renamed-ledger.md']);
  R.t(`${name}: N7 a rename that also overwrites an entry (not 100% similar) is refused like an edit`, refusedBy(r, /may only grow/), r.out);
  if (r.status === 0) git(d, ['reset', '-q', '--hard', 'HEAD~1']); // scratch only: undo a wrongly passed commit so the rest can run
  git(d, ['reset', '-q', '--', TEST_LEDGER, 'renamed-ledger.md']); fs.rmSync(path.join(d, 'renamed-ledger.md'), { force: true }); git(d, ['checkout', '--', TEST_LEDGER]);
  // C4: `-C @` is HEAD by another name
  edit(d, 'a.txt'); gitOk(d, ['add', 'a.txt']);
  r = git(d, ['commit', '-C', '@', '--', 'a.txt']);
  R.t(`${name}: C4 git commit -C @ -- <path> is refused like -C HEAD`, refusedBy(r, /Make a new commit/), r.out);
  gitOk(d, ['commit', '-q', '-m', 'a', '--', 'a.txt']);
  // N6: cherry-pick conclusion exempt; with an extra staged file, refused; revert is NOT exempt
  gitOk(d, ['checkout', '-q', '-b', `cp-${name}`]); edit(d, 'k.txt', 'side\n'); gitOk(d, ['add', 'k.txt']); gitOk(d, ['commit', '-q', '-m', 'k side', '--', 'k.txt']);
  const pick = gitOk(d, ['rev-parse', 'HEAD']);
  gitOk(d, ['checkout', '-q', 'main']); edit(d, 'k.txt', 'main\n'); gitOk(d, ['add', 'k.txt']); gitOk(d, ['commit', '-q', '-m', 'k main', '--', 'k.txt']);
  git(d, ['cherry-pick', pick]);
  edit(d, 'k.txt', 'resolved\n'); gitOk(d, ['add', 'k.txt']);
  edit(d, 'stray.txt', 'another seat\n'); gitOk(d, ['add', 'stray.txt']);
  r = git(d, ['commit', '--no-edit']);
  R.t(`${name}: N6 concluding a cherry-pick while another file is staged is refused, naming it`, refusedBy(r, /does not touch: 'stray\.txt'/), r.out);
  gitOk(d, ['reset', '-q', '--', 'stray.txt']);
  r = git(d, ['commit', '--no-edit']);
  R.t(`${name}: N6 concluding a cherry-pick (bare, as git requires) passes`, r.status === 0, r.out);
  fs.rmSync(path.join(d, 'stray.txt'));
  git(d, ['revert', '-n', 'HEAD']);
  r = git(d, ['commit', '-m', 'revert bare']);
  R.t(`${name}: N6 a bare commit after git revert -n is refused (REVERT_HEAD is not exempt)`, refusedBy(r, /REFUSED: a bare 'git commit'/), r.out);
  r = git(d, ['commit', '-m', 'revert by path', '--', 'k.txt']);
  R.t(`${name}: N6 ...and the same revert committed by path passes`, r.status === 0, r.out);
  // N6: a commit made while a rebase is stopped is exempt
  gitOk(d, ['checkout', '-q', '-b', `rb-${name}`]); edit(d, 'k.txt', 'rebase side\n'); gitOk(d, ['add', 'k.txt']); gitOk(d, ['commit', '-q', '-m', 'rb', '--', 'k.txt']);
  gitOk(d, ['checkout', '-q', 'main']); edit(d, 'k.txt', 'main moved on\n'); gitOk(d, ['add', 'k.txt']); gitOk(d, ['commit', '-q', '-m', 'k moved', '--', 'k.txt']);
  gitOk(d, ['checkout', '-q', `rb-${name}`]);
  const rb = git(d, ['rebase', 'main']); // conflicts on k.txt
  R.note(`N6 rebase stop: rebase exit ${rb.status}; rebase-merge present: ${fs.existsSync(path.join(d, '.git', 'rebase-merge'))}`);
  edit(d, 'k.txt', 'resolved in rebase\n'); gitOk(d, ['add', 'k.txt']);
  r = git(d, ['commit', '-m', 'resolved during the rebase stop']);
  R.t(`${name}: N6 a bare commit while a rebase is stopped passes (rebase-merge/ exemption)`, r.status === 0, r.out);
  git(d, ['-c', 'core.editor=true', 'rebase', '--continue']); git(d, ['rebase', '--abort']);
  gitOk(d, ['checkout', '-q', 'main']);
  // N3: `rebase --root` of a never-pushed branch is allowed; of a pushed one, refused, not via INTERNAL ERROR
  gitOk(d, ['checkout', '-q', '--orphan', `lone-${name}`]); gitOk(d, ['rm', '-rq', '--cached', '.']);
  edit(d, 'lone.txt'); gitOk(d, ['add', 'lone.txt']); gitOk(d, ['commit', '-q', '--no-verify', '-m', 'lone 1', '--', 'lone.txt']);
  edit(d, 'lone.txt'); gitOk(d, ['commit', '-q', '-m', 'lone 2', '--', 'lone.txt']);
  r = git(d, ['rebase', '--root']);
  R.t(`${name}: N3 git rebase --root of a never-pushed branch is allowed`, r.status === 0 && !/INTERNAL ERROR/.test(r.out), r.out);
  gitOk(d, ['push', '-q', 'origin', `lone-${name}`]);
  r = git(d, ['rebase', '--root']);
  R.t(`${name}: N3 git rebase --root of a pushed branch is refused as pushed (not an INTERNAL ERROR)`, refusedBy(r, /already pushed/) && !/INTERNAL ERROR/.test(r.out), r.out);
  gitOk(d, ['checkout', '-q', '-f', 'main']); git(d, ['clean', '-fdq']);
}
for (const name of REPOS.filter((n) => !only || n === only)) {
  try { flow(name); } catch (e) { R.t(`${name}: the flow ran to the end (a step failed part-way)`, false, e.message); }
}

// ---- merge commits of ledgers (the watcher's merges run commit-msg) ----
try {
  const d = dirs['evryn-team-workspace'];
  const L = ledgerOf('evryn-team-workspace');
  const fwd = (p) => p.replace(/\\/g, '/');
  gitOk(d, ['config', 'merge.appendonly.driver', `node ${fwd(path.join(code, '_evryn-meta', 'scripts', 'sync', 'appendonly-driver.mjs'))} %O %A %B`]);
  // (a) a standup rewrite made on the other side arrives by merge, with an unrelated local commit
  gitOk(d, ['checkout', '-q', '-b', 'standup']);
  const arch = path.join(ARCHIVE_DIR, 'm1.md');
  write(path.join(d, arch), git(d, ['show', `HEAD:${L}`]).stdout); gitOk(d, ['add', arch]);
  write(path.join(d, L), `# Standup rebuild\n- new summary A\n- new summary B\n${CANARY}\n`);
  gitOk(d, ['commit', '-q', '-m', 'standup', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`, '--', L, arch]);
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
  // (d) Q2 (QCA2's probe shape): the same drop, now WITH the label and an archive of HEAD's copy.
  // The archive rule compares with HEAD's copy only, so without Q2's refusal this passed.
  gitOk(d, ['checkout', '-q', '-b', 'b4']); appendAboveCanary(path.join(d, L), '- from b4'); gitOk(d, ['commit', '-q', '-m', 'b4', '--', L]);
  gitOk(d, ['checkout', '-q', 'main']); appendAboveCanary(path.join(d, L), '- from main, a third time'); gitOk(d, ['commit', '-q', '-m', 'main3', '--', L]);
  const m4Arch = path.join(ARCHIVE_DIR, 'm4.md');
  write(path.join(d, m4Arch), git(d, ['show', `HEAD:${L}`]).stdout);
  git(d, ['merge', '--no-edit', 'b4']);
  gitOk(d, ['checkout', '--ours', '--', L]); gitOk(d, ['add', L, m4Arch]);
  r = git(d, ['commit', '-m', 'merge b4, taking ours', '-m', `Ledger-Rewrite: ${L} (standup-protocol)`]);
  R.t('merge: M4 (Q2) a labelled merge resolution with an archive of HEAD\'s copy is refused: no label on a merge commit',
    refusedBy(r, /a merge commit may not carry a Ledger-Rewrite label/) && fs.existsSync(path.join(d, '.git', 'MERGE_HEAD')), r.out);
  git(d, ['merge', '--abort']); fs.rmSync(path.join(d, m4Arch), { force: true });
} catch (e) { R.t('merge: the section ran to the end (a step failed part-way)', false, e.message); }

// ---- worktrees ----
try {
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
  // Q1 in a LINKED worktree. On git 2.52 git hands the hook GIT_DIR (this worktree's own git
  // folder), which is where it finds rebase-merge/; the hook's "gitdir:"-file branch is exercised
  // by the F2 row below, with GIT_DIR unset (QCA3's P1).
  gitOk(sib, ['commit', '-q', '-m', 'wt one', '--', 'wt.txt']);
  write(path.join(sib, 'wt.txt'), `wt ${counter.n++}\n`); gitOk(sib, ['commit', '-q', '-m', 'wt two', '--', 'wt.txt']);
  const wtBefore = gitOk(sib, ['rev-parse', 'HEAD']);
  r = git(sib, ['rebase', '-i', 'HEAD~2'], { env: REWORD_ENV });
  const wtGitDir = gitOk(sib, ['rev-parse', '--path-format=absolute', '--git-dir']);
  R.t('worktree: Q1 a rebase -i reword completes in a linked worktree (the hook is handed GIT_DIR)',
    r.status === 0 && !fs.existsSync(path.join(wtGitDir, 'rebase-merge')) && gitOk(sib, ['log', '-1', '--format=%s']) === 'wt two (reworded)' && gitOk(sib, ['rev-parse', 'HEAD']) !== wtBefore, r.out);
  if (fs.existsSync(path.join(wtGitDir, 'rebase-merge'))) git(sib, ['rebase', '--abort']);
  write(path.join(sib, 'wt.txt'), `wt ${counter.n++}\n`); gitOk(sib, ['add', 'wt.txt']);
  r = git(sib, ['commit', '--amend', '--no-edit', '--', 'wt.txt']);
  R.t('worktree: Q1 a plain amend in a linked worktree is still refused', refusedBy(r, /Make a new commit/), r.out);
  // F2 (QCA3's P2b/P2c): the hook's own "gitdir:"-file branch, which runs only when GIT_DIR is
  // unset. A wrapper hooks folder (prepare-commit-msg only) unsets GIT_DIR and runs the drafted
  // hook; the worktree's .git file is rewritten with a CRLF ending. The reword must complete.
  gitOk(sib, ['commit', '-q', '-m', 'wt three', '--', 'wt.txt']);
  write(path.join(sib, 'wt.txt'), `wt ${counter.n++}\n`); gitOk(sib, ['commit', '-q', '-m', 'wt four', '--', 'wt.txt']);
  const fw = (p) => p.replace(/\\/g, '/');
  const wrap = path.join(base, 'wrap-unset-git-dir');
  write(path.join(wrap, 'prepare-commit-msg'), `#!/bin/sh\nunset GIT_DIR\nexec sh "${fw(path.join(meta, '.githooks', 'prepare-commit-msg'))}" "$@"\n`);
  const gf = path.join(sib, '.git'), gfRaw = fs.readFileSync(gf, 'utf8');
  fs.unlinkSync(gf); fs.writeFileSync(gf, gfRaw.replace(/\r?\n/g, '\r\n')); // git marks it hidden on Windows, so overwriting in place is EPERM
  const gfIsCRLF = fs.readFileSync(gf, 'utf8').endsWith('\r\n');
  const f2Before = gitOk(sib, ['rev-parse', 'HEAD']);
  r = git(sib, ['-c', `core.hooksPath=${fw(wrap)}`, 'rebase', '-i', 'HEAD~2'], { env: REWORD_ENV });
  R.t('worktree: F2 with GIT_DIR unset for the hook and the worktree\'s .git file ending CRLF, the hook\'s gitdir: branch finds the rebase and a reword completes',
    gfIsCRLF && r.status === 0 && !fs.existsSync(path.join(wtGitDir, 'rebase-merge')) && gitOk(sib, ['log', '-1', '--format=%s']) === 'wt four (reworded)' && gitOk(sib, ['rev-parse', 'HEAD']) !== f2Before, `.git file CRLF: ${gfIsCRLF}\n${r.out}`);
  if (fs.existsSync(path.join(wtGitDir, 'rebase-merge'))) git(sib, ['rebase', '--abort']);
  fs.unlinkSync(gf); fs.writeFileSync(gf, gfRaw);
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
} catch (e) { R.t('worktree: the section ran to the end (a step failed part-way)', false, e.message); }
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
