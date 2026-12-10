#!/usr/bin/env node
// Probe: what does THIS machine's git (2.52.0.windows.1 at the time of writing) actually tell a
// hook in each commit mode? The sync hooks rest on these observations, which are git internals,
// not a documented interface, so this probe is kept and re-run whenever git is upgraded.
//
//   SYNC_SCRATCH=<scratch> node scripts/sync/test/probe-git-internals.mjs
//
// It records, per mode: which hooks ran, their arguments, GIT_INDEX_FILE's basename, and whether
// MERGE_HEAD / CHERRY_PICK_HEAD / REVERT_HEAD / rebase-merge existed when the hook ran. It also
// records whether a merge driver receives blob text (repo line endings) or working-tree text.
import fs from 'node:fs';
import path from 'node:path';
import { mkScratch, git, gitOk, write } from './helpers.mjs';

const base = mkScratch('probe');
console.log(`# probe-git-internals  ${new Date().toISOString()}  ${gitOk(base, ['--version'])}`);
const repo = path.join(base, 'r');
gitOk(base, ['init', '-q', '-b', 'main', 'r']);
gitOk(repo, ['config', 'core.autocrlf', 'false']);
const log = path.join(base, 'hooklog.txt');
const hookBody = (name) => `#!/bin/sh
gd=$(git rev-parse --git-dir)
st=""
[ -f "$gd/MERGE_HEAD" ] && st="$st MERGE_HEAD"
[ -f "$gd/CHERRY_PICK_HEAD" ] && st="$st CHERRY_PICK_HEAD"
[ -f "$gd/REVERT_HEAD" ] && st="$st REVERT_HEAD"
[ -d "$gd/rebase-merge" ] && st="$st rebase-merge"
[ -d "$gd/rebase-apply" ] && st="$st rebase-apply"
echo "  ${name} args=[$*] index=$(basename "\${GIT_INDEX_FILE:-<unset>}") state=[$st]" >> "${log.replace(/\\/g, '/')}"
exit 0
`;
for (const h of ['pre-commit', 'prepare-commit-msg', 'commit-msg', 'pre-merge-commit', 'pre-rebase', 'post-rewrite']) {
  write(path.join(repo, '.git', 'hooks', h), hookBody(h));
}
const f = (n, t) => write(path.join(repo, n), t);
f('a.txt', 'a\n'); f('b.txt', 'b\n');
gitOk(repo, ['add', '-A']); gitOk(repo, ['commit', '-q', '-m', 'init']);

function mode(label, fn) {
  fs.appendFileSync(log, `${label}\n`);
  const r = fn();
  fs.appendFileSync(log, `  -> exit ${r.status}${r.status ? `: ${r.out.trim().split('\n')[0]}` : ''}\n`);
}
let n = 0;
const touch = (...files) => { n++; for (const x of files) f(x, `${x} ${n}\n`); };

touch('a.txt', 'b.txt'); git(repo, ['add', 'b.txt']);
mode('commit by path: git commit -m x -- a.txt', () => git(repo, ['commit', '-q', '-m', 'p', '--', 'a.txt']));
mode('bare: git commit -m x (b.txt staged)', () => git(repo, ['commit', '-q', '-m', 'bare']));
touch('a.txt');
mode('-a: git commit -a -m x', () => git(repo, ['commit', '-q', '-a', '-m', 'all']));
touch('a.txt', 'b.txt'); git(repo, ['add', 'b.txt']);
mode('-i: git commit -i -m x -- a.txt', () => git(repo, ['commit', '-q', '-i', '-m', 'inc', '--', 'a.txt']));
touch('a.txt');
mode('--only: git commit -o -m x -- a.txt', () => git(repo, ['commit', '-q', '-o', '-m', 'only', '--', 'a.txt']));
mode('--amend --no-edit (bare)', () => git(repo, ['commit', '-q', '--amend', '--no-edit']));
mode('--amend -m x (bare)', () => git(repo, ['commit', '-q', '--amend', '-m', 'amended']));
touch('a.txt');
mode('--amend -m x -- a.txt (by path)', () => git(repo, ['commit', '-q', '--amend', '-m', 'amended2', '--', 'a.txt']));
touch('a.txt');
mode('--amend --no-edit -- a.txt (by path)', () => git(repo, ['commit', '-q', '--amend', '--no-edit', '--', 'a.txt']));
touch('a.txt');
mode('-C HEAD -- a.txt (reuse message, by path)', () => git(repo, ['commit', '-q', '-C', 'HEAD', '--', 'a.txt']));
mode('--allow-empty -m x (bare, nothing staged)', () => git(repo, ['commit', '-q', '--allow-empty', '-m', 'empty']));

// merges
gitOk(repo, ['checkout', '-q', '-b', 'side']); touch('s.txt'); gitOk(repo, ['add', 's.txt']); gitOk(repo, ['commit', '-q', '-m', 's', '--', 's.txt']);
gitOk(repo, ['checkout', '-q', 'main']); touch('m.txt'); gitOk(repo, ['add', 'm.txt']); gitOk(repo, ['commit', '-q', '-m', 'm', '--', 'm.txt']);
mode('clean merge: git merge --no-edit side', () => git(repo, ['merge', '--no-edit', 'side']));
gitOk(repo, ['checkout', '-q', 'side']); f('c.txt', 'side\n'); gitOk(repo, ['add', 'c.txt']); gitOk(repo, ['commit', '-q', '-m', 'c1', '--', 'c.txt']);
gitOk(repo, ['checkout', '-q', 'main']); f('c.txt', 'main\n'); gitOk(repo, ['add', 'c.txt']); gitOk(repo, ['commit', '-q', '-m', 'c2', '--', 'c.txt']);
mode('conflicted merge: git merge side', () => git(repo, ['merge', 'side']));
f('c.txt', 'resolved\n'); git(repo, ['add', 'c.txt']);
mode('merge conclusion: git commit --no-edit', () => git(repo, ['commit', '-q', '--no-edit']));
mode('ff merge: git merge --ff-only (nothing new) ', () => git(repo, ['merge', '--ff-only', 'side']));

// cherry-pick / revert
gitOk(repo, ['checkout', '-q', 'side']); touch('cp.txt'); gitOk(repo, ['add', 'cp.txt']); gitOk(repo, ['commit', '-q', '-m', 'cp', '--', 'cp.txt']);
const cp = gitOk(repo, ['rev-parse', 'HEAD']);
gitOk(repo, ['checkout', '-q', 'main']);
mode('clean cherry-pick', () => git(repo, ['cherry-pick', cp]));
gitOk(repo, ['checkout', '-q', 'side']); f('k.txt', 'side\n'); gitOk(repo, ['add', 'k.txt']); gitOk(repo, ['commit', '-q', '-m', 'k1', '--', 'k.txt']);
const k1 = gitOk(repo, ['rev-parse', 'HEAD']);
gitOk(repo, ['checkout', '-q', 'main']); f('k.txt', 'main\n'); gitOk(repo, ['add', 'k.txt']); gitOk(repo, ['commit', '-q', '-m', 'k2', '--', 'k.txt']);
mode('conflicted cherry-pick', () => git(repo, ['cherry-pick', k1]));
f('k.txt', 'resolved\n'); git(repo, ['add', 'k.txt']);
mode('cherry-pick conclusion: git commit --no-edit', () => git(repo, ['commit', '-q', '--no-edit']));
mode('clean revert', () => git(repo, ['revert', '--no-edit', 'HEAD']));

// rebase of a local branch
gitOk(repo, ['branch', 'topic']); gitOk(repo, ['branch', 'topic2']);
touch('m2.txt'); gitOk(repo, ['add', 'm2.txt']); gitOk(repo, ['commit', '-q', '-m', 'm2', '--', 'm2.txt']);
f('k.txt', 'main again\n'); gitOk(repo, ['commit', '-q', '-m', 'k on main', '--', 'k.txt']);
gitOk(repo, ['checkout', '-q', 'topic']); touch('t.txt'); gitOk(repo, ['add', 't.txt']); gitOk(repo, ['commit', '-q', '-m', 't', '--', 't.txt']);
mode('clean rebase: git rebase main (on topic)', () => git(repo, ['rebase', 'main']));
git(repo, ['rebase', '--abort']);
gitOk(repo, ['checkout', '-q', 'topic2']); f('k.txt', 'topic2\n'); gitOk(repo, ['commit', '-q', '-m', 'k3', '--', 'k.txt']);
mode('conflicted rebase: git rebase main (on topic2)', () => git(repo, ['rebase', 'main']));
f('k.txt', 'resolved again\n'); git(repo, ['add', 'k.txt']);
mode('rebase --continue', () => git(repo, ['-c', 'core.editor=true', 'rebase', '--continue']));
gitOk(repo, ['checkout', '-q', 'main']);

console.log(fs.readFileSync(log, 'utf8'));

// ---- merge driver input: blob text or working-tree text? ----
console.log('# merge driver input line endings');
const drvLog = path.join(base, 'drv.txt').replace(/\\/g, '/');
const drv = path.join(base, 'probe-driver.mjs');
write(drv, `import fs from 'node:fs';
const [O,A,B,P] = process.argv.slice(2);
const crlf = f => fs.readFileSync(f,'utf8').includes('\\r\\n') ? 'CRLF' : 'LF';
fs.appendFileSync(${JSON.stringify(drvLog)}, \`  driver(\${P}) O=\${crlf(O)} A=\${crlf(A)} B=\${crlf(B)}\\n\`);
process.exit(1);
`);
for (const [label, autocrlf, content] of [
  ['stored LF, core.autocrlf=true (working tree CRLF)', 'true', 'x\n'],
  ['stored CRLF, core.autocrlf=false', 'false', 'x\r\n'],
]) {
  const r2 = path.join(base, `d-${autocrlf}`);
  gitOk(base, ['init', '-q', '-b', 'main', r2]);
  gitOk(r2, ['config', 'core.autocrlf', autocrlf]);
  gitOk(r2, ['config', 'merge.probe.driver', `node ${drv.replace(/\\/g, '/')} %O %A %B %P`]);
  write(path.join(r2, '.git', 'info', 'attributes'), 'log.md merge=probe\n');
  write(path.join(r2, 'log.md'), `# L${content}${content}`);
  gitOk(r2, ['add', 'log.md']); gitOk(r2, ['commit', '-q', '-m', 'i', '--', 'log.md']);
  gitOk(r2, ['checkout', '-q', '-b', 'o']);
  write(path.join(r2, 'log.md'), `# L${content}o${content}${content}`); gitOk(r2, ['commit', '-q', '-m', 'o', '--', 'log.md']);
  gitOk(r2, ['checkout', '-q', 'main']);
  write(path.join(r2, 'log.md'), `# L${content}m${content}${content}`); gitOk(r2, ['commit', '-q', '-m', 'm', '--', 'log.md']);
  const wt = fs.readFileSync(path.join(r2, 'log.md'), 'utf8').includes('\r\n') ? 'CRLF' : 'LF';
  const stored = gitOk(r2, ['ls-files', '--eol', 'log.md']);
  fs.appendFileSync(drvLog, `${label}: working tree ${wt}; ls-files --eol: ${stored}\n`);
  fs.appendFileSync(drvLog, '  via merge-tree:\n'); git(r2, ['merge-tree', '--write-tree', 'main', 'o']);
  fs.appendFileSync(drvLog, '  via git merge:\n'); git(r2, ['merge', '--no-edit', 'o']); git(r2, ['merge', '--abort']);
}
console.log(fs.readFileSync(drvLog, 'utf8'));
console.log('# done');

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
