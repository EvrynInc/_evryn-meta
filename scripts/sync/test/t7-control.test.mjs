#!/usr/bin/env node
// T7-control, re-run as Gate 0 asked: with NO pre-rebase hook, a rebase runs (and rewrites ids).
// Gate 0 found it flaky here (4 of 6 runs failed "cannot rebase: You have unstaged changes"). This
// version runs `git update-index --refresh` first and records the status it saw, six times.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/t7-control.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write, recorder, CANARY } from './helpers.mjs';

const R = recorder('t7-control.test.mjs: without the hook, a rebase runs (index refreshed first)');
const base = mkScratch('t7c');
for (let run = 1; run <= 6; run++) {
  const d = path.join(base, `run${run}`);
  gitOk(base, ['init', '-q', '-b', 'main', d]);
  write(path.join(d, 'log.md'), `# Log\n${CANARY}\n`); gitOk(d, ['add', 'log.md']); gitOk(d, ['commit', '-q', '-m', 'i', '--', 'log.md']);
  gitOk(d, ['checkout', '-q', '-b', 'side']); write(path.join(d, 's.txt'), 's\n'); gitOk(d, ['add', 's.txt']); gitOk(d, ['commit', '-q', '-m', 's', '--', 's.txt']);
  gitOk(d, ['checkout', '-q', 'main']); write(path.join(d, 'm.txt'), 'm\n'); gitOk(d, ['add', 'm.txt']); gitOk(d, ['commit', '-q', '-m', 'm', '--', 'm.txt']);
  gitOk(d, ['checkout', '-q', 'side']);
  const sideBefore = gitOk(d, ['rev-parse', 'HEAD']);
  const refresh = process.argv.includes('--no-refresh') ? { status: 'skipped', out: '' } : git(d, ['update-index', '--refresh']);
  // `git status` refreshes the index itself, so the --no-refresh comparison skips it too.
  const status = process.argv.includes('--no-refresh') ? '(not run: it would refresh the index)' : (git(d, ['status', '--porcelain']).stdout.trim() || '(clean)');
  const r = git(d, ['rebase', 'main']);
  const rewrote = r.status === 0 && gitOk(d, ['rev-parse', 'HEAD']) !== sideBefore;
  R.note(`run ${run}: update-index --refresh exit ${refresh.status}${refresh.out.trim() ? ` (${refresh.out.trim().split('\n')[0]})` : ''}; status before the rebase: ${status}; rebase exit ${r.status}${r.status ? `: ${r.out.trim().split('\n')[0]}` : ''}`);
  R.t(`T7-control run ${run}: without the hook the rebase runs and rewrites the id`, rewrote, r.out);
}
R.done();

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
