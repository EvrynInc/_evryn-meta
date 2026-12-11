#!/usr/bin/env node
// QCA1 Gate 2 probe P1: sibling commit APIs, an alias, and the hook-exemption edges, against the
// DRAFTED hooks in the builder's scratch Code/ (fixture-code.mjs copies the drafts; nothing in the
// worktree is changed). Records what each command does; asserts only where intent is unambiguous.
//   SYNC_SCRATCH=<scratch> node docs/sessions/crew/2026.12.10-qca1-gate2-evidence/probes/p1-sibling-commit-apis.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder, appendAboveCanary, CANARY } from '../../../../../scripts/sync/test/helpers.mjs';
import { buildCode, TEAM_LEDGER } from '../../../../../scripts/sync/test/fixture-code.mjs';

const R = recorder('P1 sibling commit APIs against the drafted hooks');
const base = mkScratch('p1');
const { dirs } = buildCode(base);
const d = dirs['evryn-backend'];
let n = 0;
const edit = (f) => write(path.join(d, f), `x ${++n}\n`);
const first = (r) => (r.out.trim().split('\n').find((l) => /REFUSED|BLOCKED|error|fatal|CANNOT/.test(l)) || r.out.trim().split('\n')[0] || '');
const show = (label, r) => R.note(`${label}: exit ${r.status} :: ${first(r)}`);
const gd = path.join(d, '.git');

// --only / --include / --fixup / --squash / -C / -c
edit('a.txt'); gitOk(d, ['add', 'a.txt']); gitOk(d, ['commit', '-q', '-m', 'seed a', '--', 'a.txt']);
edit('a.txt'); let r = git(d, ['commit', '--only', '-m', 'only', '--', 'a.txt']); show('commit --only -- a.txt', r); R.t('P1.1 --only -- <path> passes (a commit by path)', r.status === 0, r.out);
edit('a.txt'); r = git(d, ['commit', '--include', '-m', 'inc', '--', 'a.txt']); show('commit --include -- a.txt', r); R.t('P1.2 --include -- <path> refused', r.status !== 0, r.out);
edit('a.txt'); r = git(d, ['commit', '--fixup=HEAD', '--', 'a.txt']); show('commit --fixup=HEAD -- a.txt', r); R.t('P1.3 --fixup=HEAD -- <path> passes (a new commit by path)', r.status === 0, r.out);
edit('a.txt'); gitOk(d, ['add', 'a.txt']); r = git(d, ['commit', '--squash=HEAD', '-m', 'sq']); show('commit --squash=HEAD (bare)', r); R.t('P1.4 --squash=HEAD bare is refused', r.status !== 0, r.out);
r = git(d, ['commit', '-C', 'HEAD~1', '--', 'a.txt']); show('commit -C HEAD~1 -- a.txt (reuse an OLDER message)', r); R.t('P1.5 -C HEAD~1 -- <path> passes (only the literal HEAD trips the amend check)', r.status === 0, r.out);
edit('a.txt'); r = git(d, ['commit', '-C', 'HEAD', '--', 'a.txt']); show('commit -C HEAD -- a.txt', r); R.t('P1.6 -C HEAD -- <path> refused (the stated false positive)', r.status !== 0 && /amend/.test(r.out), r.out);
r = git(d, ['-c', 'core.editor=true', 'commit', '-c', 'HEAD', '--', 'a.txt']); show('commit -c HEAD -- a.txt', r);
r = git(d, ['commit', '-C', '@', '--', 'a.txt']); show('commit -C @ -- a.txt (HEAD spelled @)', r);
R.t('P1.7 -C @ -- <path> passes: "--amend-or-reuse-HEAD" detection is spelling-dependent (recorded)', r.status === 0, r.out);
gitOk(d, ['reset', '-q', '--', 'a.txt']);

// --allow-empty, bare, nothing staged
r = git(d, ['commit', '--allow-empty', '-m', 'empty']); show('commit --allow-empty (bare, nothing staged)', r);
// -F - (the writing protocol's heredoc form) bare vs by path
edit('a.txt'); gitOk(d, ['add', 'a.txt']);
r = git(d, ['commit', '-F', '-'], { input: 'heredoc msg\n' }); show('commit -F - (bare; ac-writing-protocol heredoc form)', r); R.t('P1.8 the writing protocol\'s heredoc form `git commit -F -` with no pathspec is refused', r.status !== 0, r.out);
r = git(d, ['commit', '-F', '-', '--', 'a.txt'], { input: 'heredoc msg\n' }); show('commit -F - -- a.txt', r); R.t('P1.9 `git commit -F - -- <path>` passes', r.status === 0, r.out);

// alias expanding to commit -a
edit('a.txt');
gitOk(d, ['config', 'alias.ci', 'commit -a']);
r = git(d, ['ci', '-m', 'alias']); show('alias ci = commit -a', r); R.t('P1.10 an alias expanding to commit -a is refused', r.status !== 0, r.out);
gitOk(d, ['config', 'alias.sci', '!git commit -a']);
r = git(d, ['sci', '-m', 'shell alias']); show('shell alias !git commit -a', r); R.t('P1.11 a shell alias running commit -a is refused', r.status !== 0, r.out);
gitOk(d, ['checkout', '--', 'a.txt']);

// merge --squash then commit
gitOk(d, ['checkout', '-q', '-b', 'sq']); edit('s.txt'); gitOk(d, ['add', 's.txt']); gitOk(d, ['commit', '-q', '-m', 's', '--', 's.txt']);
gitOk(d, ['checkout', '-q', 'main']);
r = git(d, ['merge', '--squash', 'sq']); show('merge --squash sq', r);
R.note(`  after merge --squash: MERGE_HEAD=${fs.existsSync(path.join(gd, 'MERGE_HEAD'))} SQUASH_MSG=${fs.existsSync(path.join(gd, 'SQUASH_MSG'))}`);
r = git(d, ['commit', '-m', 'squashed']); show('  then bare commit', r); R.t('P1.12 a bare commit after merge --squash is refused (no MERGE_HEAD; by path is the way)', r.status !== 0, r.out);
r = git(d, ['commit', '-m', 'squashed', '--', 's.txt']); show('  then commit -- s.txt', r); R.t('P1.13 ...and the same by path passes', r.status === 0, r.out);

// cherry-pick --no-commit / revert --no-commit then commit
gitOk(d, ['checkout', '-q', 'sq']); edit('cp.txt'); gitOk(d, ['add', 'cp.txt']); gitOk(d, ['commit', '-q', '-m', 'cp', '--', 'cp.txt']); const cp = gitOk(d, ['rev-parse', 'HEAD']);
gitOk(d, ['checkout', '-q', 'main']);
r = git(d, ['cherry-pick', '-n', cp]); show('cherry-pick -n', r);
R.note(`  after cherry-pick -n: CHERRY_PICK_HEAD=${fs.existsSync(path.join(gd, 'CHERRY_PICK_HEAD'))}`);
r = git(d, ['commit', '-m', 'picked']); show('  then bare commit', r);
const cpBare = r.status;
if (cpBare !== 0) { r = git(d, ['commit', '-m', 'picked', '--', 'cp.txt']); show('  then commit -- cp.txt', r); }
r = git(d, ['revert', '-n', 'HEAD']); show('revert -n HEAD', r);
R.note(`  after revert -n: REVERT_HEAD=${fs.existsSync(path.join(gd, 'REVERT_HEAD'))}`);
r = git(d, ['commit', '-m', 'reverted']); show('  then bare commit', r);
if (r.status !== 0) { r = git(d, ['commit', '-m', 'reverted', '--', 'cp.txt']); show('  then commit -- cp.txt', r); }

// git am: does it run the ledger check? (team workspace, rewrite a ledger via a patch)
const t = dirs['evryn-team-workspace'];
const lp = path.join(t, TEAM_LEDGER);
const keep = fs.readFileSync(lp, 'utf8');
gitOk(t, ['checkout', '-q', '-b', 'patchsrc']);
write(lp, `# Ledger (rebuilt)\n- summary\n\n${CANARY}\n`);
r = git(t, ['commit', '--no-verify', '-m', 'rewrite via no-verify', '--', TEAM_LEDGER]);
const patchFile = path.join(base, 'rewrite.patch');
fs.writeFileSync(patchFile, git(t, ['format-patch', '-1', '--stdout']).stdout);
gitOk(t, ['checkout', '-q', 'main']);
r = git(t, ['am', patchFile]); show('git am <a ledger-rewrite patch> (team workspace)', r);
const after = fs.readFileSync(lp, 'utf8');
R.t('P1.14 RECORDED: git am applies a ledger rewrite with NO ledger check (am runs no commit-msg/pre-commit)', r.status === 0 && after.includes('rebuilt'), r.out);
R.note(`  ledger now: ${JSON.stringify(after.slice(0, 40))}; original kept: ${keep.includes('first entry')}`);
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
