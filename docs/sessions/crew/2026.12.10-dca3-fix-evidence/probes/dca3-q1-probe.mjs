#!/usr/bin/env node
// DCA3, Q1 probe: the drafted prepare-commit-msg (scripts/sync/draft/githooks/prepare-commit-msg.draft)
// as the ONLY hook, in scratch repos, on this machine's git. Records what passes and what is refused:
// a rebase -i reword (main checkout and linked worktree), a person's --amend during a stopped
// `edit` step, a plain --amend, an --amend with a forged GIT_REFLOG_ACTION, and an --amend with a
// hand-made .git/rebase-merge folder (forging the repository state itself).
//   SYNC_SCRATCH=<scratch> node probes/dca3-q1-probe.mjs <path to the worktree's scripts/sync>
// SEALED-EXEC: followed 2026-08-11 — the installed git (and its sh and sed) on PATH; nothing fetched.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const syncDir = path.resolve(process.argv[2]);
const base = fs.mkdtempSync(path.join(process.env.SYNC_SCRATCH, 'q1probe-'));
const hooks = path.join(base, 'hooks');
fs.mkdirSync(hooks);
fs.copyFileSync(path.join(syncDir, 'draft', 'githooks', 'prepare-commit-msg.draft'), path.join(hooks, 'prepare-commit-msg'));
const fwd = (p) => p.replace(/\\/g, '/');
const g = (cwd, args, env = {}) => {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', `core.hooksPath=${fwd(hooks)}`, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  return { status: r.status, out: ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/).filter(Boolean).slice(-2).join(' / ') };
};
const REWORD = { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/reword/'", GIT_EDITOR: "sed -i -e '1s/$/ (reworded)/'" };
const EDIT = { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/edit/'" };
const say = (label, r) => console.log(`${label}: exit ${r.status}${r.out ? ` | ${r.out}` : ''}`);
console.log(`# dca3-q1-probe  ${new Date().toISOString()}  ${spawnSync('git', ['--version'], { encoding: 'utf8' }).stdout.trim()}`);

const repo = path.join(base, 'r');
spawnSync('git', ['init', '-q', '-b', 'main', repo]);
g(repo, ['config', 'core.autocrlf', 'false']);
const commit = (cwd, msg) => { fs.writeFileSync(path.join(cwd, 'a.txt'), `${msg}\n`); g(cwd, ['add', 'a.txt']); return g(cwd, ['commit', '-q', '-m', msg, '--', 'a.txt']); };
commit(repo, 'one'); commit(repo, 'two'); commit(repo, 'three');

say('1 rebase -i, reword line 2 (main checkout)', g(repo, ['rebase', '-i', 'HEAD~2'], REWORD));
console.log(`  subject now: ${g(repo, ['log', '-1', '--format=%s']).out}; rebase-merge left: ${fs.existsSync(path.join(repo, '.git', 'rebase-merge'))}`);

say('2a rebase -i, edit line 2 (stops)', g(repo, ['rebase', '-i', 'HEAD~2'], EDIT));
fs.writeFileSync(path.join(repo, 'a.txt'), 'edited during the stop\n'); g(repo, ['add', 'a.txt']);
say('2b a person\'s git commit --amend --no-edit during the stopped edit step', g(repo, ['commit', '--amend', '--no-edit']));
say('2c rebase --continue', g(repo, ['rebase', '--continue'], { GIT_EDITOR: 'true' }));

commit(repo, 'four');
fs.writeFileSync(path.join(repo, 'a.txt'), 'amend me\n'); g(repo, ['add', 'a.txt']);
say('3 plain git commit --amend --no-edit (no rebase)', g(repo, ['commit', '--amend', '--no-edit']));
say('4 the same with GIT_REFLOG_ACTION="rebase (reword)" set by the caller', g(repo, ['commit', '--amend', '--no-edit'], { GIT_REFLOG_ACTION: 'rebase (reword)' }));
fs.mkdirSync(path.join(repo, '.git', 'rebase-merge'));
say('5 the same with a hand-made .git/rebase-merge folder (forging the repository state)', g(repo, ['commit', '--amend', '--no-edit']));
fs.rmSync(path.join(repo, '.git', 'rebase-merge'), { recursive: true, force: true });

const wt = path.join(base, 'wt');
g(repo, ['worktree', 'add', '-q', '-b', 'lane', wt]);
console.log(`  linked worktree .git file: ${fs.readFileSync(path.join(wt, '.git'), 'utf8').trim()}`);
commit(wt, 'wt one'); commit(wt, 'wt two');
say('6 rebase -i, reword line 2 (linked worktree)', g(wt, ['rebase', '-i', 'HEAD~2'], REWORD));
console.log(`  subject now: ${g(wt, ['log', '-1', '--format=%s']).out}`);
fs.writeFileSync(path.join(wt, 'a.txt'), 'amend in wt\n'); g(wt, ['add', 'a.txt']);
say('7 plain git commit --amend --no-edit (linked worktree, no rebase)', g(wt, ['commit', '--amend', '--no-edit']));
console.log('# done');
