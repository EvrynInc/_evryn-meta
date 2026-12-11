#!/usr/bin/env node
// Probe (QCA1 Gate 2, N6): which in-progress operations FORBID a commit by path on this machine's
// git? The bare-commit check exempts only those, so this decides the exemptions.
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/probe-partial-commits.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write } from './helpers.mjs';

const base = mkScratch('partial');
console.log(`# probe-partial-commits  ${new Date().toISOString()}  ${gitOk(base, ['--version'])}`);
const d = path.join(base, 'r');
gitOk(base, ['init', '-q', '-b', 'main', d]);
gitOk(d, ['config', 'core.autocrlf', 'false']);
const f = (t) => write(path.join(d, 'a'), t);
const state = () => ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'].filter((s) => fs.existsSync(path.join(d, '.git', s))).join(',') || '(none)';
f('a\n'); gitOk(d, ['add', 'a']); gitOk(d, ['commit', '-q', '-m', 'i']);
gitOk(d, ['checkout', '-q', '-b', 's']); f('side\n'); gitOk(d, ['commit', '-q', '-m', 's', '--', 'a']);
const side = gitOk(d, ['rev-parse', 'HEAD']);
gitOk(d, ['checkout', '-q', 'main']); f('main\n'); gitOk(d, ['commit', '-q', '-m', 'm', '--', 'a']);

git(d, ['cherry-pick', side]);
console.log(`conflicted cherry-pick: state ${state()}`);
f('resolved\n'); gitOk(d, ['add', 'a']);
let r = git(d, ['commit', '-m', 'x', '--', 'a']);
console.log(`  commit BY PATH: exit ${r.status} ${r.out.trim().split('\n').filter((l) => /fatal|error|\]/.test(l))[0] || ''}`);
r = git(d, ['commit', '-q', '--no-edit']);
console.log(`  bare conclusion: exit ${r.status}`);

f('again\n'); gitOk(d, ['commit', '-q', '-m', 'again', '--', 'a']);
git(d, ['revert', '--no-edit', 'HEAD~1']);
console.log(`conflicted revert: state ${state()}`);
f('res2\n'); gitOk(d, ['add', 'a']);
r = git(d, ['commit', '-m', 'x', '--', 'a']);
console.log(`  commit BY PATH: exit ${r.status} ${r.out.trim().split('\n').filter((l) => /fatal|error|\]/.test(l))[0] || ''}; state after: ${state()}`);

git(d, ['revert', '-n', 'HEAD']);
console.log(`revert -n: state ${state()}`);
r = git(d, ['commit', '-m', 'bypath', '--', 'a']);
console.log(`  commit BY PATH: exit ${r.status} ${r.out.trim().split('\n').filter((l) => /fatal|error|\]/.test(l))[0] || ''}; state after: ${state()}`);

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
