#!/usr/bin/env node
// Truncation check: the last line of this file should read FULL FILE LOADED.
//
// DCA4's flows probe for F5: which flows does the narrowed prepare-commit-msg (pass only on a
// rebase-merge/ holding head-name and onto) still let through, and which does it now refuse?
// Scratch repos only; the draft is the only hook, behind a wrapper that logs the arguments git
// hands it. Each row says what it shows; "[refused now]" rows are flows the old rebase-apply/
// half used to pass.
//   SYNC_SCRATCH=<scratch> node dca4-flows-probe.mjs <path to prepare-commit-msg.draft>
// SEALED-EXEC: followed 2026-08-11 — `git`, and the `sed` its sh runs as an editor, are Git for
// Windows' own on PATH; nothing is resolved from a package registry.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const DRAFT = process.argv[2];
if (!DRAFT || !fs.existsSync(DRAFT)) { console.error('usage: dca4-flows-probe.mjs <prepare-commit-msg.draft>'); process.exit(2); }
const S = process.env.SYNC_SCRATCH;
if (!S) { console.error('REFUSED: set SYNC_SCRATCH'); process.exit(2); }
if (spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: S }).status === 0) { console.error('REFUSED: SYNC_SCRATCH is inside a repo'); process.exit(2); }
const base = fs.mkdtempSync(path.join(S, 'flows-'));
const fwd = (p) => p.replace(/\\/g, '/');
const ID = ['-c', 'user.name=t', '-c', 'user.email=t@t'];
const git = (cwd, args, env = {}) => { const r = spawnSync('git', [...ID, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } }); return { status: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const ok = (cwd, args, env) => { const r = git(cwd, args, env); if (r.status !== 0) throw new Error(`git ${args.join(' ')} in ${cwd}: ${r.out}`); return r.out.trim(); };
let pass = 0, fail = 0;
const t = (name, cond, detail) => { if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name}${detail ? `\n     detail: ${String(detail).trim().split('\n').slice(-4).join(' / ')}` : ''}`); } };
const note = (s) => console.log(`     ${s}`);
const refused = (r) => r.status !== 0 && /Make a new commit/.test(r.out);
const REWORD = { GIT_SEQUENCE_EDITOR: "sed -i -e '2s/^pick/reword/'", GIT_EDITOR: "sed -i -e '1s/$/ (reworded)/'" };
const REWORD_ROOT = { GIT_SEQUENCE_EDITOR: "sed -i -e '1s/^pick/reword/'", GIT_EDITOR: "sed -i -e '1s/$/ (reworded)/'" };
const EDIT = { GIT_SEQUENCE_EDITOR: "sed -i -e '1s/^pick/edit/'" };

const hooks = path.join(base, 'hooks');
fs.mkdirSync(hooks, { recursive: true });
fs.copyFileSync(DRAFT, path.join(hooks, 'draft-prepare-commit-msg'));
const log = fwd(path.join(base, 'hook-args.log'));
fs.writeFileSync(path.join(hooks, 'prepare-commit-msg'), `#!/bin/sh\necho "  hook args=[$2:$3]" >> "${log}"\nexec sh "${fwd(path.join(hooks, 'draft-prepare-commit-msg'))}" "$@"\n`);
const argsSince = (k) => fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').slice(k).filter(Boolean).join(' ') : '';
const logLen = () => fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).length : 0;

let n = 0;
function repo(name) {
  const d = path.join(base, name);
  ok(base, ['init', '-q', '-b', 'main', name]);
  ok(d, ['config', 'core.autocrlf', 'false']);
  ok(d, ['config', 'core.hooksPath', fwd(hooks)]);
  for (const m of ['one', 'two']) { fs.writeFileSync(path.join(d, 'f.txt'), `${m} ${++n}\n`); ok(d, ['add', 'f.txt']); ok(d, ['commit', '-q', '-m', m, '--', 'f.txt']); }
  return d;
}
const commit = (d, file, text, msg) => { fs.writeFileSync(path.join(d, file), text); ok(d, ['add', file]); ok(d, ['commit', '-q', '-m', msg, '--', file]); };
const gd = (d) => path.join(d, '.git');
const inRebase = (d) => fs.existsSync(path.join(gd(d), 'rebase-merge')) || fs.existsSync(path.join(gd(d), 'rebase-apply'));
// main moves on c.txt; a lane branched before that also changes c.txt (a conflict), or not (clean)
function laneAndMain(d, conflict) {
  ok(d, ['checkout', '-q', '-b', 'lane']); commit(d, conflict ? 'c.txt' : 'l.txt', 'lane\n', 'lane work');
  ok(d, ['checkout', '-q', 'main']); commit(d, 'c.txt', 'main\n', 'main work');
  ok(d, ['checkout', '-q', 'lane']);
}
console.log(`# dca4-flows-probe  ${new Date().toISOString()}  ${ok(base, ['--version'])}  draft: ${DRAFT}`);

// A. honest flows that must still complete with the hook in place
{
  const d = repo('a1'); laneAndMain(d, false);
  let k = logLen(); const r = git(d, ['rebase', '--apply', 'main']);
  t('A1 a clean apply-backend rebase (git rebase --apply) completes', r.status === 0 && !inRebase(d), r.out); note(`A1 hook calls: ${argsSince(k) || '(none)'}`);
}
{
  const d = repo('a2'); laneAndMain(d, true);
  const r = git(d, ['rebase', '--apply', 'main']);
  fs.writeFileSync(path.join(d, 'c.txt'), 'resolved\n'); ok(d, ['add', 'c.txt']);
  const k = logLen(); const c = git(d, ['rebase', '--continue'], { GIT_EDITOR: 'true' });
  t('A2 an apply-backend rebase stopped on a conflict, resolved, then git rebase --continue completes', r.status !== 0 && c.status === 0 && !inRebase(d), c.out); note(`A2 hook calls during --continue: ${argsSince(k) || '(none)'}`);
}
{
  const d = repo('a3');
  ok(d, ['checkout', '-q', '-b', 'side']); commit(d, 'p.txt', 'patch\n', 'side patch');
  const patch = path.join(base, 'a3.patch'); fs.writeFileSync(patch, ok(d, ['format-patch', '-1', '--stdout', 'side']) + '\n');
  ok(d, ['checkout', '-q', 'main']);
  const k = logLen(); const r = git(d, ['am', patch]);
  t('A3 a clean git am completes', r.status === 0 && !inRebase(d), r.out); note(`A3 hook calls: ${argsSince(k) || '(none)'}`);
}
{
  const d = repo('a4');
  ok(d, ['checkout', '-q', '-b', 'side']); commit(d, 'c.txt', 'side\n', 'side patch');
  const patch = path.join(base, 'a4.patch'); fs.writeFileSync(patch, ok(d, ['format-patch', '-1', '--stdout', 'side']) + '\n');
  ok(d, ['checkout', '-q', 'main']); commit(d, 'c.txt', 'main\n', 'main has c');
  const r = git(d, ['am', '-3', patch]);
  fs.writeFileSync(path.join(d, 'c.txt'), 'resolved\n'); ok(d, ['add', 'c.txt']);
  const k = logLen(); const c = git(d, ['am', '--continue']);
  t('A4 git am -3 stopped on a conflict, resolved, then git am --continue completes', r.status !== 0 && c.status === 0 && !inRebase(d), c.out); note(`A4 hook calls during --continue: ${argsSince(k) || '(none)'}`);
}
{
  const d = repo('a5'); laneAndMain(d, true);
  const r = git(d, ['rebase', 'main']);
  fs.writeFileSync(path.join(d, 'c.txt'), 'resolved\n'); ok(d, ['add', 'c.txt']);
  const k = logLen(); const c = git(d, ['rebase', '--continue'], { GIT_EDITOR: 'true' });
  t('A5 a merge-backend rebase stopped on a conflict, resolved, then git rebase --continue completes', r.status !== 0 && c.status === 0 && !inRebase(d), c.out); note(`A5 hook calls during --continue: ${argsSince(k) || '(none)'}`);
}
{
  const d = repo('a6');
  const k = logLen(); const r = git(d, ['rebase', '-i', '--root'], REWORD_ROOT);
  t('A6 git rebase -i --root rewording the root commit completes', r.status === 0 && !inRebase(d) && ok(d, ['log', '--format=%s', '--reverse']).split('\n')[0].endsWith('(reworded)'), r.out); note(`A6 hook calls: ${argsSince(k) || '(none)'}`);
}
{
  const d = repo('a7'); ok(d, ['checkout', '-q', '--detach']);
  const r = git(d, ['rebase', '-i', 'HEAD~1'], REWORD_ROOT); // the repo has two commits: reword the newest
  t('A7 a reword on a DETACHED HEAD (head-name reads "detached HEAD") completes', r.status === 0 && !inRebase(d), r.out);
}

// B. what the narrowing leaves open (passes, as QCA3 said it would)
{
  const d = repo('b1'); ok(d, ['checkout', '-q', '-b', 'lane']); commit(d, 'g.txt', 'g\n', 'l1'); commit(d, 'g.txt', 'g2\n', 'l2');
  git(d, ['rebase', '-i', 'HEAD~2'], EDIT);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('B1 [left open] an amend during a stopped rebase -i edit step passes', a.status === 0, a.out);
  git(d, ['rebase', '--abort']);
}
{
  const d = repo('b2'); laneAndMain(d, true);
  git(d, ['rebase', 'main']);
  fs.writeFileSync(path.join(d, 'c.txt'), 'resolved\n'); ok(d, ['add', 'c.txt']);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('B2 [left open] an amend at a NON-interactive merge-backend conflict stop passes (that backend writes head-name and onto too)', a.status === 0, a.out);
  git(d, ['rebase', '--abort']);
}
{
  const d = repo('b3');
  fs.mkdirSync(path.join(gd(d), 'rebase-merge'));
  fs.writeFileSync(path.join(gd(d), 'rebase-merge', 'head-name'), 'refs/heads/main\n');
  fs.writeFileSync(path.join(gd(d), 'rebase-merge', 'onto'), `${ok(d, ['rev-parse', 'HEAD'])}\n`);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('B3 [left open, recorded] head-name and onto created by hand inside .git pass (writing inside .git: the same reach as editing the hook)', a.status === 0, a.out);
  fs.rmSync(path.join(gd(d), 'rebase-merge'), { recursive: true, force: true });
}

// C. refused now (the old rebase-apply/ half passed each)
{
  const d = repo('c1'); laneAndMain(d, true);
  const r = git(d, ['rebase', '--apply', 'main']);
  fs.writeFileSync(path.join(d, 'c.txt'), 'resolved\n'); ok(d, ['add', 'c.txt']);
  const before = ok(d, ['rev-parse', 'HEAD']);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('C1 [refused now] an amend at an apply-backend rebase conflict stop is refused (the rebase still continues normally)', r.status !== 0 && refused(a) && ok(d, ['rev-parse', 'HEAD']) === before, a.out);
  const c = git(d, ['rebase', '--continue'], { GIT_EDITOR: 'true' });
  note(`C1 ...then git rebase --continue: exit ${c.status}; in progress after: ${inRebase(d)}`);
}
{
  const d = repo('c2');
  ok(d, ['checkout', '-q', '-b', 'side']); commit(d, 'c.txt', 'side\n', 'side patch');
  const patch = path.join(base, 'c2.patch'); fs.writeFileSync(patch, ok(d, ['format-patch', '-1', '--stdout', 'side']) + '\n');
  ok(d, ['checkout', '-q', 'main']); commit(d, 'c.txt', 'main\n', 'main has c');
  const tip = ok(d, ['rev-parse', 'main']);
  git(d, ['am', patch]);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  const c = git(d, ['commit', '-C', 'HEAD', '--allow-empty']);
  t('C2 [refused now] with git am stopped on its first patch on main: --amend --no-edit and -C HEAD are refused, main\'s tip unchanged (QCA3\'s P6)', refused(a) && refused(c) && ok(d, ['rev-parse', 'main']) === tip, a.out + c.out);
  git(d, ['am', '--abort']);
}
{
  const d = repo('c3');
  fs.mkdirSync(path.join(gd(d), 'rebase-apply'));
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('C3 [refused now] an empty, stale rebase-apply/ does not open the amend (QCA3\'s P7)', refused(a), a.out);
  fs.rmdirSync(path.join(gd(d), 'rebase-apply'));
}
{
  const d = repo('c4');
  fs.mkdirSync(path.join(gd(d), 'rebase-merge'));
  const st = git(d, ['status']);
  note(`C4 git status with an empty rebase-merge/: ${st.out.trim().split('\n').filter((l) => /rebas/i.test(l)).join(' / ') || '(no mention of a rebase)'}`);
  const ab = git(d, ['rebase', '--abort']);
  note(`C4 git rebase --abort with an empty rebase-merge/: exit ${ab.status}: ${ab.out.trim().split('\n')[0]}`);
  const a = git(d, ['commit', '--amend', '--no-edit']);
  t('C4 [refused now] an empty, stale rebase-merge/ does not open the amend (the Admiral\'s P10 row)', refused(a), a.out);
  fs.rmSync(path.join(gd(d), 'rebase-merge'), { recursive: true, force: true });
}
console.log(`# ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;

// Truncation canary — DO NOT REMOVE: FULL FILE LOADED
